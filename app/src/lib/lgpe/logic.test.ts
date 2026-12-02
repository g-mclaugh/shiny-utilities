import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { findSpecies, areasOf, inVersion, levelRange, type LgData } from './logic';

const root = new URL('../../../../', import.meta.url);
const data: LgData = JSON.parse(readFileSync(new URL('data/lgpe_locations.json', root), 'utf8'));
const area = (id: string) => data.areas.find((a) => a.id === id)!;
const mons = (id: string) => area(id).parts.flatMap((p) => p.groups.flatMap((g) => g.mons));

describe('data', () => {
  it('covers 33 Kanto areas, each with a map rectangle', () => {
    expect(data.areas).toHaveLength(33);
    for (const a of data.areas) expect(a.rects.length, a.name).toBeGreaterThan(0);
  });
  it('has a sprite for every species and sensible rates and levels', () => {
    for (const a of data.areas) for (const m of a.parts.flatMap((p) => p.groups.flatMap((g) => g.mons))) {
      expect(existsSync(new URL(`assets/sprites/home/shiny/${m.d}.png`, root)), `${m.n} ${m.d}`).toBe(true);
      expect(levelRange(m.l), `${a.name} ${m.n}`).not.toBeNull();
    }
  });
  it('each walking table adds up to 100% per game', () => {
    for (const a of data.areas) for (const p of a.parts) for (const g of p.groups.filter((g) => g.kind === 'Walking')) {
      for (const v of ['P', 'E'] as const) {
        const rows = g.mons.filter((m) => inVersion(m, v));
        if (!rows.length || rows.some((m) => !m.r)) continue;
        const sum = rows.reduce((s, m) => s + parseFloat(m.r), 0);
        expect(Math.abs(sum - 100), `${a.name} ${p.name} ${v}`).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('known spawns (checked against Serebii)', () => {
  it('Viridian Forest has Pikachu and a rare Bulbasaur', () => {
    const m = mons('viridianforest');
    expect(m.find((x) => x.n === 'Pikachu')?.r).toBe('5%');
    expect(m.some((x) => x.n === 'Bulbasaur')).toBe(true);
  });
  it('Route 2 differs by version: Oddish in Pikachu, Bellsprout in Eevee', () => {
    const m = mons('route2');
    expect(m.some((x) => x.n === 'Oddish' && inVersion(x, 'P') && !inVersion(x, 'E'))).toBe(true);
    expect(m.some((x) => x.n === 'Bellsprout' && inVersion(x, 'E') && !inVersion(x, 'P'))).toBe(true);
  });
});

describe('version exclusives (Serebii exclusives page)', () => {
  const pik = ['Sandshrew', 'Sandslash', 'Oddish', 'Gloom', 'Vileplume', 'Mankey', 'Primeape', 'Growlithe', 'Grimer', 'Muk', 'Scyther'];
  const eev = ['Ekans', 'Arbok', 'Vulpix', 'Ninetales', 'Meowth', 'Persian', 'Bellsprout', 'Weepinbell', 'Victreebel', 'Koffing', 'Weezing', 'Pinsir'];
  const all = data.areas.flatMap((a) => a.parts.flatMap((p) => p.groups.flatMap((g) => g.mons)));
  it('Pikachu exclusives never appear for Eevee, and the reverse', () => {
    for (const n of pik) expect(all.filter((m) => m.n === n && inVersion(m, 'E')), n).toEqual([]);
    for (const n of eev) expect(all.filter((m) => m.n === n && inVersion(m, 'P')), n).toEqual([]);
  });
});

describe('lookup', () => {
  it('finds a species by name, dex number, and ignores case', () => {
    expect(findSpecies(data, 'zubat', 'both')[0].d).toBe(41);
    expect(findSpecies(data, '41', 'both')[0].n).toBe('Zubat');
    expect(findSpecies(data, 'ZUB', 'both').length).toBeGreaterThan(0);
    expect(findSpecies(data, '', 'both')).toEqual([]);
  });
  it('respects the game version', () => {
    const pik = areasOf(findSpecies(data, 'oddish', 'P'));
    const eev = areasOf(findSpecies(data, 'oddish', 'E'));
    expect(pik.length).toBeGreaterThan(0);
    expect(areasOf(findSpecies(data, 'oddish', 'both')).length).toBeGreaterThanOrEqual(Math.max(pik.length, eev.length));
    expect(pik.join()).not.toBe(eev.join());
  });
});

describe('levelRange', () => {
  it('parses ranges and single levels', () => {
    expect(levelRange('3 - 56')).toEqual([3, 56]);
    expect(levelRange('5')).toEqual([5, 5]);
    expect(levelRange('x')).toBeNull();
  });
});
