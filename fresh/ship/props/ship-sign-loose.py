# The loose brass letters of the landings, written to ship-sign-loose.json.
#
#   python fresh/ship/props/ship-sign-loose.py [picture.jpg]     with a picture: ours over the photograph
#
# C, D and E are traced from the letters raised from Titanic (titanic-references/found/signs/
# cdeck.jpg, at 1600 dots wide): the edge of the face, not of the side wall that shows beyond it;
# what the sea has eaten is drawn through. The panel was seen from below. Its uprights run
# together: the stem of D leans .123, that of E .037, so they meet 4,670 dots over the middle.
# Heads and feet of these two stems, with the shortening of that view, give the flat plate.
# A, B, K, M, O, P, R and T were not found. They are put together from the same parts: the
# stem of D, its bowl with the thick places turned to the left at the foot, the thin of E and
# its beaks, the pointed spurs at head and foot. They are inferred.
import json, math, sys
from pathlib import Path
import numpy as np
from shapely.geometry import LineString, Polygon, box
from shapely.ops import split, unary_union

HERE = Path(__file__).parent

# ------------------------------------------------------------------ the photograph
PHOTO = {
    'C': dict(out=[(456, 236), (425, 242), (398, 246), (360, 231), (300, 224), (250, 228), (200, 242), (150, 267), (100, 303), (60, 345), (30, 385), (8, 430), (-8, 490), (-14, 550), (-10, 610), (5, 655), (30, 688), (60, 702), (110, 707), (170, 703), (215, 696), (262, 684), (310, 666), (352, 648), (400, 622), (394, 585), (379, 553),
                   (340, 592), (300, 621), (250, 642), (200, 655), (150, 660), (105, 652), (74, 630), (58, 590), (52, 540), (55, 490), (70, 440), (98, 392), (140, 345), (190, 305), (240, 283), (300, 271), (350, 279), (400, 306), (432, 340), (450, 363), (460, 362)], hole=None, screws=[(413, 268), (38, 452), (340, 620)]),
    'D': dict(out=[(568, 276), (620, 268), (700, 264), (760, 270), (802, 288), (836, 318), (855, 355), (860, 402), (854, 450), (840, 500), (814, 545), (775, 582), (730, 601), (680, 610), (600, 614), (548, 618), (505, 636), (530, 612), (548, 588), (560, 550), (571, 500), (580, 450), (590, 375), (597, 310), (596, 291), (585, 279)],
              hole=[(648, 303), (700, 297), (745, 301), (778, 322), (795, 358), (799, 408), (792, 460), (774, 510), (744, 549), (700, 571), (640, 577), (613, 575), (622, 500), (636, 400)], screws=[(633, 293), (830, 421), (586, 585)]),
    'E': dict(out=[(981, 250), (1080, 240), (1198, 231), (1204, 262), (1208, 297), (1190, 284), (1165, 270), (1130, 264), (1050, 266), (1046, 300), (1044, 371), (1110, 369), (1168, 363), (1172, 382), (1172, 401), (1100, 402), (1040, 407), (1037, 470), (1034, 561), (1100, 563), (1150, 562), (1192, 552), (1236, 526), (1228, 553), (1212, 583), (1185, 591), (1100, 597), (1010, 600), (943, 607), (966, 586), (977, 555), (981, 450), (986, 350), (988, 290)], hole=None, screws=[(1023, 268), (1009, 572)]),
}
def flat():
    # Head and foot of the stems of D and E, and where they lie on the flat plate.
    P = [(601, 268), (988, 248), (557, 612), (976, 598)]; w, h = 403, 347 * 1.05; Q = [(0, h), (w, h), (0, 0), (w, 0)]; A = []
    for (x, y), (u, v) in zip(P, Q): A += [[x, y, 1, 0, 0, 0, -u * x, -u * y, -u], [0, 0, 0, x, y, 1, -v * x, -v * y, -v]]
    return np.linalg.svd(np.array(A, float))[2][-1].reshape(3, 3)
H = flat()
def lay(p): q = H @ np.array([p[0], p[1], 1.0]); return (q[0] / q[2], q[1] / q[2])

def smooth(ring, k=4, sharp=38):
    # Round between the points, but keep a corner that turns by more than `sharp` degrees.
    n = len(ring); out = []
    def turn(i): a, b, c = ring[i - 1], ring[i], ring[(i + 1) % n]; u = math.atan2(b[1] - a[1], b[0] - a[0]); v = math.atan2(c[1] - b[1], c[0] - b[0]); return abs((v - u + math.pi) % (2 * math.pi) - math.pi)
    corner = [turn(i) > math.radians(sharp) for i in range(n)]
    for i in range(n):
        p1, p2 = np.array(ring[i]), np.array(ring[(i + 1) % n]); m1 = (p2 - np.array(ring[i - 1])) / 2 if not corner[i] else (p2 - p1); m2 = (np.array(ring[(i + 2) % n]) - p1) / 2 if not corner[(i + 1) % n] else (p2 - p1)
        l = np.linalg.norm(p2 - p1); m1 = m1 * min(1, l / (np.linalg.norm(m1) + 1e-9)); m2 = m2 * min(1, l / (np.linalg.norm(m2) + 1e-9))
        for j in range(k): t = j / k; out.append(tuple((2 * t**3 - 3 * t**2 + 1) * p1 + (t**3 - 2 * t**2 + t) * m1 + (-2 * t**3 + 3 * t**2) * p2 + (t**3 - t**2) * m2))
    return out

shapes, screws, tall = {}, {}, {}
base = [lay(p)[1] for p in PHOTO['D']['out']]; CAP = max(lay((700, 264))[1], 0) - lay((620, 613))[1]
for c, L in PHOTO.items():
    o = [lay(p) for p in L['out']]; x0 = min(p[0] for p in o); ys = [p[1] for p in o]
    # The first C is a size larger than the rest of the line, about the same middle.
    foot, cap = (min(ys), max(ys) - min(ys)) if c == 'C' else (lay(L['out'][15 if c == 'D' else 27])[1], CAP); tall[c] = (max(ys) - min(ys)) / CAP
    k = 1.02 / cap if c == 'C' else 1 / cap; put = lambda p: ((p[0] - x0) * k, (p[1] - foot) * k - (.01 if c == 'C' else 0))
    shapes[c] = Polygon(smooth([put(p) for p in o]), [smooth([put(lay(p)) for p in L['hole']])] if L['hole'] else []).buffer(0); screws[c] = [put(lay(p)) for p in L['screws']]

# ------------------------------------------------------------------ the others, from the same parts
STEM, THIN, THICK, SPUR = .150, .088, .178, .085
def stem(x, y0=0, y1=1, w=STEM, spurs='hf', both=False):
    # A stem with pointed spurs: at the left as D and E have them, on both sides if nothing joins it there.
    p = [box(x, y0, x + w, y1)]
    for at, y, s in (('f', y0, 1), ('h', y1, -1)):
        if at not in spurs: continue
        for k in (-1, 1) if both else (-1,):
            e = x if k < 0 else x + w; p.append(Polygon([(e, y), (e + k * SPUR, y - s * .008), (e + k * SPUR * .55, y + s * .028), (e + k * SPUR * .2, y + s * .075), (e, y + s * .17)]))
    return unary_union(p)
def oval(x, y, rx, ry, thick=THICK, thin=THIN, lean=16):
    # Thick at the sides, thin at head and foot, the axis leaning to the left as in C and D.
    t = np.linspace(0, 2 * math.pi, 57)[:-1]; o = [(x + rx * math.cos(a), y + ry * math.sin(a)) for a in t]; q = math.radians(lean); i = []
    for a in t: i.append((x + rx * math.cos(a) - math.cos(a) * (thin + (thick - thin) * math.cos(a - q) ** 2), y + ry * math.sin(a) - math.sin(a) * (thin + (thick - thin) * math.cos(a - q) ** 2)))
    return Polygon(o, [i])
def bowl(x, y0, y1, r, thick=THICK * .93):
    # Half an oval on the right of a stem, with straight arms to it.
    c = x + r * .40; t = np.linspace(-math.pi / 2, math.pi / 2, 21)
    def half(rx, a, b): return Polygon([(x - .02, a), *[(c + rx * math.cos(q), (a + b) / 2 + (b - a) / 2 * math.sin(q)) for q in t], (x - .02, b)])
    return half(r * .60, y0, y1).difference(half(r * .60 - thick, y0 + THIN, y1 - THIN * .92))
def leg(x0, y0, x1, y1, w): d = np.array([x1 - x0, y1 - y0]) / math.hypot(x1 - x0, y1 - y0); n = np.array([-d[1], d[0]]) * w / 2; a, b = np.array([x0, y0]), np.array([x1, y1]); return Polygon([a + n, b + n, b - n, a - n])
band = box(-1, 0, 3, 1)
def spur(e, y, k, s): return Polygon([(e, y), (e + k * SPUR, y - s * .008), (e + k * SPUR * .55, y + s * .028), (e + k * SPUR * .2, y + s * .07), (e - k * .03, y + s * .13)])
x = SPUR
shapes['O'] = oval(.47, .5, .47, .512); screws['O'] = [(.075, .5), (.86, .5)]
shapes['P'] = unary_union([stem(x, both=False), spur(x + STEM, 0, 1, 1), bowl(x + STEM - .01, .43, 1, .43)]); screws['P'] = [(x + .075, .93), (x + .075, .08)]
shapes['B'] = unary_union([stem(x), bowl(x + STEM - .01, .475, 1, .37), bowl(x + STEM - .01, 0, .565, .45)]); screws['B'] = [(x + .075, .93), (x + .075, .08), (x + STEM + .35, .28)]
shapes['R'] = unary_union([stem(x), spur(x + STEM, 0, 1, 1), bowl(x + STEM - .01, .45, 1, .42), leg(x + STEM + .13, .50, x + STEM + .50, -.02, .155).intersection(band), spur(x + STEM + .56, 0, 1, 1)]); screws['R'] = [(x + .075, .93), (x + .075, .08), (x + STEM + .44, .08)]
shapes['K'] = unary_union([stem(x), spur(x + STEM, 0, 1, 1), spur(x + STEM, 1, 1, -1), leg(x + STEM - .02, .36, x + STEM + .43, 1.02, THIN).intersection(band), spur(x + STEM + .45, 1, 1, -1), spur(x + STEM + .39, 1, -1, -1), leg(x + STEM + .13, .58, x + STEM + .50, -.02, .160).intersection(band), spur(x + STEM + .56, 0, 1, 1)]); screws['K'] = [(x + .075, .93), (x + .075, .08), (x + STEM + .44, .08)]
shapes['A'] = unary_union([leg(.13, -.02, .46, 1.02, THIN).intersection(band), leg(.80, -.02, .45, 1.02, .160).intersection(band), box(.24, .29, .70, .29 + THIN * .9), spur(.09, 0, -1, 1), spur(.17, 0, 1, 1), spur(.72, 0, -1, 1), spur(.86, 0, 1, 1)]); screws['A'] = [(.79, .08), (.45, .90)]
shapes['M'] = unary_union([stem(x, w=THIN + .01, both=True), stem(x + .80, both=True, w=STEM), leg(x + .06, 1.0, x + .47, .02, .150).intersection(band), leg(x + .85, 1.0, x + .47, .02, THIN).intersection(band)]); screws['M'] = [(x + .05, .07), (x + .875, .07), (x + .875, .93)]
beak = lambda e, k: Polygon([(e - k * .02, 1), (e, 1.0), (e + k * .02, .80), (e - k * .045, .87), (e - k * .16, .905)])
shapes['T'] = unary_union([stem(.29, spurs='f', both=True), box(.02, 1 - THIN, .71, 1), beak(.70, 1), beak(.03, -1)]); screws['T'] = [(.365, .93), (.365, .08)]

# ------------------------------------------------------------------ written down: pieces without holes, and all edges
out = {'note': 'Made by ship-sign-loose.py. Height of D is 1, foot at 0. wide; face: outlines without holes that fill it; edge: every rim, the face on its left; screws. C, D, E: traced from the letters raised from Titanic. The others are inferred.', 'taller': round(tall['C'], 3), 'letters': {}}
for c, s in shapes.items():
    q = .003 if c in PHOTO else .030; s = s.buffer(q).buffer(-q).buffer(-.002).buffer(.002).simplify(.0026); s = max(s.geoms, key=lambda g: g.area) if s.geom_type != 'Polygon' else s; a = s.bounds[0]; r = lambda ring: [[round(p[0] - a, 4), round(p[1], 4)] for p in list(ring.coords)[:-1]]
    parts = [s]
    for i in s.interiors: m = Polygon(i).centroid.y; parts = [g for q in parts for g in split(q, LineString([(-1, m), (3, m)])).geoms]
    from shapely.geometry.polygon import orient
    o = orient(s); out['letters'][c] = {'wide': round(s.bounds[2] - a, 4), 'face': [r(orient(q).exterior) for q in parts], 'edge': [r(o.exterior), *[r(i) for i in o.interiors]], 'screws': [[round(x - a, 4), round(y, 4)] for x, y in screws[c]], 'from': 'photograph' if c in PHOTO else 'inferred'}
(HERE / 'ship-sign-loose.json').write_text(json.dumps(out, separators=(',', ':')), encoding='utf8')
print('the first C is', out['taller'], 'times as high;', {c: (q['wide'], sum(len(e) for e in q['edge'])) for c, q in out['letters'].items()})

if len(sys.argv) > 1:
    import cv2
    ph = cv2.imread('../titanic-references/found/signs/cdeck.jpg'); ph = cv2.resize(ph, None, fx=1600 / 1440, fy=1600 / 1440, interpolation=cv2.INTER_CUBIC); over = ph.copy()
    for L in PHOTO.values():
        for ring in filter(None, (L['out'], L['hole'])): cv2.polylines(over, [np.array(ring, int)], True, (255, 255, 0), 1, cv2.LINE_AA)
    # The photograph laid flat, and our letters of the same line under it.
    k = 1.0; S = np.array([[k, 0, 640], [0, -k, 500], [0, 0, 1]]); warp = cv2.warpPerspective(ph, S @ H, (1600, 640)); ours = np.full((640, 1600, 3), 40, np.uint8); x = 60
    for ch, big in (('C', out['taller']), (' ', 1), ('D', 1), ('E', 1), ('C', 1), ('K', 1)):
        if ch == ' ': x += 90; continue
        q = out['letters'][ch]; f = CAP * big; y = 500 + (f - CAP) / 2
        cv2.fillPoly(ours, [np.array([(x + a * f, y - b * f) for a, b in e], int) for e in q['edge']], (90, 160, 210), cv2.LINE_AA)
        x += q['wide'] * f + CAP * .3
    rest = np.full((640, 1600, 3), 40, np.uint8); x = 20
    for ch in 'ABKMOPRT':
        q = out['letters'][ch]; f = 200; cv2.fillPoly(rest, [np.array([(x + a * f, 420 - b * f) for a, b in e], int) for e in q['edge']], (90, 160, 210), cv2.LINE_AA); x += q['wide'] * f + 25
    cv2.imwrite(sys.argv[1], np.vstack([over, warp, ours, rest[150:460]]))
