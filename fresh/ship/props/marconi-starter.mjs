// The motor starter on the port wall over the desk: a black iron box with an ebonite face,
// an arc of studs and an arm whose stout black handle stands out toward the operator. Its
// handle is the dark bar between the two pneumatic tubes in the plate.
//
// Form after AWA Review 25, Figs 3, 33 and 34 (Olympic). Box .30 x .36 x .14, inferred: the
// handle stands in the plate at 1.17 over the floor.
import {BRASS, EBONITE, out, up, terminal, screw} from './_marconi.mjs';

const W = .30, H = .36, D = .14, C = .02;
export default {
  name: 'marconi-starter', label: 'Starter of the motor-generator', ship: 'Olympic',
  evidence: 'AWA Review 25 (2012), Figs 33 and 34 (Olympic) and Fig. 1, where the handle shows', status: 'sister',
  note: 'The handle and its place are in Titanic’s plate; box, studs and magnets follow Olympic’s of 1911. Sizes inferred within a fifth; the resistance wires in the box are not drawn.',
  mount: 'wall', up: 1.1, budget: 6000, wear: 1, material: 'store/iron-japanned',
  options: {}, joints: {mains: [.06, -.08, -H / 2], motor: [.06, .08, -H / 2]}, look: [D, 0, 0],
  moving: {arm: {how: 'turn', at: [D, 0, C], axis: [1, 0, 0], from: -2.2, to: 0, rest: 0}},
  photos: [],
  draw(g, p) {
    g.step = .2; g.mat('store/iron-japanned'); g.box([.006, -W / 2, -H / 2], [D - .010, W / 2, H / 2], {bevel: .004}); for (const y of [-.11, .11]) for (const s of [1, -1]) { g.box([0, y - .016, s * (H / 2 - .02)], [.010, y + .016, s * (H / 2 + .034)], {bevel: .002}); screw(g, out(.010, y, s * (H / 2 + .020)), .006, y * 20); }
    for (const s of [1, -1]) for (let i = 0; i < 7; i++) { g.mat('store/void'); g.box([.035, s * (W / 2 + .0004), -.12 + i * .036], [D - .035, s * W / 2, -.108 + i * .036], {skip: s > 0 ? '-y' : '+y'}); }
    g.mat(EBONITE); g.box([D - .011, -W / 2 + .004, -H / 2 + .004], [D, W / 2 - .004, H / 2 - .004], {bevel: .0015});
    for (let i = 0; i < 15; i++) { const a = -2.2 + i / 14 * 2.2 + .55; g.mat(BRASS); g.at(out(D, .100 * Math.sin(a), C + .100 * Math.cos(a)), () => g.turn([[.0085, 0], [.0085, .007], [.007, .008], [0, .008]], 12)); }
    // No-volt and overload magnets at the foot, terminals below.
    for (const y of [.085, -.090]) g.at(out(D, y, -.095), () => { g.mat(EBONITE); g.turn([[.024, 0], [.024, .004], [.018, .004], [.018, .034], [.024, .034], [.024, .038], [.008, .038]], 20); g.mat('store/copper-dull'); g.turn([[.0195, .005], [.0195, .033]], 20); g.mat('store/iron-scale'); g.turn([[.008, .036], [.008, .044], [0, .044]], 12); });
    for (const y of [-.1, -.035, .035, .1]) terminal(g, out(D, y, -.155), 1.2);
    g.mat(BRASS); g.at(out(D, 0, C), () => g.turn([[.022, 0], [.022, .010], [.016, .012]], 24));
    p.move('arm', () => { const a = .55, d = [Math.sin(a), Math.cos(a)]; g.at({X: [0, d[1], -d[0]], Y: [0, d[0], d[1]], Z: [1, 0, 0], o: [D + .010, 0, C], flip: false}, () => { g.mat(BRASS); g.box([-.012, -.030, 0], [.012, .112, .006], {bevel: .001}); g.at(up(0, 0, .004), () => g.turn([[.018, 0], [.018, .010], [.010, .014], [0, .0145]], 22)); g.mat(EBONITE); g.at(up(0, .070, .005), () => g.turn([[.009, 0], [.011, .008], [.014, .030], [.015, .070], [.012, .088], [.006, .095], [0, .096]], 18)); }); });
  },
};
