"""Rebuild data/sm_wild.json and data/usum_wild.json from Bulbapedia's Alola location pages.

Input: scripts/raw/alola_bulba/<place>.txt, the "==Pokémon==" wikitext section of each page (fetched through the MediaWiki
API from a browser on Garrett's PC; Bulbapedia is blocked from the cloud shell). Each page has a Sun / Moon and an Ultra Sun /
Ultra Moon section; inside, {{Catch/div|type|label}} starts a block ("First two fields of grass east of the player's house")
and {{Catch/entry7 / entryusum|dex|name|flagA|flagB|method|level|rateA|rateB|allies=...}} is one Pokémon.
Places with no parsable table keep their previous (PokeAPI) rows from the existing JSON.
Usage: python3 -I scripts/build_alola_bulba.py
"""
import json, os, re, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'scripts/raw/alola_bulba')
GAMES = {'sm': ('sm', ['sun', 'moon'], 'entry7'), 'usum': ('usum', ['ultrasun', 'ultramoon'], 'entryusum')}
ALOLAN = {19: 10091, 20: 10092, 26: 10100, 27: 10101, 28: 10102, 37: 10103, 38: 10104, 50: 10105, 51: 10106, 52: 10107, 53: 10108,
          74: 10109, 75: 10110, 76: 10111, 88: 10112, 89: 10113, 103: 10114, 105: 10115}
METHOD = {'Surf': 'Surfing', 'Fish': 'Fishing'}

def split_top(s):
    out, depth, cur, i = [], 0, '', 0
    while i < len(s):
        two = s[i:i + 2]
        if two in ('{{', '[['): depth += 1; cur += two; i += 2; continue
        if two in ('}}', ']]'): depth -= 1; cur += two; i += 2; continue
        if s[i] == '|' and depth == 0: out.append(cur); cur = ''
        else: cur += s[i]
        i += 1
    out.append(cur)
    return out

def clean(s):
    s = re.sub(r'<br\s*/?>', ' ', s)
    s = re.sub(r'</?small>', '', s)
    for _ in range(4):
        s = re.sub(r'\{\{color2\|[^|{}]*\|([^|{}]*)\|([^{}]*)\}\}', lambda m: m[2], s)
        s = re.sub(r'\{\{color2\|[^|{}]*\|([^|{}]*)\}\}', lambda m: m[1].split('#')[-1], s)
        s = re.sub(r'\{\{rt\|(\d+)\|[^{}]*\}\}', r'Route \1', s)
        s = re.sub(r'\{\{(?:p|pcolor)\|([^|{}]*)[^{}]*\}\}', r'\1', s)
        s = re.sub(r'\{\{tt\|([^|{}]*)\|[^{}]*\}\}', r'\1', s)
    s = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', s)
    return re.sub(r'\s+', ' ', s).strip(' .')

def kind(name):
    if re.match(r'^Route \d+', name): return 'route'
    if re.search(r'(City|Town|Village)$', name): return 'town'
    return 'place'

def build(game):
    gid, vers, tag = GAMES[game]
    path = os.path.join(ROOT, f'data/{game}_wild.json')
    old = json.load(open(path))
    roster = {r['d']: r['n'] for r in json.load(open(os.path.join(ROOT, 'data/dex_roster.json'))) if not r['f']}
    lookup = {}
    for m in old['mons']: lookup[(m[0], m[3] if len(m) > 3 else '')] = m
    mons, mon_ix = [], {}
    def mon(dex, form=''):
        k = (dex, form)
        if k not in mon_ix:
            if k in lookup: row = list(lookup[k])
            elif form == 'Alolan' and dex in ALOLAN: row = [dex, f'{roster.get(dex, "#" + str(dex))} (Alolan)', f'{ALOLAN[dex]}.png', 'Alolan']
            else: row = list(lookup.get((dex, ''), [dex, roster.get(dex, f'#{dex}'), f'{dex}.png']))[:3]
            mon_ix[k] = len(mons); mons.append(row)
        return mon_ix[k]
    methods, meth_ix = [], {}
    def mi(label):
        if label not in meth_ix: meth_ix[label] = len(methods); methods.append(label)
        return meth_ix[label]
    def ref(dex_s, name, form=''):
        d = re.match(r'\d+', dex_s)
        dex = int(d[0]); f = 'Alolan' if (dex_s.endswith('A') or form.startswith('Alolan')) else ''
        return mon(dex, f)
    def lvl(s):
        m = re.match(r'(\d+)(?:\s*[-–]\s*(\d+))?', s.strip())
        return (int(m[1]), int(m[2] or m[1])) if m else (0, 0)

    def add(cur, label, m_, rs, avail, lo, hi, cs):
        if cur is None: return
        for vi in range(2):
            if avail[vi]:
                k = (m_, rs[vi], lo, hi, cs); cur['rows'].setdefault(label, {}).setdefault(k, 0); cur['rows'][label][k] |= 1 << vi
    parsed = {}
    for fp in sorted(glob.glob(os.path.join(RAW, '*.txt'))):
        pname = os.path.basename(fp)[:-4]
        pid = re.sub(r'[^a-z0-9]', '', pname.lower())
        section = None; sub = ''; spot = ''; parts = []; cur = None
        for line in open(fp, encoding='utf-8').read().split('\n'):
            h = re.match(r'^(={2,6})\s*(.*?)\s*\1\s*$', line)
            if h:
                n, t = len(h[1]), h[2]
                if n == 3:
                    low = t.lower()
                    if 'demo' in low: section = None
                    elif 'ultra' in low: section = 'usum'
                    elif 'sun' in low: section = 'sm'
                    else: section = None
                    sub = spot = ''; cur = None
                elif n >= 4: sub = clean(t); spot = ''; cur = None
                continue
            if section != game: continue
            m = re.match(r'^\{\{Catch/div\|[a-z]*\|?(.*)\}\}\s*$', line)
            if m: spot = clean(m[1]); cur = None; continue
            if line.startswith('{{Catch/header'): spot = spot if cur else ''; continue
            m = re.match(r'^\{\{Catch/' + tag + r'\|(.*)\}\}\s*$', line)
            if not m: continue
            pos, named = [], {}
            for a in split_top(m[1]):
                k = re.match(r'^([a-z0-9]+)=(.*)$', a, re.S)
                if k and not a.startswith('{'): named[k[1]] = k[2]
                else: pos.append(a)
            if len(pos) < 6: continue
            dex_s, name, f1, f2, meth, level = [p.strip() for p in pos[:6]]
            rates = [p.strip() for p in pos[6:8]]
            def rate(x):
                r = re.search(r'(\d+(?:\.\d+)?)%', x)
                return float(r[1]) if r else None
            def has(x): return bool(x) and x != '-'
            flags = [f1 == 'yes', f2 == 'yes']
            if 'all' in named:
                rs = [rate(named['all'])] * 2; ok = [True, True]
            else:
                rs = [rate(rates[0]) if len(rates) > 0 else None, rate(rates[1]) if len(rates) > 1 else None]
                ok = [has(rates[0]) if len(rates) > 0 else True, has(rates[1]) if len(rates) > 1 else True]
            avail = [flags[i] and ok[i] for i in range(2)]
            if not any(avail): continue
            form = clean(named.get('form', ''))
            callers = []
            if 'allies' in named:
                for c in re.findall(r'\{\{MSN\|([0-9A-Za-z]+)\|([^|}]*)', named['allies']): callers.append(ref(c[0], c[1]))
            lo, hi = lvl(level)
            label = METHOD.get(meth, meth)
            if int(re.match(r'\d+', dex_s)[0]) == 0:
                # "Any" Pokémon calls these allies, only in some weather: list the allies themselves
                wx = clean(re.sub(r'\{\{MSN[^{}]*\}\}', '', named.get('allies', ''))).rstrip(':')
                label = 'SOS ally' + (f' · {wx}' if wx else '')
                for c in callers: add(cur, label, c, rs, avail, lo, hi, ())
                continue
            mi_ = ref(dex_s, name, form)
            sub_name = ' · '.join(x for x in (sub, spot) if x)
            if re.fullmatch(r'(surfing|fishing)', spot.lower()): sub_name = sub
            if cur is None or cur['name'] != sub_name:
                cur = next((x for x in parts if x['name'] == sub_name), None)
                if cur is None: cur = {'name': sub_name, 'rows': {}}; parts.append(cur)
            add(cur, label, mi_, rs, avail, lo, hi, tuple(callers))
            for c in callers: cur.setdefault('ally', {}).setdefault(c, (avail, lo, hi))
            # the same Pokémon can show up in both versions with different levels: separate rows (mask differs)
        if parts: parsed[pid] = (pname, parts)

    locs = []
    seen = set()
    for l in old['locs']:
        if l['id'] in parsed: continue
        # keep the PokeAPI rows, re-indexed into the new Pokémon table
        np_ = []
        for p in l['parts']:
            gs = []
            for g in p['groups']:
                rows = []
                for r in g['rows']:
                    om = old['mons'][r[0]]; fl = om[3] if len(om) > 3 else ''
                    fl = 'Alolan' if fl == 'Alolann' else fl
                    rows.append([mon(om[0], fl), r[1], r[2], r[3], r[4]])
                gs.append({'m': mi(old['methods'][g['m']]), 'rows': rows})
            np_.append({'name': p['name'], 'groups': gs})
        locs.append({**l, 'parts': np_})
    for pid, (pname, parts) in parsed.items():
        name = next((l['name'] for l in old['locs'] if l['id'] == pid), pname.replace('_', "'") if "_" in pname else pname)
        out_parts = []
        for p in parts:
            # allies named only as callers (Happiny, Gyarados...) are SOS-only: list them with the caller's levels
            have = {k[0] for rows in p['rows'].values() for k in rows}
            for c, (av, lo_, hi_) in p.get('ally', {}).items():
                if c not in have: add(p, 'SOS call (ally only)', c, [None, None], av, lo_, hi_, ())
            gs = []
            for label, rows in p['rows'].items():
                full = 3
                rr = []
                for (m_, r, lo, hi, cs), mask in rows.items():
                    row = [m_, r, lo, hi, 0 if mask == full else mask]
                    if cs: row.append(list(cs))
                    rr.append(row)
                rr.sort(key=lambda x: (-(x[1] or 0), x[2], mons[x[0]][1]))
                gs.append({'m': mi(label), 'rows': rr})
            out_parts.append({'name': p['name'], 'groups': gs})
        # Bulbapedia's tables do not cover fixed encounters and gifts (Ultra Beasts, Zygarde Cells...): keep PokeAPI's
        ol = next((l for l in old['locs'] if l['id'] == pid), None)
        have = {(mons[r[0]][0], mons[r[0]][3] if len(mons[r[0]]) > 3 else '') for p in out_parts for g in p['groups'] for r in g['rows']}
        if ol:
            extra = []
            for p in ol['parts']:
                for g in p['groups']:
                    lab = old['methods'][g['m']]
                    if not lab.startswith(('Fixed encounter', 'Gift')): continue
                    rows = []
                    for r in g['rows']:
                        om = old['mons'][r[0]]; fl = om[3] if len(om) > 3 else ''
                        if fl == 'Alolann': fl = 'Alolan'
                        if (om[0], fl) in have: continue
                        rows.append([mon(om[0], fl), r[1], r[2], r[3], r[4]])
                    if rows: extra.append({'m': mi(lab), 'rows': rows})
            if extra: out_parts.append({'name': 'Special encounters', 'groups': extra})
        locs.append({'id': pid, 'name': name, 'kind': kind(name), 'parts': out_parts})
    locs.sort(key=lambda l: l['name'])
    data = {'game': game, 'versions': vers, 'source': {'name': 'Bulbapedia location pages (PokeAPI for places Bulbapedia has no table for)', 'url': 'https://bulbapedia.bulbagarden.net/wiki/Alola_Route_1'},
            'methods': methods, 'mons': mons, 'locs': locs}
    json.dump(data, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(game, len(parsed), 'places from Bulbapedia,', len(locs) - len(parsed), 'kept;', len(mons), 'Pokémon;', sum(len(g['rows']) for l in locs for p in l['parts'] for g in p['groups']), 'rows')

for g in GAMES: build(g)
