"""Keep each Blueberry (Terarium) map cell to its own biome's Pokémon.

Serebii lists every spawn inside a map cell, so a cell on the edge of a biome also lists the next biome's Pokémon
(e.g. Bulbasaur, a Coastal Biome Pokémon, on Savanna cells). Using the game's per-biome lists (Bulbapedia, kept in
data/app_data.json 'groups'), a row whose species is not in its cell's biome is:
  - kept but marked as the underground area's (row[8]) when it belongs to the cave below (Torchlit Labyrinth under
    the Coastal / Savanna biomes, Chargestone Cavern under the Polar / Canyon biomes);
  - dropped otherwise (it spawns in the neighbouring biome, whose own cells list it).
Idempotent: run after any re-scrape of data/sv_cells.json.  Usage: python3 -I scripts/fix_terarium_biomes.py
"""
import json, os, re, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UNDER = {'Coastal Biome': ['Torchlit Labyrinth'], 'Savanna Biome': ['Torchlit Labyrinth'],
         'Polar Biome': ['Chargestone Cavern'], 'Canyon Biome': ['Chargestone Cavern']}
norm = lambda s: re.sub(r'[^a-z]', '', s.lower())

groups = json.load(open(os.path.join(ROOT, 'data/app_data.json')))['groups']
lists = collections.defaultdict(set)
for g in groups:
    if g['region'] == 'Blueberry':
        for m in g['mons']: lists[g['page']].add(norm(m['name']))

p = os.path.join(ROOT, 'data/sv_cells.json')
data = json.load(open(p))
dropped = moved = 0
for c in data['terarium']['cells']:
    area, keep = c[2], []
    for r in c[3]:
        r = r[:8]
        n = norm(r[1])
        if n in lists[area]: keep.append(r); continue
        under = next((u for u in UNDER.get(area, []) if n in lists[u]), None)
        if under: keep.append(r + [under]); moved += 1
        else: dropped += 1
    c[3] = keep
json.dump(data, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'terarium: {dropped} listings from neighbouring biomes dropped, {moved} marked as the cave below')
