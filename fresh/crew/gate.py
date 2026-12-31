"""The gate's look at a drawn sheet: colours that no real thing has, and lamp
light painted into a white. Prints a list of {weight, text}. Called by gate.mjs."""
import json
import os
import sys
import numpy as np
from PIL import Image

TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/fresh/tex')
name = sys.argv[1]
out = []


def lab(c):
    m = np.array([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]])
    t = m @ c / [.95047, 1, 1.08883]
    f = np.where(t > .008856, np.cbrt(t), 7.787 * t + 16 / 116)
    return 116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2])


places = json.load(open(f'{TEX}/prop-{name}.json', encoding='utf8'))['places'][name]
for piece, p in places.items():
    im = Image.open(f"{TEX}/{p['sheet']}.color.png").convert('RGB')
    W, H = im.size
    u, v = p['u'], p['v']
    # v runs upward on the thing and downward in the picture.
    box = [int(min(u) * W), int((1 - max(v)) * H), int(np.ceil(max(u) * W)), int(np.ceil((1 - min(v)) * H))]
    c = np.asarray(im.crop(box)).reshape(-1, 3) / 255
    if not len(c):
        continue
    # Gilding and brass are not a warm white. On sheets of the new packing the
    # alpha of the normal picture says what is metal.
    nm = Image.open(f"{TEX}/{p['sheet']}.normal.png")
    if nm.info.get('maps') and nm.mode == 'RGBA':
        metal = np.asarray(nm.crop(box)).reshape(-1, 4)[:, 3] > 127
        if metal.mean() > .95:
            continue
        c = c[~metal]
    g = c.mean(1)
    if (g > .93).mean() > .02:
        out.append(dict(weight=2, text=f'drawn piece {piece}: {(g > .93).mean():.0%} of it gives back more than 93 per cent of the light. Fresh white paint gives 80'))
    light = c[g >= np.quantile(g, .75)].mean(0)
    L, a, b = lab(light)
    if L > 78 and (a > 3.5 or b > 17):
        out.append(dict(weight=3, text=f'drawn piece {piece}: its white has the warmth of a lamp in it (L {L:.0f}, a {a:.0f}, b {b:.0f}). Take store/enamel-white, porcelain or paper'))
print(json.dumps(out))
