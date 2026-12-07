import { describe, it, expect } from 'vitest';
import { bump, methodFor, newHunt, collectionPrefill, totals, applicable } from './logic';
import { oddsFor } from '../odds';
import { gameOdds } from './types';

describe('hunt counter', () => {
  it('adds, never goes below zero, and is capped', () => {
    expect(bump(5, 10)).toBe(15);
    expect(bump(5, -10)).toBe(0);
    expect(bump(9_999_990, 100)).toBe(9_999_999);
    expect(bump(1, 2.7)).toBe(3);
  });
});

describe('method label', () => {
  it('picks the matching collection method', () => {
    expect(methodFor({ masuda: true })).toBe('Masuda method');
    expect(methodFor({ sparkling: true, charm: true })).toBe('Isolated encounter (sandwich)');
    expect(methodFor({ outbreak: 1 })).toBe('Mass outbreak');
    expect(methodFor({ charm: true })).toBe('Wild / random encounter');
    expect(methodFor({ method: 'tera', fixedP: 1 / 4103 })).toBe('Raid / Tera raid');
    expect(methodFor({ method: 'mmo' })).toBe('Mass outbreak');
  });
});

describe('hunt lifecycle', () => {
  const h = newHunt({ dex: 349, species: 'Feebas', form: '', game: 'sv', odds: { charm: true, outbreak: 2 } }, 1000, 'abc');
  it('starts at zero and open, with its own copy of the odds', () => {
    expect(h.count).toBe(0);
    expect(h.ended).toBe(0);
    expect(h.result).toBe('');
  });
  it('prefills the collection form from a finished hunt', () => {
    const q = new URLSearchParams(collectionPrefill({ ...h, count: 2500 }, new Date('2026-12-01T12:00:00Z')));
    expect(q.get('add')).toBe('349');
    expect(q.get('n')).toBe('Feebas');
    expect(q.get('game')).toBe('Scarlet/Violet');
    expect(q.get('method')).toBe('Mass outbreak');
    expect(q.get('date')).toBe('2026-12-01');
    expect(q.get('notes')).toContain('2,500 encounters');
    expect(q.has('form')).toBe(false);
  });
  it('says eggs for Masuda hunts', () => {
    const e = newHunt({ dex: 1, species: 'Bulbasaur', form: '', game: 'swsh', odds: { masuda: true } }, 1, 'e');
    expect(new URLSearchParams(collectionPrefill({ ...e, count: 10 })).get('notes')).toContain('10 eggs');
  });
});

describe('totals', () => {
  it('sums counts and averages the finds', () => {
    const a = { ...newHunt({ dex: 1, species: 'A', form: '', game: 'sv', odds: {} }, 1, 'a'), count: 100, result: 'found' as const };
    const b = { ...newHunt({ dex: 2, species: 'B', form: '', game: 'sv', odds: {} }, 2, 'b'), count: 300, result: 'found' as const };
    const c = { ...newHunt({ dex: 3, species: 'C', form: '', game: 'sv', odds: {} }, 3, 'c'), count: 50 };
    expect(totals([a, b, c])).toEqual({ hunts: 3, found: 2, encounters: 450, avgToFind: 200 });
    expect(totals([]).avgToFind).toBe(0);
  });
});

describe('games', () => {
  it('limits boosts per game and falls back to other', () => {
    expect(gameOdds('swsh').boosts).not.toContain('sparkling');
    expect(gameOdds('sv').boosts).toContain('sparkling');
    expect(gameOdds('nope').id).toBe('other');
  });
});

describe('applicable boosts', () => {
  const all = { charm: true, masuda: true, sparkling: true, outbreak: 2, extra: 1, denom: 4096 };
  it('drops boosts a game or method does not have', () => {
    const sw = applicable(all, 'swsh');
    expect(sw.sparkling).toBeUndefined();
    expect(sw.outbreak).toBeUndefined();
    expect(sw.masuda).toBeUndefined(); // Masuda only counts for eggs
    expect(sw.charm).toBe(true);
    expect(oddsFor(sw).rolls).toBe(1 + 2 + 1); // charm + extra
    expect(oddsFor(applicable({ ...all, method: 'egg' }, 'swsh')).rolls).toBe(1 + 2 + 5 + 1);
  });
  it('keeps the outbreak and sandwich boosts for wild Scarlet/Violet and everything in custom games', () => {
    expect(oddsFor(applicable(all, 'sv')).rolls).toBe(1 + 2 + 3 + 2 + 1);
    expect(oddsFor(applicable(all, 'other')).rolls).toBe(oddsFor(all).rolls);
  });
  it('uses the game base rate, and a custom base only for custom games', () => {
    expect(applicable({ denom: 8192, extra: 3 }, 'bdsp')).toMatchObject({ denom: 4096, extra: 3 });
    expect(applicable({ denom: 8192 }, 'other').denom).toBe(8192);
    expect(applicable({}, 'dppt').denom).toBe(8192);
  });
});
