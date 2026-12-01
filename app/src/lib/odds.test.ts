import { describe, it, expect } from 'vitest';
import { rollsFor, oddsFor } from './odds';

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
  });
});
