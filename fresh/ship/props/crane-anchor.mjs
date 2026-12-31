// The crane that lifts the centre anchor out of its well: a round post and one
// spar, its head held to the head of the post by wires; no motor. The fall goes
// to a capstan. Form from the rigging plan of ship no. 401 (2 1/2 inch wire, treble
// blocks); NARA 5722336 B for its place. Its size was once read from that plan as post
// 3.3 and spar 5.9 m, a scale 1.2 too small: the head of the post stands 3.8 to 4.2 over
// the deck in st0386 and st0333 (Titanic), and NARA's profile draws post 4.0 and spar 7.1.
// The head of the spar, met by rays from Stuart and st0386, gives 7.28 and a lean
// of 37 degrees, the plan's own. No purchase shows in any photograph of April 1912, and so the ship
// carries crane-anchor-stuart.mjs; this one is rigged for work. Origin on the deck
// under the post, x toward the spar.
import {add, sub, mul, cross, unit, mix} from '../core.mjs';
import {works} from '../works.mjs';

const RAD = Math.PI / 180, range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
export const POST = 4.0, FOOT = [.30, .32], SPAR = 7.28, LEAN = {sea: 37, stuart: 37};
export const tip = lean => [FOOT[0] + SPAR * Math.sin(lean * RAD), FOOT[1] + SPAR * Math.cos(lean * RAD)];
export const TIE = .032;
const TIP = tip(LEAN.sea);
const DROP = 1.7, HEAD = TIP[1] - .34, onto = (g, p, z, draw) => { const Z = unit(z), X = unit(cross(Math.abs(Z[2]) > .9 ? [0, 1, 0] : [0, 0, 1], Z)); g.at({X, Y: cross(Z, X), Z, o: p, flip: false}, draw); };
const rod = (g, p, q, r, n) => onto(g, p, sub(q, p), () => { const l = Math.hypot(...sub(q, p)); g.turn([[.0005, 0], [r, 0], [r, l], [.0005, l]], n); });

const drive = works({
  driver: {part: 'hook', unit: 'metres', from: -2.6, to: 1.0, rest: 0, secs: 45, by: 'the fall, taken to a capstan (the capstan is not in evidence)'},
  parts: {
    post: {turn: [0, 0, 1], at: [0, 0, 0]},
    hook: {slide: [0, 0, 1], on: 'post'},
    falls: {stretch: [0, 0, -1], at: [TIP[0], 0, HEAD], length: DROP, on: 'post'},
  },
  links: [{name: 'reeves', cam: ['hook', 'falls'], law: [[-10, 10], [10, -10]]}],
  drives: {slew: {part: 'post', unit: 'degrees', from: -100, to: 100, rest: 0, secs: 40, by: 'hands on the hook or a guy; travel inferred'}},
  touch: [['post', 'frame', 'the post turns in its step on the deck'], ['falls', 'post', 'over the sheaves'], ['falls', 'hook', 'over the sheaves']],
});

export default {
  name: 'crane-anchor', label: 'Crane of the centre anchor', mount: 'floor', wear: 1, up: 0, material: 'store/gloss-white', works: drive, budget: 3500,
  options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 10, budget: 9000}, far: {with: {form: 'far'}, at: 60, budget: 500}},
  evidence: 'Rigging plan of ship no. 401 (form and proportions); NARA 5722336 B (place); st0343 (Titanic, 10 April 1912: head of the spar and its two guys)', status: 'measured',
  photos: [{file: 'evidence/video-every-picture/sources/st0343__commons.jpg', crop: [4180, 1620, 4520, 2010], note: 'Titanic, 10 April 1912', light: 'day'}],
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 6 : p.with.form === 'near' ? 20 : 12, m = far ? 4 : 8, wire = far ? 3 : 5;
    step(g, p);
    p.move('post', () => standing(g, p, TIP, true));
    p.move('falls', () => { g.mat('store/wire-rope'); for (const y of far ? [0] : [-.09, -.03, .03, .09]) for (const x of far ? [0] : [-.10, .10]) g.tube([[TIP[0] + x, y, HEAD], [TIP[0] + x, y, HEAD - DROP]], .010, wire); });
    p.move('hook', () => {
      const z = HEAD - DROP; block(g, [TIP[0], 0, z], 3, far, n); if (far) return;
      g.mat('store/steel-forged'); rod(g, [TIP[0], 0, z - .34], [TIP[0], 0, z - .20], .028, m);
      const c = z - .45; g.tube([[TIP[0], 0, z - .30], ...range(90, -170, 12).map(a => [TIP[0] + .085 * Math.cos(a * RAD), 0, c + .085 * Math.sin(a * RAD)])], t => t > .8 ? .028 - (t - .8) * .09 : .030, m, {caps: true});
    });
  },
};
// The step on the deck, bolted down.
export function step(g, p) {
  const far = p.with.form === 'far', n = far ? 6 : p.with.form === 'near' ? 20 : 12;
  g.mat('store/gloss-white'); g.turn([[.42, 0], [.42, .03], [.34, .05], [.30, .16], [.27, .18], [.0005, .18]], n);
  if (!far) for (const a of range(0, 315, 7)) onto(g, [.37 * Math.cos(a * RAD), .37 * Math.sin(a * RAD), .035], [0, 0, 1], () => g.turn([[.025, 0], [.025, .025], [.0005, .025]], 6));
}
// All that turns with the post: post, spar with its head at `TIP`, the wires, and
// with `purchase` the upper block.
export function standing(g, p, TIP, purchase) {
      const far = p.with.form === 'far', n = far ? 6 : p.with.form === 'near' ? 20 : 12, m = far ? 4 : 8, wire = far ? 3 : 5;
      g.mat('store/gloss-white'); g.turn([[.24, .18], [.25, .20], [.25, .42], [.235, .45], [.165, POST - .1], [.18, POST - .09], [.18, POST - .02], [.15, POST], [.0005, POST + .01]], n);
      // The spar, on a pin between two lugs at the foot of the post.
      for (const s of [-1, 1]) g.box([.20, s * .13 - .015, FOOT[1] - .09], [FOOT[0] + .09, s * .13 + .015, FOOT[1] + .09], {bevel: far ? 0 : .01});
      rod(g, [FOOT[0], -.17, FOOT[1]], [FOOT[0], .17, FOOT[1]], .035, m);
      const a = [FOOT[0], 0, FOOT[1]], b = [TIP[0], 0, TIP[1]], at = t => add(a, mul(sub(b, a), t));
      g.tube([a, at(.06), at(.12), at(.35), at(.8), at(.96), b], t => mix(.115, .075, Math.abs(t - .3) / .7), n, {caps: true});
      // Head of the spar and of the post: bands with eyes, and the wires between them.
      rod(g, [b[0], -.12, b[2] - .05], [b[0], .12, b[2] - .05], .03, m); g.box([b[0] - .11, -.10, b[2] - .10], [b[0] + .11, .10, b[2] + .04], {bevel: far ? 0 : .015});
      g.box([-.06, -.20, POST - .12], [.24, .20, POST - .04], {bevel: far ? 0 : .015});
      // Two iron rods, white like the spar. In st0386 this tie is as broad and as grey as the spar itself
      // (note 17), where a wire of .022 would not show at all: 8.8 dots to the metre.
      for (const s of [-1, 1]) g.tube([[b[0], s * .11, b[2] - .05], [.2, s * .17, POST - .08]], TIE, far ? 4 : 8);
      if (purchase) block(g, [TIP[0], 0, HEAD], 3, far, n, b[2] - .05);
}
// An iron block of three sheaves: cheeks, partings, straps.
function block(g, [x, y, z], k, far, n, hang) {
  g.mat('store/iron-japanned'); const w = .06, half = k * w / 2;
  const ring = range(0, 330, far ? 5 : 11).map(a => [x + .135 * Math.cos(a * RAD), z + .19 * Math.sin(a * RAD)]);
  for (let i = 0; i <= (far ? 1 : k); i++) { const v = y - half + (far ? i * 2 * half : i * w), t = .006; g.fill(ring, ([a, b]) => [a, v - t, b], {step: 1}); g.fill(ring, ([a, b]) => [a, v + t, b], {step: 1, flip: true}); }
  if (far) return;
  for (let i = 0; i < k; i++) onto(g, [x, y - half + i * w + .01, z], [0, 1, 0], () => g.turn([[.02, 0], [.11, 0], [.095, w / 2 - .01], [.11, w - .02], [.02, w - .02]], n));
  rod(g, [x, y - half - .03, z], [x, y + half + .03, z], .022, 8);
  if (hang) for (const s of [-1, 1]) rod(g, [x, s * .02, z + .15], [x, s * .02, hang], .016, 6);
}
void unit;
