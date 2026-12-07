import { describe, expect, it } from 'vitest';
import { JOHTO_KANTO, KANTO } from './johto';
import { KANTO_SEVII } from './kanto';
import { labelProblems } from './labelCheck';

describe('region map labels', () => {
  it('Johto + Kanto (Gold / Silver / Crystal): no label covers a marker, a road number, another label or the border', () => {
    expect(labelProblems(JOHTO_KANTO)).toEqual([]);
  });
  it('Kanto on the FireRed / LeafGreen map: same rule for every Kanto place (also against the Sevii labels next to it)', () => {
    const kanto = new Set([...KANTO.map((p) => p.id), 'pokemontower', 'pokemonmansion', 'ssanne', 'safarizone', 'victoryroad2']);
    const names = KANTO_SEVII.places.filter((p) => kanto.has(p.id) && (p.at?.[0] ?? p.line![0][0]) > 45).map((p) => p.name + ':');
    expect(labelProblems(KANTO_SEVII).filter((s) => names.some((n) => s.startsWith(n)))).toEqual([]);
  });
  it('every place id is unique on the Johto + Kanto map', () => {
    const ids = JOHTO_KANTO.places.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
