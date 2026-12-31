// The bead lamp of the grand staircase: strings of cut-glass beads on a wire
// frame, a gilt rim with a leaf band, three gilt arms from a ceiling plate, a
// leaf boss and a bud. Boat deck and A deck only: see crew/props/bead-bowl.md.
//
// Sizes: camera and circles fitted together to the lamp sold in 2009 (305 mm
// across, 305 high in the sale list). Written here in millimetres of the real
// lamp; `U` makes metres of them, and of the 11-inch size.
//
// Glass and the three forms after `speed` (crew/speed/props/bead-bowl.mjs).
import {place} from '../core.mjs';

let U = .001;
const TAU = Math.PI * 2, STRINGS = 38, PHASE = -.043;
const mm = a => typeof a === 'number' ? a * U : a.map(mm);
// The rows of beads: radius and height of the middle of the bead, its width.
// Widths of the first six rows are measured across four beads each; they fill
// .93 to .99 of the pitch. The lower rows lie touching on the outline.
export const ROWS = [
  [125.9, -127.0, 20.4], [123.6, -146.2, 19.3], [119.6, -164.2, 19.4], [113.2, -181.2, 18.3], [106.0, -195.6, 17.0],
  [97.6, -209.2, 15.0], [87.9, -218.9, 13.9], [78.3, -226.8, 12.4], [69.2, -233.1, 10.9], [61.0, -238.4, 9.6],
  [53.6, -242.9, 8.5], [47.1, -246.7, 7.4], [41.3, -250.0, 6.5], [36.2, -252.8, 5.7], [31.6, -255.2, 5.2]];
// Wires of the frame that run round the bowl, below these rows.
const HOOPS = [1, 3, 5];

const LIT = 'store/lamp-glass', GILT = 'store/ormolu', FRAME = 'store/silver-plate', BEAD = 'store/glass-bead';
const chance = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
// Sides of round things in each form.
const SIDES = {
  near: {ring: 72, small: 40, wire: 72, hoop: 76, rod: 10, roll: 12, bulb: 12, lobe: 8, neck: 20, bud: 5, ties: true},
  plain: {ring: 36, small: 22, wire: 24, hoop: 24, rod: 4, roll: 6, bulb: 8, lobe: 4, neck: 10, bud: 3},
  far: {ring: 12, small: 8, wire: 0, hoop: 0, rod: 0, roll: 0, bulb: 0, lobe: 1, neck: 0, bud: 1},
};

export default {
  name: 'bead-bowl', label: 'Ceiling lamp of cut-glass beads',
  evidence: 'Charles Miller Ltd, 21 October 2009, lot 190 (Olympic, 12 x 12 in, three lamps); metalwork: Anderson & Garland, 24 July 2024, lot 709; places: sale of the Olympic 1935, lots 205-211, 488-495, 3577-3581; Rau 1911',
  status: 'sister', ship: 'Olympic',
  note: 'Number of strings, the upper rows, rim, plate and height measured from a photograph. Silvered wire after a kindred lamp of the Olympic. The lower rows follow the outline. Maker not proved: Perry & Co. are named by the trade.',
  mount: 'ceiling', budget: 3500, wear: 1,
  material: GILT,
  options: {form: 'plain', size: 12},        // size: 12 or 11 inches
  forms: {near: {with: {form: 'near'}, at: 1.2}, far: {with: {form: 'far'}, at: 9}},
  joints: {wire: [0, 0, 0]},
  look: [.10, 0, -.17],
  as: ['stairs/bowl'],
  photos: [
    {file: 'found/bead-bowl/miller2009-190-bead-lamp.jpg', crop: [60, 120, 1920, 2010], note: 'Olympic, sold 2009', light: 'day', shift: true,
      points: [[0, -.0735, -.003, 602, 362], [0, .0735, -.003, 1370, 378], [.0735, 0, -.003, 985, 218], [0, -.1525, -.080, 170, 748], [0, .1525, -.080, 1805, 752], [.1525, 0, -.080, 985, 474], [0, 0, -.303, 972, 1896],
        [0, -.1259, -.127, 307, 965], [0, .1259, -.127, 1645, 965], [.1258, -.0054, -.127, 945, 797], [.1131, -.0049, -.1812, 921, 1106], [.0975, -.0042, -.2092, 950, 1280], [0, -.1060, -.1956, 397, 1338], [0, .1060, -.1956, 1553, 1338]]},
    {file: 'found/survivors/ro_181009022.jpg', crop: [700, 200, 1860, 1380], note: 'The same lamp, standing on its rim', light: 'day'},
    {file: 'found/stairs/rau-grand-staircase-olympic-1911.jpg', crop: [380, 20, 1680, 620], note: 'In place, Olympic 1911', light: 'lamp'}],

  draw(g, p) {
    U = p.with.size === 11 ? .2794 / 305 : .001;
    const n = SIDES[p.with.form], far = p.with.form === 'far';
    metal(g, p, n, far); beads(g, n, far);
    // Where the bulbs are, or the beads do not see it.
    g.lamp(mm([0, 0, -95]), [1, .72, .42], 1.4, .11);
  },
};

// Where each bead hangs: angle and radius, row by row. The strings are uneven
// as on the real lamp, where the gaps of a row differ by .5 to .8 degrees. A
// string leans as a whole, each bead a little more; none may enter its neighbour.
const HUNG = ROWS.map(([r, , d], i) => {
  const a = Array.from({length: STRINGS}, (_, j) => PHASE + (j + (chance(j, 7, 1) - .5) * .13 + (chance(j, 9, 2) - .5) * .012 * i + (chance(j, i, 3) - .5) * .11) / STRINGS * TAU), least = Math.min(d / r * 1.001, TAU / STRINGS * .995);
  for (let n = 0; n < 60; n++) for (let j = 0; j < STRINGS; j++) { const k = (j + 1) % STRINGS, gap = a[k] - a[j] + (k ? 0 : TAU); if (gap < least) { a[j] -= (least - gap) / 2; a[k] += (least - gap) / 2; } }
  return a.map((v, j) => [v, r + (chance(j, i, 5) - .5) * .05 * d]);
});

// Balls of store/glass-bead: the page cuts the facets, bends the light and
// draws the bore. Beads built facet by facet of store/glass-cut were tried: they
// looked like frosted golf balls beside these.
function beads(g, N, far) {
  g.mat(BEAD);
  ROWS.forEach(([r, z, d], i) => {
    // From far off every other string and row is one bead of twice the width:
    // at 9 m that is two pixels.
    if (far && i % 2) return;
    const a = ROWS[Math.max(0, i - 1)], b = ROWS[Math.min(ROWS.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
    if (far) {
      if (b === ROWS[i]) return; // the last row hides behind the boss
      r = (r + b[0]) / 2; z = (z + b[1]) / 2; d += b[2];
      for (let j = 0; j < STRINGS; j += 2) { const t = PHASE + (j + .5) / STRINGS * TAU, c = Math.cos(t), s = Math.sin(t); g.bead(mm([r * c, r * s, z]), mm(d / 2), [o[0] * c, o[0] * s, o[1]]); }
      return;
    }
    HUNG[i].forEach(([t, R], j) => {
      // Each turned a little on its string, so that no two show the same facet.
      const e = t + (chance(i, j, 11) - .5) * .7, up = o[1] + (chance(i, j, 13) - .5) * .12;
      g.bead(mm([R * Math.cos(t), R * Math.sin(t), z]), mm(d / 2), [o[0] * Math.cos(e), o[0] * Math.sin(e), up]);
    });
  });
}

function metal(g, p, N, far) {
  // The wire frame: silvered when new. A flat ring in the rim, hoops, and the
  // small ring above the boss where the strings end.
  if (N.wire) { g.mat(FRAME); g.turn(mm([[112, -113.5], [128, -112.5]]), N.wire); g.turn(mm([[22, -259.5], [33, -258.5]]), 12); }
  if (N.hoop) for (const h of HOOPS) { const a = ROWS[h - 1], b = ROWS[h], r = (a[0] + b[0]) / 2 - 1, z = (a[1] + b[1]) / 2; g.turn(mm([[r, z - .8], [r + .3, z + .8]]), N.hoop);
    // Each string is bound to the hoop where it crosses it.
    if (N.ties) HUNG[h].forEach(([t], j) => { const u = (t + HUNG[h - 1][j][0]) / 2, c = Math.cos(u), s = Math.sin(u), q = r + .8; g.tube(mm([[q * c + .7 * s, q * s - .7 * c, z + 1.8], [q * c - .7 * s, q * s + .7 * c, z - 1.8]]), mm(.7), 3); });
  }
  // The rim: inner mouldings, the leaf band, the roll outside.
  g.mat(GILT); if (!far) g.turn(mm([[127, -108.5], [128, -113], [130.6, -112.2], [131.4, -105.4]]), N.ring, {crease: 80});
  g.turn(mm(far ? [[147.4, -88.6], [152.4, -79.5], [118, -75.5]] : [[147.4, -88.6], [151.6, -86], [152.4, -79.5], [146.5, -75], [118, -75.5]]), N.ring, {crease: 80});
  const s = p.sheet('band'), per = N.ring / 12, rows = far ? [[128, -110], [147.4, -88.6]] : [[131.4, -105.4], [140.6, -98.6], [147.4, -88.6]];
  g.mat(s.mat);
  for (let u = 0; u < 12; u++) g.loft(rows.map(([r, z]) => Array.from({length: per + 1}, (_, j) => { const a = (u + j / per) / 12 * TAU + .045; return mm([r * Math.cos(a), r * Math.sin(a), z]); })), {uv: (i, j) => s.uv(j / per * s.w, (1 - i / (rows.length - 1)) * s.h)});
  // The ceiling plate, the rod down to the boss, three arms.
  g.mat(GILT); g.turn(mm(far ? [[5, -30], [44, -12], [73.5, 0]] : [[5, -34], [23, -27], [44, -12], [66, -9], [72, -8], [73.5, 0]]), N.small, {crease: 45});
  if (N.rod) g.tube(mm([[0, 0, -30], [0, 0, -262]]), mm(4.5), N.rod);
  const arm = far ? [[134, -76], [94, -35], [60, -18]] : [[134, -76], [122, -72], [109, -56], [94, -35], [78, -22], [60, -18]], W = 11, last = arm.length - 1;
  for (let a = 0; a < 3; a++) g.at(place(0, 0, 0, a / 3 * TAU - .27), () => {
    g.loft(arm.map(([r, z], i) => { const q = arm[Math.min(last, i + 1)], o = arm[Math.max(0, i - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]), n = [(o[1] - q[1]) / l * -1.6, (q[0] - o[0]) / l * -1.6]; return mm([[r + n[0], -W, z + n[1]], [r + n[0], W, z + n[1]], [r - n[0], W, z - n[1]], [r - n[0], -W, z - n[1]]]); }), {closeU: true, creaseCol: [0, 1, 2, 3, 4], flip: true});
    // The rolls at both ends, waisted like bobbins.
    if (N.roll) for (const [r, z, k] of [[137, -68, 1], [56, -20, .8]]) g.at(place(mm(r), 0, mm(z)), () => { g.loft([[-13, .2], [-13, 7.6], [0, 6], [13, 7.6], [13, .2]].map(([y, r]) => Array.from({length: N.roll}, (_, j) => mm([r * k * Math.cos(j / N.roll * TAU), y, r * k * Math.sin(j / N.roll * TAU)]))), {closeU: true, creaseRow: [1, 3], flip: true}); });
  });
  // Three lamps hang outward from the plate, between the arms. Seen through the beads.
  if (N.bulb) for (let a = 0; a < 3; a++) g.at(place(0, 0, 0, (a + .5) / 3 * TAU - .27), () => g.at(place(mm(26), 0, mm(-24), 0, {tilt: Math.PI - .42}), () => {
    g.mat('store/brass-lacquered'); g.turn(mm([[14, 0], [13, 30]]), N.bulb);
    g.mat(LIT); g.turn(mm([[12, 30], [27, 66], [20, 86], [1, 96]]), N.bulb);
  }));
  // The boss: eight lobes with rolled tips, then collar and bud.
  const e = p.sheet('leaf'), P = N.lobe, prof = [[12, -277, 0], [22, -272.5, 11], [32, -265, 24], [40, -258, 35], [43, -262.5, 40]].filter((_, i) => !far || i === 0 || i === 3);
  g.mat(e.mat);
  for (let l = 0; l < 8; l++) g.loft(prof.map(([r, z], i) => Array.from({length: P + 1}, (_, j) => {
    const x = j / P * 2 - 1, a = (l + j / P) / 8 * TAU, lobe = far || i < 2 ? 0 : (i - 1) / 3, q = r - 7 * lobe * x ** 4, y = z - 4.5 * lobe * x * x;
    return mm([q * Math.cos(a), q * Math.sin(a), y]);
  })), {uv: (i, j) => e.uv(j / P * e.w, prof[i][2])});
  if (N.neck) { g.mat(GILT); g.turn(mm([[8, -283], [13.8, -279.5], [14.5, -276], [12, -273.5]]), N.neck); }
  const b = p.sheet('bud'), Q = N.bud, shape = [[.3, -304.5, 32], [6.5, -301, 26], [12.5, -294, 17], [13.6, -288.5, 9], [8, -282.5, 0]].filter((_, i) => !far || i % 2 === 0);
  g.mat(b.mat);
  for (let q = 0; q < 4; q++) g.loft(shape.map(([r, z]) => Array.from({length: Q + 1}, (_, j) => { const a = (q + j / Q) / 4 * TAU; return mm([r * Math.cos(a), r * Math.sin(a), z]); })), {uv: (i, j) => b.uv(j / Q * b.w, shape[i][2])});
}
