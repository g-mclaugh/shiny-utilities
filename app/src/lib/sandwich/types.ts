export interface Ingredient {
  name: string;
  tastes: Record<string, number>;
  powers: Record<string, number>;
  types: Record<string, number>;
  /** pieces a filling gives when fully placed; absent for condiments */
  pieces?: number;
}
export interface Preset {
  number: number;
  name: string;
  fillings: string[];
  condiments: string[];
  /** [power, type, level] */
  effects: [string, string, number][];
}
export interface SandwichData {
  source: string;
  fillings: Ingredient[];
  condiments: Ingredient[];
  presets: Preset[];
}
export interface FillingPick { name: string; pieces: number }
export interface Build { fillings: FillingPick[]; condiments: string[]; bread: boolean }
export interface Effect { power: string; type: string; level: number }
export interface Result {
  /** 1 to 4 stars */
  stars: number;
  effects: Effect[];
  tastes: { name: string; points: number }[];
  powers: { name: string; power: number }[];
  types: { name: string; power: number }[];
  players: number;
  herba: number;
  /** set when the ingredients exactly match an official sandwich; its effects are fixed by the game */
  preset?: string;
  /** reasons the sandwich can't be made as entered */
  problems: string[];
}
