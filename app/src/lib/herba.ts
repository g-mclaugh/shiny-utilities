// Herba Mystica planning. Pure functions; ported 1:1 from the legacy planner so results match.
export const HERBS = ['Sweet', 'Salty', 'Sour', 'Bitter', 'Spicy'] as const;
export type Herb = (typeof HERBS)[number];
export type Stock = Partial<Record<Herb, number>>;
export type PlanMode = 'balance' | 'simple' | 'salt';

export interface PlayerSplit { f: string[]; c: string[]; xf: string[]; xc: string[] }
export interface Recipe { f: [string, number][]; c: string[]; p0: number; s?: Record<string, PlayerSplit[]> }
/** type -> herba-combo key ("Salty+Sweet") -> recipe */
export type Solved = Record<string, Record<string, Recipe>>;

/** Canonical key for a Herba pair: sorted so "Sweet+Salty" and "Salty+Sweet" match. */
export const pk = (k: string) => k.split('+').sort().join('+');
export const rcost = (r: Recipe) => r.f.length + r.c.length;

export function normalizeSolved(raw: Solved): Solved {
  const out: Solved = {};
  for (const t in raw) { out[t] = {}; for (const k in raw[t]) out[t][pk(k)] = raw[t][k]; }
  return out;
}

export const stockOf = (s: Stock) => HERBS.map((h) => s[h] ?? 0);
export const hasStock = (s: Stock) => stockOf(s).some((n) => n > 0);

export function afford(key: string, s: Stock): boolean {
  const need: Record<string, number> = {};
  key.split('+').forEach((h) => (need[h] = (need[h] ?? 0) + 1));
  return Object.entries(need).every(([h, n]) => (s[h as Herb] ?? 0) >= n);
}

export interface Opt { k: string; r: Recipe; use: number[] }
export interface Plan { items: string[]; best: Opt[] | null; cut: boolean; stock: number[] }

/**
 * Choose a Herba pair for each wanted sandwich so the whole batch fits the stock.
 * balance: even out leftovers (drain the biggest pile first); simple: fewest ingredients; salt: spare Salty.
 */
export function planSandwiches(solved: Solved, wants: Record<string, number>, stockObj: Stock, mode: PlanMode): Plan {
  const items: string[] = [];
  Object.entries(wants).forEach(([t, n]) => { for (let i = 0; i < n; i++) items.push(t); });
  const stock = stockOf(stockObj);
  const ocost = (o: Opt, rem: number[]) =>
    mode === 'balance' ? o.use.reduce((a, u, x) => a + u * u - 2 * rem[x] * u, 0) * 100 + rcost(o.r) : (mode === 'salt' ? 100 * o.use[1] : 0) + rcost(o.r);
  const opt = (t: string): Opt[] =>
    Object.entries(solved[t] ?? {})
      .map(([k, r]) => ({ k, r, use: HERBS.map((h) => k.split('+').filter((x) => x === h).length) }))
      .sort((a, b) => ocost(a, stock) - ocost(b, stock));
  const O: Record<string, Opt[]> = {};
  items.forEach((t) => (O[t] = O[t] ?? opt(t)));
  items.sort((a, b) => (a === b ? 0 : O[a].length - O[b].length || a.localeCompare(b)));
  const minc = items.map((t) => (O[t][0] ? ocost(O[t][0], stock) : 0));
  const suffix = [0];
  for (let i = items.length - 1; i >= 0; i--) suffix[items.length - i] = suffix[items.length - i - 1] + minc[i];
  let best: Opt[] | null = null, bc = Infinity, nodes = 0, cut = false;
  const cur: Opt[] = [];
  (function dfs(i: number, rem: number[], c: number, lastJ: number) {
    if (nodes++ > 300000) { cut = true; return; }
    if (i === items.length) { if (c < bc) { bc = c; best = cur.slice(); } return; }
    if (c + suffix[items.length - i] >= bc) return;
    const same = i > 0 && items[i] === items[i - 1];
    for (let j = same ? lastJ : 0; j < O[items[i]].length; j++) {
      const o = O[items[i]][j];
      if (o.use.some((u, x) => u > rem[x])) continue;
      cur[i] = o;
      dfs(i + 1, rem.map((v, x) => v - o.use[x]), c + ocost(o, rem), j);
      if (cut && best) return;
    }
  })(0, stock, 0, 0);
  return { items, best, cut, stock };
}
