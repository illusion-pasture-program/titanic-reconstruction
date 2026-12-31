// Oak rack for printed booklets: one of two of the enquiry office (sale of Olympic, November 1935).
// Three sloping tiers. In them what the office gave out: the printed lists of passengers in their
// genuine covers, and four papers of our own setting after the company's print, each marked
// "reproduction" (purser-brochure-rack.py).
// Axes: wall behind, x into the room, y to the right of who faces it, z up.
import {OAK, PLAIN} from './_purser-joinery.mjs';

const W = .62, H = .60, Y = W / 2, TIERS = 3, PW = .125, PH = .172;
// Which cover stands where, by tier from the foot; -1 an empty place. Sheet: 0 letter paper, 1 information,
// 2 message rates, 3 first-class list, 4 second-class list, 5 plan. `set` 1: the other of the two racks.
const FILL = [[[0, 0, 2, -1], [1, 5, -1, 5], [3, 3, 1, 2]], [[2, -1, 0, 1], [4, 3, 3, -1], [5, 1, -1, 3]]];

export default {
  name: 'purser-brochure-rack', label: 'Rack for booklets',
  evidence: 'Sale of Olympic, Knight, Frank & Rutley, November 1935, lots of the purser’s offices: two oak brochure racks. Covers of the lists: Titanic, 10 April 1912 (found/purser/list1_01, list2_01)', status: 'sister', ship: 'Olympic',
  note: 'Oak and the number by the catalogue; form and size inferred. The covers of the two lists are the company’s own print. Letter paper, information, rates and plan are reproductions of our making; which papers stood here is not known.',
  mount: 'wall', up: 1.12, budget: 1400, wear: 1, material: OAK, options: {full: true, set: 0}, forms: {far: {with: {full: false}, at: 6, budget: 400}},
  joints: {tier: [.10, 0, .05]}, look: [.06, 0, .3], photos: [], moving: {},
  draw(g, p) {
    const {full, set} = p.with, b = full ? .002 : 0, s = p.sheet('papers'); g.step = .5; g.mat(OAK);
    for (const s of [-1, 1]) { const y = s > 0 ? Y - .014 : -Y, ring = [[0, 0], [.135, 0], [.135, .10], [.040, H], [0, H]]; for (const [v, f] of [[y, true], [y + .014, false]]) g.fill(ring, ([x, z]) => [x, v, z], {flip: !f, step: .5}); g.loft([y, y + .014].map(v => ring.map(([x, z]) => [x, v, z])), {closeU: true, both: true, creaseCol: [0, 1, 2, 3, 4]}); }
    g.box([0, -Y + .014, 0], [.008, Y - .014, H], {bevel: 0}); g.box([0, -Y - .006, H], [.050, Y + .006, H + .014], {bevel: b * 2});
    for (let i = 0; i < TIERS; i++) {
      const z = .006 + i * .190, d = .128 - i * .030; g.mat(PLAIN); g.box([.008, -Y + .014, z], [d, Y - .014, z + .010], {bevel: 0}); g.mat(OAK); g.box([d - .010, -Y + .014, z], [d, Y - .014, z + .022], {bevel: b});
      for (let k = 0; k < 4; k++) {
        const c = FILL[set % 2][i][k], y = -Y + .030 + k * .145, n = 1 + (k * 5 + i * 3) % 3; if (c < 0) continue;
        const x1 = d - .013 - (3 - n) * .003, x0 = x1 - n * .005, lean = -.018, foot = z + .011, head = foot + PH - .001;
        if (full) { g.mat('store/paper-white'); g.loft([y, y + PW].map(v => [[x0, v, foot], [x1, v, foot], [x1 + lean, v, head], [x0 + lean, v, head]]), {both: true, closeU: true, creaseCol: [0, 1, 2, 3]}); }
        // The cover in front, a hair before the block of its pages.
        g.mat(s.mat); const l = Math.hypot(lean, PH), N = [PH / l, 0, -lean / l], u0 = c % 3 * PW * 1000, v0 = (c / 3 | 0) * PH * 1000, e = .7;
        const v = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, t]) => g.vertex([x1 + .0006 + lean * t, y + PW * a, foot + (head - foot) * t], N, s.uv(u0 + e + (PW * 1000 - 2 * e) * a, v0 + e + (PH * 1000 - 2 * e) * t))); g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]);
      }
    }
  },
};
