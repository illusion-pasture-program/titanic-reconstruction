"""Heights of the laps from the photographs that light-rows.py has read, freed of each camera's own error.

    laps-make.py            reads out/hull-2/rows-<set>.json, writes crew/runs/shell-laps-read.json

The side lights lie on the frames and at the heights of the decks; what a picture makes of their rows near by is its own
error at that place, straight between two rows and even below the lowest. It is taken off the lap. A reading must agree
with its neighbours within 6 m by .07, else it is a scaffold, a stain or a butt. Only Titanic. Two pictures on one place
are averaged by the size of their dots.
"""
import json

import numpy as np

R = 'fresh/'
SETS = {'shell-side': .022, 'shell-port': .027, 'shell-bow': .040, 'h1712': .088, 'shell-quarter': .040}
# st0113 is used for the after quarter only; farther forward its laps are a dot high, and its readings of T and R
# sink with the distance, .04 at x 32, .12 at 54, .2 at 72: the picture, not the ship. T sagged by .15 between 60 and 100.
REACH, MOST = {'shell-quarter': 46}, {'shell-quarter': .45}
got, seen = {}, {}
for s, dot in SETS.items():
    d = json.load(open(f'{R}out/hull-2/rows-{s}.json'))
    rows = []
    for k, L in d['rows'].items():
        L = np.array(L)
        if len(L) >= 5:
            rows.append((d['heights'][k], L))
    rows.sort(key=lambda r: r[0])

    def bias(x, z):
        near = []
        for h, L in rows:
            m = np.abs(L[:, 0] - x) < 9
            if m.sum() >= 3:
                near.append((h, np.median(L[m, 1])))
        return np.interp(z, [n[0] for n in near], [n[1] for n in near]) if near else np.median(np.concatenate([L[:, 1] for _, L in rows]))

    for lap, L in d['laps'].items():
        k, what = lap.split()
        if what != 'foot' or k not in 'VTRPMK':
            continue
        if (s, k) == ('shell-quarter', 'M'):  # close over the bossing it was read by itself: bossing-root.py and .mjs
            L = [q for q in L if q[0] > 30] + json.load(open(f'{R}crew/runs/lap-m-aft.json'))['rows']
        A = np.array([[x, z, w - bias(x, z)] for x, z, w in L if x < REACH.get(s, 999)])
        if not len(A):
            continue
        for x, z, w in A:
            # The foot of T in st0406 is dark from x 162 to 170 only: two readings, .2 under the line of the other prints
            # (shell-side#24 read the same by eye). They lie below the lowest lights of that camera and no fair lap runs
            # through them and the readings at 114 to 150, so the rule for single readings holds for them too: left out.
            m =(np.abs(A[:, 0] - x) <= 6) & (A[:, 0] != x)
            if m.sum() < 2 or np.sort(np.abs(A[m, 2] - w))[1] > .07 or abs(w) > MOST.get(s, .36):
                continue
            got.setdefault(k, {}).setdefault(x, []).append((z + w, w, dot, s))
out = {'about': 'Heights of the feet of the outer strakes, Titanic, by crew/tools/light-rows.py and laps-make.py: x, z, error. They go before shell.json where they stand. The error of each camera, seen in its rows of side lights, is taken off.', 'pictures': {'shell-side': 'st0406', 'shell-port': 'st0139', 'shell-bow': 'st0061', 'h1712': 'H1712', 'shell-quarter': 'st0113'}, 'laps': {}}
for k in 'VTRPMK':
    if k not in got:
        continue
    L = []
    for x in sorted(got[k]):
        q = np.array([(a[0], a[1], 1 / a[2]) for a in got[k][x]])
        z, w = np.average(q[:, 0], weights=q[:, 2]), np.average(q[:, 1], weights=q[:, 2])
        spread = np.ptp(q[:, 0]) if len(q) > 1 else 0
        L.append([x, round(float(z), 3), round(float(max(.05, spread / 2) if len(q) > 1 else .06 if x > 200 or x < 90 or k == 'V' else .10), 3)])  # one picture alone; amidships its bias is carried on below the lowest lights
        seen.setdefault(k, []).append(f'{x:.0f}:{w:+.2f}' + ('*' if len(q) > 1 else ''))
    out['laps'][k] = L
    print(k, ' '.join(seen[k]))
json.dump(out, open(R + 'crew/runs/shell-laps-read.json', 'w', encoding='utf8'), indent=0)
