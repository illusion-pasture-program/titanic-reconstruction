// The bracket that repeats round the white cornice under the glass domes of the
// first-class staircases: an upright scroll, reeded down its front, under a cap
// that is the bed moulding of the cornice carried round it.
//
// Measured on Rau's plate of 1911, all twenty brackets he shows laid on each
// other: crew/props/dome-modillion.md. Origin: on the frieze behind the middle,
// .047 under the soffit that the cap runs up against.
const TOP = .047;                                  // from the origin up to the soffit
export const PITCH = .1527, SIZE = {out: .051, wide: .089, high: .094};
// The front from the side: mm out from the frieze, mm down from the soffit.
// Set so that its edges slide from bracket to bracket as Rau's do, seen by the
// same camera (lean.py): head and foot to 5 mm; the line between is drawn.
const SIDE = [[42.0, -19], [44.2, -24], [44.4, -30], [41.6, -36.5], [36.4, -43], [30.4, -49.5], [25.0, -56], [20.8, -62.5], [18.0, -69], [16.6, -75.5], [16.2, -82.5], [15.2, -88.4], [13.0, -92.4], [10.0, -94]];
const HALF = z => 35.1 + 1.4 * ((z + 58) / 38) ** 2;    // half its breadth, mm: 73 at head and foot, 70 at the waist
// Across the front: part of the half breadth, mm in from the front. A round rim,
// a hollow at .56, and two broad flat reeds that meet in the middle.
const ACROSS = {
  near: [[1, 1.5], [.975, .35], [.90, 0], [.80, .3], [.70, 1.6], [.57, 2.7], [.45, 1.8], [.33, .4], [.20, 0], [.07, .25], [0, .9]],
  full: [[1, .6], [.86, 0], [.57, 2.7], [.28, .2], [0, .7]],
  far: [[1, .9]],
};
const ROWS = {near: SIDE.map((_, i) => i), full: [0, 2, 4, 6, 8, 10, 12, 13], far: [1, 5, 9, 13]};
// The cap, mm out from the bracket and up from its head: quirk, round, fillet.
const round = n => Array.from({length: n + 1}, (_, i) => { const t = i / n * Math.PI / 2; return [.8 + 6.2 * Math.sin(t), -5.2 - 11.6 * Math.cos(t)]; });
export const CAP = {near: [[-4.5, -20], [.8, -20], ...round(5), [7, -4.2], [8, -4], [8, 0]], full: [[-4.5, -20], [.8, -16.8], ...round(2).slice(1), [8, -4.2], [8, 0]], far: [[0, -20], [8, -4.6], [8, 0]]};

const RAU = 'found/balustrade-bay/rau-grand-stairway-second-landing-loc-master-13235.tif';

export default {
  name: 'dome-modillion', label: 'Bracket of the white cornice under the dome',
  evidence: 'Olympic 1911, A deck looking up: Rau, Library of Congress master 13235, 24 brackets of the forward dome; the plate from starboard (4724 px) for their even spacing',
  status: 'sister', ship: 'Olympic',
  note: 'Size, projection, pitch, waist and the hollows of the front measured from Rau with the camera solved. The exact curve between, the moulding of the cap and the plain sides are inferred. The after dome is not clear on its one picture; the same bracket is taken there. None of Titanic’s own is known.',
  mount: 'wall', up: 2.6, budget: 400, wear: 1, material: 'store/plaster-white',
  options: {form: 'full'},
  forms: {near: {at: 2.6, with: {form: 'near'}, budget: 1200}, far: {at: 7, with: {form: 'far'}, budget: 80}},
  look: [.02, 0, -.005],
  photos: [
    {file: RAU, crop: [6180, 1040, 6760, 1320], note: 'Olympic 1911, Rau: fore end of the forward dome, from A deck', light: 'day'},
    {file: RAU, crop: [3680, 400, 4260, 760], note: 'The same plate: port side, seen past their ends', light: 'day'}],

  draw(g, p) {
    const f = p.with.form, across = ACROSS[f], rows = ROWS[f]; if (!across) throw Error(`no form ${f}`);
    const cols = [...across.map(([k, h]) => [-k, h]), ...across.filter(([k]) => k).reverse()], m = v => v / 1000;
    // Each line of the section stands square to the curve of the front.
    const front = rows.map(r => {
      const [x, z] = SIDE[r], a = SIDE[Math.max(0, r - 1)], b = SIDE[Math.min(SIDE.length - 1, r + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (a[1] - b[1]) / l, nz = (b[0] - a[0]) / l;
      return cols.map(([k, h]) => [m(x - nx * h), m(k * HALF(z)), TOP + m(z - nz * h)]);
    });
    g.mat('store/plaster-white'); g.loft(front, {flip: true});
    for (const e of [0, cols.length - 1]) g.loft(front.map(r => [r[e], [0, r[e][1], r[e][2]]]), {flip: !!e});     // the two sides, back to the frieze
    const foot = front.at(-1); g.loft([foot, foot.map(q => [0, q[1], q[2]])], {flip: true});
    const X = .0434, Y = .0365, step = f === 'near' ? .06 : 1;
    g.mould(CAP[f].map(q => q.map(m)), [[0, -Y, TOP], [X, -Y, TOP], [X, Y, TOP], [0, Y, TOP]], {step});
    g.quad([0, -Y - .008, TOP], [X + .008, 0, 0], [0, 2 * Y + .016, 0], {step: 1});
  },
};
