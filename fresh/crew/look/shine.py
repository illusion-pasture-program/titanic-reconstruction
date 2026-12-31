"""Lab of the flat middle of the dark woods in the pictures of shine.mjs (view wood-white)."""
from pathlib import Path
import numpy as np
from PIL import Image
from measure import lab

OUT = Path(__file__).resolve().parents[2] / 'out'
AT = {'mahogany (paint L 22)': (.708, .300), 'mahogany-dark (16)': (.262, .458), 'ebonised': (.436, .770), 'oak': (.254, .300), 'wall': (.60, .90)}
for i, n in enumerate(('as it is', 'without polish', 'without any shine')):
    im = np.asarray(Image.open(OUT / f'look-shine-{i}.png').convert('RGB'), float) / 255
    h, w = im.shape[:2]
    print(n.ljust(18), '  '.join(f"{k} " + ' '.join(f'{v:.0f}' for v in lab(np.median(im[int(y * h) - 6:int(y * h) + 6, int(x * w) - 6:int(x * w) + 6].reshape(-1, 3), 0)[None])[0]) for k, (x, y) in AT.items()))
