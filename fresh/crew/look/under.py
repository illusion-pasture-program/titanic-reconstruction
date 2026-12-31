"""Photographs against our grey pictures before and after a change of the shaders: see under.mjs.

off: mean distance in steps of 255, as the pictures are; matched: the same after one gain and one
lift for the whole picture (exposure and contrast of a plate are unknown); r: likeness of the two.
"""
import json
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFont

Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
font = ImageFont.truetype('arial.ttf', 19)
rows = []
with open(os.path.join(ROOT, 'fresh/out/look/under.json'), encoding='utf8') as f:
    cases = json.load(f)
for c in cases:
    ours = [Image.open(os.path.join(ROOT, f'fresh/out/look-under-{c["name"]}-{k}.png')).convert('L') for k in ('old', 'now')]
    a = [np.asarray(p, float) for p in ours]
    change = np.abs(a[0] - a[1])
    text = [f'{c["name"]}: mean {a[0].mean():.1f} -> {a[1].mean():.1f}, darkest tenth {np.percentile(a[0], 10):.0f} -> {np.percentile(a[1], 10):.0f}, change {change.mean():.2f}, over 8 in {(change > 8).mean() * 100:.1f} %']
    photo = None
    if c.get('photo'):
        photo = Image.open(c['photo'])
        photo = photo.crop(c['crop']) if c.get('crop') else photo
        if photo.mode.startswith('I'):
            photo = photo.point(lambda v: v / 257)
        photo = photo.convert('L').resize(ours[0].size, Image.LANCZOS)
        p = np.asarray(photo, float)
        got = []
        for x in a:
            r = np.corrcoef(x.ravel(), p.ravel())[0, 1]
            gain = r * p.std() / max(x.std(), 1e-6)
            got.append((np.abs(x - p).mean(), np.abs((x - x.mean()) * gain + p.mean() - p).mean(), r))
        text.append('against the photograph: ' + ', '.join(f'{n} {got[0][i]:.{d}f} -> {got[1][i]:.{d}f}' for i, (n, d) in enumerate((('off', 1), ('matched', 1), ('r', 3)))))
    print('\n  '.join(text))
    rows.append((photo, *ours, text))
H = 330
sheet = Image.new('RGB', (1500, (H + 58) * len(rows)), (16, 16, 16))
draw = ImageDraw.Draw(sheet)
for j, (photo, old, now, text) in enumerate(rows):
    for i, p in enumerate((photo, old, now)):
        if p:
            q = p.copy()
            q.thumbnail((495, H), Image.LANCZOS)
            sheet.paste(q.convert('RGB'), (i * 500, j * (H + 58)))
    draw.text((6, j * (H + 58) + H + 4), text[0] + '   (photograph, before, now)', font=font, fill='white')
    if len(text) > 1:
        draw.text((6, j * (H + 58) + H + 28), text[1], font=font, fill=(200, 200, 200))
out = os.path.join(ROOT, 'fresh/out/stage3/look-under.jpg')
sheet.save(out, quality=90)
print(out)
