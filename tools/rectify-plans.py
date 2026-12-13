# Turns each scanned deck plan into a picture in ship coordinates: bow to the
# right, port side up, a fixed number of pixels per metre, the AP at a known
# column. Everything measured for the decks is read off these.
#
#   python tools/rectify-plans.py [deck ...]
#
# Reads data/evidence/plan-registration.json; writes evidence/plans/<deck>.jpg
# and evidence/plans/index.json (how to turn a pixel back into metres).

import json, os, sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REG = json.load(open(os.path.join(ROOT, 'data', 'evidence', 'plan-registration.json'), encoding='utf-8'))
OUT = os.path.join(ROOT, 'evidence', 'plans')
os.makedirs(OUT, exist_ok=True)

PX_PER_M = 30
X0, X1 = -12.0, 264.0  # metres forward of the AP shown
YH = 16.0  # metres either side of the centreline shown

index = {'pxPerM': PX_PER_M, 'x0': X0, 'yTop': YH, 'plans': {}}
want = sys.argv[1:] or list(REG['plans'])
cache = {}
for deck, p in REG['plans'].items():
    (sx, sy, xs), (bx, by, xb) = p['stern'], p['bow']
    # Scan pixels per metre along the ship, and across it (port is up the page).
    dx, dy = (bx - sx) / (xb - xs), (by - sy) / (xb - xs)
    nx, ny = dy, -dx
    # A drawing may have its own fineness and its own stretch of the ship: a
    # large-scale detail (two boiler rooms, the midship section) is cut finer
    # and only over what it shows.
    s = p.get('pxPerM', PX_PER_M)
    X0p, X1p = p.get('xRange', [X0, X1])
    # What the picture shows up and down the page. A deck plan: so far either
    # side of the centre line. A profile ("plane": "profile"): heights above
    # the keel, with the two placing points on the keel line. The midship
    # section ("plane": "section"): heights again, but along the page is
    # distance out from the centre line, not along the ship.
    bottom, top = p.get('yRange', [-YH, YH])
    W, H = round((X1p - X0p) * s), round((top - bottom) * s)
    a, b, c = dx / s, -nx / s, sx + (X0p - xs) * dx + top * nx
    d, e, f = dy / s, -ny / s, sy + (X0p - xs) * dy + top * ny
    # toScan takes a pixel (u, v) of the rectified picture back to the scan:
    # (a u + b v + c, d u + e v + f). Marks kept in scan pixels outlive a re-cut.
    index['plans'][deck] = {'file': f'{deck}.jpg', 'how': p['how'], 'source': p['source'], 'toScan': [a, b, c, d, e, f], 'yTop': top, 'plane': p.get('plane', 'deck'), 'pxPerM': s, 'x0': X0p, 'x1': X1p, 'label': p.get('label', deck)}
    if deck == 'bodyPlan':
        index['plans'][deck]['file'] = 'sections.svg'
        continue
    if deck not in want:
        continue
    src = os.path.join(ROOT, REG['sources'][p['source']])
    if src not in cache:
        cache[src] = Image.open(src).convert('RGB')
    im = cache[src]
    out = im.transform((W, H), Image.AFFINE, (a, b, c, d, e, f), resample=Image.BICUBIC, fillcolor=(255, 255, 255))
    if 'clip' in p:
        # A fragment: blank everything outside its own stretch of the ship.
        c0, c1 = (round((v - X0p) * s) for v in p['clip'][:2])
        out.paste((255, 255, 255), (0, 0, max(c0, 0), H))
        out.paste((255, 255, 255), (min(c1, W), 0, W, H))
        if len(p['clip']) > 2:
            half = round(p['clip'][2] * s)
            out.paste((255, 255, 255), (0, 0, W, H // 2 - half))
            out.paste((255, 255, 255), (0, H // 2 + half, W, H))
    out.save(os.path.join(OUT, f'{deck}.jpg'), quality=88)
    print(deck, out.size, 'scan px per m %.2f' % (dx * dx + dy * dy) ** 0.5)
json.dump(index, open(os.path.join(OUT, 'index.json'), 'w', encoding='utf-8', newline='\n'), indent=2, ensure_ascii=False)
