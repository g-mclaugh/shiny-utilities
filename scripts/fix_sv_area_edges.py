"""Mark Paldea / Kitakami map-cell listings that belong to the next area over.

Serebii lists every spawn inside a map cell, so a cell on an area's edge also lists Pokémon that only spawn in the
neighbouring area. Such a listing keeps its place in the cell (the cell still shows what Serebii shows) but is marked
with that area (row[8]), so the area's lists and the search count it there instead. It is marked when:
  - its species is not in the cell's own area list (Bulbapedia's per-area lists in data/app_data.json 'groups');
  - it IS in the list of an area that a touching cell belongs to.
Checked by hand against live Bulbapedia pages (Casseroya Lake, Asado Desert, Poco Path, North Paldean Sea, Crystal Pool...).
Idempotent; run after any re-scrape of data/sv_cells.json (with fix_terarium_biomes.py).
Usage: python3 -I scripts/fix_sv_area_edges.py
"""
import json, os, re, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REGIONS = {'paldea': ('Paldea', 250), 'kitakami': ('Kitakami', 100)}
norm = lambda s: re.sub(r'[^a-z]', '', s.lower())

groups = json.load(open(os.path.join(ROOT, 'data/app_data.json')))['groups']
p = os.path.join(ROOT, 'data/sv_cells.json')
data = json.load(open(p))
for key, (reg, step) in REGIONS.items():
    lists = collections.defaultdict(set)
    for g in groups:
        if g['region'] == reg:
            for m in g['mons']: lists[g['page']].add(norm(m['name']))
    cells = data[key]['cells']
    at = {(c[0], c[1]): c[2] for c in cells}
    near = lambda c: {at.get((c[0] + dx * step, c[1] + dy * step)) for dx in (-1, 0, 1) for dy in (-1, 0, 1)} - {None}
    dropped = collections.Counter()
    for c in cells:
        others = near(c) - {c[2]}
        if not others or c[2] not in lists: continue
        keep = []
        for r in c[3]:
            n = norm(r[1]); r = r[:8]
            nb = next((o for o in sorted(others) if n in lists[o]), None) if n not in lists[c[2]] else None
            if nb: keep.append(r + [nb]); dropped[(c[2], r[1])] += 1
            else: keep.append(r)
        c[3] = keep
    print(f'{key}: marked {sum(dropped.values())} listings as the next area\'s; most: {dropped.most_common(8)}')
json.dump(data, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))
