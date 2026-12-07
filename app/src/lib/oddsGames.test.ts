import { describe, it, expect } from 'vitest';
import { oddsFor } from './odds';
import { GAME_ODDS, GAME_ERAS, gameOdds, resolveOdds, applicable } from './oddsGames';

/** "1 in N" for a game, method, level and boosts. */
const one = (game: string, o: Parameters<typeof applicable>[0] = {}) => oddsFor(applicable(o, game)).one;
const at = (game: string, o: Parameters<typeof applicable>[0] = {}) => 1 / oddsFor(applicable(o, game)).p;

describe('game list', () => {
  it('covers every main series generation, the spin-offs with shinies and a custom option', () => {
    const ids = GAME_ODDS.map((g) => g.id);
    for (const id of ['gsc', 'rse', 'frlg', 'colxd', 'dppt', 'hgss', 'bw', 'b2w2', 'xy', 'oras', 'sm', 'usum', 'lgpe', 'swsh', 'bdsp', 'pla', 'sv', 'plza', 'go', 'other']) expect(ids).toContain(id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(GAME_ERAS[0].era).toBe('Generation 9');
  });
  it('every method has a unique id within its game', () => {
    for (const g of GAME_ODDS) expect(new Set(g.methods.map((m) => m.id)).size).toBe(g.methods.length);
  });
  it('lists the union of method boosts', () => {
    expect(gameOdds('sv').boosts).toEqual(expect.arrayContaining(['charm', 'masuda', 'sparkling', 'outbreak']));
    expect(gameOdds('rse').boosts).toEqual([]);
  });
});

describe('base rates', () => {
  it('is 1 in 8192 up to Generation 5 and 1 in 4096 after', () => {
    for (const g of ['gsc', 'rse', 'frlg', 'colxd', 'dppt', 'hgss', 'bw', 'b2w2']) expect(one(g)).toBe(8192);
    for (const g of ['xy', 'oras', 'sm', 'usum', 'lgpe', 'swsh', 'bdsp', 'pla', 'sv', 'plza']) expect(one(g)).toBe(4096);
  });
});

describe('eggs (Bulbapedia)', () => {
  it('Masuda is 5 rolls in Gen 4 and 6 from Gen 5', () => {
    expect(at('dppt', { method: 'egg', masuda: true })).toBeCloseTo(1638.8, 0);
    expect(at('bw', { method: 'egg', masuda: true })).toBeCloseTo(1365.8, 0);
    expect(one('b2w2', { method: 'egg', masuda: true, charm: true })).toBe(1024);
    expect(one('sv', { method: 'egg', masuda: true, charm: true })).toBe(512);
  });
  it('Gen 2 shiny parent and the Crystal Odd Egg are fixed', () => {
    expect(one('gsc', { method: 'shiny-parent' })).toBe(64);
    expect(oddsFor(applicable({ method: 'odd-egg' }, 'gsc')).p).toBeCloseTo(0.14);
  });
  it('the BDSP Shiny Charm only counts for eggs', () => {
    expect(one('bdsp', { charm: true })).toBe(4096);
    expect(one('bdsp', { method: 'egg', charm: true })).toBe(1366);
  });
});

describe('Generation 4-6 methods', () => {
  it('DPPt Poké Radar reaches 1 in ~200 per patch at 40', () => {
    const r = gameOdds('dppt').methods.find((m) => m.id === 'radar')!;
    expect(one('dppt', { method: 'radar', level: r.levels!.length - 1 })).toBe(200);
    expect(one('dppt', { method: 'radar', level: 0 })).toBe(8192);
  });
  it('BDSP Poké Radar caps at 1 in 99 and ignores the charm', () => {
    const r = gameOdds('bdsp').methods.find((m) => m.id === 'radar')!;
    expect(one('bdsp', { method: 'radar', level: r.levels!.length - 1, charm: true })).toBe(99);
  });
  it('chain fishing at 20 is 41 rolls (1 in ~100)', () => {
    // 41 independent rolls compound to 1 in 100.39; the usual "1 in 99.9" quote is just 4096 / 41
    expect(at('xy', { method: 'fishing', level: 4 })).toBeCloseTo(100.39, 1);
  });
  it('Friend Safari is 5 rolls (1 in 819)', () => {
    expect(at('xy', { method: 'safari' })).toBeCloseTo(819.6, 1);
  });
  it('Hordes check five Pokémon', () => {
    expect(one('xy', { method: 'horde' })).toBe(820);
  });
  it('DexNav adds a search-level chance on top of the normal roll', () => {
    expect(one('oras', { method: 'dexnav', level: 0 })).toBe(4096);
    const top = oddsFor(applicable({ method: 'dexnav', level: 16 }, 'oras')).p;
    expect(top).toBeGreaterThan(0.0016);
    expect(top).toBeLessThan(0.003);
    expect(oddsFor(applicable({ method: 'dexnav', level: 16, charm: true }, 'oras')).p).toBeGreaterThan(top);
  });
});

describe('Generation 7 methods (Bulbapedia tables)', () => {
  it('SOS chains', () => {
    expect(at('sm', { method: 'sos', level: 1 })).toBeCloseTo(819.6, 1);
    expect(at('sm', { method: 'sos', level: 3 })).toBeCloseTo(315.54, 1);
    expect(at('usum', { method: 'sos', level: 3, charm: true })).toBeCloseTo(273.53, 1);
  });
  it("Let's Go catch combo and Lure", () => {
    expect(at('lgpe', { method: 'combo', level: 1 })).toBeCloseTo(1024.38, 1);
    expect(at('lgpe', { method: 'combo', level: 3, lure: true, charm: true })).toBeCloseTo(273.53, 1);
    expect(at('lgpe', { lure: true })).toBeCloseTo(2048.25, 1);
  });
  it('Ultra Wormholes force up to 36%', () => {
    const w = gameOdds('usum').methods.find((m) => m.id === 'wormhole')!;
    expect(w.levels).toHaveLength(1 + 10 + 10 + 9);
    expect(oddsFor(applicable({ method: 'wormhole', level: w.levels!.length - 1 }, 'usum')).p).toBeCloseTo(0.36, 3);
  });
});

describe('Generation 8 and 9', () => {
  it('Sword/Shield Number Battled only boosts Brilliant Pokémon', () => {
    const p = oddsFor(applicable({ method: 'battled', level: 6 }, 'swsh')).p;
    expect(p).toBeCloseTo(0.03 * (1 - Math.pow(1 - 1 / 4096, 7)) + 0.97 / 4096, 8);
    expect(1 / p).toBeGreaterThan(3000);
  });
  it('Dynamax Adventures: 1 in 300, or 1 in 100 with the charm', () => {
    expect(one('swsh', { method: 'dynamax' })).toBe(300);
    expect(one('swsh', { method: 'dynamax', charm: true })).toBe(100);
    expect(one('swsh', { method: 'raid', charm: true })).toBe(4096);
  });
  it('Legends: Arceus outbreaks with charm and perfect research', () => {
    expect(at('pla', { method: 'outbreak', charm: true, research: 2 })).toBeCloseTo(128.49, 1);
    expect(at('pla', { method: 'mmo', charm: true, research: 2 })).toBeCloseTo(216.05, 1);
    expect(at('pla', { charm: true, research: 1 })).toBeCloseTo(819.6, 1);
  });
  it('Scarlet/Violet tera raids ignore the charm', () => {
    expect(one('sv', { method: 'tera', charm: true })).toBe(4103);
  });
  it('Legends: Z-A charm is +3 and donuts only count in Hyperspace', () => {
    expect(at('plza', { charm: true })).toBeCloseTo(1024.38, 1);
    expect(at('plza', { charm: true, donut: 3 })).toBeCloseTo(1024.38, 1);
    expect(at('plza', { method: 'hyperspace', charm: true, donut: 3 })).toBeCloseTo(585.57, 1);
    expect(one('plza', { method: 'fossil', charm: true })).toBe(4096);
  });
  it('Pokémon GO uses fixed estimates', () => {
    expect(one('go')).toBe(512);
    expect(one('go', { method: 'community-day-featured' })).toBe(25);
    expect(gameOdds('go').estimate).toBe(true);
  });
});

describe('explanations', () => {
  it('lists what adds up', () => {
    expect(resolveOdds({ method: 'sos', level: 3, charm: true }, 'sm').parts).toEqual(['1 base', '2 Shiny Charm', '12 SOS chaining']);
    expect(resolveOdds({ method: 'dynamax', charm: true }, 'swsh').parts).toEqual(['fixed rate with the Shiny Charm']);
  });
});
