import type { SchematicSpec, SchemPlace } from './schematic';
import { KANTO } from './johto';

const town = (id: string, name: string, x: number, y: number, lab: SchemPlace['lab'] = 's'): SchemPlace => ({ id, name, kind: 'town', at: [x, y], lab });
const place = (id: string, name: string, x: number, y: number, lab: SchemPlace['lab'] = 's'): SchemPlace => ({ id, name, kind: 'place', at: [x, y], lab });
const path = (id: string, name: string, short: string, ...line: [number, number][]): SchemPlace => ({ id, name, kind: 'route', line, short });

/** label sides for the Kanto places on this map (chosen so no label overlaps a marker, a road number or another label) */
const FRLG_LAB: Record<string, SchemPlace['lab']> = {
  pallettown: 'nw', viridiancity: 'sw', pewtercity: 'n', ceruleancity: 'sw', saffroncity: 's', vermilioncity: 'w', lavendertown: 'n', celadoncity: 'n', fuchsiacity: 'n', cinnabarisland: 's', indigoplateau: 'n', viridianforest: 'w', mtmoon: 'n', ceruleancave: 'e', rocktunnel: 'n', powerplant: 'w', diglettscave: 'n', seafoamislands: 'n', pokemontower: 's', ssanne: 's', safarizone: 'n', victoryroad2: 'n'
};
const DX = -64, DY = 4;
const shift = (p: SchemPlace): SchemPlace => ({ ...p, lab: FRLG_LAB[p.id] ?? p.lab, numAt: p.numAt && [p.numAt[0] + DX, p.numAt[1] + DY], at: p.at && [p.at[0] + DX, p.at[1] + DY], line: p.line?.map(([x, y]) => [x + DX, y + DY] as [number, number]) });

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
  place('pokemontower', 'Pokémon Tower', 208.3, 45.6, 'e'), // guess
  place('pokemonmansion', 'Pokémon Mansion', 77, 86, 'e'), // guess
  place('ssanne', 'S.S. Anne', 182.2, 61.7, 'e'), // guess
  place('safarizone', 'Safari Zone', 164.4, 68.9, 'w'), // guess
  place('victoryroad2', 'Victory Road', 121.7, 30.2, 'e')
].map(shift);

/** Kanto and the Sevii Islands as in FireRed / LeafGreen (not to scale). Ids match data/frlg_wild.json. */
export const KANTO_SEVII: SchematicSpec = {
  name: 'Kanto and Sevii Islands map',
  w: 158, h: 104, roadW: 1.5, laneW: 1.6, landR: 5.5, laneOverLand: true,
  decor: { labels: [{ at: [24, 2.5], text: 'SEVII ISLANDS' }, { at: [100, 102], text: 'KANTO' }] },
  places: [...SEVII, ...KANTO.filter((p) => p.id !== 'victoryroad1' && !p.nolab).map(shift), ...KANTO_FRLG]
};
