// Wall cabinet for keys in the purser's office: oak, one panelled door with a lock, inside six rails
// of brass hooks, on them keys with oval brass labels. Keys of Titanic with such labels are kept, each
// stamped with its place in the ship. That spare keys hung in this office, and in a cabinet, is
// inferred; the labels here stay blank to the reader, for no list of them is known.
// Axes: wall behind, x into the room, y to the right of who faces it, z up from its lower edge.
import {place} from '../core.mjs';
import {OAK, front, knob} from './_purser-joinery.mjs';

const W = .46, H = .58, D = .095, Y = W / 2, T = .016, COLS = 8, ROWS = 6, HINGE = [D, -Y + .002, 0], B = 'store/brass-satin';
const rnd = i => { const s = Math.sin(i * 91.7 + 4.3) * 24634.6345; return s - Math.floor(s); };

export default {
  name: 'purser-key-cabinet', label: 'Key cabinet',
  evidence: 'Keys of Titanic with stamped brass labels, sold at auction in England; none is said to come from this office', status: 'inferred',
  note: 'That there was a cabinet, its size and the number of its hooks are inferred.',
  mount: 'wall', up: 1.35, budget: 6500, wear: 1, material: OAK, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 3, budget: 320}},
  joints: {}, look: [D / 2, 0, H / 2], photos: [], moving: {door: {how: 'turn', at: HINGE, axis: [0, 0, 1], from: 0, to: -108, rest: 0}},
  draw(g, p) {
    const far = p.with.form === 'far', b = far ? 0 : .002, box = (a, c) => g.box(a, c, {bevel: b}); g.step = .5;
    g.mat(OAK); for (const s of [-1, 1]) box([0, s > 0 ? Y - T : -Y, 0], [D - .022, s > 0 ? Y : -Y + T, H]); box([0, -Y + T, 0], [D - .022, Y - T, T]); box([0, -Y + T, H - T], [D - .022, Y - T, H]); box([0, -Y - .010, H], [D + .006, Y + .010, H + .014]);
    g.mat('store/baize-green'); g.box([0, -Y + T, T], [.008, Y - T, H - T], {bevel: 0});
    if (!far) for (let r = 0; r < ROWS; r++) {
      const z = H - .062 - r * .084; g.mat('store/oak-plain'); g.box([.008, -Y + T, z - .008], [.016, Y - T, z + .008], {bevel: .001});
      for (let c = 0; c < COLS; c++) {
        const y = -Y + T + (c + .5) * (W - 2 * T) / COLS, i = r * COLS + c; g.mat(B); g.tube([[.016, y, z], [.026, y, z - .002], [.029, y, z + .005]], .0013, 4, {caps: true}); if (rnd(i) < .22) continue;
        // Key: bow, shank and bit in one; the label behind it.
        g.at(place(.024, y, z - .001, (rnd(i + 60) - .5) * .5), () => { const n = 8, L = .034 + .012 * rnd(i + 20); g.mat(rnd(i + 40) < .4 ? 'store/steel-worn' : B); g.tube(Array.from({length: n + 1}, (_, k) => { const a = k / n * 2 * Math.PI; return [0, .0066 * Math.sin(a), -.006 + .0066 * Math.cos(a)]; }), .0012, 4); g.tube([[0, 0, -.0125], [0, 0, -.0125 - L]], .0015, 5, {caps: true}); g.box([-.0008, 0, -.0125 - L], [.0008, .0065, -.0125 - L + .008], {bevel: 0}); g.mat(B); g.box([-.0042, -.0085, -.030], [-.0034, .0085, -.007], {bevel: 0}); });
      }
    }
    p.move('door', () => { front(g, D, 1, -Y + .001, Y - .001, .001, H - .001, {st: .058}); if (far) return; knob(g, D, Y - .028, H / 2); g.mat(B); for (const z of [.10, H - .10]) g.at(place(D, -Y + .002, z - .02), () => g.turn([[.0034, 0], [.0034, .040], [0, .041]], 8)); });
  },
};
