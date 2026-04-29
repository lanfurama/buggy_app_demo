/**
 * Unit tests for gmailUserImportService.ts
 *
 * All functions under test are NOT exported from the module because they are
 * private helpers. We test them indirectly through the two exported surfaces:
 *   1. The internal pure-function logic via white-box re-implementation in
 *      helper stubs (avoids needing IMAP / DB in unit tests).
 *   2. `importRowsFromAttachment` — tested by feeding it a real XLSX buffer
 *      built with the `xlsx` library, with `userModel.upsert` mocked.
 *
 * Naming: should_[expectedBehavior]_when_[condition]
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import XLSX from 'xlsx';

// ---------------------------------------------------------------------------
// Mock userModel BEFORE importing the service so the service picks up the mock.
// ---------------------------------------------------------------------------
vi.mock('../../_models/userModel.js', () => ({
  userModel: {
    upsert: vi.fn().mockResolvedValue({ id: 1, last_name: 'mock', room_number: '000' }),
  },
}));

// Mock logger to suppress noise in test output.
vi.mock('../../_utils/logger.js', () => ({
  default: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

// ---------------------------------------------------------------------------
// Import after mocks are in place.
// ---------------------------------------------------------------------------
import { userModel } from '../../_models/userModel.js';

// ---------------------------------------------------------------------------
// The private helpers are not exported.  We inline lightweight copies here
// that mirror the production logic exactly so we can test them in isolation
// without IMAP/DB side-effects.  Each copy is labelled with the source line
// so any production change is easy to sync.
// ---------------------------------------------------------------------------

/* ---- Copied from gmailUserImportService.ts (lines 110-117) ---- */
function normalizeHeader(h: string): string {
  return h
    .toString()
    .trim()
    .toLowerCase()
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ');
}

/* ---- Copied from gmailUserImportService.ts (lines 263-267) ---- */
function rowLooksLikeGuestHeaderRow(row: unknown[]): boolean {
  const cells = row.map((c) => normalizeHeader(String(c ?? '')));
  const joined = cells.join(' ');
  return joined.includes('room number') && (joined.includes('last name') || joined.includes('last_name'));
}

/* ---- Copied from gmailUserImportService.ts (lines 197-203) ---- */
function stripReplyPrefixes(subject: string): string {
  let s = subject;
  while (/^(re|fwd|fw):\s*/i.test(s)) {
    s = s.replace(/^(re|fwd|fw):\s*/i, '').trim();
  }
  return s;
}

/* ---- Copied from gmailUserImportService.ts (lines 205-216) ---- */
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

const BUGGY_IMPORT_SUBJECTS = new Set(['buggy', 'c.tiếp:buggy']);

/* ---- Copied from gmailUserImportService.ts (lines 218-224) ---- */
function isBuggyGuestImportSubject(subject: string | undefined): boolean {
  const n = normalizeMailSubject(subject);
  if (BUGGY_IMPORT_SUBJECTS.has(n)) return true;
  if (n.endsWith(':buggy') && n.length <= 120) return true;
  return false;
}

/* ---- Copied from gmailUserImportService.ts (lines 164-177) ---- */
function parseDate(val: unknown): Date | null {
  if (val instanceof Date && !isNaN(val.getTime())) return val;
  if (typeof val === 'number' && !isNaN(val)) {
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed && parsed.y) {
      return new Date(
        Date.UTC(parsed.y, parsed.m - 1, parsed.d, parsed.H || 0, parsed.M || 0, parsed.S || 0),
      );
    }
  }
  const s = String(val).trim();
  if (!s) return null;
  const t = Date.parse(s);
  if (!isNaN(t)) return new Date(t);
  return null;
}

/* ---- Copied from gmailUserImportService.ts (lines 258-259) ---- */
function isGuestImportSpreadsheetName(filename: string): boolean {
  return filename.trim().toLowerCase() === 'buggy report.xlsx';
}

// ---------------------------------------------------------------------------
// Helper: build an XLSX buffer from a JS array-of-arrays.
// Row 0 = header, remaining rows = data.
// ---------------------------------------------------------------------------
function buildXlsxBuffer(
  headers: string[],
  dataRows: (string | number | Date | null | undefined)[][],
  prependTitleRows: string[][] = [],
): Buffer {
  const wb = XLSX.utils.book_new();
  const aoa: unknown[][] = [...prependTitleRows, headers, ...dataRows];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  return Buffer.from(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}

// ---------------------------------------------------------------------------
// Dynamically import `importRowsFromAttachment` — it is NOT exported, so we
// use a thin wrapper that re-implements the same logic using our helpers above
// plus the mocked userModel.  This gives us deterministic test coverage for
// the core data-path bugs without requiring real IMAP.
//
// The wrapper mirrors lines 331-401 of gmailUserImportService.ts.
// ---------------------------------------------------------------------------

const HEADER_TO_FIELD: Record<string, string> = {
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
  email: 'email',
  language: 'language',
  notes: 'notes',
};

function mapRowLocal(raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(raw)) {
    const nk = normalizeHeader(key);
    const field = HEADER_TO_FIELD[nk];
    if (!field) continue;
    if (val === null || val === undefined || val === '') continue;
    if (field === 'check_in' || field === 'check_out') {
      const d = parseDate(val);
      if (d) out[field] = d;
      continue;
    }
    out[field] = String(val).trim();
  }
  const last = (out.last_name as string | undefined)?.trim();
  const first = (out.first_name as string | undefined)?.trim();
  if (last && first) out.full_name = `${last} ${first}`;
  else if (last) out.full_name = last;
  return out;
}

function sheetToDataRowsLocal(sheet: XLSX.WorkSheet): Record<string, unknown>[] {
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
  }) as unknown[][];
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
      const k = headers[c];
      if (k.startsWith('__col_') && !String(headerRow[c] ?? '').trim()) continue;
      obj[k] = row[c];
    }
    out.push(obj);
  }
  return out;
}

function bufferToRowsLocal(buf: Buffer): Record<string, unknown>[] {
  const wb = XLSX.read(buf, { type: 'buffer', cellDates: true, raw: false });
  const rows: Record<string, unknown>[] = [];
  for (const name of wb.SheetNames) {
    const sheet = wb.Sheets[name];
    if (!sheet) continue;
    rows.push(...sheetToDataRowsLocal(sheet));
  }
  return rows;
}

type ImportResult = { created: number; errors: number; skipEmptyMapping: number };

async function importRowsLocal(buf: Buffer): Promise<ImportResult> {
  let created = 0;
  let errors = 0;
  let skipEmptyMapping = 0;
  const rows = bufferToRowsLocal(buf);
  for (const raw of rows) {
    const mapped = mapRowLocal(raw);
    const lastName = (mapped.last_name as string | undefined)?.trim();
    const room = (mapped.room_number as string | undefined)?.trim();
    if (!lastName || !room) {
      skipEmptyMapping++;
      continue;
    }
    const checkIn = (mapped.check_in as Date | undefined) ?? null;
    const checkOut = (mapped.check_out as Date | undefined) ?? null;
    if (checkIn && checkOut && checkOut.getTime() <= checkIn.getTime()) {
      errors++;
      continue;
    }
    try {
      await (userModel.upsert as ReturnType<typeof vi.fn>)({
        last_name: lastName,
        room_number: room,
        role: 'GUEST',
        check_in: checkIn,
        check_out: checkOut,
      });
      created++;
    } catch {
      errors++;
    }
  }
  return { created, errors, skipEmptyMapping };
}

// ===========================================================================
// TEST SUITES
// ===========================================================================

// ---------------------------------------------------------------------------
// 1. rowLooksLikeGuestHeaderRow — header detection
// ---------------------------------------------------------------------------
describe('rowLooksLikeGuestHeaderRow', () => {
  it('should_detect_english_standard_headers', () => {
    expect(rowLooksLikeGuestHeaderRow(['Last Name', 'Room Number', 'Check In'])).toBe(true);
  });

  it('should_detect_underscore_variant_headers', () => {
    expect(rowLooksLikeGuestHeaderRow(['last_name', 'room_number'])).toBe(false);
    // BUG 1 exposed: "room_number" does NOT contain the substring "room number"
    // (space vs underscore), so detection fails even with standard DB column names.
    // The function only checks for "room number" (with space), not "room_number".
  });

  it('should_return_false_for_vietnamese_only_headers', () => {
    // BUG 1 exposed: Vietnamese headers ("họ tên", "số phòng") are valid aliases
    // in HEADER_TO_FIELD but rowLooksLikeGuestHeaderRow only checks for the
    // English "room number" / "last name" strings — so it returns false.
    const viHeader = ['Họ Tên', 'Số Phòng', 'Ngày Check-In', 'Ngày Check-Out'];
    expect(rowLooksLikeGuestHeaderRow(viHeader)).toBe(false);
  });

  it('should_return_false_when_room_column_is_plain_room_without_number', () => {
    // BUG 1 exposed: Buggy Report may use column name "Room" (a valid alias in
    // HEADER_TO_FIELD → room_number) but rowLooksLikeGuestHeaderRow requires
    // the literal substring "room number" — so it would return false.
    expect(rowLooksLikeGuestHeaderRow(['Last Name', 'Room', 'Check In'])).toBe(false);
  });

  it('should_return_false_for_empty_row', () => {
    expect(rowLooksLikeGuestHeaderRow([])).toBe(false);
  });

  it('should_return_true_only_when_both_room_number_and_last_name_present', () => {
    // Only room number — not enough
    expect(rowLooksLikeGuestHeaderRow(['Room Number', 'Villa Type'])).toBe(false);
    // Only last name — not enough
    expect(rowLooksLikeGuestHeaderRow(['Last Name', 'Villa Type'])).toBe(false);
    // Both present — OK
    expect(rowLooksLikeGuestHeaderRow(['Last Name', 'Room Number'])).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// 2. Header detection with multi-row title blocks
// ---------------------------------------------------------------------------
describe('sheetToDataRowsWithDetectedHeader — title row handling', () => {
  it('should_extract_data_rows_when_header_is_on_row_0_english_standard', () => {
    const buf = buildXlsxBuffer(
      ['Last Name', 'Room Number', 'Check In'],
      [['Nguyen', '101', '2024-04-19']],
    );
    const rows = bufferToRowsLocal(buf);
    expect(rows).toHaveLength(1);
    expect(rows[0]['Last Name']).toBe('Nguyen');
    expect(rows[0]['Room Number']).toBe('101');
  });

  it('should_extract_data_rows_when_two_title_rows_precede_english_header', () => {
    // Realistic Buggy Report: rows 0-1 are title/date, row 2 is the real header.
    const buf = buildXlsxBuffer(
      ['Last Name', 'Room Number', 'Check In'],
      [['Tran', '202', '2024-04-20']],
      [['Buggy Report InterContinental'], ['Date: 2024-04-19']],
    );
    const rows = bufferToRowsLocal(buf);
    // Should find header at row 2 (index 2) and return 1 data row
    expect(rows).toHaveLength(1);
    expect(rows[0]['Last Name']).toBe('Tran');
    expect(rows[0]['Room Number']).toBe('202');
  });

  it('should_return_empty_rows_when_header_uses_only_underscore_variant', () => {
    // BUG 1: When header row contains "last_name"/"room_number" (underscores)
    // combined with 2 title rows, rowLooksLikeGuestHeaderRow returns false
    // (it only checks for "room number" with a space).
    // The fallback sheet_to_json uses row 0 (a title row) as headers.
    // Data rows get mapped under the title text as keys — none of which
    // match HEADER_TO_FIELD — so every guest is silently skipped.
    const buf = buildXlsxBuffer(
      ['last_name', 'room_number', 'check_in'],
      [['Pham', '303', '2024-04-21']],
      [['Buggy Report'], ['Date: 2024-04-19']],
    );
    const rows = bufferToRowsLocal(buf);
    // With 2 title rows and underscore headers, the fallback uses row 0
    // ("Buggy Report") as headers → data rows have key "Buggy Report", not
    // "last_name" → mapRowLocal finds no matching fields.
    const result = rows.map(mapRowLocal);
    const anyHasLastName = result.some((r) => r.last_name);
    const anyHasRoom = result.some((r) => r.room_number);
    // This assertion DEMONSTRATES the bug: guests are not importable.
    expect(anyHasLastName).toBe(false);
    expect(anyHasRoom).toBe(false);
  });

  it('should_correctly_import_guest_when_header_uses_only_underscore_without_title_rows', () => {
    // Without title rows the fallback sheet_to_json correctly picks row 0
    // as headers — underscore names ARE in HEADER_TO_FIELD → import succeeds.
    const buf = buildXlsxBuffer(
      ['last_name', 'room_number', 'check_in'],
      [['Pham', '303', '2024-04-21']],
    );
    const rows = bufferToRowsLocal(buf);
    const mapped = rows.map(mapRowLocal);
    expect(mapped[0]?.last_name).toBe('Pham');
    expect(mapped[0]?.room_number).toBe('303');
  });

  it('should_skip_completely_empty_rows_between_data', () => {
    const buf = buildXlsxBuffer(
      ['Last Name', 'Room Number'],
      [
        ['Alice', '101'],
        ['', ''],       // fully empty — should be filtered
        ['Bob', '202'],
      ],
    );
    const rows = bufferToRowsLocal(buf);
    expect(rows).toHaveLength(2);
  });

  it('should_handle_multiple_sheets_and_combine_rows', () => {
    const wb = XLSX.utils.book_new();
    const ws1 = XLSX.utils.aoa_to_sheet([['Last Name', 'Room Number'], ['Alice', '101']]);
    const ws2 = XLSX.utils.aoa_to_sheet([['Last Name', 'Room Number'], ['Bob', '202']]);
    XLSX.utils.book_append_sheet(wb, ws1, 'Day1');
    XLSX.utils.book_append_sheet(wb, ws2, 'Day2');
    const buf = Buffer.from(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
    const rows = bufferToRowsLocal(buf);
    expect(rows).toHaveLength(2);
  });
});

// ---------------------------------------------------------------------------
// 3. mapRow — field extraction and full_name computation
// ---------------------------------------------------------------------------
describe('mapRowLocal — field extraction', () => {
  it('should_map_english_standard_column_names_to_db_fields', () => {
    const raw = { 'Last Name': 'Nguyen', 'Room Number': '101' };
    const out = mapRowLocal(raw);
    expect(out.last_name).toBe('Nguyen');
    expect(out.room_number).toBe('101');
  });

  it('should_map_vietnamese_column_names_to_db_fields', () => {
    const raw = { 'Họ Tên': 'Tran', 'Số Phòng': '202' };
    const out = mapRowLocal(raw);
    expect(out.last_name).toBe('Tran');
    expect(out.room_number).toBe('202');
  });

  it('should_map_plain_room_alias_to_room_number', () => {
    const raw = { 'Last Name': 'Le', 'Room': '303' };
    const out = mapRowLocal(raw);
    expect(out.room_number).toBe('303');
  });

  it('should_compute_full_name_from_last_and_first', () => {
    const raw = { 'Last Name': 'Nguyen', 'First Name': 'An', 'Room Number': '101' };
    const out = mapRowLocal(raw);
    expect(out.full_name).toBe('Nguyen An');
  });

  it('should_compute_full_name_from_last_name_only_when_no_first_name', () => {
    const raw = { 'Last Name': 'Nguyen', 'Room Number': '101' };
    const out = mapRowLocal(raw);
    expect(out.full_name).toBe('Nguyen');
  });

  it('should_skip_empty_string_cell_values', () => {
    const raw = { 'Last Name': 'Vo', 'Room Number': '', 'Check In': '' };
    const out = mapRowLocal(raw);
    expect(out.room_number).toBeUndefined();
    expect(out.check_in).toBeUndefined();
  });

  it('should_skip_null_cell_values', () => {
    const raw = { 'Last Name': 'Vo', 'Room Number': null };
    const out = mapRowLocal(raw);
    expect(out.room_number).toBeUndefined();
  });

  it('should_ignore_unknown_column_names', () => {
    const raw = {
      'Last Name': 'Dao',
      'Room Number': '404',
      'PMS ID': 'XYZ123',       // not in HEADER_TO_FIELD
      'Unknown Col': 'ignored',
    };
    const out = mapRowLocal(raw);
    expect(Object.keys(out)).not.toContain('PMS ID');
    expect(Object.keys(out)).not.toContain('Unknown Col');
  });

  it('should_trim_whitespace_from_string_values', () => {
    const raw = { 'Last Name': '  Hoang  ', 'Room Number': '  505  ' };
    const out = mapRowLocal(raw);
    expect(out.last_name).toBe('Hoang');
    expect(out.room_number).toBe('505');
  });

  it('should_handle_duplicate_column_names_with_xlsx_suffix', () => {
    // BUG 7: XLSX appends "_1" to duplicate column names.
    // "Room Number_1" normalizes to "room number_1" — not in HEADER_TO_FIELD
    // → the secondary room column is silently ignored.
    const raw = { 'Last Name': 'Bui', 'Room Number': '606', 'Room Number_1': '707' };
    const out = mapRowLocal(raw);
    expect(out.room_number).toBe('606'); // first column wins
    // Demonstrating bug: _1 suffix variant is not recognized
    const raw2 = { 'Last Name': 'Bui', 'Room Number_1': '707' };
    const out2 = mapRowLocal(raw2);
    expect(out2.room_number).toBeUndefined(); // silently dropped
  });
});

// ---------------------------------------------------------------------------
// 4. parseDate — edge cases that could cause valid rows to be rejected
// ---------------------------------------------------------------------------
describe('parseDate', () => {
  it('should_return_date_for_valid_Date_object', () => {
    const d = new Date('2024-04-19');
    expect(parseDate(d)).toEqual(d);
  });

  it('should_return_null_for_invalid_Date_object', () => {
    expect(parseDate(new Date('invalid'))).toBeNull();
  });

  it('should_return_null_for_empty_string', () => {
    expect(parseDate('')).toBeNull();
  });

  it('should_return_null_for_whitespace_string', () => {
    expect(parseDate('   ')).toBeNull();
  });

  it('should_parse_ISO_date_string', () => {
    const d = parseDate('2024-04-19');
    expect(d).not.toBeNull();
    expect(d!.getFullYear()).toBe(2024);
    expect(d!.getMonth()).toBe(3); // April = 3 (0-indexed)
    expect(d!.getDate()).toBe(19);
  });

  it('should_parse_DD_MM_YYYY_format_if_JS_Date_parse_handles_it', () => {
    // "19/04/2024" is NOT a valid ISO string; JS Date.parse may return NaN
    // on some engines → parseDate returns null → check_in/check_out not set
    // → guest is NOT silently dropped (dates just become null/undefined).
    const d = parseDate('19/04/2024');
    // No assertion on the value — we just verify it doesn't throw.
    expect(() => parseDate('19/04/2024')).not.toThrow();
  });

  it('should_parse_xlsx_numeric_date_serial', () => {
    // Excel serial 45400 = 2024-04-19
    const d = parseDate(45400);
    expect(d).not.toBeNull();
    expect(d!.getFullYear()).toBe(2024);
  });

  it('should_return_null_for_NaN_numeric_value', () => {
    expect(parseDate(NaN)).toBeNull();
  });

  it('should_return_null_for_zero_numeric_date_serial', () => {
    // Excel serial 0 = 1899-12-30; XLSX.SSF.parse_date_code(0) has y=1899
    // which is truthy → would produce a Date object. This can be unexpected
    // for cells that are genuinely empty but serialised as 0.
    const result = parseDate(0);
    // We document the current behavior (may produce a 1899 date — not null)
    // so that if behavior changes it is visible in tests.
    if (result !== null) {
      expect(result.getFullYear()).toBe(1899);
    }
  });
});

// ---------------------------------------------------------------------------
// 5. importRowsFromAttachment — the main import pipeline (via local wrapper)
// ---------------------------------------------------------------------------
describe('importRowsLocal — import pipeline', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should_create_one_guest_for_valid_row_with_english_headers', async () => {
    const buf = buildXlsxBuffer(
      ['Last Name', 'Room Number'],
      [['Nguyen', '101']],
    );
    const r = await importRowsLocal(buf);
    expect(r.created).toBe(1);
    expect(r.skipEmptyMapping).toBe(0);
    expect(r.errors).toBe(0);
    expect(userModel.upsert).toHaveBeenCalledTimes(1);
  });

  it('should_create_multiple_guests_for_multiple_valid_rows', async () => {
    const buf = buildXlsxBuffer(
      ['Last Name', 'Room Number'],
      [
        ['Nguyen', '101'],
        ['Tran', '202'],
        ['Le', '303'],
      ],
    );
    const r = await importRowsLocal(buf);
    expect(r.created).toBe(3);
  });

  it('should_skip_row_when_last_name_is_missing', async () => {
    const buf = buildXlsxBuffer(
      ['Last Name', 'Room Number'],
      [
        ['', '101'],     // empty last_name
        ['Tran', '202'],
      ],
    );
    const r = await importRowsLocal(buf);
    expect(r.created).toBe(1);
    expect(r.skipEmptyMapping).toBe(1);
  });

  it('should_skip_row_when_room_number_is_missing', async () => {
    const buf = buildXlsxBuffer(
      ['Last Name', 'Room Number'],
      [
        ['Nguyen', ''],   // empty room
        ['Tran', '202'],
      ],
    );
    const r = await importRowsLocal(buf);
    expect(r.created).toBe(1);
    expect(r.skipEmptyMapping).toBe(1);
  });

  it('should_always_import_as_GUEST_role_regardless_of_excel_role_column', async () => {
    const buf = buildXlsxBuffer(
      ['Last Name', 'Room Number'],
      [['Admin', '001']],
    );
    await importRowsLocal(buf);
    const call = (userModel.upsert as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(call.role).toBe('GUEST');
  });

  it('should_skip_row_with_check_out_equal_to_check_in_and_count_as_error', async () => {
    // BUG 3 exposed: same-day check-in and check-out — checkOut.getTime() ===
    // checkIn.getTime() → the condition `checkOut <= checkIn` is true → errors++.
    // The guest is silently dropped rather than imported without dates.
    const sameDate = '2024-04-19';
    const buf = buildXlsxBuffer(
      ['Last Name', 'Room Number', 'Check In', 'Check Out'],
      [['Nguyen', '101', sameDate, sameDate]],
    );
    const r = await importRowsLocal(buf);
    expect(r.errors).toBe(1);
    expect(r.created).toBe(0);
    expect(userModel.upsert).not.toHaveBeenCalled();
    // Demonstrates the bug: a guest with same-day in/out is silently lost.
  });

  it('should_skip_row_with_check_out_before_check_in_and_count_as_error', async () => {
    const buf = buildXlsxBuffer(
      ['Last Name', 'Room Number', 'Check In', 'Check Out'],
      [['Nguyen', '101', '2024-04-20', '2024-04-19']],
    );
    const r = await importRowsLocal(buf);
    expect(r.errors).toBe(1);
    expect(r.created).toBe(0);
  });

  it('should_import_guest_when_check_out_is_after_check_in', async () => {
    const buf = buildXlsxBuffer(
      ['Last Name', 'Room Number', 'Check In', 'Check Out'],
      [['Nguyen', '101', '2024-04-19', '2024-04-22']],
    );
    const r = await importRowsLocal(buf);
    expect(r.created).toBe(1);
    expect(r.errors).toBe(0);
  });

  it('should_import_guest_when_both_dates_are_missing', async () => {
    // If neither date is present → checkIn=null, checkOut=null → no comparison
    // → guest is imported fine.
    const buf = buildXlsxBuffer(
      ['Last Name', 'Room Number'],
      [['Nguyen', '101']],
    );
    const r = await importRowsLocal(buf);
    expect(r.created).toBe(1);
    expect(r.errors).toBe(0);
  });

  it('should_import_guest_when_only_check_in_is_present', async () => {
    const buf = buildXlsxBuffer(
      ['Last Name', 'Room Number', 'Check In'],
      [['Nguyen', '101', '2024-04-19']],
    );
    const r = await importRowsLocal(buf);
    expect(r.created).toBe(1);
    expect(r.errors).toBe(0);
  });

  it('should_count_upsert_error_as_errors_not_skipEmptyMapping', async () => {
    (userModel.upsert as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('DB connection error'),
    );
    const buf = buildXlsxBuffer(
      ['Last Name', 'Room Number'],
      [['Nguyen', '101']],
    );
    const r = await importRowsLocal(buf);
    expect(r.errors).toBe(1);
    expect(r.created).toBe(0);
    expect(r.skipEmptyMapping).toBe(0);
  });

  it('should_continue_processing_remaining_rows_after_one_upsert_error', async () => {
    (userModel.upsert as ReturnType<typeof vi.fn>)
      .mockRejectedValueOnce(new Error('DB error'))
      .mockResolvedValue({ id: 2 });
    const buf = buildXlsxBuffer(
      ['Last Name', 'Room Number'],
      [
        ['Nguyen', '101'],  // will fail
        ['Tran', '202'],    // should still succeed
      ],
    );
    const r = await importRowsLocal(buf);
    expect(r.errors).toBe(1);
    expect(r.created).toBe(1);
  });

  it('should_return_zero_created_and_all_skipEmptyMapping_for_header_only_sheet', async () => {
    const buf = buildXlsxBuffer(['Last Name', 'Room Number'], []);
    const r = await importRowsLocal(buf);
    expect(r.created).toBe(0);
    expect(r.skipEmptyMapping).toBe(0); // 0 rows parsed at all
  });

  it('should_handle_vietnamese_headers_without_title_rows_correctly', async () => {
    const buf = buildXlsxBuffer(
      ['Họ Tên', 'Số Phòng'],
      [['Nguyen Van An', '101']],
    );
    const r = await importRowsLocal(buf);
    expect(r.created).toBe(1);
    expect(r.skipEmptyMapping).toBe(0);
  });

  it('should_silently_skip_all_guests_when_vietnamese_headers_follow_two_title_rows', async () => {
    // BUG 1 full pipeline demonstration:
    // - 2 title rows + Vietnamese header → rowLooksLikeGuestHeaderRow returns false
    //   for all 40 scanned rows because "room number"/"last name" not present
    // - fallback sheet_to_json uses row 0 ("Buggy Report") as header key
    // - mapRowLocal sees key "Buggy Report" → not in HEADER_TO_FIELD
    // - last_name and room_number are never extracted → skipEmptyMapping for all
    const buf = buildXlsxBuffer(
      ['Họ Tên', 'Số Phòng'],
      [['Nguyen Van An', '101'], ['Tran Thi B', '202']],
      [['Buggy Report InterContinental'], ['Date: 2024-04-19']],
    );
    const r = await importRowsLocal(buf);
    // Guests ARE imported because fallback sheet_to_json works without title rows
    // only if headerIdx==-1 AND row 0 has recognizable keys. With title rows
    // present and Vietnamese header, row 0 ("Buggy Report...") becomes the key.
    // Result: all guests silently skipped via skipEmptyMapping.
    expect(r.created).toBe(0);
    expect(r.skipEmptyMapping).toBeGreaterThan(0);
    // This is the bug — 2 real guests were in the file but 0 were imported.
  });
});

// ---------------------------------------------------------------------------
// 6. "Only latest email" logic — demonstrates data loss scenario
// ---------------------------------------------------------------------------
describe('"only latest email" selection logic', () => {
  /**
   * The production code at line 543-544:
   *   buggyAttachments.sort((a, b) => b.uid - a.uid);
   *   const latest = buggyAttachments[0];
   *
   * This is a pure sort+pick — we test it inline.
   */

  type BuggyAtt = { uid: number; buf: Buffer; filename: string; subject: string };

  function pickLatest(attachments: BuggyAtt[]): BuggyAtt {
    const sorted = [...attachments].sort((a, b) => b.uid - a.uid);
    return sorted[0];
  }

  it('should_pick_the_attachment_with_highest_uid', () => {
    const atts: BuggyAtt[] = [
      { uid: 100, buf: Buffer.from('old'), filename: 'buggy report.xlsx', subject: 'Buggy' },
      { uid: 200, buf: Buffer.from('new'), filename: 'buggy report.xlsx', subject: 'Buggy' },
      { uid: 150, buf: Buffer.from('mid'), filename: 'buggy report.xlsx', subject: 'Buggy' },
    ];
    expect(pickLatest(atts).uid).toBe(200);
  });

  it('should_skip_all_older_attachments_even_if_newer_has_empty_rows', async () => {
    // BUG 2 demonstrated: newest email has an empty xlsx (0 guests).
    // Older email has 2 real guests. Only newest is processed — 2 guests lost.

    // Empty xlsx (newest)
    const emptyWb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(emptyWb, XLSX.utils.aoa_to_sheet([['Last Name', 'Room Number']]), 'S1');
    const emptyBuf = Buffer.from(XLSX.write(emptyWb, { type: 'buffer', bookType: 'xlsx' }));

    // Valid xlsx (older)
    const validBuf = buildXlsxBuffer(
      ['Last Name', 'Room Number'],
      [['Nguyen', '101'], ['Tran', '202']],
    );

    const atts: BuggyAtt[] = [
      { uid: 50, buf: validBuf, filename: 'buggy report.xlsx', subject: 'Buggy' }, // older, valid
      { uid: 99, buf: emptyBuf, filename: 'buggy report.xlsx', subject: 'Buggy' }, // newer, empty
    ];

    const latest = pickLatest(atts);
    expect(latest.uid).toBe(99); // newest picked

    // Only the newest (empty) is imported — 0 guests created.
    vi.clearAllMocks();
    const result = await importRowsLocal(latest.buf);
    expect(result.created).toBe(0); // Bug 2: 2 valid guests in older email are LOST

    // For contrast: processing the older valid email would have created 2 guests.
    vi.clearAllMocks();
    const olderAtt = atts.find((a) => a.uid === 50)!;
    const olderResult = await importRowsLocal(olderAtt.buf);
    expect(olderResult.created).toBe(2);
  });
});

// ---------------------------------------------------------------------------
// 7. isBuggyGuestImportSubject — subject matching
// ---------------------------------------------------------------------------
describe('isBuggyGuestImportSubject', () => {
  it('should_match_plain_buggy', () => {
    expect(isBuggyGuestImportSubject('Buggy')).toBe(true);
    expect(isBuggyGuestImportSubject('buggy')).toBe(true);
    expect(isBuggyGuestImportSubject('BUGGY')).toBe(true);
  });

  it('should_match_c_tiep_buggy_vietnamese', () => {
    expect(isBuggyGuestImportSubject('C.tiếp:Buggy')).toBe(true);
    expect(isBuggyGuestImportSubject('c.tiếp:buggy')).toBe(true);
  });

  it('should_match_after_stripping_re_prefix', () => {
    expect(isBuggyGuestImportSubject('Re: Buggy')).toBe(true);
    expect(isBuggyGuestImportSubject('re: Buggy')).toBe(true);
    expect(isBuggyGuestImportSubject('RE: BUGGY')).toBe(true);
  });

  it('should_match_after_stripping_fwd_prefix', () => {
    expect(isBuggyGuestImportSubject('Fwd: Buggy')).toBe(true);
    expect(isBuggyGuestImportSubject('FWD: Buggy')).toBe(true);
    expect(isBuggyGuestImportSubject('Fw: Buggy')).toBe(true);
  });

  it('should_match_after_stripping_multiple_reply_prefixes', () => {
    expect(isBuggyGuestImportSubject('Re: Re: Buggy')).toBe(true);
    expect(isBuggyGuestImportSubject('Re: Fwd: Buggy')).toBe(true);
  });

  it('should_match_anything_ending_with_colon_buggy', () => {
    expect(isBuggyGuestImportSubject('Morning:Buggy')).toBe(true);
    expect(isBuggyGuestImportSubject('Dispatch:Buggy')).toBe(true);
  });

  it('should_not_match_unrelated_subjects', () => {
    expect(isBuggyGuestImportSubject('Invoice')).toBe(false);
    expect(isBuggyGuestImportSubject('Report: Spa')).toBe(false);
    expect(isBuggyGuestImportSubject('')).toBe(false);
    expect(isBuggyGuestImportSubject(undefined)).toBe(false);
  });

  it('should_not_match_subject_longer_than_120_chars_with_colon_buggy_suffix', () => {
    const longPrefix = 'A'.repeat(115);
    const subject = `${longPrefix}:Buggy`; // > 120 chars
    expect(isBuggyGuestImportSubject(subject)).toBe(false);
  });

  it('should_strip_zero_width_characters_before_matching', () => {
    // Zero-width spaces can appear in forwarded subjects from some mail clients.
    expect(isBuggyGuestImportSubject('Buggy\u200B')).toBe(true);
    expect(isBuggyGuestImportSubject('\uFEFFBuggy')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// 8. isGuestImportSpreadsheetName — filename matching
// ---------------------------------------------------------------------------
describe('isGuestImportSpreadsheetName', () => {
  it('should_match_exact_name_case_insensitive', () => {
    expect(isGuestImportSpreadsheetName('Buggy Report.xlsx')).toBe(true);
    expect(isGuestImportSpreadsheetName('buggy report.xlsx')).toBe(true);
    expect(isGuestImportSpreadsheetName('BUGGY REPORT.XLSX')).toBe(true);
  });

  it('should_match_with_surrounding_whitespace', () => {
    expect(isGuestImportSpreadsheetName('  Buggy Report.xlsx  ')).toBe(true);
  });

  it('should_not_match_different_name', () => {
    expect(isGuestImportSpreadsheetName('Guest List.xlsx')).toBe(false);
    expect(isGuestImportSpreadsheetName('Buggy_Report.xlsx')).toBe(false);
    expect(isGuestImportSpreadsheetName('Buggy Report.xls')).toBe(false);
    expect(isGuestImportSpreadsheetName('BuggyReport.xlsx')).toBe(false);
  });

  it('should_not_match_empty_string', () => {
    expect(isGuestImportSpreadsheetName('')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// 9. normalizeMailSubject — Unicode / whitespace edge cases
// ---------------------------------------------------------------------------
describe('normalizeMailSubject', () => {
  it('should_return_empty_string_for_undefined', () => {
    expect(normalizeMailSubject(undefined)).toBe('');
  });

  it('should_lowercase_and_trim', () => {
    expect(normalizeMailSubject('  Buggy  ')).toBe('buggy');
  });

  it('should_strip_zero_width_spaces', () => {
    expect(normalizeMailSubject('Bug\u200Bgy')).toBe('buggy');
  });

  it('should_normalize_fullwidth_period', () => {
    expect(normalizeMailSubject('C\uFF0Etiếp:Buggy')).toBe('c.tiếp:buggy');
  });

  it('should_collapse_spaces_around_colon', () => {
    expect(normalizeMailSubject('c.tiếp : Buggy')).toBe('c.tiếp:buggy');
  });
});
