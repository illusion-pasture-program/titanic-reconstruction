"""Traces the figures of two wall cloths of B deck into outlines: suites-cloth.json.

    python fresh/textures/suites_trace.py        # writes the outlines, needs the prints

As textures/first_silk.py did for B-58: repeats of one print are brought over each
other and averaged, the middle tone is taken as the edge, and the edge is written
as outlines in millimetres. No pixel of a photograph goes into a layer.

B-60, H1726 (st0227, 3,800 dots): a repeat is 465 by 533 dots, .67 by .74 m, the
figure is its own mirror image, so both halves are averaged, and the next one with
them. The part taken lies clear of lamp, sofa and frame.
B-59, H1732 (st0223, 6,000 dots): a repeat is 834 dots, .72 m, across (.57 of its own
likeness, nothing else over .08). Up the wall no second repeat is seen in the .82 m
between dado and cornice, so it is at least that high: here it is cut at that height,
and the cut lies behind the cap of the dado, where the picture has it too.
"""
import json
import os

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SEEN = '../cleanTitanic2/evidence/video-every-picture/sources/'


def even(a, wide):
    """The figure without the light of the room: middle taken off, swing brought to one."""
    a = a.astype(np.float32)
    d = a - cv2.GaussianBlur(a, (0, 0), wide)
    return d / (np.sqrt(cv2.GaussianBlur(d * d, (0, 0), wide)) + 3)


def outlines(f, w, h, least):
    """Edges of what lies over the middle, in fiftieths of a millimetre, from the upper left."""
    k = 3
    big = cv2.GaussianBlur(cv2.resize(f, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC), (0, 0), 2.2)
    m = (big > 0).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=4)
    for i in range(1, n):
        if st[i, 4] < least * k * k: m[lab == i] = 0
    n, lab, st, _ = cv2.connectedComponentsWithStats(1 - m, connectivity=4)
    for i in range(1, n):
        if st[i, 4] < least * k * k: m[lab == i] = 1
    c, _ = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    sx, sy = w * 50 / m.shape[1], h * 50 / m.shape[0]
    return [[int(round(v)) for x, y in cv2.approxPolyDP(q, 1.1, True)[:, 0] for v in ((x + .5) * sx, (y + .5) * sy)] for q in c if len(q) > 8]


def main():
    out = {}
    a = even(cv2.imread(SEEN + 'st0227__commons.jpg', 0), 60)
    P, Q, x0, y0 = 465, 533, 2774, 1084
    one = a[y0:y0 + Q, x0:x0 + P]
    s, n = np.zeros_like(one), np.zeros_like(one)
    for r, x in ((one, x0),):
        keep = np.ones_like(r)
        keep[:, :22] = 0                                   # the bead of the frame
        for b, k in ((r, keep), (r[:, ::-1], keep[:, ::-1])):
            s += b * k
            n += k
    f = s / np.maximum(n, 1)
    # The edges of the repeat are brought together over a few dots.
    out['damask'] = {'mm': [670, 740], 'figure': outlines(cv2.GaussianBlur(f, (0, 0), 1.0), 670, 740, 14)}
    a = even(cv2.imread(SEEN + 'st0223__commons.jpg', 0), 70)
    P, x0, y0, y1 = 834, 1392, 992, 1934
    f = (a[y0:y1, x0:x0 + P] + a[y0 - 0:y1, x0 - P:x0]) / 2
    lamp = a[y0:y1, x0:x0 + P]                             # the left repeat has the lamp in it
    f[:760, :120] = lamp[:760, :120]
    f[:, 0:] = np.where(np.arange(P)[None] < 220, lamp, f)
    out['floral'] = {'mm': [725, 819], 'figure': outlines(cv2.GaussianBlur(-f, (0, 0), 1.3), 725, 819, 26)}
    with open(os.path.join(HERE, 'suites-cloth.json'), 'w') as q:
        json.dump(out, q, separators=(',', ':'))
    for k, v in out.items():
        print(k, len(v['figure']), 'outlines', sum(map(len, v['figure'])) // 2, 'points')


if __name__ == '__main__':
    main()
