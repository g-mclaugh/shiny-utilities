import { HERBS, type Stock } from '../herba';
import type { SandwichRec } from './types';

/** Default Herba pair for the Sparkling hunt sandwich: the pair the user can afford with the most Herba left, else the simplest recipe. */
export function bestPair(hunt: Record<string, SandwichRec | null>, stock: Stock, chosen: string | null): string {
  const pairs = Object.keys(hunt).filter((k) => hunt[k]);
  if (chosen && hunt[chosen]) return chosen;
  const any = HERBS.some((h) => (stock[h] ?? 0) > 0);
  const cost = (k: string) => hunt[k]!.cost;
  if (!any) return pairs.sort((a, b) => cost(a) - cost(b))[0];
  const aff = pairs.filter((k) => {
    const need: Record<string, number> = {};
    k.split('+').forEach((h) => (need[h] = (need[h] ?? 0) + 1));
    return Object.entries(need).every(([h, n]) => (stock[h as keyof Stock] ?? 0) >= n);
  });
  const rem = (k: string) => k.split('+').reduce((s, h) => s + (stock[h as keyof Stock] ?? 0), 0);
  return (aff.length ? aff : pairs).sort((a, b) => rem(b) - rem(a) || cost(a) - cost(b))[0];
}

/** Extra shiny rolls from the number of outbreak Pokémon defeated: +1 at 30, +2 at 60. */
export const outbreakExtra = (count: number) => (count >= 60 ? 2 : count >= 30 ? 1 : 0);
