import { describe, expect, it } from 'vitest';
import { groupAreas, routeNumber } from './areaOrder';

const n = (names: string[]) => names.map((name) => ({ id: name, name }));

describe('routeNumber', () => {
  it('reads route numbers', () => {
    expect(routeNumber('Route 10')).toBe(10);
    expect(routeNumber('Route 212 (North)')).toBe(212);
    expect(routeNumber('Victory Road')).toBeNull();
    expect(routeNumber('Router')).toBeNull();
  });
});

describe('groupAreas', () => {
  it('puts routes first, sorted by number, then other places alphabetically', () => {
    const g = groupAreas(n(['Route 1', 'Route 10', 'Mt. Moon', 'Route 2', "Diglett's Cave", 'Route 9', 'Viridian Forest']));
    expect(g.map((x) => x.label)).toEqual(['Routes', 'Places']);
    expect(g[0].items.map((x) => x.name)).toEqual(['Route 1', 'Route 2', 'Route 9', 'Route 10']);
    expect(g[1].items.map((x) => x.name)).toEqual(["Diglett's Cave", 'Mt. Moon', 'Viridian Forest']);
  });
  it('gives Wild Zones their own numbered section', () => {
    const g = groupAreas(n(['Wild Zone 10', 'Bleu District', 'Wild Zone 2', 'Wild Zone 1']));
    expect(g.map((x) => x.label)).toEqual(['Wild Zones', 'Places']);
    expect(g[0].items.map((x) => x.name)).toEqual(['Wild Zone 1', 'Wild Zone 2', 'Wild Zone 10']);
  });
  it('leaves lists without routes alone', () => {
    const items = n(['Zeta', 'Alpha']);
    expect(groupAreas(items)).toEqual([{ label: null, items }]);
  });
  it('does not change the input array', () => {
    const items = n(['Route 2', 'Route 1']);
    groupAreas(items);
    expect(items.map((x) => x.name)).toEqual(['Route 2', 'Route 1']);
  });
});
