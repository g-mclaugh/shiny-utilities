import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Advisor } from './advisor';
import { Run } from './run.svelte';
import { importBattle, importFight, importMap, importPick, importRoute, type ScreenState } from './screenImport';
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
});
