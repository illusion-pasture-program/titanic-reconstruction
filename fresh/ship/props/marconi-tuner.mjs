// The multiple tuner: three tuned circuits, each with its disc condenser on the lid; on the
// front the tapped aerial inductance (left) and the switch of four ranges, whose bars link
// three rows of studs; at the right end the intensifier, which slants the coils to each other.
//
// Case 480 x 200 x 130 (History of Science Museum, Oxford, 28107); over all 210 high and
// 230 deep (Museums Victoria ST 15459). All forms after AWA Review 25, Fig. 9.
import {place} from '../core.mjs';
import {BRASS, EBONITE, PALE, up, out, right, terminal, screw, knob, condenser, casing} from './_marconi.mjs';

const W = .480, D = .200, H = .130, F = D / 2 - .006;

export default {
  name: 'marconi-tuner', label: 'Multiple tuner',
  evidence: 'AWA Review 25 (2012), Figs 9 and 10 (surviving tuners) and 1; Museums Victoria ST 15459 and Oxford 28107 for size', status: 'maker',
  note: 'In Titanic’s plate only its left corner shows behind the operator. Sizes and form are those of the surviving pattern; places on lid and front read from Fig. 9 within 5 mm. The coils inside are not drawn; no words are engraved.',
  mount: 'table', budget: 14000, wear: 1, material: EBONITE,
  options: {aerial: 70, middle: 95, detector: 40}, joints: {aerial: [-.06, -.205, H + .02], earth: [.02, .205, H + .02], detector: [-.075, .09, H + .02]}, look: [0, 0, .11],
  moving: {range: {how: 'turn', at: [F, .075, .066], axis: [1, 0, 0], from: 0, to: 1.2, rest: 0}, intensifier: {how: 'turn', at: [0, W / 2, .070], axis: [0, 1, 0], from: 0, to: 1.57, rest: 0}},
  photos: [],
  draw(g, p) {
    g.step = .25; casing(g, {w: W, d: D, h: H, foot: .010, lid: .010, body: EBONITE, boards: EBONITE});
    for (const [y, v] of [[-.140, p.with.aerial], [.010, p.with.middle], [.155, p.with.detector]]) condenser(g, -.028, y, H, v);
    terminal(g, up(-.078, -.215, H)); terminal(g, up(.02, .214, H)); for (const y of [-.065, .083]) terminal(g, up(-.082, y, H), .9);
    // Micrometer spark gap: a brass barrel with a window, its screw on top.
    g.mat(BRASS); g.at(up(.056, -.150, H), () => g.turn([[.017, 0], [.017, .004], [.0135, .005], [.0135, .030], [.015, .031], [.015, .035], [.0085, .036], [.0085, .040], [.0145, .041], [.0145, .049], [.012, .051], [0, .051]], 22)); g.mat('store/void'); g.at(out(.0697, -.150, H + .017), () => g.turn([[.006, 0], [0, .0002]], 14));
    // Change-over blade between STAND BY and TUNE.
    for (const y of [-.004, .050, .096]) { g.mat(BRASS); g.box([.062, y - .010, H], [.084, y + .010, H + .003], {bevel: .0006}); for (const s of [1, -1]) g.box([.073 + s * .004 - .001, y - .008, H + .002], [.073 + s * .004 + .001, y + .008, H + .019], {bevel: .0004}); }
    g.mat(BRASS); g.box([.0712, .034, H + .013], [.0748, .104, H + .022], {bevel: .0005}); g.mat(EBONITE); g.at(right(.073, .104, H + .0175), () => g.turn([[.004, 0], [.0055, .004], [.0045, .018], [0, .020]], 10));
    // Front, left: the inductance, a ring of studs with its arm.
    const stud = (y, z) => { g.mat(BRASS); g.at(out(F, y, z), () => g.turn([[.0042, 0], [.0042, .005], [.0036, .006], [0, .006]], 9)); };
    for (let i = 0; i < 20; i++) { const a = (i / 19 * 280 - 140) * Math.PI / 180; stud(-.150 + .040 * Math.sin(a), .064 + .040 * Math.cos(a)); }
    g.mat(BRASS); g.at({...out(F + .006, -.150, .064), Y: [0, Math.sin(.9), Math.cos(.9)], X: [0, Math.cos(.9), -Math.sin(.9)]}, () => g.box([-.005, -.008, 0], [.005, .046, .002], {bevel: .0006})); knob(g, out(F, -.150, .064), .030, .012, {stem: .012});
    g.mat(PALE); g.at(out(F + .0247, -.150, .064), () => { for (let i = 0; i < 20; i++) g.at(place(0, 0, 0, i / 20 * 5.8 + .3), () => g.quad([.022, -.0004, 0], [.004, 0, 0], [0, .0008, 0])); });
    // Front, right: the range switch: three arms on one pair of link bars.
    for (const y of [-.020, .075, .170]) for (let i = 0; i < 4; i++) { stud(y - .018 + i * .012, .104 - Math.abs(i - 1.5) * .002); stud(y - .018 + i * .012, .026 + Math.abs(i - 1.5) * .002); }
    // The arms turn together: the two bars stay parallel, so they are drawn with the middle arm at rest only as level bars on pins.
    p.move('range', () => { g.mat(BRASS); g.at({...out(F + .006, .075, .066), X: [0, .978, .208], Y: [0, -.208, .978]}, () => g.box([-.006, -.040, 0], [.006, .040, .003], {bevel: .0008})); knob(g, out(F, .075, .066), .030, .013, {stem: .016}); });
    for (const y of [-.020, .170]) { g.mat(BRASS); g.at({...out(F + .006, y, .066), X: [0, .978, .208], Y: [0, -.208, .978]}, () => g.box([-.006, -.040, 0], [.006, .040, .003], {bevel: .0008})); g.at(out(F, y, .066), () => g.turn([[.008, 0], [.008, .012], [.0045, .013], [.0045, .016], [0, .0165]], 12)); }
    g.mat(EBONITE); for (const s of [1, -1]) g.box([F + .009, -.028 - s * .006, .066 + s * .028 - .005], [F + .012, .178 - s * .006, .066 + s * .028 + .005], {bevel: .0006});
    // Intensifier at the right end.
    p.move('intensifier', () => { knob(g, right(0, W / 2 - .006, .070), .032, .013, {stem: .014}); g.mat(PALE); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI; g.box([.0322 * Math.cos(a) - .0004, W / 2 + .013, .070 + .0322 * Math.sin(a) - .0004], [.0322 * Math.cos(a) + .0004, W / 2 + .020, .070 + .0322 * Math.sin(a) + .0004]); } });
    for (const [x, y] of [[.086, -.226], [.086, .226], [-.086, -.226], [-.086, .226], [.086, 0], [-.086, 0]]) screw(g, up(x, y, H), .0034, y * 13 + x);
    for (const y of [-.215, -.085, .220]) for (const z of [.022, .108]) screw(g, out(F, y, z), .0034, y + z * 40);
  },
};
