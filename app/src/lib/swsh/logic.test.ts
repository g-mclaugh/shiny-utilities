import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { WILD_ZONES } from './zones';
import { findDens, regionsOf, monsIn, gamesFor, label, type DenData } from './logic';

const root = new URL('../../../../', import.meta.url);
const data: DenData = JSON.parse(readFileSync(new URL('data/swsh_dens.json', root), 'utf8'));
const loc = (name: string) => data.locations.find((l) => l.name === name)!;
const key = (name: string) => Object.entries(data.mons).find(([, m]) => label(m) === name)![0];

describe('data', () => {
  it('has the 44 den locations in the three regions, each with common and rare dens', () => {
    expect(data.locations).toHaveLength(44);
    expect(new Set(data.locations.map((l) => l.region))).toEqual(new Set(['galar', 'ioa', 'tct']));
    for (const l of data.locations) {
      expect(l.dens.some((d) => d.kind === 'common'), l.name).toBe(true);
      expect(l.dens.some((d) => d.kind === 'rare'), l.name).toBe(true);
    }
  });
  it('covers all 190 numbered dens (1 to 197 as listed by Serebii)', () => {
    const nums = new Set(data.locations.flatMap((l) => l.dens.map((d) => d.n)));
    expect(nums.size).toBe(190);
    expect(Math.min(...nums)).toBe(1);
    expect(Math.max(...nums)).toBe(197);
  });
  it('every species key resolves and has a sprite file', () => {
    for (const l of data.locations) for (const d of l.dens) for (const k of [...d.sword, ...d.shield]) {
      expect(data.mons[k], k).toBeDefined();
    }
    for (const m of Object.values(data.mons)) expect(existsSync(new URL(`assets/sprites/home/shiny/${m.file}`, root)), m.file).toBe(true);
  });
});

describe('known dens (checked against Serebii den 38 and 64 at Axew\'s Eye)', () => {
  const ae = loc("Axew's Eye");
  it('den 38 is common, den 64 is rare', () => {
    expect(ae.dens.find((d) => d.n === 38)?.kind).toBe('common');
    expect(ae.dens.find((d) => d.n === 64)?.kind).toBe('rare');
  });
  it('Jangmo-o line is Sword-only and Goomy line Shield-only in den 38', () => {
    const d = ae.dens.find((x) => x.n === 38)!;
    expect(gamesFor(d, key('Jangmo-o'))).toBe('sword');
    expect(gamesFor(d, key('Goomy'))).toBe('shield');
    expect(gamesFor(d, key('Dreepy'))).toBe('both');
    expect(gamesFor(d, key('Pikachu'))).toBeNull();
  });
});

describe('lookup', () => {
  it('finds dens by name, dex number and ignores case/accents', () => {
    expect(findDens(data, 'dreepy', 'both')[0].mon.d).toBe(885);
    expect(findDens(data, '885', 'both')[0].mon.n).toBe('Dreepy');
    expect(findDens(data, 'DREE', 'both').length).toBeGreaterThan(0);
    expect(findDens(data, '', 'both')).toEqual([]);
  });
  it('respects the chosen game', () => {
    const sword = findDens(data, 'jangmo', 'sword')[0].hits.length;
    expect(sword).toBeGreaterThan(0);
    expect(findDens(data, 'jangmo', 'shield')).toEqual([]);
    expect(findDens(data, 'goomy', 'sword')).toEqual([]);
  });
  it('keeps regional forms and G-Max separate', () => {
    expect(findDens(data, 'meowth', 'both').map((f) => label(f.mon))).toEqual(['Galarian Meowth']);
    expect(findDens(data, 'charizard', 'both').map((f) => label(f.mon))).toEqual(expect.arrayContaining(['Charizard', 'Charizard (G-Max)']));
  });
  it('reports which regions a species spawns in', () => {
    expect(regionsOf(findDens(data, 'dreepy', 'both')).length).toBeGreaterThan(0);
  });
  it('lists a den\'s species once, in the chosen game', () => {
    const d = loc("Axew's Eye").dens[0];
    const both = monsIn(d, 'both');
    expect(new Set(both).size).toBe(both.length);
    expect(monsIn(d, 'sword').every((k) => d.sword.includes(k))).toBe(true);
  });
});

describe('Wild Area map zones', () => {
  it('has one marker for every Wild Area den location, none duplicated, all inside the map', () => {
    const wild = data.locations.filter((l) => l.region === 'galar').map((l) => l.id).sort();
    expect(WILD_ZONES.map((z) => z.id).sort()).toEqual(wild);
    for (const z of WILD_ZONES) {
      expect(z.x).toBeGreaterThan(0);
      expect(z.x).toBeLessThanOrEqual(640);
      expect(z.y).toBeGreaterThan(0);
      expect(z.y).toBeLessThanOrEqual(1628);
    }
  });
  it('colours the Sword and Shield tags separately', () => {
    const css = readFileSync(new URL('app/src/lib/global.css', root), 'utf8');
    const sword = css.match(/\.vtag\.sword\{color:(#\w+)/)![1];
    const shield = css.match(/\.vtag\.shield\{color:(#\w+)/)![1];
    expect(sword).not.toBe(shield);
  });
});
