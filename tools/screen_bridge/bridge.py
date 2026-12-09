#!/usr/bin/env python3
"""
Screen bridge for the Dynamax Adventures helper.

Reads the Switch capture card through OBS (obs-websocket, no extra setup on the Switch),
OCRs the screen, works out which Dynamax Adventure screen it is, and serves what it read
at http://localhost:8765/state so the web app's "Import from screen" button can fill itself in.

Nothing leaves your PC: frames are read from OBS, OCR runs locally, and the server only
answers requests from this machine unless you pass --host 0.0.0.0.

    pip install websocket-client opencv-python-headless numpy rapidocr-onnxruntime
    python bridge.py                 # OBS on 127.0.0.1:4455, scene source "Switch Capture Card"
    python bridge.py --frames DIR    # test on saved screenshots instead of OBS
"""
import argparse, base64, difflib, glob, json, os, re, sys, threading, time, unicodedata, uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, '..', '..', 'data', 'dynamax_adventures.json')
TYPES = ['NORMAL', 'FIRE', 'WATER', 'ELECTRIC', 'GRASS', 'ICE', 'FIGHTING', 'POISON', 'GROUND', 'FLYING', 'PSYCHIC',
         'BUG', 'ROCK', 'GHOST', 'DRAGON', 'DARK', 'STEEL', 'FAIRY']


def norm(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]', '', s)


def close(a, b, cut=0.8):
    return difflib.SequenceMatcher(None, norm(a), norm(b)).ratio() >= cut


class Dex:
    def __init__(self, path):
        d = json.load(open(path, encoding='utf-8'))
        self.rentals, self.bosses, self.moves = d['rentals'], d['bosses'], d['moves']
        self.mon_names = sorted({norm(m['name']) for m in self.rentals + self.bosses})
        self.move_names = {norm(k): k for k in self.moves}

    def move(self, text):
        n = norm(text)
        if n in self.move_names:
            return self.move_names[n]
        hit = difflib.get_close_matches(n, list(self.move_names), 1, 0.8)
        return self.move_names[hit[0]] if hit else None

    def species(self, text, pool=None, types=None, moves=None):
        """Best Mon for the OCR'd name. Types and moves, when known, pick between forms (Dugtrio / Alolan Dugtrio)."""
        pool = pool or self.rentals
        n = norm(text)
        if not n:
            return None
        names = {norm(m['name']) for m in pool}
        if n not in names:
            hit = difflib.get_close_matches(n, list(names), 1, 0.78)
            if not hit:
                return None
            n = hit[0]
        cands = [m for m in pool if norm(m['name']) == n]
        def score(m):
            s = 0
            if types:
                s += 3 * (set(t.upper() for t in m['types']) == set(types))
            if moves:
                s += len(set(moves) & set(m['moves']))
            return s
        return max(cands, key=score)


class Reader:
    def __init__(self, dex):
        from rapidocr_onnxruntime import RapidOCR
        self.ocr, self.dex = RapidOCR(), dex

    def read(self, img):
        res, _ = self._ocr(img)
        out = []
        for b, t, c in res or []:
            if float(c) < 0.5:
                continue
            x0, y0, x1, y1 = b[0][0], b[0][1], b[2][0], b[2][1]
            out.append(dict(t=t.strip(), x0=int(x0), y0=int(y0), x1=int(x1), y1=int(y1), cx=int((x0 + x1) / 2), cy=int((y0 + y1) / 2)))
        return out

    _cache = None
    def _ocr(self, img):
        """OCR with an optional on-disk cache (BRIDGE_OCR_CACHE=file), so test runs over saved frames are quick."""
        path = os.environ.get('BRIDGE_OCR_CACHE')
        if not path:
            return self.ocr(img)
        import hashlib, pickle
        if Reader._cache is None:
            Reader._cache = pickle.load(open(path, 'rb')) if os.path.exists(path) else {}
        k = hashlib.md5(img[::7, ::7].tobytes()).hexdigest()
        if k not in Reader._cache:
            Reader._cache[k] = self.ocr(img)
            if len(Reader._cache) % 25 == 0:
                pickle.dump(Reader._cache, open(path, 'wb'))
        return Reader._cache[k]

    # ---- screen classification and parsing -------------------------------------------------
    def parse(self, img):
        W = img.shape[1]
        s = W / 1920.0  # all layout numbers below are for 1920 wide
        w = [dict(b, **{k: int(b[k] / s) for k in ('x0', 'y0', 'x1', 'y1', 'cx', 'cy')}) for b in self.read(img)]
        text = ' | '.join(b['t'] for b in w).lower()
        if 'deciding' in text or 'take turns choosing' in text or 'selecting pok' in text:
            return self.pick(w, text)
        if 'which path would you like' in text or 'move time' in text or 'movetime' in text or 'reaction' in text:
            return self.route(w, img, text)
        top = [b for b in w if b['cy'] < 150 and 560 < b['cx'] < 1360 and b['y1'] - b['y0'] > 36]
        if top and self.foe_name(top[:2]) and ('deciding' not in text):
            return self.battle(w, text, img)
        if self.events(self.message(w)) and not ('deciding' in text or 'which path' in text):
            return self.battle(w, text, img)
        if 'move info' in text or ('fight' in text and 'run' in text and 'info' in text):
            return self.battle(w, text, img)
        if 'anything is fine' in text:
            return dict(screen='boss_pick', bosses=[m['id'] for t in (b['t'] for b in w if 640 < b['x0'] < 1600 and b['y0'] > 560) for m in [self.dex.species(t, self.dex.bosses)] if m])
        if 'invite others' in text:
            return dict(screen='lobby')
        labels = [b for b in w if b['t'].upper() in TYPES and b['x0'] > 255]
        if labels and self.hearts(img) > 0:  # map panning between votes: no prompt, but hearts and type labels show
            return self.route(w, img, text)
        return dict(screen='other')

    def foe_name(self, boxes):
        for b in boxes:
            m = self.dex.species(b['t'], self.dex.rentals + self.dex.bosses)
            if m:
                return m['id']
        return None

    def pick(self, w, text):
        dx = self.dex
        out = dict(screen='pick', decider=None, players=[], picks={}, options=[])
        m = re.search(r'([\w\' -]+?) is deciding', ' '.join(b['t'] for b in w if b['cy'] < 100))
        if m:
            out['decider'] = m.group(1).strip()
        # left panel: player names, and what each has taken (or "Selecting Pokemon")
        names = sorted([b for b in w if b['x0'] < 300 and 340 < b['y0'] < 760 and re.fullmatch(r"[A-Za-z0-9_ .\-]{2,14}", b['t'])], key=lambda b: b['cy'])
        for b in names:
            out['players'].append(b['t'])
            right = [r for r in w if 340 < r['x0'] < 830 and abs(r['cy'] - b['cy']) < 38 and 'select' not in r['t'].lower()]
            if right:
                mon = dx.species(right[0]['t'])
                if mon:
                    out['picks'][b['t']] = mon['id']
        # candidate cards on the right
        for y0, y1 in ((150, 425), (430, 705), (710, 985)):
            card = [b for b in w if y0 <= b['cy'] <= y1]
            types = [b['t'].upper() for b in card if 1100 < b['x0'] < 1330 and b['t'].upper() in TYPES]
            left = sorted([b for b in card if 920 < b['x0'] < 1110 and b['t'].upper() not in TYPES], key=lambda b: b['y0'])
            movs = [dx.move(b['t']) for b in card if 1340 < b['x0'] < 1700 and b['x1'] < 1750]
            movs = [m for m in movs if m]
            pps = [b['t'] for b in card if b['x0'] > 1700 and re.fullmatch(r'\d+\s*/\s*\d+', b['t'])]
            mon = dx.species(left[0]['t'], types=types, moves=movs) if left else None
            if mon:
                out['options'].append(dict(id=mon['id'], name=mon['name'], ability=left[1]['t'] if len(left) > 1 else None, types=types, moves=movs, pp=[p.replace(' ', '') for p in pps]))
        return out

    def route(self, w, img, text):
        labels = [dict(type=b['t'].upper(), x=b['cx'], y=b['cy']) for b in w if b['t'].upper() in TYPES and b['x0'] > 255]
        labels.sort(key=lambda l: l['x'])
        out = dict(screen='route', labels=labels, hearts=self.hearts(img), choosing='which path' in text,
                   reaction=next((m.group(1) for m in [re.search(r'strong (\w+)-type reaction', text)] if m), None))
        t = re.search(r'move\s*time\s*\|?\s*(\d+):(\d+)', text)
        if t:
            out['timer'] = int(t.group(1)) * 60 + int(t.group(2))
        return out

    @staticmethod
    def hearts(img):
        """Count red hearts in the top-left corner of the map screens."""
        import cv2
        s = img.shape[1] / 1920.0
        roi = img[int(25 * s):int(85 * s), 0:int(300 * s)]
        hsv = cv2.cvtColor(roi, cv2.COLOR_BGR2HSV)
        m = (((hsv[..., 0] < 8) | (hsv[..., 0] > 172)) & (hsv[..., 1] > 150) & (hsv[..., 2] > 170)).astype(np.uint8)
        n, _, st, _ = cv2.connectedComponentsWithStats(m)
        return sum(1 for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 400 * s * s)

    MSG = [
        ('used', re.compile(r"^(?:(?P<who>[\w' -]+?)'s )?(?P<mon>[\w.' -]+?) used (?P<move>.+?)!?$")),
        ('status', re.compile(r"^(?P<mon>[\w.' -]+?) (?:was|is) (?P<s>burned|poisoned|badly poisoned|paralyzed|put to sleep|frozen|asleep)")),
        ('canmax', re.compile(r"^(?P<who>[\w' -]+) can Dynamax now")),
        ('energy', re.compile(r"Dynamax Energy gathered around (?P<who>[\w' -]+?)!?$")),
        ('stat', re.compile(r"^(?:(?P<who>[\w' -]+?)'s )?(?P<mon>[\w.' -]+?)'s (?P<stat>Attack|Defense|Sp\. Atk|Sp\. Def|Speed|accuracy|evasiveness) (?P<how>.*?)(?P<dir>rose|fell)"),),
        ('fainted', re.compile(r"^(?P<mon>[\w.' -]+?) (?:fainted|was knocked out)")),
        ('revived', re.compile(r"^(?P<who>[\w' -]+?)'s Pok.mon recovered from fainting")),
        ('weak', re.compile(r"is weak! Throw a")),
        ('shockwave', re.compile(r"nullif|shockwave|stat changes|abilities (?:were|are)|energy.*(?:burst|surg)", re.I)),
        ('pressure', re.compile(r"exerting its pressure|is exerting")),
        ('storm', re.compile(r"storm is growing")),
    ]

    def message(self, w):
        """The battle text box at the bottom of the screen, as one line."""
        box = sorted([b for b in w if 860 < b['cy'] < 1040 and 150 < b['x0'] < 1500 and b['t'] and b['x1'] > 340
                      and not re.fullmatch(r'(?i)lv\.?\s*\d+|\d+/\d+|fight|run|info|pok.mon|dynamax', b['t'])],
                     key=lambda b: (b['cy'] // 30, b['x0']))
        return ' '.join(b['t'] for b in box).strip()

    def events(self, msg):
        out = []
        for kind, rx in self.MSG:
            m = rx.search(msg.rstrip('.').strip()) if kind not in ('used',) else rx.match(msg.strip())
            if m:
                out.append(dict(kind=kind, text=msg, **{k: v for k, v in m.groupdict().items() if v}))
        return out

    def foe_bar(self, img):
        """The boss's HP bar under its name: the coloured (green/yellow/red) share of the track, 0..1; None when no bar is on screen."""
        import cv2
        s = img.shape[1] / 1920.0
        x0, x1 = int(686 * s), int(1234 * s)
        rows = img[int(128 * s):int(131 * s) + 1, x0:x1].mean(axis=0).astype(np.uint8)
        hsv = cv2.cvtColor(rows.reshape(1, -1, 3), cv2.COLOR_BGR2HSV)[0]
        colour = (hsv[:, 1] > 150) & (hsv[:, 2] > 140) & ((hsv[:, 0] < 75) | (hsv[:, 0] > 170))
        grey = (hsv[:, 1] < 130) & (hsv[:, 2] > 45) & (hsv[:, 2] < 200)
        if colour.sum() + grey.sum() < 0.6 * len(hsv):
            return None  # no bar here (animation or another screen)
        return round(float(colour.sum()) / len(hsv), 3)

    def battle(self, w, text, img=None):
        dx = self.dex
        top = [b for b in w if b['cy'] < 150 and 560 < b['cx'] < 1360]
        msg = self.message(w)
        out = dict(screen='battle', foe=self.foe_name(top), foe_status=None, foe_hp=self.foe_bar(img) if img is not None else None,
                   me=None, level=None, hp=None, hpmax=None, moves=[], dynamax_button='dynamax' in text,
                   move_menu='move info' in text, cmd_menu=bool(re.search(r'\bfight\b', text) and re.search(r'\brun\b', text)),
                   max_moves=False, msg=msg, events=self.events(msg) if msg else [])
        st = re.search(r'\b(BURNED|PARALYZED|POISONED|ASLEEP|FROZEN|BADLY POISONED)\b', ' '.join(b['t'] for b in top).upper())
        if st:
            out['foe_status'] = {'BURNED': 'brn', 'PARALYZED': 'par', 'POISONED': 'psn', 'BADLY POISONED': 'psn', 'ASLEEP': 'slp', 'FROZEN': 'frz'}[st.group(1)]
        lv = next((b for b in w if re.fullmatch(r'lv\.?\s*\d+', b['t'].lower()) and b['x0'] < 700), None)
        if lv:
            out['level'] = int(re.sub(r'\D', '', lv['t']))
            nm = next((b for b in w if b['x1'] < lv['x0'] + 5 and abs(b['cy'] - lv['cy']) < 30 and b['x0'] < 400), None)
            if nm:
                mon = dx.species(re.sub(r"[^A-Za-z'.: -]", '', nm['t']), dx.rentals)
                out['me'] = mon['id'] if mon else None
        hp = next((b for b in w if re.fullmatch(r'\d+/\d+', b['t']) and b['x0'] < 700), None)
        if hp:
            out['hp'], out['hpmax'] = [int(v) for v in hp['t'].split('/')]
        if out['move_menu']:
            pps = sorted([b for b in w if b['x0'] > 1650 and re.fullmatch(r'\d+/\d+', b['t'])], key=lambda b: b['cy'])
            for p in pps:
                mv = [b for b in w if 1340 < b['x0'] < 1650 and abs(b['cy'] - p['cy']) < 32 and b['t'].lower() != 'move info']
                raw = mv[0]['t'] if mv else ''
                name = dx.move(raw) if mv else None
                cur, mx = (int(v) for v in p['t'].split('/'))
                if raw.lower().startswith('max ') or name is None and raw.lower().startswith('max'):
                    out['max_moves'] = True
                out['moves'].append(dict(name=name, shown=raw, pp=cur, max=mx))
        return out


# ---- OBS ---------------------------------------------------------------------------------------
class Obs:
    def __init__(self, url, source):
        import websocket
        self.ws = websocket.create_connection(url, timeout=10)
        self.source = source
        json.loads(self.ws.recv())
        self.ws.send(json.dumps({'op': 1, 'd': {'rpcVersion': 1}}))
        self.ws.recv()

    def frame(self):
        import cv2
        i = str(uuid.uuid4())
        self.ws.send(json.dumps({'op': 6, 'd': {'requestType': 'GetSourceScreenshot', 'requestId': i, 'requestData': {
            'sourceName': self.source, 'imageFormat': 'jpg', 'imageWidth': 1920, 'imageHeight': 1080, 'imageCompressionQuality': 90}}}))
        while True:
            m = json.loads(self.ws.recv())
            if m['op'] == 7 and m['d']['requestId'] == i:
                break
        data = m['d']['responseData']['imageData'].split(',', 1)[1]
        return cv2.imdecode(np.frombuffer(base64.b64decode(data), np.uint8), cv2.IMREAD_COLOR)


# ---- state kept across frames --------------------------------------------------------------------
class State:
    """Merges single-frame readings into what the app wants: the pick-phase draft, the latest path choice and the current battle."""

    def __init__(self):
        self.lock = threading.Lock()
        self.reset()

    def reset(self):
        self.d = dict(updated=0, screen='other', seq=0, pick=dict(players=[], picks={}, offer=[], decider=None),
                      route=dict(labels=[], hearts=None, history=[]), battle=None, bosses=[], fight=self.new_fight())
        self._menu = False
        self._lastmsg = None
        self._fresh = True

    @staticmethod
    def new_fight():
        return dict(turn=0, log=[], foe_status=None, foe_hp=None, shockwave=False, weak=False, pressure=False,
                    dynamax=dict(can=None, energy=None, active=[]), faints=0, revives=0)

    def feed(self, r):
        with self.lock:
            d, now = self.d, time.time()
            sc = r['screen']
            d['screen'], d['updated'] = sc, now
            if sc in ('lobby', 'boss_pick') or (sc == 'route' and r['choosing']) or (sc == 'pick' and r['decider']):
                self._fresh = True  # the next fight is a new one
            elif sc == 'battle' and self._fresh and r.get('foe'):
                d['fight'] = self.new_fight()
                self._menu, self._lastmsg, self._fresh = False, None, False
            if sc in ('lobby', 'boss_pick'):
                if sc == 'boss_pick':
                    d['bosses'] = r['bosses']
                if d['pick']['picks']:
                    d['pick'] = dict(players=[], picks={}, offer=[], decider=None)
                    d['route'] = dict(labels=[], hearts=None, history=[])
            elif sc == 'pick':
                p = d['pick']
                if r['players']:
                    p['players'] = r['players']
                p['picks'].update(r['picks'])
                p['decider'] = r['decider']
                if r['options']:
                    p['offer'] = r['options']
                d['seq'] += 1
            elif sc == 'route':
                rt = d['route']
                if r['hearts']:
                    rt['hearts'] = r['hearts']
                if r['choosing'] and r['labels']:
                    rt['labels'] = r['labels']
                    sig = [l['type'] for l in r['labels']]
                    if not rt['history'] or rt['history'][-1]['types'] != sig:
                        rt['history'].append(dict(types=sig, t=now))
                if r['reaction']:
                    rt['reaction'] = r['reaction']
                d['seq'] += 1
            elif sc == 'battle':
                d['battle'] = dict(r, t=now)
                d['seq'] += 1
                self.fight(d['fight'], r, now)

    def fight(self, f, r, now):
        # a new turn starts each time the command menu comes back
        if r['cmd_menu'] and not self._menu:
            f['turn'] += 1
        self._menu = r['cmd_menu'] or (self._menu and not r['msg'] and not r['move_menu'])
        if r['foe_status'] != f['foe_status']:
            f['foe_status'] = r['foe_status']
        if r.get('foe_hp') is not None and not r['msg']:
            f['foe_hp'] = r['foe_hp']
        if r['max_moves']:
            f['dynamax']['me_active'] = True
        elif r['move_menu']:
            f['dynamax']['me_active'] = False
        msg = r['msg']
        if msg and msg != self._lastmsg and len(msg) > 8:
            self._lastmsg = msg
            for e in r['events']:
                e = dict(e, turn=f['turn'])
                f['log'].append(e)
                k = e['kind']
                if k == 'shockwave':
                    f['shockwave'] = True
                elif k == 'weak':
                    f['weak'] = True
                elif k == 'pressure':
                    f['pressure'] = True
                elif k == 'canmax':
                    f['dynamax']['can'] = e.get('who')
                elif k == 'energy':
                    f['dynamax']['energy'] = e.get('who')
                elif k == 'fainted':
                    f['faints'] += 1
                elif k == 'revived':
                    f['revives'] += 1
                elif k == 'used' and e.get('move', '').lower().startswith('max ') and e.get('who'):
                    if e['who'] not in f['dynamax']['active']:
                        f['dynamax']['active'].append(e['who'])
            f['log'] = f['log'][-200:]

    extra = None

    def snapshot(self):
        with self.lock:
            d = json.loads(json.dumps(self.d))
        if self.extra:
            d['map'] = self.extra()
        return d


def serve(state, host, port):
    class H(BaseHTTPRequestHandler):
        def _send(self, code, body):
            b = json.dumps(body).encode()
            self.send_response(code)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Access-Control-Allow-Private-Network', 'true')
            self.send_header('Content-Length', str(len(b)))
            self.end_headers()
            self.wfile.write(b)

        def do_OPTIONS(self):
            self._send(204, {})

        def do_GET(self):
            if self.path.startswith('/state'):
                self._send(200, state.snapshot())
            elif self.path.startswith('/reset'):
                state.reset()
                self._send(200, {'ok': True})
            else:
                self._send(200, {'ok': True, 'bridge': 'dynamax'})

        def log_message(self, *a):
            pass
    ThreadingHTTPServer((host, port), H).serve_forever()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--obs', default='ws://127.0.0.1:4455')
    ap.add_argument('--source', default='Switch Capture Card')
    ap.add_argument('--host', default='127.0.0.1')
    ap.add_argument('--port', type=int, default=8765)
    ap.add_argument('--interval', type=float, default=0.8)
    ap.add_argument('--frames', help='folder of screenshots to read instead of OBS (for testing)')
    ap.add_argument('--data', default=DATA)
    a = ap.parse_args()
    import cv2
    reader, state = Reader(Dex(a.data)), State()
    if a.frames:
        for f in sorted(glob.glob(os.path.join(a.frames, '*.jpg')) + glob.glob(os.path.join(a.frames, '*.png'))):
            r = reader.parse(cv2.imread(f))
            state.feed(r)
            print(os.path.basename(f), json.dumps(r, ensure_ascii=False)[:260])
        if os.environ.get('BRIDGE_OCR_CACHE') and Reader._cache is not None:
            import pickle
            pickle.dump(Reader._cache, open(os.environ['BRIDGE_OCR_CACHE'], 'wb'))
        print(json.dumps(state.snapshot(), indent=1, ensure_ascii=False))
        return
    from maptrack import MapTracker
    tracker = MapTracker()
    state.extra = tracker.snapshot
    threading.Thread(target=serve, args=(state, a.host, a.port), daemon=True).start()
    print(f'Reading {a.source} from OBS; state at http://{a.host}:{a.port}/state  (Ctrl+C to stop)')
    slot = {'job': None}
    cv = threading.Condition()

    def worker():
        """Reads the text on screen (about 0.3 s a frame) while the capture loop keeps up with the map scrolling."""
        last = None
        while True:
            with cv:
                while slot['job'] is None:
                    cv.wait()
                img, oy, epoch = slot['job']
                slot['job'] = None
            try:
                r = reader.parse(img)
                state.feed(r)
                if r['screen'] == 'route' and r['labels']:
                    tracker.add_labels(r['labels'], oy, epoch)
                if r['screen'] in ('lobby', 'boss_pick'):
                    tracker.reset()
                if r['screen'] != last:
                    print(time.strftime('%H:%M:%S'), r['screen'])
                    last = r['screen']
            except Exception as e:
                print('read error:', e)
    threading.Thread(target=worker, daemon=True).start()
    obs, n = None, 0
    while True:
        try:
            obs = obs or Obs(a.obs, a.source)
            img = obs.frame()
            n += 1
            on_map = Reader.hearts(img) >= 3
            if on_map:
                oy, epoch = tracker.track(img)
                if n % 2 == 0:
                    tracker.add_events(img, oy, epoch)
            else:
                tracker.lost()
                oy, epoch = 0.0, -1
            with cv:
                if slot['job'] is None and (n % (4 if on_map else 1) == 0):
                    slot['job'] = (img, oy, epoch)
                    cv.notify()
            time.sleep(0.02 if on_map else a.interval)
        except KeyboardInterrupt:
            return
        except Exception as e:  # OBS closed or restarted: keep trying
            print('waiting for OBS:', e)
            obs = None
            time.sleep(3)


if __name__ == '__main__':
    main()
