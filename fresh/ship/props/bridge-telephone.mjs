// Loud-speaking telephone of Alfred Graham & Co. on a wall, alone: with its lamp, plate and iron box as
// one of the four in the wheelhouse (those hang on bridge-telephone-wall), or with `hood`, that of the
// crow's nest.
//
// The head is The Shipbuilder 1911, Fig. 135; how it hung is The Electrician, 4 August 1911, Fig. 17: see
// bridge/instruments.mjs. The nest had it "in a metal hood" (Shipbuilder, p. 311); the form of the hood is
// inferred. Page: crew/props/bridge-instruments.md.
import {BRASS, SATIN, lathe, rod} from '../bridge/shapes.mjs';
import {DULL, FACE, FOOT, LEAD, bracket, ironBox, phone, phoneMoves, round, wallPhone} from '../bridge/instruments.mjs';

const W = .215, D = .33, FALL = .20, TOP = .262, LOW = -.300, OUT = [1, 0, 0];
export default {
  name: 'bridge-telephone', label: 'Loud-speaking telephone, Graham', evidence: 'The Shipbuilder 1911, Fig. 135 and p. 311; The Electrician, 4 August 1911, Fig. 17 (Olympic, wheelhouse)', status: 'sister', ship: 'Olympic', note: 'Flag, names and the hood of the nest inferred', mount: 'wall', up: 1.536, budget: 24000, wear: 2, material: BRASS,
  options: {form: 'plain', says: 'CROWS NEST', lamp: .19, hood: false}, forms: {far: {with: {form: 'far'}, at: 5, budget: 2200}}, joints: {cable: [.030, 0, FOOT], hood: [.030, 0, -.346]}, look: [.15, 0, -.06],
  photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0310_fig_135.jpg', note: 'Fig. 135', light: 'day', eye: [2.2 * Math.cos(.385), 2.2 * Math.sin(.385), .02], target: [.14, 0, -.040], fov: 12.1}],
  moving: phoneMoves(),
  draw(g, p) {
    const {form, says, lamp, hood} = p.with, far = form === 'far'; g.step = .3; if (!hood) { wallPhone(g, p, {far, says, lamp}); return; }
    // The hood of sheet metal: closed behind and at the sides, its roof falls to the front, its edges are wired.
    bracket(g, far); phone(g, p, FACE, {far}); g.mat(DULL); const top = x => TOP - x * FALL, side = [[0, LOW], [D - .06, LOW], [D - .02, LOW + .10], [D, top(D) - .02], [D, top(D)], [0, TOP]];
    for (const e of [-1, 1]) for (const k of [0, .002]) g.fill(side, ([x, z]) => [x, e * (W - k), z], {step: .4, flip: (e < 0) === (k > 0)});
    const o = .012, roof = [[0, -W - o], [D + .02, -W - o], [D + .02, W + o], [0, W + o]]; g.fill(roof, ([x, y]) => [x, y, top(x) + .0025], {step: .4}); g.fill(roof, ([x, y]) => [x, y, top(x)], {step: .4, flip: true}); g.box([0, -W + .002, LOW], [.0016, W - .002, TOP - .001], {step: .4});
    if (!far) { g.mat(BRASS); for (const e of [-1, 1]) g.tube(round([[.004, e * W, LOW], [D - .06, e * W, LOW], [D - .02, e * W, LOW + .10], [D, e * W, top(D) - .003]], .03), .0035, 8, {caps: true}); g.tube([[D + .02, -W - o, top(D + .02) + .001], [D + .02, W + o, top(D + .02) + .001]], .0035, 8, {caps: true}); }
    // Under it an iron box with switch, push and flag, where the plug of the portable instrument goes in.
    ironBox(g, -.085, -.340, .085, -.240, .050, far); g.mat(LEAD); rod(g, [.030, 0, -.336], [0, 0, -1], .0070, 0, .010, 8); const at = {switch: [.050, -.045, -.290], push: [.050, .045, -.290], flag: [.050, 0, -.290]};
    for (const [k, r] of [['switch', .016], ['push', .010], ['flag', .008]]) p.move(k, () => { g.mat(k === 'flag' ? SATIN : BRASS); lathe(g, at[k], OUT, [[r, -.002], [r, .008], [r * .8, .011], [0, .012]], far ? 6 : 20); });
  },
};
