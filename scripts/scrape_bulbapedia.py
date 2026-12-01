#!/usr/bin/env python3
"""Scrape SV encounter tables from Bulbapedia wikitext (MediaWiki API) -> data/raw/*.wikitext + data/encounters.json"""
import json, re, time, sys, os, urllib.parse, urllib.request
BASE = "https://bulbapedia.bulbagarden.net/w/api.php"
UA = "Mozilla/5.0 (personal isolation-hunt research tool)"
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
RAW = os.path.join(ROOT, "raw"); os.makedirs(RAW, exist_ok=True)
CATS = {"Paldea": "Paldea_locations", "Kitakami": "Kitakami_locations", "Blueberry": "Blueberry_Academy_locations"}

def api(**p):
    p.update(format="json", formatversion=2)
    url = BASE + "?" + urllib.parse.urlencode(p)
    for i in range(4):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60))
        except Exception as e:
            print("retry", e, file=sys.stderr); time.sleep(2 * (i + 1))
    raise SystemExit("api failed")

def members(cat):
    out, cont = [], {}
    while True:
        d = api(action="query", list="categorymembers", cmtitle="Category:" + cat, cmlimit=500, **cont)
        out += [m["title"] for m in d["query"]["categorymembers"] if m["ns"] == 0]
        if "continue" in d: cont = d["continue"]
        else: return out

def fetch_pages(titles):
    res = {}
    for i in range(0, len(titles), 20):
        chunk = titles[i:i + 20]
        d = api(action="query", prop="revisions", rvprop="content", rvslots="main", titles="|".join(chunk))
        for p in d["query"]["pages"]:
            if "revisions" in p: res[p["title"]] = p["revisions"][0]["slots"]["main"]["content"]
        time.sleep(1)
    return res

def split_args(s):
    args, depth, cur = [], 0, ""
    i = 0
    while i < len(s):
        two = s[i:i+2]
        if two in ("{{", "[["): depth += 1; cur += two; i += 2; continue
        if two in ("}}", "]]"): depth -= 1; cur += two; i += 2; continue
        if s[i] == "|" and depth == 0: args.append(cur); cur = ""
        else: cur += s[i]
        i += 1
    args.append(cur); return args

def clean(v): return re.sub(r"&#8209;|&nbsp;", " ", v).strip()

def parse_page(title, region, text):
    rows, special, div, div_heading, heading = [], [], None, None, None
    for line in text.split("\n"):
        h = re.match(r"^(=+)\s*(.*?)\s*\1\s*$", line)
        if h: heading = h.group(2); continue
        m = re.match(r"\{\{Catch/div/9\|([^}|]*)", line)
        if m: div = m.group(1); div_heading = heading; continue
        if line.startswith("{{Catch/footer"): div = None; continue
        m = re.match(r"\{\{Catch/(entry9(?:/special)?)\|(.*)\}\}\s*$", line)
        if not m: continue
        kind, body = m.groups()
        a = split_args(body)
        pos = [x for x in a if "=" not in x.split("{{")[0]]
        named = {k.strip(): clean(v) for k, v in (x.split("=", 1) for x in a if "=" in x.split("{{")[0])}
        if len(pos) < 2: continue
        dex, name = pos[0], clean(pos[1])
        types = [t.lower() for t in (named.get("type1"), named.get("type2")) if t]
        if kind == "entry9/special":
            special.append(dict(page=title, region=region, dex=dex, name=name, form=named.get("form"), types=types, raw=[clean(p) for p in pos[2:]]))
            continue
        scarlet = pos[2].strip().lower() if len(pos) > 2 else None
        violet = pos[3].strip().lower() if len(pos) > 3 else None
        level = clean(pos[4]) if len(pos) > 4 else None
        base = clean(pos[5]) if len(pos) > 5 else None
        times = {}
        for slot in ("morning", "day", "evening", "night"):
            if slot in named: times[slot] = named[slot]
        if "all" in named: times = {s: named["all"] for s in ("morning", "day", "evening", "night")}
        else:
            for s in ("morning", "day", "evening", "night"): times.setdefault(s, base)
        media = [k for k in ("land", "overland", "watersurface", "underwater", "sky", "underground") if named.get(k, "").lower() == "yes"]
        rows.append(dict(page=title, region=region, biome_code=div, section=div_heading, dex=dex, name=name, form=named.get("form"),
                         types=types, scarlet=scarlet, violet=violet, level=level, base_weight=base, weights=times, media=media,
                         group=named.get("group"), extra={k: v for k, v in named.items() if k not in ("type1","type2","form","land","overland","watersurface","underwater","sky","underground","all","morning","day","evening","night","group","groupmon","groupnum")}))
    return rows, special

def main():
    all_rows, all_special, pages_meta = [], [], {}
    for region, cat in CATS.items():
        titles = members(cat); print(region, len(titles), "pages")
        pages = fetch_pages(titles)
        for t, txt in pages.items():
            safe = re.sub(r"[^A-Za-z0-9_-]+", "_", t)
            open(os.path.join(RAW, f"{region}__{safe}.wikitext"), "w", encoding="utf-8").write(txt)
            if "Catch/entry9" not in txt: continue
            r, s = parse_page(t, region, txt)
            pages_meta[t] = dict(region=region, wild=len(r), special=len(s))
            all_rows += r; all_special += s
    # biome-code legend
    leg = fetch_pages(["Template:Catch/div/9"]).get("Template:Catch/div/9", "")
    open(os.path.join(RAW, "TEMPLATE__Catch_div_9.wikitext"), "w", encoding="utf-8").write(leg)
    json.dump(dict(rows=all_rows, special=all_special, pages=pages_meta, scraped=time.strftime("%Y-%m-%d")), open(os.path.join(ROOT, "encounters.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print("wild rows", len(all_rows), "special", len(all_special), "pages w/ tables", len(pages_meta))
main()
