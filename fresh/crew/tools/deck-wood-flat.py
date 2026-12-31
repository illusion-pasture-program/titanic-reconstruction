# A deck seen from straight above, out of a photograph with a solved camera, or out of
# our own picture from the same place. For planks, seams, butts and waterways.
#
#   python fresh/crew/tools/deck-wood-flat.py <pair id> <deck[+dz]> x0,y0,x1,y1 [--dot .004] [--ours file.png] [--out file.jpg] [--stats]
#
# In the result x (forward) runs to the right and y (to port) up. --stats: how much
# planks of .133 differ from each other, how dark the seams are, and where they lie.
import argparse, json, os
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates, gaussian_filter1d

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(HERE, '../../..')
a = argparse.ArgumentParser(); a.add_argument('pair'); a.add_argument('deck'); a.add_argument('box'); a.add_argument('--dot', type=float, default=.004)
a.add_argument('--ours'); a.add_argument('--out'); a.add_argument('--stats', action='store_true'); a.add_argument('--file'); a = a.parse_args()
M = json.load(open(os.path.join(R, 'fresh/out/steel/model.json'))); FX = np.array([f['x'] for f in M['frames']])
d, dz = (a.deck.split('+') + ['0'])[:2]
ok = [i for i, v in enumerate(M['z'][d]) if v is not None]; Z = lambda x: np.interp(x, FX[ok], [M['z'][d][i] for i in ok]) + float(dz)
P = next(p for p in json.load(open(os.path.join(R, 'fresh/crew/compare.json'), encoding='utf8'))['pairs'] if p['id'] == a.pair); c = P['camera']
f = a.ours or a.file or P['file']; f = f if os.path.isabs(f) else os.path.join(R, f)
im = np.asarray(Image.open(f).convert('L'), np.float32); k = im.shape[1] / c['crop'][2]
e, fw, up = (np.array(c[q], float) for q in ('eye', 'forward', 'up')); right = np.cross(fw, up)
x0, y0, x1, y1 = map(float, a.box.split(',')); X, Y = np.meshgrid(np.arange(x0, x1, a.dot), np.arange(y1, y0, -a.dot))
q = np.stack([X - e[0], Y - e[1], Z(X) - e[2]], -1); t = q @ fw; u = (q @ right) / t * c['focal'] + c['size'][0] / 2; v = -(q @ up) / t * c['focal'] + c['size'][1] / 2
g = map_coordinates(im, [(v + .5) * k - .5, (u + .5) * k - .5], order=1, cval=0); g[t < .1] = 0
if a.stats:
    lin = np.where(g / 255 <= .04045, g / 255 / 12.92, ((g / 255 + .055) / 1.055) ** 2.4); rows = np.median(lin, 1); y = Y[:, 0]; n = int(round(.133 / a.dot))
    low = gaussian_filter1d(rows, n * 1.5); r = rows / low; ph = np.arange(0, .133, a.dot)
    fold = [np.median(r[(np.abs(((y - p + .0665) % .133) - .0665)) < a.dot]) for p in ph]; s = ph[int(np.argmin(fold))]
    # Tone of each plank against the three about it, so that light and shade fall out.
    mids = [np.median(r[np.abs(y - (m * .133 + s + .0665)) < .035]) for m in range(int(np.ceil((y0 - s) / .133)), int((y1 - s) / .133) - 1)]
    print(f'mean {lin.mean():.3f}; seam at {s:.3f} of .133, {min(fold):.3f} of the wood beside it; planks differ by {100 * np.std(mids):.1f} per cent ({len(mids)}); along a plank {100 * np.median(np.std(gaussian_filter1d(lin, .05 / a.dot, 1), 1) / lin.mean(1)):.1f} per cent')
o = Image.fromarray(np.clip(g * 200 / max(1, np.percentile(g, 90)), 0, 255).astype('uint8')).convert('RGB'); D = ImageDraw.Draw(o)
for m in np.arange(np.ceil(x0), x1, 1): D.line([((m - x0) / a.dot, 0), ((m - x0) / a.dot, 8)], fill=(255, 220, 0)); D.text(((m - x0) / a.dot + 2, 0), f'{m:g}', fill=(255, 220, 0))
for m in np.arange(np.ceil(y0 * 2) / 2, y1, .5): D.line([(0, (y1 - m) / a.dot), (8, (y1 - m) / a.dot)], fill=(255, 220, 0)); D.text((10, (y1 - m) / a.dot - 5), f'{m:g}', fill=(255, 220, 0))
out = a.out or os.path.join(R, 'fresh/out', f'deck-wood-flat-{a.pair}{"-ours" if a.ours else ""}.jpg'); os.makedirs(os.path.dirname(out), exist_ok=True); o.save(out, quality=92); print(os.path.normpath(out), o.size)
