import { describe, expect, it } from 'vitest';
import { bossDynamaxTurn } from './dmaxPlan';
import { freshMeter } from './types';

const solo = ['me', 'cpu', 'cpu', 'cpu'];
describe('Dynamax into the boss fight', () => {
  it('holding the energy leaves it ready sooner than using it late in fight 3', () => {
    const hold = bossDynamaxTurn(freshMeter(), solo, 5, false);
    const use = bossDynamaxTurn(freshMeter(), solo, 5, true);
    expect(hold).not.toBeNull();
    expect(use).not.toBeNull();
    expect(use!).toBeGreaterThanOrEqual(hold!);
  });
  it('is ready on turn 1 right after a fresh meter when no fight turns remain to waste', () => {
    expect(bossDynamaxTurn(freshMeter(), solo, 1, false)).toBeLessThanOrEqual(3);
  });
});

import { resolveDynamax } from './dmaxPlan';
describe('one consistent Dynamax call', () => {
  const o = { battle: 3, dyn: 'available' as const, choosing: false, worst: 0.2, hpFrac: 1, turn: 1, use: 4, hold: 0, left: 0, boss: 'Kyogre' };
  const now = { call: 'now' as const, text: 'Dynamax now: …' };
  it('holds only when the fight is safe and Dynamaxing would delay the boss-fight Dynamax', () => {
    expect(resolveDynamax(now, o).call).toBe('hold');
    expect(resolveDynamax(now, { ...o, worst: 1 }).call).toBe('now');
    expect(resolveDynamax(now, { ...o, hpFrac: 0.35 }).call).toBe('now');
    expect(resolveDynamax(now, { ...o, use: 1 }).call).toBe('now');
  });
  it('never says hold or wait when you choose to Dynamax or are Dynamaxed', () => {
    const chosen = resolveDynamax(now, { ...o, choosing: true });
    expect(chosen.call).toBe('now');
    expect(`${chosen.text} ${chosen.note}`).not.toMatch(/hold|wait/i);
    const act = resolveDynamax({ call: 'using', text: 'Dynamaxed' }, { ...o, dyn: 'active', left: 2 });
    expect(act.call).toBe('using');
    expect(`${act.text} ${act.note}`).not.toMatch(/hold|wait/i);
  });
  it('is silent before fight 3', () => {
    expect(resolveDynamax(now, { ...o, battle: 2 })).toEqual({ ...now, note: null });
  });
});
