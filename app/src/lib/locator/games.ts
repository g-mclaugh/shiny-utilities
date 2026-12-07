import { persisted } from '#lib/persist';

/** A game (or group of games) the Locator can show. `modes` are its views, e.g. wild spawns and raid dens. */
export interface LocatorGame { id: string; name: string; blurb: string; modes: { id: string; name: string }[] }

/** Games that live on the Locator, in the order of their tabs. */
export const LOCATOR_GAMES: LocatorGame[] = [
  { id: 'all', name: 'All games', blurb: 'Search every game at once', modes: [{ id: 'search', name: 'Search' }] },
  { id: 'lgpe', name: "Let's Go", blurb: 'Kanto, Pikachu and Eevee', modes: [{ id: 'wild', name: 'Wild spawns' }] },
  { id: 'swsh', name: 'Sword / Shield', blurb: 'Galar, Isle of Armor and Crown Tundra', modes: [{ id: 'wild', name: 'Wild spawns' }, { id: 'dens', name: 'Raid dens' }] },
  { id: 'bdsp', name: 'Brilliant Diamond / Shining Pearl', blurb: 'Sinnoh routes and the Grand Underground', modes: [{ id: 'wild', name: 'Wild spawns' }, { id: 'gu', name: 'Grand Underground' }] },
  { id: 'sv', name: 'Scarlet / Violet', blurb: 'Paldea, Kitakami and Blueberry', modes: [{ id: 'wild', name: 'Wild spawns' }] },
  { id: 'pla', name: 'Legends: Arceus', blurb: 'Hisui', modes: [{ id: 'wild', name: 'Wild spawns' }, { id: 'outbreaks', name: 'Outbreaks & distortions' }] },
  { id: 'plza', name: 'Legends: Z-A', blurb: 'Lumiose City', modes: [{ id: 'wild', name: 'Wild spawns' }] },
  { id: 'usum', name: 'Ultra Sun / Ultra Moon', blurb: 'Alola, with Ultra Space', modes: [{ id: 'wild', name: 'Wild spawns' }] },
  { id: 'sm', name: 'Sun / Moon', blurb: 'Alola', modes: [{ id: 'wild', name: 'Wild spawns' }] },
  { id: 'oras', name: 'Omega Ruby / Alpha Sapphire', blurb: 'Hoenn', modes: [{ id: 'wild', name: 'Wild spawns' }] },
  { id: 'xy', name: 'X / Y', blurb: 'Kalos', modes: [{ id: 'wild', name: 'Wild spawns' }] },
  { id: 'b2w2', name: 'Black 2 / White 2', blurb: 'Unova, two years later', modes: [{ id: 'wild', name: 'Wild spawns' }] },
  { id: 'bw', name: 'Black / White', blurb: 'Unova', modes: [{ id: 'wild', name: 'Wild spawns' }] },
  { id: 'hgss', name: 'HeartGold / SoulSilver', blurb: 'Johto and Kanto', modes: [{ id: 'wild', name: 'Wild spawns' }] },
  { id: 'dppt', name: 'Diamond / Pearl / Platinum', blurb: 'Sinnoh', modes: [{ id: 'wild', name: 'Wild spawns' }] },
  { id: 'frlg', name: 'FireRed / LeafGreen', blurb: 'Kanto and the Sevii Islands', modes: [{ id: 'wild', name: 'Wild spawns' }] },
  { id: 'rse', name: 'Ruby / Sapphire / Emerald', blurb: 'Hoenn', modes: [{ id: 'wild', name: 'Wild spawns' }] },
  { id: 'gsc', name: 'Gold / Silver / Crystal', blurb: 'Johto and Kanto', modes: [{ id: 'wild', name: 'Wild spawns' }] }
];

export interface Choice { game: string; mode: string }
export const locatorChoice = persisted<Choice>('sv_locator', { game: 'swsh', mode: 'wild' });

export const validChoice = (game: string | null, mode: string | null, fallback: Choice): Choice => {
  const g = LOCATOR_GAMES.find((x) => x.id === game) ?? LOCATOR_GAMES.find((x) => x.id === fallback.game) ?? LOCATOR_GAMES[0];
  const mo = g.modes.find((x) => x.id === mode) ?? g.modes.find((x) => x.id === fallback.mode) ?? g.modes[0];
  return { game: g.id, mode: mo.id };
};

/** The "All games" search passes its query to the view the person opens, so they land on the same Pokémon. */
let pending = '';
export const handOffQuery = (q: string) => { pending = q; };
export const takeQuery = () => { const q = pending; pending = ''; return q; };
