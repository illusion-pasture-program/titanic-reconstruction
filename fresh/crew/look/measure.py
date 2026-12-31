"""What a picture measures, for film frames and for pictures of the ship alike.

Luma is that of the finished picture, 0 to 1, as it stands in the file (not
linear). Colours are CIE Lab (D65). `zones`: the mean colour of what is dark
(L under 22), middling (22 to 60) and light (over 60), and how much of the
picture each fills.
"""
import numpy as np
from scipy import ndimage

PCT = [1, 5, 10, 25, 50, 75, 90, 95, 99]


def lab(rgb):
    c = np.where(rgb <= .04045, rgb / 12.92, ((rgb + .055) / 1.055) ** 2.4)
    m = np.array([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]])
    x = c @ m.T / np.array([.95047, 1, 1.08883])
    f = np.where(x > .008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def luma(rgb):
    return rgb @ np.array([.2126, .7152, .0722])


def patch(rgb, box):
    """Mean colour of a box given as shares of the picture: x, y, w, h."""
    h, w = rgb.shape[:2]
    x, y, a, b = box
    q = rgb[int(y * h):max(int(y * h) + 1, int((y + b) * h)), int(x * w):max(int(x * w) + 1, int((x + a) * w))]
    m = np.median(q.reshape(-1, 3), 0)
    return {'rgb': [round(float(v) * 255) for v in m], 'lab': [round(float(v), 1) for v in lab(m[None])[0]]}


def zones(L):
    out = {}
    for name, lo, hi in (('dark', 0, 22), ('middle', 22, 60), ('light', 60, 101)):
        q = L[(L[:, 0] >= lo) & (L[:, 0] < hi)]
        out[name] = {'share': round(len(q) / len(L), 3), **({'L': 0, 'a': 0, 'b': 0, 'chroma': 0} if len(q) < 50 else
                     {'L': round(float(q[:, 0].mean()), 1), 'a': round(float(q[:, 1].mean()), 1), 'b': round(float(q[:, 2].mean()), 1),
                      'chroma': round(float(np.hypot(q[:, 1], q[:, 2]).mean()), 1)})}
    return out


def glow(Y):
    """Light round the lamps: how bright the ring at 1, 2, 4 and 8% of the
    picture's height lies over what is farther off, as a share of the lamp.
    Looks at round, very bright blobs only."""
    h = Y.shape[0]
    lit, n = ndimage.label(Y > .9)
    out = []
    for i, s in enumerate(ndimage.find_objects(lit), 1):
        a, b = s[0].stop - s[0].start, s[1].stop - s[1].start
        if not (.006 * h < a < .1 * h and .5 < a / b < 2) or (lit[s] == i).mean() < .55:
            continue
        cy, cx, r = (s[0].start + s[0].stop) / 2, (s[1].start + s[1].stop) / 2, max(a, b) / 2
        y, x = np.ogrid[:h, :Y.shape[1]]
        d = np.hypot(y - cy, x - cx) - r
        ring = lambda p, w: np.median(Y[(d > (p - w) * h) & (d < (p + w) * h)])
        far = ring(.13, .02)
        out.append([(ring(p, .004) - far) / max(.05, Y[lit == i].mean() - far) for p in (.01, .02, .04, .08)])
    return None if not out else {'lamps': len(out), 'at_1_2_4_8': [round(float(v), 3) for v in np.median(out, 0)]}


def grain(Y):
    """Noise left when the picture is smoothed, in the flattest tenth of its
    small squares, in steps of 255, by brightness."""
    r = Y - ndimage.gaussian_filter(Y, 1.6)
    k = 16
    h, w = (v // k * k for v in Y.shape)
    q = lambda m: m[:h, :w].reshape(h // k, k, w // k, k).transpose(0, 2, 1, 3).reshape(-1, k * k)
    s, m = q(r).std(1) * 255, q(Y).mean(1)
    out = {}
    for name, lo, hi in (('dark', .02, .2), ('middle', .2, .55), ('light', .55, .9)):
        v = s[(m > lo) & (m < hi)]
        out[name] = round(float(np.percentile(v, 10)), 2) if len(v) > 30 else None
    return out


def measure(rgb):
    """rgb: height x width x 3, 0 to 1."""
    Y = luma(rgb)
    small = rgb[::3, ::3].reshape(-1, 3)
    L = lab(small)
    C = np.hypot(L[:, 1], L[:, 2])
    hue = np.degrees(np.arctan2(L[:, 2], L[:, 1]))
    p = np.percentile(Y, PCT)
    white = small[(L[:, 0] > 72) & (L[:, 0] < 96) & (C < 22)]
    skin = L[(L[:, 0] > 35) & (L[:, 0] < 80) & (C > 14) & (C < 42) & (hue > 32) & (hue < 68)]
    lin = np.where(p <= .04045, p / 12.92, ((p + .055) / 1.055) ** 2.4)
    out = {
        'luma': {f'p{k}': round(float(v), 3) for k, v in zip(PCT, p)},
        'mean': round(float(Y.mean()), 3),
        # Lit against unlit, in stops of real light.
        'stops_90_10': round(float(np.log2(max(lin[6], 1e-5) / max(lin[2], 1e-4))), 2),
        'zones': zones(L),
        'chroma': round(float(C.mean()), 1),
        'grain': grain(Y),
        'glow': glow(Y),
    }
    # The brightest fifth by itself: where a lit room gleams or does not.
    top = L[L[:, 0] >= np.percentile(L[:, 0], 80)]
    out['bright'] = {'L': round(float(top[:, 0].mean()), 1), 'a': round(float(top[:, 1].mean()), 1), 'b': round(float(top[:, 2].mean()), 1), 'blown': round(float((Y > .92).mean()), 4)}
    # Wood by itself: what has the hue of oak and mahogany, and enough of it.
    wood = L[(L[:, 0] > 12) & (L[:, 0] < 78) & (C > 15) & (hue > 48) & (hue < 86)]
    if len(wood) > len(L) * .05:
        q = np.percentile(wood[:, 0], [25, 50, 75, 95])
        lit = wood[wood[:, 0] >= q[2]]
        out['wood'] = {'share': round(len(wood) / len(L), 3), 'L': [round(float(v), 1) for v in q], 'lab': [round(float(v), 1) for v in np.median(wood, 0)], 'lit': [round(float(v), 1) for v in np.median(lit, 0)]}
    if len(white) > len(L) * .004:
        out['whites'] = {'share': round(len(white) / len(L), 3), 'rgb': [round(float(v) * 255) for v in np.median(white, 0)], 'lab': [round(float(v), 1) for v in lab(np.median(white, 0)[None])[0]]}
    if len(skin) > len(L) * .01:
        out['skin'] = {'share': round(len(skin) / len(L), 3), 'lab': [round(float(v), 1) for v in np.median(skin, 0)]}
    return out


def together(list_):
    """One set of numbers for several pictures: the median of each number."""
    if not list_:
        return None
    if isinstance(list_[0], dict):
        keys = {k for m in list_ for k in m}
        return {k: together([m[k] for m in list_ if m.get(k) is not None]) for k in sorted(keys)}
    if isinstance(list_[0], list):
        return [together(list(v)) for v in zip(*list_)]
    return round(float(np.median(list_)), 3)
