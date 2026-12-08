import { describe, expect, it } from 'vitest';
import { JOHTO_KANTO } from './johto';
import { KANTO_SEVII } from './kanto';
import { UNOVA } from './unova';
import { SINNOH } from './sinnoh';
import { labelProblems } from './labelCheck';

describe('region map labels', () => {
  it('Johto + Kanto (Gold / Silver / Crystal): no label covers a marker, a road number, another label or the border', () => {
    expect(labelProblems(JOHTO_KANTO)).toEqual([]);
  });
  it('Kanto + Sevii Islands (FireRed / LeafGreen): same rule for every place', () => {
    expect(labelProblems(KANTO_SEVII)).toEqual([]);
  });
  it('Unova (Black / White, Black 2 / White 2): same rule', () => {
    expect(labelProblems(UNOVA)).toEqual([]);
  });
  it('Sinnoh: same rule', () => {
    expect(labelProblems(SINNOH)).toEqual([]);
  });
  it('every place id is unique on every map', () => {
    for (const spec of [JOHTO_KANTO, KANTO_SEVII, UNOVA, SINNOH]) {
      const ids = spec.places.map((p) => p.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

import { POKEAPI_GAMES } from './games';
import { pixelTerrain } from './schematic';
describe('landmasses and places missing from a game', () => {
  it('every id a game marks as absent is on its map', () => {
    for (const [g, { spec, absent }] of Object.entries(POKEAPI_GAMES)) {
      const ids = new Set(spec.places.map((p) => p.id));
      for (const a of absent ?? []) expect(ids.has(a), `${g}: ${a}`).toBe(true);
    }
    const sinnoh = new Set(SINNOH.places.map((p) => p.id));
    for (const a of ['ramanaspark', 'fightarea', 'survivalarea']) expect(sinnoh.has(a)).toBe(true);
  });
  it('a continent map is one landmass: no water pocket is enclosed by land', () => {
    const t = pixelTerrain(UNOVA), W = UNOVA.w, H = UNOVA.h, water = new Uint8Array(W * H);
    for (const c of ['deep', 'shallow'] as const) for (const [x, y, n] of t[c]) for (let i = 0; i < n; i++) water[y * W + x + i] = 1;
    const seen = new Uint8Array(W * H), st: number[] = [];
    const go = (x: number, y: number) => { const i = y * W + x; if (x < 0 || y < 0 || x >= W || y >= H || seen[i] || !water[i]) return; seen[i] = 1; st.push(i); };
    for (let x = 0; x < W; x++) { go(x, 0); go(x, H - 1); } for (let y = 0; y < H; y++) { go(0, y); go(W - 1, y); }
    while (st.length) { const i = st.pop()!, x = i % W, y = (i / W) | 0; go(x + 1, y); go(x - 1, y); go(x, y + 1); go(x, y - 1); }
    let pocket = 0; for (let i = 0; i < W * H; i++) if (water[i] && !seen[i]) pocket++;
    expect(pocket).toBe(0);
  });
  it('absent places are drawn grey and take no land with them', () => {
    const t = pixelTerrain(UNOVA, undefined, new Set(['route19']));
    expect(t.groad.length).toBeGreaterThan(0);
    expect(pixelTerrain(UNOVA).groad.length).toBe(0);
  });
});
