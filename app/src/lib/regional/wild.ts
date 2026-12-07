/**
 * The shared "regional wild" format: one JSON per game (data/<game>_wild.json) for the games whose Locator view is a
 * region map of routes, towns and dungeons (Brilliant Diamond / Shining Pearl first; older games follow the same format).
 */
import type { VKey } from '#lib/locator/versions';

/** [national dex, display name, sprite file, form label as in the dex roster ("Alolan", "East Sea") when not the base form] */
export type MonRow = [number, string, string, string?];
/** [mon index, rate % or null, min level, max level, version: 0 both, 1 first version only, 2 second version only] */
export type SpawnRow = [number, number | null, number, number, 0 | 1 | 2];
export interface Group { m: number; rows: SpawnRow[] }
export interface Part { name: string; groups: Group[] }
export type PlaceKind = 'route' | 'town' | 'place';
export interface Place { id: string; name: string; kind: PlaceKind; parts: Part[] }
export interface RegionalData {
  game: string;
  /** two for paired games (the second index of a row's version flag), none for a single game */
  versions: VKey[];
  source: { name: string; url: string };
  methods: string[];
  mons: MonRow[];
  locs: Place[];
}

/** 'both' shows everything; a version key hides the other version's exclusives. */
export type VerPick = 'both' | VKey;

export const inVersion = (data: RegionalData, v: 0 | 1 | 2, pick: VerPick) => pick === 'both' || v === 0 || data.versions[v - 1] === pick;
export const verOf = (data: RegionalData, v: 0 | 1 | 2): VKey | undefined => (v ? data.versions[v - 1] : undefined);
export const levelText = (lo: number, hi: number) => (lo === hi ? `${lo}` : `${lo}–${hi}`);
export const rateText = (r: number | null) => (r === null ? '—' : `${Math.round(r * 10) / 10}%`);

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9♀♂]/g, '');

/** Mon indexes whose name starts with the query (ignoring case, accents and punctuation), or whose dex number is the query. */
export function matchMons(data: RegionalData, query: string): number[] {
  const q = query.trim();
  if (!q) return [];
  if (/^\d+$/.test(q)) { const d = Number(q); return data.mons.flatMap((m, i) => (m[0] === d ? [i] : [])); }
  const n = norm(q);
  return n ? data.mons.flatMap((m, i) => (norm(m[1]).startsWith(n) ? [i] : [])) : [];
}

export interface Hit { place: Place; part: string; method: string; rate: number | null; lo: number; hi: number; v: 0 | 1 | 2 }
export interface Found { mon: number; d: number; name: string; file: string; fl?: string; hits: Hit[] }

/** Every place that lists the matching Pokémon, in the game's place order; best rate first within a place. */
export function findSpecies(data: RegionalData, query: string, pick: VerPick): Found[] {
  const want = matchMons(data, query);
  const out: Found[] = [];
  for (const mi of want) {
    const [d, name, file, fl] = data.mons[mi];
    const hits: Hit[] = [];
    for (const place of data.locs)
      for (const p of place.parts)
        for (const g of p.groups)
          for (const r of g.rows)
            if (r[0] === mi && inVersion(data, r[4], pick)) hits.push({ place, part: p.name, method: data.methods[g.m], rate: r[1], lo: r[2], hi: r[3], v: r[4] });
    if (hits.length) out.push({ mon: mi, d, name, file, fl, hits });
  }
  return out.sort((a, b) => a.d - b.d || a.name.localeCompare(b.name));
}

/** Ids of the places with a hit. */
export const placesOf = (found: Found[]) => new Set(found.flatMap((f) => f.hits.map((h) => h.place.id)));

/** Places that have at least one spawn in the picked version. */
export const withSpawns = (data: RegionalData, pick: VerPick) =>
  data.locs.filter((l) => l.parts.some((p) => p.groups.some((g) => g.rows.some((r) => inVersion(data, r[4], pick)))));

/** A small icon per encounter method, for the Pokémon card's "where" list. */
export function methodIcon(method: string): string {
  const m = method.toLowerCase();
  if (m.includes('rod') || m.includes('fish')) return '🎣';
  if (m.includes('surf') || m.includes('water')) return '🌊';
  if (m.includes('radar')) return '📡';
  if (m.includes('honey')) return '🍯';
  if (m.includes('swarm') || m.includes('outbreak')) return '🌀';
  if (m.includes('alpha')) return '🔺';
  if (m.includes('fixed') || m.includes('static') || m.includes('gift')) return '⭐';
  return '🌿';
}
