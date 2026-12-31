# Puts the pictures of again.mjs together: photograph, before, now.
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

H = 520
try: F = ImageFont.truetype('arial.ttf', 17)
except OSError: F = ImageFont.load_default()

def fit(im): return im.convert('RGB').resize((max(1, round(im.width * H / im.height)), H), Image.LANCZOS)
def ring(im, at):
    d = ImageDraw.Draw(im); x, y = at[0] * im.width, at[1] * im.height
    for r, k in ((19, 'black'), (17, 'red'), (16, 'red')): d.ellipse([x - r, y - r, x + r, y + r], outline=k)
    return im

for t in json.load(open(sys.argv[1], encoding='utf8')):
    parts = []
    if t.get('photo') and os.path.exists(t['photo']['file']):
        im = Image.open(t['photo']['file']); k = im.width / t['photo']['wide']; x, y, w, h = t['photo']['piece']
        parts.append(('photograph', fit(im.crop((round(x * k), round(y * k), round((x + w) * k), round((y + h) * k))))))
    if os.path.exists(t['before']): parts.append(('before', fit(Image.open(t['before']))))
    if os.path.exists(t['now']): parts.append(('now', fit(Image.open(t['now']))))
    else: print(t['id'], 'has no new picture')
    o = Image.new('RGB', (sum(p.width for _, p in parts) + 6 * (len(parts) - 1), H + 26), (20, 20, 20)); x = 0
    for name, p in parts:
        o.paste(ring(p, t['aim']), (x, 26)); ImageDraw.Draw(o).text((x + 5, 4), name if x else f"{t['id']}  {name}   {t['text'][:70]}", fill=(255, 220, 90), font=F); x += p.width + 6
    o.save(t['out'], quality=90); print(t['out'])
