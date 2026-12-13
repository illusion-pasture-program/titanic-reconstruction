# Follows the hull lines on a rectified deck plan: the solid outer outline and
# the dashed line drawn just inside it towards the ends of the ship.
#
#   python tools/trace-hull-lines.py DECK OUT.json [CHECK.png]
#
# Works in pixels of the rectified picture (evidence/plans/<deck>.jpg); turning
# those into ship metres needs that plan's correction and is done elsewhere.
# Writes { port: [[u, vSolid, vDashed or null], ...], starboard: [...] }.
#
# The solid line is followed outwards from amidships, a few pixels at a time,
# expecting it to carry on as it was going. The dashed line is looked for in a
# band inside the solid one: along any short stretch it shows as dark at one
# steady distance in from the outline in about half the columns, which cabin
# walls (straight fore and aft, or square across) do not.

import json, sys
import numpy as np
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS = None

deck, out = sys.argv[1], sys.argv[2]
check = sys.argv[3] if len(sys.argv) > 3 else None
path = f'evidence/plans/{deck}.jpg'
im = Image.open(path).convert('L')
a = np.asarray(im)
H, W = a.shape
dark = a < 120
MID = H // 2
STEP = 3


def runs(col, v0, v1):
    """Centres and lengths of the dark runs in column `col` between rows v0 and v1."""
    v0, v1 = max(0, int(v0)), min(H - 1, int(v1))
    seg = dark[v0:v1 + 1, col]
    out, start = [], None
    for i, d in enumerate(seg):
        if d and start is None:
            start = i
        if not d and start is not None:
            out.append((v0 + (start + i - 1) / 2, i - start)); start = None
    if start is not None:
        out.append((v0 + (start + len(seg) - 1) / 2, len(seg) - start))
    return out


def follow(side):
    """The solid outline on one side (side = -1 port/top of picture, +1 starboard/bottom)."""
    def first(u):
        rng = range(0, MID) if side < 0 else range(H - 1, MID, -1)
        n = 0
        for v in rng:
            n = n + 1 if dark[v, u] else 0
            if n >= 3:
                return v - side * 1.0
        return None
    u0 = None
    for u in range(int(W * 0.45), int(W * 0.55), 7):
        if first(u) is not None:
            u0 = u; break
    line = {u0: first(u0)}
    for direction in (1, -1):
        prev, slope, miss, u = line[u0], 0.0, 0, u0
        while 0 < u + direction * STEP < W - 1:
            u += direction * STEP
            want = prev + slope
            # Past the middle of the ship the outline has closed: stop.
            if (side < 0 and want >= MID - 2) or (side > 0 and want <= MID + 2):
                break
            cand = [c for c, n in runs(u, want - 7, want + 7) if n <= 14]
            if cand:
                got = min(cand, key=lambda c: abs(c - want))
                slope = 0.8 * slope + 0.2 * (got - prev)
                prev, miss = got, 0
                line[u] = got
            else:
                # A gap (a tear in the sheet, a sidelight, lettering): carry on
                # straight, flattening out, for up to 15 m before giving up.
                slope *= 0.9
                prev, miss = want, miss + 1
                if miss > 150:
                    break
    return line


def dashed(side, solid):
    """The dashed line inside the solid one: for each stretch, its distance in from the outline."""
    us = sorted(solid)
    found = {}
    # Columns either side; pixels in from the outline searched. 2.5 m: wider
    # than that and cabin walls running fore and aft are taken for the line,
    # so where the two lines part further (under the counter on D deck) the
    # dashed one is not followed and has to be marked by hand.
    WIN, BAND = 40, 75
    for i in range(0, len(us), 5):
        cols = us[max(0, i - WIN // STEP):i + WIN // STEP + 1]
        hist = np.zeros(BAND + 1)
        for u in cols:
            vs = solid[u]
            lo, hi = (vs + 8, vs + BAND) if side < 0 else (vs - BAND, vs - 8)
            seen = set()
            for c, n in runs(u, lo, hi):
                if n <= 8:
                    seen.add(int(round(abs(c - vs))))
            for d in seen:
                if d <= BAND:
                    hist[d] += 1
        # Pool neighbouring distances: the line is a few pixels thick and curves a little.
        pooled = np.convolve(hist, np.ones(5), 'same') / max(1, len(cols))
        d = int(np.argmax(pooled))
        if pooled[d] >= 0.33:
            # Refine to the weighted middle of the peak.
            lo, hi = max(0, d - 3), min(BAND, d + 3)
            w = hist[lo:hi + 1]
            found[us[i]] = float(np.dot(np.arange(lo, hi + 1), w) / max(1e-9, w.sum()))
    # The dashed line keeps a steadily changing distance from the outline. A
    # find that jumps away from its neighbours is a cabin wall or lettering.
    keys = sorted(found)
    kept = {}
    for j, u in enumerate(keys):
        near = [found[k] for k in keys[max(0, j - 6):j + 7] if k != u]
        if len(near) >= 4 and abs(found[u] - float(np.median(near))) <= 9:
            kept[u] = found[u]
    return kept


result = {}
draw = None
if check:
    rgb = Image.open(path).convert('RGB')
    draw = ImageDraw.Draw(rgb)
for name, side in (('port', -1), ('starboard', 1)):
    solid = follow(side)
    dist = dashed(side, solid)
    rows = []
    for u in sorted(solid):
        vd = None
        if u in dist:
            vd = solid[u] - side * dist[u]
        rows.append([u, round(solid[u], 1), None if vd is None else round(vd, 1)])
    result[name] = rows
    if draw:
        draw.line([(u, v) for u, v, _ in rows], fill=(255, 0, 0), width=1)
        for u, _, vd in rows:
            if vd is not None:
                draw.ellipse([u - 3, vd - 3, u + 3, vd + 3], outline=(0, 120, 255), width=2)
    print(deck, name, len(rows), 'columns of outline from', rows[0][0], 'to', rows[-1][0], '; dashed found at', sum(1 for r in rows if r[2] is not None))
json.dump(result, open(out, 'w'))
if check:
    rgb.save(check)
