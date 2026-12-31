"""What every texture maker needs: a tile of N by N, noise that repeats, and a
way to save a layer. Each layer is a colour picture (alpha = how rough,
relative to the material) and a normal picture (alpha = height).

A texture maker for one palette is fresh/textures/<palette>.py and starts with
`from texlib import *`. Run it by path. V runs up the tile, Y down it.
"""
import glob
import json
import math
import os
import sys
import time

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
# The plans lie in this repository (the public copy) or in the one beside it.
PLANS = os.environ.get('PLANS') or next((p for p in (os.path.join(HERE, '..'), os.path.join(HERE, '..', '..', 'cleanTitanic2')) if os.path.exists(os.path.join(p, 'evidence', 'plans', 'profile.jpg'))), os.path.join(HERE, '..'))
OUT = os.path.join(HERE, '..', 'public', 'fresh', 'tex')
os.makedirs(OUT, exist_ok=True)
N = 1024
rng = np.random.default_rng(1912)
Y, X = np.mgrid[0:N, 0:N] / N
V = 1 - Y


def noise(fx, fy, sharp=1.5, seed=None):
    """Tileable noise, mean 0, about -1..1, stretched by fx, fy cycles."""
    r = np.random.default_rng(seed if seed is not None else rng.integers(1 << 30))
    f = np.fft.fft2(r.standard_normal((N, N)))
    u, v = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N)
    k = np.sqrt((u / fx) ** 2 + (v / fy) ** 2)
    f *= 1 / (1 + k ** (2 * sharp))
    f[0, 0] = 0
    out = np.real(np.fft.ifft2(f))
    return np.clip(out / (2.2 * out.std()), -1.5, 1.5)


def warp(a, dx, dy):
    """Shift an image by per-pixel offsets, as a share of its size."""
    i = (np.round((Y + dy) * N).astype(int)) % N
    j = (np.round((X + dx) * N).astype(int)) % N
    return a[i, j]


def grey(v):
    return np.repeat(np.asarray(v)[..., None], 3, 2)


def save(name, colour, rough=1.0, height=None, depth=1.0, tall=1.0):
    """`depth` is the height of the relief against the width of the layer.
    `tall` is how many times taller than wide the tile is on the ship."""
    colour = np.clip(colour, 0, 1)
    rough = np.clip(np.broadcast_to(rough, (N, N)) * 0.5, 0, 1)
    Image.fromarray((np.dstack([colour, rough]) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.color.png')
    h = np.zeros((N, N)) if height is None else np.asarray(height, float)
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * N / 2 * depth
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * N / 2 * depth / tall
    # Rows run downward in the file and v upward on the ship.
    n = np.dstack([-gx, gy, np.ones((N, N))])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    span = h.max() - h.min()
    a = (h - h.min()) / span if span > 1e-9 else np.full((N, N), .5)
    Image.fromarray((np.dstack([n * .5 + .5, a]) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.normal.png')
    remember({name: colour.mean((0, 1))})
    print(name)


def remember(new):
    """Mean colour of each layer, so that the light baker bounces the right
    hue. Several makers may run at once: one writes at a time, and the file is
    only ever replaced whole."""
    path = os.path.join(OUT, 'means.json')
    lock = path + '.lock'
    for _ in range(600):
        try:
            os.close(os.open(lock, os.O_CREAT | os.O_EXCL))
            break
        except (FileExistsError, PermissionError):
            try:
                if time.time() - os.path.getmtime(lock) > 20:
                    os.remove(lock)
            except OSError:
                pass
            time.sleep(.05)
    else:
        raise SystemExit('means.json stayed locked')
    try:
        try:
            with open(path) as f:
                means = json.load(f)
        except (OSError, ValueError):
            means = measured()
        means.update({k: [round(float(v), 4) for v in m] for k, m in new.items()})
        put(path, lambda f: f.write(json.dumps(means).encode()))
    finally:
        os.remove(lock)


PATIENCE = 5  # seconds; well under the 20 after which a lock counts as left behind


def put(path, fill):
    """Writes a file beside `path` and puts it in its place whole: `fill` gets
    the open file. Each process has a name of its own for the new one. A reader
    keeps what he has open and the next one gets the new. If it cannot be done,
    this stops the script and says so; it never goes on as if it had been."""
    new = f'{path}.{os.getpid()}.new'
    try:
        with open(new, 'wb') as f:
            fill(f)
        end = time.time() + PATIENCE
        while True:
            try:
                return swap(new, path)
            except OSError as e:
                if getattr(e, 'winerror', None) not in (5, 32, 33, 1224) or time.time() > end:
                    raise SystemExit(f'{os.path.basename(path)} was NOT written, the old one is still there: {e}')
                time.sleep(.05)
    finally:
        if os.path.exists(new):
            os.remove(new)


def swap(new, path):
    """os.replace, which Windows refuses while anybody has the old file open,
    even a reader who allows it to be deleted, as Node and Rust do. The page
    server on 5229 leaves files open when a page goes away early (#1393). This
    kind of rename (Windows 10 and later, NTFS) takes the name from under him."""
    if os.name != 'nt':
        return os.replace(new, path)
    import ctypes
    from ctypes import wintypes as w
    k = ctypes.WinDLL('kernel32', use_last_error=True)
    k.CreateFileW.restype = w.HANDLE
    k.CreateFileW.argtypes = [w.LPCWSTR, w.DWORD, w.DWORD, w.LPVOID, w.DWORD, w.DWORD, w.HANDLE]
    k.SetFileInformationByHandle.argtypes = [w.HANDLE, ctypes.c_int, w.LPVOID, w.DWORD]
    k.CloseHandle.argtypes = [w.HANDLE]
    to = os.path.abspath(path)

    class Rename(ctypes.Structure):  # FILE_RENAME_INFO
        _fields_ = [('flags', w.DWORD), ('root', w.HANDLE), ('length', w.DWORD), ('name', w.WCHAR * (len(to) + 1))]

    h = k.CreateFileW(os.path.abspath(new), 0x00110000, 7, None, 3, 0, None)  # DELETE | SYNCHRONIZE, shared with all
    if h == w.HANDLE(-1).value:
        raise ctypes.WinError(ctypes.get_last_error())
    try:
        q = Rename(3, None, len(to) * 2, to)  # REPLACE_IF_EXISTS | POSIX_SEMANTICS
        error = 0 if k.SetFileInformationByHandle(h, 22, ctypes.byref(q), ctypes.sizeof(q)) else ctypes.get_last_error()  # FileRenameInfoEx
    finally:
        k.CloseHandle(h)
    if error in (1, 50, 87):  # a disk that does not know it
        os.replace(new, path)
    elif error:
        raise ctypes.WinError(error)


def measured():
    """Mean colours read back from every layer on disk."""
    out = {}
    for p in glob.glob(f'{OUT}/*.color.png'):
        try:
            c = np.asarray(Image.open(p).convert('RGB')).astype(float) / 255
        except OSError:
            continue
        out[os.path.basename(p)[:-10]] = [round(float(v), 4) for v in c.mean((0, 1))]
    return out


def drawn(draw, size=N, mode='L', over=2, fill=0):
    """Draw with PIL at a larger size and bring it down. draw(d, s): s = width."""
    im = Image.new(mode, (size * over, size * over), fill)
    draw(ImageDraw.Draw(im), size * over)
    return np.asarray(im.resize((size, size), Image.LANCZOS)).astype(float) / 255


def blur(a, r):
    pad = int(r * 3) + 1
    im = Image.fromarray((np.clip(np.pad(a, pad, mode='wrap'), 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))
    return np.asarray(im)[pad:-pad, pad:-pad].astype(float) / 255
