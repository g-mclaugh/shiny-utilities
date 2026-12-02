export interface Odds {
  rolls: number;
  /** chance of a shiny on one encounter */
  p: number;
  /** "1 in N" per encounter */
  one: number;
  /** encounters needed for a 50% / 90% / 99% chance of at least one shiny */
  half: number;
  ninety: number;
  ninetyNine: number;
}

/** Every roll is a 1-in-4096 chance in Gen 6 and later. Older games used 8192; "custom" lets people set their own. */
export const DEFAULT_DENOM = 4096;

/** Extra shiny rolls each boost adds (on top of the 1 base roll). Sources: Bulbapedia "Shiny Pokémon" and the community outbreak notes. */
export const ROLLS = {
  charm: 2,
  masuda: 5,
  sparkling: 3,
  /** outbreak defeat tiers: 0-29 defeated, 30-59, 60+ */
  outbreak: [0, 1, 2]
} as const;

export interface OddsInput {
  /** denominator of one roll (4096 unless the user overrides it) */
  denom?: number;
  charm?: boolean;
  /** Masuda method (breeding parents from different real-world languages) */
  masuda?: boolean;
  /** Sparkling Power Lv3 matching the Pokémon's type (Scarlet/Violet sandwich) */
  sparkling?: boolean;
  /** extra rolls from a mass outbreak (0/1/2) */
  outbreak?: number;
  /** any other extra rolls (custom modifier) */
  extra?: number;
}

/** Shiny rolls per encounter: 1 base + each boost. */
export function rollsFor(o: OddsInput): number {
  const extra = Math.max(0, Math.floor(o.extra ?? 0));
  return 1 + (o.charm ? ROLLS.charm : 0) + (o.masuda ? ROLLS.masuda : 0) + (o.sparkling ? ROLLS.sparkling : 0) + (o.outbreak ?? 0) + extra;
}

/** Probability of at least one success in n independent tries of chance p. */
export const cumulative = (n: number, p: number) => (n <= 0 || p <= 0 ? 0 : 1 - Math.pow(1 - p, n));

/** Tries needed to reach `chance` (0-1) of at least one success. Infinity when p is 0. */
export function triesFor(chance: number, p: number): number {
  if (p <= 0) return Infinity;
  if (p >= 1) return 1;
  return Math.ceil(Math.log(1 - chance) / Math.log(1 - p));
}

export function oddsForRolls(rolls: number, denom = DEFAULT_DENOM): Odds {
  const d = Math.max(1, Math.floor(denom) || DEFAULT_DENOM);
  const r = Math.max(1, Math.floor(rolls) || 1);
  const p = r >= d ? 1 : 1 - Math.pow(1 - 1 / d, r);
  return { rolls: r, p, one: Math.round(1 / p), half: triesFor(0.5, p), ninety: triesFor(0.9, p), ninetyNine: triesFor(0.99, p) };
}

export const oddsFor = (o: OddsInput) => oddsForRolls(rollsFor(o), o.denom);
export const fmtN = (n: number) => (Number.isFinite(n) ? n.toLocaleString('en-US') : '∞');

/** How a hunt that is `count` tries in is going: the odds you'd have found one by now, and how unlucky you've been if not. */
export function progress(count: number, p: number) {
  const found = cumulative(count, p);
  return { found, unlucky: 1 - found };
}

/** "58%" style: whole percent, but keep one decimal below 10% and say <0.1% / >99.9% at the edges. */
export function fmtPct(x: number): string {
  const v = x * 100;
  if (v <= 0) return '0%';
  if (v < 0.1) return '<0.1%';
  if (v > 99.9 && v < 100) return '>99.9%';
  return v < 10 ? `${v.toFixed(1)}%` : `${Math.round(v)}%`;
}
