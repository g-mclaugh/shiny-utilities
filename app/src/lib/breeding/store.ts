import { persisted } from '../persist';
import type { OddsInput } from '../odds';

/** What the user measured for one game: how fast eggs arrive, and how long hatching takes. Private to this browser; included in the backup. */
export interface Rate { perHour: number; hatchSec: number; /** was the rate measured with the Oval Charm? */ withOval: boolean }

export interface BreedSettings {
  game: string;
  odds: OddsInput;
  pair: string;
  haveOval: boolean;
  rates: Record<string, Rate>;
}
export const breedSettings = persisted<BreedSettings>('sv_breed', { game: 'sv', odds: { masuda: true }, pair: 'same-diff', haveOval: false, rates: {} });
