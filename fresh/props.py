"""The drawn sheets of the objects: crew/PROPS.md, "The bench and the list".

    python fresh/props.py own <name>      draw one object, on a sheet of its own (the bench does this)
    python fresh/props.py shared [name …] put these objects, or all, on the shared sheets. A build does it
                                          for the objects it sets down, when a file of theirs has changed
    python fresh/props.py shared --anew   the same, everything laid out again from nothing

A maker writes ship/props/<name>.py beside the .mjs. It has a function

    def draw():
        s = Sheet(120, 120, .25)          # strokes.py: mm wide, mm high, mm per pixel
        ...
        return {'dial': (s, MATERIALS)}   # as many pieces as wanted

and nothing else that runs by itself. The .mjs then asks p.sheet('dial') or
p.face('dial', ...). Nobody edits a common file.

On the shared sheets a piece keeps its place for as long as it keeps its size,
so packages built before stay right when others add theirs.
"""
import glob
import hashlib
import importlib.util
import inspect
import json
import os
import re
import sys
import time

os.environ.setdefault('NUMBA_NUM_THREADS', str(max(2, (os.cpu_count() or 4) // 3)))  # leave room for the others

import numpy as np
from PIL import Image
from PIL.PngImagePlugin import PngInfo

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from texlib import OUT, put, remember  # noqa: E402

DIR = os.environ.get('FRESH_PROPS') or os.path.join(HERE, 'ship', 'props')
KEPT = os.path.join(HERE, 'out', 'props', 'drawn')
GAP = 8            # pixels of its own edge round every piece
BIG = 2048
FREE = 512 * 512   # what an object may take without asking `workshop`


def source(name):
    return os.path.join(DIR, name + '.py')


def helpers(name):
    """The common files `_x.py` this drawing names, and those they name in turn.
    A change to one of another maker's must not draw every object again."""
    left = {os.path.basename(p)[:-3]: p for p in glob.glob(os.path.join(DIR, '_*.py'))}
    todo, out = [source(name)], []
    while todo:
        with open(todo.pop(), encoding='utf-8') as f:
            words = set(re.findall(r'\w+', f.read()))
        new = [left.pop(n) for n in sorted(left) if n in words]
        out += new
        todo += new
    # What _carve.py draws is read off a form made in _<piece>.mjs (#1880).
    if any(os.path.basename(p) == '_carve.py' for p in out):
        with open(source(name), encoding='utf-8') as f:
            said = f.read()
        for p in glob.glob(os.path.join(DIR, '_*.mjs')) + glob.glob(os.path.join(DIR, '_*.json')):
            piece = os.path.basename(p)[1:].rsplit('.', 1)[0]
            if piece in (name, 'carve') or re.search(rf'(?<![\w-]){re.escape(piece)}(?![\w-])', said):
                out.append(p)
    return sorted(out)


def stamp(name):
    """Changes when the drawing or the kit does, but not with the packing here:
    drawing everything again takes minutes."""
    h = hashlib.sha1(inspect.getsource(drawing).encode())
    for p in [source(name), os.path.join(HERE, 'strokes.py')] + helpers(name):
        with open(p, 'rb') as f:
            h.update(f.read())
    return h.hexdigest()


def running(pid):
    """os.kill(pid, 0) is no question on Windows: it sends Ctrl+C."""
    if os.name != 'nt':
        try:
            os.kill(pid, 0)
            return True
        except ProcessLookupError:
            return False
        except PermissionError:
            return True
    import ctypes
    k = ctypes.windll.kernel32
    k.OpenProcess.restype = ctypes.c_void_p
    h = k.OpenProcess(0x1000, False, pid)
    if not h:
        return ctypes.GetLastError() == 5
    code = ctypes.c_ulong()
    k.GetExitCodeProcess(ctypes.c_void_p(h), ctypes.byref(code))
    k.CloseHandle(ctypes.c_void_p(h))
    return code.value == 259


def kept(path, s):
    try:
        with np.load(path) as z:
            if str(z['stamp']) == s:
                return {k: (z[k + '/c'], z[k + '/n'], *z[k + '/mm']) for k in z['pieces']}
    except (OSError, KeyError, ValueError):
        pass


def drawn(name):
    """Pieces of one object: {piece: (colour rgba, normal rgba, w mm, h mm)}.
    While one process draws it the others wait for what it keeps."""
    os.makedirs(KEPT, exist_ok=True)
    path, s, lock = os.path.join(KEPT, name + '.npz'), stamp(name), os.path.join(KEPT, name + '.lock')
    mine = False
    for _ in range(3000):
        if (was := kept(path, s)) is not None:
            return was
        try:
            f = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
            os.write(f, str(os.getpid()).encode())
            os.close(f)
            mine = True
            break
        except (FileExistsError, PermissionError):
            try:
                with open(lock) as f:
                    who = f.read().strip()
                age = time.time() - os.path.getmtime(lock)
                if age > 600 or age > 2 and not (who and running(int(who))):
                    os.remove(lock)
            except (OSError, ValueError):
                pass
            time.sleep(.2)
    try:
        # Kept by another between the look and the lock.
        return kept(path, s) or drawing(name, path, s)
    finally:
        if mine:
            try:
                os.remove(lock)
            except OSError:
                pass


def drawing(name, path, s):
    sys.path.insert(0, DIR)
    spec = importlib.util.spec_from_file_location('prop_' + name.replace('-', '_'), source(name))
    m = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = m  # numba's saved code looks its module up by name (#1386)
    spec.loader.exec_module(m)
    out, keep = {}, {'stamp': s}
    for piece, (sheet, mats) in m.draw().items():
        q = sheet.maps(mats, dark=0)
        c = np.dstack([q['colour'], q['rough']])
        n = np.dstack([q['normal'][..., :2] * .5 + .5, q['occ'], q['metal']])
        c, n = ((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8) for a in (c, n))
        px = sheet.px * sheet.over
        out[piece] = (c, n, c.shape[1] * px, c.shape[0] * px)
        keep.update({piece + '/c': c, piece + '/n': n, piece + '/mm': np.array(out[piece][2:])})
    keep['pieces'] = np.array(list(out))
    put(path, lambda f: np.savez(f, **keep))
    return out


class Room:
    """Free places on one sheet, as a list of rectangles that may overlap."""

    def __init__(self, n):
        self.n, self.free = n, [(0, 0, n, n)]

    def take(self, x, y, w, h):
        out = []
        for a, b, c, d in self.free:
            if x >= a + c or x + w <= a or y >= b + d or y + h <= b:
                out.append((a, b, c, d))
                continue
            for r in ((a, b, x - a, d), (x + w, b, a + c - x - w, d), (a, b, c, y - b), (a, y + h, c, b + d - y - h)):
                if r[2] > 0 and r[3] > 0:
                    out.append(r)
        self.free = [r for i, r in enumerate(out) if not any(j != i and r[0] >= q[0] and r[1] >= q[1] and r[0] + r[2] <= q[0] + q[2] and r[1] + r[3] <= q[1] + q[3] and (r != q or j < i) for j, q in enumerate(out))]

    def find(self, w, h):
        fit = [(min(c - w, d - h), max(c - w, d - h), a, b) for a, b, c, d in self.free if c >= w and d >= h]
        if not fit:
            return None
        x, y = min(fit)[2:]
        self.take(x, y, w, h)
        return x, y


class Leaf:
    def __init__(self, name, n, there=False):
        self.name, self.n = name, n
        if there:
            self.c, self.o = (np.array(Image.open(f'{OUT}/{name}.{k}.png').convert('RGBA')) for k in ('color', 'normal'))
            return
        self.c, self.o = np.full((n, n, 4), 77, np.uint8), np.tile(np.array([128, 128, 255, 0], np.uint8), (n, n, 1))

    def put(self, x, y, c, o):
        for to, a in ((self.c, c), (self.o, o)):
            a = np.pad(a, ((GAP, GAP), (GAP, GAP), (0, 0)), mode='edge')
            to[y:y + a.shape[0], x:x + a.shape[1]] = a

    def save(self):
        says = PngInfo()
        says.add_text('maps', 'occlusion metal')
        for kind, a in (('color', self.c), ('normal', self.o)):
            path = f'{OUT}/{self.name}.{kind}.png'
            put(path, lambda f: Image.fromarray(a).save(f, format='PNG', pnginfo=says, compress_level=1))
        remember({self.name: self.c[..., :3].mean((0, 1)) / 255})


def where(sheet, n, x, y, c, w, h):
    r, k = c.shape[:2]
    return dict(sheet=sheet, at=[int(x), int(y)], u=[(x + GAP) / n, (x + GAP + k) / n], v=[1 - (y + GAP + r) / n, 1 - (y + GAP) / n], w=round(float(w), 4), h=round(float(h), 4), pixels=[k, r])


def write(path, what):
    put(path, lambda f: f.write(json.dumps(what, indent=1).encode()))


def own(name):
    pieces = drawn(name)
    for n in (1024, BIG):
        room, at = Room(n), {}
        for k, (c, *_) in sorted(pieces.items(), key=lambda p: -max(p[1][0].shape[:2])):
            at[k] = room.find(c.shape[1] + 2 * GAP, c.shape[0] + 2 * GAP)
        if all(at.values()):
            break
    else:
        raise SystemExit(f'the pieces of {name} do not fit on a sheet of {BIG}: use more mm to a pixel')
    leaf = Leaf('prop-' + name, n)
    for k, (c, o, *_) in pieces.items():
        leaf.put(*at[k], c, o)
    leaf.save()
    write(f'{OUT}/prop-{name}.json', {'places': {name: {k: where(leaf.name, n, *at[k], c, w, h) for k, (c, o, w, h) in pieces.items()}}})
    size = sum(c.shape[0] * c.shape[1] for c, *_ in pieces.values())
    print(f'{name}: {len(pieces)} pieces, {size / 1e6:.2f} M pixels' + (f', more than the {FREE / 1e6:.2f} M an object may take without asking' if size > FREE else ''))


def seen(name):
    """The files a drawing hangs on, with time and size. ship/props.mjs compares
    them itself, and does not start Python at all when none has changed."""
    out = []
    for p in [source(name), os.path.join(HERE, 'strokes.py')] + helpers(name):
        s = os.stat(p)
        out.append([os.path.abspath(p).replace('\\', '/'), int(s.st_mtime_ns // 1000000), s.st_size])
    return out


def shared(wanted=(), anew=False):
    """Packs the `wanted` objects, or all. The others keep the place and the
    picture they have: a build must not wait for what it does not use."""
    path, lock = f'{OUT}/props.json', f'{OUT}/props.lock'
    names = [os.path.basename(p)[:-3] for p in sorted(glob.glob(os.path.join(DIR, '*.py'))) if os.path.basename(p)[0] not in '_.']
    elsewhere = os.path.abspath(DIR) != os.path.join(HERE, 'ship', 'props')      # a test: then nothing of the ship is taken away
    # Drawn before the lock is taken: it may take minutes, and others wait.
    new, stamps, files, bad = {}, {}, {}, {}
    for n in names if anew or not wanted else [n for n in names if n in wanted]:
        try:
            f, s = seen(n), stamp(n)
            new[n], stamps[n], files[n] = drawn(n), s, f
        except BaseException as e:                                      # one maker's fault is his own
            bad[n] = f'{type(e).__name__}: {e}'
    for _ in range(1200):
        try:
            os.close(os.open(lock, os.O_CREAT | os.O_EXCL))
            break
        except (FileExistsError, PermissionError):
            try:                                   # whoever held it is gone: packing takes seconds
                if time.time() - os.path.getmtime(lock) > 60:
                    os.remove(lock)
            except OSError:
                pass
            time.sleep(.1)
    else:
        raise SystemExit('props.json stayed locked')
    try:
        try:
            with open(path) as f:
                was = {} if anew else json.load(f)
        except (OSError, ValueError):
            was = {}
        sheets = was.get('sheets', [])
        there = {s for s in sheets if all(os.path.exists(f'{OUT}/{s}.{k}.png') for k in ('color', 'normal'))}
        places = {n: p for n, p in was.get('places', {}).items() if (n in names or elsewhere) and all(q['sheet'] in there for q in p.values())}
        was_stamps, was_files = was.get('stamps', {}), was.get('files', {})
        same = [n for n in new if n in places and was_stamps.get(n) == stamps[n]]
        if len(same) < len(new) or len(places) < len(was.get('places', {})):
            rooms, todo = {s: Room(BIG) for s in sheets if s in there}, []
            for n, p in places.items():
                for k, q in list(p.items()):
                    if n in new and n not in same and (k not in new[n] or q['pixels'] != [new[n][k][0].shape[1], new[n][k][0].shape[0]]):
                        continue
                    rooms[q['sheet']].take(*q['at'], q['pixels'][0] + 2 * GAP, q['pixels'][1] + 2 * GAP)
            put_down = {}
            for n in new:
                if n in same:
                    continue
                old, places[n] = places.get(n, {}), {}
                for k, (c, *_) in new[n].items():
                    q = old.get(k)
                    if q and q['pixels'] == [c.shape[1], c.shape[0]]:
                        put_down[n, k] = (q['sheet'], *q['at'])
                    else:
                        todo.append((n, k, c.shape))
            for n, k, (h, w, _) in sorted(todo, key=lambda t: -max(t[2][:2])):
                for s in list(rooms) + [f'props-{len(rooms) + 1}']:
                    q = rooms.setdefault(s, Room(BIG)).find(w + 2 * GAP, h + 2 * GAP)
                    if q:
                        put_down[n, k] = (s, *q)
                        break
                else:
                    bad[n] = f'piece {k} is larger than a sheet'
            for s in sorted({p[0] for p in put_down.values()}):
                leaf = Leaf(s, BIG, there=s in there)
                for (n, k), (t, x, y) in put_down.items():
                    if t == s:
                        c, o, w, h = new[n][k]
                        leaf.put(x, y, c, o)
                        places[n][k] = where(s, BIG, x, y, c, w, h)
                leaf.save()
            sheets = list(rooms)
        keep = lambda old, now: {n: v for n, v in {**old, **now}.items() if n in places}
        now = {'sheets': sheets, 'stamps': keep(was_stamps, stamps), 'files': keep(was_files, files), 'places': places}
        if now != was:
            write(path, now)
        print(f'{len(new)} objects looked at, {len(new) - len(same)} laid down anew, {len(places)} on {len(sheets)} shared sheets')
        for n, e in bad.items():
            print(f'!!! {n}: {e}', file=sys.stderr)
    finally:
        os.remove(lock)


if __name__ == '__main__':
    what = sys.argv[1:]
    if what[:1] == ['own'] and len(what) == 2:
        own(what[1])
    elif what[:1] == ['shared']:
        shared([n for n in what[1:] if n[0] != '-'], '--anew' in what)
    else:
        raise SystemExit(__doc__)
