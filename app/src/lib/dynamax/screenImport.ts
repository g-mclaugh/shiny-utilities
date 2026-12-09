import { ROW_SIZES, type HpState } from './types';
import type { Run } from './run.svelte';

/** What tools/screen_bridge/bridge.py serves at /state: the latest things it read off the Switch screen. */
export interface ScreenState {
  updated: number;
  screen: string;
  pick: { players: string[]; picks: Record<string, string>; offer: { id: string; name: string }[]; decider: string | null };
  route: { labels: { type: string; x: number; y: number }[]; hearts: number | null; history: { types: string[]; t: number }[]; reaction?: string };
  battle: { foe: string | null; me: string | null; level: number | null; hp: number | null; hpmax: number | null; moves: { name: string | null; pp: number; max: number }[]; t: number } | null;
  bosses: string[];
  map?: {
    rows: { type: string; x: number; y: number; hits: number }[][];
    events: { kind: 'berries' | 'scientist' | 'backpacker'; x: number; y: number; hits: number; after_row: number }[];
  };
  fight?: {
    turn: number; foe_status: 'brn' | 'par' | 'psn' | 'slp' | 'frz' | null; foe_hp: number | null; shockwave: boolean; weak: boolean; pressure: boolean;
    dynamax: { can: string | null; energy: string | null; active: string[]; me_active?: boolean };
    log: { kind: string; who?: string; mon?: string; move?: string; turn: number }[];
  };
}

export const BRIDGE_URL = 'http://localhost:8765/state';

export async function fetchScreen(url = BRIDGE_URL): Promise<ScreenState> {
  const r = await fetch(url, { cache: 'no-store' });
  if (!r.ok) throw new Error(`bridge answered ${r.status}`);
  return r.json();
}

const hpState = (hp: number, max: number): HpState => {
  const f = max > 0 ? hp / max : 1;
  return f <= 0 ? 'fainted' : f >= 0.99 ? 'full' : f > 0.5 ? 'green' : f > 0.2 ? 'yellow' : 'red';
};

/** Fill in the opening draft: who took what, and the options still on offer. Returns a short summary of what changed. */
export function importPick(run: Run, s: ScreenState): string[] {
  const a = run.advisor!;
  const did: string[] = [];
  const names = s.pick.players;
  names.slice(0, run.members.length).forEach((p, k) => {
    const id = s.pick.picks[p];
    if (!id || !a.mon(id) || run.members[k].mon === id) return;
    run.draftGive(k, id);
    did.push(`${k === 0 ? 'You' : p} took ${a.mon(id)!.name}`);
  });
  // the offer on screen is the three still available (picks already made are off it)
  const taken = new Set(Object.values(s.pick.picks));
  const offer = s.pick.offer.map((o) => o.id).filter((id) => a.mon(id) && !taken.has(id)).slice(0, 3);
  if (offer.length) {
    for (let i = 0; i < 3; i++) run.startOptions[i] = offer[i] ?? null;
    did.push(`${offer.length} on offer: ${offer.map((id) => a.mon(id)!.name).join(', ')}`);
  }
  return did;
}

/** Fill in the paths on offer at the fork you are at, from the type labels read off the map. */
export function importRoute(run: Run, s: ScreenState): string[] {
  const f = run.nextFork;
  const want = ROW_SIZES[f];
  const sets = s.route.history.map((h) => h.types.map((t) => t.toLowerCase()));
  const types = [...sets].reverse().find((t) => t.length === want) ?? sets.at(-1);
  const did: string[] = [];
  if (types?.length) {
    types.slice(0, want).forEach((t, k) => run.setOption(f, k, { type: t }));
    did.push(`${types.length} paths: ${types.join(', ')}`);
  }
  const h = s.route.hearts;
  if (h && h >= 1 && h <= 4 && h !== run.hearts) { run.hearts = h; did.push(`${h} hearts`); }
  return did;
}

/** Fill in the fight: the foe, your Pokémon's HP and the PP of its moves. */
export function importBattle(run: Run, s: ScreenState): string[] {
  const b = s.battle, a = run.advisor!;
  const did: string[] = [];
  if (!b) return did;
  if (b.foe && a.mon(b.foe) && run.foe !== b.foe) { run.setFoe(b.foe); did.push(`foe ${a.mon(b.foe)!.name}`); }
  const me = run.me.mon && a.mon(run.me.mon);
  if (me && b.me === run.me.mon) {
    if (b.hp != null && b.hpmax) { const st = hpState(b.hp, b.hpmax); if (st !== run.me.hp) { run.setHp(0, st); did.push(`HP ${b.hp}/${b.hpmax}`); } }
    const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (b.moves.length) {
      const pp = me.moves.map((n, k) => b.moves.find((m) => m.name && norm(m.name) === norm(n))?.pp ?? run.me.pp?.[k] ?? 0);
      if (b.moves.some((m) => m.name)) { run.me.pp = pp; did.push('PP'); }
    }
  }
  return did;
}

/** Fill in what the battle messages told us: the turn, the foe's status, who holds the Dynamax energy, and a shockwave. */
export function importFight(run: Run, s: ScreenState): string[] {
  const f = s.fight, did: string[] = [];
  if (!f) return did;
  const slot = (name?: string | null) => (name ? s.pick.players.findIndex((p) => p.toLowerCase() === name.toLowerCase()) : -1);
  if (f.turn > 0 && f.turn !== run.turn) { run.turn = f.turn; did.push(`turn ${f.turn}`); }
  if (f.foe_status !== run.foeStatus) { run.foeStatus = f.foe_status; did.push(f.foe_status ? `foe ${f.foe_status}` : 'foe cured'); }
  const d = f.dynamax;
  const used = d.active.map(slot).filter((i) => i >= 0);
  const holder = slot(d.energy) >= 0 ? slot(d.energy) : slot(d.can);
  const mine = !!d.me_active || d.active.some((n) => slot(n) === 0);
  if (holder >= 0 && (run.dmx.holder !== holder || run.dmx.active !== mine)) {
    run.dmx = { holder: mine ? 0 : holder, meter: 3, active: mine, left: mine ? Math.max(run.dmx.left, 1) : 0, used };
    did.push(mine ? 'you are Dynamaxed' : `${s.pick.players[holder] ?? 'a teammate'} can Dynamax`);
  }
  if (f.shockwave && !run.abilitiesOff) { run.abilitiesOff = true; run.stages = {}; run.foeStages = {}; did.push('shockwave'); }
  return did;
}

/**
 * Fill in the whole lair from the opening map scroll: the types of every row (2 - 4 - 4 - 1) and the encounters on the lines between rows.
 * Which path leads to which is not read, so a line's encounter is put on the closest paths by position and any link stays "any".
 */
export function importMap(run: Run, s: ScreenState): string[] {
  const m = s.map, did: string[] = [];
  if (!m) return did;
  const rows = m.rows;
  rows.slice(0, ROW_SIZES.length).forEach((r, f) => {
    if (r.length !== ROW_SIZES[f]) return;
    r.forEach((c, k) => run.setOption(f, k, { type: c.type.toLowerCase() }));
    did.push(`row ${f + 1}: ${r.map((c) => c.type.toLowerCase()).join(', ')}`);
  });
  const nearest = (row: { x: number }[], x: number) => row.reduce((b, c, i) => (Math.abs(c.x - x) < Math.abs(row[b].x - x) ? i : b), 0);
  for (const e of m.events) {
    const f = e.after_row, lo = rows[f], up = rows[f + 1];
    if (f < 0 || !lo || !up || lo.length !== ROW_SIZES[f] || up.length !== ROW_SIZES[f + 1]) continue;
    const k = nearest(lo, e.x), j = nearest(up, e.x);
    const old = run.route[f]?.options[k]?.linkEvents ?? {};
    if (old[j] === e.kind) continue;
    run.setOption(f, k, { linkEvents: { ...old, [j]: e.kind } });
    did.push(`${e.kind} on ${lo[k].type.toLowerCase()} → ${up[j].type.toLowerCase()}`);
  }
  return did;
}
