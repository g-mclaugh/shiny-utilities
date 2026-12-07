"""Drop Paldea / Kitakami map-cell listings that belong to the next area over.

Serebii lists every spawn inside a map cell, so a cell on an area's edge also lists Pokémon that only spawn in the
neighbouring area. A listing is dropped only when all of these hold:
  - its species is not in the cell's own area list (Bulbapedia's per-area lists in data/app_data.json 'groups');
  - it IS in the list of an area that a touching cell belongs to;
  - the species never shows up in an inner cell of the area (one whose eight neighbours are all the same area),
    which guards against gaps in Bulbapedia's lists.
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
    inner = collections.defaultdict(set)  # area -> species seen in its inner cells
    for c in cells:
        if near(c) == {c[2]}: inner[c[2]] |= {norm(r[1]) for r in c[3]}
    dropped = collections.Counter()
    for c in cells:
        others = near(c) - {c[2]}
        if not others or c[2] not in lists: continue
        keep = []
        for r in c[3]:
            n = norm(r[1])
            if n not in lists[c[2]] and n not in inner[c[2]] and any(n in lists[o] for o in others): dropped[(c[2], r[1])] += 1
            else: keep.append(r)
        c[3] = keep
    print(f'{key}: dropped {sum(dropped.values())} listings from neighbouring areas; most: {dropped.most_common(8)}')
json.dump(data, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))
