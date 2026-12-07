import type { SchematicSpec } from './schematic';
import { SINNOH } from './sinnoh';
import { JOHTO_KANTO } from './johto';
import { KANTO_SEVII } from './kanto';
import { HOENN } from './hoenn';
import { UNOVA } from './unova';

/** Games whose Locator view is a site-drawn region map (RegionWild). The All games search loads each of these files. */
export const REGIONAL_GAMES: { id: string; title: string; file: string }[] = [
  { id: 'bdsp', title: 'Brilliant Diamond / Shining Pearl', file: 'data/bdsp_wild.json' },
  { id: 'plza', title: 'Legends: Z-A', file: 'data/za_wild.json' },
  { id: 'hgss', title: 'HeartGold / SoulSilver', file: 'data/hgss_wild.json' },
  { id: 'dppt', title: 'Diamond / Pearl / Platinum', file: 'data/dppt_wild.json' },
  { id: 'frlg', title: 'FireRed / LeafGreen', file: 'data/frlg_wild.json' },
  { id: 'rse', title: 'Ruby / Sapphire / Emerald', file: 'data/rse_wild.json' },
  { id: 'gsc', title: 'Gold / Silver / Crystal', file: 'data/gsc_wild.json' },
  { id: 'bw', title: 'Black / White', file: 'data/bw_wild.json' },
  { id: 'b2w2', title: 'Black 2 / White 2', file: 'data/b2w2_wild.json' }
];

const RATES = 'Rates are the encounter slot rates from the game data (PokeAPI).';
/** The older games built from PokeAPI, shown by the generic RegionGame view: map, first place, and their "Good to know" notes. */
export const POKEAPI_GAMES: Record<string, { spec: SchematicSpec; tag: string; start: string; notes: string[] }> = {
  frlg: { spec: KANTO_SEVII, tag: 'wild Pokémon across Kanto and the Sevii Islands', start: 'route1', notes: [
    RATES, 'The Sevii Islands open up after the main story; Tanoby Chambers hold the Unown.',
    'Roaming Raikou, Entei or Suicune (depending on your starter) are listed under "Roaming Kanto".'] },
  rse: { spec: HOENN, tag: 'wild Pokémon across Hoenn', start: 'route101', notes: [
    RATES, 'Feebas only bites on a few random tiles of Route 119.', 'Roaming Latias / Latios are listed under "Roaming Hoenn". Event islands (Faraway, Birth, Navel Rock) and Mirage Island are in the list only.'] },
  gsc: { spec: JOHTO_KANTO, tag: 'wild Pokémon across Johto and Kanto', start: 'route29', notes: [
    RATES, 'Routes that change with the time of day list morning, day and night separately. Swarms list only the Pokémon they add.',
    'Roaming Raikou, Entei (and Suicune in Gold / Silver) are listed under "Roaming Johto".'] },
  bw: { spec: UNOVA, tag: 'wild Pokémon across Unova', start: 'route1', notes: [
    RATES, 'Some routes change with the season (spring, summer, autumn, winter); those list each season separately.',
    'Rustling grass, dust clouds, bridge shadows and rippling water are the shaking spots; they hold rarer Pokémon. Places only in Black 2 / White 2 show greyed.'] },
  b2w2: { spec: UNOVA, tag: 'wild Pokémon across Unova', start: 'route19', notes: [
    RATES, 'Some routes change with the season (spring, summer, autumn, winter); those list each season separately.',
    'Hidden Grottoes hold one Pokémon at a time, picked from the listed ones. Places only in Black / White show greyed.'] }
};
