// The capitals of the columns in the halls of the grand staircases, carved oak,
// hung from their top on the beam. Evidence and sizes: crew/props/column-capital.md.
//   order corinthian  the halls under the domes: boat deck forward, A deck aft
//   order ionic       the halls below, and form square for the piers on D
// The carving is in _column-capital.mjs and is worked out once, by
//   node fresh/ship/props/_carve.mjs make capital-corinthian  (-ionic, -square)
import {readFileSync} from 'node:fs';
import {lay} from './_carve.mjs';

const read = n => JSON.parse(readFileSync(new URL(`./_capital-${n}.json`, import.meta.url), 'utf8'));
const CORINTHIAN = read('corinthian'), IONIC = read('ionic'), SQUARE = read('square');
// The sculptures are drawn for a shaft 156 across at its head. The shafts of the
// stairs are 148 there; the pier on D is 220, and its neck is drawn 206 wide.
const K = .95e-3, KQ = 1.068e-3;
// The scrolls of the square one stand further out along the diagonals.
const OUT = 49;
const moved = form => Object.fromEntries(Object.entries(form).filter(([n]) => /scroll|roll/.test(n)).map(([n, k]) => [n, {...k, p: k.p.map((v, i) => i % 3 ? v : v + OUT)}]));

// The slab: plain joinery in the store's oak, so it takes no drawing. Its plan has
// four hollow sides and four cut corners; d is the middle of a cut corner from
// the axis, cut its breadth, mid the middle of a side. The sections are the ones
// of _column-capital.mjs: how far a face stands back, and its height. `far` keeps
// the faces upright: one slanted face for all of them shines by day.
const SLAB = {
  corinthian: {d: 204, cut: 37, mid: 114, section: [[1.5, 0], [0, -2.5], [0, -7], [1.4, -12], [4, -16], [7, -17.2], [7, -22], [11, -23], [13.4, -28], [13.4, -44], [46, -44]], far: [[0, 0], [0, -14], [11, -21], [13.4, -44], [46, -44]]},
  ionic: {d: 172, cut: 35, mid: 99}, square: {d: 217, cut: 35, mid: 134},
};
const LOW = [[1.5, 0], [0, -3], [0, -8], [2.4, -11.5], [7, -13], [9, -14.5], [9, -20.5], [34, -20.5]], LOW_FAR = [[0, 0], [0, -10], [9, -14.5], [9, -20.5], [34, -20.5]];
function slab(g, name, k, f) {
  const {d, cut, mid, section = LOW, far = LOW_FAR} = SLAB[name], n = f === 'near' ? 7 : f === 'far' ? 2 : 4;
  const X = (d + cut / 2) / Math.SQRT2, Y = (d - cut / 2) / Math.SQRT2, h = X - mid, R = (Y * Y + h * h) / (2 * h), end = Math.asin(Y / R), path = [];
  for (let s = 0; s < 4; s++) for (let i = 0; i <= n; i++) { const a = end * (2 * i / n - 1), x = mid + R - R * Math.cos(a), y = R * Math.sin(a), [c, e] = [[1, 0], [0, 1], [-1, 0], [0, -1]][s]; path.push([(x * c - y * e) * k, (x * e + y * c) * k, 0]); }
  g.mat('store/oak'); g.mould((f === 'far' ? far : section).map(([e, z]) => [-e * k, z * k]).reverse(), path, {closed: true, step: 1});
}

// Points of the Corinthian one found on plate 8468, whose corner between +x and
// +y stands towards the camera: [along that corner, to its right, height] in mm,
// and the place in a cutting of the plate at 1.35.
const SEEN = [
  [204, -18.5, -5, 445, 46], [204, 18.5, -5, 540, 46], [18.5, -204, -5, 22, 183], [18.5, 204, -5, 962, 206],   // corners of the slab
  [15, -165, -80, 118, 340], [15, 165, -80, 862, 365],                                                         // eyes of the large scrolls
  [101.5, -65.3, -71, 345, 278], [101.5, 65.3, -71, 648, 283],                                                 // of the small ones
  [0, -87.8, -242, 311, 735], [0, 87.8, -242, 703, 735], [87.8, 0, -242, 503, 690],                            // the ring
].map(([a, b, z, x, y]) => [(a - b) * Math.SQRT1_2 * K, (a + b) * Math.SQRT1_2 * K, z * K, 3380 + x / 1.35, 1320 + y / 1.35]);
// The same of the Ionic one on plate 13235, whose palmette on +x stands towards
// the camera: x, y, height, and the place in a cutting at 2.6, shown at 1 : 1.1095.
const SEEN2 = [
  [101, 73, -62, 620, 225], [101, -73, -62, 238, 185],                    // eyes of the scrolls
  [124.5, 101.8, -27.2, 772, 158], [133.9, 109.2, -6, 806, 72],             // roll and slab at the right corner
  [82, 0, -142, 388, 428], [104, 0, -42, 425, 112],                      // button of the palmette, the large egg
  [50.7, 72.4, -171, 518, 540], [47.6, 68, -76, 487, 245],                // ring and fillets, their right end
].map(([a, b, z, x, y]) => [a * K, b * K, z * K, 1380 + x * 1.1095 / 2.6, 4450 + y * 1.1095 / 2.6]);

export default {
  name: 'column-capital', label: 'Carved capital of the hall columns',
  evidence: 'Rau, Olympic 1911: Library of Congress masters 8468 (boat deck, Corinthian) and 13235 (A deck, Ionic); H1576, Olympic, after stair; Shipbuilder 1911 Fig. 77 for the pier on D; columns of the after stair photographed before their sale (rmsolympic.org)',
  status: 'sister', ship: 'Olympic',
  note: 'Two orders, by the hall. Outline, number and place of leaves, scrolls, eggs and palmettes measured from the plates; how the leaves are cut within their outline, the backs, and the neck of the square one are inferred.',
  mount: 'ceiling', budget: 5000, wear: 1,
  material: 'store/oak-carved',
  options: {order: 'ionic', form: 'round', detail: 'full'},
  forms: {near: {at: 2, with: {detail: 'near'}, budget: 15000}, far: {at: 6, with: {detail: 'far'}, budget: 1000}},
  look: [0, 0, -.11],
  as: ['stairs/capital', 'stairs/capital-square'],
  photos: [
    // The bench takes its camera from the first that has points: put the other in
    // front to see order=corinthian from the photographer's place.
    {file: 'found/balustrade-bay/rau-grand-stairway-second-landing-loc-master-13235.tif', crop: [1370, 4430, 1770, 4755], note: 'Olympic 1911, Rau: A deck. Ionic', light: 'day', shift: true, points: SEEN2},
    {file: 'found/balustrade-bay/rau-main-stairway-loc-master-8468.tif', crop: [3350, 1300, 4150, 1950], note: 'Olympic 1911, Rau: boat deck. Corinthian', light: 'day', shift: true, points: SEEN},
    {file: 'found/cherub-torch/olympic-after-stair-cherub-H1576-4929.jpg', crop: [3980, 1270, 4340, 1540], note: 'Olympic 1911, H1576: after stair. Ionic', light: 'day'}],

  draw(g, p) {
    const f = p.with.detail, seg = f === 'near' ? 40 : f === 'far' ? 12 : 22; if (!CORINTHIAN[f]) throw Error(`no form ${f}`);
    const turn = (k, pts, n = seg) => g.turn(pts.map(([r, z]) => [r * k, z * k]), n);
    if (p.with.form !== 'square') slab(g, p.with.order, K, f); else {
      slab(g, 'square', KQ, f);
      lay(g, p, SQUARE[f], {scale: KQ}); lay(g, p, moved(IONIC[f]), {scale: KQ});
      // Fillets under the eggs, and the ring at the foot of the neck: mitred, the grain along each side.
      g.mat('store/oak'); const h = 103 * KQ, ring = pts => g.mould(pts.map(v => v.map(x => x * KQ)), [[h, -h, 0], [h, h, 0], [-h, h, 0], [-h, -h, 0]], {closed: true, step: .3});
      ring([[0, -165], [0, -164], ...(f === 'far' ? [[8, -165], [8, -177]] : [[4, -164], [8, -165.4], [10, -169.5], [8, -173.6], [4, -175], [4, -181], [2.6, -183]]), [0, -187]].reverse());
      ring(f === 'far' ? [[0, -90], [4, -88], [4, -74]] : [[0, -90], [2.4, -88.6], [2.4, -84.6], [.8, -84], [3.6, -83], [3.6, -79], [2, -78.4], [5, -77.4], [5, -73.6]]);
      ring([[11, -50], [11, -20]]);   // behind the channel of the scrolls
      return;
    }
    if (p.with.order === 'corinthian') {
      lay(g, p, CORINTHIAN[f], {scale: K});
      g.mat('store/oak-carved'); turn(K, f === 'far' ? [[78, -236], [86, -90], [111, -44]] : [[78, -236], [81, -130], [92, -75], [111, -44]], f === 'near' ? 16 : f === 'far' ? 8 : 10);   // the bell, behind the leaves
      g.mat('store/oak'); turn(K, f === 'far' ? [[78, -258], [86, -248], [86, -238], [78, -235]] : f === 'full' ? [[78, -262], [78.4, -255], [82.4, -254], [82.4, -250.2], [80, -249.6], [86, -247.6], [87.8, -242], [85, -237], [78, -235]] : [[78, -262], [78.4, -256], [82.4, -254.4], [82.4, -250.6], [79.6, -249.6], [84, -248.6], [87.4, -245], [87.8, -241.8], [86.4, -238.4], [83, -236], [78, -235]]);
      return;
    }
    if (p.with.order !== 'ionic') throw Error(`no order ${p.with.order}`);
    lay(g, p, IONIC[f], {scale: K}); g.mat('store/oak');
    turn(K, [[84, -50], [84, -20]], f === 'near' ? 16 : 8);   // behind the channel of the scrolls
    turn(K, f === 'far' ? [[78, -90], [82, -88], [82, -74]] : [[78, -90], [80.4, -88.6], [80.4, -84.6], [78.8, -84], [81.6, -83], [81.6, -79], [80, -78.4], [83, -77.4], [83, -73.6]]);
    turn(K, f === 'far' ? [[77.3, -203], [78, -199], [78, -188], [87, -178], [87, -168], [78, -164]] : [[77.3, -203], [78, -199], [78, -187], [78.6, -184], [82.4, -182.6], [82.4, -178.8], [80, -177.8], [84.4, -176.6], [88, -173], [88.4, -170], [87, -166.6], [83.6, -164.6], [78, -164]]);
  },
};
