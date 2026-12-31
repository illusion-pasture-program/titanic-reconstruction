# Sets the pieces of deck-a-pieces.mjs side by side: before, photograph, after.
import json, os, sys
from PIL import Image, ImageDraw
p = sys.argv[1]; d = os.path.dirname(p); j = json.load(open(p)); shots = os.path.join(d, '..')
for n in j['list']:
    im = [(k, Image.open(os.path.join(shots, f'deck-a-piece-{q}-{n}.png')).convert('L')) for q, k in zip(j['packs'], ['before', 'after'] if len(j['packs']) > 1 else ['after'])]
    ph = ('photograph', Image.open(os.path.join(d, n + '-photo.jpg')).convert('L')); im.insert(len(im) - 1, ph)
    w = sum(i.width for _, i in im) + 8 * (len(im) - 1); s = Image.new('L', (w, max(i.height for _, i in im) + 22), 255); g = ImageDraw.Draw(s); x = 0
    for k, i in im: s.paste(i, (x, 22)); g.text((x + 4, 5), k, fill=0); x += i.width + 8
    f = os.path.join(d, n + '.jpg'); s.save(f, quality=93); print(f, s.size)
