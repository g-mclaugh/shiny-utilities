import type { Group, RegionKey, Species } from '../outbreak/types';

export type Version = 'scarlet' | 'violet';
export type TimeKey = 'any' | 'morning' | 'day' | 'evening' | 'night';
export const TIMES4 = ['morning', 'day', 'evening', 'night'] as const;

export interface IsoTile { id: number; x: number; y: number; a: number; sp: string[]; v: string; g?: number; j?: number; ac?: number }
export interface IsoRegion { d: number; bulb: string; tiles: IsoTile[]; terrain: string }
export interface GuideRow { src: string; tab: string; name: string; method: string; where: string; sandwich: string; iso: number }
export interface PlayerSplit { f: string[]; c: string[]; xf: string[]; xc: string[] }
export interface OSplit { p0: number; split: Record<string, PlayerSplit[]> }
export interface IsoApp {
  species: Record<string, Species>;
  regions: Record<RegionKey, IsoRegion>;
  groups: Group[];
  guide: Record<string, GuideRow[]>;
  recipes: Record<string, string[]>;
  pages: string[];
  solved: Record<string, Record<string, import('../herba').Recipe>>;
  osplit: Record<string, OSplit>;
}

/** The question being asked: which Pokémon, forced to which type, in which game version and time of day. */
export interface Ctx { ver: Version; time: TimeKey; type: string; target: { n: string; keys: string[] } }
export interface PoolMon { k: string; w: number | null }
export interface CellInfo {
  t: IsoTile; reg: RegionKey; pool: PoolMon[]; other: PoolMon[]; offtime: boolean; present: boolean; comp: number;
  g: Group | null; matched: boolean; share: { frac: number; known: boolean }; sliver?: boolean;
}
