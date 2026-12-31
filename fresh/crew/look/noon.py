# The sheet of noon.mjs: each room with day and lamps, by day alone, by lamps
# alone; B-58 beside Harland & Wolff's photograph, with its distance from it.
import os, sys
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '../../..'))
LOOK = os.path.join(ROOT, 'fresh/out/look'); PHOTO = '../titanic-references/harland-wolff/H1728.jpg'
W, H, TOP = 560, 350, 20; names = sys.argv[1:]
SAY = {'both': 'day and lamps', 'day': 'day alone', 'lamps': 'lamps alone'}

def fit(im):
    k = max(W / im.width, H / im.height); im = im.resize((round(im.width * k), round(im.height * k))); x, y = (im.width - W) // 2, (im.height - H) // 2
    return im.crop((x, y, x + W, y + H))

def against(im, photo):
    a, b = [np.asarray(q.convert('L').resize((480, 300)), float) for q in (im, photo)]; r = np.corrcoef(a.ravel(), b.ravel())[0, 1]
    a = (a - a.mean()) / a.std() * b.std() + b.mean(); return np.abs(a - b).mean(), r

rows = sorted({n.split('-')[2] for n in names}, key=lambda k: [n.split('-')[2] for n in names].index(k)); photo = Image.open(PHOTO).convert('RGB') if os.path.exists(PHOTO) else None
s = Image.new('RGB', (W * 4, (H + TOP) * len(rows)), (16, 16, 16)); d = ImageDraw.Draw(s)
for y, r in enumerate(rows):
    for x, k in enumerate(SAY):
        f = os.path.join(LOOK, f'look-noon-{r}-{k}.png'); im = Image.open(f).convert('RGB'); s.paste(fit(im), (x * W, y * (H + TOP) + TOP)); say = f'{r}: {SAY[k]}'
        if r == 'b58' and photo: far, like = against(im, photo); say += f', from H1728 {far:.1f}, r {like:.3f}'; print(say)
        d.text((x * W + 4, y * (H + TOP) + 4), say, fill=(230, 230, 230))
    if r == 'b58' and photo: s.paste(fit(photo), (3 * W, y * (H + TOP) + TOP)); d.text((3 * W + 4, y * (H + TOP) + 4), 'H1728, Olympic: two windows, no lamp burning', fill=(230, 230, 230))
out = os.path.join(ROOT, 'fresh/out/stage3/look-noon.jpg'); s.save(out, quality=90); print(out)
