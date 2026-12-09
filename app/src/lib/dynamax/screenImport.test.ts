import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Advisor } from './advisor';
import { Run } from './run.svelte';
import { importBattle, importCatch, importEncounter, importFaints, importFight, importLost, importLair, importMap, spotPick, importMeter, importPick, importRoute, newMemo, splitWho, type ScreenState } from './screenImport';
import type { DexData } from './types';

const d = JSON.parse(readFileSync(new URL('../../../../data/dynamax_adventures.json', import.meta.url), 'utf8')) as DexData;
const id = (n: string) => d.rentals.find((m) => m.name === n && !m.form)!.id;
const fresh = () => { const r = new Run(); r.advisor = new Advisor(d); r.target = d.bosses.find((m) => m.name === 'Kyogre')!.id; return r; };
const empty = (): ScreenState => ({ updated: 0, screen: 'pick', pick: { players: [], picks: {}, offer: [], decider: null }, route: { labels: [], hearts: null, history: [] }, battle: null, bosses: [] });

describe('import from screen', () => {
  it('fills the draft from the pick screen: who took what, and what is still on offer', () => {
    const r = fresh();
    const s = empty();
    s.pick = { players: ['Ridley', 'Poppy', 'Martin', 'Freya'], decider: 'Poppy', picks: { Ridley: id('Vikavolt') },
      offer: [id('Charjabug'), id('Sneasel'), id('Dugtrio')].map((i) => ({ id: i, name: '' })) };
    importPick(r, s);
    expect(r.me.mon).toBe(id('Vikavolt'));
    expect(r.startOptions).toEqual([id('Charjabug'), id('Sneasel'), id('Dugtrio')]);
    importPick(r, s); // importing twice changes nothing
    expect(r.members.filter((m) => m.mon).length).toBe(1);
  });
  it('fills the first fork from the type labels', () => {
    const r = fresh();
    const s = empty();
    s.route = { labels: [], hearts: 4, history: [{ types: ['WATER', 'GHOST'], t: 0 }] };
    importRoute(r, s);
    expect(r.route[0].options.map((o) => o.type)).toEqual(['water', 'ghost']);
  });
  it('reads the foe, HP and PP in a fight', () => {
    const r = fresh();
    r.members[0].mon = id('Vikavolt');
    const s = empty();
    s.battle = { foe: id('Quagsire'), me: id('Vikavolt'), level: 65, hp: 100, hpmax: 195, t: 0,
      moves: [{ name: 'Spark', pp: 19, max: 20 }, { name: 'Mud-slap', pp: 10, max: 10 }, { name: 'Poison Jab', pp: 20, max: 20 }, { name: 'Bug Buzz', pp: 8, max: 10 }] };
    importBattle(r, s);
    expect(r.foe).toBe(id('Quagsire'));
    expect(r.me.pp).toEqual([19, 10, 20, 8]);
    expect(r.me.hp).toBe('green');
  });
  it('follows the fight log: turn, foe status, Dynamax energy and a shockwave', () => {
    const r = fresh();
    r.members[0].mon = id('Vikavolt');
    const s = empty();
    s.pick.players = ['Ridley', 'Poppy', 'Martin', 'Freya'];
    s.fight = { turn: 3, foe_status: 'brn', foe_hp: 0.8, shockwave: true, weak: false, pressure: true, log: [],
      dynamax: { can: 'Martin', energy: null, active: [] } };
    importFight(r, s);
    expect(r.turn).toBe(3);
    expect(r.foeStatus).toBe('brn');
    expect(r.dmx.holder).toBe(2);
    expect(r.dmx.active).toBe(false);
    expect(r.abilitiesOff).toBe(true);
    s.fight.dynamax = { can: null, energy: 'Ridley', active: ['Ridley'], me_active: true };
    importFight(r, s);
    expect(r.dmx).toMatchObject({ holder: 0, active: true });
  });
  it('builds the lair from the map scroll: rows of types and the encounters between them', () => {
    const r = fresh();
    const s = empty();
    const row = (types: string[], y: number) => types.map((type, i) => ({ type, x: 300 + i * 450, y, hits: 9 }));
    s.map = { rows: [row(['WATER', 'GHOST'], 380), row(['GROUND', 'DARK', 'FIRE', 'GHOST'], -200), row(['STEEL', 'GROUND', 'GHOST', 'WATER'], -1000), row(['GHOST'], -2300)],
      events: [{ kind: 'scientist', x: 750, y: -600, hits: 50, after_row: 1 }] };
    importMap(r, s);
    expect(r.route[0].options.map((o) => o.type)).toEqual(['water', 'ghost']);
    expect(r.route[1].options.map((o) => o.type)).toEqual(['ground', 'dark', 'fire', 'ghost']);
    expect(r.route[2].options.map((o) => o.type)).toEqual(['steel', 'ground', 'ghost', 'water']);
    expect(r.route[3].options.map((o) => o.type)).toEqual(['ghost']);
    // the scientist at x 750 sits on the line from the nearest lower path (dark, x 750) to the nearest upper path (ground, x 750)
    expect(r.route[1].options[1].linkEvents).toEqual({ 1: 'scientist' });
  });

  it("fills the links, crossroads and encounters read from the whole map (Garrett's drawn lair)", () => {
    const r = fresh();
    const s = empty();
    s.lair = {
      links: [[[0, 1, 2], [2, 3]], [[0, 1], [0, 1], [0, 1], [1, 2, 3]], [[0], [0], [0], [0]]],
      cross: [{ x: 230, y: 644, sources: [[1, 0], [1, 1], [1, 2]] }],
      events: [{ kind: 'berries', f: 0, k: 0, j: 1 }, { kind: 'backpacker', f: 0, k: 0, j: 2 }, { kind: 'scientist', f: 1, k: 0, j: null }, { kind: 'berries', f: 2, k: 2, j: 0 }],
    };
    importLair(r, s);
    expect(r.route[0].options[1].links).toEqual([2, 3]);
    expect(r.route[1].options[3].links).toEqual([1, 2, 3]);
    expect(r.route[0].options[0].linksGuess).toBe(false);
    expect(r.route[0].options[0].linkEvents).toEqual({ 1: 'berries', 2: 'backpacker' });
    expect(r.route[1].options.map((o) => !!o.cross)).toEqual([true, true, true, false]);
    expect(r.route[1].options[0].post).toBe('scientist');
    expect(r.route[2].options[2].linkEvents).toEqual({ 0: 'berries' });
    // a map of another shape is ignored
    const r2 = fresh(); s.lair.links = [[[0]]]; expect(importLair(r2, s)).toEqual([]);
  });

  it('shows a silhouette guess only when it clearly beats the next one', () => {
    expect(spotPick([{ name: 'Vespiquen', score: 0.9 }, { name: 'Sceptile', score: 0.6 }])).toBe('Vespiquen');
    expect(spotPick([{ name: 'Pelipper', score: 0.75 }, { name: 'Sceptile', score: 0.74 }])).toBeNull();
    expect(spotPick([{ name: 'Pelipper', score: 0.6 }])).toBeNull();
    expect(spotPick(undefined)).toBeNull();
    const r = fresh(); const s = empty();
    s.lair = { links: [[[0], [1]], [[0], [0], [0], [0]], [[0], [0], [0], [0]]], cross: [], events: [], spots: [[null, null], [[{ name: 'Vespiquen', score: 0.9 }], null, null, null], [null, null, null, null]] };
    importLair(r, s);
    expect(r.spotGuess['1,0'][0].name).toBe('Vespiquen');
  });

  const ev = (n: number, kind: string, extra: object = {}) => ({ n, kind, turn: 1, ...extra });
  const inFight = () => {
    const r = fresh();
    r.members[0].mon = id('Vikavolt'); r.members[1].mon = id('Sneasel');
    r.foe = id('Quagsire'); r.battle = 1; r.tab = 'fight';
    const s = empty();
    s.screen = 'battle'; s.fight_no = 1;
    s.pick.players = ['Ridley', 'Kit', 'Sophie', 'Alfie'];
    s.fight = { turn: 2, foe_status: null, foe_hp: 0.5, shockwave: false, weak: false, pressure: false, log: [], dynamax: { can: null, energy: null, active: [] } };
    return { r, s };
  };
  it('splits owners and the foe prefix off a message', () => {
    expect(splitWho('Kit’s Sneasel')).toMatchObject({ owner: 'Kit', species: 'Sneasel' });
    expect(splitWho('The opposing Giratina')).toMatchObject({ owner: null, species: 'Giratina', foeish: true });
  });
  it('a teammate fainting shows up and costs a heart; the foe fainting ends the fight; old events are not replayed', () => {
    const { r, s } = inFight();
    const memo = newMemo();
    s.fight!.log = [ev(1, 'fainted', { mon: 'Kit’s Sneasel' })];
    importFaints(r, s, memo); // first read: what happened before is skipped
    expect(r.hearts).toBe(4);
    s.fight!.log.push(ev(2, 'fainted', { mon: 'Kit’s Sneasel' }));
    importFaints(r, s, memo);
    expect(r.members[1].hp).toBe('fainted');
    expect(r.hearts).toBe(3);
    importFaints(r, s, memo);
    expect(r.hearts).toBe(3);
    s.fight!.log.push(ev(3, 'fainted', { mon: 'Quagsire' }));
    importFaints(r, s, memo);
    expect(r.fightDone).toBe(true);
    expect(r.tab).toBe('after');
  });
  it('a path choice on screen means the fight was won', () => {
    const { r, s } = inFight();
    s.screen = 'route';
    expect(importEncounter(r, s, newMemo())).toEqual([]);
    s.encounter = { id: 1, kind: 'scientist', offer: [], cursor: null };
    s.screen = 'scientist';
    importEncounter(r, s, newMemo());
    expect(r.fightDone).toBe(true);
    expect(r.live?.kind).toBe('scientist');
    expect(r.tab).toBe('after');
  });
  it('reads the Backpacker offer and records the item the cursor was on when the screen is left', () => {
    const { r, s } = inFight();
    const memo = newMemo();
    s.screen = 'items';
    s.encounter = { id: 2, kind: 'backpacker', offer: ['Life Orb', 'Shell Bell', 'Weakness Policy', 'Misty Seed', 'Bright Powder'], cursor: 'Shell Bell' };
    importEncounter(r, s, memo);
    expect(r.live?.offer).toHaveLength(5);
    s.screen = 'battle';
    importEncounter(r, s, memo);
    expect(r.me.item).toBe('Shell Bell');
  });
  it('a CPU that took the Pokémon when you skipped is recorded', () => {
    const { r, s } = inFight();
    r.defeated();
    s.screen = 'catch';
    s.catch = { id: 1, text: 'Sophie took the Quagsire!', who: 'Sophie' };
    importCatch(r, s, newMemo());
    expect(r.claimed).toBe(r.members[2].id);
    expect(r.members[2].mon).toBe(id('Quagsire'));
  });
  it('meter: the Dynamax button missing means the meter is not full; present means ready', () => {
    const { r, s } = inFight();
    const memo = newMemo();
    r.dmx = { holder: 0, meter: 3, active: false, left: 0, used: [] };
    s.fight!.dynamax.ready = false;
    importMeter(r, s, memo);
    expect(r.dmx.meter).toBe(2);
    expect(r.dyn).toBe('unavailable');
    s.fight!.dynamax.ready = true;
    importMeter(r, s, memo);
    expect(r.dyn).toBe('available');
  });
  it('the boss fight starting on screen moves on from fight 3, and beating the boss goes to the end screen', () => {
    const r = fresh();
    r.members[0].mon = id('Vikavolt');
    r.battle = 3; r.foe = id('Quagsire'); r.tab = 'fight';
    const s = empty();
    s.battle = { foe: r.target, me: null, level: 70, hp: null, hpmax: null, moves: [], t: 0 };
    importBattle(r, s);
    expect(r.battle).toBe(4);
    r.defeated();
    expect(r.tab).toBe('after');
    expect(r.battled.at(-1)).toBe(r.target);
    // even if the page never heard about the boss fight
    const r2 = fresh();
    r2.battle = 3; r2.foe = r2.target; r2.defeated();
    expect(r2.battle).toBe(4);
  });
  it('blown out of the den ends the run', () => {
    const { r, s } = inFight();
    s.lost = true;
    importLost(r, s);
    expect(r.lost).toBe(true);
    expect(r.tab).toBe('after');
  });
});
