import { persisted } from '../persist';

/** Both counters are private to this browser (localStorage) and included in the backup file. */
export interface RadarState { chain: number; patches: number; uses: number }
export interface ComboState { combo: number; lure: boolean; encounters: number }
export const radar = persisted<RadarState>('sv_radar', { chain: 0, patches: 4, uses: 0 });
export const combo = persisted<ComboState>('sv_combo', { combo: 0, lure: false, encounters: 0 });
