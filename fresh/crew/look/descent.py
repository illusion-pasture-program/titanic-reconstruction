"""The strip of descent.mjs: pictures side by side, with the colour of the wood and of the whites in each."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from measure import measure


def read(f):
    return np.asarray(Image.open(f).convert('RGB').resize((640, 400), Image.LANCZOS), float) / 255


OUT = Path(__file__).resolve().parents[2] / 'out'
W, H, COLS = 640, 400, 4
names = sys.argv[1:]
rows = (len(names) + COLS - 1) // COLS
s = Image.new('RGB', (W * COLS, (H + 24) * rows), '#101010')
d, font = ImageDraw.Draw(s), ImageFont.truetype('consola.ttf', 14)
for i, n in enumerate(names):
    m = measure(read(OUT / n))
    x, y = i % COLS * W, i // COLS * (H + 24)
    s.paste(Image.open(OUT / n).convert('RGB').resize((W, H), Image.LANCZOS), (x, y))
    say = f"{i}: wood " + (' '.join(f'{v:.0f}' for v in m['wood']['lab']) if m.get('wood') else '-') + '  whites ' + (' '.join(f'{v:.0f}' for v in m['whites']['lab']) if m.get('whites') else '-')
    print(say)
    d.text((x + 6, y + H + 4), say, 'white', font)
(OUT / 'stage3').mkdir(exist_ok=True)
s.save(OUT / 'stage3/look-descent.jpg', quality=90)
