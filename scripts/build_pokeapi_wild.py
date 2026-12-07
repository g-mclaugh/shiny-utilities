"""Build data/<game>_wild.json for a Game Boy / DS / 3DS game pair from PokeAPI's encounter data (BSD-licensed CSVs).

Usage: python3 -I scripts/build_pokeapi_wild.py <game>   (games: see GAMES below)
The CSVs are downloaded once into scripts/.pokeapi-cache/ (not committed).

Output: the shared "regional wild" format (app/src/lib/regional/wild.ts). Rates are PokeAPI's slot rarities (percent).
Time of day and seasons give a full table per time/season (collapsed when they are all the same); other conditions
(swarms, Poké Radar, dual-slot, radio...) are their own groups listing only the Pokémon they add, at their slot rate.
"""
import csv, json, os, re, sys, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, 'scripts/.pokeapi-cache')
BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/'
EN = '9'

GAMES = {
    # game id: (PokeAPI versions, our version keys, source page, id aliases)
    'dppt': (['diamond', 'pearl', 'platinum'], ['diamond', 'pearl', 'platinum'], {'ruinmaniaccave': 'ruinsmaniacscave', 'halloforigin1': 'halloforigin'}),
    'hgss': (['heartgold', 'soulsilver'], ['heartgold', 'soulsilver'], {}),
    'gsc': (['gold', 'silver', 'crystal'], ['gold', 'silver', 'crystal'], {}),
    'rse': (['ruby', 'sapphire', 'emerald'], ['ruby', 'sapphire', 'emerald'], {}),
    'frlg': (['firered', 'leafgreen'], ['firered', 'leafgreen'], {}),
    'bw': (['black', 'white'], ['black', 'white'], {}),
    'b2w2': (['black-2', 'white-2'], ['black2', 'white2'], {}),
    'xy': (['x', 'y'], ['x', 'y'], {}),
    'oras': (['omega-ruby', 'alpha-sapphire'], ['omegaruby', 'alphasapphire'], {}),
    'sm': (['sun', 'moon'], ['sun', 'moon'], {}),
    'usum': (['ultra-sun', 'ultra-moon'], ['ultrasun', 'ultramoon'], {}),
}

METHOD = {
    'walk': 'Grass / cave', 'surf': 'Surfing', 'old-rod': 'Old Rod', 'good-rod': 'Good Rod', 'super-rod': 'Super Rod',
    'rock-smash': 'Rock Smash', 'headbutt': 'Headbutt', 'headbutt-low': 'Headbutt · rarely shaken trees', 'headbutt-normal': 'Headbutt · normal trees', 'headbutt-high': 'Headbutt · often shaken trees',
    'dark-grass': 'Dark grass', 'grass-spots': 'Rustling grass', 'cave-spots': 'Dust clouds', 'bridge-spots': 'Bridge shadows',
    'super-rod-spots': 'Fishing ripples', 'surf-spots': 'Surfing ripples', 'yellow-flowers': 'Yellow flowers', 'purple-flowers': 'Purple flowers',
    'red-flowers': 'Red flowers', 'rough-terrain': 'Rough terrain', 'gift': 'Gift', 'gift-egg': 'Gift egg', 'static': 'Fixed encounter',
    'pokeflute': 'Fixed encounter (Poké Flute)', 'squirt-bottle': 'Fixed encounter', 'wailmer-pail': 'Fixed encounter', 'seaweed': 'Seaweed (Dive)',
    'roaming-grass': 'Roaming', 'roaming-water': 'Roaming', 'devon-scope': 'Fixed encounter', 'feebas-tile-fishing': 'Feebas tiles',
    'island-scan': 'Island Scan', 'sos': 'SOS call', 'bubbling-spots': 'Bubbling spots', 'berry-trees': 'Berry trees',
    'sos-from-bubbling-spot': 'SOS call (bubbling spot)', 'horde': 'Horde', 'hidden-grotto': 'Hidden Grotto', 'honey-tree': 'Honey Tree',
}
# rows PokeAPI files under the wrong game (e.g. New Mauville's Voltorb under Sun / Moon)
BAD_LOCS = {('sm', 'new-mauville')}
SKIP_METHODS = {'npc-trade', 'pokemon-ranger', 'pokemon-battle-revolution', 'pokemon-channel-pal', 'new-york-pokecenter-wish-eggs', 'colosseum-bonus-disc-us', 'colosseum-bonus-disc-jpn', 'pokespot', 'snag', 'snag-rematch'}
TIME = {'time-morning': 'morning', 'time-day': 'day', 'time-night': 'night',
        'season-spring': 'spring', 'season-summer': 'summer', 'season-autumn': 'autumn', 'season-winter': 'winter'}
COND = {'swarm-yes': 'Swarm', 'radar-on': 'Poké Radar', 'slot2-ruby': 'Ruby in slot 2', 'slot2-sapphire': 'Sapphire in slot 2',
        'slot2-emerald': 'Emerald in slot 2', 'slot2-firered': 'FireRed in slot 2', 'slot2-leafgreen': 'LeafGreen in slot 2',
        'radio-hoenn': 'Hoenn Sound', 'radio-sinnoh': 'Sinnoh Sound'}

def table(name):
    os.makedirs(CACHE, exist_ok=True)
    p = os.path.join(CACHE, name + '.csv')
    if not os.path.exists(p): urllib.request.urlretrieve(BASE + name + '.csv', p)
    return list(csv.DictReader(open(p, encoding='utf-8')))

def pretty(ident):
    if ident.startswith('johto-safari-blocks-'): return 'Safari Zone blocks placed'
    m = re.match(r'great-marsh-daily-slot-(\d+)-of-32', ident)
    if m: return 'daily Pokémon'
    m = re.match(r'(?:other-)?starter-(\w+)$', ident)
    if m: return f'Chose {m[1].title()}'
    m = re.match(r'time-(\d\d)-(\d\d)-to-(\d\d)-(\d\d)$', ident)
    if m: return f'{m[1]}:{m[2]}–{m[3]}:{m[4]}'
    m = re.match(r'time-minute-(\d\d)-to-(\d\d)$', ident)
    if m: return f'Minutes :{m[1]}–:{m[2]}'
    m = re.match(r'weekday-(\w+)$', ident)
    if m: return m[1].title() + 's'
    m = re.match(r'(?:other-)?(.+)-in-party$', ident)
    if m: return ' '.join(w if w == 'or' else w.title() for w in m[1].split('-')) + ' in party'
    if 'nicknamed-cold-item' in ident: return 'Regi trio in party'
    s = re.sub(r'^(story-progress|other|item)-', '', ident).replace('-', ' ')
    return s[:1].upper() + s[1:]

def norm_id(ident, aliases):
    s = re.sub(r'^(kanto|johto|hoenn|sinnoh|unova|kalos|alola)-', '', ident)
    s = re.sub(r'^sea-(route)', r'\1', s)
    s = re.sub(r'[^a-z0-9]', '', s)
    return aliases.get(s, s)

def kind(name):
    if re.match(r'^Route \d+', name): return 'route'
    if re.search(r'(City|Town)$', name): return 'town'
    return 'place'

def build(game):
    global no_rate
    vers, keys, aliases = GAMES[game]
    vid = {r['identifier']: r['id'] for r in table('versions')}
    vix = {vid[v]: i for i, v in enumerate(vers)}
    slots = {r['id']: r for r in table('encounter_slots')}
    meth = {r['id']: r['identifier'] for r in table('encounter_methods')}
    cv = {r['id']: r for r in table('encounter_condition_values')}
    cmap = {}
    for r in table('encounter_condition_value_map'): cmap.setdefault(r['encounter_id'], []).append(cv[r['encounter_condition_value_id']])
    areas = {r['id']: r for r in table('location_areas')}
    locs = {r['id']: r for r in table('locations')}
    lname = {r['location_id']: r['name'] for r in table('location_names') if r['local_language_id'] == EN}
    aname = {r['location_area_id']: r['name'] for r in table('location_area_prose') if r['local_language_id'] == EN}
    poke = {r['id']: r for r in table('pokemon')}
    sname = {r['pokemon_species_id']: r['name'] for r in table('pokemon_species_names') if r['local_language_id'] == EN}
    form_of = {r['pokemon_id']: r['id'] for r in table('pokemon_forms') if r.get('is_default') == '1'}
    fname = {r['pokemon_form_id']: r['form_name'] for r in table('pokemon_form_names') if r['local_language_id'] == EN}

    mons, mon_ix = [], {}
    def mon(pid):
        if pid not in mon_ix:
            p = poke[pid]; d = int(p['species_id']); n = sname[p['species_id']]
            row = [d, n, f'{d}.png']
            if int(pid) > 10000:
                lab = (fname.get(form_of.get(pid, ''), '') or '').replace(' Form', '').strip()
                if lab:
                    row = [d, f'{n} ({lab})', f'{pid}.png', lab.replace('Alola', 'Alolan')]
            mon_ix[pid] = len(mons); mons.append(row)
        return mon_ix[pid]

    # (loc, area, method, condition label or '', table key or '') -> version index -> mon -> [rate, lo, hi]
    acc = {}
    encs = [e for e in table('encounters') if e['version_id'] in vix]
    # PokeAPI gap: some versions (e.g. Silver) lack the time conditions their sibling versions have for the very same
    # slot, leaving duplicate rows with no time. Borrow the times from the siblings, and count each row once.
    sib_times = {}
    for e in encs:
        ts = [c['identifier'] for c in cmap.get(e['id'], []) if c['identifier'] in TIME]
        if ts: sib_times.setdefault((e['location_area_id'], e['encounter_slot_id'], e['pokemon_id'], e['min_level'], e['max_level']), set()).update(ts)
    seen = set()
    expanded = []
    for e in encs:
        cs = cmap.get(e['id'], [])
        k = (e['location_area_id'], e['encounter_slot_id'], e['pokemon_id'], e['min_level'], e['max_level'])
        if not any(c['identifier'] in TIME for c in cs) and k in sib_times:
            for t in sorted(sib_times[k]): expanded.append((e, cs + [{'identifier': t, 'is_default': '0'}]))
        else: expanded.append((e, cs))
    for e, cs in expanded:
        dk = (e['version_id'], e['location_area_id'], e['encounter_slot_id'], e['pokemon_id'], e['min_level'], e['max_level'], tuple(sorted(c['identifier'] for c in cs)))
        if dk in seen: continue
        seen.add(dk)
        sl = slots[e['encounter_slot_id']]; m = meth[sl['encounter_method_id']]
        if m in SKIP_METHODS: continue
        conds = [c for c in cs if c['is_default'] != '1' or c['identifier'] in TIME]  # a default time (day) is still a time
        tkey = next((TIME[c['identifier']] for c in conds if c['identifier'] in TIME), '')
        other = sorted({COND.get(c['identifier']) or pretty(c['identifier']) for c in conds if c['identifier'] not in TIME})
        area = areas[e['location_area_id']]
        if re.match(r'^(unknown|.*pokemart)', locs[area['location_id']]['identifier']): continue
        if (game, locs[area['location_id']]['identifier']) in BAD_LOCS: continue
        k = (area['location_id'], e['location_area_id'], METHOD.get(m, pretty(m)), ' · '.join(other), tkey)
        per = acc.setdefault(k, {}).setdefault(vix[e['version_id']], {})
        i = mon(e['pokemon_id']); r = float(sl['rarity'] or 0); lo, hi = int(e['min_level']), int(e['max_level'])
        if i in per: p = per[i]; per[i] = [p[0] + r, min(p[1], lo), max(p[2], hi)]
        else: per[i] = [r, lo, hi]

    methods, meth_ix = [], {}
    def mi(label):
        if label not in meth_ix: meth_ix[label] = len(methods); methods.append(label)
        return meth_ix[label]

    def rows_of(per_ver):
        """version -> mon -> (rate, lo, hi)  ->  rows with version bitmasks"""
        sig = {}
        for v, ms in per_ver.items():
            for i, x in ms.items(): sig.setdefault((i, *x), 0); sig[(i, *x)] |= 1 << v
        full = (1 << len(vers)) - 1
        rows = [[i, r if r > 0 and not no_rate else None, lo, hi, 0 if mask == full else mask] for (i, r, lo, hi), mask in sig.items()]
        rows.sort(key=lambda x: (-(x[1] or 0), x[2], mons[x[0]][1]))
        return rows

    places = {}
    keyset = sorted(acc, key=lambda k: (k[0], k[1]))
    by_group = {}
    for k in keyset:
        loc, area, label, other, tkey = k
        by_group.setdefault((loc, area, label, other), {})[tkey] = acc[k]
    for (loc, area, label, other), tabs in by_group.items():
        groups = []
        no_rate = label.startswith(('Gift', 'Fixed encounter', 'Roaming', 'SOS')) or locs[loc]['identifier'] == 'friend-safari'  # one-offs, SOS chains and the Friend Safari: a slot rate means nothing
        if other:
            merged = {}
            for t, pv in tabs.items():
                for v, ms in pv.items():
                    d = merged.setdefault(v, {})
                    for i, x in ms.items(): d[i] = x if i not in d else [max(d[i][0], x[0]), min(d[i][1], x[1]), max(d[i][2], x[2])]
            groups.append((f'{label} · {other}', rows_of(merged)))
        else:
            base = tabs.get('', {})
            times = [t for t in tabs if t]
            if times:  # a time (or season) that has no rows of its own still has the base table
                fam = ['morning', 'day', 'night'] if times[0] in ('morning', 'day', 'night') else ['spring', 'summer', 'autumn', 'winter']
                for t in fam: tabs.setdefault(t, {})
                times = fam
            if not times: groups.append((label, rows_of(base)))
            else:
                full = {}
                for t in times:
                    pv = {}
                    for v in set(base) | set(tabs[t]):
                        d = {i: list(x) for i, x in base.get(v, {}).items()}
                        for i, x in tabs[t].get(v, {}).items(): d[i] = x if i not in d else [d[i][0] + x[0], min(d[i][1], x[1]), max(d[i][2], x[2])]
                        pv[v] = d
                    full[t] = rows_of(pv)
                vals = list(full.values())
                if all(json.dumps(x) == json.dumps(vals[0]) for x in vals): groups.append((label, vals[0]))
                else:
                    order = ['morning', 'day', 'night', 'spring', 'summer', 'autumn', 'winter']
                    for t in sorted(full, key=order.index): groups.append((f'{label} · {t}', full[t]))
        pl = places.setdefault(loc, {})
        part = pl.setdefault(area, [])
        for lab, rows in groups:
            if rows: part.append({'m': mi(lab), 'rows': rows})

    # A full table (no condition, or only a time / season) must add up to 100% per version. Where PokeAPI's slots
    # don't (e.g. Sun / Moon day and night tables without their time), the rates are wrong: drop them, keep the list.
    timed = re.compile(r'^[^·]+( · (morning|day|night|spring|summer|autumn|winter))?$')
    dropped = 0
    for parts in places.values():
        for groups in parts.values():
            for g in groups:
                if not timed.match(methods[g['m']]) or all(r[1] is None for r in g['rows']): continue
                tot = [sum(r[1] or 0 for r in g['rows'] if r[4] == 0 or r[4] & (1 << b)) for b in range(len(vers))]
                if any(abs(t - 100) > 0.5 for t in tot):
                    dropped += 1
                    for r in g['rows']: r[1] = None
    if dropped: print(f'  {dropped} tables did not add up to 100% and lost their rates')

    out = []
    for loc, parts in places.items():
        name = re.sub(r'^Sea (Route \d+)', r'\1', lname.get(loc) or pretty(re.sub(r'^kalos-', '', locs[loc]['identifier'])).title())
        ps = []
        for area, groups in parts.items():
            an = aname.get(area, '') if len(parts) > 1 else ''
            m = re.match(r'^[^(]+\((.+)\)$', an)
            if m: an = m.group(1)
            elif an.startswith(name): an = an[len(name):].strip(' -–()') or 'Main area'
            an = re.sub(r'^Road (\d+)', r'Route \1', an[:1].upper() + an[1:])
            ps.append({'name': an, 'groups': groups})
        out.append({'id': norm_id(locs[loc]['identifier'], aliases), 'name': name, 'kind': kind(name), 'parts': ps})
    out.sort(key=lambda l: l['name'])
    data = {'game': game, 'versions': keys, 'source': {'name': 'PokeAPI encounter data (from the games’ files, via Veekun)', 'url': 'https://pokeapi.co/'},
            'methods': methods, 'mons': mons, 'locs': out}
    dst = os.path.join(ROOT, f'data/{game}_wild.json')
    json.dump(data, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(dst, os.path.getsize(dst), 'bytes,', len(out), 'places,', len(mons), 'Pokémon/forms,', len(methods), 'methods')

if __name__ == '__main__':
    for g in sys.argv[1:] or ['dppt']: build(g)
