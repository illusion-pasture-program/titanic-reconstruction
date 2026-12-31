"""Lays the pictures of the swatches on one sheet. Called by store.mjs.

Each material three times, side by side: lamp, daylight, white light. A dot
after the name says how the colour is known: full measured, half derived from a
measurement, empty inferred."""
import json
import os
import sys
from PIL import Image, ImageDraw, ImageFont

D = sys.argv[1]
S = json.load(open(os.path.join(D, 'store-sheet.json'), encoding='utf8'))
LIGHTS, SIDE, GAP, ROW, ACROSS = ['lamp', 'day', 'white'], 150, 14, 24, 9
font = lambda n: ImageFont.truetype('segoeui.ttf', n)
W = ACROSS * (3 * SIDE + GAP) + GAP
H = 76 + sum(40 + -(-len(r['cells']) // ACROSS) * (SIDE + ROW) for r in S['racks'])
out = Image.new('RGB', (W, H), (34, 34, 34))
d = ImageDraw.Draw(out)
d.text((GAP, 12), 'The store. Each material under a lamp of the ship, daylight and white light, without grade', font=font(26), fill='white')
d.text((GAP, 46), 'Full dot: measured. Half: derived from a measurement. Empty: inferred. Boards 172 mm', font=font(16), fill=(190, 190, 190))
y, c = 76, S['cell'] / 2
for r in S['racks']:
    d.text((GAP, y + 4), {'white': 'Paint, fired ware, stone', 'cloth': 'Leather, cloth, cord', 'rest': 'Cane, paper, rubber, floors, dust, glass', 'wear': 'Wear 0 to 5'}.get(r['name'], r['name'].capitalize()), font=font(22), fill=(235, 215, 160))
    y += 40
    pics = [Image.open(os.path.join(D, '..', f"store-{r['name']}-{l}.png")).convert('RGB') for l in LIGHTS]
    for i, q in enumerate(r['cells']):
        x0, y0 = GAP + i % ACROSS * (3 * SIDE + GAP), y + i // ACROSS * (SIDE + ROW)
        for k, p in enumerate(pics):
            a, b = q['at']
            out.paste(p.resize((SIDE, SIDE), Image.LANCZOS, (a - c, b - c, a + c, b + c)), (x0 + k * SIDE, y0 + 20))
        e = (x0 + 2, y0 + 6, x0 + 11, y0 + 15)
        d.ellipse(e, outline='white', fill='white' if q['basis'] == 'measured' else None)
        if q['basis'] == 'derived':
            d.pieslice(e, 90, 270, fill='white')
        d.text((x0 + 16, y0), q['name'], font=font(14), fill='white')
    y += -(-len(r['cells']) // ACROSS) * (SIDE + ROW)
out.save(os.path.join(D, 'store-sheet.jpg'), quality=92)
print(os.path.join(D, 'store-sheet.jpg'), out.size)
