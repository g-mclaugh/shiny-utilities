import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { N } from './constants';
import { areasFor, buildIndex, codesFor, computeShade, computeStand, timesFor, unwalkable } from './model';
import { blobs, dilate, edge } from './grid';
import { bestPair, outbreakExtra } from './hunt';
import type { AppData, OutbreakData, OutbreakSandwiches, RegionKey } from './types';

const root = new URL('../../../../data/', import.meta.url);
const app: AppData = JSON.parse(readFileSync(new URL('app_data.json', root), 'utf8'));
const ob: OutbreakData = JSON.parse(readFileSync(new URL('outbreak_data.json', root), 'utf8'));
const sw: OutbreakSandwiches = JSON.parse(readFileSync(new URL('outbreak_sandwiches.json', root), 'utf8'));
const idx = buildIndex(app, ob);
const terrain = (reg: RegionKey) => {
  const png = PNG.sync.read(Buffer.from(app.regions[reg].terrain, 'base64'));
  const a = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) a[i] = png.data[i * 4];
  return a;
};
const entry = (n: string) => idx.list.find((e) => e.n === n)!;
const sum = (m: Uint8Array) => m.reduce((a, b) => a + b, 0);

describe('index', () => {
  it('lists outbreak species in dex order', () => {
    expect(idx.list.length).toBeGreaterThan(400);
    const dexes = idx.list.map((e) => e.dex);
    expect([...dexes].sort((a, b) => a - b)).toEqual(dexes);
  });
  it('knows Feebas lives in Cave Water in Kitakami only if the table says so', () => {
    const f = entry('feebas');
    expect(f).toBeTruthy();
    expect(codesFor(f, 'kitakami')).toContain('CW');
  });
});

describe('areas and times', () => {
  it('Pikachu forest areas exist and have times', () => {
    const p = entry('pikachu');
    expect(areasFor(app, 'paldea', codesFor(p, 'paldea')).length).toBeGreaterThan(0);
    expect(timesFor(app, 'paldea', codesFor(p, 'paldea'), 'pikachu')).not.toBeNull();
  });
});

describe('grid helpers', () => {
  it('dilate grows a pixel into a square and edge outlines it', () => {
    const m = new Uint8Array(N * N);
    m[500 * N + 500] = 1;
    const d = dilate(m, 3);
    expect(sum(d)).toBe(49);
    expect(sum(edge(d))).toBeGreaterThan(0);
  });
  it('blobs finds separate regions, largest first', () => {
    const m = new Uint8Array(N * N);
    for (let y = 100; y < 220; y++) for (let x = 100; x < 220; x++) m[y * N + x] = 1;
    for (let y = 600; y < 660; y++) for (let x = 600; x < 660; x++) m[y * N + x] = 1;
    const b = blobs(m, 3);
    expect(b.length).toBe(2);
    expect(b[0].n).toBeGreaterThan(b[1].n);
  });
});

describe('shading', () => {
  it('Bulbasaur in Terarium is natural-spawn shading restricted to the pages that list it', () => {
    const e = entry('bulbasaur');
    const sh = computeShade(app, idx, e, 'terarium', terrain('terarium'));
    expect(sh.mode).toBe('natural');
    expect(sum(sh.M)).toBeGreaterThan(0);
    const pages = new Set(Object.keys(sh.hit).map((a) => app.pages[+a]));
    // every shaded page must be one the encounter tables list Bulbasaur under
    const listed = new Set(app.groups.filter((g) => g.region === app.regions.terarium.bulb && g.mons.some((m) => m.name === 'Bulbasaur')).map((g) => g.page));
    pages.forEach((p) => expect(listed.has(p)).toBe(true));
  });
  it('shades something for common outbreak species in every region they appear in', () => {
    for (const n of ['pikachu', 'dratini', 'gible', 'feebas']) {
      for (const reg of Object.keys(entry(n).regs) as RegionKey[]) {
        const sh = computeShade(app, idx, entry(n), reg, terrain(reg));
        if (sh.tiles) expect(sum(sh.M)).toBeGreaterThan(0);
      }
    }
  });
});

describe('stand zone', () => {
  it('excludes the Terarium outer ring and the Paldea crater', () => {
    const t = unwalkable(app, 'terarium');
    expect(t[515 * N + 513]).toBe(0); // dome centre is walkable
    expect(t[515 * N + 20]).toBe(1); // far edge is not
    const sh = computeShade(app, idx, entry('gible'), 'paldea', terrain('paldea'));
    const st = computeStand(app, sh, terrain('paldea'));
    const cr = unwalkable(app, 'paldea');
    for (let p = 0; p < N * N; p++) if (st.S1[p]) expect(cr[p]).toBe(0);
  });
  it('never stands in water or ocean', () => {
    const terr = terrain('paldea');
    const sh = computeShade(app, idx, entry('dratini'), 'paldea', terr);
    const st = computeStand(app, sh, terr);
    for (let p = 0; p < N * N; p++) if (st.S1[p]) expect([1, 2]).not.toContain(terr[p]);
  });
});

describe('hunt sandwich helpers', () => {
  it('outbreak extra rolls at 30 and 60', () => {
    expect([0, 29, 30, 59, 60, 120].map(outbreakExtra)).toEqual([0, 0, 1, 1, 2, 2]);
  });
  it('bestPair prefers an affordable pair using the most-stocked Herba', () => {
    const hunt = sw.water.hunt;
    const p = bestPair(hunt, { Sweet: 1, Salty: 9, Sour: 1 }, null);
    expect(p).toBeTruthy();
    const need: Record<string, number> = {};
    p.split('+').forEach((h) => (need[h] = (need[h] ?? 0) + 1));
    expect(need.Salty ?? 0).toBeGreaterThan(0);
  });
  it('a chosen pair wins', () => {
    expect(bestPair(sw.water.hunt, {}, 'Sweet+Salty')).toBe('Sweet+Salty');
  });
  it('every type has a Lv2 get recipe that fits one player', () => {
    for (const t of Object.keys(sw)) {
      const g = sw[t].get!;
      expect(g.fills.length).toBeLessThanOrEqual(6);
      expect(g.conds.length).toBeLessThanOrEqual(4);
    }
  });
});
