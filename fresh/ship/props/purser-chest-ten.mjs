// Oak chest of ten drawers, 4 ft 9 broad, on a base with lockers, with locking pillars: hinged
// posts at the ends and in the middle that shut over the edges of all drawers at once, each with one lock
// (sale of Olympic, November 1935, first-class purser's lots; crew/briefs/purser.md).
import {place} from '../core.mjs';
import {OAK, PLAIN, drawer, front, knob, lock, side, slides} from './_purser-joinery.mjs';

const W = 1.448, D = .56, H = 1.70, BASE = .46, X = D / 2, Y = W / 2, P = .045, ROWS = 5, F = X - .028, names = Array.from({length: 10}, (_, i) => 'drawer-' + (i + 1));
// Three pillars: each hinged on its outer edge, the middle one on its left.
const POST = [['pillar-left', -Y, -Y + P, -Y], ['pillar-middle', -P / 2, P / 2, -P / 2], ['pillar-right', Y - P, Y, Y]], proud = n => n === 'pillar-middle' ? .008 : 0 /* the pin of the middle one stands before the wood: open, the pillar clears the drawers it locked */, DOORS = [['locker-left', -1], ['locker-right', 1]];

export default {
  name: 'purser-chest-ten', label: 'Chest of ten drawers with locking pillars',
  evidence: 'Sale of Olympic, Knight, Frank & Rutley, November 1935, lots of the purser’s offices: an oak chest of ten drawers, 4 ft 9, with locker base and locking pillars', status: 'sister', ship: 'Olympic',
  note: 'Breadth, count, base and pillars by the catalogue. Height and the pitch of the drawers, .24, from the photograph of the enquiry office, where a tall dark piece with plated pulls stands behind the counter; that it is this chest is likely, not proved. Depth and the division into two rows of five are inferred.',
  mount: 'floor', budget: 9000, wear: 1, solid: true, material: OAK, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 6, budget: 2800}},
  joints: {top: [0, 0, H]}, look: [X, 0, .8], photos: [],
  moving: {...slides(names, .34), ...Object.fromEntries(POST.map(([n, , , h]) => [n, {how: 'turn', at: [X + proud(n), h + (proud(n) && .006), 0], axis: [0, 0, 1], from: 0, to: {'pillar-right': 100, 'pillar-left': -100, 'pillar-middle': -90}[n], rest: 0}])), ...Object.fromEntries(DOORS.map(([n, s]) => [n, {how: 'turn', at: [X - .002, s * (Y - .020), 0], axis: [0, 0, 1], from: 0, to: s * 100, rest: 0}]))},
  draw(g, p) {
    const far = p.with.form === 'far', bev = far ? 0 : .002, box = (a, b) => g.box(a, b, {bevel: bev}); g.step = .7;
    side(g, -Y, -1, -X, F, .08, H - .03); side(g, Y, 1, -X, F, .08, H - .03); front(g, -X, -1, -Y + .02, Y - .02, .08, H - .03); g.mat(OAK);
    box([-X + .01, -Y + .008, 0], [X - .03, Y - .008, .08]); g.box([-X - .012, -Y - .012, H - .030], [X + .012, Y + .012, H], {bevel: far ? 0 : .008}); box([-X + .02, -Y + .02, BASE - .024], [X, Y - .02, BASE]);
    box([-X + .02, -.012, .08], [F - .002, .012, H - .03]); box([F, -Y, .08], [X, -Y + .020, BASE - .024]); box([F, Y - .020, .08], [X, Y, BASE - .024]);
    g.mat(PLAIN); g.box([-X + .02, -Y + .02, .085], [F - .01, Y - .02, .100], {bevel: 0});
    const z0 = BASE + .004, zh = (H - .034 - z0) / ROWS;
    for (let r = 0; r < ROWS; r++) for (const s of [0, 1]) { const a = s ? .012 : -Y + .020, b = s ? Y - .020 : -.012, z = z0 + (ROWS - 1 - r) * zh; if (r) { g.mat(OAK); g.box([F - .030, a, z + zh - .008], [F - .001, b, z + zh], {bevel: 0}); } drawer(g, p, names[r * 2 + s], {x: F - .001, y0: a, y1: b, z0: z, z1: z + zh - .008, deep: D - .09, far, handles: 1, locked: false}); }
    for (const [n, a, b, h] of POST) p.move(n, () => { g.mat(OAK); g.box([F + .001, a + (h === a ? .001 : 0), BASE + .002], [X - .001, b - (h === b ? .001 : 0), H - .032], {bevel: far ? 0 : .003}); if (far) return; lock(g, X - .001, (a + b) / 2, (BASE + H) / 2); g.mat('store/brass-lacquered'); for (const z of [BASE + .10, H - .14]) g.at(place(X + proud(n), h + (h === Y ? -.004 : proud(n) ? .006 : .004), z), () => g.turn([[.0004, 0], [.004, 0], [.004, .05], [.0004, .05]], 8)); });
    for (const [n, s] of DOORS) p.move(n, () => { const a = s > 0 ? .002 : -Y + .022, b = s > 0 ? Y - .022 : -.002; front(g, X - .002, 1, a, b, .084, BASE - .028, {st: .065}); if (!far) { knob(g, X - .002, s * .034, .30); lock(g, X - .002, s * .034, .25); } });
  },
};
