# Finds what is drawn like a stair on each rectified deck plan: a row of at
# least four short parallel strokes (the treads), evenly spaced. Writes the
# finds, in that plan's own metres (as drawn, before the plan is straightened),
# to data/evidence/stair-finds.json. They are candidates only: skylights,
# gratings and radiators are drawn the same way, so each is looked at before
# it is believed (tools/stair-sheets.py cuts them out for that).
#
#   python tools/find-stairs.py
#
# `across` treads run across the ship (the stair climbs fore and aft);
# `along` treads run fore and aft (the stair climbs across the ship).

import json
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
INDEX = json.loads((ROOT / 'evidence/plans/index.json').read_text())
PX, X0, YTOP = INDEX['pxPerM'], INDEX['x0'], INDEX['yTop']
MIN_LEN, MAX_LEN = 13, 170          # a tread's length, pixels (0.45 to 5.7 m)
GAP = (3.5, 15)                     # from one tread to the next, pixels (0.12 to 0.5 m)
MIN_TREADS = 4


def strokes(ink):
    """Thin upright strokes of the picture: [x centre, y0, y1] each."""
    tall = cv2.morphologyEx(ink, cv2.MORPH_OPEN, np.ones((MIN_LEN, 1), np.uint8))
    fat = cv2.morphologyEx(ink, cv2.MORPH_OPEN, np.ones((MIN_LEN, 6), np.uint8))
    tall[cv2.dilate(fat, np.ones((3, 3), np.uint8)) > 0] = 0
    n, _, stats, cents = cv2.connectedComponentsWithStats(tall, connectivity=8)
    out = []
    for i in range(1, n):
        x, y, w, h, _ = stats[i]
        if w <= 5 and MIN_LEN <= h <= MAX_LEN:
            out.append((cents[i][0], y, y + h))
    return sorted(out)


def rows(st):
    """Chains of strokes standing side by side at even spacing."""
    parent = list(range(len(st)))

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    for i, (x, a, b) in enumerate(st):
        for j in range(i + 1, len(st)):
            x2, a2, b2 = st[j]
            if x2 - x > GAP[1]:
                break
            if x2 - x < GAP[0]:
                continue
            over = min(b, b2) - max(a, a2)
            if over >= 0.7 * min(b - a, b2 - a2) and 0.6 <= (b - a) / (b2 - a2) <= 1.67:
                parent[find(i)] = find(j)
                break  # the nearest neighbour only
    groups = {}
    for i in range(len(st)):
        groups.setdefault(find(i), []).append(st[i])
    out = []
    for g in groups.values():
        if len(g) < MIN_TREADS:
            continue
        xs = np.array([s[0] for s in g])
        d = np.diff(xs)
        if d.std() > 0.4 * d.mean():
            continue
        out.append((xs.min(), xs.max(), float(np.median([s[1] for s in g])), float(np.median([s[2] for s in g])), len(g), float(d.mean())))
    return out


def merge(boxes):
    """Rows that touch (the two flights of one stair) stay separate; exact repeats are dropped."""
    out = []
    for b in sorted(boxes, key=lambda b: (b['x0'], b['y0'])):
        if not any(abs(b[k] - o[k]) < 0.15 for o in out for k in ('x0',) if all(abs(b[q] - o[q]) < 0.15 for q in ('x0', 'x1', 'y0', 'y1'))):
            out.append(b)
    return out


finds = {}
for deck, plan in INDEX['plans'].items():
    if plan.get('plane', 'deck') != 'deck' or plan.get('x0', X0) != X0:
        continue
    gray = cv2.imread(str(ROOT / 'evidence/plans' / plan['file']), cv2.IMREAD_GRAYSCALE)
    ink = (gray < 120).astype(np.uint8)
    boxes = []
    for u0, u1, v0, v1, n, pitch in rows(strokes(ink)):
        boxes.append({'treads': 'across', 'x0': X0 + u0 / PX, 'x1': X0 + u1 / PX, 'y0': YTOP - v1 / PX, 'y1': YTOP - v0 / PX, 'n': n, 'pitch': pitch / PX})
    for v0, v1, u0, u1, n, pitch in rows(strokes(np.ascontiguousarray(ink.T))):
        boxes.append({'treads': 'along', 'x0': X0 + u0 / PX, 'x1': X0 + u1 / PX, 'y0': YTOP - v1 / PX, 'y1': YTOP - v0 / PX, 'n': n, 'pitch': pitch / PX})
    boxes = merge(boxes)
    for k, b in enumerate(boxes):
        b['id'] = f'{deck}-{k + 1}'
        for q in ('x0', 'x1', 'y0', 'y1', 'pitch'):
            b[q] = round(b[q], 2)
    finds[deck] = boxes
    print(deck, len(boxes))

out = {
    'what': 'What is drawn like a stair on each rectified deck plan: a row of four or more evenly spaced parallel strokes. In each plan\'s own metres, as drawn (x forward of the AP, y to port), before the plan is straightened. treads: across = the strokes run across the ship, so the stair climbs fore and aft; along = the other way. n: strokes; pitch: metres from one to the next. Candidates only. Written by tools/find-stairs.py: re-run it, do not edit by hand.',
    'finds': finds,
}
(ROOT / 'data/evidence/stair-finds.json').write_text(json.dumps(out, indent=1) + '\n')
