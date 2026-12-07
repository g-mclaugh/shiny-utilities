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
  lab?: 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
  /** where the route number goes when the middle of the line is taken by a marker */
  numAt?: [number, number];
  /** a short label for a route line (default: its number) */
  short?: string;
  /** a place drawn as a bigger numbered dot (e.g. a Wild Zone), with this text inside, always shown */
  badge?: string;
  /** the text shown beside the marker when it is shorter than the name (the name is still the tooltip) */
  lbl?: string;
  /** a marker drawn without a name label (e.g. a second entrance of a cave) */
  nolab?: boolean;
}
/** Shapes drawn under the places for orientation only (city walls, rings, a tower); not clickable. */
export interface Decor { /** thin green tunnel links between cave entrances */ links?: [number, number][][]; circles?: { c: [number, number]; r: number; cls?: 'wall' | 'ring' | 'water' }[]; labels?: { at: [number, number]; text: string }[] }
export interface SchematicSpec { name: string; w: number; h: number; /** half-widths of road bands and sea lanes, and how far land reaches from places (map units) */ roadW?: number; laneW?: number; landR?: number; places: SchemPlace[]; decor?: Decor; /** a city map: land everywhere, no sea */ city?: boolean; /** draw sea lanes over the land that grows around places, so every sea route shows */ laneOverLand?: boolean }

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

/**
 * The pixel-art backdrop for a schematic map, in the style of the games' town maps (the Let's Go map):
 * sea, a land mass grown around the towns, routes and places, land routes as road bands, sea routes as water lanes.
 * One pixel per map unit; returned as horizontal runs [x, y, length] per colour class, so the SVG stays small.
 */
export type PixelClass = 'deep' | 'shallow' | 'lane' | 'coast' | 'grass' | 'field' | 'forest' | 'road' | 'roadedge';
export function pixelTerrain(spec: SchematicSpec, landR = spec.city ? 1e9 : spec.landR ?? 6.5): Record<PixelClass, [number, number, number][]> {
  const segs = (kind: 'route' | 'sea') => spec.places.filter((p) => p.kind === kind && p.line).flatMap((p) => p.line!.slice(1).map((b, i) => [p.line![i], b] as const));
  const land = segs('route'), sea = segs('sea');
  const pts = spec.places.filter((p) => p.at).map((p) => p.at!);
  const dSeg = (x: number, y: number, [[ax, ay], [bx, by]]: readonly [[number, number], [number, number]]) => {
    const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy;
    const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / l2)) : 0;
    return Math.hypot(x - ax - t * vx, y - ay - t * vy);
  };
  // a cheap fixed hash for terrain texture, so the same map always looks the same
  const hash = (x: number, y: number) => { const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return h - Math.floor(h); };
  const rw = spec.roadW ?? 1, lw = spec.laneW ?? 1;
  const out = { deep: [], shallow: [], lane: [], coast: [], grass: [], field: [], forest: [], road: [], roadedge: [] } as Record<PixelClass, [number, number, number][]>;
  for (let y = 0; y < spec.h; y++) {
    let run: PixelClass | null = null, start = 0;
    const flush = (x: number) => { if (run) out[run].push([start, y, x - start]); };
    for (let x = 0; x < spec.w; x++) {
      const cx = x + 0.5, cy = y + 0.5;
      let dRoad = Infinity, dPt = Infinity, dLane = Infinity;
      for (const s of land) dRoad = Math.min(dRoad, dSeg(cx, cy, s));
      for (const p of pts) dPt = Math.min(dPt, Math.hypot(cx - p[0], cy - p[1]));
      for (const s of sea) dLane = Math.min(dLane, dSeg(cx, cy, s));
      const dLand = Math.min(dRoad, dPt);
      // wobble the coast a little so it reads as a coastline, not a stroke
      const r = landR + (hash(Math.floor(x / 3), Math.floor(y / 3)) - 0.5) * 2.2;
      let c: PixelClass;
      if (dRoad <= rw) c = 'road';
      else if (dRoad <= rw + 0.6) c = 'roadedge';
      else if (spec.laneOverLand && dLane <= lw) c = 'lane';
      else if (dLand <= r) {
        const n = hash(Math.floor(x / 5), Math.floor(y / 4));
        c = dLand > r - 0.8 ? 'coast' : dLand > 3.5 && n > 0.62 ? 'forest' : dLand < 2.6 ? 'field' : 'grass';
      } else if (dLane <= lw) c = 'lane';
      else c = dLand <= r + 2 ? 'shallow' : 'deep';
      if (c !== run) { flush(x); run = c; start = x; }
    }
    flush(spec.w);
  }
  return out;
}
