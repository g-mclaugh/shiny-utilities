import { loadJSON } from '../data';
import type { RosterRow } from './csv';
export const loadRoster = () => loadJSON<RosterRow[]>('data/dex_roster.json');
/** Roster key for a species: `name` for the base form, `name-N` for form N. Matched by national dex number and form number. */
export function buildOwnerIndex(roster: RosterRow[]) {
  const by = new Map<string, string>();
  for (const r of roster) { const f = /^\d+$/.test(r.f) ? r.f : r.f === '' ? '0' : null; if (f !== null) by.set(`${r.d}:${f}`, r.k); }
  return by;
}
