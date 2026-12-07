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
