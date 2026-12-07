import { describe, expect, it } from 'vitest';
import { JOHTO_KANTO } from './johto';
import { KANTO_SEVII } from './kanto';
import { labelProblems } from './labelCheck';

describe('region map labels', () => {
  it('Johto + Kanto (Gold / Silver / Crystal): no label covers a marker, a road number, another label or the border', () => {
    expect(labelProblems(JOHTO_KANTO)).toEqual([]);
  });
  it('Kanto + Sevii Islands (FireRed / LeafGreen): same rule for every place', () => {
    expect(labelProblems(KANTO_SEVII)).toEqual([]);
  });
  it('every place id is unique on the Johto + Kanto map', () => {
    const ids = JOHTO_KANTO.places.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
