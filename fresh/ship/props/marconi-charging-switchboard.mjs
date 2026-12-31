// The charging switchboard of the valve receiver's batteries, on the starboard wall at the
// left border of the plate: two lamps in bayonet holders at the top, a small voltmeter, two
// fuses, two plug sockets one over the other. A cord comes down to it from the ceiling and
// its plugs lead to the battery boxes. (The dark cup and the pale bulb at 98, 405 in the
// plate are a holder and its lamp.)
//
// Order of parts after AWA Review 25, Fig. 24 (makers' catalogue, p. 46). Size .26 x .33
// inferred from the bayonet holders.
import {BRASS, EBONITE, INK, out, up, screw} from './_marconi.mjs';
import {face, line, tick, hand} from './_engine-letters.mjs';

const W = .26, H = .33, S = .034;
export default {
  name: 'marconi-charging-switchboard', label: 'Charging switchboard of the valve batteries',
  evidence: 'st0378 uncropped and AWA Review 25 (2012), Figs 1 and 24', status: 'maker',
  note: 'Parts and order by the makers’ picture. In the plate only its edge with the lamps shows, in two exposures. Size inferred within a fifth.',
  mount: 'wall', up: 1.6, budget: 5500, wear: 1, material: 'store/slate-black',
  options: {}, joints: {battery: [S + .03, -.055, .010], mains: [S + .03, -.055, -.060]}, look: [S, 0, 0], moving: {}, photos: [],
  draw(g) {
    g.step = .2; g.mat('store/teak'); g.box([0, -W / 2 + .012, -H / 2 + .012], [S - .014, W / 2 - .012, H / 2 - .012]); g.mat('store/slate-black'); g.box([S - .015, -W / 2, -H / 2], [S, W / 2, H / 2], {bevel: .003});
    for (const y of [-.062, .062]) g.at(out(S, y, .110), () => { g.mat(EBONITE); g.turn([[.026, 0], [.026, .008], [.020, .012]], 20); g.mat(BRASS); g.turn([[.018, .011], [.0135, .014], [.0135, .040], [.0145, .041], [.0145, .044], [.0115, .044]], 16); g.mat('store/glass-blown'); g.turn([[.0115, .042], [.013, .052], [.024, .074], [.030, .096], [.027, .118], [.014, .133], [.003, .138], [0, .141]], 20); g.mat(INK); g.tube(Array.from({length: 21}, (_, i) => { const t = i / 20, a = t * Math.PI * 4; return [.007 * Math.cos(a), .007 * Math.sin(a), .052 + .054 * Math.sin(t * Math.PI)]; }), .0007, 4); });
    g.at(out(S, .055, -.015), () => { g.mat(BRASS); g.turn([[.046, 0], [.046, .003], [.041, .004], [.041, .026], [.043, .028], [.042, .033], [.037, .034], [.037, .028]], 30); });
    g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [S + .0275, .055, -.015], flip: false}, () => { g.mat('store/enamelled-iron'); face(g, .0375, 0, {n: 30, rings: 2}); g.mat(INK); for (let i = 0; i <= 10; i++) tick(g, -60 + i * 12, .027, .032, .0006, .0005); line(g, '0', -.021, .006, .005, .0005); line(g, '10', .021, .006, .005, .0005); line(g, 'VOLTS', 0, -.015, .0045, .0005); hand(g, [[.0015, -.008], [.0015, 0], [0, .031]], .003, .0006); });
    for (const z of [.010, -.060]) g.at(out(S, -.055, z), () => { g.mat('store/porcelain'); g.turn([[.027, 0], [.027, .008], [.024, .011], [.013, .012]], 22); g.mat(BRASS); g.turn([[.013, .010], [.013, .020], [.009, .020], [.009, .012]], 16); });
    for (const y of [.020, .085]) { g.mat(BRASS); for (const s of [1, -1]) g.box([S, y - .007, -.115 + s * .024 - .006], [S + .014, y + .007, -.115 + s * .024 + .006], {bevel: .001}); g.mat('store/porcelain'); g.at(up(S + .011, y, -.133), () => g.turn([[.005, 0], [.007, .002], [.007, .034], [.005, .036]], 12)); }
    for (const y of [-.115, .115]) for (const z of [-.15, .15]) screw(g, out(S, y, z), .0045, y * z * 90);
  },
};
