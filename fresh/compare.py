"""Put a historic picture, the current ship and this build side by side.

  python fresh/compare.py <cleanTitanic2 folder>

Reads the pictures saved in fresh/out and writes compare-*.png there. The
Stuart photograph is compared at a fixed camera with nothing warped. The
current ship's picture was made before the camera was fitted again, so its
scores are a guide and not a fair contest. The smoking room is not measured: Fig. 82 is a drawing whose widths are stretched,
so no true camera can lie over it.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

game = Path(sys.argv[1])
out = Path(__file__).parent / "out"
audit = game / "data/reviews/ship-audit"
font = ImageFont.truetype("arial.ttf", 22)


def label(im, text):
    im = im.convert("RGB")
    d = ImageDraw.Draw(im)
    w = d.textlength(text, font=font)
    d.rectangle([0, 0, w + 20, 34], fill=(0, 0, 0))
    d.text((10, 4), text, fill=(255, 255, 255), font=font)
    return im


def stack(rows, name, gap=6):
    wide = max(sum(i.width for i in r) + gap * (len(r) - 1) for r in rows)
    high = sum(max(i.height for i in r) for r in rows) + gap * (len(rows) - 1)
    sheet, y = Image.new("RGB", (wide, high), (20, 20, 20)), 0
    for r in rows:
        x = 0
        for i in r:
            sheet.paste(i, (x, y))
            x += i.width + gap
        y += max(i.height for i in r) + gap
    sheet.save(out / name)


# --- the front, from the Stuart photograph ---------------------------------
SIZE, CROP = (1280, 720), (60, 130, 1280, 440)
grey = lambda p: Image.open(p).convert("L").resize(SIZE, Image.LANCZOS)
photo, now, mine = grey(audit / "front/photo.jpg"), grey(audit / "front/after/stuart.jpg"), grey(out / "stuart.png")
arr = lambda im: np.asarray(im.crop(CROP), float)


def edges(im):
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(1.5)).crop(CROP), float)
    gy, gx = np.gradient(a)
    return np.hypot(gx, gy)


ref, rows = arr(photo), []
for name, im in (("Current ship (older camera fit)", now),("Fresh build", mine)):
    a = arr(im)
    raw = np.abs(a - ref).mean()
    # Same brightness and contrast as the photograph, so exposure is not scored.
    even = np.abs((a - a.mean()) / a.std() * ref.std() + ref.mean() - ref).mean()
    tone = np.corrcoef(a.ravel(), ref.ravel())[0, 1]
    line = np.corrcoef(edges(im).ravel(), edges(photo).ravel())[0, 1]
    print(f"{name}: mean difference {raw:.1f}, with exposure evened {even:.1f}, tone agreement {tone:.3f}, edge agreement {line:.3f}")
    diff = Image.fromarray(np.abs(a - ref).clip(0, 255).astype("uint8"))
    rows.append([label(im.crop(CROP), name), label(diff, f"{name}: difference from the photograph")])
stack([[label(photo.crop(CROP), "Photograph, Stuart, April 1912")], *rows], "compare-front.png")

# --- the smoking room -------------------------------------------------------
fit = lambda im, h: im.convert("RGB").resize((round(im.width * h / im.height), h), Image.LANCZOS)
plate = Image.open(game / "evidence/magazine/figures/p0272_fig_82.jpg")
pair = Image.open(audit / "images/02-smoking-room.jpg")
old = pair.crop((929, 34, pair.width, pair.height))
H = 700
stack([[label(fit(plate, H), "Drawn from Olympic, 1911 (Fig. 82)"), label(fit(old, H), "Current ship")],
       [label(fit(Image.open(out / "smoking.png"), H), "Fresh build, near the plate's viewpoint"), label(fit(Image.open(out / "fire.png"), H), "Fresh build, facing the fire")]], "compare-smoking.png")
