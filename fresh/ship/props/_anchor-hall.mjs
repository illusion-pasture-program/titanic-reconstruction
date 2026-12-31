// Hall's stockless anchor, by N. Hingley & Sons, Netherton: the bowers of 7 3/4
// tons and the centre anchor of 15 1/2. Sizes and evidence: crew/props/anchor-bower-port.md
//
// The anchor's own axes: z up the shank from the pin, y along the pin (the
// width of the head), x to the side the arms swing to. Arms, head and palms are
// one casting that turns on the pin, 45 degrees either way; the shank does not.
import {add, sub, mul, dot, cross, unit, mix} from '../core.mjs';
import {works} from '../works.mjs';

const RAD = Math.PI / 180, TAU = 2 * Math.PI, range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const IRON = 'store/black-paint', STEEL = 'store/steel-forged';

// Cable of 3 3/8 inches: Shipbuilder 1911, p0330. A stud link is six diameters
// long and 3.6 wide, and takes up four in the run: the rule of the trade.
export const D = 3.375 * .0254, LINK = {d: D, long: 6 * D, wide: 3.6 * D}, PITCH = 4 * D;
// A link about its middle: x along it, y across, z square to its flat.
export function link(g, {d = D, long = 6 * d, wide = 3.6 * d, stud = true, arc = 5, ring = 8} = {}) {
  const r = (wide - d) / 2, s = (long - d) / 2 - r, half = (c, a) => range(a, a + 180, arc).map(t => [c + r * Math.cos(t * RAD), r * Math.sin(t * RAD), 0]), path = [...half(s, -90), ...half(-s, 90)];
  g.tube([...path, path[0]], d / 2, ring);
  if (stud) g.tube([[0, -r + d * .28, 0], [0, -r * .4, 0], [0, r * .4, 0], [0, r - d * .28, 0]], t => d * (t < .15 || t > .85 ? .46 : .30), Math.max(5, ring - 2));
}

// Head and arms, the bower's sizes: [height over the pin, inner edge, outer
// edge, half thickness at the edge and in the middle]. The outline is the
// yard's own drawing, rigging plan of ship no. 401; the thickness from Fig. 142.
const ARM = [[-.05, .215, 1.25, .30, .36], [.20, .24, 1.20, .27, .34], [.45, .36, 1.10, .21, .30], [.75, .50, 1.06, .155, .25], [1.0, .595, 1.10, .115, .21], [1.3, .63, 1.255, .08, .165], [1.5, .665, 1.235, .06, .13], [1.75, .82, 1.16, .045, .085], [1.93, 1.0, 1.10, .025, .035]];
// Head and palms: [from the middle, half depth, top, bottom].
const HEAD = [[.215, .71, .30, -.63], [.42, .60, .27, -.57], [.62, .45, .20, -.42], [.84, .40, .13, -.27], [1.02, .50, .09, -.22], [1.22, .61, .06, -.19], [1.37, .60, .05, -.15]];
// The bowers as the photographs of them show it, not as Fig. 142 shows the centre anchor:
// st0074 (sunlit, port, housed), st0139, st0188. Two round arms rise from the crown, bent like
// horns, and each ends in a hollow palm shaped like a spoon that opens away from the ship; the
// crown is a heavy block that draws in to a round lug at each end. Rows as above; the last
// number of an arm is how deep its palm is hollowed. Reach of the arms by st0139: tips 2.0 apart,
// 1.6 over the pin. The thicknesses are read against that length and are +- .04.
const HORN = [[.0, .20, .52, .15, .17, 0], [.18, .26, .74, .15, .17, 0], [.40, .46, .90, .14, .16, 0], [.65, .66, 1.01, .13, .15, 0], [.85, .75, 1.08, .12, .14, .02], [1.02, .78, 1.13, .12, .13, .08], [1.22, .81, 1.14, .10, .115, .10], [1.42, .85, 1.12, .075, .09, .07], [1.55, .90, 1.07, .05, .06, .03], [1.61, .95, 1.02, .02, .025, 0]];
const LUGS = [[.215, .71, .30, -.60], [.42, .60, .27, -.54], [.58, .42, .20, -.42], [.78, .27, .15, -.34], [1.0, .25, .13, -.33], [1.15, .28, .15, -.36], [1.31, .28, .15, -.36], [1.37, .21, .09, -.30]];
// Shank: half width along the pin, half depth. In Fig. 142 its side stands .45 m
// and more high at the shackle: a deep bar, not a square one.
const SHANK = z => [mix(.185, .150, z), mix(.160, .200, z)];
const smooth = (T, n) => { // Catmull and Rom, through every row
  const out = []; for (let i = 0; i + 1 < T.length; i++) for (let k = 0; k < n; k++) { const t = k / n, [p, a, b, q] = [T[Math.max(0, i - 1)], T[i], T[i + 1], T[Math.min(T.length - 1, i + 2)]]; out.push(a.map((v, j) => .5 * (2 * v + (b[j] - p[j]) * t + (2 * p[j] - 5 * v + 4 * b[j] - q[j]) * t * t + (3 * v - p[j] - 3 * b[j] + q[j]) * t ** 3))); } return [...out, T.at(-1)]; };

// `shank` direction and `out`, the side the arms swing to, in the axes of the
// object; `lies` the angle of the arms at rest; `eye` from the pin to the
// bolt of the shackle; `k` against the bower; `gear` shackle, end link, swivel,
// or the shackle alone.
export function anchor({shank = [0, 0, 1], out = [1, 0, 0], lies = 0, k = 1, eye = 3.25, at = [0, 0, 0], gear = true, horns = false}) {
  const Z = unit(shank), X = unit(sub(out, mul(Z, dot(out, Z)))), Y = cross(Z, X), own = {X, Y, Z, o: at, flip: false}, a = lies * RAD;
  const arms = {X: sub(mul(X, Math.cos(a)), mul(Z, Math.sin(a))), Y, Z: add(mul(Z, Math.cos(a)), mul(X, Math.sin(a))), o: at, flip: false};
  const W = works({
    driver: {part: 'arms', unit: 'degrees', from: -45 - lies, to: 45 - lies, rest: 0, secs: 6, by: 'their own weight, or the ground they bite into; stops at 45 degrees either way'},
    parts: {arms: {turn: Y, at}},
    links: [], touch: [['arms', 'frame', 'the shank turns on its pin in the head', {at, r: .62 * k}]],
    ends: {arms: [-45 - lies, 45 - lies]},
  });
  const draw = (g, p) => {
    const far = p.with.form === 'far', near = p.with.form === 'near', n = far ? 1 : near ? 4 : 2, seg = far ? 6 : near ? 20 : 12;
    g.mat(IRON);
    p.move('arms', () => g.at({...arms, X: mul(arms.X, k), Y: mul(arms.Y, k), Z: mul(arms.Z, k)}, () => head(g, {n, far, near, horns})));
    g.at(own, () => {
      // Shank: forged square, its corners taken off, round where the pin goes through.
      const rows = far ? [0, 1] : [0, .5, 1], c = .035 * k;
      g.loft(rows.map(t => { const [w, d] = SHANK(t).map(v => v * k), z = mix(0, eye - .02, t); return [[d - c, -w], [d, -w + c], [d, w - c], [d - c, w], [-d + c, w], [-d, w - c], [-d, -w + c], [-d + c, -w]].map(([x, y]) => [x, y, z]); }), {closeU: true, creaseCol: [0, 1, 2, 3, 4, 5, 6, 7, 8]});
      // Round end with the eye. The bolt goes through the thin way: on the dray the
      // shackle has been turned up out of the line of the shank (Fig. 142).
      const [bw, r] = SHANK(1).map(v => v * k); onto(g, [0, -bw, eye], [0, 1, 0], () => g.turn([[.0005, 0], [r - .02 * k, 0], [r, .02 * k], [r, 2 * bw - .02 * k], [r - .02 * k, 2 * bw], [.0005, 2 * bw]], seg));
      // Knuckle: the forged end fills the slot down to the crown, with the boss
      // that Fig. 142 shows in the middle of its face.
      const w = (SHANK(0)[0] + .012) * k, nk = near ? 8 : far ? 2 : 4, S = [[.158, .52], [.25, .16], ...range(-20, -160, nk).map(a => [.38 * Math.cos(a * RAD), .535 * Math.sin(a * RAD)]), [-.25, .16], [-.158, .52]].map(([x, z]) => [x * k, z * k]).reverse();
      g.loft([w, -w].map(y => S.map(([x, z]) => [x, y, z])), {closeU: true, creaseCol: [0, 1, 2, S.length - 3, S.length - 2, S.length - 1, S.length]});
      if (!far) for (const y of [-w, w]) cap(g, S.map(([x, z]) => [x, y, z]), y < 0);
      if (!far) onto(g, [0, 0, -.52 * k], [0, 0, -1], () => g.turn([[.115 * k, 0], [.115 * k, .022 * k], [.10 * k, .036 * k], [.0005, .038 * k]], seg));
      if (gear && !far) g.at({X: [0, 1, 0], Y: [-1, 0, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: false}, () => tackle(g, eye, k, near, gear));
    });
  };
  return {works: W, draw};
}

function head(g, {n, far, near, horns}) {
  const m = far ? 4 : near ? 16 : 8;
  for (const s of [-1, 1]) {
    // Head from the slot of the shank out to the palm.
    const rows = smooth(horns ? LUGS : HEAD, n).map(r => section(r, m, horns).map(([x, z]) => [x, s * r[0], z]));
    g.loft(rows, {closeU: true, flip: s > 0, creaseCol: [1, 2, 3, 4]});
    for (const [r, f] of [[rows[0], s < 0], [rows.at(-1), s > 0]]) cap(g, r, f);
    if (horns) {
      const q = far ? 6 : near ? 16 : 10, arm = smooth(HORN, n).map(([z, i, o, e, c, deep]) => range(0, TAU, q).slice(0, -1).map(t => { const u = Math.cos(t), v = Math.sin(t), x = v * mix(c, e, u * u); return [v > 0 ? x - deep * Math.max(0, 1 - (u / .75) ** 2) : x, s * mix(i, o, (u + 1) / 2), z]; }));
      g.loft(arm, {closeU: true, flip: s < 0}); cap(g, arm.at(-1), s > 0); continue;
    }
    // Arm: its palm comes to a ridge down the middle of either face.
    const arm = smooth(ARM, n).map(([z, i, o, e, c]) => { const m = mix(i, o, .46); return [[-e, i], [-c, m], [-e, o], [e, o], [c, m], [e, i]].map(([x, y]) => [x, s * y, z]); });
    g.loft(arm, {closeU: true, flip: s > 0, creaseCol: [0, 1, 2, 3, 4, 5, 6]}); cap(g, arm.at(-1), s > 0);
  }
  // Front and back of the slot, in one with the head. Inside they follow the
  // knuckle of the shank, which shows between them from below (Fig. 142); above,
  // the shank comes to rest on their upper edge at 45 degrees.
  if (!far) for (const x of [-1, 1]) {
    const edge = section(HEAD[0], 24).filter(([a, z]) => a > .37), bottom = edge.filter(([, z]) => z < HEAD[0][3] * .4 && z < 0), top = [[HEAD[0][1], HEAD[0][2] - .10], [HEAD[0][1] - .10, HEAD[0][2]]];
    const S = [...bottom, ...top, [.555, HEAD[0][2]], ...range(10, -50, m).map(a => [CAVE * Math.cos(a * RAD), CAVE * Math.sin(a * RAD)])].map(([a, z]) => [x * a, z]), k = bottom.length;
    g.loft([-.216, .216].map(y => S.map(([a, z]) => [a, y, z])), {closeU: true, flip: x > 0, creaseCol: [0, k, k + 1, k + 2, k + 3, S.length - 1, S.length]});
  }
}
// Outline of the head at one place [from the middle, half depth, top, bottom]:
// bevelled above, and below round in the middle, squarer toward the palms.
function section([y, h, t, b], m, round) {
  const c = Math.min(.10, (t - b) * .2), zc = mix(b, t, .55), e = 2 / mix(2.1, round ? 2.2 : 5, Math.min(1, Math.max(0, (y - .3) / .7)));
  const under = range(180, 360, m).slice(1, -1).map(a => { const u = Math.cos(a * RAD), v = Math.sin(a * RAD); return [h * Math.sign(u) * Math.abs(u) ** e, zc + (zc - b) * Math.sign(v) * Math.abs(v) ** e]; });
  return [[h, zc], [h, t - c], [h - c, t], [-h + c, t], [-h, t - c], [-h, zc], ...under];
}
const CAVE = .57; // radius of the seat of the shank's knuckle
// A flat end, square to one of the axes. Filled as one face: a fan drawn to a
// point in the middle has no mapping there and burns a red speck in the picture.
function cap(g, ring, flip) {
  const wide = k => Math.max(...ring.map(p => p[k])) - Math.min(...ring.map(p => p[k])), k = [0, 1, 2].sort((a, b) => wide(a) - wide(b))[0], u = (k + 1) % 3, v = (k + 2) % 3, at = ring[0][k];
  const area = ring.reduce((t, p, i) => { const q = ring[(i + 1) % ring.length]; return t + p[u] * q[v] - q[u] * p[v]; }, 0), flat = ring.map(p => [p[u], p[v]]);
  g.fill(area > 0 ? flat : flat.reverse(), ([a, b]) => { const p = []; p[k] = at; p[u] = a; p[v] = b; return p; }, {step: 1, flip: area > 0 === flip});
}
const onto = (g, p, z, draw) => { const Z = unit(z), X = unit(cross(Math.abs(Z[2]) > .9 ? [0, 1, 0] : [0, 0, 1], Z)); g.at({X, Y: cross(Z, X), Z, o: p, flip: false}, draw); };

// From the shank to the cable: shackle, end link, swivel, larger link (st0405).
// Everything stands in line with the shank; heights from the shackle's bolt.
export const SHACKLE = {in: .36, d: .115};
export function tackle(g, eye, k, near, gear) {
  const seg = near ? 12 : 7, arc = near ? 8 : 4, d = SHACKLE.d * k, w = SHANK(1)[0] * k + .03 + d / 2;
  const up = (z, turn, draw) => g.at({X: [0, 0, 1], Y: turn ? [0, 1, 0] : [1, 0, 0], Z: turn ? [-1, 0, 0] : [0, 1, 0], o: [0, 0, z], flip: false}, draw);
  g.mat(IRON); g.tube([[w, 0, eye - .02], [w, 0, eye + .12 * k], ...range(0, 180, arc).map(a => [w * Math.cos(a * RAD), 0, eye + .12 * k + (SHACKLE.in * k - .12 * k + d / 2) * Math.sin(a * RAD)]), [-w, 0, eye + .12 * k], [-w, 0, eye - .02]], d / 2, seg);
  for (const s of [-1, 1]) onto(g, [s * (w - d * .62), 0, eye], [s, 0, 0], () => g.turn([[.0005, 0], [d * .95, 0], [d, .01], [d, d * 1.2], [.0005, d * 1.2]], seg));
  g.mat(STEEL); onto(g, [-w - d * .8, 0, eye], [1, 0, 0], () => g.turn([[.0005, 0], [d * .42, 0], [d * .42, 2 * w + 1.6 * d], [.0005, 2 * w + 1.6 * d]], seg)); g.mat(IRON);
  if (gear === 'shackle') return;
  const parts = chain(eye + SHACKLE.in * k);
  up(parts.end, true, () => link(g, {d: END.d, long: END.long, arc, ring: seg}));
  up(parts.big, true, () => link(g, {d: BIG.d, long: BIG.long, arc, ring: seg}));
  // Swivel: a bow below, a box above it, and the eye that turns in the box.
  const z = parts.swivel, r = .085; g.tube([[r, 0, z - .06], ...range(0, -180, arc).map(a => [r * Math.cos(a * RAD), 0, z - .10 + (SWIVEL.in / 2 - .10 + .045) * Math.sin(a * RAD)]), [-r, 0, z - .06]], .045, seg);
  g.box([-.135, -.075, z - .07], [.135, .075, z + .03], {bevel: .02}); g.turn([[.048, z - .10], [.075, z - .10], [.075, z - .07]], seg); g.turn([[.075, z + .03], [.075, z + .055], [.045, z + .07]], seg);
  g.tube([[0, 0, z + .03], [0, 0, z + .07]], .042, seg); g.tube(range(-90, 270, arc * 2).map(a => [.085 * Math.cos(a * RAD), 0, z + SWIVEL.in / 2 - .06 + .105 * Math.sin(a * RAD)]), .042, seg);
}
const END = {d: 1.2 * D, long: 6.2 * D}, BIG = {d: 1.1 * D, long: 6.2 * D}, SWIVEL = {in: .36};
// Middles of the pieces over the inside of the shackle, and where the next link
// begins. Each hangs in the one below: inside to inside.
export function chain(z0) { const h = t => t.long / 2 - t.d, end = z0 + h(END), a = end + h(END), swivel = a + SWIVEL.in / 2, b = swivel + SWIVEL.in / 2, big = b + h(BIG); return {end, swivel, big, next: big + h(BIG)}; }

export const common = {
  status: 'photograph', mount: 'floor', wear: 1, material: IRON, up: 0, budget: 6000,
  options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 12, budget: 20000}, far: {with: {form: 'far'}, at: 70, budget: 700}},
};
// The bowers as they were housed: the shank in line with the hawse pipe, the
// head drawn up against the lip, the arms standing off the plating. In the axes
// of the object, x is square off the side and y runs forward (starboard) or aft.
// Pipe: ship.json groundTackle; side of the ship: hull lines; arms: st0188.
// Place and lie of the arms: st0139 with the camera of `shell-port`, whose tips, lit side of the
// shank and foot of the crown it meets within 5 dots, 8 cm (out/photo-hull/anchorfit.mjs). It had
// been 35 degrees and .2 lower and .3 farther aft, from st0188, which has no camera.
// y was read as 2.21; there the foot of the crown stood .07 in the plating, so it is .05 further out.
export const BOWER = {eye: 3.25, lies: 20, lean: [-.1362, .1765, .9748], at: [254.50, 2.26, 20.42], turn: 1.42};
export const bower = side => anchor({horns: true, shank: [BOWER.lean[0], side * BOWER.lean[1], BOWER.lean[2]], lies: BOWER.lies, eye: BOWER.eye});
