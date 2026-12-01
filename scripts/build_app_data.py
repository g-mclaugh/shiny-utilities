#!/usr/bin/env python3 -I
"""Merge optimizer tile data + Bulbapedia weights + community sheets + recipes -> data/app_data.json"""
import json, os, re, collections
import openpyxl
HERE = os.path.dirname(os.path.abspath('scripts/build_app_data.py'))
D = os.path.join(HERE, '..', 'data')
opt = json.load(open(os.path.join(D, 'optimizer_extract.json')))
enc = json.load(open(os.path.join(D, 'encounters.json')))
norm = lambda n: re.sub(r'[^a-z0-9]', '', n.lower())

# --- species + tiles ---
species, regions = {}, {}
RMAP = {'paldea': ('Paldea', 5000), 'kitakami': ('Kitakami', 2000), 'terarium': ('Blueberry', 2000)}
for reg, (bulb, d) in RMAP.items():
    sp = opt[reg + '_species']; tiles = {t['tableID']: dict(id=t['tableID'], x=t['coords'][0], y=t['coords'][1], v=t['icon'], sp=[]) for t in opt[reg + '_tiles']}
    for key, s in sp.items():
        k = reg[0] + key
        species[k] = dict(dex=int(key) // 10, form=int(key) % 10, name=s['name'], types=s['types'], shiny=s['shinySprite'], ex=s.get('exclusiveTo'))
        for tid in s['tableIDs']:
            if tid in tiles: tiles[tid]['sp'].append(k)
    regions[reg] = dict(d=d, bulb=bulb, tiles=[t for t in tiles.values() if t['sp']])
    print(reg, 'species', len(sp), 'tiles w/ species', len(regions[reg]['tiles']))

# --- Bulbapedia groups (page, section, biome) with weights ---
groups = collections.OrderedDict()
for r in enc['rows']:
    g = groups.setdefault((r['region'], r['page'], r['section'], r['biome_code']), dict(region=r['region'], page=r['page'], section=r['section'], biome=r['biome_code'], mons={}))
    try: w = [float(r['weights'][s] or 0) for s in ('morning', 'day', 'evening', 'night')]
    except Exception: continue
    key = norm(r['name'] + (r['form'] or '')) if False else norm(r['name'])
    m = g['mons'].setdefault(key, dict(name=r['name'], types=r['types'], w=[0, 0, 0, 0], v=[r['scarlet'] == 'yes', r['violet'] == 'yes'], media=r['media']))
    m['w'] = [max(a, b) for a, b in zip(m['w'], w)]       # same species listed twice in a group: keep the larger (no double counting)
glist = list(groups.values())
for g in glist: g['mons'] = list(g['mons'].values())

# tile -> best Bulbapedia group by species-name Jaccard
byregion = collections.defaultdict(list)
for i, g in enumerate(glist): byregion[g['region']].append((i, {norm(m['name']) for m in g['mons']}))
matched = 0
for reg, r in regions.items():
    for t in r['tiles']:
        names = {norm(species[k]['name']) for k in t['sp']}
        best = (0, None)
        for gi, gs in byregion[r['bulb']]:
            j = len(names & gs) / len(names | gs)
            if j > best[0]: best = (j, gi)
        if best[0] >= 0.5: t['g'] = best[1]; t['j'] = round(best[0], 2); matched += 1
print('tiles matched to Bulbapedia group:', matched, 'of', sum(len(r['tiles']) for r in regions.values()))

# --- community sheets (cbk_zip) ---
guide = collections.defaultdict(list)
def read(path, tabs, tag):
    wb = openpyxl.load_workbook(path, data_only=True)
    for tab in tabs:
        for row in wb[tab].iter_rows(values_only=True):
            row = list(row)
            if row and isinstance(row[0], str) and re.match(r'^#\d+$', row[0].strip()): name, rest = row[1], row[2:]
            elif row and isinstance(row[0], str) and row[1] in ('Isolate', 'Evolve', 'Outbreak', 'Eggs', 'Breeding', 'Egg') : name, rest = row[0], row[1:]
            else: continue
            if not name or not isinstance(name, str): continue
            method, where, sandwich = (rest + [None] * 3)[:3]
            iso = next((c for c in rest[3:] if isinstance(c, (int, float))), None)
            guide[norm(name)].append(dict(src=tag, tab=tab, name=name, method=method, where=where, sandwich=sandwich, iso=iso))
read(os.path.join(D, 'raw', 'sheetA_pub.xlsx'), ['All Pokemon'], 'A')
read(os.path.join(D, 'raw', 'sheetB_dlc.xlsx'), ['Kitakami', 'Terarium', 'Paldea (W.I.P.)'], 'B')
print('guide species', len(guide), 'entries', sum(len(v) for v in guide.values()))

# --- area assignment per cell (matched pages first, then nearest matched neighbour) + terrain raster ---
import base64, math
pages_union = collections.defaultdict(set)
for g in glist:
    for m in g['mons']: pages_union[(g['region'], g['page'])].add(norm(m['name']))
page_names = sorted({p for (_, p) in pages_union})
page_idx = {p: i for i, p in enumerate(page_names)}
for reg, r in regions.items():
    cand = [(p, s) for (rg, p), s in pages_union.items() if rg == r['bulb']]
    for t in r['tiles']:
        names = {norm(species[k]['name']) for k in t['sp']}
        if 'g' in t: t['a'] = page_idx[glist[t['g']]['page']]; t['ac'] = 1; continue
        sc = sorted(((len(names & s) / len(names | s), p) for p, s in cand if len(names & s) / len(names) >= 0.9), reverse=True)
        if sc and (len(sc) == 1 or sc[0][0] - sc[1][0] > 0.1): t['a'] = page_idx[sc[0][1]]; t['ac'] = 1
    known = [t for t in r['tiles'] if 'a' in t]
    for t in r['tiles']:
        if 'a' not in t and known:
            n = min(known, key=lambda k: (k['x'] - t['x']) ** 2 + (k['y'] - t['y']) ** 2); t['a'] = n['a']; t['ac'] = 0
    r['terrain'] = base64.b64encode(open(os.path.join(D, 'terrain_%s.png' % reg), 'rb').read()).decode()
    print(reg, 'area-confident cells', sum(t.get('ac', 0) for t in r['tiles']), 'of', len(r['tiles']))

recipes = {  # pokemon.com: one filling + Herba Mystica, grants Sparkling/Encounter/Title Lv.3 of that type
 'normal': ['Tofu', 'Salty Herba Mystica', 'Sour Herba Mystica'], 'fire': ['Red Bell Pepper', 'Salty Herba Mystica', 'Spicy Herba Mystica'],
 'water': ['Cucumber', 'Salty Herba Mystica', 'Salty Herba Mystica'], 'grass': ['Lettuce', 'Salty Herba Mystica', 'Sour Herba Mystica'],
 'electric': ['Yellow Bell Pepper', 'Salty Herba Mystica', 'Spicy Herba Mystica'], 'ice': ['Klawf Stick', 'Salty Herba Mystica', 'Salty Herba Mystica'],
 'fighting': ['Pickle', 'Salty Herba Mystica', 'Salty Herba Mystica'], 'poison': ['Green Bell Pepper', 'Salty Herba Mystica', 'Spicy Herba Mystica'],
 'ground': ['Ham', 'Salty Herba Mystica', 'Salty Herba Mystica'], 'flying': ['Prosciutto', 'Salty Herba Mystica', 'Salty Herba Mystica'],
 'psychic': ['Onion', 'Salty Herba Mystica', 'Salty Herba Mystica'], 'bug': ['Cherry Tomatoes', 'Salty Herba Mystica', 'Salty Herba Mystica'],
 'rock': ['Bacon', 'Salty Herba Mystica', 'Sour Herba Mystica'], 'ghost': ['Red Onion', 'Salty Herba Mystica', 'Salty Herba Mystica'],
 'dragon': ['Avocado', 'Salty Herba Mystica', 'Salty Herba Mystica'], 'dark': ['Smoked Fillet', 'Salty Herba Mystica', 'Sweet Herba Mystica'],
 'steel': ['Hamburger', 'Salty Herba Mystica', 'Sweet Herba Mystica'], 'fairy': ['Tomato', 'Salty Herba Mystica', 'Salty Herba Mystica']}
json.dump(dict(species=species, regions=regions, groups=glist, guide=guide, recipes=recipes, solved=json.load(open(os.path.join(D,'sandwich_solved.json'))), osplit=json.load(open(os.path.join(D,'official_splits.json'))), pages=page_names), open(os.path.join(D, 'app_data.json'), 'w'), separators=(',', ':'))
print('app_data.json bytes', os.path.getsize(os.path.join(D, 'app_data.json')))
