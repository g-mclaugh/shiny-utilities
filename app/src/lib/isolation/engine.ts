import { norm, cap } from '../types';
import { BC } from '../outbreak/constants';
import type { RegionKey } from '../outbreak/types';
import { TIMES4, type CellInfo, type Ctx, type IsoApp, type IsoTile, type TimeKey, type Version } from './types';

export interface IsoIndex {
  byName: Record<string, string[]>;
  names: { n: string; label: string; dex: number; k: string }[];
  keyByDex: Record<number, string>;
  /** region-wide time availability per species (max weight over all tables in the region): fallback for tiles not matched to a table */
  sw: Record<string, Record<string, number[]>>;
}

export function buildIso(app: IsoApp): IsoIndex {
  const byName: Record<string, string[]> = {};
  for (const k in app.species) (byName[norm(app.species[k].name)] ??= []).push(k);
  const names = Object.keys(byName).map((n) => ({ n, label: cap(app.species[byName[n][0]].name), dex: app.species[byName[n][0]].dex, k: byName[n][0] })).sort((a, b) => a.dex - b.dex);
  const keyByDex: Record<number, string> = {};
  names.forEach((x) => (keyByDex[x.dex] = x.n));
  const sw: IsoIndex['sw'] = {};
  for (const g of app.groups) {
    const R = (sw[g.region] ??= {});
    for (const m of g.mons) { const k = norm(m.name); R[k] = R[k] ? R[k].map((v, i) => Math.max(v, m.w[i] ?? 0)) : m.w.map((v) => v ?? 0); }
  }
  return { byName, names, keyByDex, sw };
}

export const typesOfName = (app: IsoApp, idx: IsoIndex, n: string) => [...new Set(idx.byName[n].flatMap((k) => app.species[k].types))];

/** Spawn pool for one map cell under the given context. */
export function tileInfo(app: IsoApp, idx: IsoIndex, ctx: Ctx, reg: RegionKey, t: IsoTile): CellInfo {
  const S = app.species, exOK = (k: string) => !S[k].ex || S[k].ex === ctx.ver;
  const g = t.g != null ? app.groups[t.g] : null, ti = ctx.time === 'any' ? -1 : TIMES4.indexOf(ctx.time as (typeof TIMES4)[number]);
  const gw = (k: string): number | null => {
    if (ti < 0) return null;
    const nm = norm(S[k].name);
    if (g) { const m = g.mons.find((m) => norm(m.name) === nm); if (m) return m.w[ti]; }
    const f = idx.sw[app.regions[reg].bulb]?.[nm];
    return f ? f[ti] : null;
  };
  const pool: CellInfo['pool'] = [], other: CellInfo['pool'] = [];
  let offtime = false;
  for (const k of t.sp) {
    if (!exOK(k)) continue;
    const w = gw(k);
    if (w === 0) { if (ctx.target.keys.includes(k)) offtime = true; continue; }
    (S[k].types.includes(ctx.type) ? pool : other).push({ k, w });
  }
  const tin = pool.filter((p) => ctx.target.keys.includes(p.k));
  return { t, reg, pool, other, offtime, present: tin.length > 0, comp: pool.length - tin.length, g, matched: !!g && ti >= 0, share: { frac: 0, known: false } };
}

export function shareOf(ctx: Ctx, info: CellInfo) {
  const ws = info.pool.map((p) => p.w), known = info.matched && ws.every((w) => w != null);
  const tot = known ? ws.reduce((a, b) => a! + b!, 0)! : info.pool.length || 1;
  const tw = info.pool.filter((p) => ctx.target.keys.includes(p.k)).reduce((a, p) => a + (known ? p.w! : 1), 0);
  return { frac: tot ? tw / tot : 0, known };
}

/** Every cell (in every region) where the target can spawn under this context. */
export function compute(app: IsoApp, idx: IsoIndex, ctx: Ctx): CellInfo[] {
  const out: CellInfo[] = [];
  for (const reg of Object.keys(app.regions) as RegionKey[])
    for (const t of app.regions[reg].tiles) {
      if (!(t.v === 'plain' || t.v === ctx.ver)) continue;
      if (!t.sp.some((k) => ctx.target.keys.includes(k))) continue;
      const i = tileInfo(app, idx, ctx, reg, t);
      if (!i.present && !i.offtime) continue;
      i.share = shareOf(ctx, i);
      out.push(i);
    }
  return out;
}

/** Terrain classes the target lives on in a region (from the encounter tables' biomes). */
export function habitat(app: IsoApp, ctx: Ctx, reg: RegionKey): Set<number> {
  const nm = new Set(ctx.target.keys.map((k) => norm(app.species[k].name))), set = new Set<number>(), rb = app.regions[reg].bulb;
  for (const g of app.groups) {
    if (g.region !== rb) continue;
    if (g.mons.some((m) => nm.has(norm(m.name)))) (BC[g.biome] ?? [3, 4, 5, 6]).forEach((c) => set.add(c));
  }
  if (!set.size) [3, 4, 5, 6].forEach((c) => set.add(c));
  if (app.species[ctx.target.keys[0]].types.includes('water') || ctx.type === 'water') set.add(2);
  return set;
}

export interface Competitor { k: string; name: string; pct: number }
export function comps(app: IsoApp, ctx: Ctx, i: CellInfo): Competitor[] {
  const tot = i.share.known ? i.pool.reduce((a, p) => a + p.w!, 0) : i.pool.length;
  return i.pool.filter((p) => !ctx.target.keys.includes(p.k)).map((p) => ({ k: p.k, name: cap(app.species[p.k].name), pct: Math.round(((i.share.known ? p.w! : 1) / tot) * 100) }));
}
export const compTxt = (app: IsoApp, ctx: Ctx, i: CellInfo) => comps(app, ctx, i).map((c) => `${c.name} (${c.pct}%)`).join(', ');

export const withTarget = (ctx: Ctx, n: string, idx: IsoIndex, over: Partial<Ctx>): Ctx => ({ ...ctx, ...over, target: { n, keys: idx.byName[n] } });

export interface Best { sc: number; t: string; iso: number; mn: number }
/** Best type (most isolated cells, else fewest competitors) for a Pokémon under a context; null if it can't be forced anywhere. */
export function evalMon(app: IsoApp, idx: IsoIndex, ctx: Ctx, n: string): Best | null {
  let best: Best | null = null;
  for (const t of typesOfName(app, idx, n)) {
    const res = compute(app, idx, withTarget(ctx, n, idx, { type: t })).filter((r) => r.present && !r.offtime);
    if (!res.length) continue;
    const iso = res.filter((r) => r.comp === 0).length, mn = Math.min(...res.map((r) => r.comp)), sc = iso ? 1e6 + iso : -mn;
    if (!best || sc > best.sc) best = { sc, t, iso, mn };
  }
  return best;
}

export interface Combo { v: Version; tm: TimeKey; best: Best | null }
/** evalMon for every version × time-of-day. */
export function combos(app: IsoApp, idx: IsoIndex, ctx: Ctx, n: string): Combo[] {
  const out: Combo[] = [];
  for (const v of ['scarlet', 'violet'] as Version[]) for (const tm of ['any', ...TIMES4] as TimeKey[]) out.push({ v, tm, best: evalMon(app, idx, withTarget(ctx, n, idx, { ver: v, time: tm }), n) });
  return out;
}

export interface HintLine { kind: 'iso' | 'spawn'; v: Version; t: string; txt: string; sw: TimeKey }
export const verName = (v: Version) => (v === 'scarlet' ? 'Scarlet' : 'Violet');

/** Where else (version/time) the Pokémon can be isolated or at least spawns. */
export function whereHint(app: IsoApp, idx: IsoIndex, ctx: Ctx, n: string): { iso: HintLine[]; spawn: HintLine[] } {
  const cs = combos(app, idx, ctx, n), lines: HintLine[] = [];
  for (const kind of ['iso', 'spawn'] as const)
    for (const v of ['scarlet', 'violet'] as Version[]) {
      const g: Record<string, TimeKey[]> = {};
      for (const c of cs) {
        if (c.v !== v || c.tm === 'any' || !c.best) continue;
        if (c.v === ctx.ver && c.tm === ctx.time) continue;
        if ((kind === 'iso') !== c.best.iso > 0) continue;
        (g[c.best.t] ??= []).push(c.tm);
      }
      for (const t in g) {
        const tms = g[t], all = tms.length === 4;
        lines.push({ kind, v, t, txt: `${verName(v)} · ${cap(t)}: ${all ? 'any time of day' : tms.map(cap).join(', ')}`, sw: all ? 'any' : tms[0] });
      }
    }
  if (!lines.length)
    for (const c of cs) {
      if (c.tm !== 'any' || !c.best || (c.v === ctx.ver && ctx.time === 'any')) continue;
      lines.push({ kind: c.best.iso ? 'iso' : 'spawn', v: c.v, t: c.best.t, txt: `${verName(c.v)} · ${cap(c.best.t)}`, sw: 'any' });
    }
  return { iso: lines.filter((l) => l.kind === 'iso'), spawn: lines.filter((l) => l.kind === 'spawn') };
}

export function availShort(app: IsoApp, idx: IsoIndex, ctx: Ctx, n: string): string {
  const cs = combos(app, idx, ctx, n), vs = (['scarlet', 'violet'] as Version[]).filter((v) => cs.some((c) => c.v === v && c.tm === 'any' && c.best));
  if (!vs.length) return 'No wild spawns';
  if (vs.includes(ctx.ver)) {
    const t = TIMES4.filter((tm) => cs.some((c) => c.v === ctx.ver && c.tm === tm && c.best));
    return t.length ? `Only at ${t.map(cap).join(', ')}` : 'No spawns right now';
  }
  return `Only in ${vs.map(verName).join(' & ')}`;
}

export interface BrowseRow { n: string; k: string; dex: number; iso: number; mn: number; comps: string[]; regs: RegionKey[] }
/** Pokémon of a type you can still isolate (or nearly) with a type-T Encounter sandwich running. */
export function browseByType(app: IsoApp, idx: IsoIndex, ctx: Ctx, T: string): BrowseRow[] {
  const rows: BrowseRow[] = [];
  for (const n of Object.keys(idx.byName)) {
    const keys = idx.byName[n];
    if (!keys.some((k) => app.species[k].types.includes(T))) continue;
    const c2: Ctx = { ...ctx, type: T, target: { n, keys } };
    const res = compute(app, idx, c2).filter((r) => r.present && !r.offtime);
    if (!res.length) continue;
    const iso = res.filter((r) => r.comp === 0).length, mn = Math.min(...res.map((r) => r.comp));
    if (iso || mn <= 2) {
      const bestc = res.filter((r) => r.comp === mn), b0 = bestc[0];
      rows.push({ n, k: keys[0], dex: app.species[keys[0]].dex, iso, mn, comps: iso ? [] : comps(app, c2, b0).map((c) => c.name), regs: [...new Set(bestc.map((r) => r.reg))] });
    }
  }
  rows.sort((a, b) => Number(!!b.iso) - Number(!!a.iso) || b.iso - a.iso || a.mn - b.mn || a.dex - b.dex);
  return rows;
}

/** Default type to force: the one with the most fully isolated cells. */
export function bestType(app: IsoApp, idx: IsoIndex, ctx: Ctx, n: string): string {
  const types = typesOfName(app, idx, n);
  const scored = types.map((t) => [t, compute(app, idx, withTarget(ctx, n, idx, { type: t })).filter((r) => r.present && r.comp === 0).length] as const).sort((a, b) => b[1] - a[1]);
  return scored[0][0];
}
