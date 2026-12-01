import type { RegionKey } from '../outbreak/types';
import { compute, type IsoIndex } from './engine';
import { buildZones, type ZoneSet } from './zones';
import type { CellInfo, Ctx, IsoApp } from './types';

export interface AnalyzeIn { ctx: Ctx; region: RegionKey; margin: number; maxComp: number; userSet: boolean; autoNear: boolean; keepSel: boolean }
export type Banner = { kind: 'near'; maxComp: number } | { kind: 'none' } | { kind: 'userNone' } | null;
export interface AnalyzeOut {
  results: CellInfo[]; maxC: number; maxComp: number; autoNear: boolean; region: RegionKey;
  counts: Record<RegionKey, number>; sets: Record<RegionKey, ZoneSet>; banner: Banner;
}

const REGS: RegionKey[] = ['paldea', 'kitakami', 'terarium'];

/**
 * One full "refresh": find the cells, build zones for every region, auto-widen the competitor slider when nothing is fully isolated,
 * and (for a fresh target/type) jump to the region holding the best zone. Pure apart from terrain loading.
 */
export async function analyze(app: IsoApp, idx: IsoIndex, getTerr: (r: RegionKey) => Promise<Uint8Array>, inp: AnalyzeIn): Promise<AnalyzeOut> {
  const { ctx } = inp;
  const results = compute(app, idx, ctx);
  const present = results.filter((r) => r.present && !r.offtime);
  const maxC = Math.min(12, present.length ? Math.max(...present.map((r) => r.comp)) : 0);
  let { maxComp, autoNear } = inp;
  if (!inp.keepSel && autoNear) { maxComp = 0; autoNear = false; }
  if (maxComp > maxC) maxComp = maxC;
  const terr: Partial<Record<RegionKey, Uint8Array>> = {};
  for (const r of REGS) terr[r] = await getTerr(r);
  const build = () => {
    const sets = {} as Record<RegionKey, ZoneSet>, counts = {} as Record<RegionKey, number>;
    for (const r of REGS) { sets[r] = buildZones(app, ctx, results, r, terr[r]!, { margin: inp.margin, maxComp }); counts[r] = sets[r].zones.length; }
    return { sets, counts };
  };
  const sum = (c: Record<RegionKey, number>) => REGS.reduce((s, r) => s + c[r], 0);
  let { sets, counts } = build(), banner: Banner = null;
  if (!sum(counts) && maxComp === 0 && !inp.userSet) {
    let found = false;
    if (present.length)
      for (let c = Math.min(...present.map((r) => r.comp)); c <= maxC; c++) {
        maxComp = c;
        const b = build();
        if (sum(b.counts)) { sets = b.sets; counts = b.counts; found = true; break; }
      }
    if (found) { autoNear = true; banner = { kind: 'near', maxComp }; }
    else { maxComp = 0; ({ sets, counts } = build()); banner = { kind: 'none' }; }
  }
  if (!sum(counts) && inp.userSet && !banner) banner = { kind: 'userNone' };
  let region = inp.region;
  if (!inp.keepSel) {
    const sc = (k: RegionKey) => { const z = sets[k].zones[0]; return z ? (z.tier === 'iso' ? 1e6 : 0) + z.comp.n : -1; };
    const next = [...REGS].sort((x, y) => sc(y) - sc(x))[0];
    if (sc(next) >= 0 && next !== region) region = next;
  }
  return { results, maxC, maxComp, autoNear, region, counts, sets, banner };
}
