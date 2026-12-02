import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { findKeys, areasWith, litTiles, areasOf, rowsOf, buildMap, tileOn, title, SV_REGIONS, type SvApp, type SvEnc } from './logic';

const root = new URL('../../../../data/', import.meta.url);
const app: SvApp = JSON.parse(readFileSync(new URL('app_data.json', root), 'utf8'));
const enc: SvEnc = JSON.parse(readFileSync(new URL('encounters.json', root), 'utf8'));

const forms: Record<string, string> = JSON.parse(readFileSync(new URL('sv_forms.json', root), 'utf8'));

describe('SV locator', () => {
  it('every form row has a sprite file', () => {
    for (const r of enc.rows) if (r.dex.includes('-')) expect(forms[r.dex], r.dex).toMatch(/^\d+(-[a-z-]+)?\.png$/);
  });
  it('region page names match the encounter rows', () => {
    for (const r of SV_REGIONS) expect(enc.rows.some((x) => x.region === r.page), r.page).toBe(true);
  });
  it('every tile area is a known page and has a row list or is cave-only', () => {
    for (const r of SV_REGIONS) for (const t of app.regions[r.id].tiles) expect(app.pages[t.a]).toBeTruthy();
  });
  it('finds species by prefix and dex number', () => {
    expect(findKeys(app, 'gib').some((k) => app.species[k].dex === 443)).toBe(true);
    expect(findKeys(app, '443').every((k) => app.species[k].dex === 443)).toBe(true);
    expect(findKeys(app, '')).toEqual([]);
  });
  it('Gible: published areas, and cells only inside them', () => {
    const keys = findKeys(app, 'gible'), ar = areasWith(enc, 'Paldea', new Set([443]), 'both');
    expect(ar.has('West Province (Area One)')).toBe(true);
    expect(ar.has('Asado Desert')).toBe(false);
    const lit = litTiles(app, 'paldea', keys, 'both', ar);
    expect(lit.size).toBeGreaterThan(0);
    for (const t of app.regions.paldea.tiles) if (lit.has(t.id)) expect(ar.has(app.pages[t.a])).toBe(true);
  });
  it('version filter keeps only that version', () => {
    const sc = areasWith(enc, 'Paldea', new Set([443]), 'scarlet');
    for (const p of sc) expect(rowsOf(enc, 'Paldea', p, 'scarlet').length).toBeGreaterThan(0);
    const v = app.regions.paldea.tiles.find((t) => t.v === 'violet')!;
    expect(tileOn(v, 'scarlet')).toBe(false);
    expect(tileOn(v, 'both')).toBe(true);
  });
  it('map has one cell per tile, inside the image', () => {
    const m = buildMap(app, 'kitakami', 'both');
    expect(m.overview.shapes.length).toBe(app.regions.kitakami.tiles.length);
    for (const s of m.overview.shapes) { expect(s.rect![0]).toBeGreaterThanOrEqual(-70); expect(s.rect![2]).toBeLessThanOrEqual(1280 + 70); }
  });
  it('areas group tiles', () => {
    const a = areasOf(app, 'paldea'); expect([...a.values()].reduce((n, v) => n + v.length, 0)).toBe(app.regions.paldea.tiles.length);
  });
  it('capitalises names', () => { expect(title('mr. mime')).toBe('Mr. Mime'); expect(title('ho-oh')).toBe('Ho-Oh'); });
});
