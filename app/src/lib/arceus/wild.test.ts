import { describe, it, expect } from 'vitest';
import raw from '../../../../data/pla_wild.json';
import { findWild, whenText, bySpawn, bestRate, levelText, SECTION_LABEL, type WildData } from './wild';

const data = raw as unknown as WildData;
describe('Arceus wild data', () => {
  it('has the five areas and known section names', () => {
    expect(Object.keys(data.areas)).toHaveLength(5);
    for (const s of data.sections) expect(SECTION_LABEL[s]).toBeTruthy();
  });
  it('rows are sane', () => {
    for (const locs of Object.values(data.areas)) for (const l of locs) for (const s of l.spawns) {
      expect(s.l[0]).toBeLessThanOrEqual(s.l[1]); expect(s.l[0]).toBeGreaterThan(0); expect(s.p.length).toBeGreaterThan(0);
      for (const [r, cs] of s.p) { if (r !== null) { expect(r).toBeGreaterThan(0); expect(r).toBeLessThanOrEqual(100); } for (const c of cs) expect(data.conds[c]).toBeTruthy(); }
    }
  });
  it('some alpha spawns exist, in both the alpha section and regular tables', () => {
    const all = Object.values(data.areas).flat().flatMap((l) => l.spawns);
    expect(all.some((s) => s.alpha && data.sections[s.sec] === 'Standard Spawn')).toBe(true);
    expect(all.some((s) => data.sections[s.sec] === 'Alpha Spawn')).toBe(true);
  });
  it('a location has several spawn groups, each totalling 100% (Floaro Gardens: three in the morning)', () => {
    const l = data.areas['Obsidian Fieldlands'].find((x) => x.name === 'Floaro Gardens')!;
    const ci = data.conds.indexOf('Morning - All Weather');
    let total = 0;
    for (const s of l.spawns) if (data.sections[s.sec] === 'Standard Spawn') for (const [r, cs] of s.p) if (cs.includes(ci)) total += r ?? 0;
    expect(Math.round(total)).toBe(300);
    const wurmple = l.spawns.filter((s) => s.d === 265 && !s.alpha).flatMap((s) => s.p.map(([r]) => r));
    expect(wurmple).toEqual(expect.arrayContaining([88.5, 61.35]));
  });
});
describe('whenText', () => {
  it('says any time for all-day conditions', () => expect(whenText(['All Day - All Weather'])).toBe('any time'));
  it('merges the four times of one weather', () => expect(whenText(['Morning - All Weather', 'Day - All Weather', 'Evening - All Weather', 'Night - All Weather'])).toBe('any time'));
  it('names times and weathers', () => {
    expect(whenText(['Night - Rain', 'Night - Fog'])).toBe('Night (Rain, Fog)');
    expect(whenText(['Morning - All Weather', 'Evening - All Weather'])).toBe('Morning, Evening');
    expect(whenText(['All Day - Sunny'])).toBe('any time (Sunny)');
  });
});
describe('findWild', () => {
  it('finds by name start and by dex number', () => {
    const a = findWild(data, 'wurmple'), b = findWild(data, '265');
    expect(a.length).toBe(1); expect(b[0].hits.length).toBe(a[0].hits.length);
    expect(findWild(data, 'urmple')).toEqual([]); expect(findWild(data, '')).toEqual([]);
  });
  it('alpha filter keeps only alphas', () => {
    const f = findWild(data, 'wurmple', true);
    for (const x of f) for (const h of x.hits) expect(!!h.spawn.alpha || h.sec === 'Alpha Spawn').toBe(true);
    expect(f[0].hits.length).toBeLessThan(findWild(data, 'wurmple')[0].hits.length);
  });
  it('sorts rate then level, no rate last', () => {
    const hits = findWild(data, 'wurmple')[0].hits;
    for (let i = 1; i < hits.length; i++) expect(bySpawn(hits[i - 1].spawn, hits[i].spawn)).toBeLessThanOrEqual(0);
    expect(bestRate({ sec: 0, d: 1, n: 'x', file: '1.png', l: [1, 1], p: [[null, [0]]] })).toBeNull();
    expect(levelText([5, 5])).toBe('5'); expect(levelText([5, 9])).toBe('5–9');
  });
});
