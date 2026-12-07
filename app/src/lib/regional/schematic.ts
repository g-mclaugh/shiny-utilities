/**
 * Region maps drawn by the site itself (no copied map art): towns are squares, routes are lines, caves and other
 * places are dots. Coordinates are in map units on a w × h canvas, laid out to follow the in-game region map.
 */
export type SchemKind = 'town' | 'route' | 'sea' | 'place';
export interface SchemPlace {
  /** the place id in the game's spawn data; places the data does not know are drawn but not clickable */
  id: string;
  name: string;
  kind: SchemKind;
  /** a town or place */
  at?: [number, number];
  /** a route (land or sea): its line */
  line?: [number, number][];
  /** where the label goes relative to the point: n, s, e, w (towns and places; default s) */
  lab?: 'n' | 's' | 'e' | 'w';
  /** a short label for a route line (default: its number) */
  short?: string;
  /** a place drawn as a bigger numbered dot (e.g. a Wild Zone), with this text inside, always shown */
  badge?: string;
}
/** Shapes drawn under the places for orientation only (city walls, rings, a tower); not clickable. */
export interface Decor { circles?: { c: [number, number]; r: number; cls?: 'wall' | 'ring' | 'water' }[]; labels?: { at: [number, number]; text: string }[] }
export interface SchematicSpec { name: string; w: number; h: number; places: SchemPlace[]; decor?: Decor }

/** Label anchor for a route line: the middle of its longest segment. */
export function lineMid(line: [number, number][]): [number, number] {
  let best = 0, at: [number, number] = line[0];
  for (let i = 1; i < line.length; i++) {
    const [x0, y0] = line[i - 1], [x1, y1] = line[i], len = Math.hypot(x1 - x0, y1 - y0);
    if (len > best) { best = len; at = [(x0 + x1) / 2, (y0 + y1) / 2]; }
  }
  return at;
}

export const routeShort = (p: SchemPlace) => p.short ?? (/^Route\s+(\d+)/.exec(p.name)?.[1] ?? p.name);
export const points = (line: [number, number][]) => line.map(([x, y]) => `${x},${y}`).join(' ');
