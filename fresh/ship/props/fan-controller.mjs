// Controller of a stokehold fan: a cast case with a drum of contacts, turned by a hand-wheel on top.
// One to each motor, in the fan room; from the stokehold it was worked by a rod on ball thrusts
// (The Shipbuilder 1911, p0240, and Fig. 50, where the cover before the drum is off).
//
// x out of the front, where the drum is; y to the right of whoever stands before it; z 0 on the deck.
// No size is given. The wheel is taken as .36 across, and all else is measured from it in the picture.
import {place, mix} from '../core.mjs';
import {sheet} from '../sheets.mjs';
import {works} from '../works.mjs';
import {FIRST, RUN_DOWN} from './stokehold-fans.mjs';

const TAU = Math.PI * 2, PAINT = 'store/grey-paint-cast', DARK = 'store/black-paint', COPPER = 'store/gunmetal', WHEEL = 'store/iron-japanned', STEEL = 'store/steel-forged', WHITE = 'store/porcelain';
const WORN = 'store/steel-forged', FORM = {near: {round: 28, rim: 48, small: 10, bevel: .003, all: true}, plain: {round: 16, rim: 32, small: 7, bevel: 0, all: false}, far: {round: 8, rim: 10, small: 5, bevel: 0, all: false}};
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => mix(a, b, i / n));
const D = [.16, .16], F0 = .15, BACK = -.24, L0 = -.33, R0 = .43, Z0 = .135, Z1 = .925; // axis of the drum; front and back of the case, its sides, floor and head
const ROW = i => .222 + i * .0315; // heights of the sixteen fingers, from below
// Middles of the nine contacts on the drum at off, read from the picture, on the rows of fingers 8 down to 0. The drum turns
// them one after another past the fingers, which stand at -90 degrees; when the last is there it is at full speed.
const STEPS = [-1.32, -.85, -.65, -.20, .22, .58, .62, .95, 1.0], FULL = 150;

export default {
  name: 'fan-controller', label: 'Controller of a stokehold fan',
  evidence: 'The Shipbuilder 1911, Fig. 50 and p. 48: one of the stokehold fan controllers with the cover removed', status: 'sister', ship: 'Olympic',
  note: 'Size inferred from a wheel of .36 m. The back and the right side are not seen. `open` leaves the cover off, as in the picture; in the ship it is on, and its form is inferred from the rims it closes',
  mount: 'floor', budget: 4000, wear: 3, material: PAINT,
  options: {form: 'plain', open: false, stop: FIRST},
  forms: {near: {with: {form: 'near'}, at: 2.4, budget: 12000}, far: {with: {form: 'far'}, at: 8, budget: 800}},
  look: [.1, 0, .6],
  // Lower ends of the three plugs under the floor of the case: the supply, the way to the motor, and one to spare (which is which: inferred).
  joints: {in: [.02, -.25, .086], out: [.02, -.17, .086], spare: [.02, -.09, .086]},
  // Off at 0, full speed at the end of its way. The fan runs down after the drum stands at off.
  works: ({stop}) => works({parts: {drum: {turn: [0, 0, -1], at: [...D, 0]}}, driver: {part: 'drum', unit: 'degrees', from: 0, to: FULL, rest: 0, secs: 6, log: [[0, FULL], [stop - 6, FULL], [stop, 0], [stop + RUN_DOWN, 0]], by: 'hand, or the rod from the stokehold'}}),
  photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0241_fig_50.jpg', note: 'With the cover removed, 1911', light: 'day',
    // The wheel: middle, right, left, near and far; the head of the case at its left front corner; both front feet; the right edge above; the left back foot; the drum's foot; its single ring.
    points: [[.16, .16, 1.015, 1096, 366], [.228, .311, 1.015, 1340, 368], [.092, .009, 1.015, 852, 368], [.311, .092, 1.015, 1096, 414], [.009, .228, 1.015, 1096, 318], [.165, L0, Z1 + .015, 480, 544], [F0, -.27, 0, 516, 1862], [F0, .40, 0, 1384, 1658], [F0, R0, Z1 + .015, 1390, 410], [BACK, -.33, 0, 220, 1766], [.16, .16, Z0, 1096, 1620], [.16, .16, .525, 1096, 1050]]}],

  draw(g, p) {
    const F = FORM[p.with.form] ?? FORM.plain, far = F === FORM.far, near = F.all, open = p.with.open === true && !far, P = Math.PI;
    const bolt = (at, r = .009) => { if (near) g.at(place(...at, 0, {tilt: P / 2}), () => g.turn([[r, 0], [r, r * .7], [.0004, r]], 6)); };
    // A cast plate: outline in its own plane, `lift` into space at depth d, thickness t, n the way it faces.
    const slab = (ring, lift, t, n, holes = []) => {
      const turned = n[0] < 0 || n[1] > 0; for (const s of [0, 1]) sheet(g, ring, {holes, lift: q => lift(q, s ? -t : 0), normal: () => s ? n.map(v => -v) : n, flip: s ? !turned : turned, uv: q => q, step: 1});
      for (const r of [ring, ...holes]) g.loft([0, -t].map(d => r.map(q => lift(q, d))), {closeU: true, both: true, creaseCol: r === ring ? r.map((_, i) => i).concat(r.length) : []});
    };
    // The opening before the drum, round at its corners.
    const o = [-.055, .245, Z0 + .012, Z1 - .012], corner = .045, bend = (y, z, a) => range(a, a + P / 2, 4).map(b => [y + corner * Math.cos(b), z + corner * Math.sin(b)]);
    const hole = [...bend(o[1] - corner, o[3] - corner, 0), ...bend(o[0] + corner, o[3] - corner, P / 2), ...bend(o[0] + corner, o[2] + corner, P), ...bend(o[1] - corner, o[2] + corner, P * 1.5)];
    g.mat(PAINT);
    // Front wall with its two feet, side walls with the back feet, the back with its shield.
    slab([[-.325, 0], [-.245, 0], [-.240, .028], [-.150, Z0 - .012], [-.05, Z0 - .005], [.29, Z0 - .005], [.335, .075], [.345, 0], [.455, 0], [.450, .04], [R0, .20], [R0, Z1], [L0, Z1], [L0 + .001, .10]], ([y, z], d) => [F0 + d, y, z], .014, [1, 0, 0], open ? [hole] : []);
    const side = [[BACK - .02, 0], [BACK + .09, 0], [BACK + .14, .10], [BACK + .27, Z0], [F0 - .06, .10], [F0 - .017, 0], [F0 - .014, Z1], [BACK, Z1], [BACK - .003, .12]];
    slab(side, ([x, z], d) => [x, L0 - d, z], .012, [0, -1, 0]); slab(side, ([x, z], d) => [x, R0 + d, z], .012, [0, 1, 0]);
    const round = (y, z, r, a, b) => range(a, b, far ? 1 : 5).map(q => [y + r * Math.cos(q), z + r * Math.sin(q)]);
    slab([[L0, Z0], [R0, Z0], [R0 + .001, Z1], [.40, Z1 + .02], ...round(.29, .965, .08, .1, P / 2), ...round(-.09, .995, .05, P / 2, P), [-.16, .945], [-.34, .955], ...round(-.375, .985, .024, .3, P), [-.402, .96], [L0 - .003, .85]], ([y, z], d) => [BACK - d, y, z], .012, [-1, 0, 0]);
    // Floor and head: a rim that swells out before the drum.
    const bow = [[F0 + .012, L0 - .01], [F0 + .02, -.14], [F0 + .055, -.06], [F0 + .115, .005], ...range(-.27 * P, .40 * P, far ? 3 : near ? 14 : 8).map(a => [D[0] - .015 + .195 * Math.cos(a), D[1] - .01 + .195 * Math.sin(a)]), [F0 + .012, .375]], n = bow.length, full = [...bow, [BACK, .375], [BACK, L0 - .01]];
    for (const [z, h] of [[Z0 - .014, .030], [Z1 - .012, .030]]) { g.loft([z, z + h].map(k => full.map(([x, y]) => [x, y, k])), {closeU: true, creaseCol: [0, n - 1, n, n + 1, n + 2]}); g.fill(full, ([x, y]) => [x, y, z + h], {step: 1}); g.fill(full, ([x, y]) => [x, y, z], {step: 1, flip: true}); }
    // The bent cover between the two rims.
    if (!open) { const c = bow.slice(1, -1); g.loft([Z0 + .014, Z1 - .012].map(z => c.map(([x, y]) => [x - .012, y, z])), {both: true}); }
    if (!far) {
      // Webs from the rims and between them to the right edge; louvres in the left side.
      for (const z of [.29, .50, .71]) g.box([F0, .275, z - .004], [F0 + .012, R0 - .015, z + .004]);
      // The front feet run out into round lobes, cast in one with them. The holes are empty in the picture; here a bolt holds each to the deck.
      for (const y of [-.285, .40]) { const lobe = d => [[F0 - .012, y - .040 + d], ...range(-P / 2, P / 2, near ? 10 : 5).map(a => [F0 + .012 + (.040 - d) * Math.cos(a), y + (.040 - d) * Math.sin(a)]), [F0 - .012, y + .040 - d]], n = lobe(0).length;
        g.loft([[0, 0], [0, .018], [.005, .024]].map(([d, z]) => lobe(d).map(q => [...q, z])), {closeU: true, creaseCol: [0, n - 1, n]}); g.fill(lobe(.005), q => [...q, .024], {step: 1});
        g.loft([[.046, .020], [.018, .034], [.004, .075]].map(([out, z]) => [-1, 1].map(k => [F0 + out * .55, y + k * .036, z])), {both: true}); // the fillet up into the leg
        g.mat(STEEL); g.at(place(F0 + .030, y, .024), () => g.turn([[.012, 0], [.012, .008], [.0004, .010]], 6)); g.mat(PAINT); }
      for (let i = 0; i < 3; i++) g.loft([[0, .012], [-.015, 0], [0, -.004]].map(([y, z]) => [-.13, .03].map(x => [x, L0 + y, .83 - i * .04 + z])), {both: true, creaseRow: [1]});
      // The small door over the terminals, dark, with three knobs of porcelain and three notches for wires.
      g.box([F0, -.265, .383], [F0 + .006, -.075, .390]); g.box([F0, -.265, .655], [F0 + .006, -.075, .662]); g.mat(DARK); g.box([F0, -.255, .390], [F0 + .005, -.110, .655]);
      g.mat(PAINT); for (const z of [.465, .54, .615]) g.at(place(F0, -.245, z, 0, {tilt: P / 2}), () => g.turn([[.017, 0], [.017, .010], [.010, .012], [.0004, .008]], F.small));
      g.mat(WHITE); for (const z of [.465, .54, .615]) g.at(place(F0 + .005, -.155, z, 0, {tilt: P / 2}), () => g.turn([[.022, 0], [.024, .016], [.013, .030], [.0004, .031]], F.small));
      g.mat(STEEL); for (const [y, z] of [[-.255, .386], [-.085, .386], [-.085, .658]]) bolt([F0 + .006, y, z], .008);
      // Clips and thumb screws that hold the cover.
      for (const z of [.27, .81]) { g.tube([[F0, -.145, z], [F0 + .018, -.135, z], [F0 + .018, -.09, z]], .006, 5, {caps: true}); g.tube([[F0, .295, z + .02], [F0 + .03, .295, z + .02]], .006, 5, {caps: true}); g.box([F0 + .022, .278, z + .016], [F0 + .030, .312, z + .024]); }
      // An arrow cast on the head, beside the wheel. Below, the plugs by which the cables come in.
      g.mat(PAINT); g.box([.02, -.25, Z1 + .018], [.035, -.17, Z1 + .023]); g.mat(COPPER); for (const y of [-.25, -.17, -.09]) g.at(place(.02, y, Z0 - .014, 0, {tilt: P}), () => g.turn([[.022, 0], [.022, .015], [.016, .018], [.016, .035]], 6));
    }
    if (open) {
      // What the cover hides: the black lining, the double row of fingers with their springs, the coils above.
      g.mat(DARK); g.box([.02, o[0] - .01, Z0 + .016], [.03, o[1] + .02, Z1 - .012]); for (const y of [o[0] - .012, o[1] + .01]) g.box([.02, y, Z0 + .016], [F0 - .014, y + .004, Z1 - .012]); g.box([.09, -.035, Z0 + .03], [.115, .085, .70]);
      for (let i = 0; i < 16; i++) { const z = ROW(i); g.mat(COPPER); g.box([.115, -.030, z - .013], [.150, .022, z + .013], {bevel: F.bevel}); g.box([.115, .026, z - .013], [.152, .062, z + .013], {bevel: F.bevel}); g.box([.135, .060, z - .007], [.158, .094, z + .007]); if (near) { g.mat(STEEL); g.tube([[.135, -.030, z], [.135, -.050, z + .004]], .003, 4); } }
      g.mat(COPPER); for (const y of [-.044, -.052]) g.tube([[.135, y, .21], [.135, y, .69]], .003, 4); for (const y of [-.02, .03, .06]) g.at(place(.10, y, .74), () => g.turn([[.0004, 0], [.017, 0], [.017, .07], [.0004, .07]], F.small)); g.mat(STEEL); g.box([.10, -.03, .82], [.13, .085, .845]);
    }
    p.move('drum', () => {
      const [x, y] = D; g.mat(STEEL); g.tube([[x, y, Z0 - .06], [x, y, Z1 + .075]], .013, F.small, {caps: true});
      if (open) { g.mat(DARK); g.at(place(x, y, 0), () => g.turn([[.0004, .20], [.053, .20], [.053, .70], [.030, .715], [.030, .735], [.0004, .735]], F.round)); g.mat(COPPER);
        // Three rings all round above and one lower; then each step a little farther on than the one before.
        for (const z of [15, 14, 13, 10].map(ROW)) g.at(place(x, y, z), () => g.turn([[.053, -.011], [.064, -.0145], [.064, .0145], [.053, .0145]], F.round));
        for (let i = 0; i < STEPS.length; i++) { const z = ROW(8 - i), half = i === 1 ? .34 : .21, w = range(STEPS[i] - half, STEPS[i] + half, 4); g.loft([[.053, -.012], [.064, -.012], [.064, .012], [.053, .012]].map(([r, h]) => w.map(q => [x + r * Math.cos(q), y + r * Math.sin(q), z + h])), {both: true, creaseRow: [1, 2]}); } }
      // The wheel: a round rim, five arms that rise to it from the boss.
      g.mat(WHEEL); const z = Z1 + .090, r = .18 - .014; g.tube(range(0, TAU, F.rim).map(a => [x + r * Math.cos(a), y + r * Math.sin(a), z]), .014, F.small);
      // Where the hands take it the varnish is rubbed off, on top and only there: a second skin that comes through by a hair.
      if (!far) { g.mat(WORN); for (const m of [.25, .25 + P]) g.tube(range(-.42, .42, near ? 8 : 5).map(t => [x + (r + .0003) * Math.cos(m + t), y + (r + .0003) * Math.sin(m + t), z + .0005 - .0010 * (t / .42) ** 2]), .014, F.small); g.mat(WHEEL); }
      g.at(place(x, y, Z1 + .018), () => g.turn([[.045, 0], [.045, .010], [.026, .018], [.024, .056], [.0004, .062]], F.small * 2));
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.tube([[x + .02 * Math.cos(a), y + .02 * Math.sin(a), Z1 + .045], [x + .09 * Math.cos(a), y + .09 * Math.sin(a), Z1 + .052], [x + r * Math.cos(a), y + r * Math.sin(a), z]], .009, far ? 4 : 6); }
      if (near) g.at(place(x + r * .72, y + r * .69, z + .012), () => g.turn([[.006, 0], [.006, .006], [.0004, .007]], F.small)); // the mark on the rim, by which one feels the steps
    });
  },
};
