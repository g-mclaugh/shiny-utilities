import { oddsForRolls, cumulative, triesFor, DEFAULT_DENOM, type Odds } from '../odds';

/**
 * Brilliant Diamond / Shining Pearl Poké Radar: shiny chance of one shaking patch at each chain length (1 in N).
 * Sources (the two lists agree on every row): Serebii "BDSP Poké Radar" and the random-pokemon-generator.co BDSP table,
 * which also matches Bulbapedia's note that the odds top out at 1 in 99 from chain 40. The Shiny Charm does not affect it.
 */
export const RADAR_DENOMS: readonly number[] = [
  4096, 3855, 3640, 3449, 3277, 3121, 2979, 2849, 2731, 2621, 2521, // 0-10
  2427, 2341, 2259, 2185, 2114, 2048, 1986, 1927, 1872, 1820, // 11-20
  1771, 1724, 1680, 1638, 1598, 1560, 1524, 1489, 1456, 1310, // 21-30
  1285, 1260, 1236, 1213, 1192, 993, 799, 400, 200, 99 // 31-40
];
export const RADAR_MAX_CHAIN = RADAR_DENOMS.length - 1; // 40
export const RADAR_PATCHES = 4;

export const clampChain = (n: number) => Math.min(RADAR_MAX_CHAIN, Math.max(0, Math.floor(Number.isFinite(n) ? n : 0)));
/** The chain number past 40 still counts as 40 for the odds. */
export const radarDenom = (chain: number) => RADAR_DENOMS[clampChain(chain)];
export const radarPatchP = (chain: number) => 1 / radarDenom(chain);

export interface RadarOdds {
  patch: number; // chance one patch is shiny
  use: number; // chance at least one of `patches` patches is shiny on one radar use
  patches: number;
  denom: number;
  /** radar uses (each showing `patches` patches) for a 50% / 90% / 99% chance */
  half: number;
  ninety: number;
  ninetyNine: number;
}
export function radarOdds(chain: number, patches = RADAR_PATCHES): RadarOdds {
  const n = Math.min(RADAR_PATCHES, Math.max(1, Math.floor(patches) || 1));
  const patch = radarPatchP(chain);
  const use = cumulative(n, patch);
  return { patch, use, patches: n, denom: radarDenom(chain), half: triesFor(0.5, use), ninety: triesFor(0.9, use), ninetyNine: triesFor(0.99, use) };
}

/** Chain lengths where the sources list a notable step (guaranteed max IVs are Serebii's). */
export const RADAR_IV_STEPS: Record<number, number> = { 20: 1, 30: 2, 40: 3 };

/**
 * Let's Go, Pikachu! / Eevee!: catch combo tiers. Each tier adds rolls (3 / 7 / 11), a Lure adds 1, the Shiny Charm adds 2.
 * Sources: Serebii "Shiny Pokémon" and "Catch Combo" (1 in 1,024 / 512 / 341.3 at 11-20 / 21-30 / 31+),
 * cross-checked with Nintendo Life and random-pokemon-generator.co (3 / 7 / 11 extra rolls; best case 1 in 273.1).
 */
export const COMBO_TIERS = [
  { min: 0, max: 10, extra: 0, label: '0–10' },
  { min: 11, max: 20, extra: 3, label: '11–20' },
  { min: 21, max: 30, extra: 7, label: '21–30' },
  { min: 31, max: Infinity, extra: 11, label: '31+' }
] as const;
export const tierIndex = (combo: number) => {
  const c = Math.max(0, Math.floor(Number.isFinite(combo) ? combo : 0));
  return COMBO_TIERS.findIndex((t) => c >= t.min && c <= t.max);
};
export interface ComboInput { lure?: boolean; charm?: boolean }
export const comboRolls = (combo: number, o: ComboInput = {}) =>
  1 + COMBO_TIERS[tierIndex(combo)].extra + (o.lure ? 1 : 0) + (o.charm ? 2 : 0);
export const comboOdds = (combo: number, o: ComboInput = {}): Odds => oddsForRolls(comboRolls(combo, o), DEFAULT_DENOM);
/** Combos still needed to reach the next tier, or 0 when already at the top. */
export function toNextTier(combo: number): number {
  const i = tierIndex(combo);
  return i >= COMBO_TIERS.length - 1 ? 0 : COMBO_TIERS[i + 1].min - Math.max(0, Math.floor(combo));
}
export const bumpCount = (n: number, by: number, max = 9999) => Math.min(max, Math.max(0, Math.floor(n + by)));
