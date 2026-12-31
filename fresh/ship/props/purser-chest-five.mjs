// Oak pedestal chest of five drawers (sale of Olympic, November 1935, lot 3725). It stands beside
// the desk and holds forms; low enough to put a ledger on. Axes: x out of the front, z up.
import {OAK, drawer, front, side, slides} from './_purser-joinery.mjs';

const W = .46, D = .54, H = .985, X = D / 2, Y = W / 2, names = [1, 2, 3, 4, 5].map(i => 'drawer-' + i);

export default {
  name: 'purser-chest-five', label: 'Pedestal chest of five drawers',
  evidence: 'Sale of Olympic, Knight, Frank & Rutley, November 1935, lot 3725: an oak pedestal chest of five drawers', status: 'sister', ship: 'Olympic',
  note: 'Wood, form and count by the catalogue; the size is inferred.',
  mount: 'floor', budget: 3500, wear: 1, solid: true, material: OAK, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 6, budget: 1200}},
  joints: {top: [0, 0, H]}, look: [X, 0, .6], photos: [], moving: slides(names, .38),
  draw(g, p) {
    const far = p.with.form === 'far', bev = far ? 0 : .002, F = X - .012; g.step = .7;
    side(g, -Y, -1, -X, F, .07, H - .026); side(g, Y, 1, -X, F, .07, H - .026); front(g, -X, -1, -Y + .02, Y - .02, .07, H - .026); g.mat(OAK);
    g.box([-X - .006, -Y - .008, 0], [X, Y + .008, .07], {bevel: far ? 0 : .004}); g.box([-X - .008, -Y - .012, H - .026], [X + .010, Y + .012, H], {bevel: far ? 0 : .007});
    const zh = (H - .030 - .074) / 5; for (let i = 0; i < 5; i++) { const z = .074 + (4 - i) * zh; g.mat(OAK); g.box([F - .030, -Y + .02, z - .004], [F - .001, Y - .02, z + .004], {bevel: 0}); drawer(g, p, names[i], {x: F, y0: -Y + .020, y1: Y - .020, z0: z + .004, z1: z + zh - .004, deep: D - .06, far}); } void bev;
  },
};
