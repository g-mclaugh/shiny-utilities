import { AC, BC, N, TIMES } from './constants';
import { blobs, dilate, type Blob } from './grid';
import type { AppData, ListEntry, OutbreakData, RegionKey, Tile } from './types';
import { norm } from '../types';

export interface Index { byName: Record<string, string[]>; list: ListEntry[] }

/** Outbreak-capable species list (one entry per species, with per-region forms), in dex order. */
export function buildIndex(app: AppData, ob: OutbreakData): Index {
  const byName: Record<string, string[]> = {};
  for (const k in app.species) (byName[norm(app.species[k].name)] ??= []).push(k);
  const seen: Record<string, ListEntry> = {};
  for (const reg of Object.keys(ob.mons) as RegionKey[])
    for (const lab in ob.mons[reg]) {
      const base = lab.split(' (')[0], n = norm(base);
      const e = (seen[n] ??= { n, label: base, k: null, dex: 1e5, regs: {} });
      const r = (e.regs[reg] ??= { forms: {} });
      r.forms[lab] = ob.mons[reg][lab];
    }
  const list = Object.values(seen).map((e) => {
    const ks = byName[e.n];
    e.k = ks ? ks[0] : null;
    e.dex = e.k ? app.species[e.k].dex : 1e5;
    return e;
  }).sort((a, b) => a.dex - b.dex || a.label.localeCompare(b.label));
  return { byName, list };
}

export const codesFor = (e: ListEntry, reg: RegionKey): string[] => {
  const s = new Set<string>();
  for (const c of Object.values(e.regs[reg]?.forms ?? {})) c.forEach((x) => s.add(x));
  return [...s];
};
const wantSet = (codes: string[]) => new Set(codes.map((c) => AC[c]).filter(Boolean));

export interface AreaInfo { page: string; codes: Set<string>; groups: number; onMap: boolean }

/** Named areas (encounter-table sections) that contain any of the biome codes. */
export function areasFor(app: AppData, reg: RegionKey, codes: string[]): AreaInfo[] {
  const bulb = app.regions[reg].bulb, want = wantSet(codes), m: Record<string, { page: string; codes: Set<string>; groups: number }> = {};
  for (const g of app.groups) {
    if (g.region !== bulb || !want.has(g.biome)) continue;
    const o = (m[g.page] ??= { page: g.page, codes: new Set(), groups: 0 });
    o.codes.add(g.biome); o.groups++;
  }
  const tilePages = new Set(app.regions[reg].tiles.map((t) => app.pages[t.a]));
  return Object.values(m)
    .map((o) => ({ ...o, onMap: tilePages.has(o.page) }))
    .sort((a, b) => Number(b.onMap) - Number(a.onMap) || b.groups - a.groups || a.page.localeCompare(b.page));
}

/** Times of day the species normally spawns in these biomes; null when the tables don't list it. */
export function timesFor(app: AppData, reg: RegionKey, codes: string[], n: string): string[] | null {
  const bulb = app.regions[reg].bulb, want = wantSet(codes), mx = [0, 0, 0, 0];
  let found = false;
  for (const g of app.groups) {
    if (g.region !== bulb || !want.has(g.biome)) continue;
    const m = g.mons.find((x) => norm(x.name) === n);
    if (!m) continue;
    found = true;
    m.w.forEach((w, i) => (mx[i] = Math.max(mx[i], w || 0)));
  }
  return found ? TIMES.filter((_, i) => mx[i] > 0) : null;
}

/** Pages (areas) the Bulbapedia tables list the species under, in a region. */
export const wildPagesFor = (app: AppData, reg: RegionKey, n: string): Set<string> =>
  new Set(app.groups.filter((g) => g.region === app.regions[reg].bulb && g.mons.some((m) => norm(m.name) === n)).map((g) => g.page));

export interface Shade {
  M: Uint8Array;            // pink: where the outbreak species can appear
  A: Uint8Array;            // footprint of the involved areas (stand-zone candidates)
  mode: 'natural' | 'biome';
  tiles: number;
  hit: Record<number, Tile[]>; // tiles per area index, for labels
  codes: string[];
  reg: RegionKey;
}

const tileBox = (t: Tile, half: number, d: number) => ({
  x0: Math.max(0, Math.floor(((t.x - half) / d) * N)), x1: Math.min(N, Math.ceil(((t.x + half) / d) * N)),
  y0: Math.max(0, Math.floor(((t.y - half) / d) * N)), y1: Math.min(N, Math.ceil(((t.y + half) / d) * N))
});

/**
 * Pink mask = Serebii spawn tiles where the species NATURALLY spawns (outbreaks are drawn from the species of the area you stand in),
 * limited to terrain its outbreak biome can occupy. Falls back to every area containing the biome when there is no natural-spawn data.
 */
export function computeShade(app: AppData, idx: Index, e: ListEntry, reg: RegionKey, terr: Uint8Array): Shade {
  const r = app.regions[reg], codes = codesFor(e, reg), half = r.d / 20 / 2;
  const bpages = new Set(areasFor(app, reg, codes).map((a) => a.page));
  const allowed = new Set<number>();
  wantSet(codes).forEach((w) => (BC[w] ?? []).forEach((c) => allowed.add(c)));
  const M = new Uint8Array(N * N), A = new Uint8Array(N * N), hit: Record<number, Tile[]> = {};
  const mine = new Set(idx.byName[e.n] ?? []);
  let nat = r.tiles.filter((t) => t.sp.some((k) => mine.has(k)));
  // cross-check with Bulbapedia's encounter tables: drop spawn tiles that were attributed to a different area
  const wild = wildPagesFor(app, reg, e.n);
  if (wild.size) { const f = nat.filter((t) => wild.has(app.pages[t.a])); if (f.length) nat = f; }
  const natPages = new Set(nat.map((t) => app.pages[t.a]));
  let mode: Shade['mode'] = 'natural';
  if (!nat.length) { mode = 'biome'; nat = r.tiles.filter((t) => bpages.has(app.pages[t.a])); }
  const areaPages = mode === 'natural' ? natPages : bpages;
  let tiles = 0;
  for (const t of nat) {
    tiles++;
    const { x0, x1, y0, y1 } = tileBox(t, half, r.d);
    let ok = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (allowed.has(terr[y * N + x])) ok++;
    const whole = ok < 400;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const p = y * N + x; if (whole || allowed.has(terr[p])) M[p] = 1; }
    (hit[t.a] ??= []).push(t);
  }
  for (const t of r.tiles) {
    if (!areaPages.has(app.pages[t.a])) continue;
    const { x0, x1, y0, y1 } = tileBox(t, half, r.d);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) A[y * N + x] = 1;
  }
  return { M, A, mode, tiles, hit, codes, reg };
}

/** Pixels nobody can stand on: Paldea's Great Crater wall + Area Zero dome, Terarium's outer tan ring. */
export function unwalkable(app: AppData, reg: RegionKey): Uint8Array {
  const m = new Uint8Array(N * N);
  if (reg === 'terarium') {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Math.hypot(x - 513, y - 515) > 436) m[y * N + x] = 1;
    return m;
  }
  if (reg !== 'paldea') return m;
  const r = app.regions.paldea, ts = r.tiles.filter((t) => app.pages[t.a] === 'Area Zero');
  if (!ts.length) return m;
  const cx = (ts.reduce((s, t) => s + t.x, 0) / ts.length / r.d) * N, cy = (ts.reduce((s, t) => s + t.y, 0) / ts.length / r.d) * N, R = 145;
  for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(N, cy + R); y++)
    for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(N, cx + R); x++) if (Math.hypot(x - cx, y - cy) <= R) m[y * N + x] = 1;
  return m;
}

export interface Stand { S1: Uint8Array; px: number; used: number; ring: boolean; pins: Blob[] }

/** Walkable ground in the involved areas, away from the pink biome (distance adapts), with a ring fallback for small areas. */
export function computeStand(app: AppData, sh: Shade, terr: Uint8Array): Stand {
  const cr = unwalkable(app, sh.reg), { M, A } = sh;
  let S1 = new Uint8Array(N * N), px = 0, used = 0, ring = false;
  for (const mg of [14, 8, 4]) {
    const dm = dilate(M, mg), t = new Uint8Array(N * N);
    let n = 0;
    for (let p = 0; p < N * N; p++) if (A[p] && !dm[p] && !cr[p] && terr[p] !== 1 && terr[p] !== 2) { t[p] = 1; n++; }
    if (n >= 3000 || mg === 4) { S1 = t; px = n; used = mg; break; }
  }
  if (px < 1500) {
    ring = true; px = 0; S1 = new Uint8Array(N * N);
    const dm = dilate(M, 4), far = dilate(M, 32);
    for (let p = 0; p < N * N; p++) if (far[p] && !dm[p] && !cr[p] && terr[p] !== 1 && terr[p] !== 2) { S1[p] = 1; px++; }
  }
  return { S1, px, used, ring, pins: blobs(S1, 3) };
}
