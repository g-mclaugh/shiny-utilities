import { BC, N } from '../outbreak/constants';
import type { RegionKey } from '../outbreak/types';
import { habitat } from './engine';
import type { CellInfo, Ctx, IsoApp } from './types';

export const MINPX = 60;

/** Majority filter via summed-area table: a pixel stays on when more than `thr` of its (2r+1)² window is on. */
export function box(mask: Uint8Array, r: number, thr: number): Uint8Array {
  const W = N + 1, I = new Int32Array(W * W);
  for (let y = 0; y < N; y++) { let row = 0; for (let x = 0; x < N; x++) { row += mask[y * N + x]; I[(y + 1) * W + x + 1] = I[y * W + x + 1] + row; } }
  const out = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(N, y + r + 1);
    for (let x = 0; x < N; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(N, x + r + 1);
      const s = I[y1 * W + x1] - I[y0 * W + x1] - I[y1 * W + x0] + I[y0 * W + x0];
      out[y * N + x] = s > (y1 - y0) * (x1 - x0) * thr ? 1 : 0;
    }
  }
  return out;
}

/** Chamfer 3-4 distance transform: keep pixels at least m (map-px) from the background. */
export function erode(mask: Uint8Array, m: number): Uint8Array {
  if (m <= 0) return mask;
  const INF = 1e9, d = new Int32Array(N * N);
  for (let i = 0; i < N * N; i++) d[i] = mask[i] ? INF : 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x; if (!d[i]) continue; let v = d[i];
    if (x > 0) v = Math.min(v, d[i - 1] + 3);
    if (y > 0) { v = Math.min(v, d[i - N] + 3); if (x > 0) v = Math.min(v, d[i - N - 1] + 4); if (x < N - 1) v = Math.min(v, d[i - N + 1] + 4); }
    d[i] = v;
  }
  for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) {
    const i = y * N + x; if (!d[i]) continue; let v = d[i];
    if (x < N - 1) v = Math.min(v, d[i + 1] + 3);
    if (y < N - 1) { v = Math.min(v, d[i + N] + 3); if (x < N - 1) v = Math.min(v, d[i + N + 1] + 4); if (x > 0) v = Math.min(v, d[i + N - 1] + 4); }
    d[i] = v;
  }
  const out = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) out[i] = d[i] >= 3 * m && d[i] < INF / 2 ? 1 : 0;
  return out;
}

export interface Comp { id: number; n: number; x0: number; y0: number; x1: number; y1: number; cx: number; cy: number }
export function components(mask: Uint8Array, minPx: number): { lab: Int32Array; comps: Comp[] } {
  const lab = new Int32Array(N * N), comps: Comp[] = [], st: number[] = [];
  let id = 0;
  for (let s = 0; s < N * N; s++) {
    if (!mask[s] || lab[s]) continue;
    id++;
    let n = 0, x0 = N, y0 = N, x1 = 0, y1 = 0, sx = 0, sy = 0;
    st.push(s); lab[s] = id;
    while (st.length) {
      const i = st.pop()!, x = i % N, y = (i / N) | 0;
      n++; sx += x; sy += y;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x > 0 && mask[i - 1] && !lab[i - 1]) { lab[i - 1] = id; st.push(i - 1); }
      if (x < N - 1 && mask[i + 1] && !lab[i + 1]) { lab[i + 1] = id; st.push(i + 1); }
      if (y > 0 && mask[i - N] && !lab[i - N]) { lab[i - N] = id; st.push(i - N); }
      if (y < N - 1 && mask[i + N] && !lab[i + N]) { lab[i + N] = id; st.push(i + N); }
    }
    if (n >= minPx) comps.push({ id, n, x0, y0, x1, y1, cx: sx / n, cy: sy / n });
  }
  return { lab, comps };
}

export interface Zone {
  n: number; tier: 'iso' | 'near'; sliver: boolean; comp: Comp; info: CellInfo; area: number; confArea: number;
  fell: boolean; anchor: [number, number]; pct: number;
}
export interface ZoneSet { zones: Zone[]; masks: { iso: Uint8Array; near: Uint8Array } }
export interface ZoneOpts { margin: number; maxComp: number }

/** Shaded hunt zones for one region: cells clipped to terrain the target lives on, smoothed, split into connected components. */
export function buildZones(app: IsoApp, ctx: Ctx, results: CellInfo[], reg: RegionKey, terr: Uint8Array, o: ZoneOpts): ZoneSet {
  const r = app.regions[reg], step = r.d / 20, half = step / 2, hab = habitat(app, ctx, reg);
  const cellIdx = new Int16Array(N * N).fill(-1);
  const tier = (i: CellInfo): 'iso' | 'near' | null => (i.offtime || !i.present ? null : i.comp === 0 ? 'iso' : i.comp <= o.maxComp ? 'near' : null);
  const masks = { iso: new Uint8Array(N * N), near: new Uint8Array(N * N) };
  const cells = results.filter((i) => i.reg === reg && tier(i));
  cells.forEach((i, ci) => {
    const t = i.t, tr = tier(i)!, allowed = t.g != null ? new Set(BC[app.groups[t.g].biome] ?? [...hab]) : hab;
    const x0 = Math.max(0, Math.floor(((t.x - half) / r.d) * N)), x1 = Math.min(N, Math.ceil(((t.x + half) / r.d) * N));
    const y0 = Math.max(0, Math.floor(((t.y - half) / r.d) * N)), y1 = Math.min(N, Math.ceil(((t.y + half) / r.d) * N));
    let ok = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (allowed.has(terr[y * N + x])) ok++;
    i.sliver = ok < 400; // tile is mostly water/off-habitat: keep the whole tile so a real spawn spot is never dropped
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const p = y * N + x; if (i.sliver || allowed.has(terr[p])) { masks[tr][p] = 1; cellIdx[p] = ci; } }
  });
  const out: Zone[] = [];
  for (const tr of ['iso', 'near'] as const) {
    let m: Uint8Array = masks[tr];
    if (!m.some((v) => v)) continue;
    m = box(m, 3, 0.5); m = box(m, 2, 0.5);
    let base: Uint8Array = o.margin > 0 ? erode(m, o.margin) : m, fell = false;
    let rc = components(base, MINPX);
    if (o.margin > 0 && !rc.comps.length) { base = m; rc = components(m, MINPX); fell = true; }
    const { lab, comps } = rc;
    comps.forEach((c) => {
      const tally: Record<number, number> = {}, cellTally: Record<number, number> = {};
      for (let y = c.y0; y <= c.y1; y++) for (let x = c.x0; x <= c.x1; x++) {
        const p = y * N + x; if (lab[p] !== c.id) continue;
        const ci = cellIdx[p];
        if (ci >= 0) { cellTally[ci] = (cellTally[ci] || 0) + 1; const t = cells[ci].t; tally[t.a] = (tally[t.a] || 0) + 1; }
      }
      const bestCell = +Object.keys(cellTally).sort((a, b) => cellTally[+b] - cellTally[+a])[0];
      const area = +Object.keys(tally).sort((a, b) => tally[+b] - tally[+a])[0];
      const conf = Object.keys(cellTally).reduce((s, ci) => s + (cells[+ci].t.ac ? cellTally[+ci] : 0), 0) / c.n;
      let best: [number, number] | null = null, bd = 1e18; // anchor: component pixel nearest to the centroid
      for (let y = c.y0; y <= c.y1; y += 2) for (let x = c.x0; x <= c.x1; x += 2) {
        const p = y * N + x;
        if (lab[p] === c.id) { const dd = (x - c.cx) ** 2 + (y - c.cy) ** 2; if (dd < bd) { bd = dd; best = [x, y]; } }
      }
      out.push({ n: 0, tier: tr, sliver: !!cells[bestCell].sliver, comp: c, info: cells[bestCell], area, confArea: conf, fell, anchor: best ?? [c.cx | 0, c.cy | 0], pct: (c.n / (N * N)) * 100 });
    });
  }
  out.sort((a, b) => (a.tier === 'iso' ? 0 : 1) - (b.tier === 'iso' ? 0 : 1) || b.comp.n - a.comp.n);
  out.forEach((z, i) => (z.n = i + 1));
  return { zones: out, masks };
}

const col = (r: number, g: number, b: number, a: number) => (a << 24) | (b << 16) | (g << 8) | r;
/** Paint gold (isolated) and orange (shared) zones, with a brighter core inside the safety margin, to a PNG data URL. Browser only. */
export function paintZones(Z: ZoneSet, margin: number): string {
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d')!, img = x.createImageData(N, N), d = new Uint32Array(img.data.buffer);
  const fullIso = col(251, 191, 36, 70), coreIso = col(251, 191, 36, 150), edgeIso = col(255, 255, 255, 255), fullNear = col(251, 146, 60, 60), coreNear = col(251, 146, 60, 130);
  for (const tr of ['near', 'iso'] as const) {
    const m = Z.masks[tr];
    const kp = (mk: Uint8Array) => { const r = components(mk, MINPX), ok = new Set(r.comps.map((c) => c.id)), o = new Uint8Array(N * N); for (let p = 0; p < N * N; p++) if (r.lab[p] && ok.has(r.lab[p])) o[p] = 1; return o; };
    if (!m.some((v) => v)) continue;
    const sm = kp(box(box(m, 3, 0.5), 2, 0.5));
    let core = margin > 0 ? erode(sm, margin) : sm;
    if (margin > 0 && !core.some((v) => v)) core = sm;
    core = kp(core);
    for (let p = 0; p < N * N; p++) { if (sm[p]) d[p] = tr === 'iso' ? fullIso : fullNear; if (core[p]) d[p] = tr === 'iso' ? coreIso : coreNear; }
    for (let y = 1; y < N - 1; y++) for (let xx = 1; xx < N - 1; xx++) { const p = y * N + xx; if (core[p] && (!core[p - 1] || !core[p + 1] || !core[p - N] || !core[p + N])) d[p] = tr === 'iso' ? edgeIso : col(255, 230, 200, 255); }
  }
  x.putImageData(img, 0, 0);
  return c.toDataURL();
}
