# Section of one beam, rivets and plate seams, by a camera already found by steel-cam.py.
#   python fresh/crew/tools/steel-beam.py <shot.json>      reads its "section" block
# section: [{k: which beam of the row, u, top, lip, heel}]   top: front edge of the upper flange; lip: front
#   edge of the lower flange; heel: under edge of the web. All pixels v at one u.
# rivets: [{k, px: [[u, v], ...]}] one row in the upper flange.  seams: {name: [[u, v], ...]} on the plating.
import importlib.util, json, os, sys, numpy as np
here = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('cam', os.path.join(here, 'steel-cam.py')); cam = importlib.util.module_from_spec(sp); sp.loader.exec_module(cam)
s = cam.Shot(sys.argv[1]); c = json.load(open(sys.argv[1].replace('.json', '.cam.json'))); q = np.array(c['q']); s.names = c['names']
s.cov = np.zeros((len(q), len(q)))
name, r = next(iter(s.c['beams'].items())); (p, se, off), _ = s.row(q, r); sgn = np.sign(s.cam(q)[0][0]); deck = r['deck']
print('row', name, 'first web', p[0].round(3), 'depth from the walking surface', p[1].round(3), '+-', se[1].round(3))
tops = []
for b in s.c.get('section', []):
    x = p[0] + sgn * .9144 * b['k'] - sgn * .0; out = []
    for flange in (.076, .089, .102):
        xf = x - sgn * flange; z = lambda v, X: s.onplane(q, b['u'], v, 'x', X)[2] - cam.Z(deck, X)
        out.append(f"flange {flange}: top {z(b['top'], xf):.3f} lip {z(b['lip'], xf):.3f} deep {z(b['top'], xf) - z(b['lip'], xf):.3f}")
    h = s.onplane(q, b['u'], b['heel'], 'x', x)[2] - cam.Z(deck, x); l = s.onplane(q, b['u'], b['lip'], 'z', (deck, h))[0]
    print('beam', b['k'], 'x', round(x, 2), '|', ' | '.join(out), '| heel', round(h, 3), 'breadth of lower flange', round(abs(l - s.onplane(q, b['u'], b['heel'], 'z', (deck, h))[0]), 3)); tops.append(s.onplane(q, b['u'], b['top'], 'x', x - sgn * .089)[2] - cam.Z(deck, x))
under = float(np.mean(tops)) if tops else -.1
print('plating under', round(under, 3))
for b in s.c.get('rivets', []):
    y = np.array([s.onplane(q, u, v, 'z', (deck, under))[1] for u, v in b['px']]); d = np.diff(y)
    print('rivets of beam', b['k'], 'pitch', np.abs(d).round(3), 'mean', round(float(np.abs(d).mean()), 4), 'sd', round(float(d.std()), 4))
for n, px in s.c.get('seams', {}).items():
    P = np.array([s.onplane(q, u, v, 'z', (deck, under)) for u, v in px]); print('seam', n, 'y', P[:, 1].round(2), 'x', P[:, 0].round(2))
for n, a in s.c.get('spans', {}).items():      # [plane, at, [u,v], [u,v]]
    A, B = (s.onplane(q, *uv, a[0], tuple(a[1]) if isinstance(a[1], list) else a[1]) for uv in a[2:4]); print('span', n, 'dx dy dz', (B - A).round(3), 'from', A.round(2))
