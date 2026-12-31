"""Stills of the poses of poses.py with PromenadeLab's own renderer, a seat or mattress put in afterwards by its depth.

From ../PromenadeLab:  ../LikenessLab/.venv/Scripts/python.exe -B fresh/folk/look.py [--check] OUT.png pose[,pose] body [body ...]
"""
import os
import sys
import tempfile
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
LAB = Path('../PromenadeLab')
POSES = HERE.parent.parent / 'public' / 'fresh-people' / 'folk' / 'poses'
SEAT = {'sit-42': .42, 'sit-46': .46, 'sit-50': .50, 'write': .46, 'sit-hang': 0.}


def stage(names, clips, height=720):
    """The renderer with these bodies and, instead of its ways of standing, these clips: a list of (body, frames x 77 x 3 x 4, more tables).
    `more`: kind -> (bend, away), the ways of our own that go behind those of the lab."""
    import refit
    import stances
    from passengers import Passengers, gl
    folder = Path(tempfile.mkdtemp())
    real = refit.where
    for kind in ('legs', 'skirts'):
        (folder / kind).mkdir()
        for n in names:
            for part in ('', '-give'):
                p = real(kind) / f'{n}{part}.npz'
                if p.exists():
                    with np.load(p) as z:
                        q = {k: z[k] for k in z.files}
                    if part:
                        for m, _, more in clips:
                            if m == n and more and kind in more:
                                b, a = more[kind]
                                q['bend'], q['away'] = (np.concatenate([q[k], np.asarray(v, 'f4')], 1 if kind == 'legs' else 0) for k, v in (('bend', b), ('away', a)))
                                break
                    np.savez(folder / kind / p.name, **q)
    refit.where = lambda kind='': folder / kind if kind in ('legs', 'skirts') else real(kind)
    stances.recorded = lambda _: [c for _, c, _ in clips]
    ctx = gl.create_standalone_context(require=450)
    ctx.gc_mode = 'auto'
    s = Passengers(ctx, height)
    refit.where = real
    return s


def person(s, name, clip, turn, seed=3, hat='none'):
    """One of them on the stage doing clip number `clip`."""
    import cuts
    from cuts import CHILD, LADIES, PASSENGERS
    a = np.ones((1, 12), 'f4')
    a[:, :3] = a[:, 4:7] = 0
    w = dict(rank='second', sex='f' if name in LADIES else 'm', cut=cuts.cut(name), hat=hat)
    if name in CHILD:
        w['age'] = 'child' if CHILD[name]['age'] < 13 else 'teen'
    a[:, 7] = 0
    a[:, 9] = turn
    s.crowd(a, seed=seed, who=[w])
    k = PASSENGERS.index(name)
    a[0, 3] = k
    s.look[:, 4:16].view('f4')[:, 7] = 1.                       # at full size, as the poses are made
    if name in CHILD:
        s.look[:, 3] = 0
    s.who.write(s.look, offset=s.made.nbytes)
    a[0, 5] = -1 - (s.jobs + clip)
    s.buffers[0].write(a)


def shot(s, name, clip, turn, seat=None, lie=False, t=1., look=(0., 1.05, 3.6), up=1.72, tilt=.12):
    """Picture as an array. The seat is a box .44 wide under him, or a mattress; drawn over by depth."""
    person(s, name, clip, turn)
    s.camera('stage')
    s.cam, s.yaw, s.pitch, s.focal = look, 0., tilt, look[2] * s.h / up
    s.draw(t, total=1)
    im = np.asarray(s.image().convert('RGB')).astype(float)
    if seat is None and not lie:
        return im
    key = np.frombuffer(s.buffers[4].read(), 'u8').reshape(s.h, s.w)[::-1]
    z = np.where(key == np.uint64(2 ** 64 - 1), 1e8, (key >> np.uint64(33)).astype('u4').view('f4'))
    c, q = np.cos(s.pitch), np.sin(s.pitch)
    V = np.array([[1, 0, 0], [0, c, -q], [0, q, c]])           # view(): columns as given there
    px, py = np.meshgrid(np.arange(s.w) + .5 - s.w / 2, s.h / 2 - np.arange(s.h) - .5)
    ray = np.stack([px / s.focal, py / s.focal, -np.ones_like(px)], -1) @ V
    cs, sn = np.cos(turn), np.sin(turn)
    T = np.array([[cs, 0, sn], [0, 1, 0], [-sn, 0, cs]])       # his own directions
    o, d = np.array(look) @ T, ray @ T
    lo, hi = (np.array([-.45, -.12, -.95]), np.array([.45, 0., 1.05])) if lie else (np.array([-.22, seat - .05, -.20]), np.array([.22, seat, .25]))
    with np.errstate(divide='ignore', invalid='ignore'):
        a, b = (lo - o) / d, (hi - o) / d
    near, far = np.minimum(a, b), np.maximum(a, b)
    k = near.argmax(-1)
    n, f = near.max(-1), far.min(-1)
    on = (n < f) & (n > 0) & (n < z)
    shade = np.array([.75, 1., .6])[k][..., None] * np.array([150, 112, 78])
    im[on] = shade[on]
    return im


def load(name, pose):
    with np.load(POSES / (name + '.npz')) as z:
        more = {k: (z[k + '/bend'], z[k + '/away']) for k in ('legs', 'skirts') if k + '/bend' in z.files}
        return z[pose], more


def main(out, poses, names, turns=(.55, 2.2), check=False, t=1.):
    from PIL import Image
    clips = []
    for n in names:
        for p in poses:
            c, more = load(n, p)
            clips.append((n, c, more))
    s = stage(names, clips)
    rows = []
    for i, n in enumerate(names):
        row = []
        for j, p in enumerate(poses):
            for turn in turns:
                k = i * len(poses) + j
                lie = p.startswith('lie')
                if lie:
                    im = shot(s, n, k, turn - 1.57 if turn < 1 else turn - .6, lie=True, t=t, look=(0., .85, 3.3), up=1.75, tilt=.26)
                    row.append(im[60:, s.w // 2 - 420:s.w // 2 + 420])
                else:
                    im = shot(s, n, k, turn, seat=SEAT[p], t=t)
                    row.append(im[:, s.w // 2 - 290:s.w // 2 + 290])
                if check and turn == turns[0]:
                    against(s, n, clips[k], t)
        h = max(r.shape[0] for r in row)
        rows.append(np.concatenate([np.pad(r, ((h - r.shape[0], 0), (0, 0), (0, 0))) for r in row], 1))
    Image.fromarray(np.concatenate(rows).clip(0, 255).astype('u1')).save(out)
    print(out)


def against(s, name, clip, t):
    """What lay.py has against what the card has."""
    from lay import Body
    n, c, more = clip
    b = Body(name, 2, more)
    f = (t * 10) % len(c)
    laid = b.lay(c[int(f)])
    L = np.frombuffer(s.lies.read(6 * 896 * 16), 'u4').reshape(6, 32, 28, 4)[..., :3].copy().view('f4')
    turn = s.records[0, 9]
    T = np.array([[np.cos(turn), 0, np.sin(turn)], [0, 1, 0], [-np.sin(turn), 0, np.cos(turn)]])
    print(name, 'card against numbers, mm at most:', {k: round(1000 * float(np.abs(L[k] @ T - x).max()), 2) for k, (x, _) in laid.items()})


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    os.chdir(LAB)
    sys.path[:0] = [str(LAB), str(HERE)]
    os.environ['ONLY'] = ' '.join(args[2:])
    main(args[0], args[1].split(','), args[2:], check='--check' in sys.argv)
