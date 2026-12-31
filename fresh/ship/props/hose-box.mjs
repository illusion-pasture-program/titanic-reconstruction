// The box of a hydrant in a passage of the first or second class: a shallow cupboard on the wall,
// painted red inside, with a framed door. The valve and the hose stand in it as things of their own
// (hydrant-valve, hose-canvas); where they go is in VALVE and HOSE. Sources: crew/props/hydrant-deck.md.
//
// Origin: on the wall, at the middle of the foot of the box. `panel: false` leaves the front flat.
import {place} from '../core.mjs';

export const WIDE = .66, HIGH = .90, DEEP = .245, FOOT = .68; // FOOT: over the deck
export const VALVE = [0, -.19, .47], HOSE = [0, .09, .62]; // from the origin of the box
const T = .018, H = Math.PI / 2;

export default {
  name: 'hose-box', label: 'Box of a hydrant, first and second class',
  evidence: 'Shipbuilder 1907, Mauretania: hose connections of the first class in box compartments in the sides of the casings, red inside; of the second class in boxes on the bulkheads', status: 'similar', ship: 'Mauretania',
  note: 'No picture of one on Titanic or Olympic is known: size, door and lettering-free front are inferred. The front is painted as the panelling.',
  mount: 'wall', up: FOOT, budget: 700, wear: 1, material: 'store/enamel-white', look: [DEEP, 0, HIGH / 2],
  options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1.6, budget: 1500}, far: {with: {form: 'far'}, at: 6, budget: 60}},
  joints: {valve: VALVE, hose: HOSE},
  moving: {door: {how: 'turn', at: [DEEP, WIDE / 2, 0], axis: [0, 0, 1], from: 0, to: 110, rest: 0}},
  photos: [],
  draw(g, p) {
    const {form} = p.with, near = form === 'near', w = WIDE / 2, D = DEEP - .022;
    g.step = 1; g.mat('store/enamel-white');
    if (form === 'far') { g.box([0, -w, 0], [D, w, HIGH], {skip: ['-x']}); p.move('door', () => { g.box([D, -w + .006, .006], [DEEP, w - .006, HIGH - .006], {skip: ['-x']}); g.mat('store/brass-satin'); g.box([DEEP, -w + .025, .43], [DEEP + .015, -w + .045, .47], {skip: ['-x']}); }); return; }
    const b = near ? .003 : 0, o = b ? {bevel: b} : {};
    // Carcase: two sides, head and foot, with a small moulding round the head.
    for (const s of [-1, 1]) g.box([0, s > 0 ? w - T : -w, 0], [D, s > 0 ? w : -w + T, HIGH], o);
    g.box([0, -w + T, 0], [D, w - T, T], o); g.box([0, -w + T, HIGH - T], [D, w - T, HIGH], o); g.box([0, -w - .012, HIGH], [DEEP + .012, w + .012, HIGH + .014], o); g.box([0, -w - .006, HIGH + .014], [DEEP + .006, w + .006, HIGH + .022], o);
    // Inside red, back and sides.
    g.mat('store/red-paint'); const e = .0012; g.box([0, -w + T, T], [.0035, w - T, HIGH - T], {skip: ['-x']}); for (const s of [-1, 1]) { const y = s * (w - T); g.box([.004, Math.min(y, y - s * e), T], [D - .002, Math.max(y, y - s * e), HIGH - T]); } for (const [z0, z1] of [[T, T + e], [HIGH - T - e, HIGH - T]]) g.box([.004, -w + T + e, z0], [D - .002, w - T - e, z1]);
    p.move('door', () => {
      const y0 = -w + .003, y1 = w - .003, z0 = .003, z1 = HIGH - .003, F = .070; g.mat('store/enamel-white');
      // Stiles and rails round one sunk panel, with a bead.
      g.box([D, y0, z0], [DEEP, y0 + F, z1], o); g.box([D, y1 - F, z0], [DEEP, y1, z1], o); g.box([D, y0 + F, z0], [DEEP, y1 - F, z0 + F], o); g.box([D, y0 + F, z1 - F], [DEEP, y1 - F, z1], o); g.box([D + .005, y0 + F, z0 + F], [DEEP - .009, y1 - F, z1 - F]);
      const a = [y0 + F, z0 + F], c = [y1 - F, z1 - F], q = .011, x = DEEP - .009; for (const [m, n, u, v] of [[a[0], a[1], a[0] + q, c[1]], [c[0] - q, a[1], c[0], c[1]], [a[0] + q, a[1], c[0] - q, a[1] + q], [a[0] + q, c[1] - q, c[0] - q, c[1]]]) g.box([x, m, n], [x + .006, u, v], near ? {bevel: .0025} : {});
      // Turn button and three hinge knuckles, brass.
      g.mat('store/brass-satin'); g.at(place(DEEP, y0 + .034, HIGH / 2, 0, {tilt: H}), () => g.turn([[.016, 0], [.016, .002], [.007, .004], [.006, .014], [.011, .018], [.013, .024], [.010, .029], [0, .031]], near ? 18 : 9));
      for (const z of [.12, HIGH - .12]) g.at(place(DEEP + .001, y1 + .001, z - .025), () => g.turn([[.0045, 0], [.0045, .05]], near ? 10 : 6));
    });
  },
};
