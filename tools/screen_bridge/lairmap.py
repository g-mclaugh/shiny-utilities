"""Read the lair map (which path leads to which, crossroads, encounters on the lines) from the opening scroll.

The game scrolls the map from the start up to the boss and back. Frames only ever move vertically, so each is registered
to the previous one with ORB matches and pasted into one tall picture. In that picture the corridors are the light floor
between the dark rocks: a thinned copy of the floor is walked upwards from every fight (stopping at the next fight) to see which
fights it reaches. Encounters are the NPC / berry sprites standing on the floor; each is given to the line it stands on.
"""
import os
from collections import deque

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SC = 0.5            # frames are kept at half the 1920 capture
EVENTS = ('berries', 'scientist', 'backpacker')


def _prep(img):
    return cv2.resize(img, (960, 540), interpolation=cv2.INTER_AREA)


class Stitcher:
    """Pastes the frames of the opening scroll (start -> boss) into one tall picture."""

    def __init__(self):
        self.orb = cv2.ORB_create(2500)
        self.bf = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)
        self.mask = np.full((540, 960), 255, np.uint8)
        self.mask[:, :130] = 0; self.mask[:70] = 0; self.mask[515:] = 0   # party panel, hearts, the black bar below
        self.reset()

    def reset(self):
        self.prev = None       # (keypoints, descriptors) of the last frame
        self.y = 0.0           # world y of the last frame's top (up = smaller)
        self.top = 0.0         # smallest y seen
        self.kept = []         # (world y, frame)
        self.last_kept = None
        self.maxup = 0.0
        self.done = False
        self.breaks = 0
        self.seen = []         # (kind, x, world y, score)

    def _feat(self, img):
        g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        return self.orb.detectAndCompute(g, self.mask)

    def _shift(self, a, b):
        ka, da = a; kb, db = b
        if da is None or db is None or len(ka) < 30 or len(kb) < 30:
            return None
        ms = self.bf.match(da, db)
        if len(ms) < 25:
            return None
        d = np.array([(kb[m.trainIdx].pt[1] - ka[m.queryIdx].pt[1], kb[m.trainIdx].pt[0] - ka[m.queryIdx].pt[0]) for m in ms])
        med = np.median(d[:, 0]); ok = np.abs(d[:, 0] - med) < 3
        if ok.sum() < 25 or abs(np.median(d[ok, 1])) > 3:
            return None
        return float(med)

    def add(self, frame):
        """Returns True while frames are still being collected."""
        if self.done:
            return False
        img = _prep(frame)
        f = self._feat(img)
        if self.prev is None:
            self.y = 0.0
        else:
            dy = self._shift(self.prev, f)
            if dy is None:
                self.breaks += 1      # a cut: the picture so far stays, new frames cannot be placed against it
                self.prev = f
                return True
            self.y -= dy              # picture moves down by dy when the camera goes up
        self.prev = f
        if not self.done and self.y <= self.top + 1 + 40:
            for k, x, yy, sc in sprites(img):
                self.seen.append((k, x, yy + self.y, sc))
        if self.last_kept is None or abs(self.y - self.last_kept) >= 20:
            self.kept.append((self.y, img)); self.last_kept = self.y
        self.top = min(self.top, self.y)
        # the scroll turns round at the boss: from then on nothing new is learnt
        if self.y < self.top + 1:
            self.maxup = self.y
        if self.y > self.top + 120 and len(self.kept) > 8:
            self.done = True
        return not self.done

    def leave(self):
        """The map went off screen: the opening scroll is over (or it never was one)."""
        if not self.done:
            if len(self.kept) >= 8:
                self.done = True
            else:
                self.reset()

    def picture(self):
        """The stitched map (960 wide, BGR) or None."""
        if len(self.kept) < 6:
            return None
        ys = [y for y, _ in self.kept]
        mn = min(ys); self.mn = mn; H = int(round(max(ys) - mn)) + 541
        M = np.zeros((H, 960, 3), np.uint8)
        for y, im in self.kept:
            y0 = int(round(y - mn))
            M[y0:y0 + 520, 130:] = im[:520, 130:]
        return M


def floor_masks(m):
    hsv = cv2.cvtColor(m, cv2.COLOR_BGR2HSV)
    S = hsv[..., 1].astype(int); V = hsv[..., 2].astype(int)
    floor = ((V >= 115) & (S < 165)).astype(np.uint8) * 255
    blob = ((S > 185) & (V > 140)).astype(np.uint8) * 255
    floor = cv2.morphologyEx(floor, cv2.MORPH_OPEN, np.ones((4, 4), np.uint8))
    return floor, blob


def thin(img):
    """Zhang-Suen thinning of a 0/1 image."""
    im = img.astype(np.uint8).copy()
    ch = True
    while ch:
        ch = False
        for step in (0, 1):
            p = np.pad(im, 1)
            P = [p[:-2, 1:-1], p[:-2, 2:], p[1:-1, 2:], p[2:, 2:], p[2:, 1:-1], p[2:, :-2], p[1:-1, :-2], p[:-2, :-2]]
            B = sum(x.astype(int) for x in P)
            A = sum(((P[i] == 0) & (P[(i + 1) % 8] == 1)).astype(int) for i in range(8))
            P2, P4, P6, P8 = P[0], P[2], P[4], P[6]
            c = ((P2 * P4 * P6) == 0) & ((P4 * P6 * P8) == 0) if step == 0 else ((P2 * P4 * P8) == 0) & ((P2 * P6 * P8) == 0)
            d = (im == 1) & (B >= 2) & (B <= 6) & (A == 1) & c
            if d.any():
                im[d] = 0; ch = True
    return im


def _nodes(blob, scale_min=2000):
    """Fight spots = the big pink blobs; pieces of one blob (a label or a Pokemon cuts it up) are merged."""
    dil = cv2.dilate(blob, np.ones((15, 15), np.uint8))
    n, lab, st, cen = cv2.connectedComponentsWithStats((dil > 0).astype(np.uint8))
    comps = [dict(lab=i, cx=float(cen[i][0]), cy=float(cen[i][1]), area=int(st[i, 4]), labs=[i]) for i in range(1, n) if st[i, 4] > 150]
    merged = []
    for c in sorted(comps, key=lambda c: -c['area']):
        for m in merged:
            if abs(m['cx'] - c['cx']) < 70 and abs(m['cy'] - c['cy']) < 60:
                m['labs'].append(c['lab']); m['area'] += c['area']; break
        else:
            merged.append(c)
    return lab, [m for m in merged if m['area'] >= scale_min]


def analyse(pic, sizes=(2, 4, 4), tol=12, zone=22):
    """links[f][k] = sorted next-row indexes reachable from fight k of row f; cross = junction (x, y) where two fights' lines meet;
    events = sprites on the lines. Returns None when the picture does not show a lair of the expected shape."""
    s = 2 / 3                                  # 960-wide picture -> 640 wide
    ms = cv2.resize(pic, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    floor, blob = floor_masks(ms)
    F = cv2.morphologyEx(cv2.bitwise_or(floor, blob), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    F[:, :90] = 0
    sk = thin(F > 0)
    lab, nodes = _nodes(blob)
    nodes.sort(key=lambda c: c['cy'])
    # rows by y gap, top row (boss) first
    rows, cur = [], []
    for nd in nodes:
        if cur and nd['cy'] - cur[-1]['cy'] > 80:
            rows.append(cur); cur = []
        cur.append(nd)
    if cur:
        rows.append(cur)
    # two neighbouring fight spots can be one pink cloud (run_172527: the two Water spots): split such a blob along x into as many as the row lacks
    want = [1] + list(sizes[::-1])
    if len(rows) == len(want):
        for ri, r in enumerate(rows):
            while len(r) < want[ri]:
                big = max(r, key=lambda c: c['area'])
                m = np.isin(lab, big['labs'])
                yy, xx = np.nonzero(m)
                if len(xx) < 400:
                    break
                k = min(want[ri] - len(r) + 1, 4)
                crit = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_MAX_ITER, 30, 0.5)
                _, lbl, cen = cv2.kmeans(xx.astype(np.float32).reshape(-1, 1), k, None, crit, 5, cv2.KMEANS_PP_CENTERS)
                nxt = int(lab.max()) + 1
                r.remove(big)
                for q in range(k):
                    sel = lbl.ravel() == q
                    lab[yy[sel], xx[sel]] = nxt + q
                    r.append(dict(lab=nxt + q, cx=float(xx[sel].mean()), cy=float(yy[sel].mean()), area=int(sel.sum()), labs=[nxt + q]))
    rows = [sorted(r, key=lambda c: c['cx']) for r in rows]
    rows = rows[::-1]                           # bottom row first, the boss last
    if rows and len(rows[-1]) == 1 and len(rows) == len(sizes) + 1:
        pass
    if [len(r) for r in rows[:len(sizes)]] != list(sizes) or len(rows) != len(sizes) + 1:
        return dict(ok=False, why='rows %s' % [len(r) for r in rows])
    for i, r in enumerate(rows):
        for k, nd in enumerate(r):
            nd['id'] = (i, k)
    ids = {nd['id']: nd for r in rows for nd in r}
    h, w = sk.shape
    zmask = np.full((h, w), -1, np.int32); order = []
    for nd in ids.values():
        m = np.zeros((h, w), np.uint8)
        for l in nd['labs']:
            m[lab == l] = 1
        zm = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (zone * 2 + 1, zone * 2 + 1)))
        zmask[(zm > 0) & (zmask < 0)] = len(order); order.append(nd['id'])
    ys, xs = np.nonzero(sk)
    pix = set(zip(ys.tolist(), xs.tolist()))

    def nbrs(p):
        y, x = p
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if (dy or dx) and (y + dy, x + dx) in pix:
                    yield (y + dy, x + dx)
    links = [[[] for _ in range(sz)] for sz in sizes]
    reach_up, targets = {}, set()
    for zi, sid in enumerate(order):
        if sid[0] >= len(sizes):
            continue
        seeds = [p for p in pix if zmask[p] == zi]
        best, par = {}, {}
        dq = deque()
        for p in seeds:
            best[p] = p[0]; par[p] = None; dq.append(p)
        hit = {}
        while dq:
            q = dq.popleft(); mq = best[q]
            for p in nbrs(q):
                z = zmask[p]
                if z >= 0 and z != zi:
                    tid = order[z]
                    if tid[0] == sid[0] + 1 and tid not in hit:
                        hit[tid] = q
                    continue
                if z == zi or p[0] > mq + tol:
                    continue
                nm = min(mq, p[0])
                if p not in best or nm < best[p]:
                    best[p] = nm; par[p] = q; dq.append(p)
        reach_up[sid] = set(best)
        for tid in hit:
            links[sid[0]][sid[1]].append(tid[1])
            targets.add((sid, tid))
    # the pixels of each line: reachable going up from the source AND going down from the target
    reach_down = {}
    for zi, tid in enumerate(order):
        if tid[0] == 0:
            continue
        best = {}; dq = deque()
        for p in pix:
            if zmask[p] == zi:
                best[p] = p[0]; dq.append(p)
        while dq:
            q = dq.popleft(); mq = best[q]
            for p in nbrs(q):
                if zmask[p] >= 0 or p[0] < mq - tol:
                    continue
                nm = max(mq, p[0])
                if p not in best or nm > best[p]:
                    best[p] = nm; dq.append(p)
        reach_down[tid] = set(best)
    paths = {(s_, t): reach_up[s_] & reach_down[t] for s_, t in targets}
    # the last row of fights always leads to the boss
    for k in range(len(links[-1])):
        links[-1][k] = [0]
    out_links = [[sorted(l) for l in r] for r in links]
    # crossroads: a junction of the thinned floor, away from any fight, shared by the lines of two fights of one row
    on_path = {}
    for (sid, tid), px in paths.items():
        for p in px:
            if zmask[p] < 0:
                on_path.setdefault(p, set()).add((sid, tid))
    cross = []
    for p in sorted(on_path):
        srcs = {x[0] for x in on_path[p]}; tgts = {x[1] for x in on_path[p]}
        # lines of several fights come in AND several paths go out; a point where two lines only meet at one fight is no crossroads
        if len(srcs) >= 2 and len(tgts) >= 2 and sum(1 for _ in nbrs(p)) >= 3:
            for c in cross:
                if abs(c['y'] - p[0]) < 45 and abs(c['x'] - p[1]) < 45:
                    c['sources'] |= srcs; break
            else:
                cross.append(dict(x=int(p[1]), y=int(p[0]), sources=set(srcs)))
    cross = [c for c in cross if len({s_[0] for s_ in c['sources']}) == 1]
    # one crossroads is a wide open spot: junctions of the thinned floor close together are the same one
    merged = []
    for c in sorted(cross, key=lambda c: -c['y']):
        for m in merged:
            if abs(m['y'] - c['y']) < 200 and abs(m['x'] - c['x']) < 130 and {x[0] for x in m['sources']} == {x[0] for x in c['sources']} and (m['sources'] == c['sources'] or abs(m['y'] - c['y']) < 130):
                m['sources'] |= c['sources']; break
        else:
            merged.append(dict(c, sources=set(c['sources'])))
    cross = [dict(x=c['x'], y=c['y'], sources=sorted(c['sources'])) for c in merged if len(c['sources']) >= 2]
    centers = {(f, k): (nd['cx'] * 1.5, nd['cy'] * 1.5) for f, r in enumerate(rows[:len(sizes)]) for k, nd in enumerate(r)}
    return dict(ok=True, links=out_links, cross=cross, rows=rows, paths=paths, pix=pix, ms=ms, sk=sk, centers=centers)


def place(res, evs):
    """Give every sprite to the line it stands on: [dict(kind, f, k, j)] with j = the path of the next row it leads to
    (0 for the boss), or j = None for the line from a fight into its crossroads."""
    rows, paths, pix, cross = res['rows'], res['paths'], res['pix'], res['cross']
    out = []
    pts = np.array(sorted(pix)) if pix else np.zeros((0, 2))
    last = len(rows) - 2           # the last row of fights
    for kind, x, y, sc in evs:
        if y > rows[0][0]['cy'] + 30:
            continue                # behind the first fights: the guide at the start
        if y < min(n['cy'] for n in rows[last]) - 10:
            k = min(range(len(rows[last])), key=lambda i: abs(rows[last][i]['cx'] - x))
            out.append(dict(kind=kind, f=last, k=k, j=0)); continue
        if not len(pts):
            continue
        d = np.hypot(pts[:, 0] - y, pts[:, 1] - x); i = int(d.argmin())
        if d[i] > 40:
            continue
        near = np.array(pts[i], float)
        # the line(s) whose floor passes closest to the sprite; lines that only share the spot (a stretch both use) all count
        dist = {}
        for (sid, tid), px in paths.items():
            if px:
                arr = np.array(list(px), float)
                dist[(sid, tid)] = float(np.hypot(arr[:, 0] - near[0], arr[:, 1] - near[1]).min())
        if not dist:
            continue
        lo = min(dist.values())
        if lo > 12:
            continue
        for (sid, tid), dd in dist.items():
            if dd > lo + 2:
                continue
            pre = any(tuple(sid) in c['sources'] and y > c['y'] + 5 for c in cross)
            e = dict(kind=kind, f=sid[0], k=sid[1], j=None if pre else tid[1])
            if e not in out:
                out.append(e)
    return out


def read(st, lib=None):
    """Everything readable from a finished Stitcher: dict(ok, links, cross, events) or dict(ok=False, why)."""
    pic = st.picture()
    if pic is None:
        return dict(ok=False, why='too few frames')
    res = analyse(pic)
    if not res['ok']:
        return res
    evs = events(st.seen, st.mn)
    out = dict(ok=True, links=res['links'], cross=res['cross'], events=place(res, evs), raw_events=[(k, int(x), int(y)) for k, x, y, _ in evs])
    from spots import crops
    st.spot_crops = crops(st.kept, st.mn, res['centers'])
    out['scores'] = {}
    if lib is not None:
        for (f, k), c in st.spot_crops.items():
            out['scores'][(f, k)] = lib.scores(c)
    return out


_TPL = {}


def _templates():
    if not _TPL:
        for f in sorted(os.listdir(os.path.join(HERE, 'templates'))):
            k = f[:-4].split('_')[0]
            if f.endswith('.png') and k in EVENTS:
                t = cv2.imread(os.path.join(HERE, 'templates', f))
                _TPL[f[:-4]] = (k, cv2.resize(t, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA))   # templates are 1920 wide
    return _TPL


TH = {'berries': 0.64, 'scientist': 0.68, 'backpacker': 0.66}


def sprites(img):
    """Event sprites in one 960x540 frame: [(kind, x, y, score)] (frame coordinates)."""
    out = []
    for name, (k, t) in _templates().items():
        res = cv2.matchTemplate(img, t, cv2.TM_CCOEFF_NORMED)
        res[:, :130] = 0
        ys, xs = np.where(res > TH[k])
        for y, x in zip(ys.tolist(), xs.tolist()):
            out.append((k, x + t.shape[1] / 2, y + t.shape[0] / 2, float(res[y, x])))
    return out


def events(seen, mn, d=22, min_hits=2):
    """Cluster sprite sightings: [(kind, x, y)] in the picture's coordinates (960 wide), then scaled by 2/3 like analyse()."""
    out = []
    for k, x, y, sc in sorted(seen, key=lambda s: -s[3]):
        y -= mn
        for c in out:
            if c['k'] == k and abs(c['x'] - x) < d and abs(c['y'] - y) < d:
                c['n'] += 1; break
        else:
            out.append(dict(k=k, x=x, y=y, n=1, sc=sc))
    return [(c['k'], c['x'] * 2 / 3, c['y'] * 2 / 3, c['sc']) for c in out if c['n'] >= min_hits]
