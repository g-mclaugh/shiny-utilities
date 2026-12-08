import type { SchematicSpec, SchemPlace } from './schematic';

const DX = 18, DY = 5; // margin so labels never hit the map border
const town = (id: string, name: string, x: number, y: number, lab: SchemPlace['lab'] = 's'): SchemPlace => ({ id, name, kind: 'town', at: [x + DX, y + DY], lab });
const place = (id: string, name: string, x: number, y: number, lab: SchemPlace['lab'] = 's'): SchemPlace => ({ id, name, kind: 'place', at: [x + DX, y + DY], lab });
const route = (n: number, ...line: [number, number][]): SchemPlace => ({ id: `route${n}`, name: `Route ${n}`, kind: 'route', line: line.map(([x, y]) => [x + DX, y + DY] as [number, number]) });

/** Kalos as in X / Y, laid out after the in-game town map, not to scale. Ids are PokeAPI location names without punctuation. */
export const KALOS: SchematicSpec = {
  name: 'Kalos region map',
  w: 186, h: 108, closeR: 8,
  places: [
    route(1, [106, 90], [106, 78]),
    route(2, [106, 78], [106, 67.5]),
    route(3, [106, 67.5], [99, 59]),
    route(4, [99, 59], [83, 39]),
    route(5, [83, 39], [65.5, 60.5]),
    route(6, [65.5, 60.5], [47, 47]),
    route(7, [65.5, 60.5], [35, 60], [28, 60]),
    route(8, [28, 60], [36, 79.5]),
    route(9, [36, 79.5], [58, 79]),
    route(10, [28, 60], [14.5, 50]),
    route(11, [14.5, 50], [19.5, 42], [24, 37.5]),
    route(12, [24, 37.5], [55, 31]),
    route(13, [55, 31], [83, 39]),
    route(14, [83, 39], [82.5, 12]),
    route(15, [82.5, 12], [109, 31]),
    route(16, [83, 39], [109, 31]),
    route(17, [109, 31], [140.5, 40]),
    route(18, [140.5, 40], [149, 48]),
    route(19, [149, 48], [135.5, 58]),
    route(20, [135.5, 58], [129, 79]),
    route(21, [135.5, 58], [117, 57.5]),
    route(22, [117, 57.5], [99, 59]),

    town('vanivilletown', 'Vaniville Town', 106, 90, 'w'),
    town('aquacordetown', 'Aquacorde Town', 106, 78, 'w'),
    town('santalunecity', 'Santalune City', 99, 59, 'w'),
    town('lumiosecity', 'Lumiose City', 83, 39, 'e'),
    town('camphriertown', 'Camphrier Town', 65.5, 60.5, 's'),
    town('cyllagecity', 'Cyllage City', 28, 60, 'w'),
    town('ambrettetown', 'Ambrette Town', 36, 79.5, 's'),
    town('geosengetown', 'Geosenge Town', 14.5, 50, 'e'),
    town('shalourcity', 'Shalour City', 24, 37.5, 'w'),
    town('coumarinecity', 'Coumarine City', 55, 31, 'n'),
    town('laverrecity', 'Laverre City', 82.5, 12, 'e'),
    town('dendemilletown', 'Dendemille Town', 109, 31, 's'),
    town('anistarcity', 'Anistar City', 140.5, 40, 'n'),
    town('couriwaytown', 'Couriway Town', 149, 48, 'e'),
    town('snowbellecity', 'Snowbelle City', 135.5, 58, 'e'),
    town('kiloudecity', 'Kiloude City', 120, 97, 'n'),
    town('pokemonleague', 'Pokémon League', 117, 46, 'e'),

    place('santaluneforest', 'Santalune Forest', 106, 67.5, 'e'),
    place('parfumpalace', 'Parfum Palace', 47, 47, 's'),
    place('berryfields', 'Berry Fields', 61, 42.5, 'n'),
    place('connectingcave', 'Connecting Cave', 35, 60, 's'),
    place('glitteringcave', 'Glittering Cave', 58, 79, 'e'),
    place('reflectioncave', 'Reflection Cave', 19.5, 42, 'w'),
    place('towerofmastery', 'Tower of Mastery', 30, 31, 'n'),
    place('azurebay', 'Azure Bay', 40, 34, 'n'),
    place('seaspiritsden', "Sea Spirit's Den", 40, 19, 'e'),
    place('teamflaresecrethq', 'Team Flare Secret HQ', 74, 43, 'w'),
    place('losthotel', 'Lost Hotel', 95, 27, 'w'),
    place('frostcavern', 'Frost Cavern', 116, 24, 'n'),
    place('terminuscave', 'Terminus Cave', 154, 39, 'n'),
    place('pokemonvillage', 'Pokémon Village', 129, 79, 'e'),
    place('victoryroad', 'Victory Road', 117, 57.5, 'e'),
    place('pokeballfactory', 'Poké Ball Factory', 82.5, 5, 'e'),
    place('chamberofemptiness', 'Chamber of Emptiness', 111, 64, 'e'),
    place('friendsafari', 'Friend Safari', 128, 97, 'e')
  ]
};
