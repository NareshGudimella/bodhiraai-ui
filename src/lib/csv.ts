/** not in legacy (2026-11-29): CSV in and out for the student import (Excel / Google Sheets "Save as CSV"). */

/** Rows of cells. Quoted fields may hold commas, quotes ("") and line breaks; a leading BOM is dropped. */
export function parseCsv(text: string): string[][] {
  const s = text.replace(/^﻿/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim() !== ''));
}

/** One CSV line; cells with commas, quotes or line breaks are quoted. */
export const toCsvLine = (cells: (string | number | null | undefined)[]) =>
  cells.map((v) => { const t = v == null ? '' : String(v); return /[",\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; }).join(',');

/** Spreadsheet headers people write → the import's field names. */
const ALIASES: Record<string, string> = {
  name: 'name', student: 'name', student_name: 'name', full_name: 'name',
  email: 'email', student_email: 'email', phone: 'phone', mobile: 'phone', student_phone: 'phone',
  username: 'username', password: 'password', gender: 'gender', sex: 'gender',
  dob: 'dob', date_of_birth: 'dob', birth_date: 'dob',
  grade: 'grade', class: 'grade', standard: 'grade',
  section: 'section', division: 'section', academic_year: 'academic_year', year: 'academic_year', session: 'academic_year',
  roll_no: 'roll_no', roll_number: 'roll_no', roll: 'roll_no', branch: 'branch', campus: 'branch',
  parent_name: 'parent_name', father_name: 'parent_name', mother_name: 'parent_name', guardian_name: 'parent_name',
  parent_email: 'parent_email', parent_phone: 'parent_phone', parent_mobile: 'parent_phone', father_phone: 'parent_phone', mother_phone: 'parent_phone',
  parent_relation: 'parent_relation', relation: 'parent_relation', relationship: 'parent_relation', parent_password: 'parent_password',
};
export const headerKey = (h: string) => ALIASES[h.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')] ?? null;

/** Rows as objects keyed by field; unknown columns are reported, not guessed. */
export function rowsFromCsv(text: string): { rows: Record<string, string>[]; unknown: string[]; missing: string[] } {
  const [head = [], ...body] = parseCsv(text);
  const keys = head.map(headerKey);
  const rows = body.map((cells) => Object.fromEntries(keys.flatMap((k, i) => (k ? [[k, (cells[i] ?? '').trim()]] : []))));
  return {
    rows,
    unknown: head.filter((_, i) => !keys[i]).map((h) => h.trim()).filter(Boolean),
    missing: ['name', 'grade'].filter((k) => !keys.includes(k)),
  };
}
