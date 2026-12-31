"""A piece of a photograph or plan, enlarged, with its own pixel numbers.

    python fresh/crew/crop.py <picture> <out.png> [x0 y0 x1 y1] [--zoom 2] [--grey] [--stretch]

Without a box: the whole picture, made small enough to look at. A box that
reaches past the edge is cut at the edge. No result is larger than 40 million
pixels: a slip of the pen once asked for 99999 x 99999 and took 38 GB.
"""
import argparse

from PIL import Image, ImageDraw, ImageOps

Image.MAX_IMAGE_PIXELS = None
MOST = 40e6

a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
a.add_argument('picture')
a.add_argument('out')
a.add_argument('box', nargs='*', type=float)
a.add_argument('--zoom', type=float)
a.add_argument('--grey', action='store_true')
a.add_argument('--stretch', action='store_true', help='spread the tones; for looking, never for measuring')
o = a.parse_args()
if len(o.box) not in (0, 4):
    a.error('a box is x0 y0 x1 y1')
im = Image.open(o.picture)
W, H = im.size
x0, y0, x1, y1 = o.box or (0, 0, W, H)
x0, y0, x1, y1 = (int(max(0, min(v, m))) for v, m in zip((x0, y0, x1, y1), (W, H, W, H)))
if x1 - x0 < 2 or y1 - y0 < 2:
    a.error(f'nothing of the picture lies in that box; it is {W} x {H}')
im = im.crop((x0, y0, x1, y1)).convert('L' if o.grey else 'RGB')
k = o.zoom or min(1, 2000 / max(im.size))
if im.width * im.height * k * k > MOST:
    k = (MOST / im.width / im.height) ** .5
    print(f'zoom cut to {k:.2f}')
if k != 1:
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
if o.stretch:
    im = ImageOps.autocontrast(im, 1)
im = im.convert('RGB')
d, step = ImageDraw.Draw(im), next(s for s in (10, 20, 50, 100, 200, 500, 1000, 2000, 5000) if s * k >= 90)
for v in range((x0 // step + 1) * step, x1, step):
    x = (v - x0) * k
    d.line([(x, 0), (x, 8)], fill=(255, 60, 60))
    d.text((x + 2, 8), str(v), fill=(255, 60, 60))
for v in range((y0 // step + 1) * step, y1, step):
    y = (v - y0) * k
    d.line([(0, y), (8, y)], fill=(255, 60, 60))
    d.text((10, y - 5), str(v), fill=(255, 60, 60))
im.save(o.out)
print(f'{o.out}: {im.size[0]} x {im.size[1]}, box {x0} {y0} {x1} {y1} of {W} x {H}, zoom {k:.3f}')
