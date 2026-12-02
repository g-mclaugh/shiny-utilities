import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { makeSandwich, parseRecipe, toRecipe, playersFor, TYPES } from './logic';
import type { Build, SandwichData } from './types';

const root = new URL('../../../../data/', import.meta.url);
const data: SandwichData = JSON.parse(readFileSync(new URL('sandwich_data.json', root), 'utf8'));
const official: Record<string, string[]> = JSON.parse(readFileSync(new URL('official_recipes.json', root), 'utf8'));
const full = (name: string) => ({ name, pieces: data.fillings.find((f) => f.name === name)!.pieces! });
const build = (fillings: string[], condiments: string[], bread = true): Build => ({ fillings: fillings.map(full), condiments, bread });

describe('official Lv3 recipes', () => {
  it('each of the 18 gives Sparkling, Title and Encounter at level 3 in its own type', () => {
    for (const [type, [filling, h1, h2]] of Object.entries(official)) {
      const r = makeSandwich(data, build([filling], [h1, h2]));
      const want = type[0].toUpperCase() + type.slice(1);
      const got = Object.fromEntries(r.effects.map((e) => [e.power, `${e.type}${e.level}`]));
      expect(got.Sparkling, type).toBe(`${want}3`);
      expect(got.Title, type).toBe(`${want}3`);
      expect(got.Encounter, type).toBe(`${want}3`);
    }
  });
  it('covers all 18 types', () => expect(Object.keys(official).sort()).toEqual(TYPES.map((t) => t.toLowerCase()).sort()));
});

describe('herba rules', () => {
  it('one Herba adds Title, two add Sparkling', () => {
    const one = makeSandwich(data, build(['Tofu'], ['Salty Herba Mystica']));
    const two = makeSandwich(data, build(['Tofu'], ['Salty Herba Mystica', 'Sour Herba Mystica']));
    expect(one.herba).toBe(1);
    expect(one.effects.some((e) => e.power === 'Title')).toBe(true);
    expect(one.effects.some((e) => e.power === 'Sparkling')).toBe(false);
    expect(two.effects.some((e) => e.power === 'Sparkling')).toBe(true);
  });
});

describe('quality', () => {
  it('13 or more pieces of one filling makes a 1-star sandwich (one player)', () => {
    const r = makeSandwich(data, build(['Chorizo', 'Chorizo', 'Chorizo', 'Chorizo', 'Chorizo'], ['Salt']));
    expect(r.stars).toBe(1);
  });
  it('a fully stacked sandwich is 3 stars; dropping most of the pieces leaves it at 2', () => {
    expect(makeSandwich(data, build(['Ham'], ['Butter'])).stars).toBe(3);
    const dropped: Build = { fillings: [{ name: 'Ham', pieces: 0 }], condiments: ['Butter'], bread: true };
    expect(makeSandwich(data, dropped).stars).toBe(2);
  });
});

describe('official sandwiches', () => {
  it('Jambon-Beurre (ham + butter) is recognised and keeps its fixed effects', () => {
    const r = makeSandwich(data, build(['Ham'], ['Butter']));
    expect(r.preset).toBe('Jambon-Beurre');
    expect(r.effects.map((e) => `${e.power} ${e.type} ${e.level}`)).toEqual(['Encounter Ground 1', 'Raid Ghost 1', 'Catch Bug 1']);
  });
  it('without the top bread it is a custom sandwich', () => {
    expect(makeSandwich(data, build(['Ham'], ['Butter'], false)).preset).toBeUndefined();
  });
});

describe('problems and players', () => {
  it('asks for at least one filling and one condiment', () => {
    expect(makeSandwich(data, build([], ['Salt'])).problems).toContain('Add at least one filling.');
    expect(makeSandwich(data, build(['Ham'], [])).problems).toContain('Add at least one condiment.');
  });
  it('counts players from fillings (6 each) and condiments (4 each)', () => {
    expect(playersFor(build(['Ham'], ['Salt']))).toBe(1);
    expect(playersFor(build(Array(7).fill('Ham'), ['Salt']))).toBe(2);
    expect(playersFor(build(['Ham'], Array(9).fill('Salt')))).toBe(3);
    expect(makeSandwich(data, build(Array(25).fill('Ham'), ['Salt'])).problems.length).toBe(1);
  });
});

describe('recipe text', () => {
  it('round-trips in the simulator format', () => {
    const b = build(['Onion', 'Rice'], ['Salt', 'Sweet Herba Mystica']);
    const text = toRecipe(b);
    expect(text).toBe('Bread_Onion-3,Rice-1_Salt,Sweet Herba Mystica');
    expect(parseRecipe(text, data)).toEqual(b);
  });
  it('accepts recipes without bread, 0 pieces, and the old Egg name', () => {
    expect(parseRecipe('Onion-0_Salt', data)).toEqual({ fillings: [{ name: 'Onion', pieces: 0 }], condiments: ['Salt'], bread: false });
    expect(parseRecipe('Egg-3_Salt', data)?.fillings[0].name).toBe('Sliced Egg');
  });
  it('caps pieces at what the filling has and rejects unknown names and junk', () => {
    expect(parseRecipe('Rice-9_Salt', data)?.fillings[0].pieces).toBe(1);
    expect(parseRecipe('Nope-3_Salt', data)).toBeNull();
    expect(parseRecipe('Onion-3_Nothing', data)).toBeNull();
    expect(parseRecipe('garbage', data)).toBeNull();
  });
});
