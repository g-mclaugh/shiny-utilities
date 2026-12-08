import type { SchematicSpec, SchemPlace } from './schematic';

/** pixels of the numbered Sinnoh map (863 px wide) -> map units */
const P = (x: number, y: number): [number, number] => [Math.round((x / 5 + 8) * 10) / 10, Math.round((y / 5 + 2) * 10) / 10];
const town = (id: string, name: string, x: number, y: number): SchemPlace => ({ id, name, kind: 'town', at: P(x, y), lab: LAB[id] ?? 's' });
const place = (id: string, name: string, x: number, y: number): SchemPlace => ({ id, name, kind: 'place', at: P(x, y), lab: LAB[id] ?? 's' });
const route = (n: number, ...line: [number, number][]): SchemPlace => ({ id: `route${n}`, name: `Route ${n}`, kind: 'route', line: line.map(([x, y]) => P(x, y)) });
const sea = (n: number, ...line: [number, number][]): SchemPlace => ({ id: `route${n}`, name: `Route ${n}`, kind: 'sea', line: line.map(([x, y]) => P(x, y)) });
const numbered = (p: SchemPlace, x: number, y: number): SchemPlace => ({ ...p, numAt: P(x, y) });
const bit = (id: string, name: string, ...line: [number, number][]): SchemPlace => ({ id, name, kind: 'route', line: line.map(([x, y]) => P(x, y)), short: '' });

/** label sides, chosen so no label overlaps a marker, a road number, another label or the border (see labels.test.ts) */
const LAB: Record<string, SchemPlace['lab']> = {
  twinleaftown: 'w', sandgemtown: 'e', jubilifecity: 'sw', canalavecity: 'n', oreburghcity: 'ne', floaromatown: 'sw', eternacity: 'nw', hearthomecity: 'w', solaceontown: 'w', celestictown: 'ne', veilstonecity: 'sw', pastoriacity: 'n', sunyshorecity: 'ne', snowpointcity: 'n', pokemonleague: 'ne', fightarea: 's', survivalarea: 'n', resortarea: 's', veritylakefront: 's', lakeverity: 'n', ironisland: 's', newmoonisland: 'n', fullmoonisland: 's', oreburghgate: 'nw', oreburghmine: 's', ravagedpath: 's', valleywindworks: 'ne', floaromameadow: 'nw', fuegoironworks: 'w', eternaforest: 'w', oldchateau: 'e', waywardcave: 'w', mtcoronet: 'n', spearpillar: 'e', halloforigin: 'ne', losttower: 'e', solaceonruins: 'w', trophygarden: 'sw', pokemonmansion: 'se', greatmarsh: 's', valorlakefront: 'nw', lakevalor: 'n', ruinsmaniacscave: 'e', maniactunnel: 'e', sendoffspring: 's', turnbackcave: 'se', acuitylakefront: 'se', lakeacuity: 'w', snowpointtemple: 'e', victoryroad: 'se', flowerparadise: 'n', starkmountain: 'n', ramanaspark: 's'
};

/**
 * Sinnoh as in Diamond / Pearl / Platinum and Brilliant Diamond / Shining Pearl. Every town, road and site sits where it does on the
 * numbered Sinnoh map (positions read off it, redrawn here, no copied art); places that map does not show are put near where the game
 * has them. Ids match data/bdsp_wild.json and data/dppt_wild.json.
 */
export const SINNOH: SchematicSpec = {
  name: 'Sinnoh region map',
  w: 190, h: 138, roadW: 1.6, laneW: 1.7, landR: 6, closeR: 9, laneOverLand: true,
  places: [
    route(201, [104, 613], [104, 590], [160, 590]),
    route(202, [160, 589], [160, 517]),
    numbered(route(203, [145, 517], [258, 517]), 180, 517),
    numbered(route(204, [160, 517], [160, 404]), 160, 440),
    numbered(route(205, [160, 404], [160, 330], [282, 330]), 250, 330),
    numbered(route(206, [270, 330], [270, 480]), 270, 440),
    route(207, [270, 480], [330, 480]),
    route(208, [330, 480], [426, 480]),
    route(209, [426, 480], [510, 480], [510, 418]),
    route(210, [415, 306], [490, 306], [490, 410]),
    route(211, [282, 320], [415, 306]),
    route(212, [410, 480], [410, 590], [537, 590]),
    route(213, [537, 572], [660, 572]),
    numbered(route(214, [622, 376], [622, 480], [660, 480], [660, 545]), 640, 452),
    route(215, [490, 365], [622, 376]),
    route(216, [277, 192], [355, 192]),
    route(217, [277, 50], [277, 192]),
    route(219, [160, 589], [160, 640]),
    route(221, [200, 643], [270, 643]),
    numbered(route(222, [762, 521], [710, 545], [660, 545]), 690, 545),
    route(224, [803, 300], [803, 25]),
    route(225, [565, 223], [540, 190], [540, 138], [580, 138]),
    route(226, [580, 138], [662, 138]),
    route(227, [662, 138], [662, 56]),
    route(228, [662, 138], [690, 150], [690, 223]),
    numbered(route(229, [690, 223], [718, 247]), 700, 214),
    route(230, [565, 223], [690, 223]),
    sea(218, [145, 517], [48, 517]),
    sea(220, [160, 640], [200, 643]),
    sea(223, [748, 363], [748, 520]),
    bit('mtcoronetroad', 'Mt. Coronet road', [355, 195], [355, 480]),
    town('twinleaftown', 'Twinleaf Town', 104, 613),
    town('sandgemtown', 'Sandgem Town', 160, 589),
    town('jubilifecity', 'Jubilife City', 145, 517),
    town('canalavecity', 'Canalave City', 48, 488),
    town('oreburghcity', 'Oreburgh City', 258, 517),
    town('floaromatown', 'Floaroma Town', 160, 404),
    town('eternacity', 'Eterna City', 282, 320),
    town('hearthomecity', 'Hearthome City', 426, 461),
    town('solaceontown', 'Solaceon Town', 510, 418),
    town('celestictown', 'Celestic Town', 415, 306),
    town('veilstonecity', 'Veilstone City', 622, 376),
    town('pastoriacity', 'Pastoria City', 537, 572),
    town('sunyshorecity', 'Sunyshore City', 762, 521),
    town('snowpointcity', 'Snowpoint City', 328, 38),
    town('pokemonleague', 'Pokémon League', 748, 333),
    town('fightarea', 'Fight Area', 565, 223),
    town('survivalarea', 'Survival Area', 580, 138),
    town('resortarea', 'Resort Area', 718, 247),
    place('veritylakefront', 'Verity Lakefront', 85, 648),
    place('lakeverity', 'Lake Verity', 70, 583),
    place('ironisland', 'Iron Island', 104, 280),
    place('newmoonisland', 'New Moon Island', 131, 85),
    place('fullmoonisland', 'Full Moon Island', 47, 85),
    place('oreburghgate', 'Oreburgh Gate', 216, 503),
    place('oreburghmine', 'Oreburgh Mine', 258, 548),
    place('ravagedpath', 'Ravaged Path', 190, 445),
    place('valleywindworks', 'Valley Windworks', 205, 432),
    place('floaromameadow', 'Floaroma Meadow', 125, 395),
    place('fuegoironworks', 'Fuego Ironworks', 150, 350),
    place('eternaforest', 'Eterna Forest', 202, 322),
    place('oldchateau', 'Old Chateau', 232, 350),
    place('waywardcave', 'Wayward Cave', 270, 372),
    place('mtcoronet', 'Mt. Coronet', 327, 391),
    place('spearpillar', 'Spear Pillar', 356, 391),
    place('halloforigin', 'Hall of Origin', 356, 350),
    place('losttower', 'Lost Tower', 470, 445),
    place('solaceonruins', 'Solaceon Ruins', 548, 500),
    place('trophygarden', 'Trophy Garden', 390, 525),
    place('pokemonmansion', 'Pokémon Mansion', 405, 500),
    place('greatmarsh', 'Great Marsh', 550, 625),
    place('valorlakefront', 'Valor Lakefront', 650, 550),
    place('lakevalor', 'Lake Valor', 612, 517),
    place('ruinsmaniacscave', "Ruins Maniac's Cave", 660, 395),
    place('maniactunnel', 'Maniac Tunnel', 622, 420),
    place('sendoffspring', 'Sendoff Spring', 580, 300),
    place('turnbackcave', 'Turnback Cave', 678, 465),
    place('acuitylakefront', 'Acuity Lakefront', 300, 70),
    place('lakeacuity', 'Lake Acuity', 277, 47),
    place('snowpointtemple', 'Snowpoint Temple', 365, 62),
    place('victoryroad', 'Victory Road', 748, 363),
    place('flowerparadise', 'Flower Paradise', 803, 25),
    place('starkmountain', 'Stark Mountain', 662, 56),
    place('ramanaspark', 'Ramanas Park', 270, 643)
  ].map((p) => ({ ...p, lab: LAB[p.id] ?? p.lab }))
};
