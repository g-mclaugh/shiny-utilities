/** Sword/Shield Max Raid den lookup. Data: Serebii (see data/swsh_dens.json). */
export type Game = 'sword' | 'shield' | 'both';
export interface SMon { d: number; n: string; file: string; fl?: string }
export interface Den { n: number; kind: 'common' | 'rare'; sword: string[]; shield: string[] }
export interface Loc { id: string; name: string; region: string; dens: Den[] }
export interface DenData { source: string; regions: { id: string; name: string }[]; mons: Record<string, SMon>; locations: Loc[] }

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
export const label = (m: SMon) => (m.fl ? (m.fl === 'G-Max' ? `${m.n} (G-Max)` : `${m.fl} ${m.n}`) : m.n);
const has = (den: Den, key: string, g: Game) => (g !== 'shield' && den.sword.includes(key)) || (g !== 'sword' && den.shield.includes(key));
/** Which game(s) the species can appear in for this den. */
export const gamesFor = (den: Den, key: string): 'both' | 'sword' | 'shield' | null => {
  const s = den.sword.includes(key), h = den.shield.includes(key);
  return s && h ? 'both' : s ? 'sword' : h ? 'shield' : null;
};
/** Species keys that can appear in a den for the chosen game, in listed order. */
export const monsIn = (den: Den, g: Game) => [...new Set([...(g !== 'shield' ? den.sword : []), ...(g !== 'sword' ? den.shield : [])])];

export interface Hit { loc: Loc; den: Den; games: 'both' | 'sword' | 'shield' }
export interface Found { key: string; mon: SMon; hits: Hit[] }

/** Every den one species (by key) can spawn in. */
export function densOf(data: DenData, key: string, g: Game): Hit[] {
  const hits: Hit[] = [];
  for (const loc of data.locations) for (const den of loc.dens) if (has(den, key, g)) hits.push({ loc, den, games: gamesFor(den, key)! });
  return hits;
}

/** All dens a species can spawn in. Matches the start of a name or a dex number; regional forms and G-Max count as their own entries. */
export function findDens(data: DenData, query: string, g: Game): Found[] {
  const q = fold(query.trim());
  if (!q) return [];
  const out: Found[] = [];
  for (const [key, mon] of Object.entries(data.mons)) {
    if (!(fold(mon.n).startsWith(q) || String(mon.d) === q || fold(label(mon)).startsWith(q))) continue;
    const hits = densOf(data, key, g);
    if (hits.length) out.push({ key, mon, hits });
  }
  return out.sort((a, b) => a.mon.d - b.mon.d || a.key.localeCompare(b.key));
}
export const regionsOf = (found: Found[]) => [...new Set(found.flatMap((f) => f.hits.map((h) => h.loc.region)))];
export const locationsOf = (found: Found[]) => [...new Set(found.flatMap((f) => f.hits.map((h) => h.loc.id)))];
