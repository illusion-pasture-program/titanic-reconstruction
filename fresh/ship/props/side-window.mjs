// Two rectangular things in the plating that are no side lights.
//
//   window  second-class promenade, C deck: hole .76 x .88, H1559 (+-.03)
//   flush   the "box" lights of F on the plan are plate doors: .56 x .74, a thin joint
//           all round and a round hole in the middle. H1501, H1502, st0406
//
// Neither has been recovered. The outside is read on the photographs; everything behind
// the plate is inferred. Page: crew/props/side-light.md. x 0 = inner face of the plate.
import {PLATE} from '../structure/lights.mjs';
import {DARK, IRON, flat, glassOf, tilted, backing, room} from './_side-light.mjs';
// Rounded rectangle, counterclockwise as seen from inboard; k steps to a corner.
export const pane = (w, h, r, k) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([i, j], q) => Array.from({length: k + 1}, (_, m) => { const t = (q + m / k) * Math.PI / 2; return [i * (w / 2 - r) + r * Math.cos(t), j * (h / 2 - r) + r * Math.sin(t)]; }));
export const WINDOW = {w: .76, h: .88, r: .04}, LID = {w: .56, h: .74, r: .10, joint: .006, eye: .075}; // round of the corners and the eye: H1502, Olympic, .1 and .15 across; st0406, Titanic, has the same dark round thing
const solid = (g, rows) => { const L = rows.map(([x, r]) => r.map(([y, z]) => [x, y, z])); g.loft(L, {closeU: true, creaseRow: rows.map((_, i) => i).slice(1, -1), ...flat(L)}); };
const disc = (g, x, s, r) => { const N = [s, 0, 0], put = k => r.map(([y, z]) => g.vertex([x, y * k, z * k], N, [.5 + y * k, .5 + z * k])), o = g.vertex([x, 0, 0], N, [.5, .5]), a = put(.6), b = put(1), T = (i, j, k) => s > 0 ? g.tri(i, j, k) : g.tri(i, k, j); r.forEach((_, i) => { const j = (i + 1) % r.length; T(o, a[i], a[j]); T(a[i], b[i], b[j]); T(a[i], b[j], a[j]); }); };

export default {
  name: 'side-window', label: 'Window or plate door in the side',
  evidence: 'H1559 for the window; H1501, H1502 and st0406 for the plate door', status: 'photograph',
  note: 'Only the outside is seen. Frame, glass, strong back and hinge are inferred.',
  mount: 'wall', up: 1.5, budget: 1800, wear: 2, material: IRON, look: [.03, 0, 0],
  options: {kind: 'window', form: 'plain', sea: false, room: false, lean: 0},
  forms: {far: {with: {form: 'far'}, at: 8, budget: 700}},
  draw(g, p) { tilted(g, p, () => whole(g, p)); },
};
function whole(g, p) {
    const far = p.with.form === 'far', k = far ? 1 : 4, inside = !!p.with.room;
    if (p.with.kind === 'window') {
      const {w, h, r} = WINDOW, ring = e => pane(w + 2 * e, h + 2 * e, Math.max(.008, r + e), k), glass = glassOf(p.with);
      if (inside) backing(g, room('window').plate, ring(.030), p.with.room);
      g.mat(DARK);
      if (inside) solid(g, [[0, ring(.050)], [.012, ring(.050)], [.012, ring(.004)], [.038, ring(.002)], [.038, ring(-.040)], [.030, ring(-.040)]]);
      else solid(g, [[-PLATE + .004, ring(-.012)], [-PLATE + .004, ring(-.002)], [0, ring(-.002)], [0, ring(.050)], [.012, ring(.050)], [.012, ring(.004)], [.038, ring(.002)], [.038, ring(-.040)], [.022, ring(-.040)], [.022, ring(-.012)], [-PLATE + .004, ring(-.012)]]);
      if (!inside) { g.mat(glass[0]); disc(g, .026, -1, ring(-.036)); } g.mat(glass[1]); disc(g, .034, 1, ring(-.036));
      if (!far) { g.mat(DARK); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) bolt(g, .0118, s * (w / 2 + .029), -h / 2 + (i + .5) * h / 6); for (let i = 0; i < 5; i++) bolt(g, .0118, -w / 2 + (i + .5) * w / 5, s * (h / 2 + .029)); } }
      return;
    }
    const {w, h, r, joint, eye} = LID, ring = e => pane(w + 2 * e, h + 2 * e, r + e, k);
    // The lid lies in the hole, flush with the plate outside, its own thickness the plate's.
    const N = 4 * (k + 1), hole = Array.from({length: N}, (_, i) => { const t = (i + .5) / N * 2 * Math.PI; return [eye * Math.cos(t), eye * Math.sin(t)]; }); // even steps: on the lines to the lid's corners the far form had a square eye
    // In a room (_side-light.mjs) only its inner face: hull/ports draws the rest.
    if (inside) { backing(g, room('flush').plate, ring(.050), p.with.room); g.mat(IRON); disc(g, .0012, 1, ring(-joint)); solid(g, [[.001, ring(.070)], [.014, ring(.070)], [.014, ring(-.030)], [.001, ring(-.030)]]); }
    else { g.mat(IRON); solid(g, [[-PLATE, hole], [-PLATE, ring(-joint)], [0, ring(-joint)], [0, hole], [-PLATE, hole]]);
    // Behind it a flat bar round the hole, which the lid shuts against, and the eye closed by a cap.
    solid(g, [[.001, ring(-.030)], [.001, ring(.070)], [.014, ring(.070)], [.014, ring(-.030)], [.001, ring(-.030)]]);
    // Black in both prints, H1502 and st0406, on a lid as grey as the side: a cap in a deep hole.
    g.mat('black'); disc(g, -.004, -1, hole.map(q => q.map(v => v * 1.02))); }
    if (far) return;
    g.mat(IRON); for (const z of [-.20, .20]) { g.box([.016, -w / 2 - .06, z - .032], [.034, w / 2 + .06, z + .032], {bevel: .002}); for (const s of [-1, 1]) bolt(g, .0338, s * (w / 2 + .03), z, 1.7); }
    g.box([.0002, -.062, -.062], [.012, .062, .062], {bevel: .002}); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) bolt(g, .0138, s * (w / 2 + .048), -h / 2 + (i + .5) * h / 7);
}
function bolt(g, x, y, z, k = 1) { g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [x, y, z], flip: false}, () => g.turn([[.0098 * k, 0], [.009 * k, .008 * k], [.0003, .0095 * k]], 6)); }
