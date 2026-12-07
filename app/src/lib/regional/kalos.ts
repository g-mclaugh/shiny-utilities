import type { SchematicSpec, SchemPlace } from './schematic';

const town = (id: string, name: string, x: number, y: number, lab: SchemPlace['lab'] = 's'): SchemPlace => ({ id, name, kind: 'town', at: [x, y], lab });
const place = (id: string, name: string, x: number, y: number, lab: SchemPlace['lab'] = 's'): SchemPlace => ({ id, name, kind: 'place', at: [x, y], lab });
const route = (n: number, ...line: [number, number][]): SchemPlace => ({ id: `route${n}`, name: `Route ${n}`, kind: 'route', line });

/** Kalos as in X / Y, laid out after the in-game town map, not to scale. Ids are PokeAPI location names without punctuation. */
export const KALOS: SchematicSpec = {
  name: 'Kalos region map',
  w: 160, h: 100,
  places: [
    route(1, [82, 96], [82, 88]),
    route(2, [82, 88], [82, 81]),
    route(3, [82, 75], [82, 68]),
    route(4, [82, 68], [80, 50]),
    route(5, [80, 50], [56, 54]),
    route(6, [56, 54], [56, 66]),
    route(7, [56, 54], [40, 58]),
    route(8, [36, 60], [22, 66]),
    route(9, [22, 66], [18, 46]),
    route(10, [18, 46], [24, 26]),
    route(11, [24, 26], [40, 14]),
    route(12, [40, 14], [78, 14]),
    route(13, [78, 14], [80, 50]),
    route(14, [80, 50], [110, 50]),
    route(15, [110, 50], [112, 38]),
    route(16, [112, 38], [114, 28]),
    route(17, [114, 28], [140, 12]),
    route(18, [140, 12], [148, 42]),
    route(19, [148, 42], [138, 80]),
    route(20, [138, 80], [152, 92]),
    route(21, [138, 80], [120, 84]),
    route(22, [82, 68], [104, 90]),

    town('vanivilletown', 'Vaniville Town', 82, 96, 'w'),
    town('aquacordetown', 'Aquacorde Town', 82, 88, 'w'),
    town('santalunecity', 'Santalune City', 82, 68, 'w'),
    town('lumiosecity', 'Lumiose City', 80, 50, 'n'),
    town('camphriertown', 'Camphrier Town', 56, 54, 'n'),
    town('ambrettetown', 'Ambrette Town', 22, 66, 's'),
    town('cyllagecity', 'Cyllage City', 18, 46, 'w'),
    town('geosengetown', 'Geosenge Town', 24, 26, 'w'),
    town('shalourcity', 'Shalour City', 40, 14, 's'),
    town('coumarinecity', 'Coumarine City', 78, 14, 'n'),
    town('laverrecity', 'Laverre City', 110, 50, 's'),
    town('dendemilletown', 'Dendemille Town', 114, 28, 'w'),
    town('anistarcity', 'Anistar City', 140, 12, 'n'),
    town('couriwaytown', 'Couriway Town', 148, 42, 'e'),
    town('snowbellecity', 'Snowbelle City', 138, 80, 'e'),
    town('kiloudecity', 'Kiloude City', 104, 6, 'w'),
    town('pokemonleague', 'Pokémon League', 104, 90, 's'),

    place('santaluneforest', 'Santalune Forest', 82, 78, 'e'),
    place('parfumpalace', 'Parfum Palace', 56, 68, 's'),
    place('berryfields', 'Berry Fields', 48, 60, 's'),
    place('connectingcave', 'Connecting Cave', 38, 59, 'n'),
    place('glitteringcave', 'Glittering Cave', 14, 56, 'w'),
    place('reflectioncave', 'Reflection Cave', 32, 18, 'w'),
    place('towerofmastery', 'Tower of Mastery', 44, 9, 'n'),
    place('azurebay', 'Azure Bay', 60, 7, 'n'),
    place('seaspiritsden', "Sea Spirit's Den", 68, 4, 'e'),
    place('teamflaresecrethq', 'Team Flare Secret HQ', 76, 46, 'w'),
    place('losthotel', 'Lost Hotel', 117, 42, 'e'),
    place('frostcavern', 'Frost Cavern', 124, 16, 's'),
    place('terminuscave', 'Terminus Cave', 152, 26, 'w'),
    place('pokemonvillage', 'Pokémon Village', 152, 92, 'n'),
    place('victoryroad', 'Victory Road', 114, 88, 's'),
    place('friendsafari', 'Friend Safari', 110, 4, 'e')
  ]
};
