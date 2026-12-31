// The posting box of the enquiry office (sale of Olympic, November 1935, lot 3725): an oak box with
// a brass slot, a door with a lock, and a frame for the card of the next collection. Letters put
// in here went to the mail room; the card is one of the papers (ship/purser-papers).
// Axes: wall behind, x into the room, y to the right of who faces it, z up.
import {place} from '../core.mjs';
import {OAK, BRASS, front, lock} from './_purser-joinery.mjs';

const W = .34, D = .20, H = .56, Y = W / 2;

export default {
  name: 'purser-letterbox', label: 'Posting box',
  evidence: 'Sale of Olympic, Knight, Frank & Rutley, November 1935, lot 3725: a posting box', status: 'sister', ship: 'Olympic',
  note: 'That there was one is the catalogue’s; its form is inferred. Titanic’s letters were cancelled in her own sea post office.',
  mount: 'wall', up: 1.10, budget: 1500, wear: 1, solid: true, material: OAK, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 5, budget: 400}},
  joints: {card: [D + .001, 0, .30]}, look: [D, 0, .3], photos: [],
  moving: {door: {how: 'turn', at: [D, -Y + .012, 0], axis: [0, 0, 1], from: 0, to: -100, rest: 0}},
  draw(g, p) {
    const far = p.with.form === 'far', b = far ? 0 : .002, box = (a, c, o = {}) => g.box(a, c, {bevel: b, ...o}); g.step = .5; g.mat(OAK);
    box([0, -Y, 0], [.012, Y, H]); for (const s of [-1, 1]) box([.012, s > 0 ? Y - .014 : -Y, 0], [D - .022, s > 0 ? Y : -Y + .014, H]); box([.012, -Y + .014, 0], [D - .022, Y - .014, .014]); box([0, -Y - .014, H], [D + .016, Y + .014, H + .020], {bevel: far ? 0 : .006}); box([0, -Y - .008, -.016], [D + .006, Y + .008, 0], {bevel: far ? 0 : .004});
    // Upper front with the slot; the door below it.
    box([D - .022, -Y, .405], [D, Y, .470]); box([D - .022, -Y, .490], [D, Y, H]); for (const s of [-1, 1]) box([D - .022, s > 0 ? .115 : -Y, .470], [D, s > 0 ? Y : -.115, .490], {bevel: 0});
    g.mat(BRASS); for (const [y0, y1, z0, z1] of [[-.130, .130, .456, .470], [-.130, .130, .490, .504], [-.130, -.115, .470, .490], [.115, .130, .470, .490]]) box([D, y0, z0], [D + .004, y1, z1], {bevel: far ? 0 : .001}); g.at(place(D + .004, 0, .492), () => g.box([0, -.112, -.022], [.003, .112, .002], {bevel: 0}));
    p.move('door', () => { front(g, D, 1, -Y + .003, Y - .003, .003, .402, {st: .050}); if (far) return; lock(g, D, Y - .028, .20); g.mat(BRASS); for (const [y0, y1, z0, z1] of [[-.082, .082, .232, .240], [-.082, .082, .358, .366], [-.082, -.074, .240, .358], [.074, .082, .240, .358]]) g.box([D - .010, y0, z0], [D - .005, y1, z1], {bevel: .001}); g.mat('store/paper-cream'); g.quad([D - .009, -.074, .240], [0, .148, 0], [0, 0, .118]); g.mat(BRASS); for (const z of [.05, .33]) g.at(place(D + .003, -Y + .006, z), () => g.turn([[.0004, 0], [.0045, 0], [.0045, .040], [.0004, .040]], 8)); });
  },
};
