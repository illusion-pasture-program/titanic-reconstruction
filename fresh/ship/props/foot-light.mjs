// The round light in the foot of the officers' house, a hand over the deck. st0286, st0287
// and st0288 (Titanic, to port, 1.7 mm to a dot) show it shut: a plate on the wall, a ring
// in two steps, a sloping band and inside it a round bead, dark glass, and on the after
// side a short thick screw with a round nut in a fork of two white cheeks; the hinge
// opposite is two pale lugs, painted over. st0403 has four to starboard as black holes, two
// steps of white ring about them and no glass in sight: they stand open.
//
// Metres. x out of the wall, y along it, z up; the origin on the wall behind the
// middle of the glass. `hand` is the side of y with the screw; the hinge is opposite.
import {place} from '../core.mjs';

const IRON = 'store/iron-japanned~2', WHITE = 'store/gloss-white~1', HOLE = 'store/black-paint';
export const LIGHT = {plate: .210, ring: .170, bead: .128, glass: .108, pin: .166, lap: .149, toe: .158};
const N = {plain: {round: 32, small: 10}, far: {round: 12, small: 4}};
const outward = place(0, 0, 0, 0, {tilt: Math.PI / 2});

export default {
  name: 'foot-light', label: 'Round light in the foot of a wall',
  evidence: 'st0286, st0287 and st0288 (Titanic) for form and size; st0403 (Titanic) for those that stand open to starboard', status: 'photograph',
  note: 'Where the leaf of an open one is does not show in st0403: nothing stands out from the wall that could be it. It is left out there and may have been swung in or unshipped.',
  mount: 'wall', up: .19, budget: 1500,wear: 1, material: WHITE,
  options: {form: 'plain', hand: 1, open: false}, forms: {far: {with: {form: 'far'}, at: 9, budget: 340}}, look: [.03, 0, 0],
  draw(g, p) {
    const n = N[p.with.form], far = p.with.form === 'far', L = LIGHT, h = p.with.hand;
    // The lap of the wall cuts the plate off above, and the strip at the foot of the wall below.
    if (!far) { const ring = (r, x) => Array.from({length: n.round + 1}, (_, i) => { const t = 2 * Math.PI * i / n.round, s = Math.sin(t), q = r > L.ring ? Math.max(L.ring - .003, Math.min(r, s > .01 ? L.lap / s : s < -.01 ? -L.toe / s : r)) : r; return [x, q * Math.cos(t), q * s]; }); g.mat(WHITE); g.loft([ring(L.plate, 0), ring(L.plate, .007), ring(L.ring - .004, .008)], {creaseRow: [1]}); }
    g.at(outward, () => {
      g.mat(WHITE);
      g.turn([[L.ring, .006], [L.ring, .012], [L.bead + .010, .024], [L.bead + .003, .025], [L.bead - .002, .020], [L.bead - .004, .004]], n.round);
      g.mat(HOLE); g.turn([[L.bead, .004], [L.glass * .6, .0042], [0, .0045]], n.round);
      if (p.with.open) return;
      g.mat(WHITE); g.turn([[L.bead - .002, .018], [L.bead, .028], [L.bead - .005, .038], [L.glass + .006, .040], [L.glass, .034], [L.glass, .020]], n.round);
      g.mat('store/glass-clear'); g.turn([[L.glass + .002, .034], [L.glass * .6, .035], [0, .0355]], n.round);
    });
    if (far) return;
    // Two lugs of the hinge, painted over with the wall, and the ear of the leaf between them.
    g.mat(WHITE); for (const k of [-1, 1]) g.box([.006, -h * L.pin - .013, k * .025 - .009], [.046, -h * L.pin + .013, k * .025 + .009], {bevel: .004});
    if (!p.with.open) g.box([.022, -h * .1445 - .0245, -.013], [.040, -h * .1445 + .0245, .013], {bevel: .003});
    // The fork, and the screw that swings out of it and hangs down when the light is open.
    const y = h * .160; for (const k of [-1, 1]) g.box([.006, y - .018, k * .019 - .0085], [.044, y + .018, k * .019 + .0085], {bevel: .004});
    g.mat(IRON); const a = p.with.open ? -1.1 : 0, on = t => [.034 + Math.cos(a) * t, y, Math.sin(a) * t];
    g.tube([on(0), on(.056)], .0085, n.small, {caps: true}); g.tube([on(.020), on(.038)], .0165, n.small + 4, {caps: true});
  },
};
