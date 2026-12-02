import { persisted } from '../persist';
import type { Version } from './logic';
/** Which game you play, remembered in this browser and included in the backup file. */
export const lgVersion = persisted<Version>('sv_lgpe_version', 'both', (r) => (r === 'P' || r === 'E' ? r : 'both'), (v) => v);
