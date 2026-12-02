/** Let's Go, Pikachu!/Eevee! wild spawn lookup. Data: Serebii Pokearth (see data/lgpe_locations.json). */
export type Version = 'P' | 'E' | 'both';
/** B = same in both games, P = Pikachu only (or different), E = Eevee only (or different) */
export interface LgMon { d: number; n: string; v: 'B' | 'P' | 'E'; r: string; l: string }
export interface LgGroup { kind: string; mons: LgMon[] }
export interface LgPart { name: string; groups: LgGroup[] }
export interface LgArea { id: string; name: string; rects: [number, number, number, number][]; parts: LgPart[] }
/** Places on the map with no wild spawns: towns and cities, or places that are not in Let's Go (Routes 26-28, Tohjo Falls). */
export interface LgOther { id: string; name: string; rects: [number, number, number, number][]; town: boolean }
export interface LgData { source: string; areas: LgArea[]; other: LgOther[] }

/** Map is shown at 4x the source image. */
export const MAP_SCALE = 4;
export const MAP_SIZE = { w: 800, h: 580 };

export const inVersion = (m: LgMon, v: Version) => v === 'both' || m.v === 'B' || m.v === v;
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

export interface Hit { area: LgArea; part: string; kind: string; mon: LgMon }
export interface Found { d: number; n: string; hits: Hit[] }

/** Spawn rate as a number: "30%" is 30, and a spawn with no listed rate (a rare spawn) sorts last. */
export const rateOf = (r: string) => { const m = r.match(/(\d+(?:\.\d+)?)\s*%/); return m ? Number(m[1]) : -1; };

/** Highest rate first, then highest level, then the lowest-level end of the range, then dex number. */
export function byRateThenLevel(a: LgMon, b: LgMon): number {
  const ra = rateOf(a.r), rb = rateOf(b.r);
  if (ra !== rb) return rb - ra;
  const la = levelRange(a.l) ?? [0, 0], lb = levelRange(b.l) ?? [0, 0];
  return lb[1] - la[1] || lb[0] - la[0] || a.d - b.d;
}

/** All places a species can be found, grouped by species. Matches the start of a name or a dex number. */
export function findSpecies(data: LgData, query: string, v: Version): Found[] {
  const q = fold(query.trim());
  if (!q) return [];
  const out = new Map<number, Found>();
  for (const area of data.areas) for (const p of area.parts) for (const g of p.groups) for (const m of g.mons) {
    if (!inVersion(m, v)) continue;
    if (!(fold(m.n).startsWith(q) || String(m.d) === q)) continue;
    const f = out.get(m.d) ?? { d: m.d, n: m.n, hits: [] };
    f.hits.push({ area, part: p.name, kind: g.kind, mon: m });
    out.set(m.d, f);
  }
  for (const f of out.values()) f.hits.sort((a, b) => byRateThenLevel(a.mon, b.mon));
  return [...out.values()].sort((a, b) => a.d - b.d);
}

/** Areas to highlight on the map for a list of finds. */
export const areasOf = (found: Found[]) => [...new Set(found.flatMap((f) => f.hits.map((h) => h.area.id)))];

/** Parse the lowest and highest level from text like "3 - 56" or "5". */
export function levelRange(l: string): [number, number] | null {
  const m = l.match(/(\d+)\s*(?:-\s*(\d+))?/);
  return m ? [Number(m[1]), Number(m[2] ?? m[1])] : null;
}
export const verLabel = (v: LgMon['v']) => (v === 'B' ? 'Both games' : v === 'P' ? "Let's Go, Pikachu!" : "Let's Go, Eevee!");
