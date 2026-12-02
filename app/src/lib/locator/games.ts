import type { Component } from 'svelte';
import { persisted } from '#lib/persist';

/** A game (or group of games) the Locator can show. `modes` are its views, e.g. wild spawns and raid dens. */
export interface LocatorGame { id: string; name: string; blurb: string; modes: { id: string; name: string }[] }

/** Games that live on the Locator. Others are still on their own pages (see OTHER_PAGES) until they move over. */
export const LOCATOR_GAMES: LocatorGame[] = [
  { id: 'swsh', name: 'Sword / Shield', blurb: 'Galar, Isle of Armor and Crown Tundra', modes: [{ id: 'wild', name: 'Wild spawns' }, { id: 'dens', name: 'Raid dens' }] }
];

/** Games whose maps have not moved to the Locator yet. */
export const OTHER_PAGES: { name: string; path: '/kanto' | '/arceus' }[] = [
  { name: "Let's Go, Pikachu / Eevee", path: '/kanto' },
  { name: 'Legends: Arceus', path: '/arceus' }
];

export interface Choice { game: string; mode: string }
export const locatorChoice = persisted<Choice>('sv_locator', { game: 'swsh', mode: 'wild' });

export const validChoice = (game: string | null, mode: string | null, fallback: Choice): Choice => {
  const g = LOCATOR_GAMES.find((x) => x.id === game) ?? LOCATOR_GAMES.find((x) => x.id === fallback.game) ?? LOCATOR_GAMES[0];
  const mo = g.modes.find((x) => x.id === mode) ?? g.modes.find((x) => x.id === fallback.mode) ?? g.modes[0];
  return { game: g.id, mode: mo.id };
};
export type { Component };
