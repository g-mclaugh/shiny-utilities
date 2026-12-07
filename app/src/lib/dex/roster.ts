import { loadJSON } from '../data';
import type { RosterRow } from './csv';
export const loadRoster = () => loadJSON<RosterRow[]>('data/dex_roster.json');
/** Roster key for a species: `name` for the base form, `name-N` for form N. Matched by national dex number and form number. */
export function buildOwnerIndex(roster: RosterRow[]) {
  const by = new Map<string, string>();
  for (const r of roster) { const f = /^\d+$/.test(r.f) ? r.f : r.f === '' ? '0' : null; if (f !== null) by.set(`${r.d}:${f}`, r.k); }
  return by;
}

/** Roster keys for a Pokémon named by dex number and, optionally, form name as other pages show it ("Galarian", "Paldean", "G-Max").
 *  No form name, or a look-only one like G-Max, means the regular form (male and female both count).
 *  A form name matches the forms whose name equals it or starts with it ("Paldean" matches all three Paldean Tauros);
 *  an unknown form name falls back to the regular form. */
export function keysForMon(byDex: Map<number, RosterRow[]>, d: number, fl?: string | null): string[] {
  const rows = byDex.get(d) ?? [];
  const base = () => rows.filter((r) => r.f === '' || r.f === 'f').map((r) => r.k);
  const want = (fl ?? '').trim().toLowerCase();
  if (!want || want === 'g-max') return base();
  const hit = rows.filter((r) => r.l && (r.l.toLowerCase() === want || r.l.toLowerCase().startsWith(want + ' ')));
  return hit.length ? hit.map((r) => r.k) : base();
}
export function rosterByDex(roster: RosterRow[]) {
  const m = new Map<number, RosterRow[]>();
  for (const r of roster) { const a = m.get(r.d); if (a) a.push(r); else m.set(r.d, [r]); }
  return m;
}
