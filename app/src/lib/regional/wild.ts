/**
 * The shared "regional wild" format: one JSON per game (data/<game>_wild.json) for the games whose Locator view is a
 * region map of routes, towns and dungeons (Brilliant Diamond / Shining Pearl first; older games follow the same format).
 */
import type { VKey } from '#lib/locator/versions';

/** [national dex, display name, sprite file, form label as in the dex roster ("Alolan", "East Sea") when not the base form] */
export type MonRow = [number, string, string, string?];
/** [mon index, rate % or null, min level, max level, versions: 0 every version, else a bitmask of `versions` indexes (1 = first, 2 = second, 4 = third), optional: mon indexes that can call this one as an SOS ally] */
export type SpawnRow = [number, number | null, number, number, number, number[]?];
export interface Group { m: number; rows: SpawnRow[] }
export interface Part { name: string; groups: Group[] }
export type PlaceKind = 'route' | 'town' | 'place';
export interface Place { id: string; name: string; kind: PlaceKind; parts: Part[] }
export interface RegionalData {
  game: string;
  /** the versions a row's bitmask refers to; none for a single game */
  versions: VKey[];
  source: { name: string; url: string };
  methods: string[];
  mons: MonRow[];
  locs: Place[];
}

/** 'both' shows everything; a version key hides the other version's exclusives. */
export type VerPick = 'both' | VKey;

export const inVersion = (data: RegionalData, v: number, pick: VerPick) => pick === 'both' || v === 0 || !!(v & (1 << data.versions.indexOf(pick)));
/** The versions a row is limited to; empty when it is in every version. */
export function versOf(data: RegionalData, v: number): VKey[] {
  const all = (1 << data.versions.length) - 1;
  if (!v || (v & all) === all) return [];
  return data.versions.filter((_, i) => v & (1 << i));
}
/** The one version a row is limited to, when it is exactly one. */
export const verOf = (data: RegionalData, v: number): VKey | undefined => { const vs = versOf(data, v); return vs.length === 1 ? vs[0] : undefined; };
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

export interface Hit { place: Place; part: string; method: string; rate: number | null; lo: number; hi: number; v: number }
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
    if (hits.length) out.push({ mon: mi, d, name, file, fl, hits: collapseTimes(hits) });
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

const TIMES = [['morning', 'day', 'night'], ['spring', 'summer', 'autumn', 'winter']];
/**
 * Merge hits that differ only by time of day (or season) into one line: "Grass · morning / night", or just "Grass"
 * when it is the same at every time. Keeps the first hit's position.
 */
export function collapseTimes(hits: Hit[]): Hit[] {
  const out: Hit[] = [], seen = new Map<string, { h: Hit; ts: string[] }>();
  for (const h of hits) {
    const m = /^(.*) · (morning|day|night|spring|summer|autumn|winter)$/.exec(h.method);
    if (!m) { out.push(h); continue; }
    const k = [h.place.id, h.part, m[1], h.rate, h.lo, h.hi, h.v].join('|');
    const cur = seen.get(k);
    if (cur) { cur.ts.push(m[2]); continue; }
    const copy = { ...h, method: m[1] };
    seen.set(k, { h: copy, ts: [m[2]] });
    out.push(copy);
  }
  for (const { h, ts } of seen.values()) {
    const fam = TIMES.find((f) => f.includes(ts[0]))!;
    if (ts.length < fam.length) h.method = `${h.method} · ${fam.filter((t) => ts.includes(t)).join(' / ')}`;
  }
  return out;
}
