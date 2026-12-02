/** Legends: Arceus regular wild spawns, alpha spawns and special spawns, per location. Data: data/pla_wild.json (from Serebii). */
export interface WSpawn {
  sec: number; d: number; n: string; fl?: string; file: string; alpha?: boolean; l: [number, number];
  /** rate groups, best first: [rate %, indexes into `conds`] (rate null when the page lists none) */
  p: [number | null, number[]][];
}
export interface WLoc { id: string; name: string; spawns: WSpawn[] }
export interface WildData { source: string; sections: string[]; conds: string[]; areas: Record<string, WLoc[]> }

export const SECTION_LABEL: Record<string, string> = {
  'Standard Spawn': 'Wild', 'Standard Spawn - In Air': 'In the air', 'Alpha Spawn': 'Alpha spawn', 'Shaking Tree': 'Shaking tree',
  'Shaking Ore Deposits': 'Shaking ore deposit', Swimming: 'Swimming', Flying: 'Flying', 'Unown Spawn': 'Unown', 'Event Spawn': 'Event spawn'
};
export const label = (m: { n: string; fl?: string }) => (m.fl ? `${m.fl} ${m.n}` : m.n);
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

const TIMES = ['Morning', 'Day', 'Evening', 'Night'];
/** "Night - Rain" style conditions as plain words: "Night (Rain, Fog)", or "any time" when it is always. */
export function whenText(conds: string[]): string {
  const byWeather = new Map<string, Set<string>>();
  for (const c of conds) {
    const [t, w] = c.split(' - ');
    const set = byWeather.get(w) ?? new Set<string>(); byWeather.set(w, set);
    for (const x of t === 'All Day' ? TIMES : [t]) set.add(x);
  }
  const byTimes = new Map<string, string[]>();
  for (const [w, set] of byWeather) {
    const k = set.size === 4 ? 'any time' : TIMES.filter((t) => set.has(t)).join(', ');
    byTimes.set(k, [...(byTimes.get(k) ?? []), w]);
  }
  return [...byTimes].map(([t, ws]) => (ws.length === 1 && ws[0] === 'All Weather' ? t : `${t} (${ws.filter((w) => w !== 'All Weather').join(', ') || 'any weather'})`)).join('; ');
}

export const bestRate = (s: WSpawn) => s.p.reduce<number | null>((a, [r]) => (r !== null && (a === null || r > a) ? r : a), null);
/** Highest rate first (no rate last), then highest level, then dex number. */
export const bySpawn = (a: WSpawn, b: WSpawn) => (bestRate(b) ?? -1) - (bestRate(a) ?? -1) || b.l[1] - a.l[1] || a.d - b.d;
export const levelText = (l: [number, number]) => (l[0] === l[1] ? `${l[0]}` : `${l[0]}–${l[1]}`);
/** "61.35%" / "no listed rate" for one rate group. */
export const rateText = (r: number | null) => (r === null ? 'no listed rate' : `${r}%`);

export interface WHit { area: string; loc: WLoc; sec: string; spawn: WSpawn }
export interface WFound { d: number; n: string; hits: WHit[] }

/** Every place a species can be found in the wild, by the start of its name or its dex number. Alpha-only filter optional. */
export function findWild(data: WildData, query: string, alphaOnly = false): WFound[] {
  const q = fold(query);
  if (!q) return [];
  const num = /^\d+$/.test(query.trim()) ? Number(query.trim()) : null;
  const out = new Map<number, WFound>();
  for (const [area, locs] of Object.entries(data.areas)) for (const loc of locs) for (const s of loc.spawns) {
    if (num !== null ? s.d !== num : !(fold(s.n).startsWith(q) || fold(label(s)).startsWith(q))) continue;
    if (alphaOnly && !s.alpha && data.sections[s.sec] !== 'Alpha Spawn') continue;
    const f = out.get(s.d) ?? { d: s.d, n: s.n, hits: [] };
    f.hits.push({ area, loc, sec: data.sections[s.sec], spawn: s }); out.set(s.d, f);
  }
  for (const f of out.values()) f.hits.sort((a, b) => bySpawn(a.spawn, b.spawn));
  return [...out.values()].sort((a, b) => a.d - b.d);
}
export const areasOf = (found: WFound[]) => [...new Set(found.flatMap((f) => f.hits.map((h) => h.area)))];
export const locsOf = (found: WFound[]) => new Set(found.flatMap((f) => f.hits.map((h) => h.loc.id)));
