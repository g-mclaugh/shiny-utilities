import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { wildPlaces, denPlaces, kantoPlaces, arceusPlaces, svMon, dexMon, homeSrc } from './peek';
import { findSpawns, type WildData } from './swsh/wild';
import { findDens, type DenData } from './swsh/logic';
import { findSpecies, type LgData } from './lgpe/logic';
import { whereIs, type PlaData } from './arceus/logic';

const root = new URL('../../../', import.meta.url);
const json = <T>(p: string) => JSON.parse(readFileSync(new URL(p, root), 'utf8')) as T;
const wild = json<WildData>('data/swsh_wild.json');
const dens = json<DenData>('data/swsh_dens.json');
const lg = json<LgData>('data/lgpe_locations.json');
const pla = json<PlaData>('data/pla_outbreaks.json');

describe('card places', () => {
  it('wild: one row per location, best rate first, with level and a method icon', () => {
    const f = findSpawns(wild, 'wingull', 'both', null)[0];
    const p = wildPlaces(wild, f.key, 'both', null);
    expect(new Set(p.map((x) => x.id)).size).toBe(p.length);
    expect(p[0].rate).toBeGreaterThanOrEqual(p[p.length - 1].rate ?? 0);
    expect(p.every((x) => x.icon && x.sub?.startsWith('Lv '))).toBe(true);
  });
  it('dens: one row per den, tagged by game when both are shown', () => {
    const f = findDens(dens, 'axew', 'both')[0];
    const p = denPlaces(f.hits, true);
    expect(p).toHaveLength(f.hits.length);
    expect(p[0].sub).toMatch(/^Den \d+ · (common|rare)$/);
    expect(denPlaces(f.hits, false).every((x) => !x.tag)).toBe(true);
  });
  it("Let's Go: one row per area with the best rate", () => {
    const f = findSpecies(lg, 'pidgey', 'both')[0];
    const p = kantoPlaces(f.hits, true);
    expect(new Set(p.map((x) => x.id)).size).toBe(p.length);
    expect(typeof p[0].rate).toBe('number');
  });
  it('Arceus: one row per area, naming each outbreak kind', () => {
    const h = whereIs(pla, 'gible')[0] ?? whereIs(pla, 'starly')[0];
    const p = arceusPlaces(h.where);
    expect(p.length).toBeGreaterThan(0);
    expect(new Set(p.map((x) => x.id)).size).toBe(p.length);
  });
  it('Scarlet/Violet species and dex-only helpers', () => {
    expect(svMon({ dex: 128, form: 1, name: 'tauros', shiny: '128-paldea.png' })).toMatchObject({ n: 'Tauros', noForms: true });
    expect(svMon({ dex: 25, form: 0, name: 'pikachu', shiny: '25.png' }).noForms).toBe(false);
    expect(dexMon(25, 'Pikachu').file).toBe('25.png');
    expect(homeSrc('25.png', true)).toContain('/other/home/shiny/25.png');
    expect(homeSrc('25.png', false)).toContain('/other/home/25.png');
  });
});
