#!/usr/bin/env python3 -I
"""Download PokeAPI normal+shiny sprites referenced by the app data into assets/sprites/."""
import json, os, urllib.request
from concurrent.futures import ThreadPoolExecutor
root = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath('scripts/x')), '..'))
d = json.load(open(os.path.join(root, 'data', 'app_data.json')))
files = sorted({s['shiny'].rsplit('/', 1)[1] for s in d['species'].values()})
base = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/'
jobs = [(base + 'shiny/' + f, os.path.join(root, 'assets', 'sprites', 'shiny', f)) for f in files] + [(base + f, os.path.join(root, 'assets', 'sprites', 'normal', f)) for f in files]
for _, p in jobs: os.makedirs(os.path.dirname(p), exist_ok=True)
def get(j):
    u, p = j
    if os.path.exists(p) and os.path.getsize(p) > 0: return 1
    try: open(p, 'wb').write(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).read()); return 1
    except Exception as e: return 0
with ThreadPoolExecutor(8) as ex: ok = sum(ex.map(get, jobs))
print('sprites ok', ok, 'of', len(jobs))
