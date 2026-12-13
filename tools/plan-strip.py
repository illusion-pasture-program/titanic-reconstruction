# Cuts strips out of a rectified deck plan with a grid in metres, for reading
# positions off it.
#
#   python tools/plan-strip.py OUT.png DECK x0 x1 y0 y1 [DECK x0 x1 y0 y1 ...] [--scale 1]
#
# x in metres forward of the AP, y in metres to port. Several strips stack.

import json, os, sys
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS = None

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLANS = os.path.join(ROOT, 'evidence', 'plans')
IDX = json.load(open(os.path.join(PLANS, 'index.json')))
S, X0, YT = IDX['pxPerM'], IDX['x0'], IDX['yTop']

args = sys.argv[1:]
scale = 1.0
if '--scale' in args:
    i = args.index('--scale'); scale = float(args[i + 1]); del args[i:i + 2]
out, args = args[0], args[1:]
parts = []
while args:
    deck, x0, x1, y0, y1 = args[0], float(args[1]), float(args[2]), float(args[3]), float(args[4])
    args = args[5:]
    im = Image.open(os.path.join(PLANS, f'{deck}.jpg'))
    box = (round((x0 - X0) * S), round((YT - y1) * S), round((x1 - X0) * S), round((YT - y0) * S))
    c = im.crop(box)
    k = S * scale
    if scale != 1:
        c = c.resize((round(c.size[0] * scale), round(c.size[1] * scale)), Image.LANCZOS)
    d = ImageDraw.Draw(c)
    x = int(x0) + 1
    while x < x1:
        major = x % 5 == 0
        px = (x - x0) * k
        if major or scale >= 1:
            d.line([(px, 0), (px, c.size[1])], fill=(255, 0, 0) if major else (255, 190, 190), width=1)
        if major:
            d.text((px + 2, 1), str(x), fill=(255, 0, 0))
        x += 1
    y = int(y0)
    while y <= y1:
        py = (y1 - y) * k
        d.line([(0, py), (c.size[0], py)], fill=(0, 0, 255) if y % 5 == 0 else (190, 190, 255), width=1)
        if y % 2 == 0:
            d.text((2, py + 1), str(y), fill=(0, 0, 255))
        y += 1
    d.text((40, 12), f'{deck} deck', fill=(0, 120, 0))
    parts.append(c)
W = max(p.size[0] for p in parts)
H = sum(p.size[1] for p in parts) + 6 * (len(parts) - 1)
m = Image.new('RGB', (W, H), (0, 160, 0))
yy = 0
for p in parts:
    m.paste(p, (0, yy)); yy += p.size[1] + 6
m.save(out)
print(out, m.size)
