import type { SchematicSpec, SchemPlace } from './schematic';

/** pixels of the Unova world map (1280 x 840) -> map units */
const P = (x: number, y: number): [number, number] => [Math.round((x / 6.5 + 9) * 10) / 10, Math.round((y / 6.5) * 10) / 10];
const town = (id: string, name: string, x: number, y: number): SchemPlace => ({ id, name, kind: 'town', at: P(x, y), lab: LAB[id] ?? 's' });
const place = (id: string, name: string, x: number, y: number, guess = false): SchemPlace => ({ id, name, kind: 'place', at: P(x, y), lab: LAB[id] ?? 's' });
const route = (n: number, ...line: [number, number][]): SchemPlace => ({ id: `route${n}`, name: `Route ${n}`, kind: 'route', line: line.map(([x, y]) => P(x, y)) });
const sea = (n: number, ...line: [number, number][]): SchemPlace => ({ id: `route${n}`, name: `Route ${n}`, kind: 'sea', line: line.map(([x, y]) => P(x, y)) });
const bit = (id: string, name: string, ...line: [number, number][]): SchemPlace => ({ id, name, kind: 'route', line: line.map(([x, y]) => P(x, y)), short: '' });
const numbered = (p: SchemPlace, x: number, y: number): SchemPlace => ({ ...p, numAt: P(x, y) });

/** label sides, chosen so no label overlaps a marker, a road number, another label or the border (see labels.test.ts) */
const LAB: Record<string, SchemPlace['lab']> = {
  blackcity: 's', nuvematown: 's', accumulatown: 'se', striatoncity: 's', nacrenecity: 'nw', casteliacity: 'w', nimbasacity: 'nw', driftveilcity: 'sw', mistraltoncity: 'nw', icirruscity: 'nw', opelucidcity: 'nw', lacunosatown: 'n', undellatown: 'nw', pokemonleague: 'nw', aspertiacity: 's', floccesytown: 'sw', virbankcity: 'w', humilaucity: 's', lentimastown: 'e', dreamyard: 'n', wellspringcave: 'n', pinwheelforest: 'w', libertygarden: 's', casteliasewers: 'w', reliccastle: 'sw', desertresort: 'ne', relicpassage: 'sw', driftveildrawbridge: 's', coldstorage: 'sw', claytunnel: 'w', rockymountainroom: 's', ironroom: 'e', glacierroom: 'n', undergroundruins: 'se', chargestonecave: 'w', mistraltoncave: 'e', guidancechamber: 'se', celestialtower: 'n', twistmountain: 'e', dragonspiraltower: 'n', mooroficirrus: 'n', challengerscave: 'se', victoryroad: 'se', victoryroad2: 'w', nscastle: 'ne', trialchamber: 'n', villagebridge: 's', giantchasm: 'e', abundantshrine: 'n', undellabay: 'n', marvelousbridge: 'n', lostlornforest: 'n', p2laboratory: 'w', naturesanctuary: 'n', floccesyranch: 'nw', virbankcomplex: 's', reversalmountain: 's', strangehouse: 'w', seasidecave: 'sw'
};

/**
 * Unova as in Black / White and Black 2 / White 2 (both games' places on one map). Every town, road and site sits where it does
 * on the Black/White Unova world map (positions read off it, redrawn here). Places that map does not show (the Black 2 / White 2
 * towns and several caves) are put near where the game has them. Ids are PokeAPI location names without punctuation.
 */
export const UNOVA: SchematicSpec = {
  name: 'Unova region map',
  w: 216, h: 132, roadW: 1.6, laneW: 1.7, landR: 6, laneOverLand: true,
  places: [
    route(1, [1160, 790], [1162, 692]),
    route(2, [1162, 692], [1140, 590]),
    route(3, [1140, 590], [1014, 590]),
    route(4, [658, 648], [660, 452]),
    numbered(route(5, [660, 452], [370, 452]), 595, 452),
    numbered(route(6, [370, 452], [195, 332]), 240, 363),
    numbered(route(7, [195, 332], [370, 208]), 292, 284),
    route(8, [370, 208], [480, 208]),
    numbered(route(9, [480, 208], [658, 208]), 592, 208),
    route(10, [658, 208], [700, 152], [790, 152], [812, 122]),
    route(11, [658, 208], [805, 208]),
    route(12, [805, 208], [952, 208]),
    route(13, [952, 208], [1120, 332]),
    route(14, [1120, 332], [958, 452]),
    route(15, [958, 452], [790, 452]),
    route(16, [790, 452], [660, 452]),
    route(18, [1085, 795], [940, 790]),
    route(19, [940, 790], [820, 750]),
    route(20, [820, 750], [680, 735]),
    route(22, [1235, 440], [1235, 300]),
    route(23, [1235, 300], [1235, 100], [812, 122]),
    sea(17, [1160, 790], [1085, 795]),
    sea(21, [1120, 332], [1235, 440]),
    bit('skyarrowbridge', 'Skyarrow Bridge', [1014, 590], [850, 610], [658, 648]),
    bit('desertroad', 'Desert Resort path', [660, 520], [620, 520]),
    { ...town('blackcity', 'Black City / White Forest', 958, 452), lbl: 'Black / White' },
    town('nuvematown', 'Nuvema Town', 1160, 790),
    town('accumulatown', 'Accumula Town', 1162, 692),
    town('striatoncity', 'Striaton City', 1140, 590),
    town('nacrenecity', 'Nacrene City', 1014, 590),
    town('casteliacity', 'Castelia City', 658, 648),
    town('nimbasacity', 'Nimbasa City', 660, 452),
    town('driftveilcity', 'Driftveil City', 370, 452),
    town('mistraltoncity', 'Mistralton City', 195, 332),
    town('icirruscity', 'Icirrus City', 370, 208),
    town('opelucidcity', 'Opelucid City', 658, 208),
    town('lacunosatown', 'Lacunosa Town', 952, 208),
    town('undellatown', 'Undella Town', 1120, 332),
    town('pokemonleague', 'Pokémon League', 848, 78),
    town('aspertiacity', 'Aspertia City', 940, 790),
    town('floccesytown', 'Floccesy Town', 820, 750),
    town('virbankcity', 'Virbank City', 680, 735),
    town('humilaucity', 'Humilau City', 1235, 440),
    town('lentimastown', 'Lentimas Town', 960, 735),
    place('dreamyard', 'Dreamyard', 1190, 590),
    place('wellspringcave', 'Wellspring Cave', 1075, 548),
    place('pinwheelforest', 'Pinwheel Forest', 973, 628),
    place('libertygarden', 'Liberty Garden', 357, 727),
    place('casteliasewers', 'Castelia Sewers', 610, 690),
    place('reliccastle', 'Relic Castle', 555, 525),
    place('desertresort', 'Desert Resort', 620, 520),
    place('relicpassage', 'Relic Passage', 590, 570),
    place('driftveildrawbridge', 'Driftveil Drawbridge', 500, 455),
    place('coldstorage', 'Cold Storage', 370, 515),
    place('claytunnel', 'Clay Tunnel', 310, 440),
    place('rockymountainroom', 'Rocky Mountain Room', 320, 312),
    place('ironroom', 'Iron Room', 395, 308),
    place('glacierroom', 'Glacier Room', 430, 262),
    place('undergroundruins', 'Underground Ruins', 262, 392),
    place('chargestonecave', 'Chargestone Cave', 210, 398),
    place('mistraltoncave', 'Mistralton Cave', 342, 370),
    place('guidancechamber', 'Guidance Chamber', 300, 372),
    place('celestialtower', 'Celestial Tower', 258, 235),
    place('twistmountain', 'Twist Mountain', 352, 282),
    place('dragonspiraltower', 'Dragonspiral Tower', 330, 155),
    place('mooroficirrus', 'Moor of Icirrus', 437, 180),
    place('challengerscave', "Challenger's Cave", 582, 243),
    place('victoryroad', 'Victory Road', 812, 122),
    place('victoryroad2', 'Victory Road', 778, 104),
    place('nscastle', "N's Castle", 900, 96),
    place('trialchamber', 'Trial Chamber', 870, 40),
    place('villagebridge', 'Village Bridge', 805, 208),
    place('giantchasm', 'Giant Chasm', 990, 153),
    place('abundantshrine', 'Abundant Shrine', 990, 382),
    place('undellabay', 'Undella Bay', 1200, 305),
    place('marvelousbridge', 'Marvelous Bridge', 765, 452),
    place('lostlornforest', 'Lostlorn Forest', 727, 395),
    place('p2laboratory', 'P2 Laboratory', 1105, 760),
    place('naturesanctuary', 'Nature Sanctuary', 1215, 520),
    place('floccesyranch', 'Floccesy Ranch', 880, 725),
    place('virbankcomplex', 'Virbank Complex', 600, 780),
    place('reversalmountain', 'Reversal Mountain', 985, 640),
    place('strangehouse', 'Strange House', 1100, 690),
    place('seasidecave', 'Seaside Cave', 1190, 420)
  ].map((p) => ({ ...p, lab: LAB[p.id] ?? p.lab }))
};
