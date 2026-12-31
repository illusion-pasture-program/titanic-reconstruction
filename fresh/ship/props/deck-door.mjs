// Leaves of three doors to the open decks, each with its own measures. They share only the
// joiner's way of making a leaf: stiles and rails with sunk panels and a bead round each.
//
//   officers   st0403 (Titanic), standing open by the captain. Seventeen points of the leaf
//              laid on one plane by the camera of crew/photos/officers-starboard.json (rms 1.8
//              dots of 1667; fresh/out/photo-deck-a/door.py): the pin falls .045 from the forward
//              jamb of the plan, so there is a frame of that breadth in the hole of the plate;
//              the leaf stands 11.4 degrees off the wall, .672 broad and .18 to 1.92 over the
//              deck. A truly round light in a thin black ring, outside .30
//              across, centred at 1.625; small cut corners at the heads of the panels, which
//              are nearly flush, each edged by two hair lines; a dull dark egg of a knob on a
//              rose at .888, .10 from the edge, and beside it a narrow upright lock plate. The
//              old camera had made it .756 by 2.02.
//   after      st0374, the door in the after wall of A: leaf .22 to 2.07, two very flat
//              panels, half of a round-ended dark plate on the free edge, a knob over it.
//   gymnasium  st0400, dark, standing square out from the forward jamb: .76 by 1.98 from .19
//              up, with two bright hinge plates and a bright knob. Hung at the after jamb it
//              came out 8 parts in 100 too large in the picture, both ways. Its panels are
//              lost in the dark: inferred.
//
// Axes: hinge pin at y 0, z 0 the foot of the leaf, +x the open air when it is shut.
// `hand` 1 has the hinges at the right as one looks at it from the deck.
import {sheet} from '../sheets.mjs';

const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n), T = .021;
const WHITE = 'store/gloss-white~1', DARK = 'store/iron-japanned~2', GLASS = 'store/glass-clear', BRASS = 'store/brass-dull', DULL = 'store/bronze-dark';
export const DOORS = {
  officers: {w: .672, h: 1.738, foot: .180, wood: WHITE, stile: .110, panels: [[.152, .625, .022], [.819, 1.649, .022]], light: [1.445, .150], knob: [.101, .715], lock: [.045, .058], hinges: [.28, .90, 1.52], flush: .003},
  after: {w: .76, h: 1.85, foot: .22, wood: WHITE, stile: .115, panels: [[.18, .64, 0], [.86, 1.69, 0]], flush: .006, plate: [.45, 1.04], knob: [.034, .74], hinges: [.24, 1.63]},
  gymnasium: {w: .76, h: 1.98, foot: .19, wood: 'store/teak', stile: .115, panels: [[.20, .72, 0], [.90, 1.84, 0]], knob: [.09, .84], hinges: [.28, 1.83], bright: true},
};
const round = (y, z, r, n) => range(0, 2 * Math.PI, n).slice(0, -1).map(t => [y + r * Math.cos(t), z + r * Math.sin(t)]);
// A flattened egg on a deep round rose nearly as large: st0403.
const knob = (g, s, y, z, metal) => { g.mat(metal); g.at({X: [0, 1, 0], Y: [0, 0, s], Z: [s, 0, 0], o: [s * T, y, z], flip: false}, () => g.turn([[.026, 0], [.0255, .006], [.020, .011], [.011, .014], [.010, .026], ...range(-1.2, Math.PI / 2, 8).map(t => [Math.max(.0004, .028 * Math.cos(t)), .043 + .018 * Math.sin(t)])], 20)); };

export function leaf(g, kind, hand = 1, far = false) {
  const D = DOORS[kind], a = -D.w, st = D.stile, sunk = D.flush ?? .012, n = far ? 8 : 36, Y = u => hand > 0 ? u : -u;
  // The outlines of the panels, their upper corners cut, a little hollow, where the
  // photograph has them so.
  const outline = ([z0, z1, cut], d) => { const l = a + st + d, r = -st - d, k = cut ? .042 : 0, m = [k * .42, cut * .42]; return cut ? [[l, z0 + d], [r, z0 + d], [r, z1 - cut - d], [r - m[0], z1 - cut - d + m[1]], [r - k, z1 - d], [l + k, z1 - d], [l + m[0], z1 - cut - d + m[1]], [l, z1 - cut - d]] : [[l, z0 + d], [r, z0 + d], [r, z1 - d], [l, z1 - d]]; };
  const at = (x, ring) => ring.map(([u, z]) => [x, Y(u), z]), light = D.light && round(-D.w / 2, D.light[0], D.light[1] - .004, n), rim = [[a, 0], [0, 0], [0, D.h], [a, D.h]];
  for (const s of [1, -1]) {
    const flip = (hand > 0) !== (s > 0), face = (ring, x, holes = []) => sheet(g, ring, {holes, lift: ([u, z]) => [s * x, Y(u), z], normal: () => [s, 0, 0], uv: ([u, z]) => [z, u], step: 1, flip});
    g.mat(D.wood); face(rim, T, D.panels.map(p => outline(p, 0)));
    // Flush ones have a step at the outer line, a flat of .02 and a second step.
    const steps = D.flush === .003 ? [[0, 0], [.002, -.003], [.018, -.0025], [.020, -.0045]] : [[0, 0], [.003, .006], [-sunk * .5, .014], [-sunk, .020]].map(([x, d], i) => i ? [d, x] : [0, 0]);
    const floor = T + steps.at(-1)[1];
    D.panels.forEach((p, i) => { g.loft(steps.map(([d, x]) => at(s * (T + x), outline(p, d))), {closeU: true, creaseRow: [1, 2], both: true}); face(outline(p, steps.at(-1)[0]), floor, light && i === 1 ? [light] : []); });
    if (light) {
      // A thin dark ring with its glass set back.
      const R = D.light[1], ring = (r, x) => at(s * x, round(-D.w / 2, D.light[0], r, n)); g.mat(DARK); g.loft([ring(R, floor - .002), ring(R, floor + .004), ring(R - .004, floor + .007), ring(R - .016, floor + .007), ring(R - .020, floor + .002), ring(R - .020, 0)], {closeU: true, creaseRow: [1, 2, 3, 4], both: true});
      g.mat(GLASS); g.fill(round(-D.w / 2, D.light[0], R - .019, n), ([u, z]) => [s * .003, Y(u), z], {step: .5, uv: q => q, flip});
    }
    if (D.plate && s > 0) { const [z0, z1] = D.plate, r = .065, half = [[a, z0], ...range(-Math.PI / 2, Math.PI / 2, 10).slice(1, -1).map(t => [a + r * Math.cos(t), (t < 0 ? z0 + r : z1 - r) + r * Math.sin(t)]), [a, z1]]; g.mat(DARK); face(half, T + .006); g.loft([at(T, half), at(T + .006, half)], {closeU: true, both: true}); }
    if (far) continue;
    knob(g, s, Y(a + D.knob[0]), D.knob[1], D.bright ? BRASS : DULL);
    if (D.lock) { const [from, high] = D.lock, y = [Y(a + from - .008), Y(a + from + .008)].sort((p, q) => p - q), x = [s * (T - .001), s * (T + .005)].sort((p, q) => p - q); g.mat(DARK); g.box([x[0], y[0], D.knob[1] - high / 2], [x[1], y[1], D.knob[1] + high / 2], {bevel: .0015}); }
  }
  g.mat(D.wood); g.loft([at(T, rim), at(-T, rim)], {closeU: true, both: true, creaseCol: [1, 2, 3]});
  // Knuckles on the pin, and on the gymnasium's the bright plates one sees from aft.
  if (!far) for (const z of D.hinges) { g.mat(D.bright ? BRASS : D.wood); g.tube([[T, Y(.004), z - .05], [T, Y(.004), z + .05]], .009, 8, {caps: true}); if (D.bright) for (const s of [-1, 1]) { const y = [Y(-.052), Y(-.004)].sort((p, q) => p - q); g.box([s > 0 ? T : -T - .003, y[0], z - .055], [s > 0 ? T + .003 : -T, y[1], z + .055], {}); } }
}

export default {
  name: 'deck-door', label: 'Door to the open deck', evidence: 'st0403 (officers’), st0374 and st0401 (after end of A), st0400 (gymnasium), all Titanic, by their solved cameras', status: 'photograph',
  note: 'Panels of the gymnasium door and the inner faces of all three inferred.', mount: 'wall', up: .2, budget: 3400, wear: 1, material: WHITE, look: [0, -.38, 1.0],
  options: {kind: 'officers', hand: 1, form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 12, budget: 900}},
  moving: {leaf: {how: 'turn', axis: [0, 0, 1], at: [T, .004, 0], from: -180, to: 180, rest: 0}},
  draw(g, p) { p.move('leaf', () => leaf(g, p.with.kind, p.with.hand, p.with.form === 'far')); },
};
