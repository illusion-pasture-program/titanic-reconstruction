// White chest on the wall of the second-class entrance, starboard side only.
//
// st0393 (Titanic, 11 April 1912) has its after face and outer side whole, sharp and
// close to the camera: a plain box with a moulded lid, its underside clear of the deck,
// a shaped foot under the after outer corner, and a white pipe that comes out of the
// after face, has a flange half way down, bends toward the wall and ends open over the
// deck. What it held is not known. No twin is seen to port in st0394.
//
// Axes: x forward from its after face; -y outboard from the plate of the wall (starboard);
// z up from the deck. Drawn in a frame mirrored in y, so that y below counts outboard. The rays of its edges are read to .01, its distance from the camera only to
// .3: length and depth hang on where the wall stands.
import {place} from '../core.mjs';

export const CHEST = {l: .72, d: .53, low: .29, high: 1.365, pipe: {y: .21, out: .035, from: .87, flange: .50, bend: [.35, .23], to: .06, in: .10, r: .018}};
const WHITE = 'store/gloss-white~1';

export default {
  name: 'deck-chest', label: 'Chest on the boat deck',
  evidence: 'st0393, Titanic, 11 April 1912, left edge at 0 to 125, 508 to 694',
  status: 'photograph', note: 'Use unknown. Forward end, hidden by the box itself, and the hold on the wall are inferred. Distance from the camera to .3 m.',
  mount: 'floor', budget: 1400, wear: 1, material: WHITE,
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 18, budget: 60}},
  look: [-1.4, -1.2, 1.5],
  draw(g, p) { g.at(place(0, 0, 0, 0, {mirror: true}), () => this.build(g, p)); },
  build(g, p) {
    const {l, d, low, high, pipe: P} = CHEST, far = p.with.form === 'far';
    g.mat(WHITE);
    g.box([0, 0, low], [l, d, high - .06], far ? {skip: '-y', step: 3} : {bevel: .006});
    // The lid stands out over the box: a hollow under a square nosing.
    if (far) g.box([-.03, 0, high - .06], [l + .03, d + .03, high], {skip: '-y', step: 3});
    else { g.box([-.012, 0, high - .075], [l + .012, d + .012, high - .045], {bevel: .008}); g.box([-.032, 0, high - .040], [l + .032, d + .032, high], {bevel: .010}); }
    // Feet: broad under the box and narrow on the deck, hollowed forward (near) edge.
    const foot = [[.02, 0], [.09, 0], [.10, .07], [.17, .13], [.27, .22], [.29, low + .01], [.02, low + .01]];
    for (const y of [.05, d - .07]) {
      const at = o => foot.map(([x, z]) => [x, y + o, z]);
      if (far) { g.box([.02, y, 0], [.15, y + .03, low], {skip: '-z', step: 3}); continue; }
      g.fill(foot, ([x, z]) => [x, y, z], {step: 1, flip: false}); g.fill(foot, ([x, z]) => [x, y + .03, z], {step: 1, flip: true});
      g.loft([at(0), at(.03)], {closeU: true, both: true});
    }
    if (far) return;
    // Its drain, open at the end over the deck.
    const line = [[.01, P.y, P.from], [-P.out, P.y, P.from - .03], [-P.out, P.y, P.bend[0]], [-P.out, P.in, P.bend[1]], [-P.out, P.in, P.to]];
    g.tube(line, P.r, 10); g.at(place(-P.out, P.y, P.flange - .012), () => g.turn([[P.r, 0], [.042, 0], [.042, .024], [P.r, .024]], 14));
  },
};
