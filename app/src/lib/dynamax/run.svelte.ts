import { loadJSON } from '#lib/data';
import { Advisor, type Plan } from './advisor';
import { HP_FRAC, emptyRoute, type DexData, type HpState, type Member, type NextInfo, type RouteOption, type RouteStage } from './types';

const KEY = 'dmax.run.v1';
type Tab = 'start' | 'fight' | 'after' | 'route';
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
  /** the three forks of the map: after fight 1, after fight 2, after fight 3 (which leads to the boss) */
  route = $state<RouteStage[]>(emptyRoute());
  /** true once the current fight is won, until the next one starts */
  fightDone = $state(false);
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
      this.fightDone = !!s.fightDone;
      if (Array.isArray(s.route) && s.route.length === 3) {
        this.route = s.route.map((st: RouteStage) => ({ options: (st.options ?? []).slice(0, 3).map((o) => ({ mon: o.mon && a.mon(o.mon) ? o.mon : null, type: o.type ?? null, event: o.event ?? null })), chosen: typeof st.chosen === 'number' && st.options?.[st.chosen] ? st.chosen : null }));
      }
      this.offeredItems = s.offeredItems ?? [];
    } catch { /* a damaged save is ignored */ }
  }
  save() {
    if (!this.advisor) return;
    const s = {
      v: 1, target: this.target, members: this.members, tab: this.tab, battle: this.battle, startOptions: this.startOptions,
      next: this.next, foe: this.foe, turn: this.turn, dyn: this.dyn, dynTurn: this.dynTurn, lastFoe: this.lastFoe, scientist: this.scientist, route: this.route, fightDone: this.fightDone, offeredItems: this.offeredItems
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

  // ---- the route map
  addOption(f: number) { const st = this.route[f]; if (st.options.length < 3) st.options.push({ mon: null, type: null, event: null }); }
  removeOption(f: number, k: number) {
    const st = this.route[f];
    st.options.splice(k, 1);
    if (st.chosen === k) st.chosen = null; else if (st.chosen != null && st.chosen > k) st.chosen -= 1;
  }
  setOption(f: number, k: number, patch: Partial<RouteOption>) { Object.assign(this.route[f].options[k], patch); }
  /** Commit to a path: remember it, and carry what it says about the next fight into the plan. */
  take(f: number, k: number) {
    const st = this.route[f];
    st.chosen = k;
    const o = st.options[k];
    this.next = f < 2 ? { mon: o.mon ?? null, type: o.mon ? null : o.type ?? null } : {};
  }
  untake(f: number) { this.route[f].chosen = null; }

  nextTurn() { this.turn += 1; if (this.dyn === 'active') this.dynTurn += 1; if (this.dyn === 'active' && this.dynTurn > 3) { this.dyn = 'unavailable'; this.dynTurn = 1; } }
  startDynamax() { this.dyn = 'active'; this.dynTurn = 1; }
  /** The foe is down: move to the after-fight step. */
  defeated() {
    this.lastFoe = this.foe;
    this.tab = 'after'; this.fightDone = true;
    this.dyn = 'available'; this.dynTurn = 1; this.turn = 1;
    this.scientist = null; this.offeredItems = [];
  }
  nextBattle() {
    this.battle = Math.min(4, this.battle + 1);
    this.foe = this.battle >= 4 ? this.target : null;
    this.next = {};
    this.fightDone = false;
    this.turn = 1; this.dyn = 'available'; this.dynTurn = 1;
    this.tab = 'fight';
  }
  reset() {
    this.members = this.members.map((m, i) => ({ ...blank(i), kind: m.kind, id: m.id, item: null }));
    this.battle = 1; this.tab = 'start'; this.startOptions = [null, null, null]; this.next = {}; this.foe = null;
    this.turn = 1; this.dyn = 'available'; this.dynTurn = 1; this.lastFoe = null; this.scientist = null; this.route = emptyRoute(); this.fightDone = false; this.offeredItems = [];
  }
}
