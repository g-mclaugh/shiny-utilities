import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { normalizeSolved, planSandwiches, afford, pk, type Solved } from './herba';

const solved: Solved = normalizeSolved(JSON.parse(readFileSync(new URL('../../../data/app_data.json', import.meta.url), 'utf8')).solved);

describe('herba helpers', () => {
  it('normalises pair keys', () => { expect(pk('Sweet+Salty')).toBe(pk('Salty+Sweet')); });
  it('afford checks stock including duplicates', () => {
    expect(afford('Sweet+Sweet', { Sweet: 1 })).toBe(false);
    expect(afford('Sweet+Sweet', { Sweet: 2 })).toBe(true);
    expect(afford('Salty+Sweet', { Salty: 1, Sweet: 1 })).toBe(true);
  });
});

describe('planner', () => {
  it('has solved recipes for all 18 types', () => { expect(Object.keys(solved).length).toBe(18); });
  it('fails cleanly when stock is empty', () => {
    expect(planSandwiches(solved, { grass: 1 }, {}, 'balance').best).toBeNull();
  });
  it('uses exactly the pair available', () => {
    const p = planSandwiches(solved, { grass: 1 }, { Sweet: 1, Salty: 1 }, 'balance');
    expect(p.best?.[0].k).toBe(pk('Sweet+Salty'));
  });
  it('never spends more than the stock across a batch', () => {
    const stock = { Sweet: 4, Salty: 4, Sour: 4, Bitter: 4, Spicy: 4 };
    const p = planSandwiches(solved, { grass: 2, fire: 2, water: 2 }, stock, 'balance');
    expect(p.best).not.toBeNull();
    const used = [0, 0, 0, 0, 0];
    p.best!.forEach((o) => o.use.forEach((u, i) => (used[i] += u)));
    used.forEach((u) => expect(u).toBeLessThanOrEqual(4));
  });
});
