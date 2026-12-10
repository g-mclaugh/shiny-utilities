import { ROW_SIZES, passEnergy, type HpState, type RouteEvent, type Status } from './types';
import { MAX_MOVES, GMAX_MOVES, basePP } from './calc';
import type { Run } from './run.svelte';

/** What tools/screen_bridge/bridge.py serves at /state: the latest things it read off the Switch screen. */
export interface ScreenState {
  updated: number;
  screen: string;
  pick: { players: string[]; picks: Record<string, string>; offer: { id: string; name: string }[]; decider: string | null };
  route: { labels: { type: string; x: number; y: number }[]; hearts: number | null; history: { types: string[]; t: number }[]; reaction?: string; /** the last map frame showed the "which path" prompt (the vote is on), not just a panning map */ choosing?: boolean; /** when that was (s) */ t?: number };
  battle: { foe: string | null; me: string | null; level: number | null; hp: number | null; hpmax: number | null; moves: { name: string | null; pp: number; max: number }[]; t: number } | null;
  bosses: string[];
  fight_no?: number;
  /** the party panel on the map: the HP bar share of each member (null = no panel) */
  party?: ({ hp: number } | null)[];
  /** a member's icon on the party panel changed (they swapped to a new Pokémon): numbered like the battle events */
  swaps?: { n: number; slot: number; t: number }[];
  /** "was blown out of the den" / out of hearts was shown this run */
  lost?: boolean;
  encounter?: { id: number; kind: 'scientist' | 'backpacker'; offer: string[]; cursor: string | null; text?: string | null } | null;
  catch?: { id: number; text: string; who: string | null; balls?: number | null } | null;
  map?: {
    rows: { type: string; x: number; y: number; hits: number }[][];
    events: { kind: 'berries' | 'scientist' | 'backpacker'; x: number; y: number; hits: number; after_row: number }[];
  };
  /** read off the stitched opening scroll: which path leads to which, the crossroads and the encounters on the lines (f = row of the fight, k = path, j = path of the next row; j null = the line into its crossroads) */
  lair?: {
    links: number[][][];
    cross: { x: number; y: number; sources: [number, number][] }[];
    events: { kind: 'berries' | 'scientist' | 'backpacker'; f: number; k: number; j: number | null }[];
    spots?: ({ name: string; score: number }[] | null)[][];
  };
  fight?: {
    turn: number; foe_status: 'brn' | 'par' | 'psn' | 'slp' | 'frz' | null; foe_hp: number | null; shockwave: boolean; weak: boolean; pressure: boolean;
    dynamax: { can: string | null; energy: string | null; active: string[]; me_active?: boolean; ready?: boolean | null };
    log: { kind: string; who?: string; mon?: string; move?: string; text?: string; turn: number; n?: number }[];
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
/** The run is under way (a fight has started or been won): the lair is already known and later map frames must not rewrite it. */
const underway = (run: Run) => run.battle > 1 || run.fightDone || !!run.foe;
/** Set a path's type from the screen. Once the run is under way only an empty path is filled: a later frame shows other rows (the next fork) and misreads must never overwrite an earlier fight. */
function putType(run: Run, f: number, k: number, type: string): boolean {
  const cur = run.route[f]?.options[k]?.type;
  // once every path of the lair has a type the map is complete: the camera scrolling back down (or any later frame) must not rewrite it.
  // A wrong one is cleared by hand ("Clear" on the path) and then filled again from the screen.
  const complete = [0, 1, 2].every((r) => run.route[r].options.length >= ROW_SIZES[r] && run.route[r].options.slice(0, ROW_SIZES[r]).every((o) => o.type));
  if (cur === type || (cur && (underway(run) || complete))) return false;
  run.setOption(f, k, { type });
  return true;
}

export function importRoute(run: Run, s: ScreenState): string[] {
  const f = run.nextFork;
  const want = ROW_SIZES[f];
  const sets = s.route.history.map((h) => h.types.map((t) => t.toLowerCase()));
  const types = [...sets].reverse().find((t) => t.length === want) ?? sets.at(-1);
  const did: string[] = [];
  if (types?.length) {
    const set = types.slice(0, want).map((t, k) => putType(run, f, k, t)).filter(Boolean).length;
    if (set) did.push(`${types.length} paths: ${types.join(', ')}`);
  }
  const h = s.route.hearts;
  if (h && h >= 1 && h <= 4 && h !== run.hearts) { run.hearts = h; did.push(`${h} hearts`); }
  return did;
}

/**
 * The bridge counts the fights it has seen (`fight_no`). When a battle is on screen that is further on than the page thinks, the page missed
 * the end of the fight before (a late or lost win), so record that win and move on to the new fight at once, instead of staying on "continue
 * to fight 2" with the next foe mixed in.
 */
export function syncFight(run: Run, s: ScreenState): string[] {
  const b = s.battle, no = Math.min(4, s.fight_no ?? 0);
  // a different foe on screen after a win: the next fight has begun, whatever the bridge counted (a crossroads or an encounter in between)
  if (b?.foe && !run.lost && run.fightDone && run.battle < 4 && run.lastFoe && b.foe !== run.lastFoe && s.updated - b.t <= 4 && run.advisor!.mon(b.foe)) {
    run.nextBattle();
    return [`fight ${run.battle}`];
  }
  if (!b?.foe || !no || run.lost || run.battle >= no || s.updated - b.t > 4) return [];
  if (!run.fightDone && b.foe === run.foe) return []; // the same foe: a miscounted fight, not a new one
  const did: string[] = [];
  if (!run.fightDone && run.foe) { run.defeated(); did.push(`${run.advisor!.mon(run.lastFoe)?.name ?? 'foe'} defeated`); }
  while (run.battle < no) run.nextBattle();
  did.push(`fight ${run.battle}`);
  return did;
}

/** Fill in the fight: the foe, your Pokémon's HP and the PP of its moves. */
export function importBattle(run: Run, s: ScreenState): string[] {
  const b = s.battle, a = run.advisor!;
  const did: string[] = [];
  if (!b) return did;
  did.push(...syncFight(run, s));
  // a foe fixed by hand stays fixed for the fight: the screen read it wrong once and would only do so again
  if (b.foe && a.mon(b.foe) && run.foe !== b.foe && run.foeLocked !== run.battle) {
    // the boss fight can start on screen before the page was told: move to it (and finish a fight 3 it never saw end)
    if (b.foe === run.target && run.battle < 4) run.enterBoss();
    run.setFoe(b.foe); did.push(`foe ${a.mon(b.foe)!.name}`);
  }
  const me = run.me.mon && a.mon(run.me.mon);
  // the name alone cannot tell a regional form (Marowak / Alolan Marowak), so the same species counts as the same Pokémon
  if (me && b.me && (b.me === run.me.mon || a.mon(b.me)?.dex === me.dex)) {
    if (b.hp != null && b.hpmax) { const st = hpState(b.hp, b.hpmax); if (st !== run.me.hp) { run.setHp(0, st); did.push(`HP ${b.hp}/${b.hpmax}`); } }
    const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, '');
    // Dynamaxed, the menu lists Max Moves (they spend the PP of the move they replace) so the names no longer match: the battle text keeps PP then
    if (b.moves.length && !s.fight?.dynamax.me_active) {
      const base = run.me.pp ?? basePP(me, a.d.moves);
      const pp = me.moves.map((n, k) => b.moves.find((m) => m.name && norm(m.name) === norm(n))?.pp ?? base[k] ?? 0);
      if (b.moves.some((m) => m.name && me.moves.some((n) => norm(n) === norm(m.name!))) && pp.some((v, k) => v !== base[k])) { run.me.pp = pp; did.push('PP'); }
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
  const n = run.members.length;
  const used = d.active.map(slot).filter((i) => i >= 0);
  // your own Max Moves from the battle text ("Houndoom used Max Flare!", no owner in front): three of them and your Dynamax is over
  const myMax = f.log.filter((e) => e.kind === 'used' && /^(g-)?max /i.test(e.move ?? '') && !splitWho(e.mon ?? '').foeish && (!(e.who ?? splitWho(e.mon ?? '').owner) || slot(e.who ?? splitWho(e.mon ?? '').owner) === 0)).length;
  const mine = !!d.me_active || d.active.some((n) => slot(n) === 0) || (myMax > 0 && myMax < 3);
  // A real player's Dynamax lasts 3 turns from their first Max Move, and the energy stays with them until it ends (or the fight is won)
  const firstMax = new Map<number, { turn: number; n: number }>();
  for (const e of f.log) if (e.kind === 'used' && /^max /i.test(e.move ?? '') && e.who) { const k = slot(e.who); if (k > 0 && !firstMax.has(k)) firstMax.set(k, { turn: e.turn, n: e.n ?? 0 }); }
  const going = [...firstMax].filter(([, v]) => f.turn <= v.turn + 2).sort((x, y) => y[1].turn - x[1].turn)[0];
  // who the energy is with, from the latest message about it ("X can Dynamax now" = full meter, "energy gathered around X" = still charging)
  const gate = f.log.filter((e) => e.kind === 'canmax' || e.kind === 'energy').sort((x, y) => (y.n ?? 0) - (x.n ?? 0))[0];
  const gateSlot = gate ? slot((gate as { who?: string }).who) : -1;
  if (mine) {
    const left = myMax > 0 ? 3 - myMax : run.dmx.active && run.dmx.holder === 0 ? Math.max(1, run.dmx.left) : 3;
    if (run.dmx.holder !== 0 || !run.dmx.active || run.dmx.left !== left) {
      const was = run.dmx.holder === 0 && run.dmx.active;
      run.dmx = { holder: 0, meter: 3, active: true, left, used: [...new Set([...used, 0])] };
      if (!was) did.push('you are Dynamaxed');
    }
  } else if (run.dmx.active && run.dmx.holder === 0 && myMax >= 3) {
    // your three turns are over: the energy passes on and the meter starts again
    run.dmx = { holder: passEnergy(0, n, [...used, 0]), meter: 0, active: false, left: 0, used: [...new Set([...used, 0])] };
    did.push('your Dynamax is over');
  } else if (run.dmx.active && run.dmx.holder === 0 && !going) {
    // the screen has not shown the end of your Dynamax: keep it going rather than flip back and forth
  } else if (going) {
    const [k, v] = going, left = Math.max(1, Math.min(3, v.turn + 3 - f.turn));
    if (!run.dmx.active || run.dmx.holder !== k || run.dmx.left !== left) {
      run.dmx = { holder: k, meter: 3, active: true, left, used: [...new Set([...used, k])] };
      did.push(`${s.pick.players[k] ?? 'a teammate'} is Dynamaxed (${left} turn${left === 1 ? '' : 's'} left)`);
    }
  } else {
    const holder = gate ? gateSlot : slot(d.energy) >= 0 ? slot(d.energy) : slot(d.can);
    const full = gate ? gate.kind === 'canmax' : holder >= 0 && holder === slot(d.can);
    const over = [...firstMax].filter(([k, v]) => k === run.dmx.holder && f.turn > v.turn + 2 && (gate?.n ?? 0) < v.n)[0];
    if (over) {
      // their three turns are over but the screen has not said where the energy went: it passes on, and the meter starts again
      const to = passEnergy(over[0], n, used);
      run.dmx = { holder: to, meter: 0, active: false, left: 0, used: [...new Set([...used, over[0]])] };
      did.push(`${s.pick.players[over[0]] ?? 'a teammate'}'s Dynamax is over`);
    } else if (holder >= 0 && (run.dmx.holder !== holder || run.dmx.active || (full && run.dmx.meter < 3))) {
      run.dmx = { holder, meter: full ? 3 : run.dmx.holder === holder && !run.dmx.active ? run.dmx.meter : 1, active: false, left: 0, used };
      did.push(full ? `${s.pick.players[holder] ?? 'a teammate'} can Dynamax` : `the energy is with ${s.pick.players[holder] ?? 'a teammate'}`);
    }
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
    const set = r.map((c, k) => putType(run, f, k, c.type.toLowerCase())).filter(Boolean).length;
    if (set) did.push(`row ${f + 1}: ${r.map((c) => c.type.toLowerCase()).join(', ')}`);
  });
  const nearest = (row: { x: number }[], x: number) => row.reduce((b, c, i) => (Math.abs(c.x - x) < Math.abs(row[b].x - x) ? i : b), 0);
  for (const e of s.lair || underway(run) ? [] : m.events) {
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

/**
 * Fill in which path leads to which, the crossroads and the encounters on every line, as read from the whole map picture.
 * Only done when the shape fits the lair (2 - 4 - 4 fights, then the boss).
 */
export function importLair(run: Run, s: ScreenState): string[] {
  const L = s.lair;
  if (!L || L.links.length !== ROW_SIZES.length - 1 || L.links.some((r, f) => r.length !== ROW_SIZES[f])) return [];
  const did: string[] = [];
  const g: Record<string, { name: string; score: number }[]> = {};
  // an empty guess list still counts: the spot has a silhouette, so "Name it" is offered even when nothing in the library matches yet
  L.spots?.forEach((r, f) => r.forEach((c, k) => { if (c) g[`${f},${k}`] = c; }));
  run.spotGuess = g;
  L.links.forEach((r, f) => r.forEach((l, k) => {
    if (f < ROW_SIZES.length - 2) run.setOption(f, k, { links: l.slice(), linksGuess: false });
  }));
  did.push(`paths: ${L.links.slice(0, -1).map((r) => r.map((l) => l.map((j) => 'ABCD'[j]).join('')).join(' / ')).join(' | ')}`);
  for (const c of L.cross) for (const [f, k] of c.sources) run.setOption(f, k, { cross: true });
  if (L.cross.length) did.push(`${L.cross.length} crossroads`);
  const lin: Record<string, Record<number, RouteEvent>> = {};
  for (const e of L.events) {
    if (e.j === null) { run.setOption(e.f, e.k, { post: e.kind }); did.push(`${e.kind} before the crossroads`); continue; }
    (lin[`${e.f},${e.k}`] ??= {})[e.j] = e.kind;
    did.push(`${e.kind} on ${e.f + 1}${'ABCD'[e.k]} → ${e.f === ROW_SIZES.length - 2 ? 'boss' : `${e.f + 2}${'ABCD'[e.j]}`}`);
  }
  for (const [key, ev] of Object.entries(lin)) {
    const [f, k] = key.split(',').map(Number);
    run.setOption(f, k, { linkEvents: { ...(run.route[f]?.options[k]?.linkEvents ?? {}), ...ev } });
  }
  return did;
}

/** A guess is shown only when it clearly beats the next one. */
export function spotPick(guesses: { name: string; score: number }[] | undefined): string | null {
  const [a, b] = guesses ?? [];
  return a && a.score >= 0.7 && (!b || a.score - b.score >= 0.06) ? a.name : null;
}

/** Tell the bridge which Pokemon stands at a spot, so it keeps that silhouette for next time. */
export async function labelSpot(f: number, k: number, name: string): Promise<boolean> {
  try {
    const r = await fetch(`${BRIDGE_URL.replace('/state', '/label')}?f=${f}&k=${k}&name=${encodeURIComponent(name)}`);
    return !!(await r.json()).ok;
  } catch { return false; }
}

/** What the app remembers between reads of the screen (which events it has already acted on). */
export interface Memo { lastEvent: number | null; encounter: number; cursor: string | null; catchId: number; ready: boolean | null | undefined; lastMove: number | null; lastSwap: number | null }
export const newMemo = (): Memo => ({ lastEvent: null, encounter: 0, cursor: null, catchId: 0, ready: undefined, lastMove: null, lastSwap: null });

const nrm = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, '');
/** "Ridley's Alcremie" / "The opposing Giratina" / "Alcremie": who it belongs to (if said) and the species. */
export function splitWho(text: string): { owner: string | null; species: string; foeish: boolean } {
  let t = text.trim().replace(/[!.]+$/, '');
  const foeish = /^(the )?(opposing|wild|foe)\b/i.test(t);
  t = t.replace(/^(the )?(opposing|wild|foe)\s+/i, '');
  const m = t.match(/^(.+?)['’]s\s+(.+)$/);
  return m ? { owner: m[1], species: m[2], foeish } : { owner: null, species: t, foeish };
}

/** The slot (0 = you) of a player named on screen, using the names read on the draft screen; -1 if unknown. */
export const slotOf = (s: ScreenState, name?: string | null) => (name ? s.pick.players.findIndex((p) => nrm(p) === nrm(name)) : -1);

/**
 * Make sure the fight just won is recorded when the screen has moved on to something that only follows a win (the path choice, the
 * scientist, the Backpacker, the swap prompt). `fight_no` counts the fights the bridge has seen this run.
 */
export function ensureDefeated(run: Run, s: ScreenState): string[] {
  if (run.fightDone || run.lost || !run.foe || run.battle > 4) return [];
  if (!s.fight_no || s.fight_no < run.battle) return [];
  // A battle frame seen a moment ago means the fight is still going: a misread frame (a menu that looks like the map, a word that looks like
  // the swap prompt) must not jump to the After tab. The fight is only over once the battle has been off screen for a few seconds.
  if (s.battle && s.battle.t > 0 && s.updated - s.battle.t < 4) return [];
  // the map counts only while its "which path" prompt is up
  if (s.screen === 'route' && s.route.choosing === false) return [];
  run.defeated();
  return [`${run.advisor!.mon(run.lastFoe)?.name ?? 'foe'} defeated`];
}

/** Faints, revives and the foe going down, from the battle messages. Events already acted on are skipped (each has a number). */
export function importFaints(run: Run, s: ScreenState, memo: Memo): string[] {
  const log = s.fight?.log ?? [], did: string[] = [], a = run.advisor!;
  const top = log.reduce((m, e) => Math.max(m, e.n ?? 0), 0);
  if (memo.lastEvent == null) { memo.lastEvent = top; return did; } // what happened before the page was opened is not replayed
  for (const e of log) {
    if (!e.n || e.n <= memo.lastEvent) continue;
    if (e.kind === 'fainted' && e.mon) {
      const w = splitWho(e.mon), sp = nrm(w.species);
      const foe = a.mon(run.foe);
      const slot = run.memberOf(null, slotOf(s, w.owner));
      const mine = slot >= 0 ? slot : run.members.findIndex((m) => m.mon && nrm(a.mon(m.mon)!.name) === sp);
      const isFoe = !!foe && nrm(foe.name) === sp && (w.foeish || mine < 0 || (s.fight?.foe_hp != null && s.fight.foe_hp < 0.05 && slot < 0 && !w.owner));
      if (isFoe && !run.fightDone) { run.defeated(); did.push(`${foe!.name} defeated`); }
      else if (mine >= 0) { run.faint(mine); did.push(`${run.name(mine)}'s ${a.mon(run.members[mine].mon)?.name ?? 'Pokémon'} fainted`); }
    } else if (e.kind === 'revived' && e.who) {
      const i = slotOf(s, e.who);
      if (i >= 0) run.revive(i);
    } else if ((e.kind === 'status' || e.kind === 'cured') && e.mon) {
      // a status on one of your team (the foe's comes with the fight state): "Houndoom was burned!" / "Ivysaur woke up!"
      const w = splitWho(e.mon), sp = nrm(w.species), bySlot = run.memberOf(null, slotOf(s, w.owner));
      const i = bySlot >= 0 ? bySlot : run.members.findIndex((m) => m.mon && nrm(a.mon(m.mon)!.name) === sp);
      if (i >= 0 && !w.foeish) {
        const st = e.kind === 'cured' ? null : STATUS_WORDS(e.text ?? '');
        if (e.kind === 'cured' || st) { run.setStatusQuiet(i, st); did.push(`${run.name(i)}: ${st ?? 'status cured'}`); }
      }
    }
  }
  memo.lastEvent = Math.max(memo.lastEvent, top);
  // the last heart went: the run is over (the den throws you out), even if the screen never says so
  if (did.some((d) => d.endsWith('fainted')) && run.hearts <= 0 && !run.lost) { run.loseRun(); did.push('no hearts left: run over'); }
  return did;
}

const STATUS_WORDS = (t: string): Status | null =>
  /burn/i.test(t) ? 'brn' : /paralyz/i.test(t) ? 'par' : /poison/i.test(t) ? 'psn' : /sleep|asleep/i.test(t) ? 'slp' : /frozen|freez/i.test(t) ? 'frz' : null;

/**
 * Scientist and Backpacker screens: show the matching card at once (swap or skip; the best of the five items), and when the item
 * screen is left, record the item the cursor was on as yours (tap it again on the card to undo, e.g. if you backed out).
 */
export function importEncounter(run: Run, s: ScreenState, memo: Memo): string[] {
  const did: string[] = [], e = s.encounter;
  if (s.screen !== 'items' && memo.cursor) {
    const item = memo.cursor; memo.cursor = null;
    if (run.members[0].mon && run.members[0].item !== item) { run.giveItem(0, item); did.push(`you took ${item}`); }
    if (run.live?.kind === 'backpacker') run.liveDone = true;
  }
  if (!e || (s.screen !== 'items' && s.screen !== 'scientist')) return did;
  did.push(...ensureDefeated(run, s));
  // these screens are read twice before they count and only ever follow a win: if the win was never recorded, record it now
  if (!run.fightDone && run.foe && !run.lost && run.battle <= 3 && (s.fight_no ?? 0) >= run.battle && !(s.battle && s.updated - s.battle.t < 1.5)) { run.defeated(); did.push(`${run.advisor!.mon(run.lastFoe)?.name ?? 'foe'} defeated`); }
  const isNew = e.id !== memo.encounter;
  if (isNew) { memo.encounter = e.id; did.push(e.kind === 'scientist' ? 'scientist: swap or skip?' : `Backpacker offers ${e.offer.join(', ')}`); }
  run.meet(e.kind, e.offer);
  if (isNew) run.recordEncounter(e.kind);
  if (e.kind === 'backpacker') memo.cursor = e.cursor ?? memo.cursor;
  return did;
}

/** The swap prompt after a win: if the text names a teammate who took the Pokémon, record it (a CPU that grabs it when you skip). */
export function importCatch(run: Run, s: ScreenState, memo: Memo): string[] {
  const c = s.catch, did: string[] = [];
  if (!c || s.screen !== 'catch') return did;
  // Premier Balls come up after EVERY fight (you catch what you beat), so they say nothing about the boss by themselves. But when the bridge has
  // counted four fights, this one is the boss: record it even if the app was never told the boss fight began.
  if ((s.fight_no ?? 0) >= 4 && run.target && !(run.battle >= 4 && run.fightDone) && !run.lost && (!s.battle || s.updated - s.battle.t >= 3)) {
    run.bossBeaten();
    did.push(`${run.advisor!.mon(run.target)?.name ?? 'boss'} defeated`);
    return did;
  }
  did.push(...ensureDefeated(run, s));
  if (c.id === memo.catchId) return did;
  memo.catchId = c.id;
  const i = slotOf(s, c.who);
  if (run.fightDone && run.lastFoe && run.claimed == null && i >= 0 && /swap|took|take|join|exchang/i.test(c.text)) { run.claimBy(i); did.push(`${run.name(i)} took ${run.advisor!.mon(run.lastFoe)?.name}`); }
  else if (/ran away|fled|let it go|no one|nobody/i.test(c.text) && run.claimed == null) { run.claimed = ''; did.push('nobody took it'); }
  return did;
}

/**
 * Keep the Dynamax meter in step with the command menu: the Dynamax button is shown only when you can Dynamax. If the app thinks your
 * Dynamax is ready and the button is missing the meter is not full (the exact fill is not read, so it is set to 2/3 and corrected as
 * turns pass); if the button is there and the app disagrees, it is ready.
 */
export function importMeter(run: Run, s: ScreenState, memo: Memo): string[] {
  const r = s.fight?.dynamax.ready;
  if (r === undefined || r === null || r === memo.ready) return [];
  memo.ready = r;
  const d = run.dmx;
  if (r === false && !d.active && d.holder === 0 && d.meter >= 3) { run.dmx = { ...d, meter: 2 }; return ['Dynamax not ready yet (meter 2/3)']; }
  if (r === true && !d.active && (d.holder !== 0 || d.meter < 3)) { run.dmx = { ...d, holder: 0, meter: 3 }; return ['Dynamax ready']; }
  return [];
}

/** The run ended early (the storm blew you out of the den): go to the end screen with what was beaten so far. */
export function importLost(run: Run, s: ScreenState): string[] {
  if (run.lost || !run.me.mon || (run.battle === 1 && !run.foe)) return [];
  if (s.lost) { run.loseRun(); return ['blown out of the den: run over']; }
  // a new run's first screens (the guide's questions, the boss list) while this one never reached its end: it was cut short
  if ((s.screen === 'lobby' || s.screen === 'boss_pick') && run.foe && !(run.battle >= 4 && run.fightDone)) { run.loseRun(); return ['the run ended early: on to the After tab']; }
  return [];
}

/** The reward and "sent to a Box" screens only come at the very end: if the run was not lost, the boss was beaten (and is part of the shiny check). */
export function importEnd(run: Run, s: ScreenState): string[] {
  if (s.screen !== 'end' || s.lost || run.lost || !run.target || (run.battle >= 4 && run.fightDone)) return [];
  // the reward screens before the fourth fight was seen: thrown out of the den early, not a win
  if ((s.fight_no ?? 0) < 4) { if (!run.me.mon || !run.foe) return []; run.loseRun(); return ['thrown out of the den early: run over']; }
  run.bossBeaten();
  return [`${run.advisor!.mon(run.target)?.name ?? 'boss'} defeated`];
}


const nmv = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, '');
/** Which of your Pokémon's moves a "used" line names. A Max Move is matched by type (Max Flutterby = your Bug move); Max Guard = a status move. */
export function moveIndex(run: Run, name: string): { k: number; max: boolean } | null {
  const a = run.advisor!, mon = a.mon(run.me.mon);
  if (!mon) return null;
  const direct = mon.moves.findIndex((n) => nmv(n) === nmv(name));
  if (direct >= 0) return { k: direct, max: false };
  const max = /^(g-)?max /i.test(name.trim());
  if (!max) return null;
  const left = run.me.pp ?? basePP(mon, a.d.moves);
  const cands = mon.moves.map((n, k) => ({ k, mv: a.move(n) })).filter((x) => x.mv);
  const g = Object.entries(GMAX_MOVES).find(([, v]) => nmv(v.name) === nmv(name));
  const guard = /max guard/i.test(name);
  const pick = cands.filter(({ mv }) => (guard ? mv!.cat === 'status' : g ? mv!.type === g[1].type && mv!.cat !== 'status' : mv!.cat !== 'status' && nmv(MAX_MOVES[mv!.type]?.name ?? '') === nmv(name)));
  const best = pick.find(({ k }) => left[k] > 0) ?? pick[0];
  return best ? { k: best.k, max: true } : null;
}

/**
 * Your moves, read from the battle text: "<your Pokémon> used <move>!" means it really ran, so its PP is spent now (and not when the turn is
 * tapped, which is wrong when you or the foe fainted before your turn). A Max Move also tells that you are Dynamaxed.
 */
export function importMoves(run: Run, s: ScreenState, memo: Memo): string[] {
  const log = s.fight?.log ?? [], did: string[] = [], a = run.advisor!;
  const top = log.reduce((m, e) => Math.max(m, e.n ?? 0), 0);
  if (memo.lastMove == null) { memo.lastMove = top; return did; }
  const mine = a.mon(run.me.mon);
  if (!mine) { memo.lastMove = Math.max(memo.lastMove, top); return did; }
  for (const e of log) {
    if (!e.n || e.n <= memo.lastMove || e.kind !== 'used' || !e.mon || !e.move) continue;
    const w = splitWho(e.mon);
    const owner = e.who ?? w.owner;
    if (w.foeish || (owner && slotOf(s, owner) !== 0)) continue;
    const sp = nmv(w.species);
    if (!(sp === nmv(mine.name) || sp.includes(nmv(mine.name)) || nmv(mine.name).includes(sp))) continue;
    const hit = moveIndex(run, e.move.replace(/[!.]+$/, ''));
    if (!hit) continue;
    if (hit.max && !(run.dmx.active && run.dmx.holder === 0)) {
      const used = log.filter((x) => x.kind === 'used' && x.n && x.n <= e.n! && /^(g-)?max /i.test(x.move ?? '') && !x.who && !splitWho(x.mon ?? '').foeish && nmv(splitWho(x.mon ?? '').species) === sp).length;
      run.dmx = { holder: 0, meter: 3, active: true, left: Math.max(1, 4 - used), used: [...new Set([...(run.dmx.used ?? []), 0])] };
      did.push('you are Dynamaxed');
    }
    run.spendMove(hit.k, hit.max);
    did.push(`${e.move.replace(/[!.]+$/, '')}: ${run.me.pp?.[hit.k] ?? '?'} PP left`);
  }
  memo.lastMove = Math.max(memo.lastMove, top);
  return did;
}

/** The party panel on the map shows every member's HP bar: keep the team's HP in step between fights (no heart is charged for it). */
export function importParty(run: Run, s: ScreenState): string[] {
  const p = s.party;
  if (!p?.length || s.screen !== 'route') return [];
  const did: string[] = [];
  p.forEach((c, i) => {
    const m = run.members[i];
    if (!c || !m?.mon || c.hp < 0.02) return;
    const st = hpState(c.hp, 1);
    if (m.hp !== st && m.hp !== 'fainted') { run.setHpQuiet(i, st); did.push(`${run.name(i)} HP ${Math.round(c.hp * 100)}%`); }
  });
  return did;
}

/** A member's icon on the party panel changed after a win: they swapped to the Pokémon just beaten (a CPU grabs it, or a person took it). */
export function importSwaps(run: Run, s: ScreenState, memo: Memo): string[] {
  const sw = s.swaps ?? [], top = sw.reduce((m, e) => Math.max(m, e.n), 0), did: string[] = [];
  if (memo.lastSwap == null) { memo.lastSwap = top; return did; }
  for (const e of sw) {
    if (e.n <= memo.lastSwap) continue;
    if (run.fightDone && run.lastFoe && run.claimed == null && e.slot >= 0 && e.slot < run.members.length) {
      run.claimBy(e.slot);
      did.push(`${run.name(e.slot)} took ${run.advisor!.mon(run.lastFoe)?.name}`);
    }
  }
  memo.lastSwap = Math.max(memo.lastSwap, top);
  return did;
}
