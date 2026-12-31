"""Lays the pieces drawn by houses-piece.mjs beside the photograph. No warp, no paint."""
import json
import os
import sys
from PIL import Image, ImageDraw, ImageOps

Image.MAX_IMAGE_PIXELS = None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../out')
plan = sys.argv[1]
for e in json.load(open(plan, encoding='utf8')):
    i = Image.open(e['file'])
    if i.mode.startswith('I;16') or i.mode == 'I':
        i = i.point(lambda v: v / 256).convert('L')
    i = i.convert('RGB')
    k = i.width / e['wide']
    x, y, w, h = e['part']
    packs = e.get('packs') or [e['pack']]
    ours = [Image.open(os.path.join(OUT, f'piece-{p}-{e["as"]}.png')).convert('RGB') for p in packs]
    size = ours[0].size
    photo = i.crop([round(v * k) for v in (x, y, x + w, y + h)]).resize(size, Image.LANCZOS)
    row = [(e.get('photo', 'photograph'), photo)] + [('ours', ours[0])] if len(ours) == 1 else [('before', ours[0]), (e.get('photo', 'photograph'), photo), ('after', ours[1])]
    row = [(n, ImageOps.autocontrast(q.convert('L'), .3)) for n, q in row] if e.get('grey', True) else row
    down = size[0] / size[1] > 1.7 or e.get('down')
    W, H = (size[0], size[1] * len(row) + 6 * (len(row) - 1)) if down else (size[0] * len(row) + 6 * (len(row) - 1), size[1])
    s = Image.new('RGB', (W, H), (255, 255, 0))
    d = ImageDraw.Draw(s)
    for j, (n, q) in enumerate(row):
        at = (0, j * (size[1] + 6)) if down else (j * (size[0] + 6), 0)
        s.paste(q.convert('RGB'), at)
        d.rectangle([at[0], at[1], at[0] + 8 * len(n), at[1] + 14], fill=(0, 0, 0))
        d.text((at[0] + 3, at[1] + 2), n, fill=(255, 255, 0))
    f = os.path.join(OUT, e.get('to') or f'notes/pieces/{e["as"]}.jpg')
    s.save(f, quality=90)
    print(os.path.abspath(f), s.size)
os.remove(plan)
