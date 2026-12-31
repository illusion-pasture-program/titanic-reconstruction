"""Pictures for compare.mjs: `photos` cuts the photographs for the page, `sheets <as> <id>...`
lays photograph, ours and the two over each other in one picture."""
import json
import os
import sys
from PIL import Image, ImageDraw, ImageOps

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
PAIRS = {p['id']: p for p in json.load(open(os.path.join(HERE, 'compare.json'), encoding='utf8'))['pairs']}


def cut(p):
    """The photograph, cut to the part that the camera shows. Nothing is bent or stretched."""
    i = Image.open(p['file'])
    if i.mode.startswith('I;16') or i.mode == 'I':
        i = i.point(lambda v: v / 256).convert('L')
    i = i.convert('RGB')
    c = p['camera']['crop']
    x, y, w, h = p.get('part', c)
    k = i.width / c[2]
    if abs(i.height / c[3] / k - 1) > .01:
        print('!', p['id'], 'the file has another shape than its camera:', i.size, c[2:])
    return i.crop([round(v * k) for v in (x, y, x + w, y + h)])


if sys.argv[1] == 'photos':
    os.makedirs(os.path.join(HERE, 'tour'), exist_ok=True)
    for n, p in PAIRS.items():
        if p.get('film'):
            continue  # stills of the film stay in fresh/out, which git leaves out
        i = cut(p)
        i.thumbnail((4000, 4000), Image.LANCZOS)  # one may zoom in on the page
        i.save(os.path.join(HERE, 'tour', n + '.jpg'), quality=88)
        print(n, i.size)
else:
    out = os.path.join(HERE, '../out')
    for n in sys.argv[3:]:
        f = os.path.join(out, f'compare-{sys.argv[2]}{n}.png')
        if not os.path.exists(f):
            print('!', n, 'was not drawn')
            continue
        ours = Image.open(f).convert('RGB')
        a = cut(PAIRS[n]).resize(ours.size, Image.LANCZOS)
        g, o = ImageOps.autocontrast(a.convert('L'), 1), ImageOps.autocontrast(ours.convert('L'), 1)
        both = Image.merge('RGB', (g, o, o))  # red only in ours is dark, blue-green only in the photograph
        w, h = ours.size
        s = Image.new('RGB', (w * 3 + 12, h))
        for k, q in enumerate((a, ours, both)):
            s.paste(q, (k * (w + 6), 0))
        d = ImageDraw.Draw(s)
        d.text((6, 6), n, fill=(255, 255, 0))
        s.thumbnail((2700, 2000))
        s.save(os.path.join(out, 'compare', sys.argv[2] + n + '.jpg'), quality=88)
        print(n, s.size)
