import { persisted } from '../persist';
import type { Game } from './logic';
/** Which game you play, remembered in this browser and included in the backup file. */
export const swGame = persisted<Game>('sv_swsh_game', 'both', (r) => (r === 'sword' || r === 'shield' ? r : 'both'), (v) => v);
/** Weather filter on the wild spawn page (index into the data's weather list; null = any). Remembered in this browser. */
export const swWeather = persisted<number | null>('sv_swsh_weather', null, (r) => { const n = Number(r); return n >= 1 && n <= 9 ? n : null; }, (v) => String(v));
