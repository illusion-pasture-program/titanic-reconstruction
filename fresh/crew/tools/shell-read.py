"""Seams and butts of the shell, read from photographs laid flat.

  python fresh/crew/tools/shell-read.py <folder of photo.json> <form.json> <readings.json>

Every reading was first made by eye on the flattened picture (the numbers below
are pixels of that picture: u across, v0 and v1 the upper and lower end). The
script then looks within a third of a metre for the sharpest upright edge, or for
a seam the darkest level line, and gives `strength`: how many times the edge
stands above the common noise of the same strip of plate. Nothing is moved to
suit a frame, a plate length or another photograph.
"""
import importlib.util, json, os, sys
import numpy as np
from scipy.ndimage import gaussian_filter1d
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('cam', os.path.join(here, 'shell-cam.py')); cam = importlib.util.module_from_spec(spec); spec.loader.exec_module(cam)

# Lower edges of the outer strakes: first guess, both sides, from the flattened pictures.
LOW = {
    'Y': [(258, 23.6), (250, 22.95), (240, 22.35), (230, 21.8), (216, 21.2), (200, 20.6), (180, 20.0), (160, 19.55), (130, 19.3), (90, 19.3), (70, 19.5), (50, 19.45), (30, 19.6), (15, 20.0), (0, 20.4)],
    'X': [(258, 21.15), (250, 20.4), (240, 19.95), (222, 19.1), (212, 18.8), (200, 18.5), (175, 18.0), (150, 17.7), (110, 17.6), (90, 17.6), (75, 17.7), (60, 17.75), (45, 17.9), (34, 18.0), (24, 18.25), (14, 18.6)],
    'V': [(258, 18.75), (250, 18.1), (240, 17.55), (225, 16.7), (214, 16.4), (200, 16.2), (180, 15.7), (150, 15.3), (120, 15.2), (90, 15.15), (60, 15.2), (45, 15.35), (33, 15.6), (18, 15.8), (5, 16.5)],
    'T': [(258, 15.6), (250, 15.1), (240, 14.6), (225, 13.95), (214, 13.5), (200, 13.4), (175, 12.8), (150, 12.35), (120, 12.25), (90, 12.2), (60, 12.2), (45, 12.5), (34, 12.93), (20, 13.3), (9, 13.9), (1, 14.35)],
    'R': [(258, 12.75), (250, 12.25), (240, 11.75), (225, 11.1), (214, 10.65), (200, 10.5), (170, 9.9), (150, 9.5), (120, 9.4), (90, 9.35), (60, 9.3), (50, 9.6), (34, 10.3), (20, 10.9), (8, 11.4), (1, 11.9)],
    'P': [(258, 10.2), (250, 9.75), (240, 9.2), (225, 8.55), (214, 8.15), (200, 7.9), (170, 7.3), (145, 6.95), (110, 6.85), (85, 6.8), (60, 6.9), (44, 7.35), (34, 7.6), (20, 8.3), (12, 9.1), (5, 9.5)],
    'M': [(257, 7.7), (250, 7.2), (238, 6.65), (225, 6.0), (217, 5.7), (200, 5.2), (170, 4.5), (145, 4.0), (110, 3.87), (85, 3.87), (60, 4.2), (44, 4.8), (33, 5.2), (20, 6.1), (11, 6.7), (5, 7.1)],
    'K': [(256, 5.2), (250, 4.8), (242, 4.35), (230, 3.9)],
}
# Height of the outer plate above its lower edge: bow (H1561), midships and aft (Shipbuilder Fig. 14).
TALL = {'Y': (1.2, 1.7), 'X': (1.6, 1.85), 'V': (1.5, 1.8), 'T': (1.95, 2.0), 'R': (1.8, 1.4), 'P': (1.55, 1.55), 'M': (1.75, 1.6), 'K': (1.2, 1.1)}
ORDER = ['Z', 'Y', 'X', 'W', 'V', 'U', 'T', 'S', 'R', 'Q', 'P', 'N', 'M', 'L', 'K']
UNDER = {'Y': 'X', 'X': 'W', 'V': 'U', 'T': 'S', 'R': 'Q', 'P': 'N', 'M': 'L', 'K': 'J'}
def low(k, x): a = sorted(LOW[k]); return float(np.interp(x, [p[0] for p in a], [p[1] for p in a]))
def tall(k, x): return float(np.interp(x, [205, 235], TALL[k][::-1]))
def name(x, z, foot=None):
    """The strake of a butt at height z whose lower end is at `foot`. The butt of an
    outer plate begins at that plate's lower edge; one that begins higher belongs
    to the inner strake above it."""
    prev = None
    for k in LOW:
        if k == 'K' and x < 228: continue
        if z >= low(k, x) - .05:
            outer = z <= low(k, x) + tall(k, x) + .15 and (foot is None or foot < low(k, x) + .6)
            return k if outer else (UNDER[prev] if prev else 'Z')
        prev = k
    return UNDER[prev]

# photo: (photo.json, how the flat picture was cut: x0, x1, z1, px per metre), butts [u, v0, v1], seams [strake, x from, x to]
R = {
 'H1561': dict(cut=(238, 259.5, 26, 80), butts=[(392, 135, 225), (826, 345, 455), (968, 510, 650), (1218, 482, 518), (1605, 545, 675), (243, 600, 680), (773, 635, 712), (1380, 675, 750), (633, 715, 855), (1165, 745, 895), (480, 865, 955), (1008, 885, 975), (1652, 920, 1012), (292, 950, 1070), (818, 978, 1100), (1430, 1012, 1132), (578, 1092, 1170), (1093, 1120, 1190), (385, 1170, 1280), (911, 1195, 1305), (677, 1300, 1370), (1258, 1330, 1405), (487, 1360, 1485), (352, 1480, 1575), (862, 1512, 1605), (583, 1600, 1685), (1191, 1635, 1715), (393, 1675, 1750), (1000, 1712, 1785)],
     seams=[('Y', 240, 251.8), ('X', 226, 251.8), ('V', 214, 258), ('T', 213, 258), ('R', 212, 257), ('P', 215, 257), ('M', 219, 256), ('K', 243, 256)]),
 'H1561b': dict(of='H1561', cut=(208, 241, 26, 50), butts=[(212, 485, 580), (107, 575, 635), (166, 720, 765), (1085, 890, 935), (1310, 632, 685)], seams=[]),
 'H1560': dict(cut=(228, 259.5, 26, 56), butts=[(1012, 255, 335), (680, 355, 445), (168, 415, 470), (540, 430, 480), (440, 490, 595), (698, 618, 680), (1140, 642, 700), (200, 655, 730), (565, 675, 755), (985, 705, 780), (1575, 668, 718), (630, 850, 900), (470, 900, 950), (728, 970, 1040), (340, 945, 1020), (248, 1025, 1088), (600, 1048, 1110), (405, 1105, 1155), (822, 1128, 1188), (270, 1160, 1205), (692, 1183, 1235), (1597, 1012, 1100), (1420, 1122, 1155), (1313, 950, 995), (1475, 890, 930)],
     seams=[('Y', 233, 251.8), ('X', 232, 251.8), ('V', 231, 258), ('T', 230, 258), ('R', 229, 257), ('P', 229, 257), ('M', 228.5, 256), ('K', 245, 256)]),
 'H1569': dict(cut=(200, 259.5, 26, 32), butts=[(160, 470, 502), (205, 533, 590), (283, 508, 540), (378, 482, 512), (524, 522, 555), (150, 582, 622), (362, 592, 635), (183, 290, 325), (197, 340, 370), (410, 347, 385)],
     seams=[('V', 180, 257), ('T', 90, 257), ('R', 90, 256), ('P', 90, 256), ('X', 90, 190), ('V', 90, 180), ('M', 220, 255)]),
 'H1559': dict(cut=(0, 34, 24, 56), butts=[(80, 368, 465), (1003, 392, 458), (1175, 352, 385), (920, 342, 392), (218, 505, 618), (650, 518, 600), (1088, 502, 575), (795, 462, 506), (372, 472, 515), (462, 612, 660), (312, 688, 765), (737, 672, 745), (1168, 642, 716), (1562, 622, 688), (598, 757, 812), (868, 797, 870), (1251, 772, 846), (1035, 737, 785), (1672, 752, 810), (403, 827, 903), (1083, 852, 905), (155, 792, 830), (1600, 877, 943), (684, 890, 940), (815, 937, 1008), (1160, 908, 983), (250, 917, 963), (482, 957, 1030), (85, 982, 1058), (1524, 957, 1013), (1267, 292, 320), (1155, 182, 218), (1060, 272, 303), (1484, 832, 885)],
     seams=[('T', 1.5, 100), ('P', 4, 36), ('V', 20, 80), ('X', 20, 50), ('R', 2, 12), ('M', 4.5, 11)]),
 'H1559b': dict(of='H1559', cut=(36, 72, 24, 52), butts=[(563, 372, 456), (921, 362, 448), (1217, 362, 443), (1612, 350, 430), (1430, 247, 313), (1036, 242, 326), (485, 232, 333), (1085, 142, 188), (1262, 142, 198), (1557, 142, 193), (405, 172, 238), (1063, 462, 500)],
     straps=[(651, 197, 270), (676, 327, 366), (1130, 312, 353), (1528, 314, 346), (1685, 195, 235)], seams=[]),
 'st0406': dict(cut=(150, 178, 23, 66), butts=[(35, 240, 350), (540, 222, 340), (950, 215, 335), (1627, 195, 318), (1145, 10, 122), (485, 10, 138), (685, 400, 495), (1165, 400, 480)], straps=[(430, 150, 195), (907, 140, 190)],
     seams=[('X', 146, 176), ('V', 150, 176), ('T', 160, 174)]),
 'H1501': dict(cut=(130, 166, 24, 50), butts=[(1408, 237, 313), (985, 242, 318), (452, 230, 322), (955, 75, 145), (1045, 72, 140), (640, 75, 145), (1185, 502, 575)], straps=[(412, 165, 205), (868, 165, 205), (1320, 165, 200)],
     seams=[('X', 134, 161), ('V', 134, 161), ('T', 134, 161)]),
 'H1502': dict(cut=(176, 201, 24.5, 74), butts=[(745, 303, 436), (1218, 310, 445)], straps=[(182, 198, 300), (313, 212, 313), (865, 203, 322), (1000, 218, 318), (1405, 228, 332), (1533, 222, 322)],
     seams=[('X', 178, 199), ('V', 178, 198), ('T', 184, 199), ('R', 184, 196)]),
}

def edges(g, k):
    """Strength of an upright edge at each column of a strip, and its sign."""
    m = np.nanmean(g - np.nanmean(g, axis=1, keepdims=True), axis=0); m = np.where(np.isfinite(m), m, np.nanmean(m))
    s = max(1., .035 * k); d = gaussian_filter1d(m, s, order=1); l = -gaussian_filter1d(m, s, order=2) * s; e = np.maximum(np.abs(d), np.abs(l)); return e / (np.median(e) + 1e-9)

if __name__ == '__main__':
    folder, ff, out = sys.argv[1:4]; form = cam.Form(ff); butts, seams = [], []
    for key, r in R.items():
        of = r.get('of', key); job = json.load(open(os.path.join(folder, of.lower() + '.json'))); q = np.array(job['camera']); s = job['side']; x0, x1, z1, k = r['cut']; port = s > 0
        X = lambda u: x1 - u / k if port else x0 + u / k
        for kind in ('butts', 'straps'):
            for u, v0, v1 in r.get(kind, []):
                x, za, zb = X(u), z1 - v1 / k, z1 - v0 / k; h = zb - za; K = max(k, 40)
                g = cam.flat(job, form, q, x - 3, x + 3, za + .12 * h, zb - .12 * h, K); e = edges(g, K); xs = np.arange(len(e)) / K + x - 3
                if port: xs = xs[::-1]; xs = np.arange(x - 3, x + 3, 1 / K)[::-1][:len(e)]
                near = np.abs(xs - x) < .33; i = np.argmax(np.where(near, e, 0)); butts.append(dict(photo=of, ship=job['ship'], side='port' if port else 'starboard', kind='butt' if kind == 'butts' else 'strap end', strake=name(x, (za + zb) / 2, za if kind == 'butts' else None), x=round(float(xs[i]), 2), x_eye=round(float(x), 2), z=[round(za, 2), round(zb, 2)], strength=round(float(e[i]), 1)))
        for n, a, b in r['seams']:
            pts = []; W = 3.
            for x in np.arange(a, b + .01, 3.):
                z = low(n, x); K = max(k, 40); g = cam.flat(job, form, q, x - W / 2, x + W / 2, z - 1.2, z + 1.2, K); zs = np.arange(z + 1.2, z - 1.2, -1 / K)[:g.shape[0]]
                if not np.isfinite(g).mean() > .9: continue
                # a seam may slope: try some slopes and keep the sharpest
                best = (0, z); U = (np.arange(g.shape[1]) / K - W / 2) * (-1 if port else 1)
                for t in np.linspace(-.06, .1, 9):
                    c = np.stack([np.interp(zs[::-1] + t * U[j], zs[::-1], np.nan_to_num(g[:, j], nan=np.nanmean(g))[::-1]) for j in range(0, g.shape[1], 2)], 1).mean(1)
                    d = np.maximum(gaussian_filter1d(c, .03 * K, order=2), 0); d = d / (np.median(np.abs(d)) + np.std(c) * .02 + 1e-9); d = np.where(np.abs(zs[::-1] - z) < .45, d, 0); i = np.argmax(d)
                    if d[i] > best[0]: best = (d[i], zs[::-1][i])
                pts.append([round(float(x), 1), round(float(best[1]), 2), round(float(best[0]), 1)])
            seams.append(dict(photo=of, ship=job['ship'], side='port' if port else 'starboard', strake=n, points=pts))
    json.dump(dict(butts=butts, seams=seams), open(out, 'w'), indent=0)
    for b in sorted(butts, key=lambda b: (b['kind'], b['ship'], b['side'], ORDER.index(b['strake']) if b['strake'] in ORDER else -1, b['x'])): print(b['kind'][:5], b['ship'][:1], b['side'][:1], b['strake'], b['x'], b['x_eye'], b['z'], b['strength'], b['photo'])
    for t in seams: print(t['photo'], t['strake'], ' '.join(f"{p[0]:.0f}:{p[1]}({p[2]:.0f})" for p in t['points']))
