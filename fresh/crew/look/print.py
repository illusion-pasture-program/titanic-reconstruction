"""The print of post.wgsl (printed(), without grain) on the pictures of raw.mjs.

    python fresh/crew/look/print.py            wood before and after the wood's own curve, beside
                                               the film's, and what else moved; sheet in
                                               fresh/out/stage3/look-wood.jpg

`was` is the print without the wood's own curve, `now` with it. Keep in step with post.wgsl
and card.mjs; the test compares those two.
"""
import json
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from wood import lab

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
RAW = os.path.join(ROOT, 'fresh/out/look/raw')
LUMA = np.array([.2126, .7152, .0722])
A = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]])
B = np.array([[.2104542553, .793617785, -.0040720468], [1.9779984951, -2.428592205, .4505937099], [.0259040371, .7827717662, -.808675766]])
C = np.array([[4.0767416621, -3.3077115913, .2309699292], [-1.2684380046, 2.6097574011, -.3413193965], [-.0041960863, -.7034186147, 1.707614701]])


def smooth(a, b, v):
    k = np.clip((v - a) / (b - a), 0, 1)
    return k * k * (3 - 2 * k)


def bent(x, m):
    p, s = m['pivot'], m['slope']
    x = np.clip(x, 0, 1)
    return m['black'] + np.where(x < p, p * (x / p) ** s, 1 - (1 - p) * ((1 - x) / (1 - p)) ** s) * (m['white'] - m['black'])


def warmth(x, m):
    """How far a tone keeps its proportions instead of being bent colour by colour."""
    return .75 * smooth(1.3, 2, x[..., 0] / np.maximum(x[..., 2], 1e-4)) * smooth(2.2, 2.35, m['slope'])


def printed(x, m, wood=None):
    y0 = np.maximum(x @ LUMA, 1e-4)[..., None]
    k = warmth(x, m)[..., None]
    c = bent(x, m) * (1 - k) + np.clip(x * (bent(y0, m) / y0), 0, 1) * k
    q = np.cbrt(c ** 2.2 @ A.T) @ B.T
    L, a, b = q[..., 0], q[..., 1], q[..., 2]
    hi, lo = smooth(.48, .8, L), 1 - smooth(.16, .42, L)
    t = [np.array(m['dark'])[i] * lo + np.array(m['light'])[i] * hi + np.array(m['mid'])[i] * (1 - lo - hi) for i in range(3)]
    ch = np.hypot(a, b)
    pure = np.where(a < 0, 0, smooth(.13, .19, ch) * (1 - smooth(.62, .95, b / np.maximum(a, 1e-4))))
    w = np.radians(m['turn']) * smooth(.03, .09, ch) * (1 - pure)
    a, b = a * np.cos(w) - b * np.sin(w), a * np.sin(w) + b * np.cos(w)
    if wood:
        r = x[..., 0] / np.maximum(x[..., 1], 1e-3)
        L, a, b = wood(L, a, b, t[2], smooth(1.85, 2, r), smooth(3.2, 4.4, r), m)
    s = smooth(0, .22, L) / 300
    a, b = a * t[2] + t[0] * s, b * t[2] + t[1] * s
    l = np.stack([L + .3963377774 * a + .2158037573 * b, L - .1055613458 * a - .0638541728 * b, L - .0894841775 * a - 1.291485548 * b], -1) ** 3
    return np.clip(l @ C.T, 0, 1) ** (1 / 2.2)


KNEE, TOP, HONEY, DEEP = .08, .1, .22, .16
BAND = (.85, 1.3)


def wood(L, a, b, kept, red, signal, m):
    """Red-brown wood in lamplight: what goes beyond the film's strongest wood is held back, and turns to honey."""
    ch = np.hypot(a, b) * kept
    here = smooth(3.2, 3.9, m['turn']) * (1 - signal) * np.maximum(1 - smooth(*BAND, b / np.maximum(a, 1e-4)), red) * (a > 0)
    over = np.maximum(ch - KNEE, 0) * here
    k = 1 - (over - (TOP - KNEE) * (1 - np.exp(-over / (TOP - KNEE)))) / np.maximum(ch, 1e-5)
    much = smooth(0, .3, 1 - k)
    w = HONEY * much
    return L * (1 - DEEP * much),(a * np.cos(w) - b * np.sin(w)) * k, (a * np.sin(w) + b * np.cos(w)) * k


# picture, what, box in thousandths
PATCH = [
    ('table', 'WOOD table top, left', (432, 475, 42, 45)), ('table', 'WOOD table top, right', (508, 480, 30, 45)), ('table', 'WOOD shelf', (475, 715, 35, 25)),
    ('b58', 'WOOD washstand', (735, 640, 40, 150)), ('second', 'WOOD flap', (365, 668, 80, 30)), ('second', 'WOOD drawers', (385, 830, 100, 60)), ('second', 'WOOD berth board', (30, 430, 250, 120)),
    ('beam', 'WOOD beam line, middle', (160, 597.3, 170, 1)), ('beam', 'WOOD beam line, foot', (160, 599.5, 170, 1.4)), ('beam-night', 'WOOD pilaster, lit', (455, 700, 35, 200)), ('beam-night', 'WOOD beam face', (100, 380, 60, 25)),
    ('bay', 'WOOD panel by lamp', (15, 420, 150, 180)), ('smoking', 'WOOD wall', (330, 420, 120, 60)), ('cabin-a', 'WOOD bed end', (460, 720, 60, 40)),
    ('stairs', 'oak column', (268, 330, 14, 250)), ('stairs', 'oak wall', (140, 440, 60, 90)), ('stairs-day', 'oak column', (268, 330, 14, 250)),
    ('table', 'wall', (580, 60, 150, 150)), ('table', 'silk', (135, 60, 70, 200)), ('table', 'brass', (496, 487, 8, 12)), ('b58', 'wall', (430, 330, 40, 60)), ('b58', 'gilt', (740, 340, 20, 30)),
    ('smoking', 'ceiling', (560, 60, 60, 50)), ('smoking', 'chair', (470, 780, 90, 90)), ('smoking', 'floor', (330, 850, 90, 60)), ('bay', 'brass', (30, 370, 40, 15)),
    ('second', 'wall', (560, 380, 60, 200)), ('second', 'skin-like: basin rim', (460, 640, 40, 10)), ('cabin-a', 'red leather', (260, 640, 120, 60)), ('saloon', 'wall', (480, 300, 60, 60)),
    ('stokehold', 'fire on iron', (240, 560, 110, 60)), ('stokehold', 'pipe', (222, 300, 8, 130)), ('boiler-room-6', 'copper', (185, 60, 15, 150)), ('boiler-room-6', 'plate', (850, 480, 80, 100)), ('crew', 'wall', (150, 400, 60, 100)),
    ('boatdeck', 'deck', (300, 750, 300, 150)),
]


def cut(a, b):
    H, W = a.shape[:2]
    x, y, w, h = b
    return a[int(y * H / 1000):max(int((y + h) * H / 1000), int(y * H / 1000) + 2), int(x * W / 1000):max(int((x + w) * W / 1000), int(x * W / 1000) + 2)].reshape(-1, 3)


def say(p):
    m = np.median(p, 0)
    q = lab(m[None])[0]
    r = m * 255
    return 'L %3.0f C %3.0f h %3.0f  %3.0f %3.0f %3.0f  R/G %.2f' % (q[0], np.hypot(q[1], q[2]), np.degrees(np.arctan2(q[2], q[1])), *r, r[0] / max(r[1], 1))


def main():
    moods = json.load(open(os.path.join(RAW, 'moods.json')))
    raw = {k: np.asarray(Image.open(os.path.join(RAW, k + '.png')).convert('RGB'), np.float64) / 255 for k in moods}
    was = {k: printed(v, moods[k]) for k, v in raw.items()}
    now = {k: printed(v, moods[k], wood) for k, v in raw.items()}
    for k, what, box in PATCH:
        if k in raw:
            r = np.median(cut(raw[k], box), 0)
            print(f'{k:13} {what:22} raw {r[0]:.2f} {r[1]:.2f} {r[2]:.2f} r/g {r[0] / r[1]:.2f} b/g {r[2] / r[1]:.2f} | was {say(cut(was[k], box))} | now {say(cut(now[k], box))}')
    print('\nshare of each picture that moved by more than 4 of 255, and the mean move')
    for k in raw:
        d = np.abs(now[k] - was[k]).max(-1) * 255
        print(f'{k:14} {(d > 4).mean() * 100:5.1f} %  {np.abs(now[k] - was[k]).mean() * 255:5.2f}')
    show = [k for k in ('table', 'beam', 'beam-night', 'bay', 'second', 'smoking', 'b58', 'stairs') if k in raw]
    W, H, T = 640, 360, 24
    s = Image.new('RGB', (W * 4, (H + T) * -(-len(show) // 2)))
    d, font = ImageDraw.Draw(s), ImageFont.truetype('arial.ttf', 17)
    for i, k in enumerate(show):
        for j, (n, p) in enumerate((('before', was), ('after', now))):
            x, y = W * (i % 2 * 2 + j), (H + T) * (i // 2)
            s.paste(Image.fromarray((p[k] * 255 + .5).astype('uint8')).resize((W, H), Image.LANCZOS), (x, y + T))
            d.text((x + 6, y + 2), f'{k}, {n}', font=font, fill=(235, 235, 235))
    s.save(os.path.join(ROOT, 'fresh/out/stage3/look-wood.jpg'), quality=91)


if __name__ == '__main__':
    main()
