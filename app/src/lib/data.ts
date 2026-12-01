import { asset } from './config';

const cache = new Map<string, Promise<unknown>>();
/** Fetch a static JSON file once and share the promise. */
export function loadJSON<T>(path: string): Promise<T> {
  if (!cache.has(path)) {
    cache.set(path, fetch(asset(path)).then((r) => {
      if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
      return r.json();
    }));
  }
  return cache.get(path) as Promise<T>;
}
