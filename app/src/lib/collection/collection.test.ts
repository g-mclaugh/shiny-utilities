import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildCollectionCsv, genderRule, readCollectionCsv } from './io';
import { blank } from './types';
const table = JSON.parse(readFileSync(new URL('../../../../data/dex_gender.json', import.meta.url), 'utf8'));
describe('collection', () => {
  it('round-trips through CSV including commas, quotes and newlines', () => {
    const m = { ...blank(), id: 'a', dex: 25, species: 'Pikachu', nickname: 'Sparky, "Jr."', gender: 'F' as const, game: 'Scarlet/Violet', notes: 'line1\nline2', fav: true, date: '2026-01-02', added: 5 };
    const r = readCollectionCsv(buildCollectionCsv([m]));
    expect('error' in r).toBe(false);
    if (!('error' in r)) expect(r.list[0]).toMatchObject({ dex: 25, species: 'Pikachu', nickname: 'Sparky, "Jr."', gender: 'F', notes: 'line1\nline2', fav: true, date: '2026-01-02' });
  });
  it('rejects wrong files', () => { expect('error' in readCollectionCsv('a,b\n1,2')).toBe(true); });
  it('gender rules', () => {
    expect(genderRule(132, table)).toBe('N'); // Ditto
    expect(genderRule(113, table)).toBe('F'); // Chansey
    expect(genderRule(128, table)).toBe('M'); // Tauros
    expect(genderRule(25, table)).toBe('pick');
  });
});
