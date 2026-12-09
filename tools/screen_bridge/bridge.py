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
        res, _ = self.ocr(img)
        out = []
        for b, t, c in res or []:
            if float(c) < 0.5:
                continue
            x0, y0, x1, y1 = b[0][0], b[0][1], b[2][0], b[2][1]
            out.append(dict(t=t.strip(), x0=int(x0), y0=int(y0), x1=int(x1), y1=int(y1), cx=int((x0 + x1) / 2), cy=int((y0 + y1) / 2)))
        return out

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
        if 'move info' in text or ('fight' in text and 'run' in text and 'info' in text) or 'dynamax' in text and re.search(r'lv\.?\s*\d+', text):
            return self.battle(w, text)
        if 'anything is fine' in text:
            return dict(screen='boss_pick', bosses=[m['id'] for t in (b['t'] for b in w if 640 < b['x0'] < 1600 and b['y0'] > 560) for m in [self.dex.species(t, self.dex.bosses)] if m])
        if 'invite others' in text:
            return dict(screen='lobby')
        labels = [b for b in w if b['t'].upper() in TYPES and b['x0'] > 255]
        if labels and self.hearts(img) > 0:  # map panning between votes: no prompt, but hearts and type labels show
            return self.route(w, img, text)
        if re.search(r'quagsire|^\w+$', text) and any(b['cy'] < 140 and 600 < b['cx'] < 1300 and b['y1'] - b['y0'] > 40 for b in w):
            top = [b for b in w if b['cy'] < 140 and 600 < b['cx'] < 1300 and b['y1'] - b['y0'] > 40]
            return dict(screen='battle_anim', foe=self.foe_name(top))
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

    def battle(self, w, text):
        dx = self.dex
        top = [b for b in w if b['cy'] < 140 and 600 < b['cx'] < 1300]
        out = dict(screen='battle', foe=self.foe_name(top), me=None, level=None, hp=None, hpmax=None, moves=[], dynamax_button='dynamax' in text,
                   move_menu='move info' in text)
        lv = next((b for b in w if re.fullmatch(r'lv\.?\s*\d+', b['t'].lower()) and b['x0'] < 700), None)
        if lv:
            out['level'] = int(re.sub(r'\D', '', lv['t']))
            nm = next((b for b in w if b['x1'] < lv['x0'] + 5 and abs(b['cy'] - lv['cy']) < 30 and b['x0'] < 400), None)
            if nm:
                mon = dx.species(re.sub(r'[^A-Za-z\'.: -]', '', nm['t']), dx.rentals)
                out['me'] = mon['id'] if mon else None
        hp = next((b for b in w if re.fullmatch(r'\d+/\d+', b['t']) and b['x0'] < 700), None)
        if hp:
            out['hp'], out['hpmax'] = [int(v) for v in hp['t'].split('/')]
        if out['move_menu']:
            pps = sorted([b for b in w if b['x0'] > 1650 and re.fullmatch(r'\d+/\d+', b['t'])], key=lambda b: b['cy'])
            for p in pps:
                mv = [b for b in w if 1340 < b['x0'] < 1650 and abs(b['cy'] - p['cy']) < 32 and b['t'].lower() != 'move info']
                name = dx.move(mv[0]['t']) if mv else None
                cur, mx = (int(v) for v in p['t'].split('/'))
                out['moves'].append(dict(name=name, pp=cur, max=mx))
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
                      route=dict(labels=[], hearts=None, history=[]), battle=None, bosses=[])

    def feed(self, r):
        with self.lock:
            d, now = self.d, time.time()
            sc = r['screen']
            d['screen'], d['updated'] = sc, now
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

    def snapshot(self):
        with self.lock:
            return json.loads(json.dumps(self.d))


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
        print(json.dumps(state.snapshot(), indent=1, ensure_ascii=False))
        return
    threading.Thread(target=serve, args=(state, a.host, a.port), daemon=True).start()
    print(f'Reading {a.source} from OBS; state at http://{a.host}:{a.port}/state  (Ctrl+C to stop)')
    obs, last = None, None
    while True:
        try:
            obs = obs or Obs(a.obs, a.source)
            r = reader.parse(obs.frame())
            state.feed(r)
            if r['screen'] != last:
                print(time.strftime('%H:%M:%S'), r['screen'])
                last = r['screen']
        except KeyboardInterrupt:
            return
        except Exception as e:  # OBS closed or restarted: keep trying
            print('waiting for OBS:', e)
            obs = None
            time.sleep(3)
        time.sleep(a.interval)


if __name__ == '__main__':
    main()
