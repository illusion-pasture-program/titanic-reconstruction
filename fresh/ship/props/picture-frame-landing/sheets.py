"""Lays the carvings of the frame out for the height and normal maps, and says where each lies.

    python fresh/ship/props/picture-frame-landing/sheets.py <ro_landscapewithruinpainting.jpg>

Photograph: frame of the landscape with a ruin, from Olympic's after grand staircase, now white (found/survivors/).
The canvas is 36 in. high (sale of 1935, lot 3525), which gives the scale. Drops are cut in two, side by side, so
that a picture of 3 to 2 holds them large.
"""
import os
import sys

import cv2 as cv
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
CANVAS = [(263, 307), (806, 306), (811, 970), (269, 972)]     # corners in the photograph, from the upper left
HIGH = 914.4                                                  # mm
WIDE = HIGH * 543 / 664
PX = 3.                                                       # pixels of a straightened piece to the mm: 2.2 times the photograph
# mm from the upper left corner of the canvas, x to the right and y down: x0, y0, x1, y1
BOX = {'left': (-232, -312, -40, 868), 'right': (786, -312, 978, 868), 'crown': (-84, -412, 834, -30)}
CUT = 572                                                     # length of the upper half of a drop; the lower begins LAP before it
LAP = 0


def straight(photo, box):
    x0, y0, x1, y1 = box
    M = cv.getPerspectiveTransform(np.float32(CANVAS), np.float32([[0, 0], [WIDE, 0], [WIDE, HIGH], [0, HIGH]]))
    M = np.float64([[PX, 0, -x0 * PX], [0, PX, -y0 * PX], [0, 0, 1]]) @ M
    return cv.warpPerspective(photo, M, (round((x1 - x0) * PX), round((y1 - y0) * PX)), flags=cv.INTER_CUBIC, borderMode=cv.BORDER_REPLICATE)


def halves(a):
    k = a.shape[0] // 2
    return a[:k], a[k:2 * k]


def lay(pieces):
    """The two drops in four strips on black; the crown on black: both 1536 x 1024."""
    out = {}
    strips = [s for n in ('left', 'right') for s in halves(pieces[n])]
    h = 984; w = round(strips[0].shape[1] * h / strips[0].shape[0]); gap = (1536 - 4 * w) // 5
    a = np.zeros((1024, 1536, 3), np.uint8)
    for i, s in enumerate(strips):
        x = gap + i * (w + gap); a[20:20 + h, x:x + w] = cv.resize(s, (w, h), interpolation=cv.INTER_AREA)
    out['drops'] = a
    c = pieces['crown']; w = 1496; h = round(c.shape[0] * w / c.shape[1]); b = np.zeros((1024, 1536, 3), np.uint8)
    y = (1024 - h) // 2; b[y:y + h, 20:20 + w] = cv.resize(c, (w, h), interpolation=cv.INTER_AREA)
    out['crown'] = b
    return out


def take(name, sheet, size):
    """The piece `name` back out of a map of its sheet, `size` (wide, high)."""
    k = sheet.shape[1] / 1536
    if name == 'crown':
        w, h = 1496, round((BOX['crown'][3] - BOX['crown'][1]) / (BOX['crown'][2] - BOX['crown'][0]) * 1496); y = (1024 - h) // 2
        p = sheet[round(y * k):round((y + h) * k), round(20 * k):round((20 + w) * k)]
        return cv.resize(p, size, interpolation=cv.INTER_CUBIC)
    x0, y0, x1, y1 = BOX[name]
    W, H = round((x1 - x0) * PX), round((y1 - y0) * PX) // 2; h = 984; w = round(W * h / H); gap = (1536 - 4 * w) // 5
    first = 0 if name == 'left' else 2; out = []
    for i in (first, first + 1):
        x = gap + i * (w + gap); out.append(cv.resize(sheet[round(20 * k):round((20 + h) * k), round(x * k):round((x + w) * k)], (size[0], size[1] // 2), interpolation=cv.INTER_CUBIC))
    return np.concatenate(out)


if __name__ == '__main__':
    photo = cv.imdecode(np.fromfile(sys.argv[1], np.uint8), cv.IMREAD_COLOR)
    pieces = {n: straight(photo, b) for n, b in BOX.items()}
    for n, p in pieces.items():
        cv.imwrite(os.path.join(HERE, f'photo-{n}.png'), p); print(n, p.shape)
    for n, p in lay(pieces).items():
        cv.imwrite(os.path.join(HERE, f'sheet-{n}.png'), p)
