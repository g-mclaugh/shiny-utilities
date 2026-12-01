import { cap } from '../types';
import { availShort, comps, evalMon, whereHint, type Best, type IsoIndex } from './engine';
import { FAMS, MISS, MTYPES } from './static';
import type { CellInfo, Ctx, IsoApp } from './types';

export const FAM: Record<number, [number, number][]> = {};
FAMS.forEach((f) => f.forEach(([d]) => (FAM[d] = f)));

export interface MissName { n: string; miss: true; label: string; dex: number; img: string }
export const missNames: MissName[] = Object.entries(MISS).map(([d, n]) => ({
  n: 'x' + d, miss: true as const, dex: +d,
  label: n.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' '),
  img: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/shiny/' + d + '.png'
}));

export const typesOfDex = (app: IsoApp, idx: IsoIndex, d: number): string[] =>
  idx.keyByDex[d] ? app.species[idx.byName[idx.keyByDex[d]][0]].types : (MTYPES[d] ?? []);
export const nameOfDex = (app: IsoApp, idx: IsoIndex, d: number): string =>
  idx.keyByDex[d] ? cap(app.species[idx.byName[idx.keyByDex[d]][0]].name) : (missNames.find((x) => x.dex === d)?.label ?? '');

export interface EvoItem { x: number; nk: string | undefined; e: Best | null; par: number; avail: string }
/** Evolution line of the selected Pokémon with the isolation status of each stage. */
export function evoItems(app: IsoApp, idx: IsoIndex, ctx: Ctx, d: number): { items: EvoItem[]; tip: EvoItem | null; cur: EvoItem | undefined } | null {
  const fam = FAM[d];
  if (!fam) return null;
  const mem = fam.filter(([x]) => idx.keyByDex[x] || MISS[x]);
  if (mem.length < 2) return null;
  const items = mem.map(([x, par]) => {
    const nk = idx.keyByDex[x];
    const e = nk ? evalMon(app, idx, ctx, nk) : null;
    return { x, nk, e, par, avail: nk && !e ? availShort(app, idx, ctx, nk) : '' };
  });
  const tip = items.find((i) => i.x !== d && i.e && i.e.iso) ?? null;
  return { items, tip, cur: items.find((i) => i.x === d) };
}

export type StatusInfo =
  | { kind: 'bad'; tn: string; hint: ReturnType<typeof whereHint> }
  | { kind: 'ok'; tn: string; iso: number }
  | { kind: 'warn'; tn: string; mn: number; best: number; names: string[]; hint: ReturnType<typeof whereHint> };

/** Overall isolatability of the target+type across all cells. */
export function statusInfo(app: IsoApp, idx: IsoIndex, ctx: Ctx, results: CellInfo[]): StatusInfo {
  const tn = cap(app.species[ctx.target.keys[0]].name), cells = results.filter((r) => r.present && !r.offtime);
  if (!cells.length) return { kind: 'bad', tn, hint: whereHint(app, idx, ctx, ctx.target.n) };
  const iso = cells.filter((r) => r.comp === 0).length;
  if (iso) return { kind: 'ok', tn, iso };
  const mn = Math.min(...cells.map((r) => r.comp)), best = cells.filter((r) => r.comp === mn), f: Record<string, number> = {};
  best.forEach((r) => comps(app, ctx, r).forEach((c) => (f[c.name] = (f[c.name] || 0) + 1)));
  const names = Object.entries(f).sort((a, b) => b[1] - a[1]).map(([n]) => n);
  return { kind: 'warn', tn, mn, best: best.length, names, hint: whereHint(app, idx, ctx, ctx.target.n) };
}
