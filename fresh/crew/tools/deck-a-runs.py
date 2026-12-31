# Runs along the deck overhead in st0399, from the two edges of their silhouette.
#   python fresh/crew/tools/deck-a-runs.py [cam:st0399e]
# A run parallel to the ship is seen between two planes through the eye. Their angles give the
# direction of its axis and radius / distance; that it hangs `gap` under the beams gives the rest.
# `flat` runs (the box) and thin ones are read on a given height instead.
import subprocess, sys, os, json
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); cam = sys.argv[1] if len(sys.argv) > 1 else 'cam:st0399e'
c = json.loads(subprocess.run([sys.executable, os.path.join(H, 'deck-a-read.py'), cam, 'pair'], capture_output=True, text=True).stdout)
M = json.load(open(os.path.join(H, '../../out/steel/model.json'))); FX = np.array([f['x'] for f in M['frames']]); ok = [i for i, v in enumerate(M['z']['A']) if v is not None]
ZA = lambda x: float(np.interp(x, FX[ok], [M['z']['A'][i] for i in ok]))
e, f, u = (np.array(c[k], float) for k in ('eye', 'forward', 'up')); r = np.cross(f, u); F = c['focal']; C = np.array(c['size']) / 2
eh = e[2] - ZA(e[0]); BEAM = 2.785      # lower edge of the beams, read near the camera
def angle(p):
    g = f + r * (p[0] - C[0]) / F - u * (p[1] - C[1]) / F; s = (ZA(e[0] - 20) - ZA(e[0])) / -20      # the sheer
    return np.arctan2(g[1], g[2] - s * g[0])
def solve(a, b, gap):      # edges a, b -> y, h, r
    t, d = (a + b) / 2, abs(a - b) / 2; top = BEAM - eh - gap      # D cos t + r = top, r = D sin d
    D = top / (np.cos(t) + np.sin(d)); return e[1] + D * np.sin(t), eh + D * np.cos(t), D * np.sin(d)
print('eye over A', round(eh, 3), 'y', e[1].round(3))
PIPES = {'big, inboard of the box': [((700.5, 552), (776.5, 552)), ((757.8, 681), (821, 681)), ((541, 300), (683, 300))],
         ' its collar': [((697.6, 606), (814.6, 612))],
         'small, inboard': [((560, 517), (603, 517)), ((630, 624), (667.5, 624))],
         'outboard': [((1123, 568.6), (1178, 568.6)), ((1079, 694), (1122, 694)), ((1229, 250), (1333, 250))],
         ' its collar': [((1140, 505), (1223, 505))]}
for n, L in PIPES.items():
    for gap in (.02, .06):
        print(f'{n:>26} gap {gap}: ' + '   '.join('y %.3f h %.3f d %.3f' % (y, h, 2 * q) for y, h, q in (solve(angle(a), angle(b), gap) for a, b in L)))
for n, h, L in [('thin pale run by the house', BEAM - .03, [(0, 240), (200, 393), (384, 548)]), ('dark run with clips', BEAM - .03, [(80, 244), (216, 360), (412, 536), (540, 650)]), ('box, edges of the side strip', BEAM, [(855, 400), (868, 400)]), ('box, low', BEAM - .17, [(760, 400), (868, 400), (625, 0), (805, 0)])]:
    print(f'{n:>26} at h {h:.3f}: y ' + ' '.join('%.3f' % (e[1] + (h - eh) * np.tan(angle(p))) for p in L))
