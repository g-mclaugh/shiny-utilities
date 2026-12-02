import { oddsForRolls, cumulative } from '../odds';

/**
 * Pokémon Legends: Arceus shiny rolls. Each roll is a 1-in-4096 check.
 * Sources: Serebii "Shiny Pokémon" (Legends: Arceus), Bulbapedia "Mass outbreak", pokemongohub and iMore rate tables; they agree on every rate.
 */
export type Research = 'none' | 'l10' | 'perfect';
export type Outbreak = 'none' | 'mo' | 'mmo';

export const PLA_ROLLS = {
  /** Species Research Level 10 adds 1 roll; Perfect adds 3 in total (it includes Level 10) */
  research: { none: 0, l10: 1, perfect: 3 } as Record<Research, number>,
  /** the Shiny Charm adds 3 rolls, but only on Pokédex pages that are at least Level 10 */
  charm: 3,
  /** a mass outbreak adds 25 rolls (26 in all) */
  mo: 25,
  /** a massive mass outbreak adds 12 (13 in all), less than a regular one */
  mmo: 12
} as const;

export interface PlaInput { research: Research; charm: boolean; outbreak: Outbreak }

/** True when the Shiny Charm actually counts: it needs the species at research Level 10 or better. */
export const charmApplies = (i: PlaInput) => i.charm && i.research !== 'none';

export function plaRolls(i: PlaInput): number {
  return 1 + PLA_ROLLS.research[i.research] + (charmApplies(i) ? PLA_ROLLS.charm : 0) + (i.outbreak === 'none' ? 0 : PLA_ROLLS[i.outbreak]);
}
export const plaOdds = (i: PlaInput) => oddsForRolls(plaRolls(i));

/** Spawns per outbreak. Mass outbreak: 10-15 in total (4 at a time). Massive: first wave 8-10 (a second, less likely wave is extra). */
export const SPAWNS = { mo: [10, 15], mmo: [8, 10] } as const;
/** Chance of at least one shiny among `n` spawns that each have chance `p`. */
export const shinyInOutbreak = (p: number, n: number) => cumulative(n, p);

/** Space-time distortion chance: minutes in the area since the last one, extra chance added, and the overall chance (Serebii). */
export const DISTORTION_CHANCE = [
  { minutes: 5, add: 10, total: 10 },
  { minutes: 10, add: 20, total: 30 },
  { minutes: 15, add: 20, total: 50 },
  { minutes: 25, add: 25, total: 75 },
  { minutes: 40, add: 25, total: 100 }
] as const;

export interface Mon { d: number; n: string; file: string; fl?: string; lv?: [number, number] | null; alpha?: [number, number] | null }
export interface PlaData {
  source: string;
  areas: string[];
  mo: Record<string, Mon[]>;
  mmo: Record<string, Mon[]>;
  distortion_only: Record<string, string[]>;
}
export type OutbreakKind = 'mo' | 'mmo';

export const label = (m: Mon) => (m.fl ? `${m.n} (${m.fl})` : m.n);
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Every outbreak a species can appear in, by area. Matches on the start of the name (or the dex number), ignoring case and accents. */
export function whereIs(data: PlaData, query: string) {
  const q = fold(query.trim());
  if (!q) return [];
  const hits = new Map<string, { mon: Mon; where: { area: string; kind: OutbreakKind }[] }>();
  for (const kind of ['mo', 'mmo'] as const) {
    for (const area of data.areas) {
      for (const m of data[kind][area]) {
        if (!(fold(m.n).startsWith(q) || String(m.d) === q)) continue;
        const key = `${m.d}|${m.fl ?? ''}`;
        const h = hits.get(key) ?? { mon: m, where: [] };
        h.where.push({ area, kind });
        hits.set(key, h);
      }
    }
  }
  return [...hits.values()].sort((a, b) => a.mon.d - b.mon.d || (a.mon.fl ?? '').localeCompare(b.mon.fl ?? ''));
}
