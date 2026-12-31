"""Bakes a few places of a draft at several settings and measures each against
a reference. Nothing of the draft is changed: it is read from a copy.

  python trial.py <exe> <copy of a bake folder> <places> <run> [<run> ...]

A place is name=x0,y0,z0,x1,y1,z1 and places are joined by ';'. A run is
name=rays[,KNOB=value...], or name=@file for a light.bin that is there already.
The first run is the reference. BAKE_PLAIN=1 follows every ray to its end and
takes nothing for granted. Results are kept in <folder>/runs/<name>.bin and
used again if they are there; a name that begins with ! is always done anew.
"""
import ctypes
import os
import shutil
import subprocess
import sys

import numpy as np

exe, folder, places, runs = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
places = {p.split('=')[0]: [float(v) for v in p.split('=')[1].split(',')] for p in places.split(';')}
nv, lit = [int(v) for v in open(folder + '/bake.txt').readline().split()[1:4:2]]
g = np.memmap(folder + '/geometry.bin', dtype=np.uint8, mode='r')[:lit * 32].reshape(lit, 32)
pos = np.ascontiguousarray(g[:, :12]).view('<f4')
nrm = np.ascontiguousarray(g[:, 12:15]).view('i1') / 127.0
ni = int(open(folder + '/bake.txt').readline().split()[2])
idx = np.ascontiguousarray(np.memmap(folder + '/geometry.bin', dtype=np.uint8, mode='r')[nv * 32:nv * 32 + ni * 4]).view('<u4').reshape(-1, 3)
idx = idx[np.all(idx < lit, axis=1)]


def areas(inside):
    """What each point stands for, in square metres."""
    t = idx[np.any(inside[idx], axis=1)]
    p = pos[t].astype(float)
    a = np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1) / 6
    sum = np.zeros(lit)
    for k in range(3):
        np.add.at(sum, t[:, k], a)
    return sum


def part(d, w, q):
    o = np.argsort(d)
    c = np.cumsum(w[o])
    return d[o][np.searchsorted(c, q * c[-1])] * 100


out = os.path.join(folder, 'runs')
os.makedirs(out, exist_ok=True)


def bake(name, what):
    if what.startswith('@'):
        return what[1:], ''
    kept = os.path.join(out, name.lstrip('!') + '.bin')
    note = kept + '.txt'
    if name.startswith('!') or not os.path.exists(kept):
        rays, *knobs = what.split(',')
        env = dict(os.environ, BAKE_BOX=' '.join(str(v) for b in places.values() for v in b), **dict(k.split('=') for k in knobs))
        p = subprocess.Popen([env.pop('EXE', exe), folder, rays], env=env, stdout=subprocess.PIPE, text=True)
        t = p.communicate()[0].strip().split('\n')[-1]
        assert p.returncode == 0, name
        # Seconds of all processors together: others may be at work on this machine.
        times = [ctypes.c_ulonglong() for _ in range(4)]
        ctypes.windll.kernel32.GetProcessTimes(int(p._handle), *[ctypes.byref(v) for v in times])
        t += f', processors {(times[2].value + times[3].value) / 1e7:.0f}s'
        shutil.move(folder + '/light.bin', kept)
        open(note, 'w').write(t)
    return kept, open(note).read() if os.path.exists(note) else ''


def light(path, at):
    b = np.memmap(path, dtype=np.uint8, mode='r')[:lit * 8].reshape(lit, 8)[at]
    return [b[:, o + 1] * 2.0 ** (b[:, o + 3].astype(float) - 136) for o in (0, 4)]


got = [(r.split('=', 1)[0], *bake(*r.split('=', 1))) for r in runs]
for name, _, note in got:
    print(f'{name:16} {note}')
for place, b in places.items():
    inside = np.all((pos >= b[:3]) & (pos <= b[3:]), axis=1)
    at = np.flatnonzero(inside)
    ref = light(got[0][1], at)
    up = nrm[at, 2]
    area = areas(inside)[at]
    print(f'\n{place}: {len(at)} points')
    for kind, sel in (('walls', abs(up) < .3), ('ceilings', up < -.9), ('floors', up > .9)):
        for k, what in enumerate(('day', 'lamp')):
            m = sel & (ref[k] > max(np.percentile(ref[k], 10), np.mean(ref[k]) * .05))
            if m.sum() < 50:
                continue
            line = []
            for name, path, _ in got[1:]:
                v = light(path, at)[k][m]
                d = abs(v - ref[k][m]) / ref[k][m]
                line.append(f'{name.lstrip("!")}: {np.median(d) * 100:5.1f} {np.percentile(d, 90) * 100:6.1f} {(v.sum() / ref[k][m].sum() - 1) * 100:+5.1f}')
            print(f'  {kind:8} {what:4} {m.sum():6}  ' + ' | '.join(line))
            # By area, and without the insides of cupboards and hollow walls:
            # what is seen. Points alone count a door knob as much as a wall.
            m = sel & (ref[k] > .2 * np.average(ref[k][sel], weights=area[sel] + 1e-12))
            line = []
            for name, path, _ in got[1:]:
                v, w = light(path, at)[k][m], area[m] + 1e-12
                d = abs(v - ref[k][m]) / ref[k][m]
                line.append(f'{name.lstrip("!")}: {part(d, w, .5):5.1f} {part(d, w, .9):6.1f} {(np.sum(v * w) / np.sum(ref[k][m] * w) - 1) * 100:+5.1f}')
            print(f'    by area {w.sum():6.1f} m2  ' + ' | '.join(line))
