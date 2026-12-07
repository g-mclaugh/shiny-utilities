import type { OddsInput } from '../odds';

// Games, methods and boosts for the odds tools live in oddsGames.ts; re-exported here for the hunt tracker.
export { GAME_ODDS, gameOdds, type GameOdds, type Boost } from '../oddsGames';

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
