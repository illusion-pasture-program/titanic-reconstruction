// The door from B-58 to the corridor: white enamel, a tall panel above, a band of
// scrolls on the lock rail, eleven upright slats below, a nearly black lock and a
// round stop low down on the side of the lock.
//
// Read on H1728 (Titanic, Harland & Wolff), whose left edge cuts the door: .48 of
// its breadth is in the picture, all with the lock. The camera is that of the room
// (ship/trades/first-b58.mjs); every pixel was laid on the plane of the leaf. The
// half with the hinges is drawn as the mirror image of the other. Section of the
// slats after a vent of Olympic. Measurements: crew/props/door-corridor-louvred.md.
//
// The front is the side of the room. The machine is in _door-louvred.mjs.
// Axes: x out of the front, y to the right of whoever faces it, z up. The origin
// is on the face of the wall, in the middle of the opening at half its height.
import {place} from '../core.mjs';
import {sheet} from '../sheets.mjs';
import {gear, hang, turned, flat, round, ledge, edgeHoles, OUT} from './_door-louvred.mjs';

const PAINT = 'store/enamel-white', GILT = 'store/gilt-old', LOCK = 'store/bronze-dark', VOID = 'store/void';
const FOOT = .010, D = {
  breadths: [.70, .724], height: () => 2.12, T: .038, F: -.032, foot: FOOT, into: 'front',
  hinges: [.23, 1.05, -.24], stop: {over: .009, deep: .012}, metal: LOCK, hinge: LOCK, paint: PAINT,
  lock: {knob: [.115, .961 - FOOT], key: [.050, .957 - FOOT], snib: [.058, 1.510 - FOOT], onMould: true, latch: 1.000 - FOOT, dead: .916 - FOOT},
};
const W = gear(D);
// Outer edges of the two moulded panels and the band, up from the deck.
const SIDE = .061, UP = [1.066, 2.060], LOW = [.134, .896], BAND = [.925, 1.018], SINK = -.008, LINE = .050, IN = .089, PITCH = .038;
const inset = ([a, b, c, d], q) => [a + q, b + q, c - q, d - q];

function moulding(g, o, box, back) {
  const m = o.near ? [[0, 0], [-.0025, .0026], [-.0055, .0034], [-.009, .0026], [-.012, -.0005], [-.0145, -.0045], [-.019, -.0074], [-.024, SINK]] : o.far ? [[0, 0], [-.006, .0034], [-.024, SINK]] : [[0, 0], [-.005, .0034], [-.012, -.0005], [-.018, -.0070], [-.024, SINK]];
  g.mat(PAINT); ledge(g, m, round(...box), back ? -o.T : 0, {back});
  if (back || o.far) return;
  // Dark thin line, laid on the sunk field.
  g.mat(GILT); ledge(g, [[0, 0], [-.0003, .0010], [-.0037, .0010], [-.0040, 0]], round(...inset(box, LINE)), SINK);
}
// Slats: flat boards that stand aslant in the leaf, the edge toward the lock in
// front. Between that edge and the next board lies the dark gap.
function slats(g, o, [v0, z0, v1, z1]) {
  const n = Math.round((v1 - v0) / PITCH), q = (v1 - v0) / n, x1 = SINK - .0005, fall = .017, t = .0056; g.mat(PAINT);
  for (let i = 0; i < n; i++) {
    // The face of a board falls 17 mm on 45, some 21 degrees: with more the whole face
    // would lie in shade, and in H1728 only a line beside each edge does.
    const f = v0 + (i + 1) * q - .0005, b = Math.max(v0, f - q - .0065), x0 = x1 - fall, face = v => x0 + fall * (v - b) / (f - b);
    // Round the board: front edge, its other face, back edge, its face with two more
    // lines of points, since the shade beside the next edge is narrow.
    const ring = o.far ? [[x1, f - .004], [x1 - .001, f], [x0 - t, b], [x0, b]] : [[x1, f - .0045], [x1 + .0004, f - .0012], [x1 - .0010, f], [x1 - t, f - .0006], [x0 - t, b], [x0, b], [face(b + .0085), b + .0085], [face(b + .0150), b + .0150]];
    const R = [0, .04, .5, .96, 1].map(k => ring.map(([x, v]) => [x, v, z0 + (z1 - z0) * k])), rows = o.far ? [R[0], R[2], R[4]] : R;
    g.loft(rows, {closeU: true, creaseCol: ring.map((_, j) => j).filter(j => j < 6).concat(ring.length), uv: (r, j) => [rows[r][j % ring.length][1] + (j > 2 && j < 5 ? .4 : 0), rows[r][0][2]]});
  }
}
function leaf(g, o) {
  const {B, H, T, near, far} = o, z = v => v.map(q => q - FOOT), upper = [SIDE, z(UP)[0], B - SIDE, z(UP)[1]], lower = [SIDE, z(LOW)[0], B - SIDE, z(LOW)[1]], hole = inset(lower, IN), ring = [[0, 0], [B, 0], [B, H], [0, H]], flatHole = h => round(...h);
  const holes = [upper, lower].map(flatHole);
  for (const back of [false, true]) {
    const x = back ? -T : 0, s = back ? -1 : 1, one = {flip: back, step: .4}; g.mat(PAINT);
    sheet(g, ring, {holes, lift: ([v, w]) => [x, v, w], normal: () => [s, 0, 0], ...one});
    for (const b of [upper, lower]) moulding(g, o, b, back);
    g.mat(PAINT); const f = inset(upper, .024), l = inset(lower, .024);
    sheet(g, round(...f), {lift: ([v, w]) => [x + s * SINK, v, w], normal: () => [s, 0, 0], ...one});
    sheet(g, round(...l), {holes: [flatHole(hole)], lift: ([v, w]) => [x + s * SINK, v, w], normal: () => [s, 0, 0], ...one});
  }
  // Upper panel: an inner line with a dark square in each corner.
  const inner = inset(upper, IN + .003), S = .036; g.mat(GILT);
  if (!far) {
    ledge(g, [[0, 0], [-.0003, .0010], [-.0037, .0010], [-.0040, 0]], round(...inner), SINK);
    for (const a of [0, 1]) for (const c of [0, 1]) {
      const v = a ? inner[2] - S / 2 : inner[0] + S / 2, w = c ? inner[3] - S / 2 : inner[1] + S / 2, h = S / 2 - .0002;
      ledge(g, [[0, 0], [-.0005, .0016], [-.0085, .0016], [-.0095, .0002]], round(v - h, w - h, v + h, w + h), SINK);
      turned(g, SINK, v, w, near ? [[.0070, 0], [.0064, .0014], [.0035, .0020], [.0028, .0032], [0, .0038]] : [[.0068, 0], [.0050, .0020], [0, .0030]], near ? 14 : 8);
    }
  }
  g.mat(PAINT);
  const rev = [...round(...hole)].reverse(); g.loft([-T - SINK, SINK].map(x => rev.map(([v, w]) => [x, v, w])), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
  slats(g, o, hole);
  // Edges.
  g.quad([-T, 0, 0], [0, 0, H], [T, 0, 0], {step: 1}); g.quad([-T, 0, 0], [T, 0, 0], [0, B, 0], {step: 1, back: true}); g.quad([-T, 0, H], [T, 0, 0], [0, B, 0], {step: 1});
  g.fill([[-T, 0], [0, 0], [0, H], [-T, H]], ([x, w]) => [x, B, w], {holes: far ? [] : edgeHoles(o), step: 2, flip: true});
  // The band of scrolls on the lock rail: a drawn sheet. It ends short of the lock.
  // Seven repeats, which a narrower leaf draws together by a few per cent.
  const a = .084, b = B - .156;
  o.face('band', [.0006, a, BAND[0] - FOOT], [0, b - a, 0], [0, 0, BAND[1] - BAND[0]]);
  plates(g, o); plates(g, o, true);
  stop(g, o);
}
// The plates of the lock: a square one under the knob, a tall one with scrolled ends
// about the key. Both nearly black in H1728.
function plates(g, {B, T, near, far, L}, back) {
  if (far && back) return; const x = back ? -T : 0, s = back ? -1 : 1, z = v => v - FOOT, u = v => B - v; g.mat(LOCK);
  const box = (a, b, c, d, t) => g.box([x, u(a), z(b)], [x + s * t, u(c), z(d)], {bevel: .001, skip: back ? '+x' : '-x'});
  box(.141, .925, .0705, .999, .0040); box(.070, .892, .023, 1.036, .0046);
  if (far) { box(.070, .875, .023, .892, .0044); box(.070, 1.036, .023, 1.053, .0044); return; }
  // Each end of the tall plate rolls out into two scrolls with a leaf between.
  for (const e of [-1, 1]) {
    const w = e > 0 ? 1.036 : .892, n = near ? 28 : 10;
    for (const k of [-1, 1]) turned(g, x, u(.0465) + k * .0185, z(w), [[.0092, 0], [.0092, .0044], [.0070, .0056], [.0042, .0046], [.0030, .0058], [0, .0064]], n, {back});
    const c = u(.0465), pts = Array.from({length: n}, (_, i) => { const t = i / n * 2 * Math.PI; return [c + .0105 * Math.cos(t), z(w) + e * .004 + .0130 * Math.sin(t)]; }); flat(g, pts, x, x + s * .0050, {back});
  }
  if (near) for (const [a, b] of [[.134, .932], [.134, .992], [.0465, 1.022], [.0465, .906]]) turned(g, x + s * (a < .1 ? .0046 : .004), u(a), z(b), [[.0032, 0], [.0028, .0008], [0, .0012]], 10, {back});
  // The hole of the key; in this room the key stands in it.
  const [e, k] = L.key, v = B - e, t = x + s * .0046; g.mat(VOID); flat(g, [[v - .0016, k - .009], [v + .0016, k - .009], [v + .0014, k + .001], [v + .0032, k + .0045], [v + .0018, k + .0078], [v - .0018, k + .0078], [v - .0032, k + .0045], [v - .0014, k + .001]], t, t + s * .0003, {back});
}
// Round stop near the foot: rubber in a dark cup, light in the middle.
function stop(g, {B, near, far}) {
  const v = B - .048, z = .0385 - FOOT; if (z - .0265 < 0) throw Error('the stop hangs below the leaf');
  g.mat(LOCK); turned(g, 0, v, z, far ? [[.0265, 0], [.018, .012], [.012, .020]] : [[.0265, 0], [.0262, .0040], [.0230, .0070], [.0170, .0085], [.0160, .0200], [.0135, .0212], [.0120, .0200]], near ? 24 : far ? 7 : 14);
  g.mat('store/rubber-red'); turned(g, 0, v, z, [[.0120, .0198], [.0110, .0245], [.0060, .0268], [0, .0274]], near ? 20 : far ? 6 : 12);
}
// Tall oval knob on a round stem, from the square plate.
const ball = (from, n) => Array.from({length: n + 1}, (_, i) => { const t = from + (90 - from) * i / n, a = t * Math.PI / 180; return [i === n ? 0 : +(.0205 * Math.cos(a)).toFixed(5), +(.0395 + .0133 * Math.sin(a)).toFixed(5)]; });
const STEM = [[.0170, 0], [.0165, .0020], [.0095, .0034], [.0075, .0070], [.0070, .0230], [.0082, .0265]], KNOB = [...STEM, ...ball(-60, 13)], KNOB_PLAIN = [STEM[0], STEM[2], STEM[4], ...ball(-60, 6)], KNOB_FAR = [STEM[3], STEM[4], ...ball(-40, 3)];
function knob(g, o, n) {
  const [e, z] = o.L.knob; g.mat(LOCK);
  for (const back of [false, true]) if (!(o.far && back)) {
    const s = back ? -1 : 1, x = (back ? -o.T : 0) + s * .004, p = o.near ? KNOB : o.far ? KNOB_FAR : KNOB_PLAIN;
    turned(g, x, o.B - e, z, p, n, {back, oval: [.83, 1.28]});
  }
}
// Turn of the night bolt: dark and round in the picture, 28 mm. A rose with a small
// bar on this side; outside a plain rose.
function button(g, o, n) {
  const [e, z] = o.L.snib, v = o.B - e; g.mat(LOCK);
  turned(g, 0, v, z, o.far ? [[.0142, 0], [0, .005]] : [[.0142, 0], [.0140, .0018], [.0110, .0034], [.0050, .0040], [.0048, .0100]], o.far ? 6 : n);
  if (o.far) return; g.box([.0085, v - .0030, z - .0125], [.0180, v + .0030, z + .0125], {bevel: .0018});
  turned(g, -o.T, v, z, [[.0142, 0], [.0140, .0018], [.0110, .0030], [0, .0036]], n, {back: true});
}
// The key, and the cord with a tag that hangs from its bow.
function key(g, o) {
  const [e, z] = o.L.key, v = o.B - e, n = o.near ? 10 : 5; g.mat('store/steel-turned');
  g.tube([[-.010, v, z + .003], [.030, v, z + .003]], .0026, n, {caps: true}); if (o.far) { g.box([.029, v - .002, z - .010], [.049, v + .002, z + .014], {}); return; }
  const m = o.near ? 18 : 9, bow = Array.from({length: m + 1}, (_, i) => { const t = i / m * 2 * Math.PI; return [.0395 + .0100 * Math.cos(t), v, z + .003 + .0125 * Math.sin(t)]; }); g.tube(bow, .0019, o.near ? 8 : 5);
}
function tag(g, o) {
  const [e, z] = o.L.key, v = o.B - e, x = .0395, top = z - .0085; g.mat('store/ink-black');
  g.tube([[x, v, top], [x + .001, v, top - .045]], .0008, 4); g.mat('store/brass-dull');
  g.at(place(x + .001, v, top - .068), () => { const r = .0055; flat(g, [[-r, -.023], [r, -.023], [r, .018], [.0025, .023], [-.0025, .023], [-r, .018]], 0, .0012); flat(g, [[-r, -.023], [r, -.023], [r, .018], [.0025, .023], [-.0025, .023], [-r, .018]], 0, -.0003, {back: true}); });
}

export {D, W};
export default {
  name: 'door-corridor-louvred', label: 'Stateroom door with louvred foot',
  evidence: 'H1728.jpg: B-58 of Titanic, Harland & Wolff, 1912, at its left edge; section of the slats after hw_69_door_vent.png, a vent said to be from a door of Olympic',
  status: 'photograph',
  note: 'Measured on the photograph, for the half with the lock: both panels and their lines, the band, pitch and order of light of the slats, plates, knob, key, night bolt and stop. Inferred: the half with the hinges (mirrored), thickness and slant of the slats, the far side, hinges, bolts, that the dark lines are old gilt and the metal oxidised bronze, and that it opens into the room, as its stop asks.',
  mount: 'wall', up: 1.06, budget: 7000, wear: 1, material: PAINT,
  options: {form: 'plain', breadth: .724, hand: 1, walk: false, frame: false, height: 0},
  forms: {near: {with: {form: 'near'}, at: 1.2}, far: {with: {form: 'far'}, at: 9}},
  works: W, look: [0, .20, -.10],
  photos: [
    {file: 'harland-wolff/H1728.jpg', crop: [0, 270, 130, 640], note: 'Titanic, B-58; the picture ends at the left', light: 'day', shift: true,
      // The camera is that of the room, found by `first` from its whole picture; these
      // points only hand it to the bench. With frame=true the front face stands at OUT.
      points: [[OUT, .358, 1.05, 89.3, 299.3], [OUT, .358, -1.05, 89.3, 605.9], [OUT, .16, 1.05, 53.8, 297.7], [OUT, .16, -1.05, 53.8, 610.5], [OUT + .6, .358, 1, 91.6, 299.8], [OUT + .6, .358, -1.05, 91.6, 627.4], [OUT + 1.5, .5, 0, 127, 471.3], [OUT + 1.5, .3, 1, 82.8, 286.1], [OUT + 1.5, -.3, -1.05, -64.5, 695.1], [OUT + 3, -1.2, .5, -550.7, 381], [OUT + 3, -2, -.8, -1130.6, 954.7]]},
    {file: 'found/survivors/hw_69_door_vent.png', note: 'Vent said to be from a stateroom door of Olympic', light: 'day'},
  ],
  draw(g, p) { hang(g, p, D, {leaf: (h, o) => leaf(h, {...o, face: p.face}), knob, button, key, tag}); },
};
