import type { SchematicSpec, SchemPlace } from './schematic';
import { KANTO } from './johto';

const town = (id: string, name: string, x: number, y: number, lab: SchemPlace['lab'] = 's'): SchemPlace => ({ id, name, kind: 'town', at: [x, y], lab });
const place = (id: string, name: string, x: number, y: number, lab: SchemPlace['lab'] = 's'): SchemPlace => ({ id, name, kind: 'place', at: [x, y], lab });
const path = (id: string, name: string, short: string, ...line: [number, number][]): SchemPlace => ({ id, name, kind: 'route', line, short });

const DX = -58;
const shift = (p: SchemPlace): SchemPlace => ({ ...p, at: p.at && [p.at[0] + DX, p.at[1]], line: p.line?.map(([x, y]) => [x + DX, y] as [number, number]) });

/** The Sevii Islands of FireRed / LeafGreen, west of Kanto (islands not to scale or true position). */
const SEVII: SchemPlace[] = [
  path('kindleroad', 'Kindle Road', 'Kindle', [30, 20], [30, 6]),
  path('bondbridge', 'Bond Bridge', 'Bond', [24, 34], [12, 34]),
  path('waterpath', 'Water Path', 'Water', [30, 62], [38, 56]),
  town('oneisland', 'One Island', 30, 20, 'e'),
  town('twoisland', 'Two Island', 42, 32, 's'),
  town('threeisland', 'Three Island', 24, 34, 'e'),
  town('fourisland', 'Four Island', 6, 14, 's'),
  town('fiveisland', 'Five Island', 14, 56, 's'),
  town('sixisland', 'Six Island', 30, 62, 's'),
  town('sevenisland', 'Seven Island', 12, 78, 'e'),
  place('mtember', 'Mt. Ember', 30, 4, 'e'),
  place('treasurebeach', 'Treasure Beach', 34, 26, 'e'),
  place('capebrink', 'Cape Brink', 44, 27, 'n'),
  place('berryforest', 'Berry Forest', 10, 30, 'n'),
  place('threeisleport', 'Three Isle Port', 26, 40, 's'),
  place('icefallcave', 'Icefall Cave', 8, 9, 'e'),
  place('fiveislemeadow', 'Five Isle Meadow', 18, 50, 'e'),
  place('memorialpillar', 'Memorial Pillar', 22, 45, 'e'),
  place('waterlabyrinth', 'Water Labyrinth', 9, 51, 'w'),
  place('resortgorgeous', 'Resort Gorgeous', 7, 45, 'n'),
  place('lostcave', 'Lost Cave', 3, 49, 's'),
  place('outcastisland', 'Outcast Island', 30, 52, 'w'),
  place('greenpath', 'Green Path', 25, 57, 'w'),
  place('patternbush', 'Pattern Bush', 23, 63, 'w'),
  place('alteringcave', 'Altering Cave', 42, 54, 'n'),
  place('ruinvalley', 'Ruin Valley', 36, 68, 'e'),
  place('trainertower', 'Trainer Tower', 5, 74, 'n'),
  place('canyonentrance', 'Canyon Entrance', 15, 83, 'e'),
  place('sevaultcanyon', 'Sevault Canyon', 17, 88, 'e'),
  place('tanobyruins', 'Tanoby Ruins', 12, 92, 'e'),
  place('moneanchamber', 'Monean Chamber', 4, 97, 'n'),
  place('liptoochamber', 'Liptoo Chamber', 8, 97, 'n'),
  place('weepthchamber', 'Weepth Chamber', 12, 97, 'n'),
  place('dilfordchamber', 'Dilford Chamber', 16, 97, 'n'),
  place('scufibchamber', 'Scufib Chamber', 20, 97, 'n'),
  place('rixychamber', 'Rixy Chamber', 24, 97, 'n'),
  place('viaposchamber', 'Viapos Chamber', 28, 97, 'n'),
  place('navelrock', 'Navel Rock', 40, 80, 'n'),
  place('birthisland', 'Birth Island', 40, 90, 'n')
];

/** Kanto extras that only FireRed / LeafGreen list as separate places (on the shifted Kanto). */
const KANTO_FRLG: SchemPlace[] = [
  place('pokemontower', 'Pokémon Tower', 188, 60, 's'),
  place('pokemonmansion', 'Pokémon Mansion', 122, 98, 'e'),
  place('ssanne', 'S.S. Anne', 170, 74, 'e'),
  place('safarizone', 'Safari Zone', 148, 74, 'w'),
  place('victoryroad2', 'Victory Road', 110, 46, 'e')
].map(shift);

/** Kanto and the Sevii Islands as in FireRed / LeafGreen (not to scale). Ids match data/frlg_wild.json. */
export const KANTO_SEVII: SchematicSpec = {
  name: 'Kanto and Sevii Islands map',
  w: 136, h: 100,
  decor: { labels: [{ at: [24, 2.5], text: 'SEVII ISLANDS' }, { at: [102, 99], text: 'KANTO' }] },
  places: [...SEVII, ...KANTO.filter((p) => p.id !== 'victoryroad1').map(shift), ...KANTO_FRLG]
};
