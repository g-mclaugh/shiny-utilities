import { describe, it, expect } from 'vitest';
import { rollsFor, oddsFor, oddsForRolls, cumulative, triesFor, progress, fmtPct, fmtN } from './odds';

describe('shiny odds', () => {
  it('counts rolls', () => {
    expect(rollsFor({})).toBe(1);
    expect(rollsFor({ charm: true })).toBe(3);
    expect(rollsFor({ charm: true, sparkling: true })).toBe(6);
    expect(rollsFor({ charm: true, sparkling: true, outbreak: 2 })).toBe(8);
  });
  it('gives ~1/4096 with no boosts and ~1/683 with charm+sparkling', () => {
    expect(oddsFor({}).one).toBe(4096);
    expect(oddsFor({ charm: true, sparkling: true }).one).toBe(683);
  });
  it('90% horizon is longer than 50%', () => {
    const o = oddsFor({ charm: true, sparkling: true });
    expect(o.ninety).toBeGreaterThan(o.half);
    expect(o.ninetyNine).toBeGreaterThan(o.ninety);
  });
});

describe('Masuda method and charm', () => {
  it('matches the published Gen 6+ figures', () => {
    expect(oddsFor({ masuda: true }).one).toBe(683); // 6 rolls
    expect(oddsFor({ masuda: true, charm: true }).one).toBe(512); // 8 rolls
    // 3 independent rolls compound to 1 in 1365.67; the usual "1/1365" quote is just 4096 / 3
    expect(oddsFor({ charm: true }).one).toBe(1366);
  });
});

describe('custom modifiers', () => {
  it('adds extra rolls and ignores negatives / fractions', () => {
    expect(rollsFor({ extra: 4 })).toBe(5);
    expect(rollsFor({ extra: -3 })).toBe(1);
    expect(rollsFor({ extra: 2.9 })).toBe(3);
  });
  it('supports a different base denominator', () => {
    expect(oddsFor({ denom: 8192 }).one).toBe(8192);
    expect(oddsFor({ denom: 8192, masuda: true }).one).toBe(1366); // the old 1/1366 Masuda figure
    expect(oddsFor({ denom: 0 }).one).toBe(4096);
  });
  it('never exceeds certainty', () => {
    const o = oddsForRolls(5000, 4096);
    expect(o.p).toBe(1);
    expect(o.half).toBe(1);
  });
});

describe('cumulative chance', () => {
  it('is 0 at zero tries and approaches 1', () => {
    expect(cumulative(0, 1 / 4096)).toBe(0);
    expect(cumulative(100000, 1 / 4096)).toBeGreaterThan(0.999);
  });
  it('triesFor is the smallest count that reaches the chance', () => {
    const p = oddsFor({ charm: true, sparkling: true }).p;
    for (const c of [0.5, 0.9, 0.99]) {
      const n = triesFor(c, p);
      expect(cumulative(n, p)).toBeGreaterThanOrEqual(c);
      expect(cumulative(n - 1, p)).toBeLessThan(c);
    }
  });
  it('triesFor handles p = 0', () => {
    expect(triesFor(0.5, 0)).toBe(Infinity);
  });
  it('progress reports how unlucky a hunt is', () => {
    const p = 1 / 4096;
    const r = progress(4096, p);
    expect(r.found).toBeCloseTo(0.632, 2);
    expect(r.unlucky).toBeCloseTo(0.368, 2);
  });
});

describe('formatting', () => {
  it('formats percentages', () => {
    expect(fmtPct(0)).toBe('0%');
    expect(fmtPct(0.0004)).toBe('<0.1%');
    expect(fmtPct(0.057)).toBe('5.7%');
    expect(fmtPct(0.632)).toBe('63%');
    expect(fmtPct(0.9995)).toBe('>99.9%');
    expect(fmtPct(1)).toBe('100%');
  });
  it('formats counts', () => {
    expect(fmtN(12345)).toBe('12,345');
    expect(fmtN(Infinity)).toBe('∞');
  });
});
