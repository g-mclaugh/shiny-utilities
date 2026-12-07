import type { SchematicSpec, SchemPlace } from './schematic';

const town = (id: string, name: string, x: number, y: number, lab: SchemPlace['lab'] = 's'): SchemPlace => ({ id, name, kind: 'town', at: [x, y], lab });
const place = (id: string, name: string, x: number, y: number, lab: SchemPlace['lab'] = 's'): SchemPlace => ({ id, name, kind: 'place', at: [x, y], lab });
const route = (n: number, ...line: [number, number][]): SchemPlace => ({ id: `route${n}`, name: `Route ${n}`, kind: 'route', line });

/**
 * Alola as in Sun / Moon and Ultra Sun / Ultra Moon: the four islands, each laid out after the in-game map but placed
 * side by side, not to scale. Ids are PokeAPI location names without punctuation.
 */
export const ALOLA: SchematicSpec = {
  name: 'Alola region map',
  w: 160, h: 100,
  decor: { labels: [
    { at: [24, 98], text: 'MELEMELE' }, { at: [66, 98], text: 'AKALA' },
    { at: [124, 3], text: "ULA'ULA" }, { at: [128, 98], text: 'PONI' }
  ] },
  places: [
    // Melemele
    route(1, [30, 80], [26, 64], [26, 50], [26, 34]),
    route(2, [18, 78], [10, 66]),
    route(3, [10, 58], [14, 44], [18, 40]),
    town('ikitown', 'Iki Town', 26, 34, 'e'),
    town('hauolicity', "Hau'oli City", 20, 80, 's'),
    place('trainersschool', "Trainers' School", 32, 72, 'e'),
    place('hauolicemetery', "Hau'oli Cemetery", 6, 72, 'w'),
    place('berryfields', 'Berry Fields', 16, 68, 'e'),
    place('verdantcavern', 'Verdant Cavern', 8, 62, 'w'),
    place('verdantcaverntrialsite', 'Verdant Cavern (Trial Site)', 4, 56, 'w'),
    place('melemelemeadow', 'Melemele Meadow', 20, 36, 'w'),
    place('seawardcave', 'Seaward Cave', 10, 40, 'w'),
    place('kalaebay', "Kala'e Bay", 38, 50, 'e'),
    place('sandycave', 'Sandy Cave', 40, 44, 'e'),
    place('tencarathill', 'Ten Carat Hill', 36, 86, 'e'),
    place('mahalotrail', 'Mahalo Trail', 26, 26, 'e'),
    place('ruinsofconflict', 'Ruins of Conflict', 26, 20, 'e'),
    place('melemelesea', 'Melemele Sea', 42, 66, 'e'),

    // Akala
    route(4, [52, 72], [60, 80]),
    route(5, [60, 80], [72, 86]),
    route(6, [60, 80], [62, 66]),
    route(7, [62, 66], [70, 58]),
    route(8, [70, 58], [84, 64]),
    route(9, [84, 64], [86, 72]),
    town('heaheacity', 'Heahea City', 52, 72, 'w'),
    town('paniolatown', 'Paniola Town', 60, 80, 'w'),
    town('konikonicity', 'Konikoni City', 86, 72, 'e'),
    place('heaheabeach', 'Heahea Beach', 50, 64, 'w'),
    place('paniolaranch', 'Paniola Ranch', 56, 88, 'w'),
    place('brooklethill', 'Brooklet Hill', 76, 92, 's'),
    place('dividingpeaktunnel', 'Dividing Peak Tunnel', 54, 58, 'w'),
    place('welavolcanopark', 'Wela Volcano Park', 68, 50, 'n'),
    place('lushjungle', 'Lush Jungle', 80, 56, 'n'),
    place('diglettstunnel', "Diglett's Tunnel", 88, 60, 'e'),
    place('hanobeach', 'Hano Beach', 66, 72, 'e'),
    place('memorialhill', 'Memorial Hill', 90, 80, 'e'),
    place('akalaoutskirts', 'Akala Outskirts', 88, 86, 'e'),
    place('ruinsoflife', 'Ruins of Life', 84, 90, 's'),

    // Ula'ula
    route(10, [100, 34], [106, 22]),
    route(11, [106, 22], [118, 20]),
    route(12, [118, 20], [130, 26]),
    route(13, [130, 26], [124, 40]),
    route(14, [118, 44], [106, 46]),
    route(15, [124, 40], [138, 44]),
    route(16, [100, 34], [96, 42]),
    route(17, [138, 44], [146, 32]),
    town('maliecity', 'Malie City', 100, 34, 'w'),
    town('tapuvillage', 'Tapu Village', 124, 40, 's'),
    place('maliegarden', 'Malie Garden', 96, 28, 'w'),
    place('ulaulabeach', "Ula'ula Beach", 94, 48, 's'),
    place('mounthokulani', 'Mount Hokulani', 108, 12, 'n'),
    place('blushmountain', 'Blush Mountain', 134, 20, 'e'),
    place('hainadesert', 'Haina Desert', 108, 54, 's'),
    place('ruinsofabundance', 'Ruins of Abundance', 118, 54, 's'),
    place('thriftymegamart', 'Thrifty Megamart', 130, 48, 's'),
    place('secludedshore', 'Secluded Shore', 142, 50, 'e'),
    place('ulaulameadow', "Ula'ula Meadow", 150, 26, 'n'),
    place('mountlanakila', 'Mount Lanakila', 136, 10, 'e'),

    place('aetherparadise', 'Aether Paradise', 72, 30, 'n'),

    // Poni
    town('seafolkvillage', 'Seafolk Village', 104, 90, 'w'),
    place('poniwilds', 'Poni Wilds', 108, 80, 'w'),
    place('ancientponipath', 'Ancient Poni Path', 114, 72, 'w'),
    place('ponibreakercoast', 'Poni Breaker Coast', 112, 64, 'w'),
    place('ruinsofhope', 'Ruins of Hope', 118, 60, 'e'),
    place('exeggutorisland', 'Exeggutor Island', 98, 70, 'w'),
    place('ponigrove', 'Poni Grove', 126, 64, 'e'),
    place('poniplains', 'Poni Plains', 124, 76, 'e'),
    place('vastponicanyon', 'Vast Poni Canyon', 140, 66, 'e'),
    place('altarofthesunne', 'Altar of the Sunne', 148, 58, 'n'),
    place('altarofthemoone', 'Altar of the Moone', 156, 60, 'n'),
    place('lakeofthesunne', 'Lake of the Sunne', 146, 72, 's'),
    place('lakeofthemoone', 'Lake of the Moone', 154, 70, 's'),
    place('ponimeadow', 'Poni Meadow', 130, 84, 'e'),
    place('ponicoast', 'Poni Coast', 120, 92, 's'),
    place('ponigauntlet', 'Poni Gauntlet', 140, 82, 'e'),
    place('resolutioncave', 'Resolution Cave', 150, 88, 's')
  ]
};
