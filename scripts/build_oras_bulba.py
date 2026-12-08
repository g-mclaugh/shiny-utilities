"""Rebuild data/oras_wild.json from Bulbapedia's Hoenn location pages (the "Generation VI" tables).

PokeAPI's Omega Ruby / Alpha Sapphire data is badly incomplete (no route grass, no National Dex fishing / surf tables, the Safari
Zone had 3 species). Input: scripts/raw/oras_bulba/part*.txt, a compact dump of each page's {{Catch/entryoras}} rows, produced from
a browser on Garrett's PC (Bulbapedia is blocked from the cloud shell) and macros.txt (blocks repeated on many routes, used as !NAME).
Line format:  #Place   =Part name   @Sub-table name   dex~[R|S]~Method~Level(s)~Rate%~Form
Not covered by Bulbapedia's tables and kept from the old PokeAPI rows: fixed encounters, gifts, roamers, Mirage spots, Soaring flocks.
Usage: python3 -I scripts/build_oras_bulba.py
"""
import json, os, re, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'scripts/raw/oras_bulba')
LABEL = {'Surf': 'Surfing', 'Fish Old': 'Old Rod', 'Fish Good': 'Good Rod', 'Fish Super': 'Super Rod', 'Horde Encounter': 'Horde',
         'Seaweed': 'Diving', 'Dive': 'Diving', '1F-4F': 'Cave', 'Sand': 'Sand'}
def kind(n):
    if re.match(r'^Route \d+', n): return 'route'
    return 'town' if re.search(r'(City|Town)$', n) else 'place'

def load():
    macros, cur = {}, None
    for l in open(os.path.join(RAW, 'macros.txt'), encoding='utf-8').read().split('\n'):
        if not l: continue
        if '~' not in l: cur = macros.setdefault(l, [])
        else: cur.append(l)
    lines = []
    for f in sorted(glob.glob(os.path.join(RAW, 'part*.txt'))):
        for l in open(f, encoding='utf-8').read().split('\n'):
            if l.startswith('!'): lines += macros[l[1:]]
            elif l: lines.append(l)
    return lines

def main():
    path = os.path.join(ROOT, 'data/oras_wild.json')
    old = json.load(open(path))
    roster = {r['d']: r['n'] for r in json.load(open(os.path.join(ROOT, 'data/dex_roster.json'))) if not r['f']}
    for m in old['mons']: roster.setdefault(m[0], m[1])
    mons, mon_ix = [], {}
    def mon(dex, form=''):
        k = (dex, form)
        if k not in mon_ix:
            n = roster.get(dex, f'#{dex}')
            mon_ix[k] = len(mons); mons.append([dex, f'{n} ({form})' if form else n, f'{dex}.png'])
        return mon_ix[k]
    methods, meth_ix = [], {}
    def mi(label):
        if label not in meth_ix: meth_ix[label] = len(methods); methods.append(label)
        return meth_ix[label]

    # place -> part -> label -> {(mon, rate, lo, hi): mask}
    places, order = {}, []
    place = part = sub = None; bad = 0
    for l in load():
        if l[0] == '#': place = l[1:]; places.setdefault(place, {}); part = ''; sub = ''; continue
        if l[0] == '=':
            t = l[1:].strip()
            part = '' if re.match(r'^(Generation VI|Pok[eé]mon Omega|Random Berry|Rock Smash)', t) else t
            sub = ''; continue
        if l[0] == '@': sub = l[1:].strip(); continue
        f = l.split('~')
        dex, ver, meth, lvl, rate, form = int(f[0]), f[1], f[2], f[3], f[4], f[5] if len(f) > 5 else ''
        lv = [int(x) for x in re.findall(r'\d+', lvl)]
        if not lv: bad += 1; continue
        r = re.match(r'(\d+(?:\.\d+)?)%', rate); r = float(r[1]) if r else None
        label = LABEL.get(meth, meth)
        if sub.startswith('DexNav'): label = 'DexNav hidden · ' + ('Grass' if label == 'Tall grass' else label)
        elif sub == 'Horde': label = 'Horde'  # Routes 118 / 121 list their hordes under Grass / Tall grass: same flocks
        mask = {'': 3, 'R': 1, 'S': 2}[ver]
        d = places[place].setdefault(part, {}).setdefault(label, {})
        k = (mon(dex, form), r, min(lv), max(lv))
        d[k] = d.get(k, 0) | mask
    if bad: print('rows without a level:', bad)

    def pid(name): return re.sub(r'[^a-z0-9]', '', name.lower())
    oldloc = {l['id']: l for l in old['locs']}
    keep_labels = ('Fixed encounter', 'Gift', 'Roaming')
    out, used = [], set()
    for name, parts in places.items():
        i = pid(name); used.add(i)
        ps = []
        for pn, labels in parts.items():
            gs = []
            for label, rows in labels.items():
                rr = [[m_, r, lo, hi, 0 if mask == 3 else mask] for (m_, r, lo, hi), mask in rows.items()]
                if label.startswith('DexNav'): rr = [[a, None, c, d, e] for a, b, c, d, e in rr]
                rr.sort(key=lambda x: (-(x[1] or 0), -x[3], mons[x[0]][1]))
                gs.append({'m': mi(label), 'rows': rr})
            ps.append({'name': pn, 'groups': gs})
        # keep PokeAPI's fixed encounters and gifts for the place
        ol = oldloc.get(i)
        if ol:
            extra = []
            for p in ol['parts']:
                for g in p['groups']:
                    lab = old['methods'][g['m']]
                    if lab.startswith(keep_labels):
                        extra.append({'m': mi(lab), 'rows': [[mon(old['mons'][r[0]][0]), r[1], r[2], r[3], r[4]] for r in g['rows']]})
            if extra:
                if len(ps) == 1: ps[0]['groups'].extend(extra)
                else: ps.append({'name': 'Special encounters', 'groups': extra})
        out.append({'id': i, 'name': name, 'kind': kind(name), 'parts': ps})
    for l in old['locs']:
        if l['id'] in used: continue
        ps = []
        for p in l['parts']:
            ps.append({'name': p['name'], 'groups': [{'m': mi(old['methods'][g['m']]), 'rows': [[mon(old['mons'][r[0]][0]), r[1], r[2], r[3], r[4]] for r in g['rows']]} for g in p['groups']]})
        out.append({**l, 'parts': ps})
    def sortkey(l): return (0, int(re.match(r'Route (\d+)', l['name'])[1]), '') if l['kind'] == 'route' else (1, 0, l['name'])
    out.sort(key=lambda l: l['name'])
    data = {**old, 'source': {'name': 'Bulbapedia location pages (Generation VI tables); fixed encounters from PokeAPI', 'url': 'https://bulbapedia.bulbagarden.net/wiki/Hoenn'},
            'methods': methods, 'mons': mons, 'locs': out}
    json.dump(data, open(path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(out), 'places,', len(mons), 'Pokémon,', len({m[0] for m in mons}), 'species')

    # sanity: plain tables should add up to ~100% per version
    for l in out:
        for p in l['parts']:
            for g in p['groups']:
                lab = methods[g['m']]
                if lab.startswith(('DexNav', 'Fixed', 'Gift', 'Roaming', 'Special', 'Horde')) or any(r[1] is None for r in g['rows']): continue
                for b in (1, 2):
                    t = sum(r[1] for r in g['rows'] if r[4] == 0 or r[4] & b)
                    if t and abs(t - 100) > 0.5: print('  not 100%:', l['name'], p['name'], lab, 'RS'[b - 1], t)

if __name__ == '__main__': main()
