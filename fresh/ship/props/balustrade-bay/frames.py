"""Cuts the castings out of Rau's two plates: the pictures the maps were asked for.
    python fresh/ship/props/balustrade-bay/frames.py
Figure 1 of each is the boat deck plate, seen from in front: it says where every
form lies. Figure 2 is the lower left flight on A deck, the same castings in full
light, a little from below: it shows what lies in the dark on the first.
Writes medal-1.png, medal-2.png, leaves-1.png, leaves-2.png beside this file.
"""
import os

import cv2 as cv
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
FOUND = '../titanic-references/found/balustrade-bay/'
BOAT, HALL = FOUND + 'rau-main-stairway-loc-master-8468.tif', FOUND + 'rau-grand-stairway-second-landing-loc-master-13235.tif'
PX = 8                                                     # pixels to a mm in the frames
# Outlines are read on enlarged cuts: the corner of the cut and its scale.
MEDAL = dict(at=(6300, 5230), k=1000 / 260, mm=1 / 6.2, mid=(478, 868), size=(142, 240))
BOW = dict(at=(6150, 5040), k=1500 / 540, mm=.2214, mid=(765, 330), size=(312, 124))
FOOT = dict(at=(6240, 5730), k=1400 / 380, mm=.1655, mid=(678, 424), size=(204, 112))
BOW_LINE = [(690, 590), (686, 545), (655, 520), (625, 490), (600, 450), (625, 450), (640, 440), (600, 400), (565, 378), (520, 384), (490, 384), (455, 372), (432, 345), (428, 300), (440, 270), (395, 252), (385, 235), (365, 238), (360, 290), (335, 325), (280, 345), (190, 330), (130, 318), (88, 285), (72, 292), (66, 262), (90, 250), (84, 190), (86, 140), (125, 100), (180, 80), (330, 88), (420, 104), (490, 100), (484, 72), (510, 95), (545, 88), (620, 125), (665, 185), (690, 190), (676, 160), (690, 115), (730, 88), (780, 92), (805, 105), (840, 90), (872, 105), (884, 140), (870, 180), (900, 180), (960, 130), (1040, 78), (1092, 66), (1104, 88), (1165, 98), (1175, 82), (1235, 78), (1290, 62), (1340, 82), (1390, 135), (1416, 200), (1410, 260), (1378, 305), (1320, 325), (1270, 302), (1238, 268), (1222, 235), (1180, 240), (1130, 245), (1132, 310), (1112, 352), (1090, 330), (1040, 300), (1000, 320), (960, 350), (935, 400), (915, 450), (890, 545), (846, 550), (846, 590)]
FOOT_LINE = [(165, 700), (120, 655), (98, 590), (120, 530), (170, 500), (225, 490), (200, 440), (230, 385), (300, 360), (340, 375), (370, 430), (425, 470), (420, 430), (470, 360), (505, 345), (530, 370), (575, 330), (560, 285), (515, 230), (485, 150), (495, 108), (540, 100), (575, 130), (620, 112), (700, 108), (780, 105), (840, 108), (872, 180), (865, 260), (820, 318), (800, 330), (870, 345), (920, 400), (920, 355), (950, 370), (995, 460), (1010, 410), (1080, 345), (1130, 318), (1180, 335), (1230, 410), (1190, 440), (1175, 470), (1230, 505), (1262, 600), (1250, 670), (1180, 725), (1060, 715), (990, 690), (940, 690), (860, 690), (815, 700), (780, 742), (690, 745), (630, 725), (590, 680), (500, 690), (430, 695), (360, 725), (240, 730)]

BOW_HALL = [(1325, 552), (1322, 515), (1300, 470), (1285, 420), (1262, 395), (1222, 375), (1210, 350), (1180, 340), (1165, 358), (1180, 410), (1150, 424), (1112, 408), (1100, 370), (1085, 335), (1060, 325), (1060, 300), (1012, 296), (1006, 330), (1000, 372), (940, 405), (850, 418), (765, 390), (735, 345), (716, 290), (712, 240), (735, 195), (790, 165), (860, 148), (980, 143), (1085, 140), (1190, 145), (1270, 180), (1345, 240), (1355, 195), (1375, 172), (1402, 165), (1404, 135), (1430, 122), (1480, 128), (1530, 128), (1552, 160), (1548, 180), (1590, 182), (1625, 140), (1700, 113), (1722, 130), (1790, 112), (1900, 105), (1985, 115), (2035, 155), (2058, 215), (2050, 270), (2035, 320), (2000, 355), (1910, 378), (1850, 355), (1815, 310), (1830, 285), (1800, 240), (1765, 255), (1730, 275), (1750, 300), (1758, 350), (1735, 395), (1700, 380), (1690, 330), (1650, 300), (1600, 325), (1565, 355), (1545, 390), (1515, 470), (1490, 510), (1445, 518), (1438, 552)]
FOOT_HALL = [(1375, 782), (1300, 768), (1262, 725), (1225, 655), (1240, 635), (1275, 640), (1300, 620), (1350, 622), (1385, 632), (1440, 640), (1485, 680), (1506, 730), (1502, 775), (1535, 785), (1595, 820), (1600, 815), (1655, 785), (1730, 790), (1780, 830), (1802, 865), (1755, 890), (1690, 905), (1660, 925), (1700, 915), (1755, 935), (1782, 985), (1765, 1035), (1710, 1062), (1650, 1050), (1600, 1010), (1550, 950), (1545, 990), (1500, 1012), (1455, 1010), (1450, 1040), (1410, 1052), (1370, 1030), (1290, 1000), (1245, 960), (1225, 970), (1195, 1020), (1140, 1050), (1060, 1048), (985, 1030), (955, 970), (950, 935), (985, 915), (1050, 922), (1110, 950), (1130, 940), (1105, 890), (1040, 850), (985, 815), (1000, 780), (1050, 768), (1110, 785), (1160, 830), (1185, 870), (1200, 810), (1250, 775), (1310, 762)]


def plate(path, box, blur=.6):
    a = np.float32(Image.open(path).convert('L').crop(box)) / 255
    return cv.GaussianBlur(a, (0, 0), blur)


def tone(a, inside):
    lo, hi = np.percentile(a[inside], (1, 99.6))
    return np.clip((a - lo) / (hi - lo), 0, 1) ** .72


def cut(piece, line=None):
    """One casting of the boat deck plate on black, PX to a mm."""
    (ax, ay), k, mm, (mx, my), (w, h) = piece['at'], piece['k'], piece['mm'], piece['mid'], piece['size']
    W, H = w * PX, h * PX
    s = 1 / mm / k / PX                                    # pixels of the frame to those of the plate
    a = plate(BOAT, (6000, 4900, 6900, 6100))
    M = np.float32([[s, 0, ax + mx / k - 6000 - W / 2 * s], [0, s, ay + my / k - 4900 - H / 2 * s]])
    out = cv.warpAffine(a, M, (W, H), flags=cv.INTER_CUBIC | cv.WARP_INVERSE_MAP)
    m = np.zeros((H, W), np.uint8)
    if line is None:
        cv.ellipse(m, (W // 2, H // 2), (round(65.5 * PX), round(115 * PX)), 0, 0, 360, 255, -1)
    else:
        cv.fillPoly(m, [np.int32([((x - mx) * mm * PX + W / 2, (y - my) * mm * PX + H / 2) for x, y in line])], 255)
    return tone(out, m > 0) * cv.GaussianBlur(np.float32(m) / 255, (0, 0), 3)


def hall(marks, size, mask=None):
    """From the A deck plate: three marks [x, y on the plate, x, y in mm of the frame]."""
    m = np.float32(marks)
    W, H = size[0] * PX, size[1] * PX
    a = plate(HALL, (2900, 6200, 3700, 7250), .8)
    M = cv.getAffineTransform(m[:, 2:] * PX, m[:, :2] - np.float32([2900, 6200]))
    out = cv.warpAffine(a, M, (W, H), flags=cv.INTER_CUBIC | cv.WARP_INVERSE_MAP)
    inside = np.ones((H, W), bool)
    if mask:
        q = np.zeros((H, W), np.uint8)
        cv.ellipse(q, (W // 2, H // 2), (mask[0] * PX, mask[1] * PX), 0, 0, 360, 255, -1)
        inside = q > 0
    return tone(out, inside) * (cv.GaussianBlur(np.float32(inside), (0, 0), 3))


def save(name, a):
    Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255)).save(os.path.join(HERE, name))


if __name__ == '__main__':
    save('medal-1.png', cut(MEDAL))
    # The ring about it is 945 by 1640 dots here and 148 by 252 mm: hardly foreshortened.
    t = lambda x, y: (3060 + x * 280 / 1200, 6500 + y * 280 / 1200)
    save('medal-2.png', hall([(*t(617 - 472, 957), 71 - 74, 120), (*t(617 + 472, 957), 71 + 74, 120), (*t(617, 957 + 820), 71, 120 + 126)], (142, 240), (68, 119)))
    both = np.zeros((248 * PX, 320 * PX), np.float32)
    a, b = cut(BOW, BOW_LINE), cut(FOOT, FOOT_LINE)
    both[4 * PX:4 * PX + a.shape[0], 4 * PX:4 * PX + a.shape[1]] = a
    both[132 * PX:132 * PX + b.shape[0], 58 * PX:58 * PX + b.shape[1]] = b
    save('leaves-1.png', both)
    u = lambda x, y: (2900 + x * 800 / 1500, 6200 + y * 800 / 1500)
    # The slope taken out, each by itself: its two ends, and its middle below or above.
    both = np.zeros((248 * PX, 320 * PX), np.float32)
    a = hall([(*u(150, 600), 14, 53), (*u(915, 290), 306, 53), (*u(565, 625), 160, 121)], (312, 126))
    b = hall([(*u(340, 1787), 6, 106), (*u(825, 1527), 198, 106), (*u(580, 1380), 101, 8)], (204, 112))
    both[4 * PX:4 * PX + a.shape[0], 4 * PX:4 * PX + a.shape[1]] = a
    both[132 * PX:132 * PX + b.shape[0], 58 * PX:58 * PX + b.shape[1]] = b
    # Garland, bars and hairs of the plate are left out. Read on leaves-2 at .5544 of its size, 661 to the right.
    m = np.zeros(both.shape, np.uint8)
    for line in (BOW_HALL, FOOT_HALL):
        cv.fillPoly(m, [np.int32([((x - 661) / .5544, y / .5544) for x, y in line])], 255)
    save('leaves-2.png', both * cv.GaussianBlur(np.float32(m) / 255, (0, 0), 3))
