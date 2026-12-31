// The hanging wardrobe of an ordinary first-class cabin, with one door or two. The Shipbuilder
// 1911, Fig. 111 (C 15, Olympic) shows the upper part of one from the side: a cornice, a frieze
// with an inlaid line, a long panel with an inlaid line, a turned knob, coat hooks on its end.
// crew/props/wardrobe-first.md. Axes: x out of the wall, y to the right, origin on the floor at the wall.
import {place} from '../core.mjs';
import {both, box, rim, range} from '../trades/lower-kit.mjs';
import {WOODS, line, knob, drawer} from './_first-joinery.mjs';

// Depth: the White Star plan draws W .45 to .54 deep (A-20, C-34, C-36, E-29); it was .60, a guess, and stood in the doors.
const D = .50, H = 2.13, T = .020;
export default function wardrobe(doors, W) {
  const w = W / 2, st = .030, X = D - .024, hinge = w - st, z0 = .355, z1 = H - .215;
  const moving = {'door-left': {how: 'turn', at: [X + T, -hinge, 0], axis: [0, 0, 1], from: 0, to: -100, rest: 0}, drawer: {how: 'slide', axis: [1, 0, 0], from: 0, to: .30, rest: 0}};
  if (doors === 2) moving['door-right'] = {how: 'turn', at: [X + T, hinge, 0], axis: [0, 0, 1], from: 0, to: 100, rest: 0};
  return {
    label: doors === 2 ? 'Wardrobe with two doors, first class' : 'Wardrobe, first class',
    evidence: 'The Shipbuilder 1911, Fig. 111 (C 15), Olympic: cornice, frieze, inlaid lines, long panel, knob. White Star plan of December 1911: "W", place and length. Olympic sale list 1935: mahogany wardrobes', status: 'sister', ship: 'Olympic',
    note: 'Seen: head, frieze, corner post, panel and lines, knob. Length and depth from the plan. Inferred: height (by the cabin door beside it), the drawer below, the inside.',
    mount: 'floor', budget: 2600, wear: 1, solid: true, material: WOODS.mahogany,
    options: {form: 'plain', style: 'plain'},   // `inlaid`, dark with pale lines: Fig. 111
    forms: {near: {with: {form: 'near'}, at: 1.2, budget: 5200}, far: {with: {form: 'far'}, at: 6, budget: 330}},
    moving, look: [D, 0, 1.2], photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0290_fig_111.jpg', crop: [2140, 180, 3000, 1900], note: 'Olympic, Fig. 111', light: 'day'}],
    draw(g, p) {
      const {form, style} = p.with, near = form === 'near', far = form === 'far', inlaid = style === 'inlaid', wood = inlaid ? WOODS.dark : WOODS.mahogany; g.step = 9; g.mat(wood);
      // Carcase: two ends, back, floor, top; a plinth; a frieze under the cornice.
      const R = D - .024; both(s => box(g, .004, s > 0 ? w - T : -w, .075, R, s > 0 ? w : -w + T, H - .07, 0));
      box(g, .004, -w + T, .075, .016, w - T, H - .07, 0); box(g, .016, -w + T, .090, R, w - T, .110, 0); box(g, .016, -w + T, H - .22, R, w - T, H - .20, 0); box(g, .016, -w + T, z0 - .022, R, w - T, z0 - .002, 0);
      box(g, .012, -w + .012, 0, R + .006, w - .012, .075, far ? 0 : .004);
      both(s => box(g, R, s > 0 ? hinge : -w, .075, D - .004, s > 0 ? w : -hinge, H - .07, far ? 0 : .002));
      box(g, R, -hinge, z1, D - .004, hinge, H - .07, far ? 0 : .002); box(g, R, -hinge, z0 - .022, D - .004, hinge, z0 - .002, 0); box(g, R, -hinge, .075, D - .004, hinge, .110, 0);
      if (inlaid && !far) line(g, D - .004, -w + .045, z1 + .025, w - .045, H - .095); else if (!far) { g.mat(wood); rim(g, D - .004, -w + .045, z1 + .025, w - .045, H - .095, .010, .004); }
      g.mat(wood);
      if (far) box(g, .004, -w - .02, H - .07, D + .025, w + .02, H, 0);
      else { const a = D - .004; g.mould([[0, 0], [.006, .003], [.006, .014], [.014, .022], [.026, .040], [.030, .050], [.036, .052], [.036, .066], [.030, .070]], [[.004, -w, H - .07], [a, -w, H - .07], [a, w, H - .07], [.004, w, H - .07]]); g.quad([.004, -w - .030, H], [a + .026, 0, 0], [0, W + .06, 0], {step: 9}); }
      // Its doors: stiles and rails round one long panel. The post in the middle belongs to the left one.
      const edge = doors === 2 ? 0 : hinge - .002, r = .082;
      for (const s of doors === 2 ? [-1, 1] : [-1]) p.move(s < 0 ? 'door-left' : 'door-right', () => {
        const [a, b] = s < 0 ? [-hinge + .002, edge - (doors === 2 ? .001 : 0)] : [.001, hinge - .002], y0 = a + r, y1 = b - r, u0 = z0 + .004 + r * 1.25, u1 = z1 - .004 - r; g.mat(wood);
        if (far) box(g, X, a, z0 + .004, X + T, b, z1 - .004, 0);
        else {
          box(g, X, a, z0 + .004, X + T, y0, z1 - .004, .0015); box(g, X, y1, z0 + .004, X + T, b, z1 - .004, .0015); box(g, X, y0, z0 + .004, X + T, y1, u0, 0); box(g, X, y0, u1, X + T, y1, z1 - .004, 0); box(g, X + .003, y0, u0, X + .010, y1, u1, 0);
          rim(g, X + .010, y0, u0, y1, u1, .016, .013); if (inlaid) line(g, X + .010, y0 + .045, u0 + .045, y1 - .045, u1 - .045); else { g.mat(wood); box(g, X + .010, y0 + .045, u0 + .045, X + .014, y1 - .045, u1 - .045, .004); }
          g.mat('store/brass-polished'); for (const z of [z0 + .16, z1 - .16]) g.at(place(X + T, s < 0 ? a : b, z - .03), () => g.turn([[.0005, 0], [.0045, 0], [.0045, .06], [.0005, .06]], near ? 8 : 5));
          const k = s < 0 ? b - .034 : a + .034; box(g, X + T, k - .010, 1.02, X + T + .002, k + .010, 1.10, .0008); g.mat('store/ink-black'); g.quad([X + T + .0024, k - .002, 1.032], [0, .004, 0], [0, 0, .012], {step: 9});
        }
        const k = s < 0 ? b - .034 : a + .034; knob(g, X + T, k, 1.075, .015, form, 'store/brass-polished');
      });
      drawer(g, p, 'drawer', {x: D - .007, y0: -hinge + .003, y1: hinge - .003, z0: .114, z1: z0 - .026, deep: .40, wood, inlaid, form, pull: 'two'});
      // Inside: a shelf for hats, a brass rail with hooks under it.
      if (!far) { g.mat(wood); box(g, .016, -w + T, 1.70, R - .03, w - T, 1.715, 0); g.mat('store/brass-polished'); g.tube([[.25, -w + T, 1.64], [.25, w - T, 1.64]], .009, near ? 12 : 6); if (near) for (const y of range(-w + .10, w - .10, Math.round(W / .12))) g.tube([[.25, y, 1.650], [.25, y, 1.61], [.262, y, 1.585], [.280, y, 1.590], [.284, y, 1.605]], .0022, 5, {caps: true}); }
    },
  };
}
