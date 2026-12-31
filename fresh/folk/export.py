"""Hand all 2,207 people over to the ship: what fresh/app/folk.ts reads, in one folder.

../LikenessLab/.venv/Scripts/python.exe -B fresh/folk/export.py [patches] [near] [heads] [looks] [poses]
run from ../PromenadeLab, whose files it only reads. Without a word: everything.

patches.bin   32 bytes a patch: the 63 dressed bodies at levels 1 to 4, all hats, then every head at levels 2 to 4
near/NAME.bin the same body at level 0, fetched when somebody in it stands close
heads/NAME.bin a head as a few maps, from which folk-head.wgsl makes levels 0 and 1 when somebody is close
arms.bin      how clothes lie over bent limbs (sleeve_give.py), 64 bodies to a table
looks.bin     per person and wardrobe 32 numbers, `Look` in parts.glsl, then the colours each garment was made in, then the eyes
poses.bin     ways to stand (stances.py), sit and lie (poses.py): 77 joints, three rows of four
folk.json     where all that is
"""
import io
import json
import struct
import sys
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

LAB = Path('../PromenadeLab')
FACES = LAB.parent / 'LikenessLab'
OUT = Path('public/fresh-people/folk')
sys.path[:0] = [str(LAB), str(FACES)]
WARDROBE = ('day', 'evening', 'night', 'work', 'bed')
STAND = dict(talk='talk', explain='explain', calm='calm', wait='wait', look='look', cold='cold', up='up', behind='behind', lean='leanA', hold='holdA', leanB='leanB', holdB='holdB')


def patches(meta):
    import refit
    from cuts import PASSENGERS
    from head_coarse import COARSE_COUNTS, COARSE_STRIDE, OUT as COARSE
    from head_parts import HATS, PARTS, colours
    made = np.zeros((32 * 88, 4), 'f4')
    start, bodies, hats = 0, [], []

    def marked(z, level):
        d = z[str(level)].copy()
        d[:, 6] = d[:, 6] & 65535 | z[f'kind{level}'].astype('u4') << 16
        return d
    with open(OUT / 'patches.bin', 'wb') as f:
        for i, name in enumerate(PASSENGERS):
            with np.load(refit.where() / (name + '.npz')) as z:
                made[32 * i:32 * i + 32, 3] = z['center'][1]         # how high the middle of his head is
                levels = [[0, len(z['0'])]]
                for level in range(1, 5):
                    d = marked(z, level)
                    if level == 1:
                        c, kind = colours(d), z['kind1']
                        for k in np.unique(kind):
                            if k < 32:
                                made[32 * i + int(k), :3] = c[kind == k].mean(0)
                    f.write(d.tobytes())
                    levels.append([start, len(d)])
                    start += len(d)
                bodies.append(dict(name=name, height=float(z['center'][3]), levels=levels))
        for i, name in enumerate(HATS):
            with np.load(PARTS / (name + '.npz')) as z:
                levels = []
                for level in range(5):
                    d = marked(z, level)
                    f.write(d.tobytes())
                    levels.append([start, len(d)])
                    start += len(d)
                made[32 * (64 + i):32 * (64 + i) + 32, :3] = z['mean']
                hats.append(dict(name=name, levels=levels))
        with np.load(COARSE) as z:
            names = [str(x) for x in z['names']]
            f.write(z['coarse'].tobytes())
            heads = dict(first=start, stride=COARSE_STRIDE, counts=list(COARSE_COUNTS), names=names)
            start += len(names) * COARSE_STRIDE
            np.savez(OUT / 'made.npz', made=made, eyes=z['eyes'], fit=z['fit'], over=z['over'], skin=z['skin'], scales=z['scales'], names=z['names'])
    meta.update(patches=start, bodies=bodies, hats=hats, heads=heads)


def near(meta):
    import refit
    from cuts import PASSENGERS
    (OUT / 'near').mkdir(exist_ok=True)

    def one(name):
        with np.load(refit.where() / (name + '.npz')) as z:
            d = z['0'].copy()
            d[:, 6] = d[:, 6] & 65535 | z['kind0'].astype('u4') << 16
            (OUT / 'near' / (name + '.bin')).write_bytes(d.tobytes())
    with ThreadPoolExecutor(6) as p:
        list(p.map(one, PASSENGERS))


def heads(meta):
    from light_packet import DIR, HEADER, read_light
    from codec import HEADER as INNER
    (OUT / 'heads').mkdir(exist_ok=True)
    with np.load(OUT / 'made.npz') as z:
        names, scales = [str(x) for x in z['names']], z['scales']

    def one(k):
        name = names[k]
        blob = (DIR / (name + '.llr')).read_bytes()
        grid, rgb, info, labels = read_light(blob)
        inner = blob[HEADER.size + HEADER.unpack_from(blob)[3]:]
        webp = inner[INNER.size + INNER.unpack_from(inner)[8]:]       # the picture as it is stored: a browser reads it too
        r = np.rint(grid / 6e-6).astype('i4')
        assert r.max() < 65536 and webp[:4] == b'RIFF', name
        a, b = zlib.compress(r.astype('<u2').tobytes(), 6), zlib.compress(np.ascontiguousarray(labels, 'u1').tobytes(), 6)
        head = struct.pack('<8If', grid.shape[1], grid.shape[0], labels.shape[1], labels.shape[0], int(info.get('emphasis', True)), len(a), len(b), len(webp), float(scales[k]))
        (OUT / 'heads' / (name + '.bin')).write_bytes(head + a + b + webp)
        return len(a) + len(b) + len(webp)
    with ThreadPoolExecutor(10) as p:
        print('heads', len(names), round(sum(p.map(one, range(len(names)))) / 1e6), 'MB')


def looks(meta):
    import aboard
    import cuts
    from cuts import BODY, CHILD, PASSENGERS
    from head_parts import HATS
    from passengers import dyes
    from walk_assets import SKIN
    with np.load(OUT / 'made.npz') as z:
        made, eyes, fit, over, skin, at = z['made'], z['eyes'], z['fit'], z['over'], z['skin'], {str(n): i for i, n in enumerate(z['names'])}
    A = json.loads((LAB / 'aboard.json').read_text(encoding='utf-8'))
    out, people = [], []
    for key, r in A.items():
        rng = np.random.default_rng([1912, 9, int(key)])
        row = dict(id=int(key), tall=r['tall'], sex=r['sex'], age=r['age'], rank=r['rank'], job=r['job'], wear={})
        if r.get('carried') or r['head'] not in at:
            row['carried'] = True
            people.append(row)
            continue
        row['head'] = at[r['head']]
        for hour in WARDROBE:
            if hour == 'bed':
                # In a berth: his nightclothes if the night has him in them, or else such as passengers.py deals out. Children keep what they have by day.
                w = aboard.of(r, 'night')
                if w['cut'] not in ('robe', 'night'):
                    if r['age'] < 13:
                        w = aboard.of(r, 'day')
                    else:
                        two = ('robe1', 'robe2') if r['sex'] == 'f' else ('night1', 'night2')
                        body = two[int(r['age'] > (40 if r['sex'] == 'f' else 45))]
                        w = dict(w, cut=cuts.cut(body), body=body, dyes={})
                w['hat'] = 'none'
            elif hour not in r:
                continue
            else:
                w = aboard.of(r, hour)
            h, b = at[w['hero']], w['body']
            tall = w['tall'] / BODY[b]['tall']
            o = np.zeros(32, 'u4')
            f = o[4:16].view('f4')
            hat = HATS.index(w['hat']) if w['hat'] not in (None, 'none') else -1
            o[:3] = h, hat + 1, 1 | 2 * (w['hat'] == 'headscarf')     # as Aboard._build_looks in aboard_crowd.py
            o[3] = np.array([1. / tall], 'f4').view('u4')[0]
            if hat >= 0:
                f[:4] = fit[h, hat]
                f[8:10] = over[h, hat]
            f[4:8] = 1., 1., 1., tall
            f[10:12] = 1., 1.
            d = dyes(rng, w)
            d[SKIN] = np.clip(skin[h] * .97, 0, .95) ** (1 / 2.2)
            for g, c in d.items():
                q = np.rint(np.clip(c, 0, 1) * 255).astype('u4')
                o[16 + g] = q[0] | q[1] << 8 | q[2] << 16 | 255 << 24
            row['wear'][hour] = [len(out), PASSENGERS.index(b), hat + 1]
            out.append(o)
        people.append(row)
    out = np.array(out, 'u4')
    with open(OUT / 'looks.bin', 'wb') as f:
        for a in (made.astype('f4'), eyes.astype('f4'), out):
            f.write(a.tobytes())
    meta.update(people=people, looks=dict(made=len(made), eyes=len(eyes), count=len(out)))


def poses(meta):
    from cuts import PASSENGERS
    from stances import STANCES, recorded
    import refit
    row, table = 0, {}
    with open(OUT / 'poses.bin', 'wb') as f:
        def put(name, key, m):
            nonlocal row
            assert m.shape[1:] == (77, 3, 4) and np.isfinite(m).all(), (name, key)
            table.setdefault(name, {})[key] = [row, len(m)]
            f.write(m.astype('f4').tobytes())
            row += len(m) * 77 * 3
        for name in PASSENGERS:
            clips = recorded([name])
            for key, take in STAND.items():
                put(name, key, clips[2 * list(STANCES).index(take)][::2])   # five pictures a second: they hardly move
            own = OUT / 'poses' / (name + '.npz')
            if own.exists():
                with np.load(own) as z:
                    for key in z.files:
                        if z[key].shape[1:] == (77, 3, 4):
                            put(name, key, z[key][::2])
    meta.update(poses=table, fps=5)


def arms(meta):
    """The tables of PromenadeLab (sleeve_give.py), and behind them how trouser legs, skirts and long coats lie on one who
    sits or lies (poses.py)."""
    import sleeve_give
    from cuts import PASSENGERS
    from refit import where
    more = {where(k) / f'{name}-give.npz': (k, OUT / 'poses' / (name + '.npz')) for k in ('legs', 'skirts') for name in PASSENGERS}
    plain, used = np.load, set()

    class Longer(dict):
        def __enter__(self):
            return self

        def __exit__(self, *_):
            return False

    def load(path, *a, **k):
        if path not in more or not more[path][1].exists():
            return plain(path, *a, **k)
        kind, own = more[path]
        with plain(path) as z, plain(own) as y:
            out = Longer({n: z[n] for n in z.files})
            for n in ('bend', 'away'):
                if f'{kind}/{n}' in y.files:
                    out[n] = np.concatenate([z[n], y[f'{kind}/{n}'].astype(z[n].dtype)], 1 if kind == 'legs' else 0)
                    used.add(path)
        assert out['bend'].shape[1 if kind == 'legs' else 0] <= 64, path
        return out
    np.load = load
    try:
        table = sleeve_give.packed(PASSENGERS, 64)
    finally:
        np.load = plain
    table.tofile(OUT / 'arms.bin')
    print(len(used), 'tables of legs and skirts with sitting and lying in them')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / 'folk.json'
    meta = json.loads(path.read_text(encoding='utf-8')) if path.exists() else {}
    want = sys.argv[1:] or ['patches', 'near', 'heads', 'looks', 'poses', 'arms']
    for k in want:
        globals()[k](meta)
        print(k, flush=True)
    path.write_text(json.dumps(meta), encoding='utf-8')


if __name__ == '__main__':
    main()
