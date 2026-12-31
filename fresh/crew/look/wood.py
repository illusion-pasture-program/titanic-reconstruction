"""Dark polished wood under lamps: the film's, and ours beside it.

    python fresh/crew/look/wood.py                      the film alone: table and fresh/out/look/wood-film.jpg
    python fresh/crew/look/wood.py <picture> x,y,w,h …  a patch of a picture of ours, in the same terms

Patches are chosen by hand on wood only (no gilt, no skin), as shares of the picture. Each is cut
into steps of lightness, since what is asked is how strong the colour is at a given brightness:
C is chroma and h the hue in Lab (40 red-brown, 60 honey, 80 yellow), R/G and B/G are of the
values as they stand in the file. Nothing here goes into the ship.
"""
import sys

import numpy as np
from PIL import Image, ImageDraw

from study import frame, OUT

# scene, time, patches (x, y, w, h in thousandths of width and height)
FILM = [
    ('suite', '1:23:41.5', [(350, 790, 220, 40), (500, 760, 60, 30), (350, 930, 200, 40)]),      # mantel, its shine and its front
    ('suite', '1:24:54', [(238, 630, 90, 22), (800, 868, 70, 25), (452, 60, 12, 300), (555, 60, 10, 300)]),  # table, sofa, door by the lamps
    ('suite', '1:25:14.5', [(520, 110, 22, 230), (562, 120, 34, 230)]),                          # panel under the lamp
    ('suite', '1:45:18.5', [(38, 250, 90, 190), (155, 30, 28, 300), (440, 50, 130, 400)]),
    ('suite', '1:48:20', [(183, 60, 14, 620), (205, 80, 16, 600), (240, 120, 70, 30)]),          # pilaster by the bracket, door
    ('suite', '0:45:26.5', [(400, 662, 100, 18)]),                                               # rail beside the table lamp
    ('smoking', '2:28:20', [(530, 60, 130, 380), (430, 560, 180, 60)]),
    ('smoking', '2:28:32', [(330, 100, 60, 500)]),
    ('smoking', '2:28:10.3', [(610, 100, 25, 500), (850, 520, 100, 60)]),
    ('smoking', '2:31:09.2', [(770, 60, 100, 80), (345, 200, 60, 350)]),
    ('stairs', '0:57:27.5', [(310, 60, 160, 700)]),  # the dark bronze-brown figure, polished
    ('stairs', '0:58:12.5', [(700, 200, 180, 500), (180, 70, 30, 700)]),
    ('stairs', '0:58:58.5', [(500, 50, 60, 700)]),
    ('stairs', '1:50:59.5', [(480, 100, 130, 750)]),
]
STEPS = [(4, 12), (12, 20), (20, 28), (28, 36), (36, 46), (46, 58), (58, 75)]


def lab(rgb):
    c = np.where(rgb <= .04045, rgb / 12.92, ((rgb + .055) / 1.055) ** 2.4) @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]]) / [.95047, 1, 1.08883]
    f = np.where(c > .008856, np.cbrt(c), 7.787 * c + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def table(name, px):
    """px: n x 3, 0 to 1."""
    q = lab(px)
    C, h = np.hypot(q[:, 1], q[:, 2]), np.degrees(np.arctan2(q[:, 2], q[:, 1]))
    for lo, hi in STEPS:
        m = (q[:, 0] >= lo) & (q[:, 0] < hi)
        if m.sum() < max(60, len(px) * .004):
            continue
        r = np.median(px[m], 0) * 255
        print(f'{name:10} L {lo:2}-{hi:2} {m.mean() * 100:5.1f} %  C {np.median(C[m]):5.1f}  p95 {np.percentile(C[m], 95):5.1f}  h {np.median(h[m]):5.1f}  rgb {r[0]:3.0f} {r[1]:3.0f} {r[2]:3.0f}  R/G {r[0] / max(r[1], 1):4.2f}  B/G {r[2] / max(r[1], 1):4.2f}')


def cut(im, boxes, k=1000):
    a = np.asarray(im, np.float32) / 255
    # An eighth of the grain is taken out first: a step of brightness is of wood, not of silver.
    H, W = a.shape[:2]
    out = []
    for x, y, w, h in boxes:
        p = a[int(y * H / k):int((y + h) * H / k), int(x * W / k):int((x + w) * W / k)]
        n, m = p.shape[0] // 3 * 3, p.shape[1] // 3 * 3
        out.append(p[:n, :m].reshape(n // 3, 3, m // 3, 3, 3).mean((1, 3)).reshape(-1, 3))
    return out


def main():
    if len(sys.argv) > 1:
        im = Image.open(sys.argv[1]).convert('RGB')
        table('ours', np.concatenate(cut(im, [tuple(float(v) for v in b.split(',')) for b in sys.argv[2:]])))
        return
    got, sheet = {}, Image.new('RGB', (640 * 4, 272 * -(-len(FILM) // 4)))
    for i, (s, t, boxes) in enumerate(FILM):
        im = Image.open(frame(t)).convert('RGB')
        got.setdefault(s, []).extend(cut(im, boxes))
        d = ImageDraw.Draw(im)
        for x, y, w, h in boxes:
            d.rectangle([x * im.width / 1000, y * im.height / 1000, (x + w) * im.width / 1000, (y + h) * im.height / 1000], outline=(0, 255, 255), width=5)
        sheet.paste(im.resize((640, 272), Image.LANCZOS), (640 * (i % 4), 272 * (i // 4)))
    for s, p in got.items():
        table(s, np.concatenate(p))
    sheet.save(OUT.parent / 'wood-film.jpg', quality=90)


if __name__ == '__main__':
    main()
