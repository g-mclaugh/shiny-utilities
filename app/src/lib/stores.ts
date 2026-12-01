import { writable } from 'svelte/store';
import { persisted, boolStore, numStore } from './persist';
import type { Stock, PlanMode } from './herba';

// Persistent keys match the legacy pages, so a browser that used the old site keeps its Herba counts and toggles.
export const herbaStock = persisted<Stock>('sv_herba', {});
export const charm = boolStore('sv_charm', false);
export const players = numStore('sv_players', 1);

// Planner UI state (not persisted)
export const plannerOpen = writable(false);
export const plannerWants = writable<Record<string, number>>({});
export const plannerMode = writable<PlanMode>('balance');

export function openPlanner(type?: string) {
  if (type) plannerWants.update((w) => (Object.values(w).some((n) => n) ? w : { ...w, [type]: 1 }));
  plannerOpen.set(true);
}
