# The sheet of versions.mjs: the film at the left, then each version of a mood.
# Under each its levels (L of the darkest twentieth, quarter, half, three quarters
# and brightest twentieth, 0 to 1), and `read`: the share of the picture where a
# carving can be made out, L 22 to 80 with some relief in it.
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from study import frame

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '../../..')); LOOK = os.path.join(ROOT, 'fresh/out/look')
j = json.load(open(os.path.join(LOOK, f'versions-{sys.argv[1]}.json'))); pairs = {p['name']: p for p in json.load(open(os.path.join(HERE, 'pairs.json')))['pairs']}
W, H, T = 640, 360, 22

def tell(im):
    a = np.asarray(im.convert('RGB').resize((640, 360)), float) / 255; lin = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); y = lin @ [.2126, .7152, .0722]
    L = np.where(y > .008856, 116 * np.cbrt(y) - 16, 903.3 * y); g = Image.fromarray(L.astype('uint8')); soft = np.asarray(g.filter(ImageFilter.GaussianBlur(5)), float)
    dev = np.sqrt(np.maximum(np.asarray(Image.fromarray(((L - soft) ** 2).clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(5)), float), 0))
    return ' '.join('%.2f' % (v / 100) for v in np.percentile(L, [5, 25, 50, 75, 95])), ((L > 22) & (L < 80) & (dev > 1.5)).mean() * 100, (L < 8).mean() * 100

def fit(im):
    k = min(W / im.width, H / im.height); return im.resize((round(im.width * k), round(im.height * k)))

film = Image.open(frame(pairs[j['frame']]['film'])).convert('RGB'); s = Image.new('RGB', (W * 4, (H + T) * len(j['rows'])), (0, 0, 0)); d = ImageDraw.Draw(s)
for r, row in enumerate(j['rows']):
    cells = [('film', film)] + [(n.split('-')[-1][:-4], Image.open(os.path.join(ROOT, 'fresh/out', n)).convert('RGB')) for n in row]
    for c, (name, im) in enumerate(cells):
        lv, read, black = tell(im); name = ('the film' if not c else 'nearest the film' if name == 'film' else name); say = f'{name}: levels {lv}, read {read:.0f} %, black {black:.0f} %'; f = fit(im)
        if c or not r: print(r, say)
        s.paste(f, (c * W + (W - f.width) // 2, r * (H + T) + T)); d.text((c * W + 4, r * (H + T) + 5), say, fill=(225, 225, 225))
out = os.path.join(ROOT, f"fresh/out/stage3/look-versions-{j['mood']}.jpg"); s.save(out, quality=92); print(out)
