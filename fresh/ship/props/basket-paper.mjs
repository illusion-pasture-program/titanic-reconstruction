// The waste-paper basket under the dressing table of A-37: round, close woven in level rows,
// a thick rolled rim, a straight body, a waist and a spreading foot. st0376, Titanic.
// crew/props/basket-paper.md. Axes: z up, origin on the floor under the middle. It has no front.
import {range} from '../trades/lower-kit.mjs';

const CANE = 'store/cane-aged', PI = Math.PI, BOTTOM = .022, UPRIGHTS = 22, ROWS = 24, TOP = .322;
const RIM = {r: .1345, z: .327, t: .0080};
// Outline read off the right side of the basket in st0376: height, radius to the middle of the weave.
const LINE = [[0, .1285], [.012, .1305], [.028, .1280], [.046, .1185], [.062, .1115], [.078, .1075], [.100, .1080], [.122, .1125], [.139, .1170], [.170, .1190], [.220, .1205], [.262, .1245], [.270, .1230], [.300, .1265], [.327, .1345]];
const R = z => { const i = Math.max(1, LINE.findIndex(p => p[0] >= z)), [a, b] = [LINE[i - 1], LINE[i]], t = (z - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; };
// The stouter bands that stand out in the picture: height, thickness of the rod.
const BANDS = [[.066, .0040], [.130, .0040], [.255, .0042], [.312, .0038]];

export default {
  name: 'basket-paper', label: 'Waste-paper basket',
  evidence: 'Photograph of Titanic A-37 (still st0376), under the dressing table', status: 'photograph',
  note: 'Outline and size by the dressing table beside it, to about .02. Inferred: cane, the number of its rods, the way of the weave, the inside and the bottom.',
  mount: 'floor', solid: true, budget: 1700, wear: 1, material: CANE,
  options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 5100}, far: {with: {form: 'far'}, at: 6, budget: 130}},
  look: [0, 0, .17], joints: {}, moving: {},
  // Points of the dressing table in front of it and of the basket itself, from the middle of the basket.
  photos: [{file: '../cleanTitanic2/evidence/video-every-picture/stills/st0376.png', crop: [90, 800, 310, 1070], note: 'Titanic, A-37', light: 'day',
    points: [[.41, .361, .784, 457, 600], [.398, -.233, .754, 125, 633], [.398, .117, .754, 337, 630], [.398, -.233, .665, 121, 692], [.398, .117, .665, 337, 686], [.41, -.058, .701, 229, 658], [.41, .241, .684, 395, 666], [.41, -.357, .684, 39, 676], [.123, -.036, 0, 201, 1046], [-.137, .040, .331, 198, 829], [.137, -.040, .323, 198, 868]]}],
  draw(g, p) {
    const {form} = p.with, near = form === 'near', far = form === 'far'; g.step = 9; g.mat(CANE);
    const round = n => range(0, 2 * PI, n).slice(0, -1), on = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z];
    // The figure of the cane runs along the rods, round the basket.
    const skin = (zs, n, out, flip = false) => { const A = round(n); g.loft(zs.map((z, k) => A.map(a => on(R(z) + out(k, z), a, z))), {closeU: true, flip, uv: (k, i) => [zs[k], i / n * 2 * PI * .12]}); };
    // One rod laid round: a ring of `sides` sides, `t` thick.
    // `wind`: how far and how often its middle goes round the middle of the ring, and where it begins.
    const ring = (r, z, t, m, sides, [far, turns, from] = [0, 0, 0]) => { const A = round(m), S = range(0, 2 * PI, sides); g.loft(S.map(s => A.map(a => { const q = a * turns + from; return on(r + far * Math.cos(q) + t * Math.cos(s), a, z + far * Math.sin(q) + t * Math.sin(s)); })), {closeU: true, uv: (k, i) => [k / sides * 2 * PI * t, i / m * 2 * PI * r]}); };
    const floor = n => { const r = R(BOTTOM) - .001, c = g.vertex([0, 0, BOTTOM], [0, 0, 1], [0, 0]), V = round(n).map(a => g.vertex(on(r, a, BOTTOM), [0, 0, 1], [r * Math.cos(a), r * Math.sin(a)])); V.forEach((v, i) => g.tri(c, v, V[(i + 1) % n])); };
    if (far) { const n = 8; skin([0, .022, .085, .262, TOP], n, (k, z) => z < TOP ? .003 : .008); skin([BOTTOM, TOP], n, () => -.004, true); g.loft([[.010, TOP], [0, RIM.z + RIM.t], [-.012, TOP]].map(([o, z]) => round(n).map(a => on(RIM.r + o, a, z))), {closeU: true}); floor(n); return; }
    // The weave: each row is one flat rod, before one upright and behind the next, and the row above it the other way.
    // A row is one strip whose light turns from its upper to its lower edge as on a round rod.
    const n = near ? UPRIGHTS * 2 : UPRIGHTS, deep = .0014, A = round(n), high = (TOP - .001) / ROWS;
    for (let k = 0; k < ROWS; k++) {
      const z0 = .001 + k * high, z1 = z0 + high, lean = Math.atan2(R(z1) - R(z0), high);
      const edge = (z, s) => [...A, 2 * PI].map((a, i) => { const q = i * PI * UPRIGHTS / n + k * PI, w = lean * -1 + s * .75, side = near ? Math.sin(q) * .35 : 0; const c = Math.cos(w), N = [c * Math.cos(side), c * Math.sin(side)]; return g.vertex(on(R(z) + deep * Math.cos(q), a, z), [N[0] * Math.cos(a) - N[1] * Math.sin(a), N[0] * Math.sin(a) + N[1] * Math.cos(a), Math.sin(w)], [z, a * .12]); });
      const lo = edge(z0, -1), hi = edge(z1, 1);
      for (let i = 0; i < n; i++) { const j = i + 1; if ((i + k) % 2) { g.tri(lo[i], lo[j], hi[j]); g.tri(lo[i], hi[j], hi[i]); } else { g.tri(lo[i], lo[j], hi[i]); g.tri(lo[j], hi[j], hi[i]); } }
    }
    // Behind it a closed wall, down to the floor, so that no light comes through between the rods.
    skin(near ? [.001, .030, .078, .139, .285, RIM.z] : [.001, .030, .080, .285, RIM.z], near ? 32 : 12, () => -.0045, true); floor(12);
    if (!near) { ring(RIM.r, RIM.z, RIM.t, UPRIGHTS, 4); for (const [z, t] of BANDS) skin([z - t, z, z + t], UPRIGHTS, k => k === 1 ? t + .001 : 0); return; }
    for (const [z, t] of BANDS) ring(R(z) + .001, z, t, 32, 5);
    // The rolled border: two strands laid round each other.
    for (const from of [0, PI]) ring(RIM.r, RIM.z, .0056, 63, 5, [.0024, 9, from]);
  },
};
