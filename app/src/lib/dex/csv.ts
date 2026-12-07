/** Per-Pokémon status code, as in the user's sheet column J: '0' = have it (in Home), '' = missing, 'SV' / 'SV-E' / 'TBE' = caught but not finished. */
export type Codes = Record<string, string>;
export type Stat = { k: 'have' } | { k: 'miss' } | { k: 'pend'; code: string; evo: boolean; game: string };

export function stat(j: string | null | undefined): Stat {
  const s = (j ?? '').trim();
  if (s === '0') return { k: 'have' };
  if (s === '' || s === '1') return { k: 'miss' };
  const code = s.toUpperCase(), tbe = code === 'TBE', evo = tbe || /-E$/.test(code);
  return { k: 'pend', code, evo, game: tbe ? '' : code.replace(/-E$/, '') };
}
export const collected = (j: string | undefined) => stat(j).k !== 'miss';
export const isLoc = (k: string) => /^(TBE|[A-Z]{2,6}(-E)?)$/.test(k) && k !== 'NOT OT' && k !== 'NOTOT';

const cell = (v: unknown) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

/** `l` is the form's name ("Alolan", "East Sea") for a form that has one. */
export interface RosterRow { k: string; n: string; d: number; f: string; l?: string }

export function describe(s: Stat): string {
  if (s.k === 'have') return 'In Home, complete';
  if (s.k === 'miss') return 'Not collected';
  if (s.code === 'TBE') return 'In the To Be Evolved box';
  return s.evo ? `In ${s.game}, pre-evolution` : `In ${s.game}, not yet moved to Home`;
}

/** Same layout as the standalone dex tracker's backup, so files go back and forth between the two. */
export function buildCsv(roster: RosterRow[], codes: Codes): string {
  const rows: unknown[][] = [['Keyword', 'Name', 'Form', 'Dex', 'Collected', 'Location', 'Status']];
  for (const r of roster) {
    const code = codes[r.k] ?? '', st = stat(code);
    rows.push([r.k, r.n, r.f, r.d, st.k === 'miss' ? 0 : 1, st.k === 'have' ? 'HOME' : st.k === 'pend' ? st.code : '', describe(st)]);
  }
  return '﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

export function parseCsv(text: string): string[][] {
  text = text.replace(/^﻿/, '');
  const rows: string[][] = [];
  let row: string[] = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; }
    else cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

const fromJK = (jr: string, kr: string) => {
  const j = (jr ?? '').trim(), k = (kr ?? '').trim().toUpperCase();
  if (j === '0') return k && isLoc(k) ? k : '0';
  if (j === '' || j === '1') return k && isLoc(k) ? k : '';
  return j.toUpperCase();
};
const fromLoc = (cr: string, lr: string) => {
  const c = (cr ?? '').trim().toLowerCase(), l = (lr ?? '').trim().toUpperCase();
  if (c === '0' || c === '' || c === 'no' || c === 'false') return '';
  if (l === '' || l === 'HOME' || l === '0') return '0';
  return isLoc(l) ? l : '0';
};

/** Read a backup: the tracker's CSV (Keyword/Collected/Location) or the raw sheet export with J and K columns. */
export function readBackup(text: string, known: Set<string>): { codes: Codes; known: number; unknown: number } | { error: string } {
  const rows = parseCsv(text);
  if (rows.length < 2) return { error: 'That file is empty.' };
  const head = rows[0].map((x) => x.trim().toLowerCase());
  let ik = head.indexOf('keyword'); if (ik < 0) ik = head.indexOf('key');
  const ij = head.indexOf('j'), ikk = head.indexOf('k'), ic = head.indexOf('collected'), il = head.indexOf('location');
  const modern = ic >= 0 && il >= 0;
  if (ik < 0 || (!modern && ij < 0)) return { error: 'This does not look like a dex backup. It should have Keyword, Collected and Location columns.' };
  const codes: Codes = {};
  let kn = 0, un = 0;
  for (let r = 1; r < rows.length; r++) {
    const key = (rows[r][ik] ?? '').trim().toLowerCase();
    if (!key) continue;
    const code = modern ? fromLoc(rows[r][ic], rows[r][il]) : fromJK(rows[r][ij], ikk >= 0 ? rows[r][ikk] : '');
    if (known.has(key)) kn++; else un++;
    if (code) codes[key] = code;
  }
  if (!kn) return { error: 'None of the Pokémon in that file match this dex.' };
  return { codes, known: kn, unknown: un };
}
