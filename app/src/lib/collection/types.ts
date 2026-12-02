export type Gender = 'M' | 'F' | 'N' | '';
export interface Mon {
  id: string;
  dex: number;
  species: string;
  /** form tag from the dex roster ('' for the base form) */
  form: string;
  nickname: string;
  gender: Gender;
  game: string;
  method: string;
  ball: string;
  date: string;
  notes: string;
  fav: boolean;
  added: number;
  /** short free-text tag shown in the slot's corner in the dex (optional) */
  tag: string;
  /** an event / distribution / traded (Not-OT) Pokémon rather than one you caught yourself */
  event: boolean;
  /** a shiny; entries saved before this flag existed count as shiny */
  shiny: boolean;
  /** the one mark it carries ('' for none) and any ribbons */
  mark: string;
  ribbons: string[];
  /** original trainer's name (optional) */
  ot: string;
}
export const GAMES = ['X/Y', 'ORAS', 'Sun/Moon', 'USUM', 'Sword/Shield', "Let's Go", 'BDSP', 'Legends: Arceus', 'Scarlet/Violet', 'Legends: Z-A', 'Other'];
export const BALLS = ['Poké Ball', 'Great Ball', 'Ultra Ball', 'Master Ball', 'Safari Ball', 'Fast Ball', 'Level Ball', 'Lure Ball', 'Heavy Ball', 'Love Ball', 'Friend Ball', 'Moon Ball', 'Sport Ball', 'Net Ball', 'Nest Ball', 'Repeat Ball', 'Timer Ball', 'Luxury Ball', 'Premier Ball', 'Dive Ball', 'Dusk Ball', 'Heal Ball', 'Quick Ball', 'Cherish Ball', 'Park Ball', 'Dream Ball', 'Beast Ball', 'Strange Ball', 'Feather Ball', 'Wing Ball', 'Jet Ball', 'Leaden Ball', 'Gigaton Ball', 'Origin Ball'];
export const METHODS = ['Wild / random encounter', 'Mass outbreak', 'Isolated encounter (sandwich)', 'Masuda method', 'Soft reset', 'Raid / Tera raid', 'Event / gift', 'Trade', 'Other'];
export const blank = (): Mon => ({ id: '', dex: 0, species: '', form: '', nickname: '', gender: '', game: '', method: '', ball: '', date: '', notes: '', fav: false, added: 0, tag: '', event: false, shiny: true, mark: '', ribbons: [], ot: '' });
