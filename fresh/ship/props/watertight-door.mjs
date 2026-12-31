// Drop door of bulkhead J, at the after end of a bunker passage: the pattern of
// H1471 and H1487 (Olympic), gear to the right. Which door those show is not
// known: openings of .96 to 1.04 m all fit them. It is judged by them here, but
// for the rods: they show one, from the top of the plate. At J the starboard main
// steam pipe (Plate VI, measured) stands where that cylinder would, so there are
// two lower ones, inferred (lead, on board #1960). Door L has the single one.
// The pattern is in _watertight-door.mjs, the evidence in crew/props/watertight-door.md.
import {door} from './_watertight-door.mjs';

// [x, y, z] of the object, then the pixel in the scan. The door is raised in H1471.
const J = .496, H = 2.038, points = [
  [.045, -J, H, 251, 616], [.045, J, H, 502.5, 616], [.045, J, 0, 491, 1168.5], [.045, -J, 0, 238, 1137],
  [.018, J + .1325, 1.70, 537, 700], [.018, J + .328, 1.70, 590, 700], [.018, J + .23, 1.955, 565, 640], [.018, J + 1.27, 2.30, 866, 545],
  [.130, J + .083, 3.05, 529, 334], [.130, -J - .083, 3.68, 222, 184], [.180, -J - .083, .42, 201, 1034.5], [.180, J + .083, .42, 513, 1060.5],
  [.318, J + .23, 1.06, 557, 888], [.330, J + .50, 2.225, 658, 554], [.365, J + .785, 2.108, 741, 592], [.300, J + 1.06, 2.095, 834, 598],
];
export default door({name: 'watertight-door', w: 2 * J, h: H, hand: 1, rods: 'two', room: 5.77, why: 'the main steam pipe of Plate VI passes too low', where: 'Bulkhead J.', more: {
  photos: [
    {file: 'harland-wolff/H1471.jpg', crop: [150, 0, 906, 1200], note: 'Olympic, raised', light: 'day', shift: true, points},
    {file: 'harland-wolff/H1487.jpg', crop: [130, 100, 888, 1130], note: 'Olympic, let down', light: 'day'}],
}});
