// Where the ten ash ejectors stand, and the recesses of the bunkers they stand in.
//
// The Shipbuilder 1911, Plate V, prints each of them (A.E.) in a recess of the bunker, with its
// pipe dashed: it goes out to the ship's side inside the bunker. Plate VI draws the two of
// room 2 large: hopper, hinge toward the back of the recess, valves at the inboard end, pipe
// straight outboard. On the orlop, 7.3 over the keel, the recess is narrower and lies further
// out, round the pipe: a trunk that rises with it. On G a square trunk stands on the same line in
// rooms 5 and 6. Hopper and those openings lie on one slope, .31 to .49 out for every metre up (port
// in room 2: .83), and Fig. 44 draws .44. Until 26 December ours stood before the bunker, and its
// pipe crossed the ash hoist (owner's notes 115, 117, 118).
//
// Taken from the plan data: the ring of each recess. Read off the plates here: how far the hopper stands
// behind the face of the bunker (`back`) and from the inboard wall (`in`), and the middle of the
// trunk on the orlop (`up`). Inferred: the height of the opening, 2.55, under the lamps of the
// bunker face, and lower where the pipe goes up through its head; the outboard end of the recess to
// port in room 6, which Plate V leaves open: taken like the one to starboard.
import {add, cross, mix, mul, sub, unit} from '../core.mjs';
import {plan, FLOORS} from '../plan.mjs';
import {TAU, aim, rivet} from './machinery-kit.mjs';
import {note} from './machinery-joints.mjs';

export const PLATES = FLOORS.stokehold, HEAD = 2.55, ORLOP = 7.3;
export const PIPE = .10;                      // radius of the discharge pipe
export const FOOT = {u: .23, z: .15};         // where its line begins, outboard of the hopper and over the plates
export const INLET = {flange: -.585, bend: -.80, z: .15}; // the water, inboard of the hopper, along the ship's breadth
const READ = {
  '2p': [.50, 1.00, 9.49], '2s': [.50, 1.37, 9.74], '3p': [.44, .97, 9.58], '3s': [.44, 1.24, 9.70],
  // In room 4 the hopper is printed on the face of the bunker (read 0 to port, .15 before it to
  // starboard). There it stands on that face, and its pipe .17 behind it (`jut`): between the plate
  // and the next beam of G there is just room for the pipe.
  '4p': [0, 1.19, 9.40, .17], '4s': [0, 1.41, 9.33, .17],
  // Read .09 to .16 behind the face: .22, so that the pipe lies wholly behind the plate.
  '5p': [.22, 1.37, 9.42], '5s': [.22, 1.10, 9.33], '6p': [.22, 1.52, 9.93], '6s': [.22, 1.15, 9.61],
};
// The shoe, a sleeve cast at a slant, through which the pipe leaves the recess: radius, and its flange.
export const SHOE = {r: .125, edge: .04};
export const PITS = plan.machinery.details.filter(d => /^tank-br\d-/.test(d.id)).map(d => {
  const n = +d.id[7], q = Math.sign(d.y), key = n + (q > 0 ? 'p' : 's'), [back, inn, up, jut = 0] = READ[key], T = plan.machinery.throats[n - 2], f = n === 4 ? -1 : 1;
  const face = n === 4 ? plan.machinery.throats[3].a : T.b, deep = f > 0 ? face - d.a : d.b - face, near = Math.min(Math.abs(d.lo), Math.abs(d.hi)), far = key === '6p' ? 10.124 : Math.max(Math.abs(d.lo), Math.abs(d.hi));
  const y = near + inn, lean = +((up - y - FOOT.u) / (ORLOP - PLATES - FOOT.z)).toFixed(3), at = z => y + FOOT.u + lean * (z - PLATES - FOOT.z), zAt = v => PLATES + FOOT.z + (v - y - FOOT.u) / lean;
  // It leaves through the outboard wall where its shoe finds room there under the head, or else through the head.
  const k = Math.hypot(1, lean), tall = SHOE.r * k / lean + SHOE.edge, broad = SHOE.r * k + SHOE.edge, zw = zAt(far) - PLATES, wall = zw + tall < 2.72;
  const head = wall ? Math.max(HEAD, zw + tall + .03) : Math.min(HEAD, zAt(far - broad - .02) - PLATES), px = face - f * (back + jut), out = wall ? [px, q * far, PLATES + zw] : [px, q * at(PLATES + head), PLATES + head];
  return {id: d.id, room: n, side: q > 0 ? 'port' : 'stbd', q, f, face, x: face - f * back, y: q * y, jut, deep, near, far, lo: q > 0 ? near : -far, hi: q > 0 ? far : -near, lean, back, head,
    px, wall, out, normal: wall ? [0, -q, 0] : [0, 0, -1], dir: [0, q * lean / k, 1 / k],
    // The middle of the pipe at a height over the keel, and places along the water pipe.
    along: z => q * at(z), inlet: what => [px, q * (y + INLET[what]), PLATES + INLET.z]};
});
export const pitOf = (n, q) => PITS.find(p => p.room === n && p.q === Math.sign(q));
export const pitsOn = (x, f) => PITS.filter(p => p.f === f && Math.abs(p.face - x) < .05);
// What of the bunker face it takes, with the angle bar round its mouth.
export const mouthOf = p => [p.lo - .09, p.hi + .09];

// The floor of the stokehold goes on into the recess. `skin`: where the floor of the room ends.
export function pitFloor(g, p, skin) { const xb = p.face - p.f * p.deep; g.quad([Math.min(xb, skin), p.lo, PLATES], [Math.abs(skin - xb), 0, 0], [0, p.hi - p.lo, 0], {step: .4}); }

// The recess: four upright and level plates and angle bars in their corners and round the mouth. `skin`: the plane of the bunker plating. Its stiffeners stand in the coal, on the far side.
export function pit(g, p, skin) {
  const {f, lo, hi} = p, xb = p.face - f * p.deep, x0 = Math.min(xb, skin), dx = Math.abs(skin - xb), w = hi - lo, z = PLATES, h = p.head, o = {step: .4}, W = .065, T = .009;
  g.mat('machBunker'); g.quad([xb, lo, z], [0, w, 0], [0, 0, h], {...o, back: f < 0}); g.quad([x0, lo, z], [0, 0, h], [dx, 0, 0], o); g.quad([x0, hi, z], [dx, 0, 0], [0, 0, h], o); g.quad([x0, lo, z + h], [0, w, 0], [dx, 0, 0], o);
  const row = (a, b, n, every = .16) => { const l = Math.hypot(...sub(b, a)), k = Math.max(1, Math.round((l - .08) / every)); for (let i = 0; i <= k; i++) rivet(g, aim([0, 1, 2].map(v => mix(a[v], b[v], (.04 + (l - .08) * i / k) / l)), n), .012); };
  const bar = (a, b) => g.box([0, 1, 2].map(k => Math.min(a[k], b[k])), [0, 1, 2].map(k => Math.max(a[k], b[k])), {step: .7});
  g.mat('machBunker');
  // Corners at the back, upright and under the head.
  for (const [y, s] of [[lo, 1], [hi, -1]]) { bar([xb, y, z], [xb + f * T, y + s * W, z + h]); bar([xb, y, z], [xb + f * W, y + s * T, z + h]); row([xb + f * T, y + s * W * .6, z], [xb + f * T, y + s * W * .6, z + h], [f, 0, 0]); row([xb + f * W * .6, y + s * T, z], [xb + f * W * .6, y + s * T, z + h], [0, s, 0]); }
  bar([xb, lo, z + h], [xb + f * T, hi, z + h - W]); row([xb + f * T, lo + W, z + h - W * .6], [xb + f * T, hi - W, z + h - W * .6], [f, 0, 0]);
  // Round the mouth, on the face of the bunker.
  for (const [y, s] of [[lo, -1], [hi, 1]]) { bar([skin, y, z], [skin + f * T, y + s * .075, z + h + .075]); row([skin + f * T, y + s * .045, z], [skin + f * T, y + s * .045, z + h + .06], [f, 0, 0]); }
  bar([skin, lo, z + h], [skin + f * T, hi, z + h + .075]); row([skin + f * T, lo, z + h + .045], [skin + f * T, hi, z + h + .045], [f, 0, 0]);
}

// A pipe that goes through a plate at a slant: a flange on the plate as long as the slant makes it, a
// sleeve cast on it in the line of the pipe, and the ring that packs it. `o` on the plate, `n` out of
// the plate towards the eye, `d` along the pipe into the plate.
export function shoe(g, o, n, d, r) {
  const from = g.idx.length, D = unit(d), c = Math.abs(D[0] * n[0] + D[1] * n[1] + D[2] * n[2]), k = D[0] * n[0] + D[1] * n[1] + D[2] * n[2], E = unit(sub(D, mul(n, k))), W = cross(n, E), e = E[0] * D[0] + E[1] * D[1] + E[2] * D[2], U = unit(sub(E, mul(D, e))), {r: R, edge} = SHOE, N = 28;
  const ring = f => Array.from({length: N}, (_, i) => f(Math.cos(i / N * TAU), Math.sin(i / N * TAU))), flat = (q, out, up) => ring((a, b) => add(add(o, mul(n, up)), add(mul(E, a * (q / c + out)), mul(W, b * (q + out))))), round = (q, back) => ring((a, b) => add(add(o, mul(D, -back)), add(mul(U, a * q), mul(W, b * q))));
  const t = R / c * e + .05, body = {closeU: true, both: true}; g.mat('machBed');
  g.loft([flat(R, edge, 0), flat(R, edge, .014), flat(R, edge - .004, .018), flat(R, 0, .018)], {...body, creaseRow: [1, 2]});
  g.loft([ring((a, b) => add(o, add(mul(E, a * R / c), mul(W, b * R)))), round(R, t)], body);
  g.loft([round(R, t - .004), round(R + .022, t - .004), round(R + .022, t + .016), round(r * .99, t + .016)], {...body, creaseRow: [1, 2]});
  for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU, q = R + .008; g.at(aim(add(add(o, mul(D, -t - .016)), add(mul(U, q * Math.cos(a)), mul(W, q * Math.sin(a)))), mul(D, -1)), () => g.turn([[.012, 0], [.012, .012], [0, .013]], 6)); }
  for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * TAU, q = edge * .55; g.at(aim(add(add(o, mul(n, .018)), add(mul(E, Math.cos(a) * (R / c + q)), mul(W, Math.sin(a) * (R + q)))), n), () => g.turn([[.011, 0], [.011, .012], [0, .013]], 6)); }
  note(g, 'gland', [o], {r, from});
}
