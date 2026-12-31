# A photograph beside ours, both grey, and both over one another: photograph red, ours cyan.
#   python fresh/crew/tools/decks-sheet.py <photo> x,y,w,h <ours.png> <out.jpg>
import sys
from PIL import Image, ImageOps
Image.MAX_IMAGE_PIXELS = None
photo, box, ours, out = sys.argv[1:]
x, y, w, h = map(int, box.split(','))
b = Image.open(ours).convert('L')
a = ImageOps.exif_transpose(Image.open(photo)).convert('L').crop((x, y, x + w, y + h)).resize(b.size, Image.LANCZOS)
a, b = ImageOps.autocontrast(a, cutoff=.5), ImageOps.autocontrast(b, cutoff=.5)
W, H = b.size; wide = W > H
s = Image.new('RGB', (W * 2 + 6, H * 2 + 6) if wide else (W * 3 + 12, H), 'white')
both = Image.merge('RGB', (a, b, b))
s.paste(a, (0, 0)); s.paste(b, (W + 6, 0)); s.paste(both, (0, H + 6) if wide else (W * 2 + 12, 0))
s.thumbnail((2000, 2000)); s.save(out, quality=88); print(out, s.size)
