import { boolStore, persisted } from '../persist';
import { blank, type Mon } from './types';

/** Private: only in this browser's localStorage. Backed up with the CSV/JSON export on the collection page. */
export const collection = persisted<Mon[]>('sv_collection', []);

/** New entries start marked shiny (turn off if you are logging regular Pokémon). */
export const shinyDefault = boolStore('sv_collection_shiny_default', true);

/** Your trainer name; new entries start with it as their OT. */
export const trainerName = persisted<string>('sv_trainer_name', '');

/** A fresh entry for the shared add form, optionally prefilled. */
export const newMon = (o: Partial<Mon> = {}): Mon => ({ ...blank(), ...o });

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export function saveMon(m: Mon) {
  collection.update((l) => {
    if (m.id && l.some((x) => x.id === m.id)) return l.map((x) => (x.id === m.id ? { ...m } : x));
    return [{ ...m, id: m.id || uid(), added: m.added || Date.now() }, ...l];
  });
}
export const removeMon = (id: string) => collection.update((l) => l.filter((x) => x.id !== id));
export const toggleFav = (id: string) => collection.update((l) => l.map((x) => (x.id === id ? { ...x, fav: !x.fav } : x)));
