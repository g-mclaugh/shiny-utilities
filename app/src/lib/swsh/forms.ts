/** Other forms of a species worth showing next to its normal and shiny sprites (gender differences and similar), from `data/mon_forms.json`. */
export interface FormEntry { label: string; file: string }
/** Keyed by national dex number. `base` names the default form ("Male"), `forms` the others; each file exists under assets/sprites/home/{normal,shiny}. */
export type FormsData = Record<string, { base: string | null; forms: FormEntry[] }>;

const METHOD_ICONS: [RegExp, string][] = [
  [/fishing/i, '🎣'], [/water|sharpedo|swamp/i, '🌊'], [/sky/i, '🕊️'], [/grass/i, '🌿'], [/berry/i, '🍒'],
  [/curry/i, '🍛'], [/underground/i, '⛏️'], [/special/i, '⭐']
];
export const methodIcon = (method: string) => METHOD_ICONS.find(([re]) => re.test(method))?.[1] ?? '👣';

/** Index follows `WildData.weathers`: 0 all, 1 normal, 2 overcast, 3 raining, 4 thunderstorm, 5 intense sun, 6 snowing, 7 snowstorm, 8 sandstorm, 9 fog. */
const WEATHER_ICONS = ['', '🌤️', '☁️', '🌧️', '⛈️', '☀️', '🌨️', '❄️', '🏜️', '🌫️'];
export const weatherIcon = (w: number) => WEATHER_ICONS[w] ?? '';

let cache: Promise<FormsData> | null = null;
/** Loads `data/mon_forms.json` once for the whole app (the card asks for it the first time one opens). */
export function loadForms(load: <T>(path: string) => Promise<T>): Promise<FormsData> {
  return (cache ??= load<FormsData>('data/mon_forms.json').catch(() => ({} as FormsData)));
}
