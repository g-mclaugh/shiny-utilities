/** Sword/Shield wild spawn lookup by weather. Data: Serebii Pokearth (see data/swsh_wild.json). */
import { label, type Game, type SMon } from './logic';

/** [species key, rate in % (null = no listed rate), lowest level, highest level, version: B both / S Sword / H Shield] */
export type WEntry = [string, number | null, number, number, 'B' | 'S' | 'H'];
export interface WGroup { a: number; m: number; w: number; e: WEntry[] }
export interface WLoc { id: string; name: string; region: string; areas: string[]; g: WGroup[] }
export interface WildData { weathers: string[]; methods: string[]; regions: Record<string, string>; mons: Record<string, SMon>; locations: WLoc[] }

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
export const weatherName = (d: WildData, i: number) => (i === 0 ? 'All weather' : d.weathers[i].replace(' Weather', ''));
export const inGame = (v: WEntry[4], g: Game) => v === 'B' || (v === 'S' ? g !== 'shield' : g !== 'sword');
/** Which weather a filter lets through: 0 (All weather) always counts. null means any weather. */
export const weatherOk = (w: number, filter: number | null) => w === 0 || filter === null || w === filter;

/** Highest rate first (no rate last), then highest level, then lowest level. */
export function byRateThenLevel(a: WEntry, b: WEntry): number {
  const ra = a[1] ?? -1, rb = b[1] ?? -1;
  return rb - ra || b[3] - a[3] || b[2] - a[2];
}
export const levelText = (lo: number, hi: number) => (lo === hi ? `${lo}` : `${lo}–${hi}`);
export const rateText = (r: number | null) => (r === null ? 'no listed rate' : `${Math.round(r * 100) / 100}%`);

/** True if the location has spawns that differ by weather. */
export const hasWeather = (loc: WLoc) => loc.g.some((g) => g.w > 0);

export interface Section { area: string; method: string; weathers: number[]; entries: WEntry[] }
/** The tables to show for a location: one per area and spawn type, with weathers that have identical contents merged. */
export function sectionsFor(d: WildData, loc: WLoc, game: Game, weather: number | null): Section[] {
  const out: Section[] = [];
  const order = loc.g.map((g, i) => ({ g, i }));
  for (const { g } of order) {
    if (!weatherOk(g.w, weather)) continue;
    const entries = g.e.filter((e) => inGame(e[4], game)).sort(byRateThenLevel);
    if (!entries.length) continue;
    const sig = JSON.stringify(entries);
    const prev = out.find((s) => s.area === loc.areas[g.a] && s.method === d.methods[g.m] && JSON.stringify(s.entries) === sig);
    if (prev) prev.weathers.push(g.w);
    else out.push({ area: loc.areas[g.a], method: d.methods[g.m], weathers: [g.w], entries });
  }
  return out;
}
/** "Any weather" when the section covers every weather the location has, otherwise the names. */
export function weatherLabel(d: WildData, loc: WLoc, ws: number[]): string {
  if (ws.length === 1 && ws[0] === 0) return 'All weather';
  const all = new Set(loc.g.map((g) => g.w).filter((w) => w > 0));
  const mine = new Set(ws.filter((w) => w > 0));
  if (mine.size > 1 && [...all].every((w) => mine.has(w))) return 'Any weather';
  return [...mine].sort((a, b) => a - b).map((w) => weatherName(d, w)).join(', ');
}

export interface Hit { loc: Loc2; area: string; method: string; weathers: number[]; rate: number | null; lo: number; hi: number; games: 'B' | 'S' | 'H' }
type Loc2 = WLoc;
export interface Found { key: string; mon: SMon; hits: Hit[] }

/** Every place a species spawns for the chosen game and weather, best rates first. */
/** Every wild spawn of one species/form (by key), merged across weathers and sorted rate desc, then level desc. */
export function spawnsOf(d: WildData, key: string, game: Game, weather: number | null): Hit[] {
  const hits: Hit[] = [];
  for (const loc of d.locations) {
    for (const g of loc.g) {
      if (!weatherOk(g.w, weather)) continue;
      for (const e of g.e) {
        if (e[0] !== key || !inGame(e[4], game)) continue;
        const area = loc.areas[g.a], method = d.methods[g.m];
        const prev = hits.find((h) => h.loc === loc && h.area === area && h.method === method && h.rate === e[1] && h.lo === e[2] && h.hi === e[3] && h.games === e[4]);
        if (prev) { if (!prev.weathers.includes(g.w)) prev.weathers.push(g.w); }
        else hits.push({ loc, area, method, weathers: [g.w], rate: e[1], lo: e[2], hi: e[3], games: e[4] });
      }
    }
  }
  return hits.sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1) || b.hi - a.hi || b.lo - a.lo || a.loc.name.localeCompare(b.loc.name));
}

export function findSpawns(d: WildData, query: string, game: Game, weather: number | null): Found[] {
  const q = fold(query.trim());
  if (!q) return [];
  const out: Found[] = [];
  for (const [key, mon] of Object.entries(d.mons)) {
    if (!(fold(mon.n).startsWith(q) || String(mon.d) === q || fold(label(mon)).startsWith(q))) continue;
    const hits = spawnsOf(d, key, game, weather);
    if (hits.length) {
      out.push({ key, mon, hits });
    }
  }
  return out.sort((a, b) => a.mon.d - b.mon.d || a.key.localeCompare(b.key));
}
export const regionsOf = (found: Found[]) => [...new Set(found.flatMap((f) => f.hits.map((h) => h.loc.region)))];
export const locationsOf = (found: Found[]) => [...new Set(found.flatMap((f) => f.hits.map((h) => h.loc.id)))];
