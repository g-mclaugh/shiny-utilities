import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { speciesIndex, findDex, litCells, areasWith, areasOf, buildMap, cellRows, summarise, cellKey, dexOf, SV_REGIONS, type SvData } from './logic';

const root = new URL('../../../../data/', import.meta.url);
const data: SvData = JSON.parse(readFileSync(new URL('sv_cells.json', root), 'utf8'));
const forms: Record<string, string> = JSON.parse(readFileSync(new URL('sv_forms.json', root), 'utf8'));
const idx = speciesIndex(data);
const cellAt = (region: 'paldea' | 'kitakami' | 'terarium', x: number, y: number) => data[region].cells.find((c) => c[0] === x && c[1] === y)!;

describe('SV locator (per-cell data)', () => {
  it('has cells in all three regions, each with an area', () => {
    for (const r of SV_REGIONS) { expect(data[r.id].cells.length).toBeGreaterThan(100); for (const c of data[r.id].cells) expect(c[2]).toBeTruthy(); }
  });
  it('every sprite key has a model file', () => {
    for (const r of SV_REGIONS) for (const c of data[r.id].cells) for (const row of c[3]) expect(forms[row[0]] ?? `${parseInt(row[0], 10)}.png`, row[0]).toMatch(/^\d+(-[a-z-]+)?\.png$/);
  });
  it('Asado Desert cells match what Serebii shows for their tables', () => {
    const big = data.paldea.cells.find((c) => c[2] === 'Asado Desert' && c[3].some((r) => r[1] === 'Diglett'))!;
    const names = big[3].map((r) => r[1]);
    for (const n of ['Diglett', 'Dugtrio', 'Meowth', 'Gastly', 'Chansey', 'Tauros', 'Ditto', 'Flaaffy', 'Murkrow', 'Girafarig', 'Dunsparce']) expect(names).toContain(n);
    expect(cellRows(big, 'both').length).toBeGreaterThan(30);
  });
  it('version-only rows are tagged and filtered', () => {
    const c = data.paldea.cells.find((x) => x[3].some((r) => r[7] === 1))!;
    expect(cellRows(c, 'violet').every((r) => r[7] !== 1)).toBe(true);
    expect(cellRows(c, 'scarlet').some((r) => r[7] === 1)).toBe(true);
  });
  it('finds species by prefix and by dex number', () => {
    expect([...findDex(idx, 'gib')]).toContain(443);
    expect([...findDex(idx, '443')]).toEqual([443]);
    expect(findDex(idx, '').size).toBe(0);
  });
  it('lights exactly the cells that list the species', () => {
    const lit = litCells(data, 'paldea', new Set([443]), 'both');
    expect(lit.size).toBeGreaterThan(0);
    for (const c of data.paldea.cells) expect(lit.has(cellKey(c))).toBe(c[3].some((r) => dexOf(r) === 443));
    expect(areasWith(data, 'paldea', new Set([443]), 'both').length).toBeGreaterThan(0);
  });
  it('forms count under their dex number', () => {
    const lit = litCells(data, 'paldea', findDex(idx, 'wooper'), 'both');
    expect(lit.size).toBeGreaterThan(0);
  });
  it('area summary counts cells', () => {
    const cells = areasOf(data, 'paldea').get('Asado Desert')!;
    const s = summarise(cells, 'both');
    expect(s.total).toBe(cells.length);
    const dig = s.mons.find((m) => m.name === 'Diglett')!;
    expect(dig.cells).toBeGreaterThan(0); expect(dig.cells).toBeLessThanOrEqual(s.total); expect(dig.lo).toBeLessThanOrEqual(dig.hi);
  });
  it('map has one rect per cell inside the image', () => {
    for (const r of SV_REGIONS) {
      const m = buildMap(data, r.id, 'both');
      expect(m.overview.shapes.length).toBe(data[r.id].cells.length);
      for (const s of m.overview.shapes) { expect(s.rect![0]).toBeGreaterThanOrEqual(-70); expect(s.rect![2]).toBeLessThanOrEqual(1280 + 70); }
    }
  });
  it('terarium and kitakami cell exist at known coordinates', () => { expect(cellAt('kitakami', 850, 1550)).toBeTruthy(); expect(cellAt('terarium', 1050, 1050)).toBeTruthy(); });
  it('Blueberry biomes only list their own Pokémon; cave Pokémon belong to the cave', () => {
    const bulba = new Set([1]), squirtle = new Set([7]), mudkip = new Set([258]);
    expect(areasWith(data, 'terarium', bulba, 'both')).toEqual(['Coastal Biome']);
    expect(areasWith(data, 'terarium', squirtle, 'both')).toEqual(['Canyon Biome']);
    expect(areasWith(data, 'terarium', mudkip, 'both')).toEqual(['Torchlit Labyrinth']);
    const sav = areasOf(data, 'terarium').get('Savanna Biome')!;
    const names = summarise(sav, 'both', 'Savanna Biome').mons.map((m) => m.name);
    expect(names).not.toContain('Bulbasaur'); expect(names).not.toContain('Squirtle'); expect(names).toContain('Charmander');
  });
  it('Paldea and Kitakami edge cells do not list the next area\'s Pokémon', () => {
    const names = (region: 'paldea' | 'kitakami', area: string) => summarise(areasOf(data, region).get(area)!, 'both', area).mons.map((m) => m.name);
    expect(names('paldea', 'Casseroya Lake')).not.toContain('Basculin');
    expect(names('paldea', 'North Paldean Sea')).not.toContain('Floette');
    expect(names('paldea', 'North Paldean Sea')).toContain('Finizen');
    expect(names('kitakami', 'Crystal Pool')).not.toContain('Geodude');
    expect(names('kitakami', 'Crystal Pool')).toContain('Glimmet');
  });
});
