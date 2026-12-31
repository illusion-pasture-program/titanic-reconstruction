// A second-class cabin for four, after Olympic's E 89 and E 90.
//
// Everything stands in the axes of the room: X from the wall of the washstand,
// Y from the wall behind the berths. Heights were read from the two pictures
// against the washstand, 3 ft 4 wide in the sale list of 1935.
import {place} from '../core.mjs';
import {SECOND, range, both, box, bolster, slab, rim, turned, knob, gallery, tumbler, carafe, handed, uvOf, shape, frameOf, walls, floor, steelwork, lights, beamsOf, vented} from './lower-kit.mjs';

const WOOD = 'mahogany', LONG = 1.9, DEEP = .70;

// --- the washstand cabinet: front +x, back x = 0 ------------------------------
function washstand(g) {
  g.step = 9; const W = .51, D = .30; g.mat(WOOD);
  // Plinth with its two drawers, and the bold roll over it.
  box(g, 0, -W, 0, D, W, .265, .004);
  both(k => { const a = k > 0 ? .015 : -W + .02, b = k > 0 ? W - .02 : -.015; box(g, D, a, .045, D + .012, b, .225, .003); rim(g, D + .012, a + .02, .065, b - .02, .205, .012, .005); });
  g.tube([[D - .004, -W - .004, .292], [D - .004, W + .004, .292]], .031, 12, {caps: true}); box(g, 0, -W, .265, D - .004, W, .33, 0);
  // Cupboards under the flaps.
  box(g, 0, -W, .33, D - .012, W, .715, .003);
  both(k => { const a = k > 0 ? .012 : -W + .012, b = k > 0 ? W - .012 : -.012; box(g, D - .012, a, .345, D + .004, b, .69, .003); rim(g, D + .004, a + .045, .39, b - .045, .645, .016, .008); });
  // The two open recesses: a dark back on the left, a white one on the right.
  for (const y of [-W, -.009, W - .018]) box(g, 0, y, .715, D - .006, y + .018, 1.145, .002);
  box(g, 0, -W + .018, .715, .014, -.009, 1.145, 0); box(g, 0, -W, 1.142, D, W, 1.158, .004);
  g.mat('enamel'); box(g, 0, .009, .715, .016, W - .018, 1.142, 0); box(g, .016, .009, .715, D - .03, W - .018, .722, 0);
  // Flap on the left, let down for a table, on its brass stays.
  g.mat(WOOD); box(g, D - .01, -W + .004, .700, D + .30, -.012, .722, .005); rim(g, D + .30, -W + .02, .703, -.03, .719, .004, .002);
  // Tray on the right with the basin in it.
  box(g, D - .01, .010, .690, D + .345, W + .02, .702, .003); box(g, D + .333, .010, .690, D + .350, W + .02, .765, .004); box(g, D - .01, .010, .690, D + .34, .022, .765, .003); box(g, D - .01, W + .008, .690, D + .34, W + .02, .765, .003);
  g.mat('enamel'); g.quad([D - .01, .022, .7035], [.343, 0, 0], [0, W - .014, 0], {step: 9}); g.quad([D + .332, .022, .703], [0, W - .014, 0], [0, 0, .058], {step: 9, back: true});
  g.mat('china'); const N = 28, bowl = (k, z, up = 0) => Array.from({length: N}, (_, i) => { const t = i / N * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), back = Math.max(0, -c); return [D + .168 + .150 * k * c, .262 + .205 * k * s, z + up * .034 * (back ** 3 + .35 * Math.exp(-(((Math.abs(s) - .62) / .2) ** 2)) * (back > 0 ? 1 : 0))]; });
  g.loft([bowl(.52, .704), bowl(.56, .712), bowl(.84, .765), bowl(.97, .828), bowl(1.02, .846, 1), bowl(.985, .848, 1), bowl(.90, .800), bowl(.62, .736), bowl(.02, .724)], {closeU: true, creaseRow: [4, 5]});
  g.mat('gilt'); g.loft([bowl(1.003, .8485, 1), bowl(.992, .8487, 1)], {closeU: true});
  // One tap in the middle and a soap dish on either side of it.
  const c = .262; g.mat('brass'); turned(g, .016, c, .90, [[.022, 0], [.02, .006], [.011, .012], [.011, .05]], 10); g.tube([[.06, c, .925], [.062, c, .885], [.082, c, .868]], .008, 7, {caps: true}); g.tube([[.055, c - .026, .938], [.055, c + .026, .938]], .0055, 6, {caps: true}); g.tube([[.055, c, .905], [.055, c, .938]], .006, 6);
  both(k => { g.mat('china'); const y = c + k * .092; slab(g, [[-.056, .866], [.056, .866], [.056, .905], ...range(1, -1, 6).map(a => [a * .044, .922 - .010 * a * a]), [-.056, .905]], [.016, y, 0], [0, 1, 0], [0, 0, 1], [.004, 0, 0]); box(g, .020, y - .054, .868, .070, y + .054, .874, .002); box(g, .066, y - .054, .870, .071, y + .054, .896, .002); for (const q of [-.054, .049]) box(g, .020, y + q, .870, .068, y + q + .005, .898, .002); });
  // Gallery of little pillars, the frieze and the ledge the mirror stands on.
  g.mat(WOOD); box(g, 0, -W + .006, 1.158, .125, W - .006, 1.305, .002); gallery(g, .172, -W + .02, W - .02, 1.158, .034, 19);
  box(g, .12, -W, 1.20, .19, W, 1.212, .003);
  for (const y of [-W + .012, 0, W - .012]) for (const [i, z] of [1.212, 1.234, 1.256, 1.278].entries()) box(g, .12, y - .012, z, .172 + .005 * (i % 2 ? -1.4 : 1), y + .012, z + .020, .002);
  both(k => box(g, .125, k > 0 ? .02 : -W + .035, 1.226, .130, k > 0 ? W - .035 : -.02, 1.288, .002)); box(g, 0, -W - .008, 1.298, .19, W + .008, 1.312, .004);
  // A small drawer on each side, and over it two shelves with galleries.
  both(k => {
    const [a, b] = k > 0 ? [.262, W] : [-W, -.262]; g.mat(WOOD); box(g, 0, a, 1.312, .168, b, 1.412, .003); box(g, .168, a + .012, 1.325, .176, b - .012, 1.402, .002); rim(g, .176, a + .028, 1.338, b - .028, 1.389, .009, .004); knob(g, .176, (a + b) / 2, 1.363, .009, WOOD);
    g.mat(WOOD); box(g, 0, a - (k < 0 ? .012 : 0), 1.412, .185, b + (k > 0 ? .012 : 0), 1.424, .004); gallery(g, .172, a + .01, b - .01, 1.424, .030, 5);
    const [c0, d0] = k > 0 ? [.262, .455] : [-.455, -.262]; box(g, 0, c0, 1.572, .135, d0, 1.584, .004); gallery(g, .124, c0 + .01, d0 - .01, 1.584, .030, 4); for (const [x, y] of [[.06, k > 0 ? b - .004 : a + .004]]) g.at(place(x, y, 1.424), () => g.turn([[.006, 0], [.0085, .009], [.004, .015], [.0085, .021], [.006, .030]], 6));
    // The boards behind them, cut to scrolls.
    const s = [[.262, 1.424], [.500, 1.424], [.498, 1.452], [.462, 1.470], [.420, 1.480], [.396, 1.512], [.410, 1.540], [.446, 1.556], [.450, 1.572], [.262, 1.572]].map(([y, z]) => [k * y, z]), t = [[.262, 1.584], [.436, 1.584], [.438, 1.62], [.412, 1.642], [.372, 1.672], [.344, 1.722], [.330, 1.776], [.334, 1.800], [.322, 1.820], [.296, 1.824], [.280, 1.850], [.262, 1.866]].map(([y, z]) => [k * y, z]);
    slab(g, s, [0, 0, 0], [0, 1, 0], [0, 0, 1], [.015, 0, 0]); slab(g, t, [0, 0, 0], [0, 1, 0], [0, 0, 1], [.015, 0, 0]);
    carafe(g, .062, k * .358, 1.585); tumbler(g, .085, k * .345, 1.425); tumbler(g, .085, k * .438, 1.425);
  });
  // The mirror, hung on two pins.
  g.at(place(.118, 0, 1.640, 0, {tilt: .035}), () => {
    const a = .262, h = .335, w = .056; g.mat(WOOD);
    for (const [y0, z0, y1, z1] of [[-a, -h, a, -h + w], [-a, h - w, a, h], [-a, -h + w, -a + w, h - w], [a - w, -h + w, a, h - w]]) box(g, -.012, y0, z0, .012, y1, z1, .003);
    rim(g, .012, -a, -h, a, h, .022, .010); rim(g, .012, -a + .026, -h + .026, a - .026, h - .026, .014, .005); g.quad([-.012, -a, -h], [0, 2 * a, 0], [0, 0, 2 * h], {step: 9, back: true});
    g.mat('mirror'); g.quad([.004, -a + w, -h + w], [0, 2 * (a - w), 0], [0, 0, 2 * (h - w)], {step: 9, uv: (s, t) => [s, t]});
    both(k => knob(g, .010, k * (a - .012), 0, .008));
  });
  g.mat(WOOD); both(k => box(g, 0, k * .275 - .011, 1.312, .105, k * .275 + .011, 1.66, .003));
  // Brass: stays of the flaps, hinges, pulls, and the cup for a lamp or candle.
  g.mat('brass'); for (const y of [-W + .03, -.03]) g.tube([[D + .27, y, .724], [D + .03, y, .735], [D - .02, y, .93]], .0035, 5); for (const y of [-.40, -.11]) box(g, D - .014, y - .024, .722, D + .022, y + .024, .7255, 0);
  for (const y of [-.40, -.11, .11, .40]) box(g, D + .004, y - .02, .340, D + .0065, y + .02, .348, 0);
  both(k => { g.mat('china'); turned(g, D + .017, k * .262, .135, [[.012, 0], [.007, .006], [.008, .014], [.019, .020], [.017, .027], [.0005, .030]], 10); });
  g.mat('brass'); g.at(place(0, 0, 0), () => { g.tube([[.0, .315, 1.80], [.05, .318, 1.795], [.085, .322, 1.815], [.09, .325, 1.862]], .0085, 8); turned(g, 0, .315, 1.80, [[.024, 0], [.022, .006], [.01, .01]], 10); g.at(place(.09, .325, 1.862), () => g.turn([[.010, 0], [.014, .008], [.036, .022], [.043, .044], [.049, .048], [.044, .050], [.034, .030], [.0005, .026]], 14)); });
  // The cup and saucer that stand on the flap in both pictures.
  g.at(place(D + .165, -.262, .7225), () => { g.mat('china'); g.turn([[.03, 0], [.034, .004], [.066, .013], [.068, .016], [.032, .009], [.0005, .008]], 18); g.turn([[.024, .010], [.027, .014], [.038, .032], [.041, .064], [.038, .064], [.034, .034], [.0005, .018]], 18); g.tube(range(-1.4, 1.4, 6).map(t => [0, .038 + .020 * Math.cos(t), .042 + .017 * Math.sin(t)]), .0035, 5); g.mat('lowerNavy'); for (let i = 0; i < 18; i++) { const t = i / 18 * 2 * Math.PI; g.quad([.0418 * Math.cos(t) + .0015 * Math.sin(t), .0418 * Math.sin(t) - .0015 * Math.cos(t), .046], [-.003 * Math.sin(t), .003 * Math.cos(t), 0], [0, 0, .015], {step: 9}); } });
}


// --- the sofa: along +x, back at y = 0, open to +y -----------------------------------
function sofa(g) {
  g.step = 9; const L = 1.86, Y = .66;
  g.mat(WOOD); box(g, 0, 0, .0, L, Y - .06, .07, 0); box(g, 0, 0, .07, L, Y - .02, .30, .004);
  g.at(place(L / 2, Y - .02, 0, Math.PI / 2), () => { for (const [a, b] of [[-L / 2 + .02, -.01], [.01, L / 2 - .02]]) rim(g, 0, a + .03, .105, b - .03, .265, .016, .008); });
  g.mat(WOOD); box(g, 0, Y - .035, .30, L, Y - .005, .345, .008);
  bolster(g, 'moquette', [[Y - .012, .345], [Y + .004, .36], [Y + .006, .43], [Y - .02, .465], [.40, .478], [.12, .470], [.10, .40]], .004, L - .004, {round: 2});
  bolster(g, 'moquette', [[.125, .468], [.20, .475], [.235, .60], [.232, .80], [.20, .915], [.135, .945], [.04, .945], [.03, .47]], .006, L - .006, {from: [.1, .2]});
  bolster(g, 'moquette', [[.10, .948], [.158, .955], [.182, 1.02], [.176, 1.11], [.135, 1.165], [.05, 1.178], [.02, 1.175], [.02, .95]], .006, L - .006, {from: [.1, .32]});
  // The reeded capping, broad enough to take what one puts down.
  g.mat(WOOD); box(g, -.004, 0, 1.176, L + .004, .148, 1.198, .003); for (const [r, y, z] of [[.011, .150, 1.187], [.008, .144, 1.203], [.006, .136, 1.214]]) g.tube([[-.004, y, z], [L + .004, y, z]], r, 8, {caps: true}); box(g, -.004, 0, 1.196, L + .004, .136, 1.214, .003);
}
// Half partition between washstand and sofa, with its great hook: E 89.
function screen(g) {
  g.step = 9; const w = .74, h = 1.245, f = uvOf('panel2'); g.mat('lowerWhite');
  // Two bays of the wall, cut low: their heads and feet, less of their middle.
  for (const k of [1, -1]) for (let i = 0; i < 2; i++) for (const [z0, z1, a, b] of [[0, .3, .01, .145], [.3, .7, .145, .32], [.7, h, .755, .999]]) g.quad(k > 0 ? [i * w / 2, .02, z0] : [(i + 1) * w / 2, -.02, z0], [k * w / 2, 0, 0], [0, 0, z1 - z0], {step: 9, back: k > 0, uv: (s, t) => f(s / (w / 2), a + (b - a) * t / (z1 - z0))});
  g.mat('lowerPaint'); g.quad([w, -.02, 0], [0, .04, 0], [0, 0, h], {step: 9}); g.mat(WOOD); box(g, -.004, -.032, h, w + .012, .032, h + .022, .007);
  g.at(place(w * .5, .02, .93, Math.PI / 2), () => { g.mat('china'); slab(g, range(0, 2 * Math.PI, 24).slice(0, -1).map(t => [.038 * Math.cos(t), .055 * Math.sign(Math.sin(t)) * (Math.abs(Math.sin(t)) > .01) + .038 * Math.sin(t)]), [0, 0, 0], [0, 1, 0], [0, 0, 1], [.008, 0, 0]);
    g.mat('brass'); box(g, .008, -.013, -.062, .017, .013, .062, .005); for (const z of [-.068, .068]) { turned(g, .008, 0, z, [[.021, 0], [.019, .007], [.008, .012], [.0005, .013]], 12); both(k => turned(g, .008, k * .018, z - Math.sign(z) * .012, [[.012, 0], [.010, .007], [.0005, .009]], 8)); }
    g.tube([[.015, 0, .035], [.03, .004, .04], [.045, .014, .032], [.062, .034, .038]], t => .009 - .003 * t, 7, {caps: true}); g.loft(range(-1, 1, 4).map(a => [[.05, .022, .036], [.066, .044 + .006 * (1 - a * a), .040 + a * .016]]), {both: true}); });
}

function things(s) {
  s.kind('lower/washstand', {label: 'Washstand cabinet', material: WOOD, solid: true, ...SECOND, note: 'Two let-down flaps, basin and table, tanks over and under behind the panels; 3 ft 4. Depth .30 shut is an estimate.', joints: {water: [0, .262, .90], waste: [.15, .262, .3]}}, washstand);
  handed(s, 'sofa', {label: 'Sofa berth', material: 'lowerMoquette', solid: true, ...SECOND, note: 'What is under the seat is inferred.'}, sofa);
  handed(s, 'screen', {label: 'Half partition', material: 'lowerWhite', solid: true, ...SECOND}, screen);
  s.kind('lower/jug', {label: 'Metal jug on its hook', material: 'silver', ...SECOND}, g => { g.step = 9; g.mat('brass'); g.tube([[.0, 0, .02], [.03, 0, .01], [.055, 0, -.015], [.06, 0, -.05], [.045, 0, -.065]], .006, 6); turned(g, 0, 0, .012, [[.018, 0], [.015, .006], [.0005, .009]], 8); g.tube([[.0, 0, .02], [.012, .006, .07], [.006, .006, .115]], .005, 6, {caps: true});
    g.at(place(.068, -.045, -.075, Math.PI / 2, {tilt: -.42}), () => { g.mat('silver'); g.turn([[.0005, -.125], [.066, -.125], [.068, -.118], [.060, -.108], [.047, .035], [.051, .045], [.046, .046], [.042, .036], [.052, -.10]], 16); for (const z of [-.085, .01]) g.turn([[.058 - (z + .1) * .09, z - .004], [.062 - (z + .1) * .09, z], [.058 - (z + .1) * .09, z + .004]], 16); g.tube([[.05, 0, .028], [.088, 0, .032], [.098, 0, -.01], [.085, 0, -.06], [.058, 0, -.082]], .006, 6); g.loft([[[-.044, -.018, .04], [-.044, .018, .04]], [[-.076, 0, .052], [-.076, .001, .052]]], {both: true}); }); });
  s.kind('lower/ring', {label: 'Holder for a glass', material: 'brass', ...SECOND}, g => { g.step = 9; g.mat('brass'); turned(g, 0, 0, 0, [[.017, 0], [.015, .006], [.006, .01]], 8); const loop = (r, z) => g.tube(range(0, 2 * Math.PI, 14).map(t => [.075 + r * Math.cos(t), r * Math.sin(t), z]), .003, 5); loop(.042, .012); loop(.034, -.052); for (const t of [0, 2.1, 4.2]) g.tube([[.075 + .042 * Math.cos(t), .042 * Math.sin(t), .012], [.075 + .034 * Math.cos(t), .034 * Math.sin(t), -.052]], .0025, 5); g.tube([[0, 0, 0], [.034, 0, .012]], .004, 5); });
  s.kind('lower/grab', {label: 'Hand rail', material: 'brass', ...SECOND, note: 'On the flange of the beam over the upper berth.'}, g => { g.step = 9; g.mat('brass'); g.tube([[0, -.085, 0], [0, -.085, -.022], [0, -.066, -.038], [0, .066, -.038], [0, .085, -.022], [0, .085, 0]], .0065, 8); both(k => g.at(place(0, k * .085, -.006), () => g.turn([[.010, 0], [.016, .003], [.016, .006]], 10))); });
  s.kind('lower/switches', {label: 'Switches and bell', material: 'china', ...SECOND, note: 'A column of round blocks and a plate with two sockets, left of the washstand.'}, g => {
    g.step = 9; const block = (z, mat, r) => { g.mat(mat); turned(g, 0, 0, z, [[r, 0], [r, .010], [r * .8, .017], [r * .45, .018]], 14); g.mat('brass'); turned(g, .017, 0, z, [[r * .3, 0], [r * .25, .006], [.0005, .007]], 8); };
    block(.20, 'china', .021); block(.13, 'china', .026); block(.065, 'china', .026); block(0, 'lowerBase', .030);
    g.mat('lowerPaint'); g.box([0, .012, -.115], [.009, .118, -.05], {bevel: .002}); g.mat('brass'); for (const y of [.042, .088]) for (const z of [-.095, -.07]) turned(g, .009, y, z, [[.007, 0], [.006, .003], [.0005, .0035]], 8);
  });
  s.kind('lower/tidy', {label: 'Wall tidy', material: 'canvas', evidence: 'Sale list of Olympic, 1935, lots 3036, 3052 and 3067: wall tidies with metal rims, about three to a cabin', status: 'sister', ship: 'Olympic', note: 'Form inferred.'}, g => { g.step = 9; const row = (z, d, w) => range(-1, 1, 8).map(a => [.004 + d * (1 - a * a) ** .6, a * w, z]); g.mat('canvas'); g.loft([row(-.16, .012, .085), row(-.13, .035, .10), row(0, .058, .11)], {both: true}); g.quad([.003, -.11, -.16], [0, .22, 0], [0, 0, .20], {step: 9}); g.mat('brass'); g.tube(row(0, .058, .11), .003, 5); });
  s.kind('lower/ladder', {label: 'Step ladder for the upper berth', material: WOOD, evidence: 'Sale list of Olympic, 1935, lots 3037 and 3050: step-ladders for the upper bunks, one to two cabins', status: 'sister', ship: 'Olympic', note: 'Form inferred.'}, g => { g.step = 9; g.mat(WOOD); g.at(place(0, 0, 0, 0, {tilt: .15}), () => { both(k => box(g, -.03, k * .15 - .011, 0, .03, k * .15 + .011, 1.12, .004)); for (const z of [.24, .50, .76, 1.02]) box(g, -.045, -.14, z, .045, .14, z + .018, .004); }); });
}

// --- the pattern --------------------------------------------------------------------------
// A room and how its furniture lies in it. `wash` and `berth` are the numbers
// of the walls behind them; the rest is metres in the axes of the room.
//   at      where the washstand's middle stands along its wall
//   sofa    {x, y} of its back corner, or its wall's own distance
//   screen  whether a half partition stands between washstand and sofa
export const SECOND_ROOMS = {
  // Outer cabin. Its far wall kinks right of the washstand, as in E 90.
  'e-2s19': {wash: 4, berth: 0, at: 1.30, sofa: {x: .56, end: 1.62}, doorHooks: 1}, // end: that curtain is pushed back from the door
  // Inner cabin with an alley to its side light, as E 89.
  'e-2s18': {wash: 6, berth: 3, at: 1.27, berthX: 1.31, sofa: {x: .54}, screen: true, doorHooks: 4, wardrobe: false},
};
export function before(s) { things(s); }
export function second(s, id, o) {
  const R = shape(id), parent = `cabins/${R.r.d}/${id}`, base = 'lower/' + id, F = frameOf(R, o.wash, o.berth), ev = SECOND, bx = o.berthX ?? .02;
  // Depth of the room across, from the berths' wall to the sofa's, at the narrower end: the ship's
  // side runs aslant, and at the wider end the sofa of e-2s19 stood .06 in the wall.
  const deep = R.ring.map(p => (p[0] - F.o[0]) * (F.at(0, 1)[0] - F.o[0]) + (p[1] - F.o[1]) * (F.at(0, 1)[1] - F.o[1])), wide = Math.min(...deep.filter(v => v > Math.max(...deep) - .15)), long = Math.max(...R.ring.map(p => (p[0] - F.o[0]) * (F.at(1, 0)[0] - F.o[0]) + (p[1] - F.o[1]) * (F.at(1, 0)[1] - F.o[1])));
  // An object with its back to the wall of the berths, or to where that wall is parallel.
  const prop = (g, name, x, y, options) => { const [a, b] = F.at(x, y), [c, d] = F.at(x, y + 1); g.put('prop/' + name, a, b, R.floor(a), Math.atan2(d - b, c - a), {with: options}); };
  const part = (name, title, more, draw) => s.part({id: `${base}/${name}`, name: title, parent, region: 'lower', ...ev, ...more}, draw);
  part('walls', 'White enamelled panelling', {material: 'lowerWhite', note: 'Bays of .335 with canted heads and the reeded cornice read from E 89 and E 90. In the pictures the cornice stands about .15 higher; here it keeps under the beams of the crew’s section.'}, g => walls(g, R, {style: () => 'panel2'}));
  part('floor', 'Linoleum in a small lattice', {material: 'lowerLino', note: 'Lozenge of about .04 read against the washstand. Dark red after a colour print.'}, g => floor(g, R, 'lino'));
  part('deckhead', 'Beams and rivets overhead', {material: 'deckhead', note: 'Stations by the frame table; depth 10 in by section.mjs. The rolled names of the makers in the pictures are left out.'}, g => steelwork(g, R, {lap: .42}));
  part('side', 'Side light and its casing', {material: 'lowerPaint', note: 'The form of the casing is inferred: neither picture looks that way.'}, g => lights(g, R));
  part('furniture', 'Berths, washstand, sofa and wardrobe', {material: WOOD}, g => {
    F.put(g, 'washstand', .002, o.at); prop(g, 'berths-second', bx + LONG / 2, .004, {hand: F.mirror ? -1 : 1});
    if (o.wardrobe !== false) { const w = [.914, .838, .762, .686, .610, .533, .457].find(v => v < long - bx - LONG - .015); if (w) prop(g, 'wardrobe-second', bx + LONG + .008 + w / 2, .004, {wide: w}); }
    // The sofa's back is at the far wall: the same shape turned about.
    F.put(g, 'sofa', o.sofa.x, wide - .004, 0, {hand: -1});
    if (o.screen) F.put(g, 'screen', o.sofa.x - .024, wide - .70, 0, {turn: Math.PI / 2, hand: -1, scale: [.92, 1, 1]});
  });
  // The rod of the sofa hangs before its seat, .87 deep: board #2172.
  const rail = 2.235, yb = DEEP + .045, ys = wide - .90;
  // Where the open washstand (.60 deep with its flaps down, 1.05 broad, cabin-second-rule.mjs) stands before that rod,
  // the cloth is drawn no farther than its edge: in e-2s18 it hung .06 in the flap.
  const low = Math.abs(ys - o.at) < 1.05 / 2 + .07 ? Math.max(o.sofa.x + .02, .002 + .60 + .02) : o.sofa.x + .02;
  part('curtains', 'Curtains and their rods', {material: 'lowerCurtain'}, g => {
    // Along the rod from its low end, and back from its high end. `right`: +x of the room lies to the right of who faces +y.
    const right = F.mirror ? 1 : -1; for (const [x, y, on, k] of [[bx, yb, 'berth', 1], [low, ys, 'sofa', 1], [o.sofa.x + (o.sofa.end ?? 1.84), ys, 'sofa', -1]]) prop(g, 'curtain-second', x, y, {on, hand: right * k});
    F.in(g, () => { for (const [y, a, b] of [[yb, bx - .01, bx + LONG - .04], [ys, o.sofa.x + .02, o.sofa.x + 1.82]]) {
      g.mat('lowerBase'); g.tube([[a + .03, y, rail], [b - .05, y, rail]], .013, 8); g.mat('brass'); for (const [p, q] of [[a, a + .035], [b - .06, b]]) g.tube([[p, y, rail], [p + .004, y, rail], [q - .004, y, rail], [q, y, rail]], t => t > .1 && t < .9 ? .0165 : .011, 8, {caps: true});
      for (const x of [a + .45, b - .25]) { g.tube([[x, y, rail], [x, y, R.h - .02]], .008, 7); g.at(place(x, y, R.h - .035), () => g.turn([[.012, 0], [.018, .01], [.036, .022], [.038, .034]], 10)); }
      g.mat('lowerBase'); for (let i = 0; i < 6; i++) g.tube(range(0, 2 * Math.PI, 8).map(t => [(y === ys ? low : a) + .06 + i * .024 + .003 * Math.sin(i * 5), y + .02 * Math.cos(t), rail - .008 + .022 * Math.sin(t)]), .0028, 4);
    } });
  });
  const beams = beamsOf(R).map(x => (x - F.o[0]) * (F.at(1, 0)[0] - F.o[0])).sort((a, b) => a - b), near = beams[0] ?? 1;
  part('fittings', 'Hooks, switches, notices and small brass', {material: 'brass', note: 'Those left and right of the washstand stand as in E 89 and E 90. Number of hooks, notices and tidies by the sale list; their places inferred.'}, g => {
    F.put(g, 'jug', .004, o.at + .60, 1.77); F.put(g, 'ring', .004, o.at + .565, .90); F.put(g, 'towel', .03, o.at + .565, .86, {scale: [1, .8, .8]});
    F.put(g, 'switches', .004, o.at - .56, 1.17);
    F.put(g, 'grab', near + .045, DEEP * .75, R.steel);
    const D = R.edges[o.doorHooks], d = D.holes.find(h => h.lo < .1), put = (name, s, z, e = D) => { const p = e.at(s, z, .002); g.put('lower/' + name, ...p, Math.atan2(e.n[1], e.n[0])); };
    // Three hooks in a row beside the door, seen in the mirror of E 90.
    const s0 = d.b + .10 < D.l - .25 ? [d.b + .13, d.b + .25, d.b + .37] : [d.a - .37, d.a - .25, d.a - .13]; for (const s of s0) if (s > .06 && s < D.l - .06) put('hook', s, 1.72);
    const S = R.edges.find(e => Math.abs(e.n[0] * (F.at(0, 1)[0] - F.o[0]) + e.n[1] * (F.at(0, 1)[1] - F.o[1]) + 1) < .02 && e.l > 1.6); if (S) { for (const [i, t] of [.18, .5, .82].entries()) put(i === 1 ? 'notice' : 'hook', S.l * t, i === 1 ? 1.68 : 1.74, S); put('tidy', S.l * .34, 1.52, S); }
    const q = s0[1] > d.a ? d.a - .16 : d.b + .16; if (q > .16 && q < D.l - .16) put('notice', q, 1.62); if (!vented(id)) put('slide', (d.a + d.b) / 2, 2.16);
  });
  part('lamp', 'Lamp', {material: 'brass', note: 'One bare bulb close to a beam, as in both pictures.'}, g => { const p = F.at(near - .16, wide * .52), z = R.floor(p[0]) + R.h; g.put('lower/bulb', ...p, z - .06, 0); g.at(place(...p, z - .06), () => { g.mat('brass'); g.tube([[0, 0, 0], [0, 0, .06]], .009, 7); }); g.lamp([p[0], p[1], z - .16], [1, .72, .42], 1.4, .035, {joint: [p[0], p[1], z]}); });
}
