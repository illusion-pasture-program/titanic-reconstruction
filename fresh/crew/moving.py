# Puts pictures together as an animated WebP under 6 MB, and a sheet of twelve of them beside
# it for whoever checks it: crew/moving.mjs calls this.
#   python moving.py out.webp <milliseconds a picture> a.png b.png ...
import os
import sys

from PIL import Image

out, ms, files = sys.argv[1], float(sys.argv[2]), sys.argv[3:]
frames = [Image.open(f).convert('RGB') for f in files]
# Whole milliseconds that add up to the true length, or a loop of an engine would run too fast.
ends = [round((i + 1) * ms) for i in range(len(frames))]
lasts = [e - s for s, e in zip([0] + ends, ends)]
for quality in (86, 78, 68, 56, 44):
    frames[0].save(out, save_all=True, append_images=frames[1:], duration=lasts, loop=0, quality=quality, method=4)
    if os.path.getsize(out) < 5.8e6:
        break
w, h = frames[0].size
sheet = Image.new('RGB', (w // 2 * 4, h // 2 * 3))
for k in range(12):
    sheet.paste(frames[k * len(frames) // 12].resize((w // 2, h // 2)), (k % 4 * (w // 2), k // 4 * (h // 2)))
sheet.save(out.replace('.webp', '-sheet.jpg'), quality=88)
print(f'{out}: {len(frames)} pictures, {os.path.getsize(out) / 1e6:.1f} MB, quality {quality}')
