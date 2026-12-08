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
