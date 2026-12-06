import { loadJSON } from '#lib/data';
import { Advisor, type Plan } from './advisor';
import { HP_FRAC, type DexData, type HpState, type Member, type NextInfo } from './types';

const KEY = 'dmax.run.v1';
type Tab = 'start' | 'fight' | 'after';
export type DynState = 'available' | 'active' | 'unavailable';

const blank = (i: number): Member => ({ id: `m${i}`, kind: i === 0 ? 'me' : 'cpu', mon: null, hp: 'full' });

/** Everything about the run in progress. It is kept in this browser so a refresh does not lose it. */
export class Run {
  advisor = $state.raw<Advisor | null>(null);
  error = $state('');
  target = $state('');
  members = $state<Member[]>([blank(0)]);
  tab = $state<Tab>('start');
  battle = $state(1);            // 1-3 regular fights, 4 = the final boss
  startOptions = $state<(string | null)[]>([null, null, null]);
  next = $state<NextInfo>({});
  foe = $state<string | null>(null);
  turn = $state(1);
  dyn = $state<DynState>('available');
  dynTurn = $state(1);
  lastFoe = $state<string | null>(null);
  scientist = $state<string | null>(null);
  paths = $state<string[]>([]);
  events = $state<('berries' | 'scientist' | 'backpacker')[]>([]);
  offeredItems = $state<string[]>([]);

  me = $derived(this.members[0]);
  allies = $derived(this.members.length - 1);
  humans = $derived(this.members.slice(1).filter((m) => m.kind === 'human').length);
  boss = $derived(this.advisor?.mon(this.target) ?? null);
  /** the lowest HP among teammates, 0 to 1 */
  lowestAlly = $derived(this.members.slice(1).filter((m) => m.mon).reduce((a, m) => Math.min(a, HP_FRAC[m.hp]), 1));
  ctx = $derived({ allies: this.allies, humans: this.humans });

  /** The outlook from the point of view of `tab`: before a fight we look at the next regular opponent, after a fight at whatever follows it. */
  plan(): Plan | null {
    if (!this.boss) return null;
    const legendNext = this.tab === 'after' ? this.battle >= 3 : this.battle >= 4;
    return { boss: this.boss, next: this.next, legendNext, allies: this.allies, humans: this.humans };
  }

  async init() {
    try {
      const d = await loadJSON<DexData>('data/dynamax_adventures.json');
      this.advisor = new Advisor(d);
      this.load();
    } catch (e) {
      this.error = 'The Pokémon data could not be loaded. Check your connection and refresh.';
    }
  }
  private load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!s || s.v !== 1) return;
      const a = this.advisor!;
      if (s.target && a.mon(s.target)) this.target = s.target;
      if (Array.isArray(s.members) && s.members.length) this.members = s.members.slice(0, 4).map((m: Member, i: number) => ({ ...blank(i), ...m, mon: m.mon && a.mon(m.mon) ? m.mon : null }));
      this.tab = s.tab ?? 'start';
      this.battle = Math.min(4, Math.max(1, s.battle ?? 1));
      this.startOptions = (s.startOptions ?? [null, null, null]).map((x: string | null) => (x && a.mon(x) ? x : null));
      this.next = s.next ?? {};
      this.foe = s.foe && a.mon(s.foe) ? s.foe : null;
      this.turn = s.turn ?? 1; this.dyn = s.dyn ?? 'available'; this.dynTurn = s.dynTurn ?? 1;
      this.lastFoe = s.lastFoe && a.mon(s.lastFoe) ? s.lastFoe : null;
      this.scientist = s.scientist && a.mon(s.scientist) ? s.scientist : null;
      this.paths = s.paths ?? [];
      this.events = s.events ?? [];
      this.offeredItems = s.offeredItems ?? [];
    } catch { /* a damaged save is ignored */ }
  }
  save() {
    if (!this.advisor) return;
    const s = {
      v: 1, target: this.target, members: this.members, tab: this.tab, battle: this.battle, startOptions: this.startOptions,
      next: this.next, foe: this.foe, turn: this.turn, dyn: this.dyn, dynTurn: this.dynTurn, lastFoe: this.lastFoe, scientist: this.scientist, paths: this.paths, events: this.events, offeredItems: this.offeredItems
    };
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked */ }
  }

  setSize(n: number) {
    const m = this.members.slice(0, n);
    while (m.length < n) m.push(blank(m.length));
    this.members = m;
    if (n === 1) this.dyn = 'available';
  }
  setHp(i: number, hp: HpState) { this.members[i].hp = hp; }
  /** A teammate takes `monId` (the caught Pokémon arrives with full HP). */
  swapIn(i: number, monId: string) { this.members[i].mon = monId; this.members[i].hp = 'full'; this.members[i].item = null; }
  /** Berries restore 50% of max HP (and cure status): step each bar up. */
  berry() {
    const up: Record<HpState, HpState> = { fainted: 'fainted', red: 'yellow', yellow: 'green', green: 'full', full: 'full' };
    for (const m of this.members) m.hp = up[m.hp];
  }

  nextTurn() { this.turn += 1; if (this.dyn === 'active') this.dynTurn += 1; if (this.dyn === 'active' && this.dynTurn > 3) { this.dyn = 'unavailable'; this.dynTurn = 1; } }
  startDynamax() { this.dyn = 'active'; this.dynTurn = 1; }
  /** The foe is down: move to the after-fight step. */
  defeated() {
    this.lastFoe = this.foe;
    this.tab = 'after';
    this.dyn = 'available'; this.dynTurn = 1; this.turn = 1;
    this.scientist = null; this.offeredItems = [];
  }
  nextBattle() {
    this.battle = Math.min(4, this.battle + 1);
    this.foe = this.battle >= 4 ? this.target : null;
    this.next = {};
    this.paths = []; this.events = [];
    this.turn = 1; this.dyn = 'available'; this.dynTurn = 1;
    this.tab = 'fight';
  }
  reset() {
    this.members = this.members.map((m, i) => ({ ...blank(i), kind: m.kind, id: m.id, item: null }));
    this.battle = 1; this.tab = 'start'; this.startOptions = [null, null, null]; this.next = {}; this.foe = null;
    this.turn = 1; this.dyn = 'available'; this.dynTurn = 1; this.lastFoe = null; this.scientist = null; this.paths = []; this.events = []; this.offeredItems = [];
  }
}
