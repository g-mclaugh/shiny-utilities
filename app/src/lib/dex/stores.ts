import { derived } from 'svelte/store';
import { persisted, boolStore } from '../persist';
import { collected, type Codes } from './csv';

/** Private: lives only in this browser's localStorage; the site ships with an empty dex. */
export const dexCodes = persisted<Codes>('sv_dex', {});
/** Let the hunting tools take the dex into account. Off by default. */
export const useDex = boolStore('sv_usedex', false);
/** Hide species already collected when browsing by sandwich type. */
export const hideOwned = boolStore('sv_hideowned', false);

/** Collected keys as `dex` (base form) or `dex-form`. */
export const ownedIds = derived([dexCodes, useDex], ([c, on]) => {
  const s = new Set<string>();
  if (!on) return s;
  for (const k in c) if (collected(c[k])) s.add(k);
  return s;
});

import { writable } from 'svelte/store';
import { loadRoster, buildOwnerIndex } from './roster';
const rosterIdx = writable<Map<string, string>>(new Map());
let started = false;
/** Load the public roster once so species (dex + form) can be matched to dex keywords. */
export function initDex() { if (started) return; started = true; loadRoster().then((r) => rosterIdx.set(buildOwnerIndex(r))).catch(() => {}); }
/** `(dex, form) => do I own this shiny?`  Always false while "use my dex" is off. */
export const isOwned = derived([ownedIds, rosterIdx], ([o, idx]) => (dex: number, form = 0) => { const k = idx.get(`${dex}:${form}`); return !!k && o.has(k); });
