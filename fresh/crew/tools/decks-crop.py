# Crops of the deck photographs at full resolution, with a ruler in the dots of the original.
#
#   python fresh/crew/tools/decks-crop.py <id> [x,y,w,h] [--to 1500] [--flat] [--grid 100] [--src still|source]
#
# id: st0399, H1523, rau, or a path. Without a box: the whole picture. --flat evens
# out light and shade so that things in shadow can be read. Out: fresh/out/decks-close/<id>-x-y.jpg
import argparse, os
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageOps
import numpy as np

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../out/decks-close')
V = '../cleanTitanic2/evidence/video-every-picture/'
L = '../titanic-references/'


def path(i, src=None):
    if os.path.exists(i): return i
    if i == 'rau': return L + 'found/stairs/rau-olympic-boat-deck.jpg'
    if i.startswith('H'): return L + f'harland-wolff/{i}.jpg'
    all_ = [V + f'stills/{i}.png', V + f'sources/{i}__commons.jpg', V + f'sources/{i}__commons.png']
    all_ = [p for p in all_ if os.path.exists(p)]
    if src == 'still': return all_[0]
    if src == 'source': return all_[-1]
    return max(all_, key=lambda p: Image.open(p).size[1])


if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('id'); a.add_argument('box', nargs='?'); a.add_argument('--to', type=int, default=1500)
    a.add_argument('--flat', action='store_true'); a.add_argument('--grid', type=int, default=0); a.add_argument('--src')
    a = a.parse_args()
    p = path(a.id, a.src); im = ImageOps.exif_transpose(Image.open(p)).convert('L'); W, H = im.size
    x, y, w, h = map(int, a.box.split(',')) if a.box else (0, 0, W, H)
    if a.flat:
        from scipy.ndimage import gaussian_filter
        v = np.asarray(im, np.float32); q = max(W, H) / 60; d = v - gaussian_filter(v, q)
        s = np.sqrt(gaussian_filter(d ** 2, q)) + 6
        im = Image.fromarray((128 + 55 * d / s).clip(0, 255).astype('uint8'))
    c = im.crop((x, y, x + w, y + h)); k = a.to / max(w, h); c = c.resize((round(w * k), round(h * k)), Image.LANCZOS)
    c = ImageOps.autocontrast(c, cutoff=.5).convert('RGB'); d = ImageDraw.Draw(c)
    g = a.grid or max(10, [n for n in (10, 20, 50, 100, 200, 500, 1000, 2000) if n * k >= 60][0])
    for u in range((x + g - 1) // g * g, x + w, g): d.line([((u - x) * k, 0), ((u - x) * k, 10)], fill=(255, 220, 0)); d.text(((u - x) * k + 2, 0), str(u), fill=(255, 220, 0))
    for t in range((y + g - 1) // g * g, y + h, g): d.line([(0, (t - y) * k), (10, (t - y) * k)], fill=(255, 220, 0)); d.text((2, (t - y) * k), str(t), fill=(255, 220, 0))
    os.makedirs(OUT, exist_ok=True); n = os.path.splitext(os.path.basename(a.id))[0]
    f = os.path.normpath(os.path.join(OUT, f"{n}-{x}-{y}{'-flat' if a.flat else ''}.jpg")); c.save(f, quality=90)
    print(p, (W, H), '->', f)
