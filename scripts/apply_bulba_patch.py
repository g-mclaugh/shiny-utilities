"""Add encounter rows that a species-level audit found missing from data/<game>_wild.json (PokeAPI gaps).

Input: scripts/raw/bulba_patch/<game>.txt, one row per line: place|method label|dex|version mask|lo-hi|rate %
(version mask: bit 0 = first version of the game, bit 1 = second..., rate blank = unknown). Rows came from Bulbapedia's location
pages, fetched from a browser on Garrett's PC (Bulbapedia is blocked from the cloud shell). Idempotent: a row already present is skipped.
Usage: python3 -I scripts/apply_bulba_patch.py <game> [<game>...]
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def norm(s): return re.sub(r'[^a-z0-9]', '', re.sub(r'^mount', 'mt', s.lower()))
def kind(n):
    if re.match(r'^Route \d+', n): return 'route'
    return 'town' if re.search(r'(City|Town)$', n) else 'place'

def apply(game):
    path = os.path.join(ROOT, f'data/{game}_wild.json')
    d = json.load(open(path))
    full = (1 << len(d['versions'])) - 1
    roster = {r['d']: r['n'] for r in json.load(open(os.path.join(ROOT, 'data/dex_roster.json'))) if not r['f']}
    mon_ix = {}
    for i, m in enumerate(d['mons']):
        if len(m) < 4: mon_ix.setdefault(m[0], i)
    def mon(dex):
        if dex not in mon_ix: mon_ix[dex] = len(d['mons']); d['mons'].append([dex, roster.get(dex, f'#{dex}'), f'{dex}.png'])
        return mon_ix[dex]
    def mi(label):
        if label not in d['methods']: d['methods'].append(label)
        return d['methods'].index(label)
    locs = {norm(l['name']): l for l in d['locs']}
    added = 0
    for line in open(os.path.join(ROOT, f'scripts/raw/bulba_patch/{game}.txt'), encoding='utf-8').read().split('\n'):
        if not line.strip(): continue
        place, label, dex, mask, lv, rate = line.split('|')
        lo, hi = (int(x) for x in lv.split('-'))
        row = [mon(int(dex)), float(rate) if rate else None, lo, hi, 0 if int(mask) == full else int(mask)]
        loc = locs.get(norm(place))
        if not loc:
            loc = {'id': norm(place), 'name': place, 'kind': kind(place), 'parts': [{'name': '', 'groups': []}]}
            d['locs'].append(loc); locs[norm(place)] = loc
        part = loc['parts'][0]
        g = next((g for g in part['groups'] if d['methods'][g['m']] == label), None)
        if not g: g = {'m': mi(label), 'rows': []}; part['groups'].append(g)
        if row in g['rows']: continue
        g['rows'].append(row); added += 1
        g['rows'].sort(key=lambda x: (-(x[1] or 0), -x[3], d['mons'][x[0]][1]))
    d['locs'].sort(key=lambda l: l['name'])
    json.dump(d, open(path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(game, added, 'rows added')

if __name__ == '__main__':
    for g in sys.argv[1:]: apply(g)
