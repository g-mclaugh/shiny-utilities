export const N = 1024;
export const TIMES = ['morning', 'day', 'evening', 'night'] as const;
/** outbreak table biome code -> code used by the encounter-table groups / terrain classes */
export const AC: Record<string, string> = {
  BF: 'Ba', BE: 'Be', CA: 'Ca', CW: 'Cw', CS: 'Cs', DE: 'D', FL: 'Fl', FO: 'Fo', LA: 'L', MI: 'Mi', MO: 'Mo', OC: 'Oc',
  OL: 'Ol', PR: 'P', RS: 'Ri', RA: 'Ro', RU: 'Ru', SF: 'Sn', SW: 'Sw', TO: 'T', UG: 'U', VO: 'V', WL: 'W'
};
/** biome -> terrain classes (0 roads, 1 ocean, 2 water, 3 snow, 4 grass, 5 sand, 6 rock) it can occupy */
export const BC: Record<string, number[]> = {
  P: [4], Fo: [4], Fl: [4], Sw: [4, 2], T: [0, 4], D: [5, 6], Mo: [6, 5, 3], Ro: [6, 5], Sn: [3], L: [2], Ri: [2, 4], Oc: [1],
  Be: [5, 1], Ba: [4], W: [5, 6], V: [6, 5], Mi: [6], Ol: [4], Ru: [0, 6, 4], U: [0, 6], Ca: [6, 0], Cs: [6, 0], Cw: [2]
};
