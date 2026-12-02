import type { MapSpec, Shape } from '#lib/locator/map';

export type SvRegion = 'paldea' | 'kitakami' | 'terarium';
export type SvVer = 'both' | 'scarlet' | 'violet';
export const SV_REGIONS: { id: SvRegion; name: string; page: string; d: number; half: number }[] = [
  { id: 'paldea', name: 'Paldea', page: 'Paldea', d: 5000, half: 125 },
  { id: 'kitakami', name: 'Kitakami', page: 'Kitakami', d: 2000, half: 50 },
  { id: 'terarium', name: 'Blueberry (Terarium)', page: 'Blueberry', d: 2000, half: 50 }
];
export const MAP_PX = 1280;

export interface SvTile { id: number; x: number; y: number; a: number; v?: string; sp: string[] }
export interface SvApp { species: Record<string, { dex: number; form: number; name: string }>; regions: Record<SvRegion, { d: number; tiles: SvTile[] }>; pages: string[] }
export interface SvRow {
  page: string; region: string; section: string; dex: string; name: string; form: string | null; scarlet: string; violet: string; level: string;
  weights: { morning: string; day: string; evening: string; night: string }; media: string[];
}
export interface SvEnc { rows: SvRow[] }

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Species keys (like p250) whose name starts with the query, or whose dex number is the query. */
export function findKeys(app: SvApp, query: string): string[] {
  const q = fold(query);
  if (!q) return [];
  const num = /^\d+$/.test(query.trim()) ? Number(query.trim()) : null;
  return Object.entries(app.species).filter(([, s]) => (num !== null ? s.dex === num : fold(s.name).startsWith(q))).map(([k]) => k);
}

/** A tile counts for a version when it is shared or belongs to that version. */
export const tileOn = (t: SvTile, ver: SvVer) => ver === 'both' || !t.v || t.v === 'plain' || t.v === ver;

/** Areas (page names) whose published spawn lists include one of these dex numbers, per region page name. */
export function areasWith(enc: SvEnc, regionPage: string, dexes: Set<number>, ver: SvVer): Set<string> {
  const out = new Set<string>();
  if (!dexes.size) return out;
  for (const r of enc.rows) if (r.region === regionPage && dexes.has(Number(r.dex)) && rowOn(r, ver)) out.add(r.page);
  return out;
}

/**
 * Map cells to light: a cell counts when its area's published list includes the species AND the cell's own spawn table can produce it
 * (the second test keeps cave-only or water-only spawns off the rest of a big area).
 */
export function litTiles(app: SvApp, region: SvRegion, keys: string[], ver: SvVer, areas: Set<string>): Set<number> {
  const ks = new Set(keys), out = new Set<number>();
  if (!ks.size || !areas.size) return out;
  for (const t of app.regions[region].tiles) if (tileOn(t, ver) && areas.has(app.pages[t.a]) && t.sp.some((k) => ks.has(k))) out.add(t.id);
  return out;
}

export const tileKey = (id: number) => `t${id}`;

export function buildMap(app: SvApp, region: SvRegion, ver: SvVer): MapSpec {
  const r = SV_REGIONS.find((x) => x.id === region)!, k = MAP_PX / r.d, h = r.half * k;
  const shapes: Shape[] = app.regions[region].tiles.map((t) => {
    const area = app.pages[t.a];
    return {
      id: tileKey(t.id), name: area, rect: [t.x * k - h, t.y * k - h, t.x * k + h, t.y * k + h],
      state: tileOn(t, ver) ? undefined : 'gone', title: tileOn(t, ver) ? area : `${area} (${t.v === 'scarlet' ? 'Scarlet' : 'Violet'} only)`, tab: false
    };
  });
  return { name: `Map of ${r.name} with a cell for each spawn area`, overview: { image: `assets/maps/sv-${region}.jpg`, w: MAP_PX, h: MAP_PX, variant: 'tiles', shapes }, regions: {} };
}

/** Areas of a region, in name order, with their tile ids. */
export function areasOf(app: SvApp, region: SvRegion): Map<string, number[]> {
  const m = new Map<string, number[]>();
  for (const t of app.regions[region].tiles) { const n = app.pages[t.a]; m.set(n, [...(m.get(n) ?? []), t.id]); }
  return new Map([...m].sort((a, b) => a[0].localeCompare(b[0])));
}

export const rowOn = (r: SvRow, ver: SvVer) => ver === 'both' ? r.scarlet === 'yes' || r.violet === 'yes' : r[ver] === 'yes';
export const rowsOf = (enc: SvEnc, regionPage: string, area: string, ver: SvVer) => enc.rows.filter((r) => r.region === regionPage && r.page === area && rowOn(r, ver));
export const TIMES = ['morning', 'day', 'evening', 'night'] as const;
export const weight = (r: SvRow, t: (typeof TIMES)[number]) => Number(r.weights[t]) || 0;

/** Species names in app_data are lower case; capitalise each word (and the part after a hyphen). */
export const title = (n: string) => n.replace(/(^|[\s-])([a-z])/g, (_, a, b) => a + b.toUpperCase());
