import { describe, it, expect } from 'vitest';
import raw from '../../../../data/bdsp_gu.json';
import { findSpecies, groupHits, verTag, range, type GuData } from './logic';

const data = raw as unknown as GuData;
describe('Grand Underground data', () => {
  it('has all 18 hideaways with both versions', () => {
    expect(Object.keys(data.hideaways)).toHaveLength(18);
    for (const h of Object.values(data.hideaways)) { expect(Object.keys(h.BD).length).toBeGreaterThan(0); expect(Object.keys(h.SP).length).toBeGreaterThan(0); }
  });
  it('levels are sane and rates only on rare spawns', () => {
    for (const h of Object.values(data.hideaways)) for (const v of [h.BD, h.SP]) for (const [stage, mons] of Object.entries(v)) for (const m of mons) {
      expect(m.l[0]).toBeLessThanOrEqual(m.l[1]); expect(m.l[0]).toBeGreaterThanOrEqual(1); expect(m.l[1]).toBeLessThanOrEqual(100);
      if (m.r !== null) expect(stage).toBe('Rare Spawn');
    }
  });
});
describe('findSpecies', () => {
  it('finds by name fragment and by dex number', () => {
    const byName = findSpecies(data, 'zubat'); const byDex = findSpecies(data, '41');
    expect(byName.length).toBeGreaterThan(0); expect(byName.every((h) => h.mon.d === 41)).toBe(true);
    expect(byDex.length).toBe(byName.length);
  });
  it('returns nothing for empty or unknown', () => { expect(findSpecies(data, '')).toEqual([]); expect(findSpecies(data, 'zzzz')).toEqual([]); });
  it('collapses matching versions and tags single-version spawns', () => {
    const g = groupHits(findSpecies(data, 'Purugly'));
    expect(g).toHaveLength(1);
    const tags = [...g[0].places.values()].flatMap((m) => [...m.values()].map((x) => verTag(x.ver)));
    expect(tags).toContain('SP'); // Purugly is Shining Pearl only in Spacious Cave's Defog stage
  });
  it('formats ranges', () => { expect(range([5, 5])).toBe('5'); expect(range([16, 63])).toBe('16–63'); });
});
