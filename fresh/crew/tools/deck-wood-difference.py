# Photograph, ours, and the absolute difference in grey, all in the same dots.
#   python fresh/crew/tools/deck-wood-difference.py <pair id> <ours.png> <out.jpg> [x,y,w,h of the photograph]
# Ours is brought to the photograph's middle grey and spread over the given part, no more.
import json, os, sys
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'); i, ours, out = sys.argv[1:4]
P = next(p for p in json.load(open(os.path.join(R, 'fresh/crew/compare.json'), encoding='utf8'))['pairs'] if p['id'] == i)
f = P['file'] if os.path.isabs(P['file']) else os.path.join(R, P['file']); a = Image.open(f).convert('L'); b = Image.open(ours).convert('L').resize(a.size, Image.LANCZOS)
if len(sys.argv) > 4: x, y, w, h = map(int, sys.argv[4].split(',')); a, b = (q.crop((x, y, x + w, y + h)) for q in (a, b))
A, B = (np.asarray(q, float) for q in (a, b)); s = lambda q: np.subtract(*np.percentile(q, [84, 16])) / 2
C = np.clip((B - np.median(B)) * np.clip(s(A) / max(s(B), 1), .5, 2) + np.median(A), 0, 255); D = np.abs(A - C)
print(f'{i}: difference in the mean {D.mean():.1f}, in the middle {np.median(D):.1f} of 255')
Image.fromarray(np.hstack([A, C, D * 2]).clip(0, 255).astype('uint8')).save(out, quality=92)
