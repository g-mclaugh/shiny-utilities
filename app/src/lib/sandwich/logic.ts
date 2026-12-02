import type { Build, Effect, FillingPick, Ingredient, Result, SandwichData } from './types';

/**
 * Sandwich effects. The formulas follow the community-researched mechanics as laid out in cecilbowen's
 * Pokémon Sandwich Simulator (written fresh here and checked against its recipe fixtures); see the credits on /sandwich.
 */
export const POWERS = ['Egg', 'Catch', 'Exp', 'Item', 'Raid', 'Sparkling', 'Title', 'Humungo', 'Teensy', 'Encounter'] as const;
export const POWER_FULL: Record<string, string> = {
  Egg: 'Egg Power', Catch: 'Catching Power', Exp: 'Exp. Point Power', Item: 'Item Drop Power', Raid: 'Raid Power',
  Sparkling: 'Sparkling Power', Title: 'Title Power', Humungo: 'Humungo Power', Teensy: 'Teensy Power', Encounter: 'Encounter Power'
};
export const FLAVORS = ['Sweet', 'Salty', 'Sour', 'Bitter', 'Hot'] as const;
export const TYPES = ['Normal', 'Fighting', 'Flying', 'Poison', 'Ground', 'Rock', 'Bug', 'Ghost', 'Steel', 'Fire', 'Water', 'Grass', 'Electric', 'Psychic', 'Ice', 'Dragon', 'Dark', 'Fairy'] as const;

/** The two strongest flavors (in either order), or the strongest alone, pick the base power. Checked top to bottom. */
const FLAVOR_POWER: [string[], string][] = [
  [['Sweet', 'Hot'], 'Raid'],
  [['Sweet', 'Sour'], 'Catch'],
  [['Bitter', 'Salty'], 'Exp'],
  [['Sweet'], 'Egg'],
  [['Hot'], 'Humungo'],
  [['Salty'], 'Encounter'],
  [['Sour'], 'Teensy'],
  [['Bitter'], 'Item']
];
/** Type points added to every type by the sandwich's quality (0 = 1 star ... 3 = 4 stars). */
const QUALITY_TYPE_POINTS = [-500, 0, 20, 100];
const LEVEL_AT = [1, 200, 400]; // power needed for level 1 / 2 / 3

/** Fillings per player and condiments per player, and the most players a table holds. */
export const PER_PLAYER = { fillings: 6, condiments: 4 };
export const MAX_PLAYERS = 4;

export const isHerba = (name: string) => name.includes('Herba');
const level = (p: number) => (p >= LEVEL_AT[2] ? 3 : p >= LEVEL_AT[1] ? 2 : p >= LEVEL_AT[0] ? 1 : 0);
/** stable sort, highest first */
const desc = <T extends { [k: string]: unknown }>(rows: T[], key: keyof T) => [...rows].sort((a, b) => (b[key] as number) - (a[key] as number));

export function playersFor(b: Build): number {
  return Math.max(1, Math.ceil(b.fillings.length / PER_PLAYER.fillings), Math.ceil(b.condiments.length / PER_PLAYER.condiments));
}

const sameMultiset = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');

export function makeSandwich(data: SandwichData, b: Build): Result {
  const fMap = new Map(data.fillings.map((f) => [f.name, f]));
  const cMap = new Map(data.condiments.map((c) => [c.name, c]));
  const fills = b.fillings.map((p) => ({ ing: fMap.get(p.name) as Ingredient, pieces: p.pieces })).filter((x) => x.ing);
  const conds = b.condiments.map((n) => cMap.get(n) as Ingredient).filter(Boolean);
  const players = playersFor(b);
  const herba = conds.filter((c) => isHerba(c.name)).length;

  const problems: string[] = [];
  if (!fills.length) problems.push('Add at least one filling.');
  if (!conds.length) problems.push('Add at least one condiment.');
  if (players > MAX_PLAYERS) problems.push(`That is more than ${MAX_PLAYERS} players can make (${MAX_PLAYERS * PER_PLAYER.fillings} fillings, ${MAX_PLAYERS * PER_PLAYER.condiments} condiments).`);

  // flavors
  const flavor: Record<string, number> = Object.fromEntries(FLAVORS.map((f) => [f, 0]));
  for (const { ing, pieces } of fills) for (const [k, v] of Object.entries(ing.tastes)) flavor[k] += v * pieces;
  for (const c of conds) for (const [k, v] of Object.entries(c.tastes)) flavor[k] += v;
  const tastes = desc(FLAVORS.map((name) => ({ name, points: flavor[name] })), 'points');

  // quality: 0 = 1 star ... 3 = 4 stars
  const piecesOf = new Map<string, number>();
  for (const { ing, pieces } of fills) piecesOf.set(ing.name, (piecesOf.get(ing.name) ?? 0) + pieces);
  const limit = players >= 4 ? 25 : players === 3 ? 19 : 13;
  let quality = 1;
  if ([...piecesOf.values()].some((n) => n >= limit)) quality = 0;
  else if (FLAVORS.every((f: string) => flavor[f] >= 100)) quality = 3;
  else {
    const full = fills.reduce((s, x) => s + (x.ing.pieces ?? 1), 0);
    const placed = [...piecesOf.values()].reduce((s, n) => s + n, 0) + (b.bread ? 1 : 0); // dropping the bread counts against you
    if (full - placed <= fills.length) quality = 2;
  }

  // powers
  const pow: Record<string, number> = Object.fromEntries(POWERS.map((p) => [p, 0]));
  if (herba >= 1) pow.Title += 10000;
  if (herba >= 2) pow.Sparkling += 20000;
  for (const { ing, pieces } of fills) for (const [k, v] of Object.entries(ing.powers)) pow[k] += v * pieces;
  for (const c of conds) for (const [k, v] of Object.entries(c.powers)) pow[k] += v;
  for (const [need, power] of FLAVOR_POWER) {
    const top: string[] = tastes.slice(0, need.length).map((t) => t.name);
    if (need.every((n) => top.includes(n))) { pow[power] += 100; break; }
  }
  const powers = desc(POWERS.map((name) => ({ name, power: pow[name] })), 'power');

  // types
  const tp: Record<string, number> = Object.fromEntries(TYPES.map((t) => [t, 0]));
  for (const { ing, pieces } of fills) for (const [k, v] of Object.entries(ing.types)) tp[k] += v * pieces;
  for (const c of conds) for (const [k, v] of Object.entries(c.types)) tp[k] += v;
  for (const t of TYPES) tp[t] += QUALITY_TYPE_POINTS[quality];
  const typeRank = desc(TYPES.map((name) => ({ name, power: tp[name] })), 'power');
  let chosen: { name: string; power: number }[];
  if (quality === 0) chosen = typeRank.slice(0, 3);
  else {
    chosen = [typeRank[0]];
    if (typeRank[0].power > 300) chosen.push(typeRank[0]);
    if (typeRank[0].power > 500) chosen.push(typeRank[0]);
    // remaining slots: the top three types scaled by 1/3, 1/2, 1 (and the first minus 20), strongest first
    const fill = desc(typeRank.slice(0, 3).map((t, i) => ({ name: t.name, power: Math.trunc(t.power / (3 - i)) - (i === 0 ? 20 : 0) })), 'power');
    for (let i = 0; chosen.length < 3; i++) chosen.push(fill[i]);
  }

  // effects: the strongest powers in order, each paired with the next type slot
  const effects: Effect[] = [];
  for (let i = 0; i < powers.length && effects.length < 3; i++) {
    const lvl = level(chosen[effects.length].power);
    if (powers[i].power <= 0 || lvl === 0) break;
    effects.push({ power: powers[i].name, type: powers[i].name === 'Egg' ? '' : chosen[effects.length].name, level: lvl });
  }

  const out: Result = { stars: quality + 1, effects, tastes, powers, types: typeRank, players, herba, problems };

  // an exact match for an official sandwich (with the top bread) uses that sandwich's fixed effects
  const names = [...fills.map((f) => f.ing.name), ...conds.map((c) => c.name)];
  if (b.bread) {
    for (const p of data.presets) {
      if (!p.effects.length) continue;
      if (!sameMultiset(names, [...p.fillings, ...p.condiments])) continue;
      const defaults = p.fillings.map((n) => fMap.get(n)?.pieces ?? 1);
      if (!sameMultiset(fills.map((f) => String(f.pieces)), defaults.map(String))) continue;
      out.preset = p.name;
      out.effects = p.effects.map(([power, type, lvl]) => ({ power: Object.keys(POWER_FULL).find((k) => POWER_FULL[k] === power) ?? power, type, level: lvl }));
      break;
    }
  }
  return out;
}

/** Recipe text, in the same format the Pokémon Sandwich Simulator uses so recipes can move between the two: "Bread_Onion-3,Rice-1_Salt,Pepper". */
export function toRecipe(b: Build): string {
  return `${b.bread ? 'Bread_' : ''}${b.fillings.map((f) => `${f.name}-${f.pieces}`).join(',')}_${b.condiments.join(',')}`;
}
export function parseRecipe(text: string, data: SandwichData): Build | null {
  const parts = text.trim().split('_');
  if (parts.length !== 2 && parts.length !== 3) return null;
  const bread = parts.length === 3;
  const fStr = parts[bread ? 1 : 0], cStr = parts[bread ? 2 : 1];
  const fMap = new Map(data.fillings.map((f) => [f.name, f]));
  const cNames = new Set(data.condiments.map((c) => c.name));
  const fillings: FillingPick[] = [];
  for (const tok of fStr.split(',').filter(Boolean)) {
    const [raw, n] = tok.split('-');
    const name = raw === 'Egg' ? 'Sliced Egg' : raw; // older simulator links
    const ing = fMap.get(name);
    if (!ing) return null;
    const max = ing.pieces ?? 1;
    const parsed = Number.parseInt(n, 10);
    // 0 is allowed: a filling can be on the sandwich with every piece dropped
    const pieces = Number.isNaN(parsed) ? max : Math.min(max, Math.max(0, parsed));
    fillings.push({ name, pieces });
  }
  const condiments = cStr.split(',').filter(Boolean);
  if (condiments.some((c) => !cNames.has(c))) return null;
  return { fillings, condiments, bread };
}
