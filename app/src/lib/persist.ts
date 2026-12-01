import { writable, type Writable } from 'svelte/store';

/** A writable store mirrored to localStorage under `key`. Same keys as the legacy pages, so existing browser data carries over. */
export function persisted<T>(key: string, initial: T, parse?: (raw: string) => T, serialize?: (v: T) => string): Writable<T> {
  let start = initial;
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    if (raw !== null) start = parse ? parse(raw) : (JSON.parse(raw) as T);
  } catch {
    /* corrupt or unavailable storage: fall back to the default */
  }
  const store = writable<T>(start);
  store.subscribe((v) => {
    try {
      localStorage.setItem(key, serialize ? serialize(v) : JSON.stringify(v));
    } catch {
      /* storage full or blocked: keep working in memory */
    }
  });
  return store;
}

export const boolStore = (key: string, initial: boolean) =>
  persisted<boolean>(key, initial, (r) => r === '1' || r === 'true', (v) => (v ? '1' : '0'));
export const numStore = (key: string, initial: number) =>
  persisted<number>(key, initial, (r) => Number(r) || initial, (v) => String(v));
