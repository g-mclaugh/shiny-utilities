import { describe, it, expect } from 'vitest';
import { PAIRINGS, pairing, ovalSpeedup, adjustRate, rateFromSample, horizons, secondsFor, fmtDuration, boxesFor, ovalModelled } from './logic';
import { cumulative } from '../odds';

describe('Oval Charm table (Bulbapedia)', () => {
  it('has the published 70/88, 50/80 and 20/40 figures', () => {
    expect(PAIRINGS.map((p) => [p.base, p.charm])).toEqual([[70, 88], [50, 80], [50, 80], [20, 40]]);
  });
  it('speed-up is the ratio of the two chances', () => {
    expect(ovalSpeedup('same-diff')).toBeCloseTo(88 / 70, 5);
    expect(ovalSpeedup('same-same')).toBeCloseTo(1.6, 5);
    expect(ovalSpeedup('diff-same')).toBe(2);
  });
  it('falls back to the first pairing for an unknown id', () => {
    expect(pairing('nope').id).toBe('same-diff');
  });
  it('is only modelled where it is sourced', () => {
    expect(ovalModelled('swsh')).toBe(true);
    expect(ovalModelled('bdsp')).toBe(true);
    expect(ovalModelled('sv')).toBe(false);
    expect(ovalModelled('other')).toBe(false);
  });
});

describe('adjusting a measured rate for the Oval Charm', () => {
  const base = { game: 'swsh', pair: 'diff-same', measuredWithOval: false, haveOval: true };
  it('scales up when measured without the charm but you have it', () => {
    expect(adjustRate(30, base)).toBe(60);
  });
  it('scales down when measured with the charm but you do not have it', () => {
    expect(adjustRate(60, { ...base, measuredWithOval: true, haveOval: false })).toBe(30);
  });
  it('leaves the rate alone when the states match', () => {
    expect(adjustRate(30, { ...base, haveOval: false })).toBe(30);
    expect(adjustRate(30, { ...base, measuredWithOval: true })).toBe(30);
  });
  it('never adjusts where the effect is not sourced', () => {
    expect(adjustRate(30, { ...base, game: 'sv' })).toBe(30);
    expect(adjustRate(30, { ...base, game: 'other' })).toBe(30);
  });
});

describe('rate from a timed sample', () => {
  it('converts to eggs per hour', () => {
    expect(rateFromSample(10, 20)).toBe(30);
    expect(rateFromSample(5, 60)).toBe(5);
  });
  it('rejects unusable samples', () => {
    expect(rateFromSample(0, 10)).toBe(0);
    expect(rateFromSample(10, 0)).toBe(0);
    expect(rateFromSample(-3, 10)).toBe(0);
  });
});

describe('egg counts', () => {
  it('Masuda + Shiny Charm is the 1/512 case: 8 rolls', () => {
    const h = horizons({ masuda: true, charm: true });
    expect(h[0]).toMatchObject({ key: 'avg', eggs: 512 });
    const p = 1 - Math.pow(1 - 1 / 4096, 8);
    expect(cumulative(h[1].eggs, p)).toBeGreaterThanOrEqual(0.5);
    expect(cumulative(h[1].eggs - 1, p)).toBeLessThan(0.5);
    expect(h[2].eggs).toBeGreaterThan(h[1].eggs);
    expect(h[3].eggs).toBeGreaterThan(h[2].eggs);
  });
  it('no boosts is 4096 on average', () => {
    expect(horizons({})[0].eggs).toBe(4096);
  });
  it('turns eggs into boxes of 30, rounding up', () => {
    expect(boxesFor(30)).toBe(1);
    expect(boxesFor(31)).toBe(2);
    expect(boxesFor(512)).toBe(18);
    expect(boxesFor(25, 10)).toBe(3);
  });
});

describe('time', () => {
  it('adds collecting and hatching time per egg', () => {
    // 30 eggs/hour = 120 s to collect each, plus 60 s to hatch: 180 s per egg
    expect(secondsFor(10, 30, 60)).toBe(1800);
    expect(secondsFor(10, 30, 0)).toBe(1200);
  });
  it('is unknown (0) without a rate', () => {
    expect(secondsFor(100, 0, 60)).toBe(0);
    expect(secondsFor(100, NaN, 60)).toBe(0);
  });
  it('formats durations', () => {
    expect(fmtDuration(0)).toBe('–');
    expect(fmtDuration(20)).toBe('under a minute');
    expect(fmtDuration(45 * 60)).toBe('45 min');
    expect(fmtDuration(2 * 3600)).toBe('2 h');
    expect(fmtDuration(6 * 3600 + 12 * 60)).toBe('6 h 12 min');
    expect(fmtDuration(27 * 3600)).toBe('1 d 3 h');
    expect(fmtDuration(48 * 3600)).toBe('2 d');
  });
});
