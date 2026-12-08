import type { SchematicSpec, SchemPlace } from './schematic';
import { KANTO } from './johto';

const town = (id: string, name: string, x: number, y: number, lab: SchemPlace['lab'] = 's'): SchemPlace => ({ id, name, kind: 'town', at: [x, y], lab });
const place = (id: string, name: string, x: number, y: number, lab: SchemPlace['lab'] = 's'): SchemPlace => ({ id, name, kind: 'place', at: [x, y], lab });
const path = (id: string, name: string, short: string, ...line: [number, number][]): SchemPlace => ({ id, name, kind: 'route', line, short });

/** label sides for the Kanto places on this map (chosen so no label overlaps a marker, a road number or another label) */
const FRLG_LAB: Record<string, SchemPlace['lab']> = {
  oneisland: 'n', twoisland: 'n', threeisland: 'se', fourisland: 's', fiveisland: 'sw', sixisland: 'e', sevenisland: 'w', mtember: 'w', treasurebeach: 's', capebrink: 's', berryforest: 's', threeisleport: 'sw', icefallcave: 'n', outcastisland: 'w', fiveislemeadow: 'n', memorialpillar: 'se', resortgorgeous: 'w', waterlabyrinth: 'w', lostcave: 'se', alteringcave: 'ne', patternbush: 'e', greenpath: 'w', ruinvalley: 'se', trainertower: 'n', canyonentrance: 'w', sevaultcanyon: 'w', tanobyruins: 'n', moneanchamber: 's', liptoochamber: 'n', weepthchamber: 's', dilfordchamber: 'n', scufibchamber: 's', rixychamber: 'n', viaposchamber: 's', navelrock: 's', birthisland: 's', pallettown: 'nw', viridiancity: 'sw', pewtercity: 'n', ceruleancity: 'sw', saffroncity: 's', vermilioncity: 'w', lavendertown: 'n', celadoncity: 'n', fuchsiacity: 'n', cinnabarisland: 's', indigoplateau: 'n', viridianforest: 'sw', mtmoon: 'n', ceruleancave: 'e', rocktunnel: 'n', powerplant: 'se', diglettscave: 'n', seafoamislands: 'n', pokemontower: 's', pokemonmansion: 'nw', ssanne: 's', safarizone: 'n', victoryroad2: 'sw'
};
const DX = -41, DY = 12;
const shift = (p: SchemPlace): SchemPlace => ({ ...p, numAt: p.numAt && [p.numAt[0] + DX, p.numAt[1] + DY], at: p.at && [p.at[0] + DX, p.at[1] + DY], line: p.line?.map(([x, y]) => [x + DX, y + DY] as [number, number]) });

/**
 * The Sevii Islands of FireRed / LeafGreen, west of Kanto, laid out after the in-game Sevii map (island positions read off the
 * overworld tiles on pokemaps.net, redrawn here; not to scale). T() turns tile units of that map into map units.
 */
const T = (tx: number, ty: number): [number, number] => [Math.round((tx * 5.2 + 10) * 10) / 10, Math.round((ty * 4.4 + 0.5) * 10) / 10];
const sTown = (id: string, name: string, tx: number, ty: number): SchemPlace => ({ id, name, kind: 'town', at: T(tx, ty), lab: 's' });
const sPlace = (id: string, name: string, tx: number, ty: number, lbl?: string): SchemPlace => ({ id, name, kind: 'place', at: T(tx, ty), lab: 's', lbl });
const sPath = (id: string, name: string, short: string, ...line: [number, number][]): SchemPlace => ({ id, name, kind: 'route', line: line.map(([x, y]) => T(x, y)), short });
const SEVII: SchemPlace[] = [
  sPath('kindleroad', 'Kindle Road', 'Kindle', [1.9, 1.3], [1.9, 4.5], [1.3, 5.0]),
  sPath('bondbridge', 'Bond Bridge', 'Bond', [7.8, 6.6], [11.2, 6.6]),
  sPath('waterpath', 'Water Path', 'Water', [8.8, 16.6], [8.8, 19.4]),
  sTown('oneisland', 'One Island', 1.3, 5.0),
  sTown('twoisland', 'Two Island', 6.1, 4.2),
  sTown('threeisland', 'Three Island', 11.2, 6.6),
  sTown('fourisland', 'Four Island', 2.4, 9.5),
  sTown('fiveisland', 'Five Island', 10.3, 13.9),
  sTown('sixisland', 'Six Island', 10.4, 20.8),
  sTown('sevenisland', 'Seven Island', 3.5, 22.2),
  sPlace('mtember', 'Mt. Ember', 1.9, 1.3),
  sPlace('treasurebeach', 'Treasure Beach', 1.1, 6.3),
  sPlace('capebrink', 'Cape Brink', 5.3, 5.3),
  sPlace('berryforest', 'Berry Forest', 7.8, 6.6),
  sPlace('threeisleport', 'Three Isle Port', 11.2, 7.8),
  sPlace('icefallcave', 'Icefall Cave', 3.0, 8.9),
  sPlace('outcastisland', 'Outcast Island', 6.4, 11.8), // guess which islet
  sPlace('fiveislemeadow', 'Five Isle Meadow', 9.9, 12.1),
  sPlace('memorialpillar', 'Memorial Pillar', 11.3, 12.1),
  sPlace('resortgorgeous', 'Resort Gorgeous', 8.2, 12.8),
  sPlace('waterlabyrinth', 'Water Labyrinth', 9.1, 13.5), // guess
  sPlace('lostcave', 'Lost Cave', 11.2, 15.2),
  sPlace('alteringcave', 'Altering Cave', 10.6, 17.5), // guess
  sPlace('patternbush', 'Pattern Bush', 10.6, 19.2),
  sPlace('greenpath', 'Green Path', 9.6, 20.2), // guess
  sPlace('ruinvalley', 'Ruin Valley', 10.0, 22.2),
  sPlace('trainertower', 'Trainer Tower', 3.2, 19.8),
  sPlace('canyonentrance', 'Canyon Entrance', 4.6, 21.0),
  sPlace('sevaultcanyon', 'Sevault Canyon', 4.6, 23.5),
  sPlace('tanobyruins', 'Tanoby Ruins', 7.2, 22.2),
  // the seven chambers sit in a row south of Seven Island (spread out so their names fit)
  ...['Monean', 'Liptoo', 'Weepth', 'Dilford', 'Scufib', 'Rixy', 'Viapos'].map((n, i): SchemPlace => ({ id: `${n.toLowerCase()}chamber`, name: `${n} Chamber`, lbl: n, kind: 'place', at: [10 + i * 7, 114], lab: 's' })),
  sPlace('navelrock', 'Navel Rock', 8.2, 22.6), // guess: not on the in-game map
  sPlace('birthisland', 'Birth Island', 10.8, 24.6)
];

/** Kanto extras that only FireRed / LeafGreen list as separate places (on the shifted Kanto). */
const KANTO_FRLG: SchemPlace[] = [
  place('pokemontower', 'Pokémon Tower', 208.3, 45.6, 'e'), // guess
  place('pokemonmansion', 'Pokémon Mansion', 132, 88, 'e'), // guess
  place('ssanne', 'S.S. Anne', 182.2, 61.7, 'e'), // guess
  place('safarizone', 'Safari Zone', 164.4, 68.9, 'w'), // guess
  place('victoryroad2', 'Victory Road', 121.7, 30.2, 'e')
].map(shift);

/** Kanto and the Sevii Islands as in FireRed / LeafGreen (not to scale). Ids match data/frlg_wild.json. */
export const KANTO_SEVII: SchematicSpec = {
  name: 'Kanto and Sevii Islands map',
  w: 188, h: 122, roadW: 1.5, laneW: 1.6, landR: 5.5, closeR: 4, laneOverLand: true,
  decor: { labels: [{ at: [34, 3.5], text: 'SEVII ISLANDS' }, { at: [123, 117], text: 'KANTO' }] },
  places: [...SEVII, ...KANTO.filter((p) => p.id !== 'victoryroad1' && !p.nolab).map(shift), ...KANTO_FRLG].map((p) => ({ ...p, lab: FRLG_LAB[p.id] ?? p.lab }))
};
