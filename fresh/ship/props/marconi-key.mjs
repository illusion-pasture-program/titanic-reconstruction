// The manipulating key: a heavy brass beam on a mahogany board, and beside it the long side
// lever with a second knob that cuts the circuit whatever the beam does.
//
// Form after AWA Review 25, Fig. 30. No size is given there; the board is taken as 254 x 127
// from a knob of 38 mm, the usual one: inferred, within a tenth. Front (x out) is the
// operator's end.
import {place} from '../core.mjs';
import {BRASS, EBONITE, INK, up, left, right, terminal, screw} from './_marconi.mjs';

const L = .254, W = .127, T = .024;

export default {
  name: 'marconi-key', label: 'Manipulating key with side lever',
  evidence: 'AWA Review 25 (2012), Fig. 30 (surviving key) and Fig. 1, where the posts of two keys stand at the right of the desk', status: 'maker',
  note: 'Form from the surviving key; all sizes inferred from the usual knob of 38 mm. The magnet of the second break is a plain block.',
  mount: 'table', budget: 5000, wear: 2, material: 'store/mahogany',
  options: {}, joints: {line: [-.105, -.045, T + .02], supply: [-.105, 0, T + .02]}, look: [0, 0, .05],
  moving: {beam: {how: 'turn', at: [.005, -.012, .066], axis: [0, 1, 0], from: 0, to: .035, rest: 0}, lever: {how: 'turn', at: [-.115, .070, .012], axis: [0, 1, 0], from: -.08, to: 0, rest: 0}},
  photos: [],
  draw(g, p) {
    g.step = .2; g.mat('store/mahogany'); g.box([-L / 2, -W / 2, 0], [L / 2, W / 2, .008], {bevel: .003}); g.box([-L / 2 + .005, -W / 2 + .005, .007], [L / 2 - .005, W / 2 - .005, T], {bevel: .002});
    const Y = -.012;
    // Bridge of the beam: a foot with two cheeks and pivot screws.
    g.mat(BRASS); g.box([-.022, Y - .032, T], [.030, Y + .032, T + .006], {bevel: .001}); for (const s of [1, -1]) { g.box([-.010, Y + s * .015, T + .005], [.018, Y + s * .026, .078], {bevel: .0015}); g.at((s > 0 ? right : left)(.004, Y + s * .026, .066), () => g.turn([[.0065, 0], [.0065, .004], [.003, .005], [.003, .009], [0, .0095]], 12)); }
    // Contacts under both ends of the beam.
    for (const [x, h] of [[.068, .054], [-.082, .052]]) { g.mat(BRASS); g.at(up(x, Y, T), () => g.turn([[.017, 0], [.017, .005], [.013, .007], [.005, .008], [.005, h - T - .003], [.0035, h - T], [0, h - T]], 18)); }
    g.box([.052, -W / 2 + .006, T], [.084, W / 2 - .006, T + .003], {bevel: .0006}); screw(g, up(.068, .038, T + .003), .008, .5);
    p.move('beam', () => {
      g.mat(BRASS); g.box([-.100, Y - .0095, .059], [.100, Y + .0095, .073], {bevel: .0015}); g.at(left(.004, Y + .015, .066), () => g.turn([[.006, 0], [.006, .030]], 12));
      for (const x of [.068, -.082]) { g.at(up(x, Y, .0545), () => g.turn([[0, 0], [.0035, 0], [.0035, .034], [.0028, .037], [0, .037]], 10)); g.at(up(x, Y, .073), () => g.turn([[.013, 0], [.013, .007], [.0118, .0085], [.0035, .0085]], 20)); }
      g.at(up(-.056, Y, .073), () => g.turn([[.010, 0], [.010, .006], [.004, .007], [.004, .011], [.008, .012], [.008, .016], [0, .017]], 16));
      g.mat(EBONITE); g.at(up(.106, Y, .066), () => g.turn([[.010, -.006], [.030, -.004], [.031, -.001], [.029, .002], [.011, .006], [.0095, .012], [.012, .017], [.019, .021], [.0195, .025], [.016, .029], [.008, .031], [0, .0312]], 28));
    });
    g.mat('store/steel-turned'); g.at(up(-.040, Y, T), () => { const c = []; for (let i = 0; i <= 48; i++) { const a = i / 8 * Math.PI * 2; c.push([.0055 * Math.cos(a), .0055 * Math.sin(a), .001 + i / 48 * .033]); } g.tube(c, .0007, 4); });
    // Second break behind the beam, with its two adjusting posts.
    g.mat(INK); g.box([.012, .022, T], [.052, .046, T + .032], {bevel: .002}); for (const x of [.020, .043]) terminal(g, up(x, .034, T + .032), .85);
    // Terminals: three at the back, one on the hinge block of the side lever.
    for (const y of [-.045, -.004]) terminal(g, up(-.108, y, T), 1.1); terminal(g, up(-.050, -.050, T), .8);
    g.mat(BRASS); g.box([-.124, .026, T], [-.092, .066, T + .008], {bevel: .001}); terminal(g, up(-.108, .042, T + .008), 1.1); g.at(right(-.115, .060, .014), () => g.turn([[.010, 0], [.010, .014], [.0085, .016], [0, .016]], 18));
    p.move('lever', () => { g.mat(BRASS); g.box([-.118, .0655, .006], [.160, .0715, .021], {bevel: .0012}); g.box([.050, .064, .004], [.076, .073, .023], {bevel: .001}); g.at(up(.160, .0685, -.0), () => g.turn([[.006, .004], [.006, .030]], 12)); g.mat(EBONITE); g.at(up(.160, .0685, .028), () => g.turn([[.007, 0], [.009, .004], [.018, .008], [.019, .012], [.015, .016], [0, .0175]], 26)); });
    for (const y of [-.050, .050]) { g.mat('store/void'); g.at(up(.112, y, T + .0002), () => g.turn([[.004, 0], [0, .0001]], 12)); } g.mat(BRASS); g.box([L / 2 - .0052, -.026, .011], [L / 2 - .0042, .026, .021], {bevel: .0004}); void place;
  },
};
