// Lock and handle of the ordinary cabin doors, by class. cabins.mjs draws them into its
// kinds of door, on both faces of the leaf, so they cost no thing set down of their own.
// The doors made after photographs have theirs in first-kit.mjs and props/_door-louvred.mjs.
// Page: crew/props/door-number.md.
//
// first   Mortice lock in the thick of the leaf (Shipbuilder Fig. 111), so no case is seen:
//         an oval knob on a small rose and beside it an oval plate with the keyhole, both on
//         the middle rail. Place: Olympic C-82 (knob .126, key .056 from the edge) and the
//         holes bored for them in H1531, Olympic; the tall oval of the knob: H1728, Titanic.
//         Plated: sale of 1935, "mortice locks ... plated furniture".
// second  The same lock; "plated handles" in the lots of the second-class enclosures. No
//         photograph shows one. One long plate with a round knob over the key is inferred.
// third   "Painted matchboard doors with locks", "brass furniture": a rim knob and a round
//         keyhole plate. Their form is inferred. Crew doors of the same pattern share it.
//
// First class also has a finger plate over the knob: mahogany (sale of 1935, "mahogany finger
// plate"), .06 by .40 with round ends, .02 from the edge, measured on Fig. 111.
import {hingeAt} from '../first-doors.mjs';
import {PHOTO_WALLS} from '../panels.mjs';

const PLATE = {half: .030, edge: .050, lo: .962, hi: 1.360, out: .004}, ARC = Array.from({length: 7}, (_, i) => Math.PI * i / 6);
const ROSE = [[.019, 0], [.0185, .003], [.011, .005], [.0085, .009], [.008, .024]];
const OVAL = [[.0085, .024], [.0165, .029], [.0205, .038], [.0165, .047], [.008, .0515], [0, .0525]];
const ROUND = [[.0085, .022], [.017, .026], [.0225, .036], [.0195, .046], [.010, .0515], [0, .0525]];

// `b`: the free edge of the leaf, `t` half its thickness, `k` 1 or -1 the face, along y.
export function doorGear(g, cls, b, t, k) {
  // Z out of the face, so that turned work stands on it.
  const on = (v, z, out, draw, s = [1, 1]) => g.at({X: [k * s[0], 0, 0], Y: [0, 0, -s[1]], Z: [0, k, 0], o: [b - v, k * (t + out), z], flip: false}, draw);
  const key = (v, z, out) => { g.mat('store/void'); on(v, z, out, () => { g.turn([[.0032, 0], [.0032, .0004], [0, .0004]], 6); g.box([-.0015, .001, 0], [.0015, .011, .0004], {skip: '-z'}); }); };
  if (cls === 'first') {
    if (PHOTO_WALLS) {
      const {half: r, edge, lo, hi, out} = PLATE, c = b - edge, ring = [1, -1].flatMap(q => ARC.map(n => [c + q * r * Math.cos(n), q > 0 ? hi - r + r * Math.sin(n) : lo + r - r * Math.sin(n)]));
      g.mat('store/mahogany-dark'); g.fill(ring, ([u, v]) => [u, k * (t + out), v], {step: 1, flip: k > 0});
    }
    g.mat('store/nickel-plate~2'); on(.126, .92, 0, () => g.turn(ROSE, 14)); on(.126, .92, 0, () => g.turn(OVAL, 14), [.83, 1.25]);
    on(.052, .92, 0, () => g.turn([[.0125, 0], [.012, .0022], [0, .0026]], 12), [.85, 1.45]); key(.052, .922, .0027);
  } else if (cls === 'second') {
    g.mat('store/nickel-plate~2'); g.box([b - .073, k > 0 ? t : -t - .003, .835], [b - .029, k > 0 ? t + .003 : -t, 1.005], {bevel: .001});
    on(.051, .955, .003, () => g.turn([[.013, 0], [.012, .004], [.008, .006], [.008, .022]], 10)); on(.051, .955, .003, () => g.turn(ROUND, 12)); key(.051, .885, .0031);
  } else {
    g.mat('store/brass-satin~3'); on(.058, .955, 0, () => g.turn(ROSE, 10)); on(.058, .955, 0, () => g.turn(ROUND, 12));
    on(.058, .875, 0, () => g.turn([[.014, 0], [.013, .002], [0, .0024]], 10)); key(.058, .877, .0025);
  }
}

// The edge a single leaf hangs from: that of the plans, or the one that comes first by x + .37 y
// (first-doors.mjs). 0 if it is p, a half turn if it is q. The knob is drawn at the other edge,
// and cabins.mjs turns each door to suit: the test holds it to that.
export const handed = (p, q, z = null) => hingeAt(p, q, z) ? Math.PI : 0;
