export interface Odds { rolls: number; p: number; one: number; half: number; ninety: number }

/** Shiny odds per encounter. rolls = 1 base + 2 Shiny Charm + 3 Sparkling Lv3 (matching type) + outbreak bonus (0/1/2). */
export function rollsFor(o: { charm?: boolean; sparkling?: boolean; outbreak?: number }): number {
  return 1 + (o.charm ? 2 : 0) + (o.sparkling ? 3 : 0) + (o.outbreak ?? 0);
}

export function oddsForRolls(rolls: number): Odds {
  const p = 1 - Math.pow(1 - 1 / 4096, rolls);
  return {
    rolls,
    p,
    one: Math.round(1 / p),
    half: Math.round(Math.log(0.5) / Math.log(1 - p)),
    ninety: Math.round(Math.log(0.1) / Math.log(1 - p))
  };
}

export const oddsFor = (o: Parameters<typeof rollsFor>[0]) => oddsForRolls(rollsFor(o));
export const fmtN = (n: number) => n.toLocaleString('en-US');
