// The triple steam whistle on the fore side of each funnel: three bells of 9,
// 15 and 12 inches on one branched pipe. Shipbuilder 1911, Fig. 71 and p. 65.
// Measured on the figure against the 15-inch bell; crew/briefs/funnels.md, 3.
//
// Origin: the middle of the flange it stands on. z along the funnel's axis,
// which leans 1 in 6 aft, x forward, y to port.
import {place} from '../core.mjs';

const TAU = Math.PI * 2, LEAN = -Math.atan(.167);
// [name, to port, radius, foot of the bell, head of the bell]
export const BELLS = [['middle', 0, .1905, .54, 1.25], ['starboard', -.413, .1143, .48, .87], ['port', .412, .1524, .52, 1.09]];
const BRASS = 'store/brass-satin', CAST = 'store/gunmetal', BOLT = 'store/brass-dull';

export default {
  name: 'funnel-whistles', label: 'Triple steam whistle',
  evidence: 'The Shipbuilder 1911, Fig. 71 (bells 9, 15 and 12 in; 4 ft 2 1/2 in high, 3 ft 6 in wide); place and order against Stuart',
  status: 'sister', ship: 'Olympic',
  note: 'The shorter bell to starboard, as Stuart has it. Only the sets of funnels 1 and 2 were connected. Metal bare, tone from Stuart; polish inferred. The inside of the valve is not drawn.',
  mount: 'floor', budget: 4200, wear: 2, material: BRASS,
  options: {form: 'plain'},
  forms: {far: {with: {form: 'far'}, at: 26, budget: 330}},
  joints: {steam: [0, 0, 0]},
  photos: [{file: 'evidence/magazine/figures/p0257_fig_71.jpg', note: 'Fig. 71, seen from ahead', light: 'day'}],

  draw(g, p) {
    const far = p.with.form === 'far', seg = far ? 7 : 18; g.step = .5;
    g.at(place(0, 0, 0, 0, {tilt: LEAN}), () => {
      for (const [, y, r, lo, hi] of BELLS) g.at(place(0, y, 0), () => bell(g, r, lo, hi, seg, far));
      if (far) { g.mat(CAST); g.box([-.05, -.45, .10], [.05, .45, .30]); return; }
      casting(g);
    });
  },
};

function bell(g, r, lo, hi, seg, far) {
  g.mat(BRASS);
  if (far) { g.turn([[r * 1.02, .40], [r, hi - .05], [0, hi + .03]], seg); return; }
  // The cup: steam comes up through the ring between its lip and the plate.
  g.turn([[.052, .325], [r * .55, .345], [r * .92, .385], [r * 1.02, .405], [r * 1.02, .428], [r * .965, .432], [r * .955, .418], [r * .90, .418], [r * .89, .43], [0, .432]], seg);
  g.turn([[.022, .43], [.022, lo + .11]], 10);
  // The bell, open below, its rim thinned to an edge. The wall is .009 thick.
  g.turn([[r - .009, lo + .012], [r - .004, lo], [r, lo + .004], [r, hi - .055], [r * .985, hi - .034], [r * .90, hi - .016], [r * .40, hi - .004], [.036, hi]], seg, {crease: 30});
  g.mat('store/brass-dull'); g.loft([lo + .012, lo + .16].map(z => Array.from({length: seg}, (_, j) => [(r - .009) * Math.cos(j / seg * TAU), (r - .009) * Math.sin(j / seg * TAU), z])), {closeU: true, flip: true});
  g.at(place(0, 0, lo + .16, 0), () => { g.mat('store/void'); const c = g.vertex([0, 0, 0], [0, 0, -1], [0, 0]), q = Array.from({length: seg}, (_, j) => g.vertex([(r - .009) * Math.cos(j / seg * TAU), (r - .009) * Math.sin(j / seg * TAU), 0], [0, 0, -1], [0, 0])); q.forEach((a, j) => g.tri(c, q[(j + 1) % seg], a)); });
  // Spindle and nut on the crown.
  g.mat(BOLT); g.turn([[.034, hi - .004], [.034, hi + .018], [.029, hi + .022], [0, hi + .022]], 6); g.turn([[.013, hi + .02], [.013, hi + .036], [0, hi + .04]], 8);
}

function casting(g) {
  g.mat(CAST);
  const disc = (x, y, z, r, t, n = 16) => g.at(place(x, y, z), () => g.turn([[r, 0], [r, t - .004], [r - .004, t], [0, t]], n));
  const under = (x, y, z, r, n = 16) => g.at(place(x, y, z), () => { const c = g.vertex([0, 0, 0], [0, 0, -1], [0, 0]), q = Array.from({length: n}, (_, j) => g.vertex([r * Math.cos(j / n * TAU), r * Math.sin(j / n * TAU), 0], [0, 0, -1], [0, 0])); q.forEach((a, j) => g.tri(c, q[(j + 1) % n], a)); });
  const bolts = (x, y, z, r, n) => { g.mat(BOLT); for (let i = 0; i < n; i++) { const t = (i + .5) / n * TAU; g.at(place(x + r * Math.cos(t), y + r * Math.sin(t), z), () => g.turn([[.0105, 0], [.0105, .011], [0, .013]], 6)); } g.mat(CAST); };
  disc(0, 0, 0, .135, .026); bolts(0, 0, .026, .110, 8);
  // Body with its branches: a swelling in the middle, elbows at both ends.
  g.turn([[.070, .026], [.060, .05], [.074, .09], [.092, .15], [.074, .205], [.056, .232]], 18);
  for (const [y, r] of [[-.413, .036], [.412, .042]]) {
    const s = Math.sign(y), e = Math.abs(y), b = .085, path = [[0, s * .05, .15], [0, s * (e - b), .15]];
    for (let i = 1; i <= 5; i++) { const q = i / 5 * Math.PI / 2; path.push([0, s * (e - b + b * Math.sin(q)), .15 + b * (1 - Math.cos(q))]); }
    g.tube(path, r, 12);
  }
  for (const [y, r] of [[0, .098], [-.413, .080], [.412, .088]]) {
    under(0, y, .232, r); disc(0, y, .232, r, .020); disc(0, y, .254, r, .020); bolts(0, y, .274, r - .018, y ? 6 : 8);
    g.at(place(0, y, 0), () => g.turn([[.045, .274], [.045, .325]], 14));
  }
  // Four lugs with an eye, by which it is stayed to the ladder.
  for (const [x, y] of [[.085, .12], [.085, -.12], [-.085, .12], [-.085, -.12]]) {
    g.box([x - .008, y - .034, .11], [x + .008, y + .034, .19]); g.mat('store/void'); for (const k of [-1, 1]) g.box([x + k * .0085 - .0004, y - .011, .139], [x + k * .0085 + .0004, y + .011, .161]); g.mat(CAST);
  }
  // Lever of the valve, with the eye its rod goes down from.
  g.mat(BOLT); g.box([.06, -.012, .055], [.235, .012, .075], {bevel: .004}); g.tube([[.225, 0, .085], [.225, 0, -.12]], .006, 6, {caps: true});
}
