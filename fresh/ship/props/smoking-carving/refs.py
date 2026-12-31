"""Cuts the pictures that the carving of the first-class smoking room was painted from.

    python fresh/ship/props/smoking-carving/refs.py

scroll    Fig. 82 of The Shipbuilder, 1911 (Olympic): the band under the cornice of the fire wall
band      H&W H1548 (Olympic): the band between the consoles of the block, long panel and short
garland   found/survivors/ro_smokingroom__mirror8.jpg and mirror3.jpg: garland of a mirror surround from this room
capital   H&W H1549 (Olympic): capital of the pillar
fall      H&W H1548 and H1549: the falls beside the mirrors of the screens
"""
import os

from PIL import Image, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
REF = '../titanic-references/'
FIG = '../cleanTitanic2/evidence/magazine/figures/p0272_fig_82.jpg'
CUT = {
    'scroll': (FIG, (1940, 675, 2362, 760), 4), 'garland-drawn': (FIG, (1940, 740, 2325, 830), 4),
    'band': (REF + 'harland-wolff/H1548.jpg', (845, 535, 1165, 655), 5),
    'capital': (REF + 'harland-wolff/H1549.jpg', (283, 240, 367, 305), 12),
    'fall': (REF + 'harland-wolff/H1548.jpg', (80, 180, 145, 475), 4),
    'screen': (REF + 'harland-wolff/H1549.jpg', (935, 290, 1165, 480), 5),
    'garland': (REF + 'found/survivors/ro_smokingroom__mirror8.jpg', None, 1), 'garland-middle': (REF + 'found/survivors/ro_smokingroom__mirror3.jpg', None, 1),
}

if __name__ == '__main__':
    for n, (file, box, k) in CUT.items():
        a = Image.open(file).convert('RGB' if box is None else 'L')
        if box: a = ImageOps.autocontrast(a.crop(box), cutoff=.3)
        a.resize((a.width * k, a.height * k), 3).save(os.path.join(HERE, f'ref-{n}.png')); print(n, a.size)
