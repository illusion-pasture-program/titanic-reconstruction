// TRIAL by `speed` of the bead lamp with glass one looks into and three forms.
// The lamp itself is fresh/ship/props/bead-bowl.mjs, by its own maker: rim,
// plate, arms, boss and bud below are his, only their numbers of sides differ
// by form. Used with FRESH_TRIAL=fresh/crew/speed/props for one build.
import {place} from '../../../ship/core.mjs';
import real, {ROWS} from '../../../ship/props/bead-bowl.mjs';

let U = .001;
const TAU = Math.PI * 2, STRINGS = 38, PHASE = -.043;
const mm = a => typeof a === 'number' ? a * U : a.map(mm);
const HOOPS = [1, 3, 5], LIT = 'store/lamp-glass', GILT = 'store/ormolu', FRAME = 'store/silver-plate', GLASS = 'store/glass-bead';
const SIDES = {
  near: {ring: 60, small: 36, wire: 72, hoop: 76, rod: 10, roll: 12, bulb: 12, lobe: 6, neck: 20, bud: 5},
  plain: {ring: 36, small: 22, wire: 24, hoop: 24, rod: 4, roll: 6, bulb: 8, lobe: 4, neck: 10, bud: 3},
  far: {ring: 12, small: 8, wire: 0, hoop: 0, rod: 0, roll: 0, bulb: 0, lobe: 1, neck: 0, bud: 1},
};

export default {
  ...real, evidence: real.evidence, options: {...real.options, form: 'plain'}, budget: 3500,
  forms: {near: {with: {form: 'near'}, at: 1.2}, far: {with: {form: 'far'}, at: 9}},
  materials: {},
  draw(g, p) {
    U = p.with.size === 11 ? .2794 / 305 : .001;
    const n = SIDES[p.with.rich ? 'near' : p.with.form];
    metal(g, p, n, p.with.form === 'far');
    // A ball of glass for each bead. From far off every other string and row is
    // one bead of twice the width: at 9 m that is two pixels.
    const far = p.with.form === 'far';
    g.mat(GLASS);
    ROWS.forEach(([r, z, d], i) => {
      if (far && i % 2) return;
      const a = ROWS[Math.max(0, i - 1)], b = ROWS[Math.min(ROWS.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [(a[1] - b[1]) / l, (b[0] - a[0]) / l], k = far ? 2 : 1;
      if (far) { const q = ROWS[i + 1]; r = (r + q[0]) / 2; z = (z + q[1]) / 2; d = d + q[2]; }
      for (let j = 0; j < STRINGS; j += k) { const q = PHASE + (j + (k - 1) / 2) / STRINGS * TAU, c = Math.cos(q), s = Math.sin(q); g.bead(mm([r * c, r * s, z]), mm(d / 2), [o[0] * c, o[0] * s, o[1]]); }
    });
    g.lamp(mm([0, 0, -95]), [1, .72, .42], 1.4, .11);
  },
};

function metal(g, p, N, far) {
  if (N.wire) { g.mat(FRAME); g.turn(mm([[112, -113.5], [128, -112.5]]), N.wire); g.turn(mm([[22, -259], [33, -258]]), 12); }
  if (N.hoop) for (const h of HOOPS) { const a = ROWS[h - 1], b = ROWS[h], r = (a[0] + b[0]) / 2 - 1.5, z = (a[1] + b[1]) / 2; g.turn(mm([[r, z - .8], [r + .3, z + .8]]), N.hoop); }
  g.mat(GILT); if (!far) g.turn(mm([[127, -108.5], [128, -113], [130.6, -112.2], [131.4, -105.4]]), N.ring, {crease: 80});
  g.turn(mm(far ? [[147.4, -88.6], [152.4, -79.5], [118, -75.5]] : [[147.4, -88.6], [151.6, -86], [152.4, -79.5], [146.5, -75], [118, -75.5]]), N.ring, {crease: 80});
  const s = p.sheet('band'), per = N.ring / 12, rows = far ? [[128, -110], [147.4, -88.6]] : [[131.4, -105.4], [140.6, -98.6], [147.4, -88.6]];
  g.mat(s.mat);
  for (let u = 0; u < 12; u++) g.loft(rows.map(([r, z]) => Array.from({length: per + 1}, (_, j) => { const a = (u + j / per) / 12 * TAU + .045; return mm([r * Math.cos(a), r * Math.sin(a), z]); })), {uv: (i, j) => s.uv(j / per * s.w, (1 - i / (rows.length - 1)) * s.h)});
  g.mat(GILT); g.turn(mm(far ? [[5, -30], [44, -12], [73.5, 0]] : [[5, -34], [23, -27], [44, -12], [66, -9], [72, -8], [73.5, 0]]), N.small, {crease: 45});
  if (N.rod) g.tube(mm([[0, 0, -30], [0, 0, -262]]), mm(4.5), N.rod);
  const arm = far ? [[134, -76], [94, -35], [60, -18]] : [[134, -76], [122, -72], [109, -56], [94, -35], [78, -22], [60, -18]], W = 11, last = arm.length - 1;
  for (let a = 0; a < 3; a++) g.at(place(0, 0, 0, a / 3 * TAU - .27), () => {
    g.loft(arm.map(([r, z], i) => { const q = arm[Math.min(last, i + 1)], o = arm[Math.max(0, i - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]), n = [(o[1] - q[1]) / l * -1.6, (q[0] - o[0]) / l * -1.6]; return mm([[r + n[0], -W, z + n[1]], [r + n[0], W, z + n[1]], [r - n[0], W, z - n[1]], [r - n[0], -W, z - n[1]]]); }), {closeU: true, creaseCol: [0, 1, 2, 3, 4], flip: true});
    if (N.roll) for (const [r, z, k] of [[137, -68, 1], [56, -20, .8]]) g.at(place(mm(r), 0, mm(z)), () => { g.loft([[-13, .2], [-13, 7.6], [0, 6], [13, 7.6], [13, .2]].map(([y, r]) => Array.from({length: N.roll}, (_, j) => mm([r * k * Math.cos(j / N.roll * TAU), y, r * k * Math.sin(j / N.roll * TAU)]))), {closeU: true, creaseRow: [1, 3], flip: true}); });
  });
  if (N.bulb) for (let a = 0; a < 3; a++) g.at(place(0, 0, 0, (a + .5) / 3 * TAU - .27), () => g.at(place(mm(26), 0, mm(-24), 0, {tilt: Math.PI - .42}), () => {
    g.mat('store/brass-lacquered'); g.turn(mm([[14, 0], [13, 30]]), N.bulb);
    g.mat(LIT); g.turn(mm([[12, 30], [27, 66], [20, 86], [1, 96]]), N.bulb);
  }));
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
