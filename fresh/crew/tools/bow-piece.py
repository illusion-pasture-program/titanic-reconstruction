"""The sheets of bow-piece.mjs: ours of before, the photograph and ours of now."""
import json
import os
import sys
from PIL import Image, ImageDraw, ImageOps

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../out')
PAIRS = {p['id']: p for p in json.load(open(os.path.join(HERE, '../compare.json'), encoding='utf8'))['pairs']}
to, tag, before, jobs = sys.argv[1], sys.argv[2], sys.argv[3], json.loads(sys.argv[4])
os.makedirs(os.path.join(OUT, to), exist_ok=True)
kept = {}
for j in jobs:
    p = PAIRS[j['id']]
    if j['id'] not in kept:
        i = Image.open(p['file'])
        kept[j['id']] = (i.point(lambda v: v / 256).convert('L') if i.mode.startswith('I') else i).convert('RGB')
    i, c = kept[j['id']], p['camera']['crop']
    k = i.width / c[2]
    x, y, w, h = j['part']
    photo = i.crop([round(v * k) for v in (x, y, x + w, y + h)]).resize((j['w'], j['h']), Image.LANCZOS)
    pics = [('photograph', ImageOps.autocontrast(photo.convert('L'), 1).convert('RGB'))]
    now = Image.open(os.path.join(OUT, f"bow-{tag}{j['name']}.png")).convert('RGB')
    pics.append(('now' if before else 'ours', now))
    if before:
        pics.insert(0, ('before', Image.open(os.path.join(OUT, f"bow-{before}{j['name']}.png")).convert('RGB')))
    s = Image.new('RGB', ((j['w'] + 6) * len(pics), j['h']))
    for n, (t, q) in enumerate(pics):
        s.paste(q.resize((j['w'], j['h']), Image.LANCZOS), (n * (j['w'] + 6), 0))
        ImageDraw.Draw(s).text((n * (j['w'] + 6) + 6, 6), t, fill=(255, 0, 0))
    f = os.path.join(OUT, to, f"{tag}{j['name']}.jpg")
    s.save(f, quality=90)
    print(os.path.abspath(f), s.size)
