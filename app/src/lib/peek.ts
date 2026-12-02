import { cap } from '#lib/types';
import type { Game } from '#lib/swsh/logic';
import { levelText, spawnsOf, weatherName, type WildData } from '#lib/swsh/wild';
import { methodIcon, weatherIcon } from '#lib/swsh/forms';
import type { Hit as DenHit } from '#lib/swsh/logic';
import { rateOf, type Hit as LgHit } from '#lib/lgpe/logic';

/** What the Pokémon card needs to know about a Pokémon. `fl` is set for regional/special forms, which get no extra forms. */
export interface PeekMon { d: number; n: string; file: string; fl?: string; noForms?: boolean }
/** One row of the card's "where" list. A number `rate` draws a percentage and bar; otherwise `side` is shown in its place. */
export interface PeekPlace { id: string; name: string; icon: string; sub?: string; rate?: number | null; side?: string; tag?: { text: string; cls: string } }

const wxIcons = (ws: number[], data: WildData) => (ws.includes(0) || ws.length > 4 ? '' : ' · ' + ws.map((w) => weatherIcon(w) || weatherName(data, w)).join(''));

/** Sword/Shield wild spawns: one row per location, its best spawn plus how many others it has there. */
export function wildPlaces(data: WildData, key: string, game: Game, weather: number | null): PeekPlace[] {
  const out: (PeekPlace & { n: number })[] = [];
  for (const h of spawnsOf(data, key, game, weather)) {
    const p = out.find((x) => x.id === h.loc.id);
    if (p) { p.n++; continue; }
    out.push({ id: h.loc.id, name: h.loc.name, icon: methodIcon(h.method), rate: h.rate, side: 'wanders', n: 0, sub: `Lv ${levelText(h.lo, h.hi)}${wxIcons(h.weathers, data)}` });
  }
  return out.map(({ n, ...p }) => ({ ...p, sub: p.sub + (n ? ` · +${n} more here` : '') }));
}

/** Sword/Shield raid dens: one row per den (red beam is the common den, purple the rare one). */
export function denPlaces(hits: DenHit[], both: boolean): PeekPlace[] {
  return hits.map((h) => ({
    id: h.loc.id, name: h.loc.name, icon: h.den.kind === 'rare' ? '🟣' : '🔴', sub: `Den ${h.den.n} · ${h.den.kind}`, side: h.den.kind === 'rare' ? 'rare den' : 'common den',
    tag: both && h.games !== 'both' ? { text: h.games === 'sword' ? 'Sword only' : 'Shield only', cls: h.games } : undefined
  }));
}

const KANTO_ICON: Record<string, string> = { walking: '👣', sky: '🕊️', water: '🌊', 'rare spawn': '⭐', interactable: '🪨' };
/** Let's Go wild spawns: one row per area (its best rate), with the part of the area when it has one. */
export function kantoPlaces(hits: LgHit[], showVersion: boolean): PeekPlace[] {
  const out: (PeekPlace & { n: number })[] = [];
  const sorted = [...hits].sort((a, b) => rateOf(b.mon.r) - rateOf(a.mon.r));
  for (const h of sorted) {
    const p = out.find((x) => x.id === h.area.id);
    if (p) { p.n++; continue; }
    const r = rateOf(h.mon.r);
    out.push({
      id: h.area.id, name: h.area.name + (h.part ? ` (${h.part})` : ''), icon: KANTO_ICON[h.kind.toLowerCase()] ?? '👣', rate: r >= 0 ? r : undefined, side: h.kind, n: 0,
      sub: `Lv ${h.mon.l}`, tag: showVersion && h.mon.v !== 'B' ? { text: h.mon.v === 'P' ? 'Pikachu only' : 'Eevee only', cls: h.mon.v === 'P' ? 'pikachu' : 'eevee' } : undefined
    });
  }
  return out.map(({ n, ...p }) => ({ ...p, sub: p.sub + (n ? ` · +${n} more here` : '') }));
}

/** Legends: Arceus outbreaks: one row per area, saying whether it is a mass or massive mass outbreak there. */
export function arceusPlaces(where: { area: string; kind: 'mo' | 'mmo' }[]): PeekPlace[] {
  const out: PeekPlace[] = [];
  for (const w of where) {
    const p = out.find((x) => x.id === w.area);
    const k = w.kind === 'mo' ? 'mass outbreak' : 'massive mass outbreak';
    if (p) p.sub += ` · ${k}`; else out.push({ id: w.area, name: w.area, icon: w.kind === 'mo' ? '🌀' : '🌪️', sub: k });
  }
  return out;
}

/** A Scarlet/Violet species entry as a card Pokémon. Its sprite file is the shiny one; forms other than the default get no extra forms. */
export function svMon(sp: { dex: number; form: number; name: string; shiny: string }): PeekMon {
  return { d: sp.dex, n: cap(sp.name), file: sp.shiny, noForms: sp.form !== 0 };
}

/** A Pokémon known only by national dex number (collection, hunts); sprites come from PokeAPI's HOME set. */
export const dexMon = (d: number, n: string): PeekMon => ({ d, n, file: `${d}.png` });
export const homeSrc = (file: string, shiny: boolean) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/${shiny ? 'shiny/' : ''}${file}`;
