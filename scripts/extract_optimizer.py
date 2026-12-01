#!/usr/bin/env python3 -I
"""Static (no-execution) extraction of tile coords + species->tableIDs from the community optimizer bundle."""
import re, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
s = open(os.path.join(HERE, '..', 'data', 'raw', 'optimizer_bundle.js'), encoding='utf-8').read()

def balanced(start, open_, close):
    d = 0; instr = None
    for i in range(start, len(s)):
        ch = s[i]
        if instr:
            if ch == instr and s[i-1] != '\\': instr = None
            continue
        if ch in '"\'`': instr = ch; continue
        if ch == open_: d += 1
        elif ch == close:
            d -= 1
            if d == 0: return s[start:i+1]

def to_json(txt):
    txt = re.sub(r'\bc\.([A-Z]+)', lambda m: '"%s"' % m.group(1).lower(), txt)      # type enum
    txt = re.sub(r'\bke\.([A-Z]+)', lambda m: '"%s"' % m.group(1).lower(), txt)     # version enum
    txt = re.sub(r'(?<=[:\[,])(f|N|x)(?=[,}\]])', lambda m: '"%s"' % {'f':'plain','N':'scarlet','x':'violet'}[m.group(1)], txt)
    txt = re.sub(r'([{,])\s*([A-Za-z_]\w*)\s*:', r'\1"\2":', txt)                  # quote identifier keys
    txt = re.sub(r'([{,])\s*(\d+)e(\d+)\s*:', lambda m: '%s"%d":' % (m.group(1), int(m.group(2)) * 10 ** int(m.group(3))), txt)  # minified keys like 1e3
    txt = re.sub(r'([{,])\s*(\d+)\s*:', r'\1"\2":', txt)                           # quote numeric keys
    return txt

out = {}
for nm, key in (('AL','paldea'),('EL','kitakami'),('OL','terarium')):
    m = re.search(r'[,;\s]' + nm + r'=\[', s)
    st = s.index('[', m.start())
    out[key + '_tiles'] = json.loads(to_json(balanced(st, '[', ']')))

names = ['paldea_species', 'kitakami_species', 'terarium_species']
pos, i = 0, 0
while True:
    m = re.compile(r'\{(\d+|\d+e\d+):\{tableIDs:\[').search(s, pos)
    if not m: break
    blob = balanced(m.start(), '{', '}')
    out[names[i] if i < 3 else 'species%d' % i] = json.loads(to_json(blob))
    pos = m.start() + len(blob); i += 1
json.dump(out, open(os.path.join(HERE, '..', 'data', 'optimizer_extract.json'), 'w'))
for k, v in out.items(): print(k, len(v))
