"""The table of the heavy rows: height over deck C of every row, in every photograph.

  python fresh/crew/tools/shell-levels.py form.json lines.json fresh/crew/runs/shell-rows.json

Each row was found by eye on the side laid flat (shell-rows.py view and level); SEEN holds
that first reading, a light or a dark line, at stations between which it runs straight.
Every 2 m the script takes the mean of a strip along the deck and finds the line nearest
to it, within .07. What the camera has wrong in height is learnt in the same picture from
the lights of C and the known lights of D (shell-lights.py) and taken away; `raw` keeps the
height before that. Distances between two rows of one picture are free of it.
"""
import importlib.util, json, os, sys
import numpy as np
from scipy.ndimage import gaussian_filter1d
here = os.path.dirname(os.path.abspath(__file__))
def load(n): spec = importlib.util.spec_from_file_location(n, os.path.join(here, f'shell-{n}.py')); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
rows, lights = load('rows'), load('lights')

# photograph, ship, stations, and rows: name, sign (+1 light, -1 dark), [[x, height], ...].
SEEN = {
 'H1501': ('Olympic', (140, 156), {'band, lowest row': (-1, [[140, 1.02], [156, 1.02]]), 'band, top row': (-1, [[143, 1.34], [156, 1.31]]), 'pair at C, upper': (-1, [[140, .18], [156, .18]]), 'pair at C, lower': (-1, [[140, .09], [156, .1]]),
   'foot of Y, top row': (-1, [[140, -.21], [156, -.21]]), 'foot of Y, edge': (-1, [[143, -.6], [149, -.58], [152, -.54], [156, -.54]]), 'foot of X, third row': (-1, [[140, -1.95], [156, -1.96]]), 'foot of X, edge': (-1, [[140, -2.2], [156, -2.21]])}),
 'H1502': ('Olympic', (182, 198), {'band, lowest row': (-1, [[182, 1.08], [198, 1.09]]), 'band, top row': (-1, [[182, 1.34], [198, 1.36]]), 'pair at C, upper': (-1, [[182, .31], [198, .29]]), 'pair at C, lower': (-1, [[182, .21], [198, .2]]),
   'foot of Y, top row': (-1, [[182, -.08], [198, -.15]]), 'foot of Y, edge': (-1, [[182, -.36], [198, -.4]]), 'foot of X, third row': (-1, [[182, -1.75], [198, -1.79]]), 'foot of X, edge': (-1, [[182, -1.94], [198, -1.97]])}),
 'st0406': ('Titanic', (156, 171), {'band, lowest row': (-1, [[156, .93], [161, 1.01], [171, 1.1]]), 'band, top row': (-1, [[156, 1.22], [161, 1.29], [171, 1.39]]), 'pair at C, upper': (-1, [[156, .11], [161, .17], [171, .21]]), 'pair at C, lower': (-1, [[156, .03], [161, .09], [171, .12]]),
   'foot of Y, top row': (-1, [[156, -.3], [161, -.23], [171, -.2]]), 'foot of Y, edge': (-1, [[159, -.63], [163, -.6], [171, -.58]]), 'foot of X, edge': (-1, [[156, -2.23], [161, -2.2], [171, -2.17]])}),
 'H1559': ('Titanic', (31, 69), {'pair at C, upper': (1, [[31, .19], [36, .3], [40, .33], [55, .31]]), 'foot of Y, top row': (1, [[31, -.59], [40, -.6], [47, -.61]]), 'foot of Y, edge': (-1, [[31, -.79], [40, -.84], [54, -.88], [56, -.97], [59, -.98]]),
   'foot of Y forward of 59, lowest row': (1, [[60, -.49], [69, -.5]]), 'foot of Y forward of 59, edge': (-1, [[60, -.55], [69, -.57]]), 'foot of X, edge': (-1, [[31, -1.97], [38, -2.02], [48, -2.07], [51, -2.18], [69, -2.23]]), 'foot of W, top row': (1, [[52, -2.58], [69, -2.67]])}),
 'H1561': ('Titanic', (213.5, 219), {'pair at C, middle': (1, [[213.5, .2], [218, .17]]), 'foot of Y, edge': (-1, [[213.5, -1.], [217.5, -1.02]]), 'foot of X, edge': (-1, [[213.5, -2.28], [219, -2.33]])}),
 'H1560': ('Titanic', (232, 252), {'seam over C': (-1, [[232, .27], [241, .4], [252, .62]]), 'foot of X, edge': (-1, [[232, -2.2], [241, -2.02], [252, -1.7]])}),
}


def find(S, x, step, sign, h):
    kz = 200; g, ok, _ = S.flat(x - step / 2, x + step / 2, h - .35, h + .35, 60, kz)
    if ok.mean() < .97: return None
    m = np.median(g, 1); dz = h + .35 - np.arange(len(m)) / kz; c = sign * (gaussian_filter1d(m, .012 * kz) - gaussian_filter1d(m, .1 * kz)); n = np.median(np.abs(c)) + 1e-6
    P = [(abs(dz[i] - h), dz[i], c[i] / n) for i in range(3, len(c) - 3) if c[i] >= c[i - 1] and c[i] > c[i + 1] and c[i] > 1.2 * n and abs(dz[i] - h) < .07]
    return None if not P else (float(min(P)[1]), float(min(P)[2]))


if __name__ == '__main__':
    form, lines, out = sys.argv[1:4]; T = []
    for key, (ship, (a, b), R) in SEEN.items():
        S = rows.Side(form, lines, key); K = lights.camera(S, key); step = 1. if key == 'H1561' else 2.; K = [k for k in K if a - 12 < k[0] < b + 12 and abs(k[3]) < .25]
        def off(x, h):
            """Fit over the picture: a + b x + c h, the heights of the known lights being right.
            Beyond the last known light its value is held, never the slope, at .01 a metre more error."""
            A = np.array([k[:4] for k in K]); far = x - np.clip(x, A[:, 0].min(), A[:, 0].max()); x -= far; M = np.stack([np.ones(len(A)), (A[:, 0] - x) / 10, A[:, 1] - h], 1); w = np.exp(-((A[:, 0] - x) / 12) ** 2) + 1e-6; both = np.ptp(A[:, 1]) > 1.5; v = w.copy()
            for _ in range(10): s = np.linalg.solve(M.T @ (M * v[:, None]) + np.diag([1e-6, .05, .001 if both else 1e3]), M.T @ (v * A[:, 3])); e = A[:, 3] - M @ s; v = w / (1 + (e / .05) ** 2)
            return float(s[0]), float(np.hypot(np.sqrt((v * e ** 2).sum() / v.sum()), .01 * abs(far))), both
        print(f'\n{key} {ship}: {len(K)} known lights')
        for name, (sign, G) in R.items():
            G = np.array(G); L = []
            for x in np.arange(a + step / 2, b, step):
                if not G[0, 0] - .01 <= x <= G[-1, 0] + .01: continue
                h = float(np.interp(x, G[:, 0], G[:, 1])); q = find(S, x, step, sign, h)
                if q: o, e, both = off(x, h); L.append([round(float(x), 1), round(q[0] - o, 3), round(q[0], 3), round(float(np.hypot(e, .02 if both else .05)), 3)])
            if L: T.append(dict(row=name, photo=key, ship=ship, stations=L)); print(f'  {name:36s}', ' '.join(f'{p[0]:.0f}:{p[1]:+.2f}' for p in L), '| raw', ' '.join(f'{p[2]:+.2f}' for p in L[:: max(1, len(L) // 4)]), '| error', max(p[3] for p in L))
    json.dump(dict(about='Heights of the heavy rows over deck C (deckZ C at the side), metres. stations: [x, height, height before the camera was corrected, error]. Made by fresh/crew/tools/shell-levels.py; do not edit by hand.', rows=T), open(out, 'w'), indent=1)
