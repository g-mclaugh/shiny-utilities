"""Build data/za_wild.json (Legends: Z-A wild spawns in Lumiose City) for the Locator.

Input: scripts/raw/za_serebii.json, scraped from Serebii's Pokéarth Lumiose City pages:
  {"names": {slug: name}, "out": {slug: [[heading, spriteKey, name, [cell texts: "Level a - b", "Alpha ChanceN%Level: a - b"]], ...]}}
Serebii gives no spawn rates for Z-A, only levels and each Pokémon's alpha chance, so rows have no rate in the
"Wild" group and the alpha chance as the rate in the "Alpha chance" group.
Run: python3 -I scripts/build_za_wild.py
"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
raw = json.load(open(os.path.join(ROOT, 'scripts/raw/za_serebii.json'), encoding='utf-8'))

# Serebii sprite suffix -> (label shown after the name, roster form label, sprite file)
REGION = {'a': 'Alolan', 'g': 'Galarian', 'h': 'Hisuian'}
POKEAPI = {  # PokeAPI form ids, used as sprite files (the art chain falls back to PokeAPI's HOME models)
    '026-a': 10100, '052-a': 10107, '052-g': 10161, '053-a': 10108, '079-g': 10164, '080-g': 10165, '083-g': 10166,
    '105-a': 10115, '122-g': 10168, '199-g': 10172, '211-h': 10234, '479-f': 10010, '479-h': 10008, '479-m': 10012,
    '479-s': 10011, '479-w': 10009, '562-g': 10179, '618-g': 10180, '678-f': 10025, '705-h': 10241, '706-h': 10242,
    '713-h': 10243, '849-l': 10184, '876-f': 10186, '931-b': 10260, '931-w': 10262, '931-y': 10261, '978-d': 10258, '978-s': 10259,
}
OTHER = {'479-f': 'Frost', '479-h': 'Heat', '479-m': 'Mow', '479-s': 'Fan', '479-w': 'Wash', '678-f': 'Female', '876-f': 'Female',
         '849-l': 'Low Key', '931-b': 'Blue', '931-w': 'White', '931-y': 'Yellow', '978-d': 'Droopy', '978-s': 'Stretchy'}
COLOUR = {'b': 'Blue', 'o': 'Orange', 'w': 'White', 'y': 'Yellow'}
LIST_ONLY = {'centricoplaza'}

def form(key, name):
    """(dedupe key, display name, sprite file, roster form label or None)"""
    m = re.match(r'^(\d+)(?:-(\w+))?$', key)
    d, suf = int(m.group(1)), m.group(2)
    if not suf: return str(d), name, f'{d}.png', None
    if key in POKEAPI and suf in REGION and key not in OTHER: lab = REGION[suf]
    elif key in OTHER: lab = OTHER[key]
    elif d in (669, 670, 671) and suf in COLOUR: lab = COLOUR[suf] + ' Flower'
    else: return str(d), name, f'{d}.png', None  # an unknown suffix: show the base form
    fl = lab.replace(' Flower', '') if d in (669, 670, 671) else lab
    if fl == 'Female': fl = None  # the roster has no separate female entries for these
    file = f'{POKEAPI[key]}.png' if key in POKEAPI else f'{d}-{COLOUR[suf].lower()}.png'
    return key, f'{name} ({lab})', file, fl

mons, mon_ix = [], {}
def mon(key, name):
    k, n, file, fl = form(key, name)
    if k not in mon_ix:
        mon_ix[k] = len(mons); mons.append([int(k.split('-')[0]), n, file] + ([fl] if fl else []))
    return mon_ix[k]

def nums(s): return [int(x) for x in re.findall(r'\d+', s)]

def kind(slug, name):
    if slug.startswith('wildzone'): return 'route'
    return 'place'

methods = ['Wild', 'Alpha chance', 'Always alpha']
locs = []
for slug, rows in raw['out'].items():
    if not rows: continue
    name = raw['names'].get(slug, slug)
    wild, alpha, fixed = {}, {}, {}
    for _head, key, n, cells in rows:
        i = mon(key, n)
        lv = next((nums(c) for c in cells if c.startswith('Level')), [])
        if any(re.match(r'Alpha Chance\s*100%', c) for c in cells):  # a set alpha, not a roll on a normal spawn
            lo, hi = (min(lv), max(lv)) if lv else (0, 0)
            p = fixed.get(i); fixed[i] = (min(p[0], lo), max(p[1], hi)) if p else (lo, hi)
            continue
        if lv:
            lo, hi = min(lv), max(lv)
            p = wild.get(i); wild[i] = (min(p[0], lo), max(p[1], hi)) if p else (lo, hi)
        for c in cells:
            if not c.startswith('Alpha Chance'): continue
            m = re.match(r'Alpha Chance\s*(\d+(?:\.\d+)?)?%?\s*(?:Level:\s*(\d+)\s*-\s*(\d+))?', c)
            if not m.group(1): continue  # no chance given (legendaries): not an alpha roll
            ch = float(m.group(1))
            alo, ahi = (int(m.group(2)), int(m.group(3))) if m.group(2) else (lv and (min(lv), max(lv))) or (0, 0)
            p = alpha.get(i); alpha[i] = (max(p[0], ch), min(p[1], alo), max(p[2], ahi)) if p else (ch, alo, ahi)
    groups = []
    w = sorted(([i, None, lo, hi, 0] for i, (lo, hi) in wild.items()), key=lambda r: (r[2], mons[r[0]][1]))
    if w: groups.append({'m': 0, 'rows': w})
    a = sorted(([i, ch, lo, hi, 0] for i, (ch, lo, hi) in alpha.items()), key=lambda r: (-r[1], r[2], mons[r[0]][1]))
    if a: groups.append({'m': 1, 'rows': a})
    f = sorted(([i, None, lo, hi, 0] for i, (lo, hi) in fixed.items()), key=lambda r: (r[2], mons[r[0]][1]))
    if f: groups.append({'m': 2, 'rows': f})
    locs.append({'id': slug, 'name': name, 'kind': kind(slug, name), 'parts': [{'name': '', 'groups': groups}]})

data = {
    'game': 'plza', 'versions': [],
    'source': {'name': "Serebii.net's Pokéarth Lumiose City pages", 'url': 'https://www.serebii.net/pokearth/lumiosecity/'},
    'methods': methods, 'mons': mons, 'locs': locs,
}
dst = os.path.join(ROOT, 'data/za_wild.json')
json.dump(data, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(dst, os.path.getsize(dst), 'bytes,', len(locs), 'places,', len(mons), 'species/forms')
