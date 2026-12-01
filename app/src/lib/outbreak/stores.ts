import { boolStore, numStore, persisted } from '../persist';

// Same keys as the legacy outbreak page.
export const obSpark = boolStore('sv_ob_spark', true);
export const obStand = boolStore('sv_ob_stand', true);
export const obCount = numStore('sv_ob_count', 0);
export interface LogEntry { skips: number; hits: number; note: string; lastHit?: boolean }
export const obLog = persisted<Record<string, LogEntry>>('sv_ob_log', {});

export const emptyLog = (): LogEntry => ({ skips: 0, hits: 0, note: '' });
