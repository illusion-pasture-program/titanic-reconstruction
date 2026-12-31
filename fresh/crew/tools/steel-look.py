# Cut and enlarge a piece of a picture, with a grid of its own pixels, to read points from.
#   python steel-look.py <in> <out> [x0 y0 x1 y1] [--w 1600] [--grid 100] [--even]
#   python steel-look.py --sheet <out> <in> <in> ...      several beside each other
import sys, os, cv2, numpy as np

def load(p):
    return cv2.imdecode(np.fromfile(p, np.uint8), cv2.IMREAD_COLOR)

def opt(name, d):
    if name in a:
        i = a.index(name); v = float(a[i + 1]); del a[i:i + 2]; return v
    return d

a = sys.argv[1:]
if a[0] == '--sheet':
    out, files = a[1], a[2:]
    cells = []
    for f in files:
        im = load(f); h, w = im.shape[:2]; s = min(780 / w, 560 / h); im = cv2.resize(im, (int(w * s), int(h * s)), interpolation=cv2.INTER_AREA)
        c = np.zeros((590, 790, 3), np.uint8); c[28:28 + im.shape[0], :im.shape[1]] = im
        cv2.putText(c, f'{os.path.basename(f)} {w}x{h}', (4, 20), 0, .55, (0, 255, 255), 1); cells.append(c)
    while len(cells) % 2: cells.append(np.zeros_like(cells[0]))
    im = np.vstack([np.hstack(cells[i:i + 2]) for i in range(0, len(cells), 2)])
else:
    even = '--even' in a
    if even: a.remove('--even')
    W, grid = opt('--w', 1600), opt('--grid', 0)
    im = load(a[0]); out = a[1]; H0, W0 = im.shape[:2]
    x0, y0, x1, y1 = map(int, a[2:6]) if len(a) > 5 else (0, 0, W0, H0)
    x1, y1 = min(x1, W0), min(y1, H0)
    im = im[y0:y1, x0:x1]; s = W / (x1 - x0)
    if even:
        g = cv2.createCLAHE(3, (8, 8)).apply(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)); im = cv2.cvtColor(g, cv2.COLOR_GRAY2BGR)
    im = cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
    if grid:
        g = int(grid)
        for x in range(-(-x0 // g) * g, x1, g):
            X = int((x - x0) * s); cv2.line(im, (X, 0), (X, im.shape[0]), (0, 220, 255), 1); cv2.putText(im, str(x), (X + 2, 12), 0, .42, (0, 0, 255), 1)
        for y in range(-(-y0 // g) * g, y1, g):
            Y = int((y - y0) * s); cv2.line(im, (0, Y), (im.shape[1], Y), (0, 220, 255), 1); cv2.putText(im, str(y), (2, Y - 2), 0, .42, (0, 0, 255), 1)
    print(W0, H0, 'scale', round(s, 3))
os.makedirs(os.path.dirname(out), exist_ok=True)
cv2.imencode(os.path.splitext(out)[1], im, [cv2.IMWRITE_JPEG_QUALITY, 90])[1].tofile(out)
