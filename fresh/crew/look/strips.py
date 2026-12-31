"""Reads what strips.mjs drew: light of the strips over light of the plate near them."""
import json
import sys

import numpy as np
from PIL import Image

job = json.load(open(sys.argv[1]))
lo, hi = job['log']
for s in job['seen']:
    stuff = np.array(s['stuff']).reshape(-1, s['across'])
    a = np.asarray(Image.open(s['file']).convert('RGB')).astype(float) / 255
    wide = 1000 // stuff.shape[1]  # dots of the net stand this far apart along the ship, 2 up and down
    a = a[60:60 + 2 * stuff.shape[0]:2, 100:100 + wide * stuff.shape[1]:wide]
    light = (2 ** (a * (hi - lo) + lo)) @ np.array([.2126, .7152, .0722])
    strip, plate = stuff == 1, stuff == 2
    # Plate only where a strip lies within reach, up or down: the side is lit unevenly.
    near, r = np.zeros_like(strip), s['reach']
    for k in range(-r, r + 1):
        near |= np.roll(strip, k, 0)
    # A dot at the edge of a strip belongs to neither.
    edge = np.zeros_like(strip)
    for k, axis in ((1, 0), (-1, 0), (1, 1), (-1, 1)):
        edge |= np.roll(stuff, k, axis) != stuff
    p, q = light[strip & ~edge], light[plate & near & ~edge]
    if min(len(p), len(q)) < 30:
        print(f"{s['name']:18} too little to see: {len(p)} dots of strip, {len(q)} of plate")
        continue
    print(f"{s['name']:18} strip {p.mean():.5f}  plate {q.mean():.5f}  x{p.mean() / q.mean():.2f}   heads {p.std() / p.mean():.2f} of the mean, plate {q.std() / q.mean():.2f}   ({len(p)} and {len(q)} dots)")
