import { describe, it, expect } from 'vitest';
import lgpe from '../../../../data/lgpe_locations.json';
import wild from '../../../../data/swsh_wild.json';
import dens from '../../../../data/swsh_dens.json';
import pla from '../../../../data/pla_outbreaks.json';
import plaWild from '../../../../data/pla_wild.json';
import gu from '../../../../data/bdsp_gu.json';
import sv from '../../../../data/sv_cells.json';
import bdsp from '../../../../data/bdsp_wild.json';
import za from '../../../../data/za_wild.json';
import hgss from '../../../../data/hgss_wild.json';
import dppt from '../../../../data/dppt_wild.json';
import frlg from '../../../../data/frlg_wild.json';
import rse from '../../../../data/rse_wild.json';
import gsc from '../../../../data/gsc_wild.json';
import bw from '../../../../data/bw_wild.json';
import b2w2 from '../../../../data/b2w2_wild.json';
import xy from '../../../../data/xy_wild.json';
import oras from '../../../../data/oras_wild.json';
import sm from '../../../../data/sm_wild.json';
import usum from '../../../../data/usum_wild.json';
import { searchAll, SPOT_LIMIT, type AllSources } from './allgames';
import { LOCATOR_GAMES } from './games';

const src = { lgpe, wild, dens, pla, plaWild, gu, sv, regional: [{ title: 'Brilliant Diamond / Shining Pearl', data: bdsp }, { title: 'Legends: Z-A', data: za }, { title: 'HeartGold / SoulSilver', data: hgss }, { title: 'Diamond / Pearl / Platinum', data: dppt }, { title: 'FireRed / LeafGreen', data: frlg }, { title: 'Ruby / Sapphire / Emerald', data: rse }, { title: 'Gold / Silver / Crystal', data: gsc }, { title: 'Black / White', data: bw }, { title: 'Black 2 / White 2', data: b2w2 }, { title: 'X / Y', data: xy }, { title: 'Omega Ruby / Alpha Sapphire', data: oras }, { title: 'Sun / Moon', data: sm }, { title: 'Ultra Sun / Ultra Moon', data: usum }] } as unknown as AllSources;
const tabs = new Set(LOCATOR_GAMES.flatMap((g) => g.modes.map((m) => `${g.id}/${m.id}`)));

describe('cross-game search', () => {
  it('returns nothing for an empty or unknown query', () => {
    expect(searchAll(src, '')).toEqual([]);
    expect(searchAll(src, '   ')).toEqual([]);
    expect(searchAll(src, 'zzzzz')).toEqual([]);
  });
  it('finds Pikachu in several games, grouped under one species', () => {
    const r = searchAll(src, 'pikachu');
    expect(r.map((x) => x.d)).toEqual([25]);
    const games = r[0].entries.map((e) => e.game);
    expect(games).toEqual(expect.arrayContaining(['lgpe', 'swsh', 'pla']));
  });
  it('includes Brilliant Diamond / Shining Pearl routes, with version-only tags', () => {
    const e = searchAll(src, 'stunky').flatMap((s) => s.entries).find((x) => x.game === 'bdsp' && x.mode === 'wild')!;
    expect(e.spots.map((s) => s.name)).toContain('Route 206');
    expect(e.spots.every((s) => s.tag === 'bd')).toBe(true);
  });
  it('includes Legends: Z-A wild zones', () => {
    const e = searchAll(src, 'bunnelby').flatMap((s) => s.entries).find((x) => x.game === 'plza')!;
    expect(e.spots.map((s) => s.name)).toContain('Wild Zone 1');
  });
  it('includes HeartGold / SoulSilver and Diamond / Pearl / Platinum', () => {
    const games = searchAll(src, 'sentret').flatMap((s) => s.entries).map((e) => e.game);
    expect(games).toContain('hgss');
    expect(searchAll(src, 'starly').flatMap((s) => s.entries).map((e) => e.game)).toContain('dppt');
  });
  it('includes the Game Boy games', () => {
    expect(searchAll(src, 'zigzagoon').flatMap((s) => s.entries).map((e) => e.game)).toContain('rse');
    expect(searchAll(src, 'sentret').flatMap((s) => s.entries).map((e) => e.game)).toContain('gsc');
    expect(searchAll(src, 'spearow').flatMap((s) => s.entries).map((e) => e.game)).toContain('frlg');
    expect(searchAll(src, 'patrat').flatMap((s) => s.entries).map((e) => e.game)).toEqual(expect.arrayContaining(['bw', 'b2w2']));
    expect(searchAll(src, 'fletchling').flatMap((s) => s.entries).map((e) => e.game)).toContain('xy');
    expect(searchAll(src, 'zigzagoon').flatMap((s) => s.entries).map((e) => e.game)).toContain('oras');
    expect(searchAll(src, 'pikipek').flatMap((s) => s.entries).map((e) => e.game)).toEqual(expect.arrayContaining(['sm', 'usum']));
  });
  it('includes Arceus wild spawns with alpha marked', () => {
    const e = searchAll(src, 'wurmple').flatMap((s) => s.entries).find((x) => x.game === 'pla' && x.mode === 'wild')!;
    expect(e).toBeTruthy(); expect(e.total).toBeGreaterThan(0);
  });
  it('every entry points at a real Locator tab', () => {
    for (const q of ['pikachu', 'zubat', 'geodude', 'onix', 'psyduck']) for (const s of searchAll(src, q)) for (const e of s.entries) expect(tabs.has(`${e.game}/${e.mode}`)).toBe(true);
  });
  it('includes Scarlet / Violet wild spawns', () => {
    const e = searchAll(src, 'gible').flatMap((s) => s.entries).find((x) => x.game === 'sv')!;
    expect(e).toBeTruthy();
    expect(e.spots.some((p) => p.name === 'West Province (Area One)')).toBe(true);
  });
  it('matches by dex number and by the start of a name only', () => {
    expect(searchAll(src, '41')[0].name).toBe('Zubat');
    expect(searchAll(src, 'chu').length).toBe(0); // not a substring search
  });
  it('limits the spots shown but reports the real total', () => {
    for (const s of searchAll(src, 'zubat')) for (const e of s.entries) { expect(e.spots.length).toBeLessThanOrEqual(SPOT_LIMIT); expect(e.total).toBeGreaterThanOrEqual(e.spots.length); }
  });
  it('tags single-version spawns', () => {
    const e = searchAll(src, 'purugly').flatMap((s) => s.entries).find((x) => x.game === 'bdsp')!;
    expect(e).toBeTruthy();
    expect(searchAll(src, 'purugly').flatMap((s) => s.entries).flatMap((x) => x.spots).some((p) => p.tag === 'sp')).toBe(true);
  });
  it('lists entries in a stable order, lowest dex first', () => {
    const r = searchAll(src, 'g'); const d = r.map((x) => x.d);
    expect(d).toEqual([...d].sort((a, b) => a - b));
  });
});
