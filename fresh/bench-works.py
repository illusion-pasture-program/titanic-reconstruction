"""Lays the pictures of bench-works.mjs on a strip and makes a film of them.

python fresh/bench-works.py <job.json>, called by bench-works.mjs.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw, ImageFont

job = json.load(open(sys.argv[1], encoding="utf8"))
font = ImageFont.truetype("arial.ttf", 20) if os.name == "nt" else ImageFont.load_default()
W, H, w, h = 640, 720, 480, 360


def sheet(frame):
    """One position: the whole, and beside it up to four close views."""
    n = len(frame["closes"])
    cols = (n + 1) // 2
    im = Image.new("RGB", (W + cols * w, H + 36), (18, 18, 20))
    im.paste(Image.open(frame["all"]).convert("RGB").resize((W, H)), (0, 0))
    d = ImageDraw.Draw(im)
    for i, f in enumerate(frame["closes"]):
        x, y = W + i // 2 * w, i % 2 * h
        im.paste(Image.open(f).convert("RGB").resize((w, h)), (x, y))
        d.text((x + 9, y + 7), job["closes"][i], fill=(0, 0, 0), font=font)
        d.text((x + 8, y + 6), job["closes"][i], fill=(255, 235, 150), font=font)
    d.text((8, H + 7), f"{job['name']}: {frame['says']}", fill=(235, 235, 235), font=font)
    return im


frames = job["frames"]
pick = [frames[round(i * (len(frames) - 1) / 5)] for i in range(6)]
tiles = [sheet(f) for f in pick]
a, b = tiles[0].size
cols = 2 if a > 1300 else 3
rows = -(-len(tiles) // cols)
strip = Image.new("RGB", (cols * a, rows * b), (18, 18, 20))
for i, t in enumerate(tiles):
    strip.paste(t, (i % cols * a, i // cols * b))
if strip.width > 3000:
    strip = strip.resize((3000, round(strip.height * 3000 / strip.width)), Image.LANCZOS)
strip.save(job["out"] + ".jpg", quality=88)
print(f"Strip: {job['out']}.jpg")

if shutil.which("ffmpeg"):
    with tempfile.TemporaryDirectory() as tmp:
        for i, f in enumerate(frames):
            sheet(f).save(os.path.join(tmp, f"{i:04d}.png"))
        r = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "12", "-i", os.path.join(tmp, "%04d.png"),
                            "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", job["out"] + ".mp4"],
                           capture_output=True, text=True, stdin=subprocess.DEVNULL)
        print(f"Film: {job['out']}.mp4" if r.returncode == 0 else "No film: " + r.stderr.strip())
else:
    print("No film: ffmpeg is not installed")
# The single pictures are not needed any more.
for f in frames:
    for p in [f["all"], *f["closes"]]:
        if os.path.exists(p):
            os.remove(p)
