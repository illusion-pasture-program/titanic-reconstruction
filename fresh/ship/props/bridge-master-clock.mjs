// One of the two Magneta master clocks of the chart room: a clock that turns, each half minute, an
// armature between the poles of a magnet and so makes the current that moves the dials of the ship.
//
// The Shipbuilder 1911, Fig. 134, and The Electrician, 4 August 1911, p. 660
// (found/bridge-instruments/el-660a): a mahogany case that lies along the wall, its hinged front thrown
// far out, glazed before the movement; at its left a bow handle, on top six terminals. Its camera was
// fitted to eight corners of the case (within 3 pixels of 1500) and to the roundness of dial and disc
// (out/bridge-instruments/magneta-fit.py). A pixel is a ray from that eye, and `at` follows it to the
// plane x. That gives 1.59 broad to 1 high over all with handle and terminals; a fellow, National
// Maritime Museum ZAA0851, is .665 by .434 by .245, so the size is known within 3 in 100 and the depth
// within 5. The copy was sharpened by a program: magnet,
// armature with its two springs, link and lever, dial, great disc with its arm, and the winding arbor
// are read from it; how thick they are and what joins them behind is inferred.
// The armature swings once each half minute, too short for the record of the night, so it swings only
// when one drives it. Page: crew/props/bridge-instruments.md.
import {works} from '../works.mjs';
import {place} from '../core.mjs';
import {STRUCK, clockHands, clockwork, romanDial} from '../bridge/clocks.mjs';
import {screw} from '../bridge/instruments.mjs';
import {BRASS, INK, PI, SATIN, STEEL, bush, lathe, rod} from '../bridge/shapes.mjs';
import {ring as ringLine} from '../bridge/clocks.mjs';

const W = .669, H = .4123, D = .233, BACK = .3162, OUT = [1, 0, 0], RIGHT = [0, 1, 0], UP = [0, 0, 1], WOOD = 'store/mahogany', GUN = 'store/bronze-dark'; // BACK: right edge of the back; the door stands out beyond it. Plates and dial ring are nearly black in the figure: browned
const EYE = [1.6081, -.8514, .0408], RAY = [[-.9685332, .3120796, .1043503], [.0001325, .0002365, -.0000059], [-.0000098, -.0000013, -.0002709]], X = .143; // front of the movement
const at = (u, v, x = X) => { const [a, b, c] = [0, 1, 2].map(i => RAY[0][i] + u * RAY[1][i] + v * RAY[2][i]), t = (x - EYE[0]) / a; return [EYE[1] + t * b, EYE[2] + t * c]; };
const on = (x, u, v) => [x, ...at(u, v, x)], DIALC = on(X + .012, 823, 328), ARM = on(X - .018, 543, 566), STAR = on(X - .006, 740, 556), DISC = on(X - .030, 960, 470);
const base = clockwork(DIALC, 'its own weight or spring, eight days'), SWING = 24;
const train = works({...base,
  parts: {...base.parts, armature: {turn: [0, 0, 1], at: ARM}},
  drives: {strike: {part: 'armature', unit: 'degrees', from: 0, to: SWING, rest: 0, secs: .6, by: 'let go each half minute; the springs throw it back'}},
  touch: [...base.touch, ['armature', 'frame', 'its pivots, its springs and the link', {at: ARM, r: .075}]]});
export default {
  name: 'bridge-master-clock', label: 'Master clock, Magneta', evidence: 'The Shipbuilder 1911, Fig. 134; The Electrician, 4 August 1911, p. 660; National Maritime Museum ZAA0851 for the size', status: 'maker', ship: 'Olympic', note: 'Thickness of the parts and what is behind them inferred', mount: 'wall', up: 1.55, budget: 15000, wear: 1, material: WOOD,
  options: {form: 'plain', hour: STRUCK}, forms: {far: {with: {form: 'far'}, at: 4, budget: 1500}}, joints: {cable: [.022, -.053, H / 2 + .012]}, look: [D, 0, 0], works: train,
  photos: [{file: 'found/bridge-instruments/el-660a-MagnetaMasterClock.jpg', note: 'The Electrician 1911, p. 660', light: 'day', shift: true, points: [[.042, -W / 2, H / 2, 30, 10], [.042, -W / 2, -H / 2, 40, 951], [.042, BACK, H / 2, 1221, 43], [.042, BACK, -H / 2, 1247, 830], [.217, -.257, .1705, 350, 60], [.217, -.257, -.1705, 362, 897], [.217, W / 2, .1705, 1474, 85], [.217, W / 2, -.1705, 1490, 790], [...DIALC, 823, 328], [...DISC, 960, 470]]}],
  draw(g, p) {
    const far = p.with.form === 'far', n = v => far ? Math.max(6, Math.round(v * .3)) : v; g.step = .3;
    // A moulded frame: `rows` are [in from the edge, out], round a rectangle.
    const frame = (y0, z0, y1, z1, rows, mat = WOOD) => { g.mat(mat); g.loft(rows.map(([i, x]) => [[y0 + i, z0 + i], [y1 - i, z0 + i], [y1 - i, z1 - i], [y0 + i, z1 - i], [y0 + i, z0 + i]].map(([y, z]) => [x, y, z])), {creaseCol: [1, 2, 3], creaseRow: rows.map((_, i) => i), both: false}); };
    const w = W / 2, h = H / 2, fy = [-.251, w], fz = .1625; // the front is narrower at the left, where its hinged side curves out
    // Back of the case.
    frame(-w, -h, BACK, h, far ? [[0, 0], [0, .062], [.052, .062]] : [[0, 0], [0, .044], [.004, .050], [.014, .052], [.018, .058], [.026, .064], [.040, .066], [.046, .062], [.052, .062]]); g.mat('store/ebonised'); g.box([.002, -w + .04, -h + .03], [.012, BACK - .04, h - .03], {step: .4});
    // Door: sides that come out to the glazed frame; the left one is hollow like a cavetto, and top and foot follow it.
    const X1 = D - .018, side = far ? [[-.290, .058], [-.252, .181], [-.250, X1]] : [[-.293, .058], [-.293, .075], [-.288, .081], [-.281, .087], [-.271, .100], [-.262, .124], [-.256, .153], [-.252, .181], [-.250, X1]]; g.mat(WOOD);
    g.loft(side.map(([y, x]) => [[x, y, -fz], [x, y, fz]]), {both: false, flip: false}); for (const z of [fz, -fz]) g.loft(side.map(([y, x]) => [[x, y, z], [x, w - .014, z]]), {both: true}); g.loft([[.062, -fz], [X1, -fz]].map(([x]) => [[x, w - .014, -fz], [x, w - .014, fz]]), {both: true});
    frame(fy[0] - .006, -fz - .008, fy[1], fz + .008, far ? [[0, X1 - .004], [.004, D], [.040, D - .008], [.042, D - .030]] : [[0, X1 - .006], [0, X1 + .002], [.003, X1 + .006], [.008, X1 + .007], [.010, X1 + .013], [.016, D], [.022, D - .001], [.026, D - .006], [.034, D - .012], [.036, D - .009], [.040, D - .010], [.042, D - .014], [.042, D - .036]]);
    const g0 = [fy[0] + .036, -fz + .034], g1 = [fy[1] - .042, fz - .034]; g.mat('store/glass-clear'); g.fill([g0, [g1[0], g0[1]], g1, [g0[0], g1[1]]], ([y, z]) => [D - .020, y, z], {step: .4});
    // Handle at the left, terminals on top.
    if (!far) { g.mat(BRASS); g.tube([[.036, -w - .002, -.050], [.036, -w - .018, -.047], [.036, -w - .022, -.028], [.036, -w - .023, 0], [.036, -w - .022, .028], [.036, -w - .018, .047], [.036, -w - .002, .050]], t => .0040 + .0022 * Math.sin(PI * t), 14); for (const s of [-1, 1]) lathe(g, [.036, -w, s * .050], [0, -1, 0], [[.0090, 0], [.0090, .002], [.0060, .004]], 18);
      for (const u of [-.061, -.045, -.016, -.001, .031, .048]) { g.mat(BRASS); lathe(g, [.022, u, h], UP, [[.0060, 0], [.0060, .003], [.0030, .004], [.0030, .007], [.0052, .0075], [.0052, .0125], [.0040, .0140], [0, .0142]], 14); } }
    // The movement, before a dark ground. A plate across the back carries all of it.
    g.mat('store/ebonised'); g.box([.060, -.290, -fz + .004], [.066, w - .016, fz - .004], {step: .4});
    const block = (u0, v0, u1, v1, x0, x1, mat, b = .0012) => { const [a, d] = at(u0, v0, x1), [c, e] = at(u1, v1, x1); g.mat(mat); g.box([x0, a, e], [x1, c, d], {bevel: far ? 0 : b}); };
    block(437, 280, 490, 735, .066, X, GUN); block(607, 305, 660, 655, .066, X, GUN); block(488, 700, 612, 738, .066, X + .010, GUN); block(495, 655, 607, 668, .066, X - .004, GUN); block(500, 296, 612, 306, .066, X - .010, GUN); block(585, 296, 637, 304, .066, X, GUN);
    for (const v of [335, 630]) { const [y0, z] = at(490, v), [y1] = at(607, v); g.mat(STEEL); rod(g, [X - .010, y0, z], RIGHT, .0058, 0, y1 - y0, n(20)); } // poles of the magnet
    { const [y, z] = at(548, 685); g.mat(GUN); lathe(g, [X - .020, y, z - .012], UP, [[.0200, 0], [.0200, .010], [.0160, .013], [0, .013]], n(28)); const [y2, z2] = at(537, 296); lathe(g, [X - .020, y2, z2], UP, [[.0110, 0], [.0110, .006], [.0155, .008], [.0155, .016], [.0140, .018], [0, .018]], n(24)); block(503, 357, 573, 392, X - .016, X - .004, GUN); block(690, 455, 720, 700, .066, X - .006, GUN); }
    if (!far) {
      for (const [u, v] of [[484, 412], [484, 562], [615, 410], [461, 262], [715, 270], [708, 656]]) screw(g, u === 461 ? X - .006 : X, ...at(u, v), .0045, u); for (const u of [519, 543, 567]) screw(g, X - .004, ...at(u, 374), .0040, u); for (const v of [489, 615]) { block(412, v - 9, 512, v + 9, X, X + .006, GUN, .0008); for (const u of [430, 450, 470, 490]) screw(g, X + .006, ...at(u, v), .0040, u * 3); } // rows of terminals
      const wire = (a, b, x, r = .0008) => { g.mat(STEEL); g.tube([on(x, ...a), on(x, ...b)], r, 6, {caps: true}); }; wire([738, 190], [738, 446], X + .002, .0012); wire([799, 198], [799, 250], X - .004, .0010); wire([412, 265], [462, 265], X - .004, .0012); wire([560, 262], [765, 256], X - .012, .0014); wire([660, 440], [800, 440], X - .004, .0016); wire([776, 512], [776, 735], X + .001, .0014);
      { const [y, z] = at(630, 232); g.mat(BRASS); g.tube(Array.from({length: 21}, (_, i) => [X - .012, y + .009 * Math.sin(i / 10 * PI), z + .009 * Math.cos(i / 10 * PI)]), .0011, 6); } for (const u of [562, 575]) { const [y, z] = at(u, 268); g.mat(BRASS); lathe(g, [X - .012, y, z], UP, [[.0022, -.010], [.0022, .010], [.0036, .0105], [.0036, .016], [0, .017]], 10); }
      { const [y, z] = at(780, 740); g.mat(GUN); lathe(g, [X + .001, y, z - .006], UP, [[.0110, 0], [.0110, .003], [.0080, .008], [.0065, .012], [.0030, .013]], 22); }
      // Arched plate with the star lever, to which the link of the armature goes.
      { const arch = [[690, 700], [690, 492], [700, 468], [718, 454], [740, 449], [762, 456], [776, 474], [779, 512], [766, 512], [758, 486], [741, 474], [724, 484], [718, 500], [718, 700]]; g.mat(GUN); const q = arch.map(([u, v]) => at(u, v)); g.fill(q.toReversed(), ([y, z]) => [X + .001, y, z], {step: .1}); g.loft([X - .005, X + .001].map(x => [...q, q[0]].map(([y, z]) => [x, y, z])), {both: true}); screw(g, X + .001, ...at(736, 463), .0050, 30); screw(g, X + .001, ...at(768, 503), .0040, 80); }
      g.mat(SATIN); { const c = at(740, 556), pts = [[728, 502], [733, 540], [726, 556], [732, 574], [738, 616], [745, 574], [812, 560], [812, 551], [748, 544], [738, 502]].map(([u, v]) => at(u, v)); g.fill(pts, ([y, z]) => [STAR[0] + .010, y, z], {step: .1, flip: true}); g.fill(pts, ([y, z]) => [STAR[0] + .010, y, z], {step: .1}); lathe(g, [STAR[0], ...c], OUT, [[.0050, 0], [.0050, .0130], [.0035, .0145], [0, .015]], 16); screw(g, X + .004, ...at(810, 557), .0056, 15); }
    }
    // The dial of its own, and the great disc behind it with its arm.
    g.at(place(DISC[0], DISC[1], DISC[2]), () => { g.mat(GUN); lathe(g, [0, 0, 0], OUT, far ? [[.074, -.004], [.074, .002], [0, .002]] : [[.0740, -.006], [.0755, -.005], [.0755, .001], [.0740, .002], [.0140, .002], [.0140, .0060], [.0100, .0080], [0, .0080]], n(60)); if (!far) { g.mat(INK); ringLine(g, .0700, .0010, .0024, 60);
      for (const [u, v] of [[990, 325], [1090, 445], [1030, 597], [881, 575]]) { const q = at(u, v, DISC[0]), y = q[0] - DISC[1], z = q[1] - DISC[2]; g.mat(STEEL); g.tube([[.0050, y * .16, z * .16], [.0050, y * .93, z * .93]], .0009, 6); g.mat(BRASS); lathe(g, [.002, y, z], OUT, [[.0060, 0], [.0062, .001], [.0062, .0050], [.0050, .0060]], 18); g.mat('store/enamelled-iron'); lathe(g, [.002, y, z], OUT, [[.0050, .0058], [0, .0062]], 16); screw(g, .008, y, z, .0024, u); } } });
    if (!far) { const a = at(802, 442), b = at(1002, 462); g.mat(SATIN); g.tube([[X + .006, ...a], [X + .004, ...b]], .0016, 8, {caps: true}); lathe(g, [X - .024, ...b], OUT, [[.0050, 0], [.0050, .0320], [.0035, .0335], [0, .034]], 18); lathe(g, [X - .004, ...a], OUT, [[.0040, 0], [.0040, .013], [0, .014]], 14); const c = at(907, 432); g.mat(GUN); lathe(g, [X - .030, ...c], OUT, [[.0090, 0], [.0090, .016], [.0070, .018], [0, .018]], 20); }
    // Winding arbor at the right, in its own bracket.
    block(1118, 403, 1187, 517, .066, X - .010, GUN); { const c = [X - .022, ...at(1187, 455)]; g.mat(STEEL); lathe(g, c, RIGHT, far ? [[.008, 0], [.004, .066], [0, .066]] : [[.0090, 0], [.0090, .010], [.0060, .012], [.0060, .018], [.0088, .020], [.0088, .034], [.0040, .036], [.0040, .060], [.0052, .061], [.0052, .067], [0, .068]], far ? 6 : 18); if (!far) { for (const u of [1133, 1163]) { g.mat(BRASS); lathe(g, [X - .022, ...at(u, 403)], UP, [[.0030, 0], [.0030, .009], [.0052, .010], [.0052, .015], [.0040, .016], [.0040, .019], [0, .020]], 14); } screw(g, X - .010, ...at(1168, 460), .0070, 40); screw(g, X - .010, ...at(1131, 448), .0040, 0); } }
    // Dial.
    g.at(place(DIALC[0], DIALC[1], DIALC[2]), () => { g.mat(GUN); lathe(g, [0, 0, 0], OUT, far ? [[.0415, -.03], [.0415, .003], [.0345, .003]] : [[.0409, -.036], [.0409, -.004], [.0424, -.003], [.0424, .0025], [.0409, .0040], [.0362, .0045], [.0345, .0030], [.0345, -.0012]], n(44)); romanDial(g, .0345, -.001, {far, h: .0066}); if (!far) { ringLine(g, .0050, .0005, .0001, 20); } clockHands(g, p, .0345, 0, p.with.hour, {far}); });
    // Armature: a soft iron piece on upright pivots, two flat springs from the block over it, and the link to the lever.
    p.move('armature', () => { const [x, y, z] = ARM; g.mat(STEEL); if (far) { g.box([x - .012, y - .012, z - .02], [x + .012, y + .012, z + .02], {step: 1}); return; } rod(g, [x, y, z - .024], UP, .0035, 0, .050, 14); const c = Array.from({length: 13}, (_, i) => (-70 + 140 * i / 12) * PI / 180); g.loft([[.0165, .010], [.0165, .026], [.0115, .026], [.0115, .010], [.0165, .010]].map(([r, h]) => c.map(a => [x + r * Math.cos(a), y + r * Math.sin(a), z + h])), {both: true, creaseRow: [1, 2, 3]}); g.mat(BRASS); bush(g, [x, y, z], UP, .0034, .0085, -.012, .010, 24); g.box([x + .006, y + .002, z - .005], [x + .020, y + .014, z + .005], {bevel: .001}); g.mat(SATIN); for (const s of [-1, 1]) g.box([x + .012, y + s * .012 - .0014, z - .020], [x + .016, y + s * .012 + .0014, z + .012], {step: 1}); });
    if (!far) { g.mat(SATIN); for (const [a, b] of [[[526, 400], [512, 488]], [[549, 400], [578, 512]]]) { const [y0, z0] = at(...a), [y1, z1] = at(...b); g.loft([-1, 1].map(s => [[X - .003, y0 + s * .0028, z0], [X - .003, (y0 + y1) / 2 + s * .0026, (z0 + z1) / 2], [X - .003, y1 + s * .0016, z1]]), {both: true}); screw(g, X - .003, y0, z0, .0042, 20); } const [y0, z0] = at(568, 568), [y1, z1] = at(738, 558); g.mat(STEEL); g.tube([[X + .001, y0, z0], [X + .006, y1, z1]], .0013, 8, {caps: true}); }
  },
};
