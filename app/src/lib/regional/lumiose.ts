import type { SchematicSpec, SchemPlace } from './schematic';

const zone = (n: number, x: number, y: number): SchemPlace => ({ id: `wildzone${n}`, name: `Wild Zone ${n}`, kind: 'place', at: [x, y], badge: String(n), lab: 's' });

/**
 * Lumiose City in Legends: Z-A. Wild Zone positions are the zone markers of Serebii's interactive map (game coordinates
 * 0-4096 scaled to 144). Districts, the sewers and Hyperspace are list-only: Serebii's pages do not say where in the city their spawns are.
 */
export const LUMIOSE: SchematicSpec = {
  name: 'Lumiose City map',
  w: 144, h: 144, city: true,
  decor: {
    circles: [{ c: [72, 72], r: 69, cls: 'wall' }, { c: [72, 72], r: 46 }, { c: [72, 72], r: 22 }, { c: [72, 72], r: 3, cls: 'ring' }],
    labels: [{ at: [72, 67], text: 'PRISM TOWER' }]
  },
  places: [
    zone(1, 83.4, 134.4),
    zone(2, 90.4, 96.6),
    zone(3, 72.0, 38.7),
    zone(4, 82.3, 19.8),
    zone(5, 60.3, 86.9),
    zone(6, 133.5, 75.9),
    zone(7, 41.3, 62.2),
    zone(8, 103.9, 60.9),
    zone(9, 17.0, 82.7),
    zone(10, 20.7, 95.9),
    zone(11, 120.0, 86.8),
    zone(12, 61.0, 119.4),
    zone(13, 57.2, 8.9),
    zone(14, 13.2, 62.2),
    zone(15, 117.8, 24.9),
    zone(16, 52.2, 99.1),
    zone(17, 111.7, 112.8),
    zone(18, 27.8, 23.2),
    zone(19, 118.1, 44.2),
    zone(20, 72.0, 79.0),
  ]
};
