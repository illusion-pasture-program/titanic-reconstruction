"""Stuart's photograph above, ours in the middle, the difference below.

    python fresh/crew/look/side.py <prefix->       after look/side.mjs with the same prefix

Ours is laid on the plate by the true projection between the two cameras, so a
place measured in one is the same place in the other. Two pixels of the sheet
are one of the plate of 5000. In the difference: orange is dark in Stuart only,
blue is dark in ours only.
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'out')
PLATE = '../titanicClean/research/cache/titanic_stuart_departure_commons.jpg'
pre = sys.argv[1]
with open(os.path.join(OUT, pre + 'wins.json')) as f:
    wins = json.load(f)
plate = Image.open(PLATE).convert('L')


def level(im):
    """Sky and white plating to white, the black hull to black: for comparing only."""
    a = cv2.GaussianBlur(im.astype(np.float32), (0, 0), 2.2)
    lo, hi = np.percentile(a, [4, 90])
    return np.clip((a - lo) / max(1, hi - lo), 0, 1)


for n, k in wins.items():
    w, h, x0, y0 = k['w'], k['h'], k['cx'] - k['w'] / 2, k['cy'] - k['h'] / 2
    theirs = np.array(plate.crop((int(x0), int(y0), int(x0) + w, int(y0) + h)).resize((w * 2, h * 2), Image.BICUBIC))
    ours = np.array(Image.open(os.path.join(OUT, f'{pre}{n}.png')).convert('L'))
    # Sheet pixel -> ray in the ship -> pixel of our picture.
    s, (mx, my) = k['stuart'], k['stuart']['middle']
    x, y = np.meshgrid((np.arange(w * 2) + .5) / 2 + int(x0), (np.arange(h * 2) + .5) / 2 + int(y0))
    R, U, D = (np.array(a) for a in s['axes'])
    ray = D + ((x - mx) / s['focal'])[..., None] * R - ((y - my) / s['focal'])[..., None] * U
    a, b, c = (ray @ np.array(v) for v in k['axes'])
    q = ours.shape[0] / k['H']
    u = (k['W'] / 2 + a / c * k['focal']) * q - .5
    v = (k['H'] / 2 - b / c * k['focal']) * q - .5
    laid = cv2.remap(ours, u.astype(np.float32), v.astype(np.float32), cv2.INTER_AREA, borderValue=128)
    d = level(laid) - level(theirs)                       # over 0: ours lighter
    diff = np.full((*d.shape, 3), 245.)
    diff -= np.clip(d, 0, 1)[..., None] * np.array([10, 120, 230]) + np.clip(-d, 0, 1)[..., None] * np.array([225, 110, 15])
    gap = np.full((8, w * 2, 3), 255, np.uint8)
    rgb = lambda g: np.repeat(g[..., None], 3, 2)
    sheet = np.vstack([rgb(theirs), gap, rgb(laid), gap, np.clip(diff, 0, 255).astype(np.uint8)])
    path = os.path.join(OUT, 'stage3', f'{pre}{n}.jpg')
    Image.fromarray(sheet).save(path, quality=90)
    print(os.path.normpath(path), sheet.shape[1], 'x', sheet.shape[0])
