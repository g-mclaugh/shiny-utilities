import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { N } from '../outbreak/constants';
import type { RegionKey } from '../outbreak/types';
import { bestType, buildIso, withTarget } from './engine';
import { analyze } from './analyze';
import type { Ctx, IsoApp } from './types';
import golden from './golden.json';

const root = new URL('../../../../data/', import.meta.url);
const app: IsoApp = JSON.parse(readFileSync(new URL('app_data.json', root), 'utf8'));
const idx = buildIso(app);
const terr = async (reg: RegionKey) => {
  const png = PNG.sync.read(Buffer.from(app.regions[reg].terrain, 'base64'));
  const a = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) a[i] = png.data[i * 4];
  return a;
};

describe('isolation engine matches the legacy page', () => {
  for (const g of golden as any[]) {
    it(`${g.n} ${g.ver}/${g.time}`, async () => {
      let ctx: Ctx = { ver: g.ver, time: g.time, type: '', target: { n: g.n, keys: idx.byName[g.n] } };
      ctx = withTarget(ctx, g.n, idx, { type: bestType(app, idx, ctx, g.n) });
      expect(ctx.type).toBe(g.type);
      const out = await analyze(app, idx, terr, { ctx, region: 'paldea', margin: 0, maxComp: 0, userSet: false, autoNear: false, keepSel: false });
      expect(out.results.length).toBe(g.results);
      expect(out.counts).toEqual(g.counts);
      expect(out.region).toBe(g.region);
      expect(out.maxComp).toBe(g.maxComp);
      expect(out.autoNear).toBe(g.autoNear);
      const z = out.sets[out.region].zones.map((q) => ({ n: q.n, tier: q.tier, comp: q.comp.n, competitors: q.info.comp }));
      const gz = g.zones.map((q: any) => ({ n: q.n, tier: q.tier, comp: q.comp, competitors: q.competitors }));
      expect(z).toEqual(gz);
    }, 60000);
  }
});
