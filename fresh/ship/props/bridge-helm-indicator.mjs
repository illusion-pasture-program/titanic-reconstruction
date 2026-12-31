// Evershed's helm indicator: a needle on a scale of 40 degrees each way, lit from a lamp case at
// its left. The transmitter stands on the rudder head (steering-transmitter), and a cable joins them.
//
// Drawn over The Shipbuilder 1911, Fig. 141, which shows this very pattern. It was taken from about
// 24 degrees to the left: its round cap reads .91 as broad as high. `P` turns its pixels into metres
// and takes that out again. The size is Olympic's: her instrument hangs on the bridge front in
// titanic-references/other/gaps-quarters/img/cBridge.jpg. Through the fitted camera it is .358 from
// the head of its window to the foot of its box, so .00041 m to a pixel of the figure. The window alone is
// blurred there and gives .00035 to .00041: the size is known within a tenth.
// In that picture the bezel is no brighter than the dial, so it is dull. Depth is inferred.
// The needle reads the record of the rudder (ship/helm-log.mjs) and points to the side to which the
// helm is, as on the telemotor: inferred. Page: crew/props/bridge-instruments.md.
import {place} from '../core.mjs';
import {works} from '../works.mjs';
import {RUDDER} from '../helm-log.mjs';
import {slab} from '../steering/shapes.mjs';
import {INK, IRON, PI, SATIN, bush, curve, lathe, nut} from '../bridge/shapes.mjs';
import {facing, line, tick, word} from './_engine-letters.mjs';

const KZ = .00041, KY = KZ / .91, P = (x, y) => [(x - 557) * KY, (700 - y) * KZ], D = .105, OUT = [1, 0, 0], FACE = {X: [0, 1, 0], Y: [0, 0, 1], Z: OUT, o: [0, 0, 0], flip: false}, DULL = 'store/brass-dull';
const C = P(557, 789), R = 413 * KZ, STEP = 4.76, MARK = [5, 10, 15, 20, 25, 30, 40]; // one box of the scale to each number: from 30 to 40 is no farther than from 25 to 30
const needle = h => { const a = Math.min(40, Math.abs(h)); return Math.sign(h) * STEP * (a <= 30 ? a / 5 : 6 + (a - 30) / 10); };
const train = works({driver: {part: 'needle', unit: 'degrees', from: -7 * STEP, to: 7 * STEP, rest: 0, secs: 30, log: RUDDER.map(([t, r]) => [t, +needle(-r).toFixed(3)]), by: 'the transmitter on the rudder head'}, parts: {needle: {turn: [-1, 0, 0], at: [D - .02, ...C], limits: [-36, 36]}}, links: [], touch: []});
// Half of an outline from the figure, [out from the middle, height], mirrored and rounded.
const both = (half, k) => { const h = half.map(([x, y]) => P(557 + x, y)), all = [...h, ...h.toReversed().filter(q => q[0] > 1e-6).map(([y, z]) => [-y, z])]; return k > 1 ? curve([...all, all[0]], k).slice(0, -1) : all; };
const WIN = [[0, 310], [95, 318], [172, 345], [222, 388], [244, 430], [240, 466], [214, 503], [178, 531], [138, 544], [70, 545], [0, 545]], RIM = [[0, 248], [102, 256], [192, 289], [258, 343], [290, 398], [296, 440], [284, 482], [251, 526], [212, 557], [166, 572], [80, 573], [0, 573]];
export default {
  name: 'bridge-helm-indicator', label: 'Helm indicator, Evershed', evidence: 'The Shipbuilder 1911, Fig. 141 and p. 329; size from cBridge.jpg (Olympic, bridge front)', status: 'maker', ship: 'Olympic', note: 'Depth and tint of the bezel inferred', mount: 'wall', up: 2.05, budget: 14000, wear: 1, material: IRON,
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 5, budget: 1500}}, joints: {cable: [.03, P(557, 1220)[0], P(557, 1220)[1]]}, look: [D, 0, .05],
  photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0329_fig_141.jpg', note: 'Fig. 141', light: 'day', eye: [2.5 * Math.cos(.42), -2.5 * Math.sin(.42), .16], target: [.05, -.012, .0068], fov: 12.8}], works: train,
  draw(g, p) {
    const far = p.with.form === 'far', k = far ? 1 : 4; g.step = .2;
    // Case: its head follows the bezel, its foot is round.
    const win = both(WIN, k), rim = both(RIM, k), body = both([[0, 238], [102, 246], [196, 280], [264, 336], [299, 400], [301, 470], [301, 860], [290, 915], [262, 965], [220, 1002], [172, 1024], [120, 1031], [0, 1031]], far ? 1 : 3);
    g.mat(IRON); g.at(FACE, () => slab(g, body, 0, D - .022, {bevel: .004}));
    // Its lid is a second casting: a seam with six ears and bolts round the edge.
    if (!far) { g.at(FACE, () => slab(g, body.map(([y, z]) => { const l = Math.hypot(y, z - .02); return [y + y / l * .003, z + (z - .02) / l * .003]; }), .040, .050)); for (const [x, y] of [[-185, 268], [178, 266], [304, 522], [304, 812], [-304, 522], [-304, 812]]) { const q = P(557 + x, y); g.mat(IRON); lathe(g, [.045, ...q], OUT, [[.011, -.012], [.011, .010]], 14); nut(g, [.055, ...q], OUT, .0062, .006, IRON); } }
    // The window: a bezel round a hollow, its glass, and the dial at the back.
    const deep = win.map((q, i) => [0, 1].map(k => q[k] + .93 * (rim[i][k] - q[k]))); // wider than the window, or the foot of the needle would strike at 40
    g.at(FACE, () => { g.mat(IRON); slab(g, rim, D - .022, D - .0145, {holes: [deep]}); g.mat(DULL); slab(g, rim, D - .0145, D, {holes: [win], bevel: far ? 0 : .0015}); });
    g.mat('store/enamelled-iron'); g.fill(deep, ([y, z]) => [D - .021, y, z], {step: .04}); g.mat('store/glass-clear'); g.fill(win, ([y, z]) => [D - .005, y, z], {step: .3});
    if (far) {
      p.move('needle', () => { g.mat(INK); g.box([D - .018, C[0] - .0035, C[1] + 271 * KZ], [D - .017, C[0] + .0035, C[1] + 399 * KZ], {step: 1}); });
      g.mat(IRON); g.box([.006, -.041, P(0, 1172)[1]], [.078, .041, P(0, 1028)[1]], {step: 1}); for (const s of [-1, 1]) g.box([.004, s * .078 - .026, P(0, 1115)[1]], [.05, s * .078 + .026, P(0, 1000)[1]], {step: 1}); g.box([0, -.024, P(0, 250)[1]], [.044, .024, P(0, 150)[1]], {step: 1});
      g.mat(SATIN); g.at(place(D - .021, ...P(571, 814)), () => g.at(facing([0, 0, 0]), () => g.turn([[.055, 0], [.055, .003], [0, .003]], 14))); g.mat(DULL); g.at(place(.052, ...P(186, 607)), () => g.turn([[.026, 0], [.026, .085], [.016, .100], [0, .104]], 8)); return;
    }
    // Scale: every number in a box of thin lines, M for midships.
    g.at(place(0, ...C), () => {
      const x = D - .0205, r0 = R - .0092, r1 = R + .0100; g.mat(INK);
      for (const r of [r0, r1]) { const a = Array.from({length: 33}, (_, i) => (-7.5 + i * 15 / 32) * STEP * PI / 180); g.loft([r, r + .0005].map(q => a.map(t => [x, q * Math.sin(t), q * Math.cos(t)])), {both: true}); }
      for (let i = -8; i <= 7; i++) for (const e of [-.055, .055]) if ((i > -8 || e > 0) && (i < 7 || e < 0)) tick(g, (i + .5 + e) * STEP, r0, r1, .0005, x);
      const put = (t, a, h, w) => { const q = a * PI / 180; word(g, t, h, x, (u, v) => { const r = R - h / 2 + v; return [r * Math.sin(q) + u * w * Math.cos(q), r * Math.cos(q) - u * w * Math.sin(q)]; }, {weight: .17, gap: .28}); };
      put('M', 0, .0112, .85); MARK.forEach((d, i) => { for (const s of [-1, 1]) put(String(d), s * (i + 1) * STEP, .0104, .66); });
    });
    line(g, 'PORT', P(447, 0)[0], P(0, 507)[1], .0084, D - .0205, {weight: .2, gap: .5}); line(g, 'STARB', P(638, 0)[0], P(0, 512)[1], .0084, D - .0205, {weight: .2, gap: .45}); line(g, 'D', P(699, 0)[0], P(0, 502)[1], .0046, D - .0205, {weight: .2});
    // Eight screws of the bezel, and between them the warning along its foot and up its corners.
    const mid = win.map(q => { const n = rim.reduce((b, r) => { const d = Math.hypot(r[0] - q[0], r[1] - q[1]); return d < b[0] ? [d, r] : b; }, [9])[1]; return [(q[0] + n[0]) / 2, (q[1] + n[1]) / 2]; });
    for (const [x, y] of [[-150, 292], [15, 278], [172, 310], [283, 440], [-271, 418], [-155, 549], [15, 556], [178, 556]]) { const q = P(557 + x, y); g.mat(DULL); lathe(g, [D, ...q], OUT, [[.0036, -.001], [.0033, .0011], [.0022, .0018], [0, .002]], 12); g.mat(INK); g.at(place(0, ...q), () => tick(g, 40 + x, -.0028, .0028, .0006, D + .00215)); }
    { const foot = mid.filter(q => q[1] < P(0, 440)[1]).sort((a, b) => a[0] - b[0]), at = [0]; for (let i = 1; i < foot.length; i++) at.push(at[i - 1] + Math.hypot(foot[i][0] - foot[i - 1][0], foot[i][1] - foot[i - 1][1]));
      const zero = foot.reduce((b, q, i) => Math.abs(q[0]) < Math.abs(foot[b][0]) ? i : b, 0), h = .0066, L = at.at(-1); g.mat(INK);
      for (const [t, s] of [['POINTER', -.098], ['IS', -.0570], ['HIDDEN', -.0215], ['IF', .0165], ['CURRENT', .0465], ['IS', .0880], ['OFF', .1085]]) word(g, t, h, D + .0005, (u, v) => { const q = Math.min(L - 1e-5, Math.max(1e-5, at[zero] + s + u * .8)); let i = 1; while (at[i] < q) i++; const a = foot[i - 1], b = foot[i], f = (q - at[i - 1]) / (at[i] - at[i - 1]), d = Math.hypot(b[0] - a[0], b[1] - a[1]), w = v - h / 2; return [a[0] + (b[0] - a[0]) * f - (b[1] - a[1]) / d * w, a[1] + (b[1] - a[1]) * f + (b[0] - a[0]) / d * w]; }, {weight: .2, gap: .35}); }
    // The cap over the adjustment, a brass plate with its words cut in.
    g.at(place(D - .022, ...P(571, 814)), () => { g.mat(SATIN); g.at(facing([0, 0, 0]), () => g.turn([[.055, 0], [.055, .004], [.0535, .0055], [0, .0055]], 44)); g.mat(INK); for (const [t, y, h] of [['HELM', 745, .0088], ['INDICATOR', 785, .0082], ['EVERSHEDS PATENT', 813, .0054], ['No 44588', 840, .0054], ['ADJUST MIDSHIPS', 865, .0050], ['UNDER THIS', 893, .0050], ['CAP', 920, .0050]]) word(g, t, h, .0060, (u, v) => [u * .84, (814 - y) * KZ + v], {weight: .19}); for (const [y, z] of [[0, .049], [-.048, .014], [.048, .014], [-.030, -.040], [.030, -.040]]) { g.mat(SATIN); lathe(g, [.0055, y, z], OUT, [[.0035, -.001], [.003, .001], [0, .0016]], 10); } });
    // Lug and bolt above, two below at the back, all with bushes.
    for (const [x, y, r, dir] of [[0, 190, .0255, -1], [-172, 1092, .0240, 1], [172, 1092, .0240, 1]]) { const q = P(557 + x, y); g.mat(IRON); bush(g, [0, ...q], OUT, .009, r, 0, .040, 28); bush(g, [.040, ...q], OUT, .010, r * .72, -.002, .004, 28); g.box([0, q[0] - r * .92, dir > 0 ? q[1] : q[1] - .034], [.034, q[0] + r * .92, dir > 0 ? q[1] + .040 : q[1]], {bevel: .002}); nut(g, [.044, ...q], OUT, .0088, .010, IRON); }
    // Lamp case at the left: a round-headed cover held down by a wire, its black foot and gland.
    { const [y, z0] = P(186, 607), top = P(0, 355)[1], x = .052; g.mat(DULL); const h = top - z0; g.at(place(x, y, z0), () => g.turn([[.024, 0], [.0262, .002], [.0262, h - .024], [.0245, h - .013], [.0190, h - .005], [.0100, h - .001], [0, h]], 32));
      g.mat(IRON); g.at(place(x, y, z0), () => { g.turn([[.012, -.034], [.0155, -.034], [.0170, -.012], [.0255, -.006], [.0275, -.005], [.0275, .003], [.0262, .004]], 32); g.turn([[0, -.047], [.0165, -.047], [.0172, -.046], [.0172, -.038], [.0165, -.037], [.012, -.037], [.012, -.034]], 20); });
      g.box([x - .016, y + .020, z0 - .004], [x + .016, P(256, 0)[0] + .004, top - .004], {bevel: .002}); g.box([x - .008, y - .004, top - .001], [x + .008, P(256, 0)[0] + .004, top + .010], {bevel: .002}); g.box([x - .007, y - .037, z0 - .006], [x + .007, y - .024, z0 + .008], {bevel: .002});
      g.mat('store/steel-turned'); for (const e of [-1, 1]) g.tube(curve([[x + e * .006, y - .001, top + .006], [x + e * .026, y - .006, top - .040], [x + e * .0275, y - .018, (z0 + top) / 2 - .010], [x + e * .014, y - .030, z0 + .008], [x + e * .005, y - .0335, z0 + .003]], 3), .0011, 6, {caps: true});
      g.lamp([D - .012, P(330, 0)[0], P(0, 360)[1]], [1, .72, .42], .05, .006); }
    // Terminal box between the lugs; the cable comes in at its foot.
    { const [, z0] = P(0, 1172), [, z1] = P(0, 1030), b = .041; g.mat(IRON); g.box([.004, -b, z0], [.078, b, z1], {bevel: .003}); g.box([.078, -b + .003, z0 + .003], [.081, b - .003, z1 - .005], {bevel: .001});
      for (const s of [-1, 1]) for (const z of [P(0, 1054)[1], P(0, 1152)[1]]) { g.mat(SATIN); lathe(g, [.081, s * .035, z], OUT, [[.0048, -.001], [.0044, .0012], [0, .0020]], 12); g.mat(INK); g.at(place(0, s * .035, z), () => tick(g, 60 * s, -.0036, .0036, .0008, .0832)); }
      g.mat('store/enamel-white'); g.box([.081, -.022, P(0, 1059)[1]], [.0816, .022, P(0, 1047)[1]], {skip: '-x', step: 1});
      for (const [t, y, h, w] of [['EVERSHED & VIGNOLES LD', 1085, .0042, .080], ['LONDON', 1119, .0042, .036], ['No 44588', 1152, .0042, .036]]) { const z = P(0, y)[1]; g.mat(SATIN); g.box([.081, -w / 2, z - h], [.0820, w / 2, z + h], {skip: '-x', step: 1}); g.mat(INK); word(g, t, h, .0824, (u, v) => [u * .78, z - h / 2 + v], {weight: .18}); }
      g.mat(IRON); for (const [y, r] of [[-.022, .006], [.022, .006], [0, .0085]]) g.at(place(.03, y, z0), () => g.turn([[r * .55, y ? -.010 : -.0196], [r, y ? -.010 : -.0196], [r, -.004], [r * .8, .001]], 6)); }
    p.move('needle', () => { g.mat(INK); g.at(place(D - .017, ...C), () => { const b = [[271, 10], [340, 9]], q = [...b.map(([r, w]) => [w * KY, r * KZ]), [.0022, 366 * KZ], [.0018, 392 * KZ], [.0006, 399 * KZ]], ring = [...q, ...q.toReversed().map(([y, z]) => [-y, z])]; g.fill(ring, ([y, z]) => [.001, y, z], {step: 9}); g.fill(ring, ([y, z]) => [0, y, z], {step: 9, flip: true}); g.loft([0, .001].map(x => [...ring, ring[0]].map(([y, z]) => [x, y, z])), {both: true}); g.at(facing([0, 0, 353 * KZ]), () => g.turn([[.0040, .0024], [.0040, 0], [.0070, 0], [.0070, .0024], [.0040, .0024]], 24)); g.mat('store/enamelled-iron'); g.at(facing([.0012, 0, 353 * KZ]), () => g.turn([[.0040, 0], [0, 0]], 20)); }); });
  },
};
