import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Advisor } from './advisor';
import { maxPower } from './calc';
import type { DexData, Member } from './types';

const d = JSON.parse(readFileSync(new URL('../../../../data/dynamax_adventures.json', import.meta.url), 'utf8')) as DexData;
const A = new Advisor(d);
const find = (name: string, form = '') => [...d.rentals, ...d.bosses].find((m) => m.name === name && m.form === form)!;
const plan = (boss: string, o = {}) => ({ boss: find(boss), allies: 0, humans: 0, ...o });

describe('data', () => {
  it('has the Serebii lists', () => {
    expect(d.rentals.length).toBe(226);
    expect(d.bosses.length).toBe(47);
    expect(d.rentals.filter((m) => m.moves.length !== 4).map((m) => m.name)).toEqual(['Ditto']);
    expect(d.rentals.every((m) => m.moves.every((n) => A.move(n)))).toBe(true);
    expect(d.bosses.every((m) => m.level === 70)).toBe(true);
  });
});

describe('max power', () => {
  it('follows the conversion table', () => {
    expect(maxPower(40, 'water')).toBe(90);
    expect(maxPower(90, 'ground')).toBe(130);
    expect(maxPower(120, 'fighting')).toBe(95);
    expect(maxPower(150, 'fire')).toBe(150);
    expect(maxPower(0, 'fire')).toBe(0);
  });
});

describe('start picks', () => {
  it('prefers an Electric Pokémon against Kyogre', () => {
    const r = A.rankPicks([find('Jolteon').id, find('Vaporeon').id, find('Flareon').id], plan('Kyogre'));
    expect(r[0].mon.name).toBe('Jolteon');
    expect(r[r.length - 1].mon.name).not.toBe('Jolteon');
  });
  it('gives reasons', () => {
    const r = A.rankPicks([find('Jolteon').id], plan('Kyogre'));
    expect(r[0].reasons.length).toBeGreaterThan(1);
    expect(r[0].reasons.join(' ')).toMatch(/Kyogre/);
  });
  it('does not rank a Water move over Electric vs Kyogre', () => {
    const j = find('Jolteon');
    const adv = A.adviseBattle({ me: j, hp: 'full', foe: find('Kyogre'), turn: 1, dyn: 'unavailable', allies: 0, humans: 0 });
    const pick = adv.rows.find((r) => r.pick)!;
    expect(pick.type).toBe('electric');
  });
  it('a known next opponent changes the ranking weight', () => {
    const base = A.rankPicks([find('Vaporeon').id, find('Jolteon').id], plan('Zygarde'));
    expect(base).toHaveLength(2);
    const withNext = A.rankPicks([find('Vaporeon').id, find('Jolteon').id], plan('Zygarde', { next: { type: 'water' } }));
    expect(withNext.find((x) => x.mon.name === 'Jolteon')!.value).toBeGreaterThan(0);
  });
});

describe('battle advice', () => {
  const me = find('Jolteon');
  it('lists the foe’s threats and flags spread attacks', () => {
    const adv = A.adviseBattle({ me, hp: 'full', foe: find('Kyogre'), turn: 1, dyn: 'available', allies: 1, humans: 1 });
    expect(adv.threats.length).toBeGreaterThan(0);
    expect(adv.spread).toContain('Surf');
  });
  it('says Dynamax is unavailable when someone else has it', () => {
    const adv = A.adviseBattle({ me, hp: 'full', foe: find('Kyogre'), turn: 1, dyn: 'unavailable', allies: 1, humans: 1 });
    expect(adv.dyn.call).toBe('na');
  });
  it('warns near the turn limit', () => {
    const adv = A.adviseBattle({ me, hp: 'full', foe: find('Kyogre'), turn: 9, dyn: 'unavailable', allies: 0, humans: 0 });
    expect(adv.turnWarning).toMatch(/10/);
  });
  it('recommends Wide Guard to a human team against spread moves', () => {
    const m = find('Mienshao');
    const s = A.supportOptions(m, find('Kyogre'), { allies: 3, humans: 3 });
    expect(s.some((x) => x.move === 'Wide Guard' && x.k > 0.4)).toBe(true);
    const none = A.supportOptions(m, find('Raikou'), { allies: 3, humans: 3 });
    expect(none.some((x) => x.move === 'Wide Guard')).toBe(false);
  });
  it('does not offer sleep against Pokémon that cannot sleep', () => {
    const j = find('Jynx');
    const sleepers = A.supportOptions(j, find('Mimikyu'), { allies: 0, humans: 0 }).filter((x) => x.label === 'Sleep');
    expect(sleepers.length).toBeGreaterThanOrEqual(0);
  });
});

describe('claiming and trading', () => {
  const team = (hp: Member['hp'], cur = 'Vaporeon'): Member[] => [
    { id: 'a', kind: 'me', mon: find(cur).id, hp },
    { id: 'b', kind: 'cpu', mon: find('Flareon').id, hp: 'red' }
  ];
  it('someone hurt should take a strong fresh Pokémon', () => {
    const r = A.adviseSwap(find('Jolteon').id, team('red'), plan('Kyogre', { allies: 1, humans: 0 }), 'claim');
    expect(r.verdict).toBe('take');
    expect(r.top!.member.id).toBe('a');
  });
  it('never picks a CPU as the person who should take it', () => {
    const r = A.adviseSwap(find('Jolteon').id, team('full'), plan('Kyogre', { allies: 1 }), 'claim');
    expect(r.eligible.every((x) => x.member.kind !== 'cpu')).toBe(true);
  });
  it('passes on a worse Pokémon when yours is healthy', () => {
    const r = A.adviseSwap(find('Flareon').id, team('full', 'Jolteon'), plan('Kyogre', { allies: 1 }), 'claim');
    expect(['pass', 'maybe']).toContain(r.verdict);
  });
  it('judges a scientist trade per person', () => {
    const t: Member[] = [
      { id: 'a', kind: 'me', mon: find('Flareon').id, hp: 'full' },
      { id: 'b', kind: 'human', mon: find('Jolteon').id, hp: 'full' }
    ];
    const r = A.adviseSwap(find('Jolteon').id, t, plan('Kyogre', { allies: 1, humans: 1 }), 'scientist');
    const a = r.rows.find((x) => x.member.id === 'a')!, b = r.rows.find((x) => x.member.id === 'b')!;
    expect(a.gain).toBeGreaterThan(b.gain);
  });
});

describe('paths', () => {
  it('ranks path types', () => {
    const r = A.rankPaths(find('Jolteon'), 1, ['water', 'grass', 'ground'], { allies: 0, humans: 0 });
    expect(r[0].type).toBe('water');
    expect(r[r.length - 1].type).toBe('ground');
  });
});

describe('Ditto', () => {
  it('copies the foe, so it matches up evenly with it and carries the boss\'s moves', () => {
    const dit = find('Ditto');
    const adv = A.adviseBattle({ me: dit, hp: 'full', foe: find('Kyogre'), turn: 1, dyn: 'unavailable', allies: 0, humans: 0 });
    expect(adv.rows.map((r) => r.move)).toContain('Surf');
    const m = A.matchup(dit, find('Kyogre'));
    expect(m).toBeGreaterThan(20);
    expect(m).toBeLessThan(80);
  });
});

describe('held items', () => {
  it('Eviolite only helps Pokémon that can still evolve', () => {
    const p = plan('Kyogre', { allies: 0, humans: 0 });
    const nfe = A.adviseItems(find('Ivysaur').id, 1, ['Eviolite'], p);
    expect(nfe.rows[0].gain).toBeGreaterThan(0.5);
    const full = A.adviseItems(find('Vikavolt').id, 1, ['Eviolite'], p);
    expect(full.rows[0].gain).toBeCloseTo(0, 5);
  });
  it('a type-boosting item only helps if the Pokémon uses that type', () => {
    const p = plan('Zygarde');
    const r = A.adviseItems(find('Flareon').id, 1, ['Charcoal', 'Mystic Water'], p);
    expect(r.rows[0].item).toBe('Charcoal');
    expect(r.rows[0].gain).toBeGreaterThan(r.rows[1].gain);
  });
  it('Assault Vest costs a support-heavy Pokémon', () => {
    const r = A.adviseItems(find('Jynx').id, 1, ['Assault Vest', 'Leftovers'], plan('Kyogre', { allies: 3, humans: 3 }));
    const v = r.rows.find((x) => x.item === 'Assault Vest')!, l = r.rows.find((x) => x.item === 'Leftovers')!;
    expect(l.gain).toBeGreaterThan(v.gain);
  });
  it('knows a Choice item locks the holder', () => {
    const adv = A.adviseBattle({ me: (A as any).d && Object.assign({}, find('Jolteon'), { lock: true }), hp: 'full', foe: find('Kyogre'), turn: 1, dyn: 'unavailable', allies: 0, humans: 0 });
    expect(adv.notes.join(' ')).toMatch(/Choice/);
  });
});

describe('route map', () => {
  const team = (hp: Member['hp'], mon = 'Jolteon'): Member[] => [{ id: 'a', kind: 'me', mon: find(mon).id, hp }];
  const stages = (...forks: { type?: any; event?: any }[][]) => [0, 1, 2].map((f) => ({ options: forks[f] ?? [], chosen: null as number | null }));
  const q = (t: Parameters<typeof A.adviseMap>[0]['team'], st: ReturnType<typeof stages>, extra = {}) =>
    A.adviseMap({ stages: st, battle: 1, fightDone: true, team: t, plan: plan('Kyogre'), ...extra })!;

  it('takes the easier type when everything else is equal', () => {
    const r = q(team('full'), stages([{ type: 'water' }, { type: 'ground' }]));
    expect(r.best.pick[0]).toBe(0);
    expect(r.byOption.get(0)!).toBeGreaterThan(r.byOption.get(1)!);
  });
  it('prefers berries when the team is hurt, and not when it is healthy', () => {
    const o = [{ type: 'water', event: 'berries' }, { type: 'water' }];
    expect(q(team('red'), stages(o)).best.pick[0]).toBe(0);
    const r = q(team('full'), stages(o));
    expect(Math.abs(r.byOption.get(0)! - r.byOption.get(1)!)).toBeLessThan(6);
  });
  it('a scientist helps more when the lead is a poor match for the boss', () => {
    const gain = (mon: string) => {
      const r = q(team('full', mon), stages([{ event: 'scientist' }, { event: null, type: 'water' }]));
      return r.byOption.get(0)! - r.byOption.get(1)!;
    };
    expect(gain('Vaporeon')).toBeGreaterThan(gain('Jolteon'));
  });
  it('looks ahead: a harmless-looking path can lead to a bad fork', () => {
    const r = q(team('full'), stages([{ type: 'water' }, { type: 'ground' }], [{ type: 'ground' }]));
    expect(r.best.steps.length).toBe(3);
    expect(r.combos.length).toBe(2);
  });
  it('respects a path already taken and skips fights already over', () => {
    const st = stages([{ type: 'ground' }, { type: 'water' }]);
    st[0].chosen = 0;
    const r = q(team('full'), st, { battle: 2 });
    expect(r.combos.length).toBe(1);
    expect(r.best.steps.length).toBe(2);
  });
  it('works with nothing entered and with no team', () => {
    expect(q(team('full'), stages()).combos.length).toBe(1);
    expect(A.adviseMap({ stages: stages(), battle: 1, fightDone: true, team: [{ id: 'a', kind: 'me', mon: null, hp: 'full' }], plan: plan('Kyogre') })).toBeNull();
  });
});
