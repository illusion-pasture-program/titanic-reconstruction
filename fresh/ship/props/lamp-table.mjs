// The table lamp of B-58: a round foot with a string of beads, a reeded trumpet
// among curled leaves, a ball, a leafy vase between two reeded lyre arms, a
// gadrooned cup, and a round shade of white pleated silk. No jug: what looked
// like handles are the arms of a lyre. Evidence and sizes: crew/props/lamp-table.md.
//
// Millimetres here. Sizes from H1728 at 7200 pixels in the room's own camera
// (trades/first-b58.mjs). How far off the lamp stands was read from its own
// mirror image in the polished table: ball and collar and their images lie the
// same way above and below the point where the axis meets the table. So 2.508
// pixels are a millimetre at the axis, .4 mm a pixel.
//
// The lamp stands 16 degrees to the right of the camera's axis. A round thing
// looks like a slanting oval there, and 1/cos 16.2 wider than it is: do not read
// it as an oval, and see SLIM.
//
// Axes: x to the front, over the shell; y to the right, z up from the table.
import {place, addMaterial} from '../core.mjs';

const TAU = Math.PI * 2, RAD = Math.PI / 180, mm = a => typeof a === 'number' ? a / 1000 : a.map(mm);
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const GILT = 'store/ormolu', BRASS = 'store/brass-lacquered', BULB = 'store/lamp-glass', FLEX = 'store/cotton-white';

const FOOT = {r: 50.8, bead: {r: 48.3, z: 18.2, fat: 1.7, n: 80}};      // the string: a circle through 20 beads, 1.3 pixels off
// Half breadths of the cloth without ruche and frill; with them 99.6 and 71, 3.4 pixels off.
export const SHADE = {low: 233.5, high: 108.5, at: 96, top: 69, ruche: 11, ruff: 7, folds: 40, wide: 259.2, tall: 111.8};
const FILAMENT = 283, SLIM = .96;                       // SLIM: radii below were read as half widths in the picture
// How the lamp of the picture stood: screwed together on a rod, its lyre had
// turned by 6 degrees against the foot, the stem leaned by one degree to the
// right and the shade by three away from the camera. With askew: false all is true.
const ASKEW = {arms: 6.3 * RAD, lean: .0185, side: 113.5 * RAD, tip: .0605, to: -110.4 * RAD};

const N = {
  near: {turn: 24, small: 14, ring: 56, reed: 4, arm: 3, bend: 2, leaf: 6, fold: 5, rows: 1, puff: 3, arc: 3, bulb: 16, cord: 6, fine: true, body: true},
  plain: {turn: 13, small: 8, ring: 28, reed: 3, arm: 2, bend: 1, leaf: 4, fold: 0, rows: 1, puff: 2, arc: 2, bulb: 10, cord: 3, body: true},
  far: {turn: 8, small: 6, ring: 20, reed: 0, arm: 0, bend: 1, leaf: 0, fold: 0, rows: 1, puff: 0, arc: 2, bulb: 0, cord: 0},
};

export default {
  name: 'lamp-table', label: 'Table lamp with a pleated silk shade',
  evidence: 'Harland & Wolff H1728 (Titanic, B-58, 1912) at 7200 pixels; for the kind and its maker N. Burt & Co., advertisement in The Shipbuilder, 1911: "Ormoulu electric light fittings of the Olympic, Titanic ...", with a lyre lamp that stands in H1726 (B-60)',
  status: 'photograph',
  note: 'Outline, sizes and the number of folds (80, give or take three) measured from the photograph. Inferred: gilding, after the maker’s advertisement; the back; what the shade hides: ends of the arms, holder, frame, bulb.',
  mount: 'table', budget: 9000, wear: 1, material: GILT,
  options: {form: 'plain', askew: true},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 27000}, far: {with: {form: 'far'}, at: 7, budget: 1800}},
  // Where the flex leaves the lamp, behind the vase on the right.
  joints: {flex: mm([-27.9, 14, 97])},
  look: mm([0, 0, 150]),
  // In B-58 it stands at 138.2865, 11.8072, turned 31.56 degrees, on the table's top:
  // read from H1728. The room's line has the place; it turns the older kind by 235.06.
  as: {'first/lamp-table': {at: [0, 0, 0], turn: -203.5 * RAD}},
  photos: [
    {file: 'evidence/video-every-picture/sources/st0221__commons.jpg', crop: [5020, 3420, 5640, 4480], note: 'Titanic, B-58, 1912', light: 'day', shift: true, points: POINTS()},
    {file: 'evidence/video-every-picture/sources/st0221__commons.jpg', crop: [5130, 4120, 5500, 4460], note: 'The foot: beads and curled leaves', light: 'day'},
    {file: 'found/bead-bowl/burt-advert-fittings.png', crop: [70, 620, 210, 850], note: 'N. Burt & Co., 1911: a lyre lamp', light: 'day'},
    {file: 'evidence/video-every-picture/sources/st0227__commons.jpg', crop: [3124, 1583, 3546, 2195], note: 'The same Burt lamp in B-60', light: 'day'}],

  draw(g, p) {
    const n = N[p.with.form], q = p.with.askew ? ASKEW : {arms: 0, lean: 0, side: 0, tip: 0, to: 0};
    const lean = (by, side, z, draw) => g.at(place(0, 0, mm(z), side, {tilt: by}), () => g.at(place(0, 0, mm(-z), -side), draw));
    foot(g, n);
    lean(q.lean, q.side, 0, () => {
      trumpet(g, n);
      g.at(place(0, 0, 0, q.arms), () => {
        stem(g, n); vase(g, n); cup(g, n);
        for (const s of [1, -1]) g.at(place(0, 0, 0, s > 0 ? 0 : Math.PI), () => arm(g, n));
        holder(g, n);
      });
      if (n.cord) flex(g, n);
      lean(q.tip, q.to, SHADE.low + 54, () => shade(g, n, p));
    });
    // The light leaves by the wide mouth on to the table, by the top to the
    // ceiling, and through the silk all round. An object throws no shadow into
    // the room's light, so the three are three lamps (shares inferred).
    g.lamp(mm([0, 0, SHADE.low + 4]), [1, .72, .42], .55, .035);
    g.lamp(mm([0, 0, SHADE.low + SHADE.high]), [1, .72, .42], .35, .03);
    g.lamp(mm([0, 0, FILAMENT]), [1, .68, .37], .30, .06);
  },
};

// Points found in the picture, for the bench's camera: [x, y, z, pixel x, pixel y].
// Four on the string of beads, by their angle; the rest on the stem and the lyre.
function POINTS() {
  const on = [[-80.6, 5210, 4307.5], [-69.6, 5222.5, 4316.7], [-40.5, 5270.8, 4338.3], [-22.9, 5310, 4345.3], [13.8, 5388.3, 4347.5], [52.5, 5445, 4330]].map(([a, u, v]) => { const t = (a + 23.5) * RAD; return [FOOT.bead.r * Math.cos(t), FOOT.bead.r * Math.sin(t), FOOT.bead.z, u, v]; });
  const arm = (r, z, u, v) => { const t = Math.PI / 2 + ASKEW.arms; return [r * Math.cos(t), r * Math.sin(t), z, u, v]; };
  return [...on, [0, 0, 74, 5331, 4159], [0, 0, 56, 5328, 4204], [0, 0, 179, 5335, 3894], arm(41.1, 113.6, 5437, 4068), arm(-41.1, 113.6, 5220, 4053), arm(20.3, 182, 5383, 3891), arm(-20.3, 182, 5280, 3884)]
    .map(([x, y, z, u, v]) => { const l = z > 20 ? ASKEW.lean * z : 0; return [...mm([x + l * Math.cos(ASKEW.side), y + l * Math.sin(ASKEW.side), z]), u, v]; });      // with the lean of the stem
}

const spin = (g, line, k, o) => g.turn(line.map(([r, z]) => mm([r * SLIM, z])), k, o);
// A ball of 8, 20 or 48 triangles that shines as a true one: every corner has the
// direction of the sphere.
const BALL = [
  {v: [[1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], f: [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [1, 0, 5], [2, 1, 5], [3, 2, 5], [0, 3, 5]]},
  (() => { const a = Math.atan(.5), q = (h, i, o) => [Math.cos(h) * Math.cos((i + o) * TAU / 5), Math.cos(h) * Math.sin((i + o) * TAU / 5), Math.sin(h)], v = [[0, 0, -1], ...range(0, 4, 4).map(i => q(-a, i, 0)), ...range(0, 4, 4).map(i => q(a, i, .5)), [0, 0, 1]], f = []; for (let i = 0; i < 5; i++) { const n = (i + 1) % 5; f.push([0, 1 + n, 1 + i], [1 + i, 1 + n, 6 + i], [1 + n, 6 + n, 6 + i], [11, 6 + i, 6 + n]); } return {v, f}; })(),
  (() => { const v = [[0, 0, -1]], f = []; for (const h of [-45, 0, 45]) for (let i = 0; i < 8; i++) v.push([Math.cos(h * RAD) * Math.cos(i / 8 * TAU), Math.cos(h * RAD) * Math.sin(i / 8 * TAU), Math.sin(h * RAD)]); v.push([0, 0, 1]); for (let i = 0; i < 8; i++) { const n = (i + 1) % 8; f.push([0, 1 + n, 1 + i], [25, 17 + i, 17 + n]); for (const o of [1, 9]) f.push([o + i, o + n, o + 8 + n], [o + i, o + 8 + n, o + 8 + i]); } return {v, f}; })()];
const ball = (g, p, r, k) => { const {v, f} = BALL[k], id = v.map(n => g.vertex(mm(n.map((c, i) => p[i] + c * r)), n, mm([Math.atan2(n[1], n[0]) * r, n[2] * r]))); for (const t of f) g.tri(...t.map(i => id[i])); };
// A smooth line through points of any number of coordinates.
function soft(P, k) {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]];
    for (let j = 0; j < k; j++) { const t = j / k; out.push(b.map((_, m) => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3))); }
  }
  return [...out, P.at(-1)];
}

// --- the foot ---------------------------------------------------------------------------
// A plinth with straight sides, as wide below as above: where it meets the table on
// the right lies under its rim within 1 mm. At the front a broad shell comes out from
// under the rim and stands on two small toes, 59 out: read from the plate, right under
// one of the leaves. The same half a turn on, at the back, is inferred.
function foot(g, n) {
  g.mat(GILT);
  const R = FOOT.r / SLIM, out = L => L.map(([e, z]) => [R - e, z]);
  const line = n.fine ? [[9, 3], [3, .4], [.9, .4], [.4, 1], [.4, 3.6], [1.5, 4.8], [2.5, 7.2], [2.5, 9.8], [1.6, 12.4], [.5, 13.7], [0, 14.6], [0, 16], [.7, 16.9], [4.8, 16.9], [5.4, 16.2], [8, 16.4]]
    : n.body ? [[3, .4], [.4, .6], [.4, 3.6], [2.5, 7.2], [2.3, 11], [0, 14.4], [0, 16.2], [.7, 16.9], [4.8, 16.9], [5.6, 16.2]] : [[1, .4], [2, 9], [0, 15], [.7, 17.6], [5, 17.6]];
  spin(g, out(line), n.ring);
  // From inside the beads the top rises to the trumpet.
  const [e, top] = line.at(-1); spin(g, (n.body ? [[0, 0], [.35, .4], [.7, 1.4], [1, 3.4]] : [[0, 0], [1, 3.4]]).map(([k, up]) => [(R - e) * (1 - k) + 27 * k, top + up]), n.ring);
  if (!n.body) return;
  if (n.fine) spin(g, [[.1, 3], [R - 9, 3]], n.ring);
  const {r, z, fat, n: beads} = FOOT.bead;
  for (let i = 0; i < beads; i++) { const t = i / beads * TAU; ball(g, [r * Math.cos(t), r * Math.sin(t), z], fat, n.fine ? 1 : 0); }
  for (const s of [0, Math.PI]) g.at(place(0, 0, 0, s), () => shell(g, n));
}
function shell(g, n) {
  const line = [[44, 14.6, 22], [47.6, 14.2, 21.4], [50.6, 12.6, 18.5], [53, 9.8, 13.6], [55, 7.4, 8.6], [56.6, 6.2, 5]], k = n.fine ? 20 : 10;
  const up = line.map(([x, z, w]) => range(-1, 1, k).map(v => mm([x + (1 - v * v) * .8 - w * w * v * v / 104, v * w, z - 1.2 * v * v + .5 * Math.cos(v * 5 * Math.PI)])));
  g.loft(up, {}); if (n.fine) g.loft(up.map(r => r.map(([x, y, z]) => [x - .0006, y, z - .0022])), {flip: true});
  for (const s of [-1, 1]) ball(g, [57.6, s * 2.7, 3.7], 3.7, n.fine ? 2 : 1);
}

// --- trumpet and leaves -----------------------------------------------------------------
// Height and radius.
const FLARE = [[53, 9.7], [49, 10.3], [45, 11.7], [41.5, 13.4], [38, 15.3], [34.5, 17.4], [31, 20], [27, 23.2], [23.4, 26.6], [19.6, 28.4]].map(([z, r]) => [z, r * SLIM]);
function trumpet(g, n) {
  g.mat(GILT);
  const reeds = n.fine ? 24 : 14, per = Math.min(4, n.reed), C = per ? reeds * per : 12, line = n.fine ? FLARE : FLARE.filter((_, i) => n.body ? ![1, 3, 7].includes(i) : [0, 3, 6, 9].includes(i));
  g.loft(line.slice().reverse().map(([z, r]) => Array.from({length: C}, (_, j) => {
    const t = j / C * TAU, v = per ? Math.abs(Math.sin(j / per * Math.PI)) : 1, k = r * (1 - (per ? .075 : .03) * (1 - v));
    return mm([k * Math.cos(t), k * Math.sin(t), z]);
  })), {closeU: true, creaseCol: n.fine ? Array.from({length: reeds + 1}, (_, i) => i * per) : []});
  // The collar over it.
  spin(g, n.fine ? [[9.2, 52], [11.6, 53.4], [12.3, 55], [12.3, 56.4], [11.4, 57.6], [9.4, 58.2], [8.2, 60], [7.6, 62.4], [7.7, 64.6], [8.6, 66.2]] : n.body ? [[9.4, 52.4], [12.2, 54.2], [12.2, 56.6], [9.2, 58.4], [7.6, 62.4], [8.4, 66.2]] : [[9.6, 52.4], [12.2, 55.4], [7.6, 62]], n.turn);
  if (!n.body) return;
  // Twelve leaves, read from the plate by the angle and the reach of their tips. Six end
  // in two round curls, 37.5 out (their angles agree with sixty degrees apart within 10);
  // between them six narrower ones run on to the string of beads and end in a small roll.
  const hug = z => { const j = Math.max(1, FLARE.findIndex(f => f[0] <= z)), [p, q] = [FLARE[j - 1], FLARE[j]]; return p[1] + (q[1] - p[1]) * (p[0] - z) / (p[0] - q[0]); };
  for (let i = 0; i < 12; i++) g.at(place(0, 0, 0, i / 12 * TAU), () => {
    const curl = i % 2 === 0, rib = curl ? [[hug(45) - .4, 45, 1.2], [hug(38) + 2.2, 39, 3.2], [hug(31) + 3.6, 33.4, 4.8], [31, 28.6, 6.4], [35, 24.8, 6.8], [37.8, 24, 6]] : [[hug(40) - .4, 40, 1], [hug(33) + 2, 33.6, 3], [hug(26) + 3, 27.4, 4.4], [33.5, 23.4, 5.4], [38.8, 21.2, 5.2], [41.4, 20.8, 4.4]];
    const P = n.fine ? soft(rib, 3) : rib;
    g.loft(P.map(([r, z, h], k) => range(-1, 1, curl ? n.leaf : 2 * (n.leaf >> 2)).map(v => { const cut = n.fine ? 1 - .16 * Math.abs(Math.sin(k * 1.35)) * Math.abs(v) : 1; return mm([r - .8 * v * v, v * h * cut, z - 1.5 * v * v + .5 * (1 - Math.abs(v))]); })), {flip: true});
    if (curl) for (const s of [-1, 1]) ball(g, [37.8, s * 4.1, 24.2], 3.4, n.fine ? 2 : 1);
    else { g.tube([mm([41.4, -2.2, 20.2]), mm([41.4, 2.2, 20.2])], mm(2.1), n.fine ? 8 : 5); for (const s of [-1, 1]) ball(g, [41.4, s * 2.2, 20.2], 2.15, n.fine ? 1 : 0); }
  });
}

// --- the stem: ball, spool, beads ----------------------------------------------------------
const beadRing = (g, n, wide, z, k, s) => { const r = wide * SLIM; for (let i = 0; i < k; i++) { const t = i / k * TAU; ball(g, [r * Math.cos(t), r * Math.sin(t), z], s, n.fine ? 1 : 0); } };
function stem(g, n) {
  g.mat(GILT);
  const arc = range(-60, 62, n.body ? n.fine ? 10 : 5 : 2).map(d => [9.2 * Math.cos(d * RAD), 74 + 9.2 * Math.sin(d * RAD)]);
  spin(g, [...arc, ...(n.fine ? [[4.6, 83.4], [4.2, 86], [4.6, 89], [6.4, 91]] : [[4.4, 85], [6, 91]])], n.turn);
  if (n.body) { beadRing(g, n, 7.8, 93.4, 14, 1.75); beadRing(g, n, 8.8, 97.2, 16, 1.75); spin(g, [[6.6, 91], [7.2, 95.3], [8.6, 99], [10, 100]], n.small); }
}

// A pear of six full lobes, like the leaves of a bud, that run up into reeds; in the
// furrow at the front and the back a string of pearls that grow downward; a long leaf
// at each side, its tip curled out.
const PEAR = [[100, 9.4], [101.4, 12], [104, 14.2], [108, 15.4], [112.6, 15.6], [118, 14.9], [124, 13.6], [131, 12], [138, 10.6], [146, 9.2], [155, 8], [164, 7], [172, 6.4], [177, 6.2]].map(([z, r]) => [z, r * SLIM]);
function vase(g, n) {
  g.mat(GILT);
  const lobes = 6, per = n.reed && n.reed + 2, C = per ? lobes * per : 8, line = n.fine ? PEAR : PEAR.filter((_, i) => n.body ? ![1, 3, 5, 7, 10, 12].includes(i) : [0, 3, 7, 13].includes(i));
  g.loft(line.map(([z, r]) => Array.from({length: C}, (_, j) => {
    const t = (j + (per ? 0 : .5)) / C * TAU, v = per ? Math.abs(Math.sin(j / per * Math.PI)) : 1, deep = .27 - .17 * Math.min(1, Math.max(0, (z - 108) / 50)), k = r * (1 + .04 - deep * (1 - v ** .7));
    return mm([k * Math.cos(t), k * Math.sin(t), z]);
  })), {closeU: true, creaseCol: per ? Array.from({length: lobes + 1}, (_, i) => i * per) : []});
  if (!n.body) return;
  const R = z => { const j = Math.max(1, PEAR.findIndex(q => q[0] >= z)), [a, b] = [PEAR[j - 1], PEAR[j]]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); };
  for (const s of [0, Math.PI]) g.at(place(0, 0, 0, s), () => {
    for (let i = 0, z = 112; i < (n.fine ? 10 : 9); i++) { const r = 3.1 - i * .15; ball(g, [R(z) * (.80 + .13 * Math.min(1, (z - 108) / 45)) + r * .4, 0, z], r, n.fine ? 2 : 1); z += r * 2 + .3; }
  });
  for (const s of [1, -1]) g.at(place(0, 0, 0, s * Math.PI / 2), () => {
    const rib = [[R(170) + .4, 170, 1.2], [R(158) + 1.3, 158, 2.6], [R(144) + 1.8, 144, 3.8], [R(130) + 2.2, 130, 5], [R(118) + 2.6, 118, 5.4], [R(110) + 3.6, 110.5, 4.4], [20.6, 107, 3], [22, 108.6, 1.6]], P = n.fine ? soft(rib, 3) : rib;
    g.loft(P.map(([r, z, h], k) => range(-1, 1, n.leaf).map(v => mm([r - 1.5 * v * v, v * h * (n.fine ? 1 - .2 * Math.abs(Math.sin(k * 1.2)) * Math.abs(v) : 1), z + .6 * v * v]))), {flip: true});
    if (n.fine) g.loft(P.map(([r, z, h]) => [-1, 0, 1].map(v => mm([r - .7 - 1.5 * v * v, v * h, z - .5]))), {});
  });
}

// --- the cup under the shade ------------------------------------------------------------------
function cup(g, n) {
  g.mat(GILT);
  if (!n.body) { spin(g, [[6, 176], [10, 180], [13.6, 198], [23.4, 212], [14, 214]], n.turn); return; }
  spin(g, n.fine ? [[6.2, 175.8], [8.4, 176.4], [9.6, 177.8], [9.6, 180.4], [8.2, 181.8], [7.4, 183]] : [[6.2, 175.8], [9.6, 177.8], [9.6, 180.4], [7.4, 183]], n.small);
  beadRing(g, n, 9.4, 179.1, n.fine ? 16 : 12, 1.6);
  // Gadroons: twelve, round below, from the ring to the string of beads.
  const k = 12, per = n.reed, C = k * per, bowl = n.fine ? [[183, 7.4], [184.4, 9.4], [187, 11.2], [190.5, 12.6], [194.5, 13.4], [198.4, 13.6], [199.6, 12.8]] : [[183, 7.4], [186, 10.8], [192, 13], [198.6, 13.6]];
  g.loft(bowl.map(([z, r], i) => Array.from({length: C}, (_, j) => { const t = j / C * TAU, v = Math.abs(Math.sin(j / per * Math.PI)), q = r * SLIM * (1 - (i ? .11 : 0) * (1 - v ** .7)); return mm([q * Math.cos(t), q * Math.sin(t), z]); })), {closeU: true, creaseCol: Array.from({length: k + 1}, (_, i) => i * per)});
  beadRing(g, n, 13, 201, n.fine ? 24 : 16, n.fine ? 1.6 : 1.9);
  spin(g, n.fine ? [[12.6, 199.4], [12.6, 202.6], [14.6, 203.2], [15.2, 204.2], [16.2, 205.2], [18.2, 206.6], [20.8, 208.6], [22.8, 211], [23.8, 213.2], [23.8, 214.4], [22.6, 214.6], [20, 211.6], [14.4, 209]] : [[12.6, 199.4], [12.6, 202.6], [15.2, 204], [20.8, 208.6], [23.8, 213.4], [22.6, 214.6], [14.4, 209]], n.turn);
}

// --- an arm of the lyre -------------------------------------------------------------------------
// In its own plane: y out, z up. Both arms of the plate, turned back by 17.2 degrees,
// give one and the same line within .7 mm. The scroll at the top is hidden by the
// shade: its form is that of Burt's lamp.
const LYRE = [[[14.4, 77.2], [15.4, 80.2], [12.6, 82.4], [9, 81], [7.6, 76.8], [9.8, 72.5], [14.4, 70.8], [19.4, 72.2], [25.3, 76.2], [34.9, 87.2], [40.1, 101.3], [41.1, 113.6], [38.3, 126.5], [32.1, 140.5], [25.6, 155], [21.1, 169], [19.9, 182.4]], [[19.9, 182.4], [24, 188.2], [26.8, 195], [27.8, 204], [29.5, 212.6], [33.7, 218.6], [39.1, 218.4], [40.7, 213.6], [37.4, 211]]];
function arm(g, n) {
  g.mat(GILT);
  LYRE.forEach((P, part) => {
    const L = (n.body ? soft(P, n.bend) : P.filter((_, i) => part ? [0, 2, 3, 5, 7].includes(i) : [5, 7, 9, 11, 13, 15, 16].includes(i))), last = L.length - 1;
    // Across: three reeds on the front and the back, plain sides.
    const half = 4, deep = 2.9, m = n.arm, face = m ? range(0, 3, 3 * m).map(v => [half - .5 - (2 * half - 1) * v / 3, deep - .9 + .9 * Math.abs(Math.sin(v * Math.PI)) ** .7]) : [[half, deep], [-half, deep]];
    const S = [...face, ...face.map(([a, b]) => [-a, -b])], sharp = m ? [0, 1, 2, 3].flatMap(i => [i * m, i * m + 3 * m + 1]) : [0, 1, 2, 3];
    g.loft(L.map((p, i) => {
      const a = L[Math.max(0, i - 1)], b = L[Math.min(last, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], end = part ? last - i : i, k = Math.min(1, .55 + end * .45 / (n.bend * 4));
      return S.map(([u, x]) => mm([x * (.8 + .2 * k), p[0] + t[1] * u * k, p[1] - t[0] * u * k]));
    }), {closeU: true, flip: true, creaseCol: [...sharp, S.length], creaseRow: []});
    if (!n.body) return;
    // The eye of the scroll.
    const c = part ? [37.2, 214.6] : [12.6, 77.2]; ball(g, [0, ...c], 3, n.fine ? 2 : 1);
    if (part) { ball(g, [0, 19.9, 182.4], 3.5, n.fine ? 2 : 1); return; }
    // An acanthus leaf lies along the outside of the belly; its lobes show in the outline.
    const B = soft(P, n.fine ? 6 : 3), from = B.findIndex(q => q[0] > 22), to = B.findIndex(q => q[1] > 138), run = B.slice(from, to), z = run.length - 1;
    g.loft(run.map((p, i) => {
      const a = B[from + i - 1], b = B[from + i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], v = i / z, big = Math.sin(Math.PI * Math.min(1, v * 1.15 + .12)) ** .6, wave = Math.abs(Math.sin(v * Math.PI * 6));
      return [[-4.2, 2.2], [-2.6, 3.8 + 1.4 * big * wave], [0, 4.0 + 3.5 * big * (.35 + .65 * wave)], [2.6, 3.8 + 1.4 * big * wave], [4.2, 2.2]].map(([x, d]) => mm([x * (.5 + .5 * big), p[0] + o[0] * d, p[1] + o[1] * d]));
    }), {});
  });
}

// --- holder and bulb, hidden by the shade: a brass bayonet holder and a lamp of 1912 ---------------
function holder(g, n) {
  if (!n.body) return;
  g.mat(BRASS); spin(g, n.fine ? [[14, 209], [14, 224], [15.6, 225], [15.6, 229], [14, 230], [13.4, 231], [13.4, 247], [12, 248]] : [[14, 209], [14, 224], [15.6, 227], [13.4, 231], [13.4, 247], [12, 248]], n.small);
  g.mat(BULB); spin(g, n.fine ? [[12, 246], [12.8, 252], [16, 260], [22, 270], [26, 280], [27, 289], [25, 300], [19, 309], [10, 314.6], [2.6, 316.4], [1.4, 319], [.1, 320.6]] : [[12, 246], [15, 258], [25, 277], [27, 289], [20, 308], [3, 316], [.1, 320.6]], n.bulb);
}

// --- the flex ------------------------------------------------------------------------------------
// White, twisted from two: from the cup down behind the neck of the vase, where a loop
// of it looks out on the left, behind the vase and out to the right behind the arm: loop
// and end are read from the plate, the way between them is inferred. From the joint on
// it belongs to `electrical`. Here: to the right in the picture, behind, up.
export const FLEX_WAY = [[0, 7, 184], [-1, 8.5, 175], [-6, 9, 169], [-10, 9, 162.5], [-7.5, 9.5, 156], [-2, 11, 154], [0, 14, 149], [0, 17.5, 140], [1, 20, 124], [4, 21, 110], [13, 20.5, 101], [24, 20, 97]]
  .map(([s, b, z]) => [-.399 * s - .917 * b, .917 * s - .399 * b, z]);
function flex(g, n) {
  g.mat(FLEX);
  const L = soft(FLEX_WAY, n.fine ? 5 : 2), s = [0]; L.slice(1).forEach((p, i) => s.push(s[i] + Math.hypot(...p.map((v, k) => v - L[i][k]))));
  for (const h of [0, Math.PI]) g.tube(L.map((p, i) => {
    const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], t = b.map((v, k) => v - a[k]), l = Math.hypot(...t), u = Math.hypot(t[0], t[1]) > .3 * l ? [-t[1] / Math.hypot(t[0], t[1]), t[0] / Math.hypot(t[0], t[1]), 0] : [1, 0, 0];
    const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]].map(v => v / l), q = s[i] / 22 * TAU + h;
    return mm(p.map((v, k) => v + 1.35 * (u[k] * Math.cos(q) + w[k] * Math.sin(q))));
  }), mm(1.45), n.fine ? 5 : 4, {caps: n.fine});
}

// --- the shade ----------------------------------------------------------------------------------------
// White silk in 80 folds over a round frame; a ruche over the lower wire, a frill at
// the top. By day plain cloth, by night lit through: the sheet says how much (#2094).
// A point of the cloth: half h (0 right, 1 left), share q of the half girth, height v 0 to 1, d mm outward.
function cloth(h, q, v, d) {
  const t = (q + h) * Math.PI, r = SHADE.at + (SHADE.top - SHADE.at) * v + d;
  return mm([r * Math.cos(t), r * Math.sin(t), SHADE.low + SHADE.high * v]);
}
function shade(g, n, p) {
  const {folds, wide, tall, ruche, ruff} = SHADE, lo = ruche / tall, hi = 1 - ruff / tall;
  const silk = piece => { const s = p.sheet(piece), mat = s.mat + '~lamp-table'; addMaterial(      // a name of its own: sheets are shared, and the bedding has a ~silk
mat, {...s.material, kind: 'lamp', glow: 1, known: 'White silk, drawn with the light that comes through it'}); return {...s, mat}; };
  const out = silk('cloth'), within = n.body ? silk('inside') : null;
  const lay = (s, Q, V, d, flip) => { for (const h of [0, 1]) g.loft(V.map((v, i) => Q.map((q, j) => cloth(h, q, typeof v === 'number' ? v : v[0], d(q, i, j)))), {flip, uv: (i, j) => s.uv(Math.min(wide - .5, Math.max(.5, Q[j] * wide)), Math.min(tall - .5, Math.max(.5, (typeof V[i] === 'number' ? V[i] : V[i][1]) * tall)))}); };
  g.mat(out.mat);
  // The folds: a sharp edge, then falling back under the next one.
  const turns = [[0, 0], [.14, 1], [.40, .75], [.70, .4], [.97, .1]], Q = n.fold ? [...Array.from({length: folds}, (_, i) => turns.map(([a]) => (i + a) / folds)).flat(), 1] : range(0, 1, n.body ? 24 : 11);
  lay(out, Q, range(lo * .9, hi + (1 - hi) * .1, n.rows), (q, i, j) => n.fold ? 1.5 * (turns[j % n.fold][1] - .5) : 0, false);
  // Ruche and frill: rolls of drawn cloth, their edge in small waves. Measured: 5 mm
  // out at the foot; waves of 6.5 mm at the foot, 7 at the top (sheet: 46 and 31 puffs).
  for (const [a, b, puffs, fat, in_, dip] of [[0, lo, 46, 3.6, -1, 1.5], [hi, 1, 31, 2.0, 1, 1.3]]) {
    const k = n.puff, R = k ? range(0, 1, puffs * k) : range(0, 1, 11), arc = n.arc;
    const V = range(0, 1, arc).map(v => [a + (b - a) * v, a + (b - a) * v]);
    for (const h of [0, 1]) g.loft(V.map(([v], i) => R.map((q, j) => {
      const w = k ? Math.abs(Math.sin(j / k * Math.PI)) ** .7 : .6, x = Math.sin(Math.PI * (.08 + .84 * i / arc)), c = cloth(h, q, v, x * fat * (.62 + .38 * w) - .3);
      // Only the free edge waves.
      if (in_ < 0 ? i === 0 : i === arc) c[2] += mm(in_ * dip * (w - .5)); return c;
    })), {uv: (i, j) => out.uv(Math.min(wide - .5, Math.max(.5, R[j] * wide)), Math.min(tall - .5, Math.max(.5, V[i][0] * tall)))});
  }
  if (!n.body) return;
  // The inner face, and the turned-in edges.
  g.mat(within.mat);
  const I = n.fold ? range(0, 1, folds * 2) : range(0, 1, 24);
  lay(within, I, [0, .5, 1], (q, i, j) => n.fold ? -1.5 - (j % 2 ? .8 : 0) : -.9, true);
  // The frame: two round wires, six upright, and four stays from the holder.
  g.mat(BRASS);
  for (const [v, d] of [[lo * .75, -2.4], [hi + .01, -2.2]]) if (n.fine || v > .5) g.tube(range(0, 1, n.fine ? 48 : 16).map(q => cloth(q < .5 ? 0 : 1, q < .5 ? q * 2 : Math.min(1, q * 2 - 1), v, d)), mm(1), n.fine ? 5 : 3);
  for (let i = 0; i < 6; i++) { const h = i < 3 ? 0 : 1, q = (i % 3 + .5) / 3; g.tube([cloth(h, q, lo * .75, -2.4), cloth(h, q, hi + .01, -2.2)], mm(.8), n.fine ? 6 : 3); }
  for (let i = 0; i < 4; i++) { const h = i < 2 ? 0 : 1, q = i % 2 ? 5 / 6 : 1 / 6, e = cloth(h, q, lo * .75, -2.4), l = Math.hypot(e[0], e[1]); g.tube([[e[0] / l * .0142, e[1] / l * .0142, mm(227)], [e[0] * .55, e[1] * .55, mm(231)], e], mm(1), n.fine ? 6 : 3); }
  spin(g, [[14, 225.6], [17, 225.6], [17, 228.4], [14, 228.4]], n.small);
}
