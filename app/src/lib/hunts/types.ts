import type { OddsInput } from '../odds';

export type Boost = 'charm' | 'masuda' | 'sparkling' | 'outbreak';

/** Games the odds tools know about, and which boosts apply in each. "Other" shows everything plus a custom base. */
export interface GameOdds {
  id: string;
  label: string;
  /** the matching name in the collection's game list */
  collectionGame: string;
  boosts: Boost[];
}
export const GAME_ODDS: GameOdds[] = [
  { id: 'sv', label: 'Scarlet / Violet', collectionGame: 'Scarlet/Violet', boosts: ['charm', 'masuda', 'sparkling', 'outbreak'] },
  { id: 'swsh', label: 'Sword / Shield', collectionGame: 'Sword/Shield', boosts: ['charm', 'masuda'] },
  { id: 'bdsp', label: 'Brilliant Diamond / Shining Pearl', collectionGame: 'BDSP', boosts: ['charm', 'masuda'] },
  { id: 'other', label: 'Other / custom', collectionGame: 'Other', boosts: ['charm', 'masuda', 'sparkling', 'outbreak'] }
];
export const gameOdds = (id: string) => GAME_ODDS.find((g) => g.id === id) ?? GAME_ODDS[GAME_ODDS.length - 1];

export interface Hunt {
  id: string;
  dex: number;
  species: string;
  /** form tag from the roster ('' for the base form) */
  form: string;
  game: string; // GameOdds id
  /** the boosts the hunt started with; kept with the hunt so changing your settings later doesn't rewrite its history */
  odds: OddsInput;
  count: number;
  started: number;
  /** 0 while the hunt is still going */
  ended: number;
  result: '' | 'found' | 'gave-up';
  notes: string;
}
