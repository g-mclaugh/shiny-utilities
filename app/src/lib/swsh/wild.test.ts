import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { findSpawns, spawnsOf, sectionsFor, weatherLabel, byRateThenLevel, inGame, weatherOk, hasWeather, type WildData, type WEntry } from './wild';
import { WILD_ZONES } from './zones';

const root = new URL('../../../../', import.meta.url);
const data = JSON.parse(readFileSync(new URL('data/swsh_wild.json', root), 'utf8')) as WildData;
const loc = (id: string) => data.locations.find((l) => l.id === id)!;

describe('wild spawn data', () => {
  it('has every Wild Area zone the map draws', () => {
    const ids = new Set(data.locations.filter((l) => l.region === 'galar').map((l) => l.id));
    for (const z of WILD_ZONES) expect(ids.has(z.id), z.id).toBe(true);
  });
  it('uses valid weather and method indexes, and every species has a sprite', () => {
    for (const l of data.locations) for (const g of l.g) {
      expect(data.weathers[g.w]).toBeTruthy();
      expect(data.methods[g.m]).toBeTruthy();
      expect(l.areas[g.a]).not.toBeUndefined();
      for (const e of g.e) { expect(data.mons[e[0]], e[0]).toBeTruthy(); expect(e[2]).toBeLessThanOrEqual(e[3]); }
    }
    for (const m of Object.values(data.mons)) {
      expect(existsSync(new URL(`assets/sprites/home/shiny/${m.file}`, root)), `shiny ${m.file}`).toBe(true);
      expect(existsSync(new URL(`assets/sprites/home/normal/${m.file}`, root)), `normal ${m.file}`).toBe(true);
    }
  });
  it('has random spawn tables that add up to about 100% in each game', () => {
    const known = new Set(['dappled-grove', 'courageous-cavern', 'soothing-wetlands', 'training-lowlands']); // sums Serebii itself gets wrong
    for (const l of data.locations) for (const g of l.g) for (const v of ['S', 'H'] as const) {
      const es = g.e.filter((e) => inGame(e[4], v === 'S' ? 'sword' : 'shield'));
      if (!es.length || es.some((e) => e[1] === null)) continue;
      const sum = es.reduce((a, e) => a + (e[1] ?? 0), 0);
      if (!known.has(l.id)) expect(sum, `${l.id} ${data.methods[g.m]} ${data.weathers[g.w]} ${v}`).toBeGreaterThan(97);
      if (!known.has(l.id)) expect(sum).toBeLessThan(103);
    }
  });
  it('matches Serebii for Route 1 (Sword, grass)', () => {
    const s = sectionsFor(data, loc('route-1'), 'sword', null).find((x) => x.method === 'Random in Grass')!;
    expect(s.entries.map((e) => [data.mons[e[0]].n, e[1]])).toEqual([['Skwovet', 40], ['Blipbug', 30], ['Caterpie', 15], ['Grubbin', 10], ['Hoothoot', 5]]);
    expect(s.entries[0].slice(2, 4)).toEqual([2, 5]);
  });
  it('knows version differences (Rolling Fields rain grass: Lotad in Shield, Nuzleaf in Sword)', () => {
    const names = (g: 'sword' | 'shield') => sectionsFor(data, loc('rolling-fields'), g, 3).filter((s) => s.method === 'Random in Grass').flatMap((s) => s.entries.map((e) => data.mons[e[0]].n));
    expect(names('sword')).toContain('Nuzleaf'); expect(names('sword')).not.toContain('Lotad');
    expect(names('shield')).toContain('Lotad'); expect(names('shield')).not.toContain('Nuzleaf');
  });
});

describe('sorting and weather', () => {
  it('sorts by rate then level, no rate last', () => {
    const e = (r: number | null, lo: number, hi: number): WEntry => ['1', r, lo, hi, 'B'];
    const list = [e(null, 60, 60), e(10, 5, 6), e(30, 3, 4), e(30, 5, 7), e(10, 5, 9)];
    expect(list.sort(byRateThenLevel).map((x) => [x[1], x[3]])).toEqual([[30, 7], [30, 4], [10, 9], [10, 6], [null, 60]]);
  });
  it('lists every table of a search in that order', () => {
    for (const q of ['bunnelby', 'pidove', 'dreepy']) for (const f of findSpawns(data, q, 'both', null)) {
      const rates = f.hits.map((h) => h.rate ?? -1);
      expect(rates).toEqual([...rates].sort((a, b) => b - a));
    }
  });
  it('weather filter keeps all-weather spawns and the chosen weather only', () => {
    expect(weatherOk(0, 3)).toBe(true); expect(weatherOk(3, 3)).toBe(true); expect(weatherOk(2, 3)).toBe(false); expect(weatherOk(2, null)).toBe(true);
    const rain = findSpawns(data, 'wingull', 'both', 3).flatMap((f) => f.hits);
    expect(rain.length).toBeGreaterThan(0);
    for (const h of rain) expect(h.weathers.every((w) => w === 0 || w === 3)).toBe(true);
    const sun = findSpawns(data, 'wingull', 'both', 5).flatMap((f) => f.hits);
    expect(sun.length).toBeLessThan(findSpawns(data, 'wingull', 'both', null).flatMap((f) => f.hits).length);
  });
  it('labels merged weathers', () => {
    const rf = loc('rolling-fields');
    expect(weatherLabel(data, rf, [0])).toBe('All weather');
    expect(weatherLabel(data, rf, [1, 2, 3, 4, 5, 6, 7, 8, 9])).toBe('Any weather');
    expect(weatherLabel(data, rf, [1, 2])).toBe('Normal, Overcast');
    expect(hasWeather(rf)).toBe(true); expect(hasWeather(loc('route-1'))).toBe(false);
  });
  it('filters by game', () => {
    const only = findSpawns(data, 'lotad', 'sword', null).flatMap((f) => f.hits);
    expect(only.every((h) => h.games !== 'H')).toBe(true);
  });
});

describe('spawnsOf', () => {
  it('matches the hits findSpawns lists for the same species', () => {
    const f = findSpawns(data, 'wingull', 'both', null)[0];
    expect(spawnsOf(data, f.key, 'both', null)).toEqual(f.hits);
    expect(f.hits.length).toBeGreaterThan(0);
  });
  it('respects the game filter and is empty for a species with no spawns', () => {
    const f = findSpawns(data, 'jangmo', 'both', null).find((x) => x.mon.n === 'Jangmo-o');
    if (f) for (const h of spawnsOf(data, f.key, 'shield', null)) expect(h.games).not.toBe('S');
    expect(spawnsOf(data, 'no-such-key', 'both', null)).toEqual([]);
  });
});

describe('other forms data', () => {
  const forms = JSON.parse(readFileSync(new URL('data/mon_forms.json', root), 'utf8')) as import('./forms').FormsData;
  it('only lists species that spawn in the wild, with sprites for both versions', () => {
    const dexes = new Set(Object.values(data.mons).map((m) => String(m.d)));
    for (const [d, f] of Object.entries(forms)) {
      expect(dexes.has(d), d).toBe(true);
      expect(f.forms.length).toBeGreaterThan(0);
      for (const x of f.forms) for (const kind of ['normal', 'shiny']) expect(existsSync(new URL(`assets/sprites/home/${kind}/${x.file}`, root)), `${kind} ${x.file}`).toBe(true);
    }
  });
  it('includes known gender and stripe differences but not regional forms', () => {
    expect(forms['678'].forms[0].label).toBe('Female');
    expect(forms['876'].forms[0].label).toBe('Female');
    expect(forms['550'].base).toBe('Red-Striped');
    expect(forms['52']).toBeUndefined();
    expect(forms['263']).toBeUndefined();
  });
  it('has icons for every method and weather', async () => {
    const { methodIcon, weatherIcon } = await import('./forms');
    for (const m of data.methods) expect(methodIcon(m), m).not.toBe('');
    for (let w = 1; w < data.weathers.length; w++) expect(weatherIcon(w), String(w)).not.toBe('');
  });
});
