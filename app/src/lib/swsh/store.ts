import { persisted } from '../persist';
import type { Game } from './logic';
/** Which game you play, remembered in this browser and included in the backup file. */
export const swGame = persisted<Game>('sv_swsh_game', 'both', (r) => (r === 'sword' || r === 'shield' ? r : 'both'), (v) => v);
