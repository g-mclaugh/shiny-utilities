import { persisted } from '../persist';

/** Private to this browser (localStorage) and included in the backup file. */
export interface SavedSandwich { id: string; name: string; recipe: string; saved: number }
export const savedSandwiches = persisted<SavedSandwich[]>('sv_sandwiches', []);
/** the sandwich currently on the table, as recipe text */
export const currentRecipe = persisted<string>('sv_sandwich_cur', '', (r) => r, (v) => v);

export const saveSandwich = (name: string, recipe: string, now = Date.now()) =>
  savedSandwiches.update((l) => [{ id: `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`, name: name.trim() || 'My sandwich', recipe, saved: now }, ...l]);
export const removeSandwich = (id: string) => savedSandwiches.update((l) => l.filter((s) => s.id !== id));
