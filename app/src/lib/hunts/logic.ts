import { oddsFor, fmtN, type OddsInput } from '../odds';
import { gameOdds, type Hunt } from './types';

/** Only the boosts the game and method have, with the method's effect written out (see resolveOdds). */
export { applicable } from '../oddsGames';

/** The collection's "how found" label that best matches a hunt's boosts. */
export function methodFor(o: OddsInput): string {
  if (o.masuda) return 'Masuda method';
  if (o.method && ['tera', 'raid', 'dynamax', 'legendary-raid', 'raid-day'].includes(o.method)) return 'Raid / Tera raid';
  if (o.method && ['outbreak', 'mmo'].includes(o.method)) return 'Mass outbreak';
  if (o.method === 'egg' || o.method === 'shiny-parent' || o.method === 'odd-egg') return 'Other';
  if (o.sparkling) return 'Isolated encounter (sandwich)';
  if ((o.outbreak ?? 0) > 0) return 'Mass outbreak';
  return 'Wild / random encounter';
}

/** Whether a hunt counts eggs rather than encounters. */
export const isEgg = (o: OddsInput) => !!o.masuda || o.method === 'egg' || o.method === 'shiny-parent';

/** Add n to a count, never going below zero or past a sane ceiling. */
export const bump = (count: number, n: number) => Math.min(9_999_999, Math.max(0, Math.floor(count + n)));

export const newHunt = (o: Pick<Hunt, 'dex' | 'species' | 'form' | 'game' | 'odds'>, now = Date.now(), id = now.toString(36) + Math.random().toString(36).slice(2, 7)): Hunt => ({
  id, ...o, odds: { ...o.odds }, count: 0, started: now, ended: 0, result: '', notes: ''
});

/** Query string for /collection that opens the add form prefilled from a finished hunt. */
export function collectionPrefill(h: Hunt, today = new Date()): string {
  const q = new URLSearchParams();
  q.set('add', String(h.dex));
  q.set('n', h.species);
  if (h.form) q.set('form', h.form);
  q.set('game', gameOdds(h.game).collectionGame);
  q.set('method', methodFor(h.odds));
  q.set('date', today.toISOString().slice(0, 10));
  q.set('notes', `Found after ${fmtN(h.count)} ${isEgg(h.odds) ? 'eggs' : 'encounters'} (1 in ${fmtN(oddsFor(h.odds).one)} odds).`);
  return q.toString();
}

/** Totals across finished and ongoing hunts, for the summary strip. */
export function totals(list: Hunt[]) {
  const found = list.filter((h) => h.result === 'found');
  return {
    hunts: list.length,
    found: found.length,
    encounters: list.reduce((s, h) => s + h.count, 0),
    avgToFind: found.length ? Math.round(found.reduce((s, h) => s + h.count, 0) / found.length) : 0
  };
}
