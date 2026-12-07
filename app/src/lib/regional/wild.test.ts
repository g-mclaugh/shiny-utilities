import { describe, expect, it } from 'vitest';
import { collapseTimes, findSpecies, matchMons, placesOf, withSpawns, levelText, rateText, type RegionalData } from './wild';

const data: RegionalData = {
  game: 'bdsp', versions: ['bd', 'sp'], source: { name: 's', url: 'u' },
  methods: ['Grass', 'Surfing'],
  mons: [[396, 'Starly', '396.png'], [434, 'Stunky', '434.png'], [431, 'Glameow', '431.png'], [29, 'Nidoran♀', '29.png'], [422, 'Shellos (East Sea)', '422-east.png']],
  locs: [
    { id: 'route201', name: 'Route 201', kind: 'route', parts: [{ name: '', groups: [{ m: 0, rows: [[0, 50, 2, 3, 0]] }] }] },
    { id: 'route206', name: 'Route 206', kind: 'route', parts: [{ name: '', groups: [{ m: 0, rows: [[1, 25, 14, 16, 1], [2, 25, 14, 16, 2]] }, { m: 1, rows: [[4, 10, 20, 30, 0]] }] }] },
    { id: 'jubilife', name: 'Jubilife City', kind: 'town', parts: [] }
  ]
};

describe('regional wild', () => {
  it('matches names by prefix, ignoring case and symbols, and dex numbers', () => {
    expect(matchMons(data, 'star')).toEqual([0]);
    expect(matchMons(data, 'nidoran')).toEqual([3]);
    expect(matchMons(data, '422')).toEqual([4]);
    expect(matchMons(data, '  ')).toEqual([]);
  });
  it('finds every place a species spawns and respects the version pick', () => {
    expect(findSpecies(data, 'stunky', 'both')[0].hits.map((h) => h.place.id)).toEqual(['route206']);
    expect(findSpecies(data, 'stunky', 'sp')).toEqual([]);
    const f = findSpecies(data, 'shellos', 'both');
    expect(f[0].hits[0]).toMatchObject({ method: 'Surfing', rate: 10, lo: 20, hi: 30 });
    expect([...placesOf(findSpecies(data, 's', 'both'))].sort()).toEqual(['route201', 'route206']);
  });
  it('lists only places with spawns', () => {
    expect(withSpawns(data, 'both').map((l) => l.id)).toEqual(['route201', 'route206']);
  });
  it('formats levels and rates', () => {
    expect(levelText(3, 3)).toBe('3');
    expect(levelText(2, 5)).toBe('2–5');
    expect(rateText(null)).toBe('—');
    expect(rateText(12.5)).toBe('12.5%');
  });
});

describe('collapseTimes', () => {
  const place = data.locs[0];
  const h = (method: string, rate: number) => ({ place, part: '', method, rate, lo: 2, hi: 3, v: 0 });
  it('merges the same spawn across times', () => {
    expect(collapseTimes([h('Grass · morning', 10), h('Grass · day', 10), h('Grass · night', 10)]).map((x) => x.method)).toEqual(['Grass']);
    expect(collapseTimes([h('Grass · morning', 10), h('Grass · night', 10), h('Grass · day', 20)]).map((x) => x.method)).toEqual(['Grass · morning / night', 'Grass · day']);
    expect(collapseTimes([h('Surfing', 5)]).map((x) => x.method)).toEqual(['Surfing']);
  });
});
