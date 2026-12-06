import { parseCsv } from '../dex/csv';
import { blank, type Gender, type Mon } from './types';

const HEAD = ['Species', 'Dex', 'Form', 'Nickname', 'Gender', 'Game', 'Method', 'Ball', 'Date', 'Favorite', 'Notes', 'Added', 'Tag', 'Event', 'Shiny', 'Mark', 'Ribbons', 'OT', 'Location'];
const cell = (v: unknown) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

export function buildCollectionCsv(list: Mon[]): string {
  const rows = [HEAD, ...list.map((m) => [m.species, m.dex, m.form, m.nickname, m.gender, m.game, m.method, m.ball, m.date, m.fav ? 1 : 0, m.notes, m.added, m.tag, m.event ? 1 : 0, m.shiny === false ? 0 : 1, m.mark ?? '', (m.ribbons ?? []).join('; '), m.ot ?? '', m.location ?? ''])];
  return '﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

export function readCollectionCsv(text: string): { list: Mon[] } | { error: string } {
  const rows = parseCsv(text);
  if (rows.length < 2) return { error: 'That file is empty.' };
  const h = rows[0].map((x) => x.trim().toLowerCase()), at = (n: string) => h.indexOf(n);
  if (at('species') < 0 || at('dex') < 0) return { error: 'This does not look like a collection backup (it needs Species and Dex columns).' };
  const list: Mon[] = [];
  rows.slice(1).forEach((r, i) => {
    const g = (n: string) => (at(n) >= 0 ? (r[at(n)] ?? '').trim() : '');
    const dex = +g('dex');
    if (!g('species') || !dex) return;
    const gender = g('gender').toUpperCase();
    list.push({ ...blank(), id: `imp${Date.now().toString(36)}${i}`, dex, species: g('species'), form: g('form'), nickname: g('nickname'), gender: (['M', 'F', 'N'].includes(gender) ? gender : '') as Gender, game: g('game'), location: g('location'), method: g('method'), ball: g('ball'), date: g('date'), fav: g('favorite') === '1', notes: g('notes'), tag: g('tag'), event: g('event') === '1', shiny: at('shiny') < 0 || g('shiny') !== '0', mark: g('mark'), ot: g('ot'), ribbons: g('ribbons').split(';').map((x) => x.trim()).filter(Boolean), added: +g('added') || Date.now() - i });
  });
  return list.length ? { list } : { error: 'No Pokémon found in that file.' };
}

/** Entries from a backup that are not already in the collection.
 *  Identical entries are matched by counting, so if you already have 1 of 3 identical catches, the other 2 are added (not skipped). */
export function mergeImport(existing: Mon[], incoming: Mon[]): { fresh: Mon[]; skipped: number } {
  const key = (m: Mon) => [m.dex, m.form, m.nickname, m.date, m.game, m.location, m.shiny !== false ? 1 : 0, m.ot ?? ''].join('|');
  const have = new Map<string, number>();
  for (const m of existing) have.set(key(m), (have.get(key(m)) ?? 0) + 1);
  const fresh: Mon[] = [];
  for (const m of incoming) {
    const k = key(m), n = have.get(k) ?? 0;
    if (n > 0) have.set(k, n - 1); else fresh.push(m);
  }
  return { fresh, skipped: incoming.length - fresh.length };
}

/** What the gender picker should offer for a species: genderless gets none, single-gender species are fixed. */
export function genderRule(dex: number, table: Record<string, string>): 'N' | 'F' | 'M' | 'pick' {
  const g = table[String(dex)];
  return g === 'N' || g === 'F' || g === 'M' ? g : 'pick';
}
