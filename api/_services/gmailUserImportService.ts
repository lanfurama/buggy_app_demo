/**
 * Poll Gmail (IMAP): subject "C.tiếp:Buggy" (or "Buggy"), attachment "Buggy Report.xlsx" → import guests (mặc định mail 30 ngày, cả read).
 *
 * Env (same Gmail app password as SMTP):
 * - SMTP_USER, SMTP_PASSWORD — or EMAIL_HOST_USER / EMAIL_HOST_PASSWORD
 * - GMAIL_IMAP_HOST (default imap.gmail.com), GMAIL_IMAP_PORT (default 993)
 * - GMAIL_USER_IMPORT_INTERVAL_MS (default 900000 = 15 minutes)
 * - GMAIL_USER_IMPORT_ENABLED=false to disable
 * - GMAIL_USER_IMPORT_UNREAD_ONLY=true — chỉ mail chưa đọc (mặc định: tắt).
 * - GMAIL_USER_IMPORT_RECENT_DAYS=N — cửa sổ ngày (mặc định 30 nếu không set); gồm cả mail đã đọc.
 *
 * Guest import source: subject "C.tiếp:Buggy" or "Buggy" (Re:/Fwd: allowed) + "Buggy Report.xlsx".
 * Luôn tạo user role GUEST (danh sách khách từ PMS — bỏ qua mọi cột Role trong file nếu có).
 *
 * GUEST rows (align with users table + auth):
 * - last_name, room_number required; guest login uses last name + room (no password).
 * - password in DB is typically NULL for guests (see seed_data_intercontinental.sql).
 * - If both check_in and check_out are set, auth enforces now ∈ [check_in, check_out]; if either is NULL, dates are not enforced (legacy).
 */
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import XLSX from 'xlsx';
import dotenv from 'dotenv';
import { userModel, type User } from '../_models/userModel.js';
import logger from '../_utils/logger.js';

dotenv.config();

const FIFTEEN_MIN_MS = 15 * 60 * 1000;

/** Mặc định: quét mail trong N ngày (đã đọc + chưa đọc). Gộp GMAIL_USER_IMPORT_RECENT_DAYS để đổi. */
const DEFAULT_GMAIL_IMPORT_RECENT_DAYS = 30;

/** Normalize Gmail app password (spaces are ignored in auth) */
function normalizePassword(raw: string | undefined): string {
  return (raw || '').replace(/\s+/g, '').trim();
}

function isImportEnabled(): boolean {
  if (process.env.GMAIL_USER_IMPORT_ENABLED === 'false') return false;
  const user = process.env.SMTP_USER || process.env.EMAIL_HOST_USER;
  const pass = normalizePassword(process.env.SMTP_PASSWORD || process.env.EMAIL_HOST_PASSWORD);
  return !!(user && pass);
}

function getImapAuth(): { user: string; pass: string } | null {
  const user = process.env.SMTP_USER || process.env.EMAIL_HOST_USER;
  const pass = normalizePassword(process.env.SMTP_PASSWORD || process.env.EMAIL_HOST_PASSWORD);
  if (!user || !pass) return null;
  return { user, pass };
}

/** Account polled via IMAP (for logs only; never log password). */
function getImapAccountEmail(): string | undefined {
  const u = process.env.SMTP_USER || process.env.EMAIL_HOST_USER;
  return u?.trim() || undefined;
}

/** Map header cell → DB field key */
const HEADER_TO_FIELD: Record<string, keyof Omit<User, 'id' | 'created_at' | 'updated_at'>> = {
  last_name: 'last_name',
  'last name': 'last_name',
  'họ tên': 'last_name',
  'ho ten': 'last_name',
  'họ và tên': 'last_name',
  first_name: 'first_name',
  'first name': 'first_name',
  firstname: 'first_name',
  'tên': 'first_name',
  ten: 'first_name',
  room_number: 'room_number',
  'room number': 'room_number',
  'số phòng': 'room_number',
  'so phong': 'room_number',
  room: 'room_number',
  villa_type: 'villa_type',
  'villa type': 'villa_type',
  'room type': 'villa_type',
  'loại villa': 'villa_type',
  'loai villa': 'villa_type',
  role: 'role',
  'vai trò': 'role',
  'vai tro': 'role',
  password: 'password',
  email: 'email',
  language: 'language',
  'ngôn ngữ': 'language',
  'ngon ngu': 'language',
  nationality: 'language',
  'quốc tịch': 'language',
  'quoc tich': 'language',
  notes: 'notes',
  'ghi chú': 'notes',
  'ghi chu': 'notes',
  check_in: 'check_in',
  'check in': 'check_in',
  'arrival date': 'check_in',
  'ngày check-in': 'check_in',
  'ngay check-in': 'check_in',
  check_out: 'check_out',
  'check out': 'check_out',
  'departure date': 'check_out',
  'ngày check-out': 'check_out',
  'ngay check-out': 'check_out',
  check_in_code: 'check_in_code',
  'mã check-in': 'check_in_code',
  'ma check-in': 'check_in_code',
};

function normalizeHeader(h: string): string {
  return h
    .toString()
    .trim()
    .toLowerCase()
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ');
}

function getCellByHeaderAliases(
  raw: Record<string, unknown>,
  aliases: string[],
): string | undefined {
  for (const [key, val] of Object.entries(raw)) {
    const nk = normalizeHeader(key);
    if (!aliases.includes(nk)) continue;
    const s = String(val ?? '').trim();
    if (s) return s;
  }
  return undefined;
}

function mapRow(raw: Record<string, unknown>): Partial<Omit<User, 'id' | 'created_at' | 'updated_at'>> {
  const out: Partial<Omit<User, 'id' | 'created_at' | 'updated_at'>> = {};
  for (const [key, val] of Object.entries(raw)) {
    const nk = normalizeHeader(key);
    const field = HEADER_TO_FIELD[nk];
    if (!field) continue;
    if (val === null || val === undefined || val === '') continue;
    if (field === 'role') {
      const r = String(val).trim().toUpperCase();
      if (['GUEST', 'ADMIN', 'DRIVER', 'STAFF', 'SUPERVISOR', 'RECEPTION'].includes(r)) {
        out.role = r as User['role'];
      }
      continue;
    }
    if (field === 'check_in' || field === 'check_out') {
      const d = parseDate(val);
      if (d) (out as any)[field] = d;
      continue;
    }
    (out as any)[field] = String(val).trim();
  }
  // Tính full_name = last_name + " " + first_name
  const last = out.last_name?.trim();
  const first = (out.first_name as string | undefined)?.trim();
  if (last && first) {
    out.full_name = `${last} ${first}`;
  } else if (last) {
    out.full_name = last;
  }
  return out;
}

function parseDate(val: unknown): Date | null {
  if (val instanceof Date && !isNaN(val.getTime())) return val;
  if (typeof val === 'number' && !isNaN(val)) {
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed && parsed.y && parsed.y >= 2000) {
      return new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d, parsed.H || 0, parsed.M || 0, parsed.S || 0));
    }
  }
  const s = String(val).trim();
  if (!s) return null;
  const t = Date.parse(s);
  if (!isNaN(t)) return new Date(t);
  return null;
}

/** Resolve password for INSERT: guests match DB seed (NULL unless file supplies one); staff roles need a login password. */
function passwordForRole(
  role: User['role'],
  mappedPassword: string | undefined,
): string | undefined {
  const trimmed = mappedPassword?.trim();
  if (role === 'GUEST') {
    return trimmed || undefined;
  }
  return trimmed || '123';
}

/** Only this workbook is imported for guest users (Buggy mail). */
const GUEST_IMPORT_ATTACHMENT_NAME = 'buggy report.xlsx';

/** After normalize: "C.tiếp:Buggy" or plain "Buggy". */
const BUGGY_IMPORT_SUBJECTS = new Set(['buggy', 'c.tiếp:buggy']);

function stripReplyPrefixes(subject: string): string {
  let s = subject;
  while (/^(re|fwd|fw):\s*/i.test(s)) {
    s = s.replace(/^(re|fwd|fw):\s*/i, '').trim();
  }
  return s;
}

function normalizeMailSubject(subject: string | undefined): string {
  if (!subject) return '';
  return stripReplyPrefixes(
    subject
      .normalize('NFC')
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .replace(/\uFF0E/g, '.'),
  )
    .trim()
    .toLowerCase()
    .replace(/\s*:\s*/g, ':');
}

function isBuggyGuestImportSubject(subject: string | undefined): boolean {
  const n = normalizeMailSubject(subject);
  if (BUGGY_IMPORT_SUBJECTS.has(n)) return true;
  // "…:Buggy" (Outlook/Gmail biến thể tiền tố) — vẫn an toàn cho nội bộ
  if (n.endsWith(':buggy') && n.length <= 120) return true;
  return false;
}

/** UIDs đã xác định không phải mail Buggy — tránh fetch lặp mỗi lần poll (giới hạn bộ nhớ). */
const nonBuggySubjectUids = new Set<number>();

function rememberNonBuggyUid(uid: unknown): void {
  const n = Number(uid);
  if (!Number.isFinite(n)) return;
  if (nonBuggySubjectUids.size > 5000) nonBuggySubjectUids.clear();
  nonBuggySubjectUids.add(n);
}

function resolveRecentDays(): number {
  const raw = process.env.GMAIL_USER_IMPORT_RECENT_DAYS;
  if (raw === undefined || raw === '') return DEFAULT_GMAIL_IMPORT_RECENT_DAYS;
  const parsed = parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_GMAIL_IMPORT_RECENT_DAYS;
}

function getImapSearchQuery(): { seen: false } | { since: Date } {
  if (process.env.GMAIL_USER_IMPORT_UNREAD_ONLY === 'true') {
    return { seen: false };
  }
  const days = resolveRecentDays();
  return { since: new Date(Date.now() - days * 86400000) };
}

function describeImapSearchForLogs(): { searchMode: string; recentDays?: number } {
  if (process.env.GMAIL_USER_IMPORT_UNREAD_ONLY === 'true') {
    return { searchMode: 'unread_only' };
  }
  return { searchMode: 'recent_days', recentDays: resolveRecentDays() };
}

function isGuestImportSpreadsheetName(filename: string): boolean {
  return filename.trim().toLowerCase() === GUEST_IMPORT_ATTACHMENT_NAME;
}

/** Hàng tiêu đề thật (vd. Buggy Report.xlsx: 2 dòng title trước khi có "Room Number" / "Last Name"). */
function rowLooksLikeGuestHeaderRow(row: unknown[]): boolean {
  const cells = row.map((c) => normalizeHeader(String(c ?? '')));
  const joined = cells.join(' ');
  const hasRoom = joined.includes('room number') || joined.includes('room_number')
    || joined.includes('số phòng') || joined.includes('so phong') || joined.includes('room');
  const hasName = joined.includes('last name') || joined.includes('last_name')
    || joined.includes('họ tên') || joined.includes('ho ten') || joined.includes('họ và tên');
  return hasRoom && hasName;
}

function sheetToDataRowsWithDetectedHeader(sheet: XLSX.WorkSheet): Record<string, unknown>[] {
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' }) as unknown[][];
  if (!matrix.length) return [];

  let headerIdx = -1;
  for (let i = 0; i < Math.min(matrix.length, 40); i++) {
    const row = matrix[i];
    if (!Array.isArray(row)) continue;
    if (rowLooksLikeGuestHeaderRow(row)) {
      headerIdx = i;
      break;
    }
  }

  if (headerIdx === -1) {
    return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
  }

  const headerRow = matrix[headerIdx] as unknown[];
  const headers = headerRow.map((h, idx) => {
    const t = String(h ?? '').trim();
    return t || `__col_${idx}`;
  });

  const out: Record<string, unknown>[] = [];
  for (let r = headerIdx + 1; r < matrix.length; r++) {
    const row = matrix[r] as unknown[];
    if (!row || !row.some((c) => String(c ?? '').trim() !== '')) continue;

    const obj: Record<string, unknown> = {};
    for (let c = 0; c < headers.length; c++) {
      const key = headers[c];
      if (key.startsWith('__col_') && !String(headerRow[c] ?? '').trim()) continue;
      obj[key] = row[c];
    }
    out.push(obj);
  }
  return out;
}

function bufferToRows(buf: Buffer, filename: string): Record<string, unknown>[] {
  const lower = filename.toLowerCase();
  const wb = XLSX.read(buf, {
    type: 'buffer',
    cellDates: true,
    raw: false,
  });
  const rows: Record<string, unknown>[] = [];
  for (const name of wb.SheetNames) {
    const sheet = wb.Sheets[name];
    if (!sheet) continue;
    rows.push(...sheetToDataRowsWithDetectedHeader(sheet));
  }
  if (rows.length === 0 && lower.endsWith('.csv')) {
    const sheet = wb.Sheets[wb.SheetNames[0]];
    if (sheet) {
      return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
    }
  }
  return rows;
}

async function importRowsFromAttachment(
  buf: Buffer,
  filename: string,
): Promise<{
  created: number;
  errors: number;
  skipEmptyMapping: number;
  skipExpired: number;
}> {
  let created = 0;
  let errors = 0;
  let skipEmptyMapping = 0;
  let skipExpired = 0;
  const rows = bufferToRows(buf, filename);

  // Đầu ngày hôm nay (local) — khách checkout trước ngày này thì bỏ qua
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  for (const raw of rows) {
    const mapped = mapRow(raw);
    const lastName = mapped.last_name?.trim();
    const room = mapped.room_number?.trim();
    if (!lastName || !room) {
      skipEmptyMapping++;
      continue;
    }

    // Skip dummy/placeholder rows (PMS exports "z" entries as placeholders)
    if (lastName.toLowerCase() === 'z') {
      skipEmptyMapping++;
      continue;
    }

    /** Buggy Report chỉ chứa khách — luôn GUEST, không đọc cột role từ Excel. */
    const role: User['role'] = 'GUEST';
    const checkIn = mapped.check_in ?? null;
    const checkOut = mapped.check_out ?? null;
    if (checkIn && checkOut && checkOut.getTime() < checkIn.getTime()) {
      errors++;
      logger.warn(
        { room_number: room, check_in: checkIn, check_out: checkOut },
        '[GmailUserImport] Skip — check_out must be after check_in',
      );
      continue;
    }

    // Khách đã checkout trước ngày hôm nay → không import
    if (checkOut && checkOut.getTime() < todayStart.getTime()) {
      skipExpired++;
      continue;
    }

    try {
      const code = mapped.check_in_code?.trim();
      await userModel.upsert({
        last_name: lastName,
        first_name: (mapped.first_name as string | undefined)?.trim() || null,
        full_name: (mapped.full_name as string | undefined)?.trim() || null,
        room_number: room,
        villa_type: mapped.villa_type || undefined,
        role,
        password: passwordForRole(role, mapped.password),
        email: mapped.email || null,
        language: mapped.language || 'en',
        notes: mapped.notes || null,
        check_in: checkIn,
        check_out: checkOut,
        check_in_code: code || null,
      });

      created++;
    } catch (e) {
      errors++;
      logger.error({ err: e, room_number: room }, '[GmailUserImport] Row insert failed');
    }
  }

  if (rows.length > 0 && created === 0 && skipEmptyMapping === rows.length) {
    const sampleKeys = Object.keys(rows[0] ?? {})
      .map((k) => String(k).trim())
      .filter(Boolean)
      .slice(0, 20);
    logger.warn(
      { sampleColumnHeaders: sampleKeys },
      '[GmailUserImport] All rows skipped — không đọc được last_name / room_number (dòng 1 Excel phải là tên cột: last_name, room_number, …)',
    );
  }

  return { created, errors, skipEmptyMapping, skipExpired };
}

/**
 * Connect to Gmail IMAP: messages matching subject "C.tiếp:Buggy" or "Buggy" and attachment "Buggy Report.xlsx",
 * create users, mark messages as read on success.
 */
export async function processGmailUserImportInbox(): Promise<void> {
  if (!isImportEnabled()) {
    logger.debug('[GmailUserImport] Disabled or missing SMTP_USER / SMTP_PASSWORD');
    return;
  }
  const auth = getImapAuth();
  if (!auth) return;

  const host = process.env.GMAIL_IMAP_HOST || 'imap.gmail.com';
  const port = parseInt(process.env.GMAIL_IMAP_PORT || '993', 10);

  const client = new ImapFlow({
    host,
    port,
    secure: true,
    auth,
    logger: false,
    connectionTimeout: 15_000,
    greetingTimeout: 10_000,
    socketTimeout: 60_000,
  });

  // Prevent unhandled 'error' event from crashing the process on ECONNRESET
  client.on('error', (err: Error) => {
    logger.error({ gmail: auth.user, err }, '[GmailUserImport] IMAP connection error event');
  });

  try {
    await client.connect();
    const lock = await client.getMailboxLock('INBOX');
    try {
      const searchQuery = getImapSearchQuery();
      const uids = await client.search(searchQuery, { uid: true });
      if (uids === false || uids.length === 0) {
        logger.debug('[GmailUserImport] No messages to scan (IMAP search empty)');
        return;
      }
      const mode =
        'seen' in searchQuery && searchQuery.seen === false
          ? 'unread_only'
          : 'since' in searchQuery && searchQuery.since
            ? `recent_since_${new Date(searchQuery.since).toISOString().slice(0, 10)}`
            : 'custom';
      logger.info(
        { gmail: auth.user, count: uids.length, searchMode: mode },
        '[GmailUserImport] Scanning messages',
      );

      const scanStarted = Date.now();
      let skippedKnownNonBuggy = 0;
      let subjectNotBuggy = 0;
      let buggySubjectNoXlsx = 0;

      // Cap UIDs per run to avoid multi-minute IMAP sessions that exceed Gmail's idle timeout
      const MAX_UIDS_PER_RUN = 500;
      const cappedUids = uids.length > MAX_UIDS_PER_RUN
        ? uids.slice(-MAX_UIDS_PER_RUN)
        : uids;
      if (uids.length > MAX_UIDS_PER_RUN) {
        logger.warn(
          { total: uids.length, processing: MAX_UIDS_PER_RUN },
          '[GmailUserImport] UID count capped to avoid long IMAP session',
        );
      }

      // Bước 1a: Fetch CHỈ envelope (subject) — nhanh, giảm 90%+ round-trip data
      const buggyUids: number[] = [];
      for (const uid of cappedUids) {
        const uidNum = Number(uid);
        if (Number.isFinite(uidNum) && nonBuggySubjectUids.has(uidNum)) {
          skippedKnownNonBuggy++;
          continue;
        }
        try {
          const msg = await client.fetchOne(uid, { envelope: true }, { uid: true }) as any;
          if (!msg?.envelope) continue;
          if (!isBuggyGuestImportSubject(msg.envelope.subject)) {
            rememberNonBuggyUid(uidNum);
            subjectNotBuggy++;
            continue;
          }
          buggyUids.push(uidNum);
        } catch (e) {
          logger.warn({ gmail: auth.user, err: e, uid }, '[GmailUserImport] Envelope fetch failed, skipping UID');
        }
      }

      logger.info(
        {
          gmail: auth.user,
          totalScanned: cappedUids.length,
          skippedKnownNonBuggy,
          subjectNotBuggy,
          buggySubjectCount: buggyUids.length,
          elapsedMs: Date.now() - scanStarted,
        },
        '[GmailUserImport] Envelope scan complete, fetching full source for Buggy mails',
      );

      // Bước 1b: Fetch full source CHỈ cho mail có subject Buggy (thường rất ít)
      type BuggyAtt = { uid: number; buf: Buffer; filename: string; subject: string };
      const buggyAttachments: BuggyAtt[] = [];

      for (const uid of buggyUids) {
        try {
          const msg = await client.fetchOne(uid, { source: true }, { uid: true });
          if (!msg || !msg.source) continue;

          const parsed = await simpleParser(msg.source);
          const attachments =
            parsed.attachments?.filter((a) => a.filename && isGuestImportSpreadsheetName(a.filename)) || [];
          if (attachments.length === 0) {
            buggySubjectNoXlsx++;
            logger.info(
              { gmail: auth.user, uid, subject: parsed.subject },
              '[GmailUserImport] No "Buggy Report.xlsx" attachment — leaving unread',
            );
            continue;
          }
          for (const att of attachments) {
            if (!Buffer.isBuffer(att.content)) continue;
            buggyAttachments.push({
              uid,
              buf: att.content,
              filename: att.filename || 'import.bin',
              subject: parsed.subject || '',
            });
          }
        } catch (e) {
          logger.warn({ gmail: auth.user, err: e, uid }, '[GmailUserImport] Source fetch failed, skipping UID');
        }
      }

      // Bước 2: Import CHỈ email mới nhất có Buggy Report.xlsx (tránh email cũ ghi đè ngày mới)
      if (buggyAttachments.length === 0) {
        logger.debug({ gmail: auth.user }, '[GmailUserImport] Không tìm thấy Buggy Report.xlsx nào');
      } else {
        buggyAttachments.sort((a, b) => b.uid - a.uid);
        const att = buggyAttachments[0]; // Chỉ lấy email mới nhất
        logger.info(
          { gmail: auth.user, uid: att.uid, subject: att.subject, filename: att.filename, totalFound: buggyAttachments.length, skippedOlder: buggyAttachments.length - 1 },
          '[GmailUserImport] Importing latest attachment only',
        );
        const r = await importRowsFromAttachment(att.buf, att.filename);
        logger.info({ gmail: auth.user, uid: att.uid, filename: att.filename, ...r }, '[GmailUserImport] Attachment processed');

        // Xoá guest đã checkout trước ngày hôm nay khỏi DB
        try {
          const deleted = await userModel.deleteGuestsCheckedOutBefore(new Date());
          if (deleted > 0) {
            logger.info({ gmail: auth.user, deletedExpired: deleted }, '[GmailUserImport] Deleted guests with past checkout');
          }
        } catch (cleanupErr) {
          logger.error({ err: cleanupErr }, '[GmailUserImport] Failed to cleanup expired guests');
        }
        // Mark all Buggy emails as read (cả cũ lẫn mới)
        for (const a of buggyAttachments) {
          try {
            await client.messageFlagsAdd(a.uid, ['\\Seen'], { uid: true });
          } catch (flagErr) {
            logger.warn({ gmail: auth.user, uid: a.uid, err: flagErr }, '[GmailUserImport] Could not mark as Seen');
          }
        }
      }

      logger.info(
        {
          gmail: auth.user,
          durationMs: Date.now() - scanStarted,
          totalInSearch: uids.length,
          uidsCapped: uids.length > MAX_UIDS_PER_RUN,
          skippedKnownNonBuggy,
          buggySubjectCount: buggyUids.length,
          subjectNotBuggy,
          buggySubjectNoXlsx,
          buggyAttachmentsFound: buggyAttachments.length,
        },
        '[GmailUserImport] Inbox scan pass hoàn tất',
      );
    } finally {
      lock.release();
    }
  } catch (e) {
    logger.error({ gmail: auth.user, err: e }, '[GmailUserImport] IMAP error');
  } finally {
    try {
      await client.logout();
    } catch {
      /* ignore */
    }
  }
}

let intervalId: ReturnType<typeof setInterval> | null = null;
let pollInFlight = false;

export function startGmailUserImportScheduler(): void {
  if (!isImportEnabled()) {
    logger.warn('[GmailUserImport] Not started — set SMTP_USER and SMTP_PASSWORD (Gmail app password)');
    return;
  }
  if (intervalId) return;

  const ms = Math.max(60_000, parseInt(process.env.GMAIL_USER_IMPORT_INTERVAL_MS || String(FIFTEEN_MIN_MS), 10) || FIFTEEN_MIN_MS);

  logger.info(
    {
      gmail: getImapAccountEmail(),
      intervalMs: ms,
      ...describeImapSearchForLogs(),
    },
    '[GmailUserImport] Scheduler started',
  );

  const guardedPoll = async () => {
    if (pollInFlight) {
      logger.warn('[GmailUserImport] Previous poll still running — skipping this interval');
      return;
    }
    pollInFlight = true;
    try {
      await processGmailUserImportInbox();
    } finally {
      pollInFlight = false;
    }
  };

  void guardedPoll();
  intervalId = setInterval(() => {
    void guardedPoll();
  }, ms);
}
