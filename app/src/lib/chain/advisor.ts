import type { LgData, Version } from '../lgpe/logic';
import { inVersion, rateOf } from '../lgpe/logic';

/**
 * Catch rates for #1-151 (index 0 is Bulbasaur). Source: Bulbapedia "List of Pokémon by catch rate",
 * which notes Bulbasaur is 120 in Let's Go (45 elsewhere). Meltan/Melmetal are not wild spawns.
 */
export const CATCH_RATES: readonly number[] = [
  120, 45, 45, 45, 45, 45, 45, 45, 45, 255, 120, 45, 255, 120, 45, // #1-15
  255, 120, 45, 255, 127, 255, 90, 255, 90, 190, 75, 255, 90, 235, 120, // #16-30
  45, 235, 120, 45, 150, 25, 190, 75, 170, 50, 255, 90, 255, 120, 45, // #31-45
  190, 75, 190, 75, 255, 50, 255, 90, 190, 75, 190, 75, 190, 75, 255, // #46-60
  120, 45, 200, 100, 50, 180, 90, 45, 255, 120, 45, 190, 60, 255, 120, // #61-75
  45, 190, 60, 190, 75, 190, 60, 45, 190, 45, 190, 75, 190, 75, 190, // #76-90
  60, 190, 90, 45, 45, 190, 75, 225, 60, 190, 60, 90, 45, 190, 75, // #91-105
  45, 45, 45, 190, 60, 120, 60, 30, 45, 45, 225, 75, 225, 60, 225, // #106-120
  60, 45, 45, 45, 45, 45, 45, 45, 255, 45, 45, 35, 45, 45, 45, // #121-135
  45, 45, 45, 45, 45, 45, 45, 25, 3, 3, 3, 45, 45, 45, 3, // #136-150
  45, // #151-151
];
export const catchRateOf = (dex: number) => CATCH_RATES[dex - 1] ?? 45;

/**
 * Rough seconds from walking into a Pokémon to being back in the overworld: about 25 s of fixed screens
 * (encounter, catch, candy and XP) plus about 8 s per throw. Throws are a guess by catch rate with good balls
 * and Razz Berries, so the page lets you change the result.
 */
export function estThrows(catchRate: number): number {
  return catchRate >= 190 ? 1 : catchRate >= 90 ? 1.5 : catchRate >= 45 ? 2.5 : 4;
}
export const estCatchSeconds = (catchRate: number) => Math.round(25 + 8 * estThrows(catchRate));

/**
 * Share of standard spawns that are your combo species at 31+.
 * The game first picks the normal slot, then swaps in the combo species 50% of the time (Lusamine's datamine),
 * so a species with base rate b ends up at b + 0.5 x (1 - b).
 */
export const COMBO_SWAP_31 = 0.5;
export const comboShare = (basePct: number) => {
  const b = Math.min(1, Math.max(0, basePct / 100));
  return b + COMBO_SWAP_31 * (1 - b);
};

export interface AdviceInput {
  /** spawns of your species per minute while standing still */
  spawnsPerMin: number;
  /** seconds per catch, from walking into it to back in the overworld */
  catchSec: number;
  /** shiny chance of the boosted next spawn (combo 31+ with your Lure/Charm) */
  pBoost: number;
  /** shiny chance of every other spawn (combo bonus not applied) */
  pBase: number;
}
export interface Advice {
  catchPerHour: number;
  waitPerHour: number;
  /** catching wins while you see fewer spawns per minute than this */
  breakEvenPerMin: number;
  best: 'catch' | 'wait';
}

/**
 * Keep catching: each cycle is one catch plus the wait for the next spawn, and that spawn gets the boosted odds.
 * Wait: every spawn of your species gets the base odds. Spawns you pass while walking to a target count the same in
 * both plans, so they cancel out. Catching wins when spawns-per-second x catch-seconds < pBoost / pBase - 1.
 */
export function advise(i: AdviceInput): Advice {
  const r = Math.max(0, i.spawnsPerMin) / 60;
  const t = Math.max(1, i.catchSec);
  const catchPerHour = r > 0 ? (3600 * i.pBoost) / (t + 1 / r) : 0;
  const waitPerHour = 3600 * r * i.pBase;
  const breakEvenPerMin = (60 * (i.pBoost / i.pBase - 1)) / t;
  return { catchPerHour, waitPerHour, breakEvenPerMin, best: catchPerHour >= waitPerHour ? 'catch' : 'wait' };
}

export interface Target { area: string; areaId: string; kind: string; ratePct: number; rare: boolean }
export interface Species { d: number; n: string; targets: Target[] }

/** Every wild species in the chosen game with the places it spawns, standard tables first by base rate. */
export function speciesList(data: LgData, v: Version): Species[] {
  const out = new Map<number, Species>();
  for (const a of data.areas) for (const p of a.parts) for (const g of p.groups) {
    const rare = g.kind.startsWith('Rare');
    if (!rare && !['Walking', 'Sky', 'Water'].includes(g.kind)) continue;
    for (const m of g.mons) {
      if (!inVersion(m, v)) continue;
      const s = out.get(m.d) ?? { d: m.d, n: m.n, targets: [] };
      s.targets.push({ area: a.name + (p.name ? ` ${p.name}` : ''), areaId: a.id, kind: g.kind, ratePct: Math.max(0, rateOf(m.r)), rare });
      out.set(m.d, s);
    }
  }
  for (const s of out.values()) s.targets.sort((x, y) => Number(x.rare) - Number(y.rare) || y.ratePct - x.ratePct || x.area.localeCompare(y.area));
  return [...out.values()].sort((a, b) => a.d - b.d);
}
