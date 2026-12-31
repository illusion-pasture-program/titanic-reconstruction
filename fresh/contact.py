"""Put pictures from fresh/out on one sheet, to look at several at once.

    python fresh/contact.py <columns> name name ...

Writes fresh/out/_sheet.png.
"""
import os
import sys
from PIL import Image

here = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
cols, names = int(sys.argv[1]), sys.argv[2:]
pics = [Image.open(os.path.join(here, n + '.png')).convert('RGB') for n in names]
w = 1800 // cols
h = round(w * pics[0].height / pics[0].width)
sheet = Image.new('RGB', (w * cols, h * ((len(pics) + cols - 1) // cols)))
for i, p in enumerate(pics):
    sheet.paste(p.resize((w, h), Image.LANCZOS), (i % cols * w, i // cols * h))
sheet.save(os.path.join(here, '_sheet.png'))
