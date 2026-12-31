// The long counter of the enquiry office, in the broad arch. Its front stands .25 before the arch
// and is 1.02 high (solved camera; its foot came out on the floor to a centimetre). Panels between
// strips and a carved band under the top as on the stands before it: read from the photograph
// right of the second stand. “A long counter fitted drawers”: lot 3725. crew/props/purser.md.
// Axes: x out of the front, toward the hall; the clerks stand at x less than -.81.
import {place} from '../core.mjs';
import {range} from '../rooms/stairs-sculpt.mjs';
import {tufts} from './_purser-joinery.mjs';

const W = 3.63, IN = 3.47, H = 1.02, OUT = .25, BACK = -.81, OAK = 'store/oak', CARVED = 'store/oak-carved', PLAIN = 'store/oak-plain', N = 5, T = .034;
const DZ = [.80, .955], SLOT = i => { const w = (IN - .10) / N, y = -IN / 2 + .05 + i * w; return [y + .012, y + w - .012]; };

export default {
  name: 'purser-counter', label: 'Counter of the enquiry office',
  evidence: 'Olympic, photograph of the 1920s (found/purser/olympic_first_office_C.jpg), camera solved; sale of Olympic, 1935, lot 3725: a long counter fitted drawers; length by Titanic’s plan, NARA 5722336', status: 'sister', ship: 'Olympic',
  note: 'The side toward the hall is measured where people leave it free. The clerks’ side is not seen anywhere: five drawers and open shelves below are inferred.',
  mount: 'floor', budget: 12000, wear: 1, solid: true, material: OAK, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 8, budget: 2050}},
  joints: {}, look: [0, 0, .6],
  moving: Object.fromEntries(range(1, N, N - 1).map(i => ['drawer-' + i, {how: 'slide', axis: [-1, 0, 0], from: 0, to: .36, rest: 0}])),
  photos: [{file: 'found/purser/olympic_first_office_C.jpg', crop: [540, 350, 800, 600], note: 'Between the stands, Olympic', light: 'lamp'}],
  draw(g, p) {
    const far = p.with.form === 'far', w = W / 2, n = IN / 2; g.step = far ? 1.2 : .5; g.mat(OAK);
    // Before the arch the counter is as broad as the arch with its bands; within it, as the opening.
    g.box([-OUT + .001, -w, 0], [0, w, H - T], {skip: '+z-z-x', step: .35}); for (const s of [-1, 1]) g.quad([-OUT + .001, s < 0 ? -w : n, 0], [0, w - n, 0], [0, 0, H - T], {back: true});
    const path = [[-OUT, -w, 0], [0, -w, 0], [0, w, 0], [-OUT, w, 0]], run = o => g.mould(o, path, {step: far ? 4 : .6});
    run([[.024, 0], [.024, .110], [.018, .124], [.008, .136], [0, .142]]);
    // Strips and panels: five bays of .72.
    const bays = 5, bw = W / bays, z0 = .20, z1 = .835;
    for (let i = 0; i <= bays; i++) { const y = Math.min(w - .045, Math.max(-w + .045, -w + i * bw)); g.box([0, y - .045, .142], [.010, y + .045, z1 + .02], {bevel: .002, skip: '-x'}); if (!far) for (const k of [-.018, .018]) g.box([.010, y + k - .003, .22], [.0135, y + k + .003, z1 - .04], {skip: '-x'}); }
    for (let i = 0; i < bays; i++) {
      const a = -w + i * bw + (i ? .045 : .09) + .045, b = -w + (i + 1) * bw - (i < bays - 1 ? .045 : .09) - .045, ring = (e, x) => [[x, a + e, z0 + e], [x, b - e, z0 + e], [x, b - e, z1 - e], [x, a + e, z1 - e]];
      g.loft([ring(-.012, .001), ring(-.008, .012), ring(.006, .015), ring(.018, .008), ring(.026, .002), ...far ? [] : [ring(.034, .004), ring(.062, .011)]], {closeU: true, creaseCol: [0, 1, 2, 3], creaseRow: far ? [1, 2, 3] : [1, 2, 3, 5]}); const e = far ? .026 : .062, x = far ? .002 : .011; g.quad([x, a + e, z0 + e], [0, b - a - 2 * e, 0], [0, 0, z1 - z0 - 2 * e], {step: .4});
    }
    // Carved band under the top, the same as round the stands and a little larger.
    run([[0, .852], [.008, .856], [.012, .866]]); g.mat(CARVED); run([[.006, .866], [.006, .944]]);
    if (!far) g.at(place(0, 0, .905), () => tufts(g, .006, W, 1.5));
    g.mat(OAK); run([[.006, .944], [.016, .948], [.022, .958], [.024, .972], [.036, .984], [.040, H - .010], [.036, H], [-.05, H]]);
    // The top, polished by hands: one board broad enough for a book, with a rounded edge to the clerks.
    g.box([BACK, -n, H - T], [-OUT, n, H], {bevel: .006, step: .35}); g.quad([-OUT, -w, H], [OUT - .045, 0, 0], [0, W, 0], {step: .35});
    // The clerks' side: ends, partitions, drawers, two shelves for forms.
    g.mat(PLAIN); for (const s of [-1, 1]) g.box([BACK + .02, s > 0 ? n - .061 : -n, 0], [-OUT, s > 0 ? n : -n + .061, H - T], {bevel: .002, step: far ? .4 : .16});
    g.quad([-OUT, n, 0], [0, -IN, 0], [0, 0, H - T], {step: .4}); g.box([BACK + .02, -n + .025, DZ[0] - .032], [-OUT, n - .025, DZ[0] - .010], {bevel: .002}); g.box([BACK + .02, -n + .025, H - T - .025], [BACK + .06, n - .025, H - T], {});
    for (const z of [.12, .44]) g.box([BACK + .06, -n + .025, z], [-OUT, n - .025, z + .020], {bevel: .002}); g.box([BACK + .08, -n + .025, 0], [BACK + .10, n - .025, .12], {});
    for (let i = 1; i < N; i++) { const y = -n + .05 + i * (IN - .10) / N; g.box([BACK + .02, y - .011, .14], [-OUT, y + .011, H - T], {bevel: .002, step: far ? .4 : .16}); } // points of light between the corners: these all lie buried
    for (let i = 0; i < N; i++) p.move('drawer-' + (i + 1), () => {
      const [a, b] = SLOT(i), x = BACK + .018, d = .42; g.mat(OAK); g.box([x - .004, a, DZ[0]], [x + .018, b, DZ[1]], {bevel: far ? 0 : .003});
      g.mat(PLAIN); g.box([x + .018, a + .006, DZ[0] + .004], [x + d, a + .018, DZ[1] - .020], {}); g.box([x + .018, b - .018, DZ[0] + .004], [x + d, b - .006, DZ[1] - .020], {}); g.box([x + d - .012, a + .018, DZ[0] + .004], [x + d, b - .018, DZ[1] - .020], {}); g.box([x + .018, a + .018, DZ[0] + .008], [x + d - .012, b - .018, DZ[0] + .016], {});
      if (far) return; g.mat('store/nickel-plate'); const c = (a + b) / 2, z = (DZ[0] + DZ[1]) / 2; // a cup pull and a lock
      g.at(place(x - .004, c, z, Math.PI), () => g.loft(range(-1, 1, 8).map(t => range(0, Math.PI / 2, 4).map(q => [.022 * Math.sin(q) * Math.sqrt(1 - t * t * .85), t * .045, .012 - .030 * (1 - Math.cos(q)) * 1 + 0])), {both: true}));
      g.at(place(x - .004, c, z + .042, Math.PI, {tilt: Math.PI / 2}), () => g.turn([[.010, 0], [.010, .002], [.003, .003], [.0004, .001]], 12));
    });
  },
};
