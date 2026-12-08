import type { SchematicSpec, SchemPlace } from './schematic';

const town = (id: string, name: string, x: number, y: number, lab: SchemPlace['lab'] = 's'): SchemPlace => ({ id, name, kind: 'town', at: [x, y], lab });
const place = (id: string, name: string, x: number, y: number, lab: SchemPlace['lab'] = 's'): SchemPlace => ({ id, name, kind: 'place', at: [x, y], lab });
/** a second entrance of a cave: drawn, not named, not clickable */
const gate = (id: string, name: string, x: number, y: number): SchemPlace => ({ id, name, kind: 'place', at: [x, y], nolab: true });
/** a road or sea lane piece with no number of its own */
const bit = (id: string, name: string, kind: 'route' | 'sea', ...line: [number, number][]): SchemPlace => ({ id, name, kind, line, short: '' });
const route = (n: number, ...line: [number, number][]): SchemPlace => ({ id: `route${n}`, name: `Route ${n}`, kind: 'route', line });
/** the same road with its number put at `at` (the middle of the line is taken by a marker) */
const numbered = (p: SchemPlace, at: [number, number]): SchemPlace => ({ ...p, numAt: at });
const sea = (n: number, ...line: [number, number][]): SchemPlace => ({ id: `route${n}`, name: `Route ${n}`, kind: 'sea', line });

/**
 * Johto (left) and Kanto (right) as in Gold / Silver / Crystal and HeartGold / SoulSilver, laid out after the official Game Boy
 * Johto + Kanto town map (every town, cave, road and sea lane at its position there, read off the map and redrawn, no copied art). Ids are PokeAPI location names without the region prefix and punctuation.
 */
/**
 * Positions are the official map's pixels divided by 10. Places the official map does not draw (marked "guess") are put where
 * the game has them: near their town or road.
 */
const JOHTO: SchemPlace[] = [
  route(29, [72.4, 70.6], [92.8, 70.6]),
  route(30, [72.4, 47.1], [72.4, 70.6]),
  route(31, [58.9, 47.1], [72.4, 47.1]),
  route(32, [58.9, 47.1], [58.9, 86.1]),
  route(33, [44.9, 86.3], [58.9, 86.3]),
  route(34, [36.9, 67], [36.9, 86.1]),
  route(35, [36.9, 47.1], [36.9, 67]),
  route(36, [36.9, 47.1], [58.9, 47.1]),
  route(37, [46.2, 30], [46.2, 47.1]),
  route(38, [46.2, 30], [22.2, 30]),
  route(39, [22.2, 30], [22.2, 49.4]),
  sea(40, [22.2, 49.4], [18.1, 49.4], [18.1, 67]),
  sea(41, [18.1, 67], [5.2, 67]),
  numbered(route(42, [46.2, 30], [65.9, 30]), [61, 30]),
  numbered(route(43, [65.9, 30], [65.9, 10]), [65.9, 15.5]),
  route(44, [65.9, 30], [88.9, 30]),
  route(45, [88.9, 30], [88.9, 58.9], [82.6, 58.9]),
  route(46, [82.6, 57.7], [82.6, 70.6]),
  route(47, [5.2, 67], [5.2, 57.8]),
  route(48, [5.2, 57.8], [5.2, 28]),
  route(27, [105, 70.6], [121.7, 70.6]),
  bit('route27sea', 'Route 27 (sea)', 'sea', [92.8, 70.6], [105, 70.6]),
  route(26, [121.7, 51.2], [121.7, 70.6]),
  route(28, [104.8, 51.2], [121.7, 51.2]),
  bit('ilexroad', 'Ilex Forest road', 'route', [36.9, 86.1], [44.9, 86.3]),
  town('newbarktown', 'New Bark Town', 92.8, 70.6, 'se'),
  town('cherrygrovecity', 'Cherrygrove City', 72.4, 70.6, 's'),
  town('violetcity', 'Violet City', 58.9, 47.1, 's'),
  town('azaleatown', 'Azalea Town', 44.9, 86.3, 'n'),
  town('goldenrodcity', 'Goldenrod City', 36.9, 67, 's'),
  town('ecruteakcity', 'Ecruteak City', 46.2, 30, 'nw'),
  town('olivinecity', 'Olivine City', 22.2, 49.4, 'n'),
  town('cianwoodcity', 'Cianwood City', 5.2, 67, 's'),
  town('mahoganytown', 'Mahogany Town', 65.9, 30, 'n'),
  town('blackthorncity', 'Blackthorn City', 88.9, 30, 'ne'),
  place('sprouttower', 'Sprout Tower', 64, 41.5, 'n'), // guess: inside Violet City
  place('darkcave', 'Dark Cave', 88.9, 38.9, 'se'),
  gate('darkcave-w', 'Dark Cave (Route 31 side)', 72.4, 47.1),
  gate('darkcave-s', 'Dark Cave (Route 46 side)', 82.6, 57.7),
  place('ruinsofalph', 'Ruins of Alph', 52.4, 56.4, 's'),
  place('unioncave', 'Union Cave', 58.9, 86.1, 's'),
  place('slowpokewell', 'Slowpoke Well', 44.9, 94.4, 's'), // guess: by Azalea Town
  place('ilexforest', 'Ilex Forest', 36.9, 86.1, 's'),
  place('nationalpark', 'National Park', 36.9, 47.1, 's'),
  place('burnedtower', 'Burned Tower', 33, 19, 'w'), // guess: inside Ecruteak City
  place('belltower', 'Bell Tower', 46, 18, 'n'), // guess: inside Ecruteak City
  place('whirlislands', 'Whirl Islands', 18.1, 67, 'n'),
  place('mtmortar', 'Mt. Mortar', 56.1, 30, 's'),
  place('lakeofrage', 'Lake of Rage', 65.9, 10, 'n'),
  place('teamrockethq', 'Team Rocket HQ', 62, 22, 'w'), // guess: under Mahogany Town
  place('icepath', 'Ice Path', 81.4, 30, 's'),
  place('dragonsden', "Dragon's Den", 98, 17, 's'), // guess: by Blackthorn City
  place('tohjofalls', 'Tohjo Falls', 105, 70.6, 'n'),
  place('safarizone', 'Safari Zone', 5.2, 17, 'n'), // guess (HeartGold / SoulSilver only)
  place('safarizonegate', 'Safari Zone Gate', 5.2, 28, 'n'), // guess
  place('embeddedtower', 'Embedded Tower', 13.3, 80, 's'), // guess
  place('sinjohruins', 'Sinjoh Ruins', 84.4, 13.3, 's'), // guess
  place('mtsilver', 'Mt. Silver', 104.8, 51.2, 's')
];

/** Kanto in the same coordinates (x 122-206), shared by the Johto + Kanto map and FireRed / LeafGreen. */
export const KANTO: SchemPlace[] = [
  route(22, [140.8, 51.2], [121.7, 51.2]),
  route(23, [121.7, 51.2], [121.7, 16.1]),
  route(1, [140.8, 72], [140.8, 51.2]),
  numbered(route(2, [140.8, 51.2], [140.8, 20.6]), [140.8, 44.5]),
  route(3, [140.8, 20.6], [160, 20.6]),
  route(4, [160, 20.6], [178.6, 20.6]),
  route(24, [178.6, 20.6], [178.6, 5.3]),
  route(25, [178.6, 5.3], [196.1, 5.3]),
  route(5, [178.6, 20.6], [178.6, 39.4]),
  route(6, [178.6, 39.4], [178.6, 55]),
  route(9, [178.6, 20.6], [202.2, 20.6]),
  route(10, [202.2, 20.6], [202.2, 39.4]),
  route(8, [178.6, 39.4], [202.2, 39.4]),
  route(7, [161.4, 39.4], [178.6, 39.4]),
  numbered(route(16, [161.4, 39.4], [153.3, 39.4]), [154.6, 39.4]),
  route(17, [153.3, 39.4], [153.3, 80.2]),
  route(18, [153.3, 80.2], [172.8, 80.2]),
  route(11, [178.6, 55], [202.2, 54.9]),
  route(12, [202.2, 39.4], [202.2, 69.4]),
  route(13, [202.2, 69.4], [190, 69.4]),
  route(14, [190, 69.4], [190, 80.2]),
  route(15, [190, 80.2], [172.8, 80.2]),
  sea(19, [172.8, 80.2], [172.8, 90.6], [156.7, 90.6]),
  sea(20, [156.7, 90.6], [140.8, 90.6]),
  sea(21, [140.8, 72], [140.8, 90.6]),
  town('pallettown', 'Pallet Town', 140.8, 72, 's'),
  town('viridiancity', 'Viridian City', 140.8, 51.2, 'se'),
  town('pewtercity', 'Pewter City', 140.8, 20.6, 'n'),
  town('ceruleancity', 'Cerulean City', 178.6, 20.6, 'sw'),
  town('saffroncity', 'Saffron City', 178.6, 39.4, 'n'),
  town('vermilioncity', 'Vermilion City', 178.6, 55, 'n'),
  town('lavendertown', 'Lavender Town', 202.2, 39.4, 'e'),
  town('celadoncity', 'Celadon City', 161.4, 39.4, 's'),
  town('fuchsiacity', 'Fuchsia City', 172.8, 80.2, 'n'),
  town('cinnabarisland', 'Cinnabar Island', 140.8, 90.6, 'sw'),
  town('indigoplateau', 'Indigo Plateau', 121.7, 16.1, 'n'),
  place('viridianforest', 'Viridian Forest', 140.8, 37.4, 'n'),
  place('mtmoon', 'Mt. Moon', 160, 20.6, 'n'),
  place('ceruleancave', 'Cerulean Cave', 185.6, 13.3, 'se'), // guess: across the river from Cerulean City
  place('rocktunnel', 'Rock Tunnel', 202.2, 20.6, 'e'),
  place('powerplant', 'Power Plant', 205.3, 26.4, 'se'),
  place('diglettscave', "Diglett's Cave", 185.6, 54.9, 's'),
  gate('diglettscave-n', "Diglett's Cave (Route 2 side)", 140.8, 28.4),
  place('seafoamislands', 'Seafoam Islands', 156.7, 90.6, 's'),
  place('victoryroad1', 'Victory Road', 121.7, 30.2, 'w')
];

/** room on the left for the long English names of the western towns */
const OX = 9;
const nudge = <T extends [number, number]>(p: T): T => [p[0] + OX, p[1]] as T;
const moved = (p: SchemPlace): SchemPlace => ({ ...p, at: p.at && nudge(p.at), line: p.line?.map(nudge) });

export const JOHTO_KANTO: SchematicSpec = {
  name: 'Johto and Kanto region map',
  w: 244, h: 104, roadW: 1.6, laneW: 1.7, landR: 6, closeR: 9, laneOverLand: true,
  decor: {
    labels: [{ at: nudge([45, 7.2]), text: 'JOHTO' }, { at: nudge([163.3, 7.2]), text: 'KANTO' }],
    links: ([[[72.4, 47.1], [82.6, 47.1], [82.6, 38.9], [88.9, 38.9]], [[82.6, 47.1], [82.6, 57.7]], [[142.8, 29.8], [176.7, 49.1], [185.6, 54.9]]] as [number, number][][]).map((l) => l.map(nudge))
  },
  places: [...JOHTO, ...KANTO].map(moved)
};
