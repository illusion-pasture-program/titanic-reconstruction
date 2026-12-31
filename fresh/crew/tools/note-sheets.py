"""Lays the sheets of note-sheets.mjs: photograph | ours | absolute difference, in grey."""
import json
import os
import sys
import numpy as np
from PIL import Image, ImageDraw

Image.MAX_IMAGE_PIXELS = None
jobs, out = json.load(open(sys.argv[1], encoding='utf8')), sys.argv[2]
os.remove(sys.argv[1])
opened = {}


def grey(i):
    a = np.asarray(i, float)
    lo, hi = np.percentile(a, (1, 99))
    return np.clip((a - lo) / max(hi - lo, 1) * 255, 0, 255)


for j in jobs:
    if not os.path.exists(j['ours']):
        print('!', j['name'], 'was not drawn')
        continue
    if j['file'] not in opened:
        i = Image.open(j['file'])
        if i.mode.startswith('I;16') or i.mode == 'I':
            i = i.point(lambda v: v / 256)
        opened[j['file']] = i.convert('L')
    p, ours = opened[j['file']], Image.open(j['ours']).convert('L')
    k = p.width / j['crop'][2]
    x, y, w, h = j['piece']
    a = grey(p.crop([round(v * k) for v in (x, y, x + w, y + h)]).resize(ours.size, Image.LANCZOS))
    b = grey(ours)
    w, h = ours.size
    s = Image.new('RGB', (w * 3 + 12, h), (60, 0, 0))
    for n, q in enumerate((a, b, np.abs(a - b))):
        s.paste(Image.fromarray(q.astype('uint8')).convert('RGB'), (n * (w + 6), 0))
    d = ImageDraw.Draw(s)
    if j.get('aim'):
        for n in range(2):
            u, v = n * (w + 6) + j['aim'][0] * w, j['aim'][1] * h
            d.ellipse((u - 22, v - 22, u + 22, v + 22), outline=(255, 90, 0), width=2)
    d.text((6, 4), f"{j['name']} {j['id']} {j.get('text', '')[:90]}", fill=(255, 220, 0))
    s.save(os.path.join(out, f"{j['as']}{j['name']}.jpg"), quality=90)
    print(j['name'], s.size, 'mean difference', round(float(np.abs(a - b).mean()), 1))
