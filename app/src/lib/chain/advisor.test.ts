import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { CATCH_RATES, catchRateOf, estCatchSeconds, comboShare, advise, speciesList } from './advisor';
import { comboOdds } from './logic';
import type { LgData } from '../lgpe/logic';

const root = new URL('../../../../', import.meta.url);
const data: LgData = JSON.parse(readFileSync(new URL('data/lgpe_locations.json', root), 'utf8'));
const both = { lure: true, charm: true };
const pBoost = comboOdds(31, both).p;
const pBase = comboOdds(0, both).p;

describe('catch rates', () => {
  it('covers #1-151 with Bulbapedia anchor values', () => {
    expect(CATCH_RATES).toHaveLength(151);
    expect(catchRateOf(1)).toBe(120); // Let's Go value
    expect(catchRateOf(16)).toBe(255);
    expect(catchRateOf(113)).toBe(30);
    expect(catchRateOf(137)).toBe(45);
    expect(catchRateOf(143)).toBe(25);
    expect(catchRateOf(144)).toBe(3);
  });
  it('harder catches take longer', () => {
    expect(estCatchSeconds(255)).toBeLessThan(estCatchSeconds(90));
    expect(estCatchSeconds(90)).toBeLessThan(estCatchSeconds(45));
    expect(estCatchSeconds(45)).toBeLessThan(estCatchSeconds(25));
  });
});

describe('combo share at 31+', () => {
  it('is at least half and adds half of the rest', () => {
    expect(comboShare(0)).toBe(0.5);
    expect(comboShare(1)).toBeCloseTo(0.505); // Bulbapedia's worked example
    expect(comboShare(60)).toBeCloseTo(0.8);
  });
});

describe('advise', () => {
  it('catching wins when spawns are slow', () => {
    expect(advise({ spawnsPerMin: 1, catchSec: 35, pBoost, pBase }).best).toBe('catch');
  });
  it('waiting wins when spawns are fast', () => {
    expect(advise({ spawnsPerMin: 10, catchSec: 35, pBoost, pBase }).best).toBe('wait');
  });
  it('the break-even is where both plans tie', () => {
    const a = advise({ spawnsPerMin: 1, catchSec: 40, pBoost, pBase });
    const tie = advise({ spawnsPerMin: a.breakEvenPerMin, catchSec: 40, pBoost, pBase });
    expect(tie.catchPerHour).toBeCloseTo(tie.waitPerHour, 6);
    // With Lure + Charm a boosted spawn is worth about 3.75 base spawns, so the tie is about 2.75 spawns per catch.
    expect(a.breakEvenPerMin * (40 / 60)).toBeGreaterThan(2.6);
    expect(a.breakEvenPerMin * (40 / 60)).toBeLessThan(2.8);
  });
  it('no spawns means no shinies either way', () => {
    const a = advise({ spawnsPerMin: 0, catchSec: 30, pBoost, pBase });
    expect(a.catchPerHour).toBe(0);
    expect(a.waitPerHour).toBe(0);
  });
});

describe('species list', () => {
  const list = speciesList(data, 'both');
  it('marks Porygon as a rare spawn on Route 7', () => {
    const p = list.find((s) => s.n === 'Porygon')!;
    expect(p.targets.every((t) => t.rare)).toBe(true);
    expect(p.targets.some((t) => t.areaId === 'route7')).toBe(true);
  });
  it('lists standard spawns before rare ones, highest rate first', () => {
    const p = list.find((s) => s.n === 'Pidgey')!;
    expect(p.targets[0].rare).toBe(false);
    for (let i = 1; i < p.targets.length; i++) if (!p.targets[i].rare) expect(p.targets[i].ratePct).toBeLessThanOrEqual(p.targets[i - 1].ratePct);
  });
  it('respects version exclusives', () => {
    expect(speciesList(data, 'P').some((s) => s.n === 'Ekans')).toBe(false);
    expect(speciesList(data, 'E').some((s) => s.n === 'Ekans')).toBe(true);
  });
});
