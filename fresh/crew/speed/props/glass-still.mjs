// TRIAL by `speed`, for the glass of app/glass.wgsl and nothing else: a
// tumbler, a carafe with water, a drop of an electrolier, a thick cut bowl and a
// bevelled looking glass on a board. Not an object of the ship: sizes of tumbler
// and carafe are those of list.json, the rest are made up to show the material.
//
//   node fresh/bench.mjs glass-still --dir fresh/crew/speed/props
import {place} from '../../../ship/core.mjs';

const TAU = Math.PI * 2, BLOWN = 'store/glass-blown', SMOOTH = 'store/glass-smooth', CUT = 'store/glass-cut';

export default {
  name: 'glass-still', label: 'Trial of glass', evidence: 'none: a trial of materials', status: 'inferred', ship: 'none',
  note: 'Not an object of the ship.', mount: 'table', budget: 12000, wear: 0, solid: true, material: 'store/mahogany', look: [.02, 0, .10],
  draw(g) {
    g.mat('store/mahogany'); g.box([-.16, -.34, 0], [.16, .34, .02], {bevel: .004});
    // Something behind and under the glass, to see it bent and tinted.
    g.mat('store/linen-white'); g.quad([-.15, -.10, .0205], [.30, 0, 0], [0, .34, 0]);
    g.at(place(.02, .16, .021), () => tumbler(g));
    g.at(place(-.02, .02, .021), () => carafe(g));
    g.at(place(.06, -.12, .021), () => bowl(g));
    g.at(place(.05, .27, .16), () => drop(g));
    g.at(place(-.14, -.23, .022), () => bevelled(g, .19, .26, .019));
  },
};

// Outside and inside are two walls, as in the real thing, and a thick foot.
function tumbler(g) {
  g.mat(BLOWN);
  g.turn([[.0290, .001], [.0300, .004], [.0350, .090]], 32, {crease: 60});
  g.turn([[.0335, .0895], [.0285, .012], [.0002, .011]], 32, {crease: 60});
  g.mat(SMOOTH); g.turn([[.0350, .090], [.0350, .0906], [.0335, .0906], [.0335, .0895]], 32);
  g.turn([[.0002, .001], [.0290, .001], [.0285, .012], [.0002, .011]], 32, {crease: 40});
}
function carafe(g) {
  const wall = [[.036, .001], [.050, .012], [.0535, .040], [.050, .075], [.036, .108], [.020, .135], [.0165, .160], [.0170, .195], [.0250, .220]];
  g.mat(BLOWN); g.turn(wall, 36, {crease: 60});
  // Water to half its height: solid, smooth, faintly green in depth.
  g.mat(SMOOTH); g.turn([[.0002, .004], [.034, .004], [.047, .014], [.0505, .040], [.0475, .074], [.0465, .078], [.0002, .078]], 36, {crease: 40});
}
function bowl(g) {
  g.mat(CUT);
  g.turn([[.0002, .000], [.030, .000], [.034, .006], [.056, .032], [.066, .058], [.062, .060], [.051, .034], [.028, .013], [.0002, .011]], 24, {crease: 20});
}
// A drop of eight sides and a small ball over it, each side flat.
function drop(g) {
  g.mat(SMOOTH);
  const ring = (r, z) => Array.from({length: 8}, (_, j) => [r * Math.cos(j / 8 * TAU), r * .62 * Math.sin(j / 8 * TAU), z]);
  g.loft([ring(.0004, -.052), ring(.0155, -.012), ring(.0125, .004), ring(.0004, .014)], {closeU: true, creaseCol: [0, 1, 2, 3, 4, 5, 6, 7, 8], creaseRow: [1, 2]});
  g.mat('store/brass-lacquered'); g.tube([[0, 0, .012], [0, 0, .055]], .0009, 6); g.tube([[0, 0, .055], [-.10, 0, .055], [-.12, 0, -.14]], .003, 8);
}
// The bevel is ground flat, six degrees off the face: it needs no material of
// its own, only its true slope.
function bevelled(g, w, h, b) {
  const drop = b * Math.tan(6 * Math.PI / 180), o = [[0, 0], [w, 0], [w, h], [0, h]], i = [[b, b], [w - b, b], [w - b, h - b], [b, h - b]];
  const at = ([y, z], x) => [x - z * .12, y, z];
  g.mat('store/mirror'); g.quad(at(i[0], drop), [0, w - 2 * b, 0], [-(h - 2 * b) * .12, 0, h - 2 * b]);
  for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; g.loft([[at(o[k], 0), at(o[n], 0)], [at(i[k], drop), at(i[n], drop)]], {creaseCol: [0, 1], creaseRow: [0, 1]}); }
  g.mat('store/mahogany'); g.quad([-.004 - h * .12, w, h], [0, -w, 0], [h * .12, 0, -h]);
}
