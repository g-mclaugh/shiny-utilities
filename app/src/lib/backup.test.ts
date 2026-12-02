import { describe, it, expect } from 'vitest';
import { exportAll, parseBackup, importAll, isBackupKey, summarize, hasContent, backupFileName, BACKUP_APP, type StorageLike } from './backup';

/** A tiny in-memory localStorage; writing `failKey` throws, like a browser whose storage has no room for that value. */
function fake(init: Record<string, string> = {}, failKey = ''): StorageLike & { data: Map<string, string> } {
  const data = new Map(Object.entries(init));
  return {
    data,
    get length() { return data.size; },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => { if (k === failKey) throw new Error('QuotaExceededError'); data.set(k, v); },
    removeItem: (k) => { data.delete(k); }
  };
}

const sample = {
  sv_collection: JSON.stringify([{ id: 'a', dex: 25 }, { id: 'b', dex: 1 }]),
  sv_hunts: JSON.stringify([{ id: 'h', dex: 349 }]),
  sv_charm: '1',
  sv_herba: JSON.stringify({ salty: 2, sweet: 3 }),
  sv_notes: JSON.stringify({ 'scream-tail': 'near Station 4' }),
  sv_ob_log: JSON.stringify({ feebas: {}, milotic: {} }),
  'shinydex.v1': JSON.stringify({ v: 1, codes: { bulbasaur: 'S', ivysaur: 0, venusaur: 'S' } }),
  'shinydex.v1.g.sv': JSON.stringify({ v: 1, codes: { pikachu: 'S' } }),
  'shinydex.ui': JSON.stringify({ view: 'x' })
};

describe('which keys are backed up', () => {
  it('takes the app and tracker prefixes, skips snapshots, probe and the timestamp', () => {
    expect(isBackupKey('sv_collection')).toBe(true);
    expect(isBackupKey('sv_future_tool_state')).toBe(true); // tools added later are covered automatically
    expect(isBackupKey('shinydex.v1.reg.g.swsh')).toBe(true);
    expect(isBackupKey('shinydex.snaps')).toBe(false);
    expect(isBackupKey('shinydex.snaps.g.sv')).toBe(false);
    expect(isBackupKey('shinydex.probe')).toBe(false);
    expect(isBackupKey('sv_last_backup')).toBe(false);
    expect(isBackupKey('theme')).toBe(false);
    expect(isBackupKey('other_site_data')).toBe(false);
  });
});

describe('export', () => {
  it('collects only our keys, exactly as stored', () => {
    const st = fake({ ...sample, 'shinydex.snaps': '[1]', unrelated: 'x', sv_last_backup: '1' });
    const f = exportAll(st, new Date('2026-12-01T12:00:00Z'));
    expect(Object.keys(f.keys).sort()).toEqual(Object.keys(sample).sort());
    expect(f.keys.sv_charm).toBe('1');
    expect(f.app).toBe(BACKUP_APP);
    expect(f.exported).toBe('2026-12-01T12:00:00.000Z');
    expect(backupFileName(new Date('2026-12-01T12:00:00Z'))).toBe('shiny-utilities-backup-2026-12-01.json');
  });
  it('round-trips through the file format into an empty browser', () => {
    const f = exportAll(fake(sample));
    const parsed = parseBackup(JSON.stringify(f));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const fresh = fake();
    expect(importAll(fresh, parsed.file)).toEqual({ ok: true, written: Object.keys(sample).length });
    expect(Object.fromEntries(fresh.data)).toEqual(sample);
  });
});

describe('reading a backup file', () => {
  const good = (keys: Record<string, string>, extra: object = {}) => JSON.stringify({ app: BACKUP_APP, format: 1, exported: 'x', keys, ...extra });
  it('rejects things that are not backups', () => {
    expect(parseBackup('nope').ok).toBe(false);
    expect(parseBackup('[]').ok).toBe(false);
    expect(parseBackup('{"app":"other","format":1,"keys":{}}').ok).toBe(false);
    expect(parseBackup(JSON.stringify({ app: BACKUP_APP, format: 1 })).ok).toBe(false);
    expect(parseBackup(JSON.stringify({ app: BACKUP_APP, format: 1, keys: [] })).ok).toBe(false);
  });
  it('rejects a backup from a newer format with a useful message', () => {
    const r = parseBackup(good({}, { format: 99 }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/newer version/);
  });
  it('ignores keys that are not ours, so a file cannot write arbitrary storage', () => {
    const r = parseBackup(good({ sv_charm: '1', evil: 'x', 'shinydex.snaps': '[]', sv_last_backup: '9' }));
    expect(r.ok && Object.keys(r.file.keys)).toEqual(['sv_charm']);
  });
  it('rejects values of the wrong shape for keys that pages read directly', () => {
    expect(parseBackup(good({ sv_collection: '{"a":1}' })).ok).toBe(false);
    expect(parseBackup(good({ sv_hunts: 'not json' })).ok).toBe(false);
    expect(parseBackup(good({ 'shinydex.v1': '[]' })).ok).toBe(false);
    expect(parseBackup(good({ sv_notes: '[]' })).ok).toBe(false);
    expect(parseBackup(good({ sv_charm: '1' })).ok).toBe(true);
  });
  it('rejects non-string values', () => {
    expect(parseBackup(JSON.stringify({ app: BACKUP_APP, format: 1, keys: { sv_charm: 1 } })).ok).toBe(false);
  });
});

describe('restoring', () => {
  it('overwrites keys in the file and leaves other keys alone', () => {
    const st = fake({ sv_charm: '0', sv_hunts: '[]', sv_players: '4' });
    const r = parseBackup(JSON.stringify({ app: BACKUP_APP, format: 1, exported: '', keys: { sv_charm: '1', sv_hunts: '[{"id":"h"}]' } }));
    if (!r.ok) throw new Error('parse');
    expect(importAll(st, r.file)).toEqual({ ok: true, written: 2 });
    expect(st.getItem('sv_charm')).toBe('1');
    expect(st.getItem('sv_hunts')).toBe('[{"id":"h"}]');
    expect(st.getItem('sv_players')).toBe('4');
  });
  it('puts everything back if the browser refuses a write halfway', () => {
    const st = fake({ sv_charm: '0', sv_hunts: '[]' }, 'sv_players'); // the third key does not fit
    const keys = { sv_charm: '1', sv_hunts: '[{"id":"h"}]', sv_players: '3' };
    const res = importAll(st, { app: BACKUP_APP, format: 1, exported: '', keys });
    expect(res.ok).toBe(false);
    expect(st.getItem('sv_charm')).toBe('0');
    expect(st.getItem('sv_hunts')).toBe('[]');
    expect(st.getItem('sv_players')).toBeNull();
  });
});

describe('summary', () => {
  it('describes what is stored in plain words', () => {
    const rows = summarize(sample);
    const get = (l: string) => rows.find((r) => r.label === l)?.detail;
    expect(get('My collection')).toBe('2 Pokémon');
    expect(get('Hunt tracker')).toBe('1 hunt');
    expect(get('Dex tracker')).toBe('2 dex sets, 3 marked slots'); // codes of 0 are not marked
    expect(get('Herba stock')).toBe('5 Herba Mystica');
    expect(get('Spawn notes')).toBe('1 note');
    expect(get('Outbreak date-skip log')).toBe('2 species logged');
    expect(get('Settings and other data')).toBe('2 items'); // sv_charm, shinydex.ui
  });
  it('says nothing for an empty browser', () => {
    expect(summarize({})).toEqual([]);
    expect(hasContent(summarize({}))).toBe(false);
  });
  it('does not count the default settings the app writes on every visit as content', () => {
    const defaults = { sv_players: '1', sv_usedex: '0', sv_dex: '{}', sv_hideowned: '0', sv_collection: '[]', sv_hunts: '[]' };
    expect(hasContent(summarize(defaults))).toBe(false);
    expect(hasContent(summarize({ ...defaults, sv_collection: '[{"id":"a"}]' }))).toBe(true);
    expect(hasContent(summarize({ 'shinydex.v1': JSON.stringify({ codes: { a: 'S' } }) }))).toBe(true);
  });
});
