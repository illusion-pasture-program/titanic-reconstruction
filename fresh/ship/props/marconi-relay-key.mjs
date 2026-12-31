// The double magnetic relay key: it carries the current of the 5 kW set at the bidding of the
// manipulating key, and breaks it only when it passes through nought. Two magnets, each with
// its armature between pillars, on one mahogany base.
//
// Form after AWA Review 25, Figs 32 and 31 (makers' cut and a single one). Sizes are not
// given; inferred from the terminals, .30 x .15 on the board.
import {BRASS, up, out, terminal, screw, casing} from './_marconi.mjs';

const W = .300, D = .150, H = .050;

export default {
  name: 'marconi-relay-key', label: 'Double magnetic relay key',
  evidence: 'AWA Review 25 (2012), Figs 31 and 32; the posts at the right of the desk in Fig. 1 (st0378)', status: 'maker',
  note: 'Form from the makers’ cut; size inferred within a fifth. Which posts of the plate belong to it cannot be told apart from the keys.',
  mount: 'table', budget: 7000, wear: 1, material: 'store/mahogany',
  options: {}, joints: {key: [.055, -.1, H + .02], power: [.055, .1, H + .02]}, look: [0, 0, .08],
  moving: {armature: {how: 'turn', at: [-.040, 0, .118], axis: [0, 1, 0], from: 0, to: .05, rest: 0}},
  photos: [],
  draw(g, p) {
    g.step = .2; casing(g, {w: W, d: D, h: H, foot: .010, lid: .010, body: 'store/mahogany', boards: 'store/mahogany'});
    for (const s of [1, -1]) {
      const y = s * .070;
      // Bobbin: cheeks, winding, core.
      g.mat('store/ebonised'); for (const z of [0, .058]) g.at(up(.008, y, H + z), () => g.turn([[.006, 0], [.025, 0], [.025, .004], [.006, .004]], 24)); g.mat('store/copper-dull'); g.at(up(.008, y, H), () => g.turn([[.021, .004], ...Array.from({length: 13}, (_, i) => [i % 2 ? .0222 : .0206, .006 + i * .004]), [.021, .058]], 20, {crease: 80})); g.mat('store/iron-scale'); g.at(up(.008, y, H), () => g.turn([[.009, .060], [.009, .066], [0, .0662]], 14));
      // Pivot post behind, contact pillar in front, both with milled screws.
      g.mat(BRASS); g.box([-.050, y - .011, H], [-.030, y + .011, .112], {bevel: .0015}); for (const q of [1, -1]) g.box([-.049, y + q * .0075, .110], [-.031, y + q * .011, .126], {bevel: .0008});
      g.at(up(.050, y, H), () => g.turn([[.013, 0], [.013, .004], [.0095, .006], [.0095, .060], [.012, .061], [.012, .064], [.008, .066]], 18)); g.at(up(.050, y, .128), () => g.turn([[0, -.004], [.0035, -.003], [.0035, .014], [.0125, .015], [.0125, .021], [.011, .0225], [0, .0225]], 18)); g.box([.038, y - .007, .1225], [.062, y + .007, .1285], {bevel: .001});
      for (const x of [.062]) for (const q of [-.034, .034]) terminal(g, up(x, y + q, H), 1); terminal(g, up(-.056, y + s * .040, H), 1);
      screw(g, up(-.066, y + s * .069, H), .004, s);
    }
    p.move('armature', () => { for (const s of [1, -1]) { const y = s * .070; g.mat(BRASS); g.box([-.052, y - .0065, .1165], [.058, y + .0065, .1205], {bevel: .0008}); g.mat('store/iron-scale'); g.box([-.008, y - .014, .1205], [.026, y + .014, .1265], {bevel: .001}); } });
    g.mat(BRASS); g.box([D / 2 - .0062, -.032, .018], [D / 2 - .0050, .032, .034], {bevel: .0005}); for (const y of [-.028, .028]) screw(g, out(D / 2 - .0050, y, .026), .0022, y * 30);
  },
};
