import { persisted } from '../persist';
import { bump } from './logic';
import type { Hunt } from './types';

/** Private: lives only in this browser's localStorage. Included in the backup file. */
export const hunts = persisted<Hunt[]>('sv_hunts', []);

const patch = (id: string, f: (h: Hunt) => Hunt) => hunts.update((l) => l.map((h) => (h.id === id ? f(h) : h)));

export const addHunt = (h: Hunt) => hunts.update((l) => [h, ...l]);
export const addCount = (id: string, n: number) => patch(id, (h) => ({ ...h, count: bump(h.count, n) }));
export const setCount = (id: string, n: number) => patch(id, (h) => ({ ...h, count: bump(0, n) }));
export const setNotes = (id: string, notes: string) => patch(id, (h) => ({ ...h, notes }));
export const finishHunt = (id: string, result: 'found' | 'gave-up') => patch(id, (h) => ({ ...h, result, ended: Date.now() }));
export const reopenHunt = (id: string) => patch(id, (h) => ({ ...h, result: '', ended: 0 }));
export const removeHunt = (id: string) => hunts.update((l) => l.filter((h) => h.id !== id));
