"""Lay the model's polylines over a region of a scanned drawing.

  python tools/overlay.py MODEL.json IMAGE OUT view x0 y0 x1 y1 ox oy sx sy [scale]
  python tools/overlay.py MODEL.json IMAGE OUT side x0 y0 x1 y1 REGISTRATION.json [scale]

view   'side' draws the profile lines ([x, z]); 'plan' draws the plan lines ([x, y]),
       mirrored to both sides of the centreline.
x0..y1 the region of IMAGE to show, in its pixels.
ox oy  the pixel where the model's origin sits (side: the AP on the keel
       line; plan: the AP on the centreline).
sx sy  pixels per metre along the ship and across/up it.

The drawing is only shown, never measured: this is for looking at.
"""
import json
import sys
from PIL import Image, ImageDraw

Image.MAX_IMAGE_PIXELS = None
model, image, out, view = sys.argv[1:5]
x0, y0, x1, y1 = (int(v) for v in sys.argv[5:9])
reg = None
if sys.argv[9].endswith('.json'):
    # A registration file (data/evidence/profile-registration.json) in place of
    # ox oy sx sy: heights are then laid off from the drawn keel at each px.
    reg = json.load(open(sys.argv[9]))
    ox, sx, sy = reg['x']['originPx'], reg['x']['pxPerM'], reg['z']['pxPerM']
    oy = 0.0
    scale = float(sys.argv[10]) if len(sys.argv) > 10 else 1.0
else:
    ox, oy, sx, sy = (float(v) for v in sys.argv[9:13])
    scale = float(sys.argv[13]) if len(sys.argv) > 13 else 1.0


def keel_y(p):
    line = reg['z']['line']
    i = 1
    while i < len(line) - 1 and p > line[i][0]:
        i += 1
    a, b = line[i - 1], line[i]
    return a[1] + (b[1] - a[1]) * (p - a[0]) / (b[0] - a[0]) + reg['z']['keelBelowLine']

data = json.load(open(model))
im = Image.open(image).convert('RGB').crop((x0, y0, x1, y1))
if scale != 1.0:
    im = im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
d = ImageDraw.Draw(im)


def px(x, v, sign=1):
    if reg and view == 'side':
        p = ox + x * sx
        return ((p - x0) * scale, (keel_y(p) - v * sy - y0) * scale)
    return ((ox + x * sx - x0) * scale, (oy - sign * v * sy - y0) * scale)


for line in data['lines' if view == 'side' else 'plan']:
    for sign in ((1,) if view == 'side' else (1, -1)):
        pts = [px(x, v, sign) for x, v in line['points']]
        if len(pts) > 1:
            d.line(pts, fill=line['color'], width=2)
im.save(out)
print(im.size)
