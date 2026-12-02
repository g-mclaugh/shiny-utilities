import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { plaOdds, plaRolls, charmApplies, shinyInOutbreak, whereIs, DISTORTION_CHANCE, type PlaData, type PlaInput } from './logic';

const root = new URL('../../../../', import.meta.url);
const data: PlaData = JSON.parse(readFileSync(new URL('data/pla_outbreaks.json', root), 'utf8'));
const inp = (research: PlaInput['research'], charm: boolean, outbreak: PlaInput['outbreak']): PlaInput => ({ research, charm, outbreak });
const oneIn = (i: PlaInput) => 1 / plaOdds(i).p;

describe('shiny rolls', () => {
  it('stack as published: Level 10 +1, Perfect +3, Charm +3, mass outbreak +25, massive +12', () => {
    expect(plaRolls(inp('none', false, 'none'))).toBe(1);
    expect(plaRolls(inp('l10', false, 'none'))).toBe(2);
    expect(plaRolls(inp('perfect', false, 'none'))).toBe(4);
    expect(plaRolls(inp('l10', true, 'none'))).toBe(5);
    expect(plaRolls(inp('perfect', true, 'none'))).toBe(7);
    expect(plaRolls(inp('none', false, 'mo'))).toBe(26);
    expect(plaRolls(inp('perfect', true, 'mo'))).toBe(32);
    expect(plaRolls(inp('none', false, 'mmo'))).toBe(13);
    expect(plaRolls(inp('perfect', true, 'mmo'))).toBe(19);
  });
  it('the Charm does nothing without research Level 10', () => {
    expect(charmApplies(inp('none', true, 'none'))).toBe(false);
    expect(plaRolls(inp('none', true, 'mo'))).toBe(26);
    expect(charmApplies(inp('l10', true, 'none'))).toBe(true);
  });
});

describe('matches the published odds (Serebii, pokemongohub, iMore)', () => {
  // [research, charm, outbreak, published 1 in N]
  const table: [PlaInput['research'], boolean, PlaInput['outbreak'], number][] = [
    ['none', false, 'none', 4096], ['l10', false, 'none', 2048.25], ['perfect', false, 'none', 1024.38],
    ['l10', true, 'none', 819.6], ['perfect', true, 'none', 585.57],
    ['none', false, 'mo', 158.02], ['l10', false, 'mo', 152.19], ['perfect', false, 'mo', 141.72],
    ['l10', true, 'mo', 137.02], ['perfect', true, 'mo', 128.49],
    ['none', false, 'mmo', 315.54], ['l10', false, 'mmo', 293.04], ['perfect', false, 'mmo', 256.47],
    ['l10', true, 'mmo', 241.41], ['perfect', true, 'mmo', 216.05]
  ];
  for (const [r, c, o, want] of table) {
    it(`${r}${c ? ' + charm' : ''}${o === 'none' ? '' : ' + ' + o} = 1 in ${want}`, () => {
      expect(Math.abs(oneIn(inp(r, c, o)) - want)).toBeLessThan(0.02);
    });
  }
});

describe('chance during one outbreak', () => {
  it('is about 6% to 9% for a mass outbreak with no boosts (10 to 15 spawns)', () => {
    const p = plaOdds(inp('none', false, 'mo')).p;
    expect(shinyInOutbreak(p, 10)).toBeGreaterThan(0.06);
    expect(shinyInOutbreak(p, 15)).toBeLessThan(0.092);
  });
});

describe('outbreak data', () => {
  it('has the species counts both sources agree on', () => {
    expect(data.areas.map((a) => data.mo[a].length)).toEqual([46, 44, 44, 48, 45]);
    expect(data.areas.map((a) => data.mmo[a].length)).toEqual([55, 57, 57, 55, 56]);
  });
  it('has no duplicate species within an area and a sprite file for every entry', () => {
    for (const kind of ['mo', 'mmo'] as const) for (const a of data.areas) {
      const keys = data[kind][a].map((m) => `${m.d}|${m.fl ?? ''}`);
      expect(new Set(keys).size, `${kind} ${a}`).toBe(keys.length);
      for (const m of data[kind][a]) expect(existsSync(new URL(`assets/sprites/home/shiny/${m.file}`, root)), m.file).toBe(true);
    }
  });
  it('has sensible level ranges, with alpha levels above normal ones', () => {
    for (const a of data.areas) for (const m of data.mo[a]) {
      if (m.lv) { expect(m.lv[0]).toBeLessThanOrEqual(m.lv[1]); expect(m.alpha![0]).toBeGreaterThan(m.lv[0]); }
    }
    // the source lists Crimson Mirelands Psyduck backwards, so its levels are left blank
    expect(data.mo['Crimson Mirelands'].filter((m) => m.lv === null).map((m) => m.n)).toEqual(['Psyduck']);
  });
});

describe('species lookup', () => {
  it('finds a species in every area and outbreak type it can appear in', () => {
    const r = whereIs(data, 'gible');
    expect(r).toHaveLength(1);
    const areas = r[0].where.filter((w) => w.kind === 'mo').map((w) => w.area).sort();
    expect(areas).toEqual(['Alabaster Icelands', 'Coronet Highlands']);
  });
  it('ignores case and accents and matches the start of a name or a dex number', () => {
    expect(whereIs(data, 'PICHU').length).toBe(1);
    expect(whereIs(data, '25').some((h) => h.mon.n === 'Pikachu')).toBe(true);
    expect(whereIs(data, '').length).toBe(0);
  });
  it('keeps regional forms apart', () => {
    const r = whereIs(data, 'sneasel');
    expect(r.map((h) => h.mon.fl)).toContain('Hisuian');
  });
});

describe('distortion table', () => {
  it('is cumulative and reaches 100% at 40 minutes', () => {
    let sum = 0;
    for (const r of DISTORTION_CHANCE) { sum += r.add; expect(r.total).toBe(sum); }
    expect(DISTORTION_CHANCE.at(-1)!.total).toBe(100);
  });
});
