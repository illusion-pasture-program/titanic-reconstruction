"""After sections of the body plan, followed line by line, against the lines of the hull.

    body-plan-aft.py <ours.json> [out.json]

evidence/plans/bodyPlan.jpg: base at v 1682, level 60 ft at 587; the uprights 6 ft apart at 943, 832, 721, 610,
500, 389 put the middle at 1054. Sections 1 to 25 stand 850/24 ft = 10.795 m apart, with halves between the first ones:
x = 0, 5.4, 10.8, 16.2, 21.6, 32.4, 43.2 aft. Each is followed from a seed upward and downward, never jumping by more than
its own slope allows; where another line crosses it, the way goes straight on.
ours: {"z": [...], "x": [...], "half": [[...] for x]}
"""
import json
import sys

import numpy as np
from PIL import Image

g = np.asarray(Image.open('../cleanTitanic2/evidence/plans/bodyPlan.jpg').convert('L'), float)
KV, V0, KU, U0 = (1682 - 587) / 18.288, 1682, (943 - 389) / (5 * 1.8288), 1054
# x: a dot (u, v) on the section and its slope du/dv there, read by eye on an enlargement
SEEDS = {5.398: (640, 581, 2.1), 10.795: (570, 630, 1.37), 16.193: (495, 657, .98), 21.59: (420, 665, .61), 32.385: (305, 640, .24), 43.18: (262, 650, .06)}
UPRIGHT = [943, 832, 721, 610, 500, 389, 278]  # the 6 ft lines, which a flat section must not climb


def runs(v, lo, hi):
    r = g[v, lo:hi] < 105
    out, i = [], 0
    while i < len(r):
        if r[i]:
            j = i
            while j + 1 < len(r) and r[j + 1]:
                j += 1
            if j - i < 14:
                out.append((lo + (i + j) / 2, j - i + 1))
            i = j
        i += 1
    return out


def follow(seed):
    u0, v0, s0 = seed
    got = {}
    for way in (-1, 1):
        hist = [(v0, u0)]
        for v in range(v0, 330 if way < 0 else 1250, way):
            H = hist[-24:]
            s = np.polyfit([h[0] for h in H], [h[1] for h in H], 1)[0] if len(H) > 11 else s0
            want = H[-1][1] + s * (v - H[-1][0])
            c = [q for q in runs(v, max(0, int(want) - 30), int(want) + 30) if abs(q[0] - want) < 3.2 + min(6, .5 * abs(v - H[-1][0])) and (abs(s) < .12 or min(abs(q[0] - k) for k in UPRIGHT) > 3)]
            if c:
                b = min(c, key=lambda q: abs(q[0] - want))
                hist.append((v, b[0]))
                got[v] = b[0]
            elif abs(v - H[-1][0]) > 26:
                break
    return got


ours = json.load(open(sys.argv[1]))
Z = np.array(ours['z'])
print('z        ' + ' '.join(f'{z:6.1f}' for z in Z))
keep = {}
for x, seed in SEEDS.items():
    t = follow(seed)
    v = np.array(sorted(t))
    z, y = (V0 - v) / KV, (U0 - np.array([t[k] for k in v])) / KU
    R = []
    for w in Z:
        m = np.abs(z - w) < .2
        R.append(np.polyval(np.polyfit(z[m] - w, y[m], 1), 0) if m.sum() > 8 else np.nan)
    keep[x] = [None if np.isnan(r) else round(float(r), 3) for r in R]
    O = ours['half'][str(x)]
    print(f'{x:5.1f} plan ' + ' '.join(f'{r:6.2f}' for r in R))
    print('      more ' + ' '.join(f'{o - r:6.2f}' for o, r in zip(O, R)))
if len(sys.argv) > 2:
    json.dump({'z': ours['z'], 'half': keep}, open(sys.argv[2], 'w'))
