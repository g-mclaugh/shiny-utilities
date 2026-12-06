import { canSleep, displayName, hit, isSpread, maxMoveFor, statsAt, DYNAMAX_HP, multLabel } from './calc';
import { withItem, ITEM_BY_NAME } from './items';
import { HP_FRAC, isFilled, type RouteEvent, type RouteOption, type RouteStage, type DexData, type HpState, type Member, type Mon, type Move, type NextInfo, type TypeName } from './types';

/** What the rest of the run looks like from where you stand. */
export interface Plan {
  boss: Mon;
  /** the next regular opponent, if anything is known about it */
  next?: NextInfo;
  /** true when the next fight is the final boss itself */
  legendNext?: boolean;
  /** teammates besides you, and how many of them are people rather than the CPU */
  allies: number;
  humans: number;
}

export interface SupportOption { move: string; label: string; k: number; why: string }

const TWO_TURN = new Set(['Solar Beam', 'Skull Bash', 'Sky Attack', 'Meteor Beam', 'Hyper Beam', 'Giga Impact']);
const sigmoid = (x: number) => 100 / (1 + Math.exp(-x));
const mean = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);

export class Advisor {
  private mc = new Map<string, number>();
  private gc = new Map<string, number>();
  private moveMap: Map<string, Move>;
  private byId: Map<string, Mon>;
  readonly pool: Mon[];

  constructor(readonly d: DexData) {
    this.moveMap = new Map(Object.entries(d.moves));
    this.byId = new Map([...d.rentals, ...d.bosses].map((m) => [m.id, m]));
    this.pool = d.rentals;
  }
  /** Ditto copies the foe it faces (types, moves, stats other than HP, ability), so judge it as that. */
  tf(me: Mon, foe: Mon): Mon {
    if (me.ability !== 'Imposter') return me;
    return { ...foe, id: me.id, name: me.name, form: me.form, gmax: false, level: me.level, boss: false, stats: [me.stats[0], ...foe.stats.slice(1)] as Mon['stats'] };
  }
  mon = (id: string | null | undefined) => (id ? this.byId.get(id) : undefined);
  move = (n: string) => this.moveMap.get(n)!;
  damaging(m: Mon) { return m.moves.map(this.move).filter((x) => x && x.cat !== 'status'); }

  // ---------------------------------------------------------------- single moves
  /** How much a damaging move is worth in a normal turn, as a fraction of the foe's HP (accuracy and drawbacks included). */
  attackValue(me: Mon, mv: Move, foe: Mon, asMax = false) {
    const h = hit(this.d, me, mv, foe, { asMax });
    let v = h.frac * (asMax ? 1 : (mv.acc ?? 100) / 100);
    if (!asMax && TWO_TURN.has(mv.name)) v *= 0.55;
    if (!asMax && mv.name === 'Dream Eater') v *= 0.1;
    if (!asMax && mv.name === 'Sucker Punch') v *= 0.8;
    return { v, h };
  }
  /** Spread moves from the foe that would hit your whole team. */
  foeSpread(foe: Mon) { return this.damaging(foe).filter(isSpread); }

  // ---------------------------------------------------------------- support moves
  supportOptions(me: Mon, foe: Mon | null, c: { allies: number; humans: number; turn?: number; myHp?: number; lowestAllyHp?: number }): SupportOption[] {
    const out: SupportOption[] = [];
    if (me.noStatus) return out; // Assault Vest
    const turn = c.turn ?? 1, myHp = c.myHp ?? 1, ally = c.lowestAllyHp ?? 1;
    const spread = foe ? this.foeSpread(foe).length > 0 : false;
    const physFoe = foe ? this.damaging(foe).filter((m) => m.cat === 'physical').length : 0;
    const specFoe = foe ? this.damaging(foe).filter((m) => m.cat === 'special').length : 0;
    for (const n of me.moves) {
      const m = this.move(n);
      if (!m || m.cat !== 'status') continue;
      const acc = (m.acc ?? 100) / 100;
      const add = (k: number, label: string, why: string) => k > 0.02 && out.push({ move: n, label, k: Math.min(1, k), why });
      const stat = m.stat ?? [];
      const drops = (s: string[]) => stat.some(([x, c]) => s.includes(x) && c < 0);
      const rises = (s: string[]) => stat.some(([x, c]) => s.includes(x) && c > 0);
      switch (n) {
        case 'Wide Guard': add(spread ? 0.5 + 0.15 * c.allies : 0, 'Wide Guard', spread ? 'blocks the foe’s spread attacks for the whole team' : ''); continue;
        case 'Helping Hand': add(c.allies ? 0.3 + 0.1 * c.humans : 0, 'Helping Hand', 'boosts an ally’s next attack by 50%'); continue;
        case 'Follow Me': case 'Rage Powder': add(c.allies ? 0.25 : 0, 'Redirect', 'pulls single-target attacks onto you'); continue;
        case 'Light Screen': add(0.2 + 0.1 * c.allies + (specFoe >= 2 ? 0.15 : 0), 'Light Screen', 'halves special damage to your team'); continue;
        case 'Reflect': add(0.2 + 0.1 * c.allies + (physFoe >= 2 ? 0.15 : 0), 'Reflect', 'halves physical damage to your team'); continue;
        case 'Aurora Veil': add(0.1, 'Aurora Veil', 'needs hail to work'); continue;
        case 'Tailwind': add(0.2 + 0.1 * c.allies, 'Tailwind', 'doubles your team’s Speed'); continue;
        case 'Heal Pulse': case 'Floral Healing': add(c.allies ? 0.6 * (1 - ally) : 0, 'Heal an ally', 'restores half of an ally’s HP'); continue;
        case 'Life Dew': add(0.45 * (1 - Math.min(myHp, ally)), 'Heal the team', 'heals you and your allies a little'); continue;
        case 'Aromatherapy': add(0.1, 'Cure status', 'cures the team’s status conditions'); continue;
        case 'Haze': add(0.1, 'Haze', 'wipes all stat changes'); continue;
        case 'Coaching': add(c.allies ? 0.25 + 0.1 * c.humans : 0, 'Coaching', 'raises your team’s Attack and Defense'); continue;
        case 'Howl': add(0.2 + 0.1 * c.allies, 'Howl', 'raises your team’s Attack'); continue;
        case 'Instruct': add(c.humans ? 0.25 : 0, 'Instruct', 'lets an ally attack twice'); continue;
        case 'Taunt': case 'Disable': case 'Torment': case 'Encore': case 'Gastro Acid': add(0, '', ''); continue;
        case 'Endure': case 'Substitute': case 'Magic Coat': add(0.1, 'Defensive', 'a defensive stall'); continue;
        case 'Yawn': if (foe && canSleep(foe)) add(0.5, 'Sleep', 'puts the foe to sleep a turn later'); continue;
        default:
      }
      if (m.ail === 'sleep') { if (foe && !canSleep(foe)) continue; add(0.75 * acc, 'Sleep', `puts the foe to sleep (${Math.round(acc * 100)}% accurate)`); continue; }
      if (m.ail === 'paralysis') { add(0.45 * acc, 'Paralysis', 'paralyzes the foe so it loses turns and speed'); continue; }
      if (m.ail === 'burn') { add(physFoe >= 2 ? 0.45 * acc : 0.25 * acc, 'Burn', 'burns the foe, cutting its physical attacks'); continue; }
      if (m.ail === 'poison') { add(0.3 * acc, 'Poison', 'poisons the foe'); continue; }
      if (m.ail === 'confusion') { add(0.2 * acc, 'Confuse', 'confuses the foe'); continue; }
      if (m.heal && m.target === 'user') { add(0.5 * (1 - myHp) + 0.05, 'Recover', 'heals you'); continue; }
      if (['Recover', 'Milk Drink', 'Synthesis', 'Shore Up', 'Strength Sap'].includes(n)) { add(0.5 * (1 - myHp) + 0.05, 'Recover', 'heals you'); continue; }
      if (['Aqua Ring', 'Ingrain'].includes(n)) { add(0.2 * (1 - myHp) + 0.05, 'Recover', 'heals a little every turn'); continue; }
      if (m.target === 'selected-pokemon' || m.target === 'all-opponents') {
        if (drops(['def', 'special-defense'])) { add(0.45 * acc, 'Lower defense', 'makes the foe take more damage'); continue; }
        if (drops(['attack', 'special-attack'])) { add(0.35 * acc, 'Lower offense', 'makes the foe hit softer'); continue; }
        if (drops(['speed'])) { add(0.1 * acc, 'Lower speed', 'slows the foe'); continue; }
      }
      if (m.target === 'user') {
        const off = rises(['attack', 'special-attack']);
        if (off) { add(turn <= 4 ? 0.55 : 0.2, 'Set up', 'raises your offense for the next turns'); continue; }
        if (rises(['defense', 'special-defense'])) { add(0.3, 'Bulk up', 'raises your bulk'); continue; }
        if (rises(['speed'])) { add(0.15, 'Speed up', 'raises your Speed'); continue; }
      }
      if (['Sunny Day', 'Rain Dance', 'Sandstorm', 'Electric Terrain', 'Grassy Terrain', 'Gravity', 'Trick Room', 'Magic Room', 'Wonder Room'].includes(n)) { add(0.1, 'Field', 'changes the field'); continue; }
      add(0.05, 'Utility', m.effect.slice(0, 70));
    }
    return out.sort((a, b) => b.k - a.k);
  }

  // ---------------------------------------------------------------- matchups
  /** How well `me` does against `foe` over a fight, 0 to 100 (50 is even). Offense is a mix of normal and Max Moves; danger is the foe's Max Moves landing on you. */
  matchup(me: Mon, foe: Mon, c = { allies: 0, humans: 0 }): number {
    me = this.tf(me, foe);
    const key = `${me.id}|${me.item ?? ''}|${foe.id}|${c.allies}|${c.humans}`;
    const got = this.mc.get(key);
    if (got !== undefined) return got;
    let bn = 0, bm = 0;
    for (const mv of this.damaging(me)) {
      bn = Math.max(bn, this.attackValue(me, mv, foe).v);
      bm = Math.max(bm, this.attackValue(me, mv, foe, true).v);
    }
    const off = (0.65 * bn + 0.35 * bm) * (me.lock ? 0.88 : 1);
    const dm = this.damaging(foe).map((mv) => hit(this.d, foe, mv, me, { asMax: true }).frac);
    let danger = dm.length ? 0.5 * mean(dm) + 0.5 * Math.max(...dm) : 0.3;
    if (me.sash && dm.length && Math.max(...dm) >= 1) danger *= 0.75;
    const sup = this.supportOptions(me, foe, c);
    const bonus = 0.4 * (sup[0]?.k ?? 0) + 0.15 * (sup[1]?.k ?? 0);
    const faster = statsAt(me)[5] > statsAt(foe)[5] ? 0.1 : 0;
    const score = sigmoid(Math.log2((off + 0.05) / (danger + 0.05)) * 1.1 + faster + bonus);
    this.mc.set(key, score);
    return score;
  }
  typePool(t: TypeName) { return this.pool.filter((m) => m.types.includes(t)); }
  matchVsType(me: Mon, t: TypeName, c: { allies: number; humans: number }) {
    const p = this.typePool(t);
    return p.length ? mean(p.map((f) => this.matchup(me, f, c))) : 50;
  }
  /** The average over everything it might meet in the three regular fights. */
  generic(me: Mon, c = { allies: 0, humans: 0 }): number {
    const key = `${me.id}|${me.item ?? ''}|${c.allies}|${c.humans}`;
    const got = this.gc.get(key);
    if (got !== undefined) return got;
    const v = mean(this.pool.filter((f) => f.id !== me.id).map((f) => this.matchup(me, f, c)));
    this.gc.set(key, v);
    return v;
  }
  /** Share of possible opponents it is ahead against. */
  ahead(me: Mon, c = { allies: 0, humans: 0 }) {
    const p = this.pool.filter((f) => f.id !== me.id);
    return p.filter((f) => this.matchup(me, f, c) >= 55).length / p.length;
  }

  // ---------------------------------------------------------------- planning
  weights(plan: Plan) {
    if (plan.legendNext) return { boss: 0.85, next: 0, gen: 0.15 };
    if (plan.next?.mon) return { boss: 0.35, next: 0.4, gen: 0.25 };
    if (plan.next?.type) return { boss: 0.35, next: 0.25, gen: 0.4 };
    return { boss: 0.4, next: 0, gen: 0.6 };
  }
  /** Overall worth of a Pokémon for what is still to come, scaled by how healthy it is. */
  value(me: Mon, hp: number, plan: Plan) {
    const c = { allies: plan.allies, humans: plan.humans };
    const w = this.weights(plan);
    let next = 0;
    if (w.next) {
      const nm = this.mon(plan.next?.mon);
      next = nm ? this.matchup(me, nm, c) : plan.next?.type ? this.matchVsType(me, plan.next.type, c) : 0;
    }
    const raw = w.boss * this.matchup(me, plan.boss, c) + w.next * next + w.gen * this.generic(me, c);
    return raw * (hp <= 0 ? 0.1 : 0.4 + 0.6 * hp);
  }

  /** Rank the Pokémon on offer at the start of the run. */
  rankPicks(ids: string[], plan: Plan) {
    const c = { allies: plan.allies, humans: plan.humans };
    const rows = ids.map((id) => {
      const m = this.mon(id)!;
      return { id, mon: m, value: this.value(m, 1, plan), reasons: this.explain(m, plan), ahead: this.ahead(m, c) };
    });
    return rows.sort((a, b) => b.value - a.value);
  }

  /** Short reasons for a Pokémon's standing against the plan. */
  explain(me: Mon, plan: Plan): string[] {
    me = this.tf(me, plan.boss);
    const c = { allies: plan.allies, humans: plan.humans };
    const r: string[] = [];
    const boss = plan.boss;
    let best: { n: string; h: ReturnType<typeof hit> } | null = null;
    for (const mv of this.damaging(me)) {
      const h = hit(this.d, me, mv, boss);
      if (!best || h.frac * ((mv.acc ?? 100) / 100) > best.h.frac * ((this.move(best.n).acc ?? 100) / 100)) best = { n: mv.name, h };
    }
    if (best) {
      if (best.h.immune) r.push(`${best.n} does nothing to ${boss.name} (${best.h.immune})`);
      else if (best.h.mult >= 2) r.push(`${best.n} hits ${boss.name} ${multLabel(best.h.mult)}${best.h.stab ? ' with STAB' : ''}`);
      else if (best.h.mult < 1) r.push(`its best attack on ${boss.name} is resisted`);
      else r.push(`${best.n} is its best answer to ${boss.name}`);
    }
    const bm = this.damaging(boss);
    const weak = bm.filter((mv) => hit(this.d, boss, mv, me, { asMax: true }).mult >= 2);
    const res = bm.filter((mv) => hit(this.d, boss, mv, me, { asMax: true }).mult < 1);
    if (weak.length) r.push(`${weak.map((m) => m.name).join(' and ')} hit${weak.length > 1 ? '' : 's'} it super effectively`);
    else if (res.length) r.push(`it resists ${res.map((m) => m.name).join(' and ')}`);
    const sup = this.supportOptions(me, boss, c);
    if (sup[0] && sup[0].k >= 0.4) r.push(`${sup[0].move}: ${sup[0].why}`);
    const sp = statsAt(me)[5], bs = statsAt(boss)[5];
    if (sp > bs) r.push(`outspeeds ${boss.name}`);
    const pct = Math.round(this.ahead(me, c) * 100);
    r.push(pct >= 55 ? `ahead of about ${pct}% of the regular opponents` : `only ahead of about ${pct}% of the regular opponents`);
    return r.slice(0, 4);
  }

  // ---------------------------------------------------------------- swaps: claiming a defeated Pokémon, scientist trades
  /**
   * Compares, for each person on the team, keeping their Pokémon against taking `cand` instead (the caught Pokémon arrives with full HP).
   * `claim` lets one person take the defeated Pokémon; a `scientist` offer is judged for each person on their own.
   */
  adviseSwap(candId: string, team: Member[], plan: Plan, source: 'claim' | 'scientist') {
    const cand = this.mon(candId)!;
    const vc = this.value(cand, 1, plan);
    const rows = team.filter((m) => m.mon).map((m) => {
      const cur = withItem(this.mon(m.mon)!, m.item);
      const cv = this.value(cur, HP_FRAC[m.hp], plan);
      return { member: m, cur, curValue: cv, newValue: vc, gain: vc - cv, why: this.swapWhy(cur, m.hp, cand, plan) };
    });
    // Only people can choose; the CPU decides at random
    const eligible = rows.filter((r) => r.member.kind !== 'cpu').sort((a, b) => b.gain - a.gain);
    const need = source === 'claim' ? 8 : 6;
    const top = eligible[0];
    const verdict = !top ? 'none' : top.gain >= need ? 'take' : top.gain >= 3 ? 'maybe' : 'pass';
    return { cand, rows: rows.sort((a, b) => b.gain - a.gain), eligible, verdict: verdict as 'take' | 'maybe' | 'pass' | 'none', top };
  }
  private swapWhy(cur: Mon, hp: HpState, cand: Mon, plan: Plan): string[] {
    const w: string[] = [];
    if (hp === 'fainted') w.push('their Pokémon has fainted');
    else if (hp === 'red') w.push('their Pokémon is nearly out of HP');
    else if (hp === 'yellow') w.push('their Pokémon is hurt');
    const boss = plan.boss;
    const a = this.matchup(cand, boss), b = this.matchup(cur, boss);
    if (a - b >= 8) w.push(`${displayName(cand)} matches up better against ${boss.name}`);
    else if (b - a >= 8) w.push(`${displayName(cur)} matches up better against ${boss.name}`);
    const nm = this.mon(plan.next?.mon);
    if (nm && !plan.legendNext) {
      const x = this.matchup(cand, nm), y = this.matchup(cur, nm);
      if (x - y >= 8) w.push(`and it does better against the next foe (${displayName(nm)})`);
      else if (y - x >= 8) w.push(`but it does worse against the next foe (${displayName(nm)})`);
    }
    return w;
  }

  // ---------------------------------------------------------------- one battle
  adviseBattle(i: {
    me: Mon; hp: HpState; foe: Mon; turn: number;
    dyn: 'available' | 'active' | 'unavailable'; dynTurn?: number;
    allies: number; humans: number; lowestAllyHp?: number;
  }) {
    const { foe } = i;
    const me = this.tf(i.me, foe);
    const hpF = Math.max(HP_FRAC[i.hp], 0.05);
    const maxed = i.dyn === 'active';
    const hpNow = maxed ? hpF : hpF;
    const sup = this.supportOptions(me, foe, { allies: i.allies, humans: i.humans, turn: i.turn, myHp: hpF, lowestAllyHp: i.lowestAllyHp });
    const supBy = new Map(sup.map((s) => [s.move, s]));
    const attacks = this.damaging(me).map((mv) => {
      const n = this.attackValue(me, mv, foe);
      const mx = this.attackValue(me, mv, foe, true);
      return { mv, n, mx };
    });
    const bestN = Math.max(0.0001, ...attacks.map((a) => a.n.v));
    const bestM = Math.max(0.0001, ...attacks.map((a) => a.mx.v));
    const threats = this.damaging(foe).map((mv) => {
      const h = hit(this.d, foe, mv, me, { asMax: true, defHpMult: maxed ? DYNAMAX_HP : 1 });
      return { move: mv.name, type: mv.type, spread: isSpread(mv), mult: h.mult, ofCurrent: h.frac / hpNow, ko: h.frac >= hpNow, immune: h.immune };
    }).sort((a, b) => b.ofCurrent - a.ofCurrent);
    const worst = threats[0]?.ofCurrent ?? 0;

    type Row = {
      move: string; type: string; cat: string; power: number; label: string; maxName?: string; maxText?: string;
      score: number; mult?: number; tags: string[]; support?: string; pick?: boolean;
    };
    const rows: Row[] = me.moves.map((n) => {
      const mv = this.move(n);
      const tags: string[] = [];
      if (mv.cat === 'status') {
        if (maxed) {
          const guard = worst >= 1 ? 0.9 : worst >= 0.6 ? 0.4 : 0.1;
          return { move: n, type: mv.type, cat: 'status', power: 0, label: 'Max Guard', score: guard * bestM, tags: ['becomes Max Guard while Dynamaxed'], support: worst >= 1 ? 'blocks the hit that would knock you out' : 'blocks every attack this turn, including Max Moves' };
        }
        const s = supBy.get(n);
        return { move: n, type: mv.type, cat: 'status', power: 0, label: s?.label ?? 'Status', score: (s?.k ?? 0.03) * bestN, tags, support: s?.why || mv.effect.slice(0, 80) };
      }
      const a = attacks.find((x) => x.mv.name === n)!;
      const src = maxed ? a.mx : a.n;
      const mm = maxMoveFor(me, mv);
      if (src.h.immune) tags.push(`immune: ${src.h.immune}`);
      else if (src.h.mult === 0) tags.push('no effect');
      else if (src.h.mult >= 2) tags.push(`super effective ${multLabel(src.h.mult)}`);
      else if (src.h.mult < 1) tags.push(`resisted ${multLabel(src.h.mult)}`);
      if (src.h.stab) tags.push('STAB');
      if (mv.target === 'all-other-pokemon') tags.push('also hits your allies');
      else if (isSpread(mv)) tags.push('hits all foes');
      if (TWO_TURN.has(n)) tags.push('needs a turn to charge or recharge');
      if (mv.acc && mv.acc < 100 && !maxed) tags.push(`${mv.acc}% accurate`);
      return { move: n, type: mv.type, cat: mv.cat, power: mv.power, label: n, maxName: mm.name, maxText: mm.text, score: src.v, mult: src.h.mult, tags };
    });
    const top = rows.slice().sort((a, b) => b.score - a.score)[0];
    if (top) top.pick = true;
    const scale = Math.max(...rows.map((r) => r.score), 0.0001);
    rows.forEach((r) => (r.score = r.score / scale));

    // Dynamax
    let dyn: { call: 'now' | 'first' | 'hold' | 'na' | 'using'; text: string };
    const maxBest = attacks.slice().sort((a, b) => b.mx.v - a.mx.v)[0];
    const maxMv = maxBest && maxMoveFor(me, maxBest.mv);
    const ratio = bestM / bestN;
    const early = sup.find((s) => ['Sleep', 'Wide Guard'].includes(s.label) && s.k >= 0.5);
    if (i.dyn === 'unavailable') dyn = { call: 'na', text: 'Another player has Dynamax this battle. It rotates between players each fight.' };
    else if (maxed) {
      const left = 3 - (i.dynTurn ?? 1);
      dyn = { call: 'using', text: `Dynamaxed${left >= 0 ? `, about ${left + 1} turn${left ? 's' : ''} left` : ''}. ${worst >= 1 ? 'The foe can knock you out in one hit: Max Guard is the safe choice if allies can finish the job.' : `Use ${maxMv ? maxMv.name : 'your Max Move'}.`}` };
    } else if (early && i.turn <= 1 && i.allies > 0) {
      dyn = { call: 'first', text: `Use ${early.move} first (${early.why}), then Dynamax next turn. Dynamaxing now would turn it into Max Guard.` };
    } else {
      const reasons: string[] = [];
      if (maxBest) reasons.push(`${maxMv!.name} ${ratio >= 1.2 ? `is about ${ratio.toFixed(1)}× stronger than your best normal attack` : 'is at least as strong as your normal attacks'}`);
      if (maxMv && maxMv.kind === 'team-buff' && i.allies > 0) reasons.push(`it ${maxMv.text}`);
      if (maxMv && maxMv.kind === 'foe-debuff') reasons.push(`it ${maxMv.text}`);
      if (hpF <= 0.35) reasons.push('the extra Dynamax HP keeps you alive');
      if (i.turn >= 8) reasons.push('the 10-turn limit is close, so use it now or lose it');
      dyn = { call: 'now', text: `Dynamax now. Dynamax is free to use each battle, so don’t save it. ${reasons.length ? reasons.join('; ') + '.' : ''}` };
    }
    if (dyn.call === 'now' && maxBest && ratio < 0.9 && hpF > 0.6 && i.turn <= 2 && sup[0] && sup[0].k >= 0.5) {
      dyn = { call: 'first', text: `${sup[0].move} first (${sup[0].why}), then Dynamax. Dynamax would turn it into Max Guard.` };
    }
    const headline = maxed
      ? (top?.cat === 'status' ? `Use Max Guard` : `Use ${top ? (top.maxName ?? top.move) : 'your Max Move'}`)
      : top ? (top.cat === 'status' ? `Use ${top.move} (${top.label.toLowerCase()})` : `Use ${top.move}`) : 'No move available';
    return {
      headline, rows, threats, dyn, support: sup.filter((s) => s.k >= 0.3).slice(0, 3),
      notes: [me.lock ? 'You hold a Choice item: you stay locked into the first move you use, so open with your best one. Dynamax unlocks you.' : '', me.noStatus ? 'Assault Vest: you cannot use status moves.' : ''].filter(Boolean),
      turnWarning: i.turn >= 10 ? 'This is the last turn. The run ends if the foe is still up after turn 10.' : i.turn >= 8 ? `Turn ${i.turn} of 10: the run ends at turn 10, so go for damage.` : '',
      worst, spread: this.foeSpread(foe).map((m) => m.name)
    };
  }

  // ---------------------------------------------------------------- which path
  /** Rank the path types on offer by how you fare against that type's usual opponents. */
  rankPaths(me: Mon, hp: number, types: TypeName[], c: { allies: number; humans: number }) {
    return types.map((t) => ({ type: t, score: this.matchVsType(me, t, c) * (0.4 + 0.6 * hp), count: this.typePool(t).length })).sort((a, b) => b.score - a.score);
  }
  // ---------------------------------------------------------------- held items from the Backpacker
  /** Rank offered held items for one Pokémon by how much each raises its worth for what is still to come. */
  adviseItems(monId: string, hp: number, offered: string[], plan: Plan, held?: string | null) {
    const base = this.mon(monId)!;
    const now = this.value(withItem(base, held), hp, plan);
    const rows = offered.filter((n) => ITEM_BY_NAME.has(n)).map((name) => {
      const m = withItem(base, name);
      return { item: name, text: ITEM_BY_NAME.get(name)!.text, gain: this.value(m, hp, plan) - now, mon: m };
    }).sort((a, b) => b.gain - a.gain);
    return { current: held ?? null, rows, best: rows[0] && rows[0].gain >= 1 ? rows[0] : null };
  }

  // ---------------------------------------------------------------- the route map
  /**
   * Walk every way through the forks still ahead and score each one. A path is judged by how well the whole team
   * copes with each fight in turn, with HP carried over, berries healing, a scientist improving the boss matchup and
   * a backpacker item giving a small lift. `score` is relative (higher is better), not a real win chance.
   */
  adviseMap(i: { stages: RouteStage[]; battle: number; fightDone: boolean; team: Member[]; plan: Plan; foe?: string | null }) {
    const c = { allies: i.plan.allies, humans: i.plan.humans };
    const boss = i.plan.boss;
    const people = i.team.filter((m) => m.mon);
    if (!people.length) return null;
    const top = this.pool.map((m) => this.matchup(m, boss, c)).sort((a, b) => b - a).slice(0, 8);
    const likely = mean(top);
    const base = people.map((m) => {
      const mon = withItem(this.mon(m.mon!)!, m.item);
      return { m, mon, w: m.kind === 'cpu' ? 0.6 : 1, hp: HP_FRAC[m.hp], boost: 1, trade: 0, boss: this.matchup(mon, boss, c) };
    });
    const vs = (mon: Mon, o: RouteOption | null) => {
      const sp = o?.mon ? this.mon(o.mon) : undefined;
      if (sp) return this.matchup(mon, sp, c);
      if (o?.type) return this.matchVsType(mon, o.type, c);
      return this.generic(mon, c);
    };
    const label = (o: RouteOption | null) => (o?.mon ? displayName(this.mon(o.mon)!) : o?.type ? `${o.type}-type` : 'an unknown Pokémon');
    const from = Math.max(0, i.battle - 1);
    type Step = { title: string; foe: string; event: RouteEvent | null; strength: number; p: number };

    const run = (picks: (RouteOption | null)[]): { score: number; steps: Step[] } => {
      const st = base.map((b) => ({ ...b }));
      const steps: Step[] = [];
      const round = (title: string, foe: string, ev: RouteEvent | null, o: RouteOption | null, isBoss: boolean) => {
        if (ev === 'berries') for (const s of st) if (s.hp > 0) s.hp = Math.min(1, s.hp + 0.5);
        if (ev === 'scientist') for (const s of st) if (s.w === 1) { s.boss += 0.6 * Math.max(0, likely - s.boss); s.trade = 3; s.hp = 1; }
        if (ev === 'backpacker') for (const s of st) s.boost *= 1.05;
        let num = 0, den = 0; const raws: number[] = [];
        for (const s of st) {
          const raw = isBoss ? s.boss : vs(s.mon, o) + s.trade;
          const eff = Math.min(100, raw * (s.hp <= 0 ? 0.1 : 0.4 + 0.6 * s.hp) * s.boost);
          num += s.w * eff; den += s.w; raws.push(raw);
        }
        const strength = num / den;
        steps.push({ title, foe, event: ev, strength, p: 1 / (1 + Math.exp(-(strength - 38) / 9)) });
        st.forEach((s, k) => { if (s.hp > 0) s.hp = Math.max(0.05, s.hp - Math.min(0.6, Math.max(0.05, 0.12 + 0.45 * (1 - raws[k] / 100)))); });
      };
      if (i.battle >= 4) {
        if (!i.fightDone) round('Final boss', boss.name, null, null, true);
      } else {
        if (!i.fightDone) round(`Fight ${i.battle}`, i.foe && this.mon(i.foe) ? displayName(this.mon(i.foe)!) : 'this Pokémon', null, i.foe ? { mon: i.foe } : null, false);
        for (let f = from; f < 3; f++) {
          const o = picks[f] ?? null;
          round(f === 2 ? 'Final boss' : `Fight ${f + 2}`, f === 2 ? boss.name : label(o), o?.event ?? null, o, f === 2);
        }
      }
      const score = 100 * Math.exp(mean(steps.map((s) => Math.log(Math.max(0.01, s.p)))));
      return { score, steps };
    };

    // every combination of the options still open
    const open = [0, 1, 2].map((f) => {
      if (f < from) return [-1];
      const s = i.stages[f];
      if (s.chosen != null && s.options[s.chosen]) return [s.chosen];
      const ids = s.options.map((o, k) => (isFilled(o) ? k : -1)).filter((k) => k >= 0);
      return ids.length ? ids : [-1];
    });
    const combos: { pick: number[]; score: number; steps: Step[] }[] = [];
    for (const a of open[0]) for (const b of open[1]) for (const c2 of open[2]) {
      const pick = [a, b, c2];
      const r = run(pick.map((k, f) => (k >= 0 ? i.stages[f].options[k] : null)));
      combos.push({ pick, ...r });
    }
    combos.sort((x, y) => y.score - x.score);
    const best = combos[0];
    // best score reachable from each option at the first fork that is still open
    const f0 = open.findIndex((o, f) => f >= from && o.length > 1);
    const byOption = new Map<number, number>();
    if (f0 >= 0) for (const k of combos) byOption.set(k.pick[f0], Math.max(byOption.get(k.pick[f0]) ?? 0, k.score));
    return { best, combos, fork: f0, byOption, from };
  }
}
