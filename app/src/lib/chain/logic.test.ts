import { describe, it, expect } from 'vitest';
import { RADAR_DENOMS, radarOdds, radarDenom, clampChain, comboRolls, comboOdds, tierIndex, toNextTier, bumpCount } from './logic';

describe('radar table', () => {
  it('has chains 0 to 40, getting better every step', () => {
    expect(RADAR_DENOMS).toHaveLength(41);
    for (let i = 1; i < 41; i++) expect(RADAR_DENOMS[i]).toBeLessThan(RADAR_DENOMS[i - 1]);
  });
  it('matches the sourced anchor values', () => {
    expect(radarDenom(0)).toBe(4096);
    expect(radarDenom(20)).toBe(1820);
    expect(radarDenom(30)).toBe(1310);
    expect(radarDenom(38)).toBe(400);
    expect(radarDenom(40)).toBe(99);
  });
  it('stays at 1 in 99 past chain 40 and treats junk as 0', () => {
    expect(radarDenom(55)).toBe(99);
    expect(clampChain(-3)).toBe(0);
    expect(clampChain(NaN)).toBe(0);
  });
  it('four patches at chain 40 is about 4% per radar use', () => {
    const o = radarOdds(40);
    expect(o.use).toBeGreaterThan(0.039);
    expect(o.use).toBeLessThan(0.04);
    expect(o.half).toBe(18); // 17 uses is 49.9%, so 18 is the first to pass 50% (about 69 patches)
  });
  it('fewer patches lower the per-use chance', () => {
    expect(radarOdds(40, 1).use).toBeLessThan(radarOdds(40, 4).use);
    expect(radarOdds(40, 9).patches).toBe(4);
  });
});

describe('catch combo', () => {
  it('uses the tier boundaries', () => {
    expect([0, 10, 11, 20, 21, 30, 31, 999].map(tierIndex)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  });
  it('adds 3 / 7 / 11 rolls, lure 1, charm 2', () => {
    expect(comboRolls(5)).toBe(1);
    expect(comboRolls(15)).toBe(4);
    expect(comboRolls(25)).toBe(8);
    expect(comboRolls(40)).toBe(12);
    expect(comboRolls(40, { lure: true, charm: true })).toBe(15);
    expect(comboRolls(5, { charm: true })).toBe(3);
  });
  it('matches the published table (rounded)', () => {
    expect(Math.round(comboOdds(15).one)).toBe(1024);
    expect(Math.round(comboOdds(25).one)).toBe(512);
    expect(Math.abs(comboOdds(35).one - 341.3)).toBeLessThan(1); // sources list 4096/12; ours compounds the rolls
    expect(Math.abs(comboOdds(35, { lure: true, charm: true }).one - 273.1)).toBeLessThan(1.5);
  });
  it('counts combos to the next tier', () => {
    expect(toNextTier(0)).toBe(11);
    expect(toNextTier(10)).toBe(1);
    expect(toNextTier(30)).toBe(1);
    expect(toNextTier(31)).toBe(0);
  });
  it('bumps within bounds', () => {
    expect(bumpCount(3, -5)).toBe(0);
    expect(bumpCount(9998, 5)).toBe(9999);
  });
});
