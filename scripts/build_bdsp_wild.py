"""Build data/bdsp_wild.json (Brilliant Diamond / Shining Pearl overworld spawns) for the Locator.

Input: scripts/raw/bdsp_serebii.json, scraped from Serebii's Pokéarth Sinnoh pages (the BDSP tab of each page):
  {"names": {slug: name}, "out": {slug: [[subArea, method, "bd"|"sp", [[spriteKey, name, "rate%", "lo - hi"], ...]], ...]}}
Output: the shared "regional wild" format read by lib/regional (see types there).
Run: python3 -I scripts/build_bdsp_wild.py
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
raw = json.load(open(os.path.join(ROOT, 'scripts/raw/bdsp_serebii.json'), encoding='utf-8'))

FORM_NAME = {'422-e': 'Shellos (East Sea)', '423-e': 'Gastrodon (East Sea)'}
FORM_FILE = {'422-e': '422-east.png', '423-e': '423-east.png'}
FORM_LABEL = {'422-e': 'East Sea', '423-e': 'East Sea'}
METHOD = {
    'Random Encounter': 'Grass / cave', 'Random Encounter - Morning': 'Grass / cave · morning',
    'Random Encounter - Day': 'Grass / cave · day', 'Random Encounter - Night': 'Grass / cave · night',
    'PokéRadar': 'Poké Radar', 'Swarm': 'Swarm', 'Surfing': 'Surfing',
    'Fishing - Old Rod': 'Old Rod', 'Fishing - Good Rod': 'Good Rod', 'Fishing - Super Rod': 'Super Rod',
    'Honey Tree': 'Honey Tree', 'Honey Tree - Rare': 'Honey Tree · rare', 'Honey Tree - Very Rare': 'Honey Tree · very rare',
    'Interactable Pokémon': 'Fixed encounter', 'Interactable': 'Fixed encounter', 'Encounters': 'Grass / cave',
    'Underground Encounters': None,  # the Grand Underground has its own view
}
SKIP = {'grandunderground', 'index'}

def kind(slug, name):
    if name.startswith('Route '): return 'route'
    if re.search(r'(City|Town)$', name): return 'town'
    return 'place'

mons, mon_ix = [], {}
def mon(key, name):
    base = key.split('-')[0]
    if base == '201': key, name = '201', 'Unown'  # every Unown letter is one entry
    d = int(base)
    k = key if key in FORM_NAME else str(d)
    if k not in mon_ix:
        mon_ix[k] = len(mons)
        mons.append([d, FORM_NAME.get(k, name), FORM_FILE.get(k, f'{d}.png')] + ([FORM_LABEL[k]] if k in FORM_LABEL else []))
    return mon_ix[k]

methods, meth_ix = [], {}
def method(m):
    if m not in meth_ix: meth_ix[m] = len(methods); methods.append(m)
    return meth_ix[m]

def lv(s):
    a = [int(x) for x in re.findall(r'\d+', s or '')] or [0]
    return min(a), max(a)

def rate(s):
    m = re.search(r'[\d.]+', s or '')
    return float(m.group()) if m else None

locs = []
for slug, tables in raw['out'].items():
    if slug in SKIP: continue
    name = raw['names'].get(slug, slug)
    parts = {}  # sub -> method -> ver -> {mon: (rate, lo, hi)}
    for sub, m, ver, rows in tables:
        label = METHOD.get(m, m)
        if label is None: continue
        per = parts.setdefault(sub, {}).setdefault(label, {}).setdefault(ver, {})
        for key, n, r, l in rows:
            i = mon(key, n); lo, hi = lv(l); rt = rate(r)
            if i in per:  # Unown letters: add the rates, widen the levels
                p = per[i]; per[i] = ((p[0] or 0) + (rt or 0) if p[0] is not None or rt is not None else None, min(p[1], lo), max(p[2], hi))
            else: per[i] = (rt, lo, hi)
    out_parts = []
    for sub, ms in parts.items():
        # collapse morning/day/night when all three are the same table
        tod = [f'Grass / cave · {t}' for t in ('morning', 'day', 'night')]
        if all(t in ms for t in tod) and ms[tod[0]] == ms[tod[1]] == ms[tod[2]]:
            ms = {('Grass / cave' if k == tod[0] else k): v for k, v in ms.items() if k not in tod[1:]}
        groups = []
        for label, vers in ms.items():
            bd, sp = vers.get('bd', {}), vers.get('sp', {})
            rows = []
            for i in dict.fromkeys([*bd, *sp]):
                a, b = bd.get(i), sp.get(i)
                if a and b and a == b: rows.append([i, a[0], a[1], a[2], 0])
                else:
                    if a: rows.append([i, a[0], a[1], a[2], 1])
                    if b: rows.append([i, b[0], b[1], b[2], 2])
            rows.sort(key=lambda r: (-(r[1] or 0), r[2], mons[r[0]][1]))
            if rows: groups.append({'m': method(label), 'rows': rows})
        if groups: out_parts.append({'name': sub, 'groups': groups})
    locs.append({'id': re.sub(r'[^a-z0-9]', '', slug), 'name': name, 'kind': kind(slug, name), 'parts': out_parts})

data = {
    'game': 'bdsp', 'versions': ['bd', 'sp'],
    'source': {'name': "Serebii.net's Pokéarth Sinnoh pages (BDSP tab)", 'url': 'https://www.serebii.net/pokearth/sinnoh/'},
    'methods': methods, 'mons': mons, 'locs': locs,
}
dst = os.path.join(ROOT, 'data/bdsp_wild.json')
json.dump(data, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(dst, os.path.getsize(dst), 'bytes,', len(locs), 'places,', sum(1 for l in locs if l['parts']), 'with spawns,', len(mons), 'species')
