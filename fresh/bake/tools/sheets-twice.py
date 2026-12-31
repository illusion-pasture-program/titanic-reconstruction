"""Finds sheets that are built twice in one place, once for each side.

  python sheets-twice.py <bake folder> [<ship.json>]

The page draws both and shows whichever comes last, so light or colour of the
hidden side can win. Prints how many points have such a twin, and by part.
"""
import collections
import json
import sys

import numpy as np

folder = sys.argv[1]
nv, ni, lit = [int(v) for v in open(folder + '/bake.txt').readline().split()[1:4]]
g = np.memmap(folder + '/geometry.bin', dtype=np.uint8, mode='r')[:lit * 32].reshape(lit, 32)
pos = np.ascontiguousarray(g[:, :12]).view('<f4')
nrm = np.ascontiguousarray(g[:, 12:15]).view('i1').astype(int)
key = np.round(pos * 1000).astype(np.int64)
full = np.concatenate([key, np.round(nrm / 12).astype(np.int64)], axis=1)
back = np.concatenate([key, np.round(-nrm / 12).astype(np.int64)], axis=1)
kind = np.dtype((np.void, full.dtype.itemsize * 6))
a = np.ascontiguousarray(full).view(kind).ravel()
b = np.ascontiguousarray(back).view(kind).ravel()
twin = np.isin(a, b)
print(f'{twin.sum()} of {lit} points have a twin that faces the other way')
if len(sys.argv) > 2:
    s = json.load(open(sys.argv[2], encoding='utf-8'))
    part = np.ascontiguousarray(g[:, 28:32]).view('<u4').ravel()
    count = collections.Counter((part[twin] & 0x1fff | part[twin] >> 14 & 0xe000).tolist())  # app/bits.ts
    for p, n in count.most_common(25):
        print(n, s['parts'][p].get('id') if p < len(s['parts']) else p)
