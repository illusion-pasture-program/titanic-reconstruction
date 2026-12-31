"""The chased middle of the dial, out of the plate itself: maps/dial-middle.png.

    python hg_dial.py

The plate beside the Taunay gives the gilt disc 141 pixels across. Its net of leaves
repeats four times round, each quarter alike on both sides, so eight looks at the same
eighth lie in one print. The hands cover some of them (twelve o'clock and three o'clock,
and the boss): those are left out, and the others averaged, which takes away the grain
of the plate and leaves the pattern. What is finer than .8 mm no print shows.
"""
import os

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
PLATE = '../titanic-references/found/clock-honour-glory/surround-front-c1911-beside-taunay.jpg'
X, Y, R = 2440 + 780 + 188.0, 1380 + 114.7, 70.6        # middle and radius of the disc in the plate, px


def main(n=512):
    a = cv2.imread(PLATE, 0).astype(np.float32)
    y, x = np.mgrid[0:n, 0:n]
    x, y = (x + .5) / n * 2 - 1, 1 - (y + .5) / n * 2
    got, much = np.zeros((n, n), np.float32), np.zeros((n, n), np.float32)
    for turn in range(4):
        for flip in (1, -1):
            u, v = flip * x, y
            for _ in range(turn):
                u, v = -v, u
            p = cv2.remap(a, np.float32(X + u * R), np.float32(Y - v * R), cv2.INTER_CUBIC)
            t, r = np.degrees(np.arctan2(u, v)), np.hypot(u, v)
            soft = lambda q, half: np.clip((abs(q) - half - 3 / np.maximum(r, .05)) / 14, .01, 1)
            w = np.float32(np.minimum(soft(t, 6), soft(t - 90, 10)))
            got += p * w
            much += w
    g = got / much
    # Light falls from above left and the disc is a little brighter there: out with the broad part.
    d = g - cv2.GaussianBlur(g, (0, 0), n / 14)
    s = np.sqrt(cv2.GaussianBlur(d * d, (0, 0), n / 10))
    d = np.tanh(1.1 * d / np.maximum(s, 1e-3))
    cv2.imwrite(HERE + '/maps/dial-middle.png', np.clip(d * 110 + 128, 0, 255).astype(np.uint8))


if __name__ == '__main__':
    main()
