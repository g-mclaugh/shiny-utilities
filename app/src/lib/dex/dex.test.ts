import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildCsv, readBackup, stat, type RosterRow } from './csv';
import { buildOwnerIndex } from './roster';
const roster: RosterRow[] = JSON.parse(readFileSync(new URL('../../../../data/dex_roster.json', import.meta.url), 'utf8'));
const known = new Set(roster.map((r) => r.k));
describe('dex csv', () => {
  it('roster is public-safe: only names/dex/forms', () => { expect(Object.keys(roster[0]).sort()).toEqual(['d', 'f', 'k', 'n']); expect(roster.length).toBeGreaterThan(1000); });
  it('stat codes', () => { expect(stat('0').k).toBe('have'); expect(stat('').k).toBe('miss'); expect(stat('sv-e')).toMatchObject({ k: 'pend', evo: true, game: 'SV' }); expect(stat('TBE')).toMatchObject({ evo: true, game: '' }); });
  it('round-trips a backup', () => {
    const codes = { pikachu: '0', caterpie: 'SV', metapod: 'SV-E', butterfree: 'TBE' };
    const r = readBackup(buildCsv(roster, codes), known);
    expect('error' in r).toBe(false);
    if (!('error' in r)) expect(r.codes).toEqual({ pikachu: '0', caterpie: 'SV', metapod: 'SV-E', butterfree: 'TBE' });
  });
  it('reads a raw sheet export with J/K columns and rejects junk', () => {
    const r = readBackup('Keyword,J,K\npikachu,0,\ncaterpie,0,SV\nbogus,0,', known);
    expect('error' in r ? null : r.codes).toEqual({ pikachu: '0', caterpie: 'SV', bogus: '0' });
    expect('error' in readBackup('a,b\n1,2', known)).toBe(true);
  });
  it('owner index', () => { const i = buildOwnerIndex(roster); expect(i.get('25:0')).toBe('pikachu'); });
});
