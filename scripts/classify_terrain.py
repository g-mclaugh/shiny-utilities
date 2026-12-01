#!/usr/bin/env python3 -I
"""Classify the stitched Serebii map imagery into coarse terrain classes (1024x1024 per region) -> data/terrain_<region>.png (class id in pixel value)
Classes: 0 other/town/structure  1 ocean  2 inland water  3 snow/ice  4 grass/forest  5 sand/desert  6 mountain/rock"""
import numpy as np, os
from PIL import Image
from scipy import ndimage as ndi
Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath('scripts/x')), '..'))
N = 1024
def classify(rgb):
    a = rgb.astype(np.float32) / 255; r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx = a.max(-1); mn = a.min(-1); d = mx - mn + 1e-6
    h = np.zeros_like(mx)
    h = np.where(mx == r, ((g - b) / d) % 6, h); h = np.where(mx == g, (b - r) / d + 2, h); h = np.where(mx == b, (r - g) / d + 4, h); h = h * 60
    s = np.where(mx > 0, d / (mx + 1e-6), 0); v = mx
    cls = np.zeros(mx.shape, np.uint8)
    water = (h >= 170) & (h <= 240) & (s >= .28) & (v < .80)
    shallow = (h >= 165) & (h <= 240) & (s >= .12) & (s < .28) & (v >= .55) & (v < .80)
    snow = (h >= 165) & (h <= 250) & (s < .30) & (v >= .80)
    grass = (h >= 60) & (h < 165) & (s >= .18)
    sand = (h >= 18) & (h < 58) & (s >= .2) & (v >= .78)
    rock = (h >= 8) & (h < 58) & (s >= .10) & (v < .78)
    cls[rock] = 6; cls[sand] = 5; cls[grass] = 4; cls[snow] = 3; cls[water | shallow] = 2
    return cls
for reg in ('paldea', 'kitakami', 'terarium'):
    img = Image.open(f'/tmp/{reg}_full.png').convert('RGB').resize((N, N), Image.BOX)
    cls = classify(np.array(img))
    # ocean = water components touching the border or very large
    wm = cls == 2
    lab, n = ndi.label(wm)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    sizes = ndi.sum(wm, lab, range(1, n + 1))
    oceans = border | {i + 1 for i, sz in enumerate(sizes) if sz > 0.12 * N * N}
    cls[np.isin(lab, list(oceans))] = 1
    # clean speckle: majority filter 3x3
    cls = ndi.generic_filter(cls, lambda w: np.bincount(w.astype(int)).argmax(), size=3) if False else cls
    Image.fromarray(cls, 'L').save(os.path.join(ROOT, 'data', f'terrain_{reg}.png'))
    pal = np.array([[90, 90, 90], [20, 60, 120], [80, 160, 255], [230, 245, 255], [60, 190, 60], [240, 200, 80], [150, 100, 60]], np.uint8)
    Image.fromarray(pal[cls]).save(os.path.join(ROOT, 'scratch_preview', f'cls_{reg}.png'))
    print(reg, {i: round(float((cls == i).mean()), 3) for i in range(7)})
