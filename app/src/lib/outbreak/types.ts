export type RegionKey = 'paldea' | 'kitakami' | 'terarium';
export const REGIONS: Record<RegionKey, string> = { paldea: 'Paldea', kitakami: 'Kitakami', terarium: 'Terarium (Blueberry)' };

export interface Species { dex: number; form: number; name: string; types: string[]; shiny: string; ex: string | null }
export interface Tile { id: number; x: number; y: number; a: number; sp: string[]; v?: string }
export interface RegionData { d: number; bulb: string; tiles: Tile[]; terrain: string }
export interface GroupMon { name: string; types: string[]; w: (number | null)[] }
export interface Group { region: string; page: string; section: string; biome: string; mons: GroupMon[] }
export interface AppData {
  species: Record<string, Species>;
  regions: Record<RegionKey, RegionData>;
  groups: Group[];
  pages: string[];
  recipes: Record<string, string[]>;
}
export interface OutbreakData {
  key: Record<RegionKey, Record<string, string>>;
  mons: Record<RegionKey, Record<string, string[]>>;
}
export interface SandwichRec {
  cost: number; kinds?: number; pieces?: number; fills: string[]; conds: string[]; effects: string[]; preset?: string;
}
export type OutbreakSandwiches = Record<string, { get: SandwichRec | null; hunt: Record<string, SandwichRec | null> }>;

export interface ListEntry {
  n: string; label: string; k: string | null; dex: number;
  regs: Partial<Record<RegionKey, { forms: Record<string, string[]> }>>;
}
