export type TypeName = string;
export type Stats = [number, number, number, number, number, number]; // hp atk def spa spd spe

export interface Mon {
  id: string;        // Serebii sprite id, e.g. "026-a" (Alolan Raichu) or "012-gi" (Gigantamax Butterfree)
  slug: string;
  dex: number;
  name: string;
  form: string;      // "", "Alolan", "Galarian", ...
  gmax: boolean;
  types: TypeName[];
  ability: string;
  level: number;
  moves: string[];
  stats: Stats;      // base stats
  weight: number;
  boss: boolean;
  /** can still evolve (so Eviolite works) */
  nfe?: boolean;
  /** set by withItem(): the held item and the changes it makes */
  item?: string;
  mods?: Partial<Record<'atk' | 'def' | 'spa' | 'spd' | 'spe', number>>;
  outMult?: number;
  seMult?: number;
  boostType?: TypeName;
  takenMult?: number;
  resistType?: TypeName;
  noGround?: boolean;
  sash?: boolean;
  lock?: boolean;
  noStatus?: boolean;
}

export interface Move {
  name: string;
  type: TypeName;
  cat: 'physical' | 'special' | 'status';
  power: number;
  acc: number | null;
  pp: number;
  prio: number;
  target: string;
  effect: string;
  ail?: string;
  ailChance?: number;
  stat?: [string, number][];
  statChance?: number;
  hits?: [number, number];
  drain?: number;
  heal?: number;
  flinch?: number;
  crit?: number;
}

export interface DexData {
  types: TypeName[];
  chart: Record<TypeName, Record<TypeName, number>>;
  rentals: Mon[];
  bosses: Mon[];
  moves: Record<string, Move>;
}

/** How healthy a team member's Pokémon looks on the HP bar. */
export type HpState = 'full' | 'green' | 'yellow' | 'red' | 'fainted';
export const HP_STATES: HpState[] = ['full', 'green', 'yellow', 'red', 'fainted'];
export const HP_FRAC: Record<HpState, number> = { full: 1, green: 0.7, yellow: 0.35, red: 0.12, fainted: 0 };

export interface Member {
  id: string;
  kind: 'me' | 'human' | 'cpu';
  mon: string | null; // Mon.id
  hp: HpState;
  item?: string | null;
}

/** What the next regular opponent is known to be: nothing, just its type, or the exact species. */
export interface NextInfo { mon?: string | null; type?: TypeName | null }

/** What can be waiting on a path between two fights. */
export type RouteEvent = 'berries' | 'scientist' | 'backpacker';
/** One path on offer at a fork: what the next Pokémon is (type or species, if shown) and the encounter on the way, if any. */
export interface RouteOption extends NextInfo { event?: RouteEvent | null }
/** A fork in the route. `chosen` is the index you actually took. */
export interface RouteStage { options: RouteOption[]; chosen: number | null }
export const emptyRoute = (): RouteStage[] => [0, 1, 2].map(() => ({ options: [], chosen: null }));
export const isFilled = (o: RouteOption) => !!(o.mon || o.type || o.event);
