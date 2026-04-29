/**
 * Script: fix_guest_names.js
 *
 * Kết nối Gmail IMAP giống service import, đọc lại toàn bộ file "Buggy Report.xlsx",
 * rồi UPDATE bảng users (role = 'GUEST') theo từng row khớp room_number:
 *   - language : lấy thẳng từ cột language trong Excel (ưu tiên);
 *                nếu Excel không có → tự đoán từ tên.
 *   - last_name / first_name / full_name : tách tên đúng theo quy ước quốc tịch.
 *
 * Mặc định: dry-run (chỉ in preview, không ghi DB).
 * Truyền --apply để thực sự UPDATE.
 *
 * Chạy:
 *   node scripts/fix_guest_names.js          # dry-run
 *   node scripts/fix_guest_names.js --apply  # thực sự update
 *
 * Env vars dùng chung với service:
 *   SMTP_USER / EMAIL_HOST_USER, SMTP_PASSWORD / EMAIL_HOST_PASSWORD
 *   GMAIL_IMAP_HOST (default imap.gmail.com), GMAIL_IMAP_PORT (default 993)
 *   GMAIL_USER_IMPORT_RECENT_DAYS (default 30)
 *   DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, DB_SSL
 */

import dotenv from 'dotenv';
import pg from 'pg';
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import XLSX from 'xlsx';

dotenv.config();

const { Pool } = pg;
const DRY_RUN = !process.argv.includes('--apply');

// ─────────────────────────────────────────────────────────────
// PHẦN 1 — Đọc Excel (tái dùng logic từ gmailUserImportService)
// ─────────────────────────────────────────────────────────────

/** Normalize tên header: lowercase, bỏ khoảng trắng thừa, bỏ NBSP */
function normalizeHeader(h) {
  return String(h)
    .trim()
    .toLowerCase()
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ');
}

const HEADER_ALIASES = {
  room_number: ['room_number', 'room number', 'số phòng', 'so phong', 'room'],
  last_name:   ['last_name', 'last name', 'họ tên', 'ho ten', 'họ và tên'],
  first_name:  ['first_name', 'first name', 'firstname', 'tên', 'ten'],
  language:    ['language', 'ngôn ngữ', 'ngon ngu', 'nationality', 'quốc tịch', 'quoc tich'],
};

function getCellByAliases(row, aliases) {
  for (const [key, val] of Object.entries(row)) {
    if (aliases.includes(normalizeHeader(key))) {
      const s = String(val ?? '').trim();
      if (s) return s;
    }
  }
  return undefined;
}

/** Detect dòng header thật (có "room number" + "last name") */
function rowLooksLikeHeader(row) {
  const joined = row.map((c) => normalizeHeader(String(c ?? ''))).join(' ');
  return joined.includes('room number') && (joined.includes('last name') || joined.includes('last_name'));
}

function sheetToRows(sheet) {
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  if (!matrix.length) return [];

  let headerIdx = -1;
  for (let i = 0; i < Math.min(matrix.length, 40); i++) {
    if (Array.isArray(matrix[i]) && rowLooksLikeHeader(matrix[i])) {
      headerIdx = i;
      break;
    }
  }
  if (headerIdx === -1) {
    return XLSX.utils.sheet_to_json(sheet, { defval: '' });
  }

  const headers = matrix[headerIdx].map((h, idx) => {
    const t = String(h ?? '').trim();
    return t || `__col_${idx}`;
  });

  const out = [];
  for (let r = headerIdx + 1; r < matrix.length; r++) {
    const row = matrix[r];
    if (!row || !row.some((c) => String(c ?? '').trim())) continue;
    const obj = {};
    for (let c = 0; c < headers.length; c++) {
      if (!headers[c].startsWith('__col_')) obj[headers[c]] = row[c];
    }
    out.push(obj);
  }
  return out;
}

/** Buffer → mảng các row từ tất cả sheet trong workbook */
function bufferToRows(buf) {
  const wb = XLSX.read(buf, { type: 'buffer', cellDates: true, raw: false });
  const rows = [];
  for (const name of wb.SheetNames) {
    const sheet = wb.Sheets[name];
    if (sheet) rows.push(...sheetToRows(sheet));
  }
  return rows;
}

// ─────────────────────────────────────────────────────────────
// PHẦN 2 — Tự đoán ngôn ngữ từ tên (fallback khi Excel không có)
// ─────────────────────────────────────────────────────────────

const VIET_DIACRITICS = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

const SURNAMES = {
  Vietnamese: new Set([
    'nguyễn','trần','lê','phạm','hoàng','huỳnh','phan','vũ','võ','đặng',
    'bùi','đỗ','hồ','ngô','dương','lý','đinh','trương','đàm','đào','lâm',
    'thái','tô','trịnh','lưu','thạch','bạch','tạ','cao','kiều','hà',
    // romanized
    'nguyen','tran','le','pham','hoang','huynh','vu','vo','dang','bui',
    'do','ho','ngo','duong','ly','dinh','truong','dam','dao','lam','thai',
    'to','trinh','luu','thach','bach','ta','cao','kieu','ha',
  ]),
  Japanese: new Set([
    'sato','suzuki','takahashi','tanaka','watanabe','ito','yamamoto',
    'nakamura','kobayashi','kato','yoshida','yamada','sasaki','yamaguchi',
    'matsumoto','inoue','kimura','hayashi','shimizu','yamazaki','mori',
    'abe','ikeda','hashimoto','yamashita','ishikawa','nakajima','maeda',
    'fujita','ogawa','okamoto','matsuda','nakagawa','nishimura','fujii',
    'goto','honda','saito','miura','sakamoto','hasegawa','ueda','fujiwara',
  ]),
  Korean: new Set([
    'kim','park','pak','choi','choe','jung','jeong','kang','cho','jo',
    'yoon','yun','jang','chang','lim','im','oh','seo','shin','shim',
    'kwon','hwang','ahn','an','song','han','jeon','baek','bae','moon',
    'hong','noh','no','heo','byun','yoo','ko','ku',
  ]),
  Chinese: new Set([
    'chen','wang','zhang','liu','yang','huang','zhao','wu','zhou','xu',
    'sun','ma','zhu','lin','he','gao','luo','zheng','liang','xie','tang',
    'han','cao','deng','feng','peng','dong','wei','cheng','shi','hu','lu',
    'xiao','jiang','yu','pan','fu','cai','zeng','kong','yao','shen','guo',
    // Overseas Chinese (SE Asia)
    'tan','lim','ong','goh','wong','chan','ng','koh','teo','tay','chua',
    'sim','wee','siew','quek','kwek',
  ]),
  French: new Set([
    'martin','bernard','thomas','petit','robert','richard','durand','dubois',
    'moreau','laurent','simon','michel','lefebvre','lefevre','leroy','roux',
    'david','bertrand','morel','fournier','girard','bonnet','dupont','lambert',
    'fontaine','rousseau','vincent','muller','leclerc','guerin','henry',
    'roussel','nicolas','perrin','morin','mathieu','clement',
  ]),
  Russian: new Set([
    'ivanov','petrov','sidorov','smirnov','kuznetsov','popov','sokolov',
    'lebedev','kozlov','novikov','morozov','volkov','alexeyev','semyonov',
    'egorov','pavlov','zaytsev','fedorov','makarov','korolev','nikitin',
    'belov','solovyov','vinogradov',
  ]),
  Spanish: new Set([
    'garcia','martinez','rodriguez','lopez','gonzalez','fernandez','sanchez',
    'perez','ramirez','torres','flores','diaz','morales','romero','ruiz',
    'reyes','jimenez','alvarez','castillo','vargas','moreno','herrera',
  ]),
  German: new Set([
    'mueller','muller','schmidt','schneider','fischer','weber','meyer',
    'wagner','becker','schulz','hoffmann','richter','bauer','klein',
    'wolf','schroeder','neumann','zimmermann','braun','krueger','hartmann',
  ]),
};

/** Trả về { language, order } — order: 'east-asian' | 'western' */
function detectLanguage(fullName) {
  const parts  = fullName.trim().split(/\s+/);
  const first  = (parts[0] ?? '').toLowerCase().replace(/[^a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi, '');
  const last   = (parts[parts.length - 1] ?? '').toLowerCase().replace(/[^a-z]/gi, '');

  if (VIET_DIACRITICS.test(fullName))       return { language: 'Vietnamese', order: 'east-asian' };
  if (SURNAMES.Vietnamese.has(first))        return { language: 'Vietnamese', order: 'east-asian' };
  if (SURNAMES.Japanese.has(first))          return { language: 'Japanese',   order: 'east-asian' };

  const isKorean  = SURNAMES.Korean.has(first);
  const isChinese = SURNAMES.Chinese.has(first);
  if (isKorean && !isChinese)                return { language: 'Korean',     order: 'east-asian' };
  if (isChinese && !isKorean)                return { language: 'Chinese',    order: 'east-asian' };
  if (isKorean && isChinese) {
    const korFirst = new Set(['kim','park','choi','jung','kang','cho','yoon','jang','lim']);
    return korFirst.has(first)
      ? { language: 'Korean',  order: 'east-asian' }
      : { language: 'Chinese', order: 'east-asian' };
  }

  if (SURNAMES.French.has(last))             return { language: 'French',   order: 'western' };
  if (SURNAMES.Russian.has(last))            return { language: 'Russian',  order: 'western' };
  if (SURNAMES.Spanish.has(last))            return { language: 'Spanish',  order: 'western' };
  if (SURNAMES.German.has(last))             return { language: 'German',   order: 'western' };
  if (SURNAMES.Vietnamese.has(last))         return { language: 'Vietnamese', order: 'east-asian' };
  if (/(?:ov|ev|in|sky|ski|ova|eva|ovna|ovich)$/i.test(last)) {
    return { language: 'Russian', order: 'western' };
  }
  return { language: 'English', order: 'western' };
}

/** Tách last_name / first_name theo thứ tự East Asian hoặc Western */
function splitName(fullName, order) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { lastName: fullName.trim(), firstName: null };
  if (parts.length === 1) return { lastName: parts[0], firstName: null };
  if (order === 'east-asian') {
    return { lastName: parts[0], firstName: parts.slice(1).join(' ') };
  }
  return { lastName: parts[parts.length - 1], firstName: parts.slice(0, -1).join(' ') };
}

// ─────────────────────────────────────────────────────────────
// PHẦN 3 — Kết nối Gmail IMAP (giống gmailUserImportService)
// ─────────────────────────────────────────────────────────────

const BUGGY_SUBJECTS   = new Set(['buggy', 'c.tiếp:buggy']);
const ATTACHMENT_NAME  = 'buggy report.xlsx';
const DEFAULT_DAYS     = 30;

function normalizePassword(raw) {
  return (raw || '').replace(/\s+/g, '').trim();
}

function getImapAuth() {
  const user = process.env.SMTP_USER || process.env.EMAIL_HOST_USER;
  const pass = normalizePassword(process.env.SMTP_PASSWORD || process.env.EMAIL_HOST_PASSWORD);
  if (!user || !pass) return null;
  return { user, pass };
}

function stripReplyPrefixes(subject) {
  let s = subject;
  while (/^(re|fwd|fw):\s*/i.test(s)) s = s.replace(/^(re|fwd|fw):\s*/i, '').trim();
  return s;
}

function normalizeSubject(subject) {
  if (!subject) return '';
  return stripReplyPrefixes(
    subject.normalize('NFC')
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .replace(/\uFF0E/g, '.'),
  ).trim().toLowerCase().replace(/\s*:\s*/g, ':');
}

function isBuggySubject(subject) {
  const n = normalizeSubject(subject);
  return BUGGY_SUBJECTS.has(n) || (n.endsWith(':buggy') && n.length <= 120);
}

function getRecentDays() {
  const raw = process.env.GMAIL_USER_IMPORT_RECENT_DAYS;
  if (!raw) return DEFAULT_DAYS;
  const n = parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_DAYS;
}

/**
 * Kết nối IMAP, thu thập tất cả Buffer từ attachment "Buggy Report.xlsx".
 * @returns {Promise<Array<{uid: number, subject: string, buf: Buffer}>>}
 */
async function fetchAllBuggyAttachments() {
  const auth = getImapAuth();
  if (!auth) throw new Error('Thiếu SMTP_USER / SMTP_PASSWORD trong .env');

  const host = process.env.GMAIL_IMAP_HOST || 'imap.gmail.com';
  const port = parseInt(process.env.GMAIL_IMAP_PORT || '993', 10);
  const days = getRecentDays();
  const since = new Date(Date.now() - days * 86400000);

  console.log(`📬 Kết nối IMAP: ${auth.user} @ ${host}:${port}`);
  console.log(`🔍 Quét mail trong ${days} ngày gần nhất (từ ${since.toISOString().slice(0, 10)})...\n`);

  const imap = new ImapFlow({ host, port, secure: true, auth, logger: false });
  const results = [];

  try {
    await imap.connect();
    const lock = await imap.getMailboxLock('INBOX');
    try {
      const uids = await imap.search({ since }, { uid: true });
      if (!uids || uids.length === 0) {
        console.log('Không tìm thấy mail nào trong khoảng thời gian đã chọn.');
        return results;
      }

      console.log(`   ${uids.length} mail trong khoảng thời gian → lọc subject Buggy...`);
      let found = 0;

      for (const uid of uids) {
        const msg = await imap.fetchOne(uid, { source: true }, { uid: true });
        if (!msg?.source) continue;

        let parsed;
        try { parsed = await simpleParser(msg.source); } catch { continue; }

        if (!isBuggySubject(parsed.subject)) continue;

        const atts = (parsed.attachments || []).filter(
          (a) => a.filename && a.filename.trim().toLowerCase() === ATTACHMENT_NAME,
        );
        if (atts.length === 0) continue;

        for (const att of atts) {
          if (!Buffer.isBuffer(att.content)) continue;
          results.push({ uid: Number(uid), subject: parsed.subject || '', buf: att.content });
          found++;
          console.log(`   ✉️  UID ${uid} — "${parsed.subject}" → 1 attachment (${att.content.length} bytes)`);
        }
      }

      if (found === 0) console.log('   Không tìm thấy attachment "Buggy Report.xlsx" nào phù hợp.');
    } finally {
      lock.release();
    }
  } finally {
    try { await imap.logout(); } catch { /* ignore */ }
  }

  return results;
}

// ─────────────────────────────────────────────────────────────
// PHẦN 4 — Tổng hợp data từ tất cả file Excel
// ─────────────────────────────────────────────────────────────

/**
 * Đọc tất cả rows từ danh sách attachment, gộp theo room_number.
 * Row mới hơn (uid lớn hơn) sẽ ghi đè row cũ cùng room_number.
 * @returns {Map<string, {room: string, langFromExcel: string|null, fullName: string|null}>}
 */
function collectRoomData(attachments) {
  // Sắp xếp theo uid tăng dần để row mới hơn ghi đè đúng
  const sorted = [...attachments].sort((a, b) => a.uid - b.uid);
  /** @type {Map<string, {room: string, langFromExcel: string|null, fullName: string|null, uid: number}>} */
  const map = new Map();

  for (const { uid, buf } of sorted) {
    const rows = bufferToRows(buf);
    for (const raw of rows) {
      const room     = getCellByAliases(raw, HEADER_ALIASES.room_number)?.trim();
      if (!room) continue;

      const lastName  = getCellByAliases(raw, HEADER_ALIASES.last_name)?.trim();
      const firstName = getCellByAliases(raw, HEADER_ALIASES.first_name)?.trim();
      const langRaw   = getCellByAliases(raw, HEADER_ALIASES.language)?.trim();

      // full_name = last_name + " " + first_name (đúng theo thứ tự Excel)
      let fullName = null;
      if (lastName && firstName) {
        fullName = `${lastName} ${firstName}`;
      } else if (lastName) {
        fullName = lastName;
      }

      map.set(room.toLowerCase(), {
        room,
        langFromExcel: langRaw || null,
        fullName,
        uid,
      });
    }
  }

  return map;
}

// ─────────────────────────────────────────────────────────────
// PHẦN 5 — Main
// ─────────────────────────────────────────────────────────────

async function main() {
  // 1. Lấy attachments từ Gmail
  let attachments;
  try {
    attachments = await fetchAllBuggyAttachments();
  } catch (err) {
    console.error('\n❌ Không kết nối được Gmail IMAP:', err.message);
    console.error('   Kiểm tra SMTP_USER, SMTP_PASSWORD trong .env và bật IMAP trong Gmail.\n');
    process.exitCode = 1;
    return;
  }

  if (attachments.length === 0) {
    console.log('\nKhông có dữ liệu để xử lý.');
    return;
  }

  // 2. Gộp data từ tất cả file
  const roomData = collectRoomData(attachments);
  console.log(`\n📊 Tổng số room_number unique từ ${attachments.length} file Excel: ${roomData.size}\n`);

  // 3. Kết nối DB
  const pool = new Pool({
    host:     process.env.DB_HOST,
    port:     parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME,
    user:     process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false }
       : process.env.DB_SSL === 'false' ? false : undefined,
  });

  const client = await pool.connect();
  try {
    // Load tất cả GUEST users hiện tại
    const { rows: guests } = await client.query(
      `SELECT id, room_number, last_name, first_name, full_name, language
       FROM users WHERE role = 'GUEST'`,
    );

    const guestByRoom = new Map(guests.map((g) => [g.room_number.toLowerCase(), g]));

    // 4. Tính toán updates
    const updates   = [];
    const noMatch   = [];
    const noData    = [];

    for (const [roomKey, data] of roomData.entries()) {
      const guest = guestByRoom.get(roomKey);
      if (!guest) {
        noMatch.push(data.room);
        continue;
      }
      if (!data.fullName && !data.langFromExcel) {
        noData.push(data.room);
        continue;
      }

      // Xác định language
      let language  = data.langFromExcel;
      let order     = 'western';
      if (!language && data.fullName) {
        const detected = detectLanguage(data.fullName);
        language = detected.language;
        order    = detected.order;
      } else if (language && data.fullName) {
        // Có language từ Excel nhưng vẫn cần order để tách tên
        const detected = detectLanguage(data.fullName);
        order = detected.order;
        // Override order dựa vào language từ Excel nếu rõ ràng
        const eastAsianLangs = new Set(['Vietnamese','Chinese','Korean','Japanese']);
        order = eastAsianLangs.has(language) ? 'east-asian' : 'western';
      }

      // Tách tên
      let newLastName  = guest.last_name;
      let newFirstName = guest.first_name ?? null;
      let newFullName  = guest.full_name ?? null;

      if (data.fullName) {
        const { lastName, firstName } = splitName(data.fullName, order);
        newLastName  = lastName;
        newFirstName = firstName;
        newFullName  = data.fullName;
      }

      updates.push({
        id:         guest.id,
        room:       data.room,
        oldLang:    guest.language ?? '(null)',
        newLang:    language || 'English',
        oldLast:    guest.last_name,
        newLast:    newLastName,
        oldFirst:   guest.first_name ?? '(null)',
        newFirst:   newFirstName ?? '(null)',
        fullName:   newFullName,
        langSource: data.langFromExcel ? 'Excel' : 'auto-detect',
      });
    }

    // 5. In preview
    console.log(DRY_RUN
      ? '⚠️  DRY-RUN — chỉ preview, chưa ghi DB. Thêm --apply để thực sự update.\n'
      : '🚀  APPLY mode — đang ghi DB...\n',
    );

    if (updates.length > 0) {
      const header = ['Room', 'last_name (cũ→mới)', 'first_name (mới)', 'Language (cũ→mới)', 'Nguồn lang'];
      const display = updates.map((u) => [
        u.room,
        u.oldLast === u.newLast ? u.newLast : `${u.oldLast} → ${u.newLast}`,
        u.newFirst,
        u.oldLang === u.newLang ? u.newLang : `${u.oldLang} → ${u.newLang}`,
        u.langSource,
      ]);
      const widths = header.map((h, i) =>
        Math.max(h.length, ...display.map((r) => r[i].length)),
      );
      const fmt = (row) => row.map((cell, i) => cell.padEnd(widths[i])).join(' │ ');
      console.log(fmt(header));
      console.log(widths.map((w) => '─'.repeat(w)).join('─┼─'));
      display.forEach((r) => console.log(fmt(r)));
      console.log();
    }

    if (noMatch.length > 0) {
      console.log(`⚠️  ${noMatch.length} room từ Excel không tìm thấy GUEST trong DB: ${noMatch.join(', ')}`);
    }

    // 6. Thực hiện UPDATE nếu --apply
    if (!DRY_RUN) {
      let count = 0;
      for (const u of updates) {
        await client.query(
          `UPDATE users
           SET last_name  = $1,
               first_name = $2,
               full_name  = $3,
               language   = $4,
               updated_at = NOW()
           WHERE id = $5`,
          [u.newLast, u.newFirst === '(null)' ? null : u.newFirst, u.fullName, u.newLang, u.id],
        );
        count++;
      }
      console.log(`\n✅  Đã cập nhật ${count} GUEST users.`);
    } else {
      console.log(`ℹ️  (Dry-run) Sẽ cập nhật ${updates.length} GUEST users. Chạy lại với --apply để áp dụng.`);
    }
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('❌ Lỗi:', err);
  process.exitCode = 1;
});
