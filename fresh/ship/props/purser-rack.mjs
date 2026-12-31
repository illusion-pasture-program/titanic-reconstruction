// The letter rack of 48 divisions on the double-sided centre cupboard of the enquiry office.
// Twelve by four, under a cornice and a broken pediment with two swan necks; in the break a
// white round thing, drawn as a clock on the ship's circuit. Breadth 1.83, rows .20 to .21 and
// the pediment from the solved camera (ship/purser-plan.mjs). crew/props/purser.md.
// Axes: x out of the front, toward the counter; y to the right of who faces it.
import {place} from '../core.mjs';
import {range} from '../rooms/stairs-sculpt.mjs';

import {face, line, tick} from './_engine-letters.mjs';

const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const W = 1.86, CW = 1.90, CD = .62, CH = 1.025, D = .30, COLS = 12, ROWS = 4, Z1 = 1.877, CORN = 2.088, OAK = 'store/oak', PLAIN = 'store/oak-plain', CARVED = 'store/oak-carved';
const LEAF = [['front-1', 1, -1], ['front-2', 1, 0], ['front-3', 1, 1], ['back-1', -1, -1], ['back-2', -1, 0], ['back-3', -1, 1]], LW = (CW - .10) / 3;
const hinge = (s, k) => [s * CD / 2, k * LW + (k > 0 ? LW / 2 : -LW / 2), 0];

export default {
  name: 'purser-rack', label: 'Letter rack and centre cupboard',
  evidence: 'Olympic, photograph of the 1920s (found/purser/olympic_first_office_C.jpg), camera solved; sale of Olympic, 1935, lot 3725: a 48-division letter rack, a double-sided centre cupboard enclosed by doors each side', status: 'sister', ship: 'Olympic',
  note: 'That the rack stands on the centre cupboard is inferred: at that place it fits under the ceiling, against the ship’s side it would not. The doors of the cupboard are not seen. The white disc is read as a clock; a lamp is not excluded.',
  mount: 'floor', budget: 11000, wear: 1, solid: true, material: OAK, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 8, budget: 3000}},
  joints: {clock: [-.10, 0, 2.20], dial: [.0985, 0, 2.213]}, look: [0, 0, 1.6],
  moving: Object.fromEntries(LEAF.map(([n, s, k]) => [n, {how: 'turn', at: hinge(s, k), axis: [0, 0, 1], from: 0, to: (k > 0 ? 1 : -1) * s * 105, rest: 0}])),
  photos: [{file: 'found/purser/olympic_first_office_C.jpg', crop: [280, 150, 550, 340], note: 'Through the broad arch, Olympic', light: 'lamp'}],
  draw(g, p) {
    const far = p.with.form === 'far', box = (a, b, o = {}) => g.box(a, b, far ? {...o, bevel: 0} : o), h = CD / 2, w = CW / 2; g.step = .4; g.mat(OAK);
    // The cupboard: carcass, plinth, top, one shelf; three doors to each side.
    for (const y of [-w, w - .025]) box([-h, y, 0], [h, y + .025, CH - .03], {bevel: .002});
    // Corner stiles beside the outer doors, on both faces: the doors hang on them.
    for (const y of [-w + .025, w - .050]) for (const x of [-h, h - .022]) box([x, y, .09], [x + .022, y + .025, CH - .032], {step: .5}); for (const k of [-.5, .5]) box([-h + .024, k * LW - .010, .10], [h - .024, k * LW + .010, CH - .03], {bevel: 0});
    box([-h + .02, -w, .0], [h - .02, w, .09]); box([-h - .025, -w - .025, CH - .032], [h + .025, w + .025, CH], {bevel: .008, step: .4}); for (const [a, b] of [[[-h + .03, -w + .025, .095], [h - .03, w - .025, .110]], [[-h + .03, -w + .025, .56], [h - .03, w - .025, .578]], [[-.006, -w + .025, .11], [.006, w - .025, CH - .032]]]) box(a, b, {step: .8}); // inside, seen only through an open door
    for (const [n, s, k] of LEAF) p.move(n, () => {
      const y0 = k * LW - LW / 2 + .004, y1 = y0 + LW - .008, x = s * h, X = (a, b) => [Math.min(x + s * a, x + s * b), Math.max(x + s * a, x + s * b)], st = .075, bar = (a, b, z0, z1, d = [-.022, .002]) => { const [m, q] = X(...d); box([m, a, z0], [q, b, z1], {bevel: .003}); };
      g.mat(OAK); bar(y0, y0 + st, .10, CH - .036); bar(y1 - st, y1, .10, CH - .036); bar(y0 + st, y1 - st, .10, .20); bar(y0 + st, y1 - st, CH - .13, CH - .036); bar(y0 + st, y1 - st, .20, CH - .13, [-.016, -.010]);
      if (!far) { bar(y0 + st + .035, y1 - st - .035, .235, CH - .165, [-.010, -.004]); g.mat('store/nickel-plate'); const y = k > 0 ? y0 + st / 2 : y1 - st / 2; g.at(place(x + s * .002, y, .62, s > 0 ? 0 : Math.PI, {tilt: Math.PI / 2}), () => g.turn([[.013, 0], [.013, .002], [.005, .004], [.005, .014], [.014, .020], [.013, .028], [.0004, .032]], 12)); }
    });
    // The rack: thin boards, open to the counter, with a back.
    const R = W / 2, z0 = CH, pw = (W - .036) / COLS, ph = (Z1 - z0 - .018) / ROWS; g.mat(OAK);
    for (const y of [-R, R - .018]) box([-D / 2, y, z0], [D / 2, y + .018, Z1 + .02], {bevel: .002}); box([-D / 2, -R, Z1], [D / 2, R, Z1 + .02]); box([-D / 2, -R, z0], [-D / 2 + .010, R, Z1]);
    // Their front edges stand out pale in the plate. Points of light between the corners, for these all lie in the wood.
    const s = far ? .6 : .14; g.mat(PLAIN); for (let i = 1; i < COLS; i++) box([-D / 2 + .01, -R + .018 + i * pw - .005, z0], [D / 2 - .004, -R + .018 + i * pw + .005, Z1], {bevel: .001, step: s}); for (let j = 0; j < ROWS; j++) box([-D / 2 + .01, -R + .018, z0 + j * ph], [D / 2 - .002, R - .018, z0 + j * ph + .010], {bevel: .001, step: s});
    // Letters lie in some of them, as in the photograph: our own hand, blank to the eye.
    if (!far) { g.mat('store/paper-cream'); for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) { const q = (i * 7 + j * 13 + i * j) % 5; if (q > 2) continue; const y = -R + .018 + (i + .5) * pw, z = z0 + j * ph + .008; g.at(place(.02, y, z, (q - 1) * .05), () => { for (let n = 0; n <= q; n++) g.box([-.09, -.055 + n * .004, n * .0035], [.09, .055 + n * .003, n * .0035 + .003], {}); }); }
      // Others stand and lean, uneven in number and height; the photograph shows such white slips.
      for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) { const q = (i * 5 + j * 11 + i * j * 3) % 11; if (q > 4) continue; for (let n = 0; n <= q % 4; n++) { const y = -R + .018 + i * pw + .016 + n * .009 + .003 * Math.sin(i * 3 + n * 5), z = z0 + j * ph + .008 + ((i * 7 + j * 13 + i * j) % 5 > 2 ? 0 : .014), h = .088 + .024 * ((i * 3 + j + n * 2) % 4) / 3, lean = .10 + .05 * ((i + n) % 3); g.mat(['store/paper-cream', 'store/paper-white', 'store/paper-cream'][(i + n + j) % 3]); g.at({X: [1, 0, 0], Y: [0, Math.cos(lean), -Math.sin(lean)], Z: [0, Math.sin(lean), Math.cos(lean)], o: [.03 + .02 * ((n + i) % 3), y, z], flip: false}, () => g.box([-.09, 0, 0], [.05, .0016, h], {})); } }
      g.mat('store/paper-cream'); }
    // Frieze, cornice, and the two swan necks that roll up to the clock.
    const path = [[-D / 2, -R, 0], [D / 2, -R, 0], [D / 2, R, 0], [-D / 2, R, 0]], run = o => g.mould(o, path, {step: .5}); g.mat(OAK); run([[-.012, Z1 - .001], [.004, Z1 - .001], [.006, Z1 + .004], [.006, Z1 + .060], [.012, Z1 + .064], [.012, Z1 + .072], [.006, Z1 + .076], [.006, CORN - .055], [.014, CORN - .050], [.020, CORN - .036], [.036, CORN - .024], [.044, CORN - .010], [.044, CORN], [-.14, CORN]]); g.quad([-D / 2, -R, CORN], [D, 0, 0], [0, W, 0], {});
    g.quad([-D / 2, -R, Z1 + .02], [0, 0, CORN - Z1 - .02], [0, W, 0], {step: .5}); // the head is closed behind as well
    // Read from the plate against our own drawing at the same camera: outer feet .52 from the middle,
    // tips .357, inner feet .23. Outside each neck is hollow, inside it falls in a deep curve to the
    // foot of the clock. The tips end just under the cases of the beams.
    const x0 = .02, x1 = .10, top = 2.258, low = CORN, n = far ? 6 : 16, H = top - low, outer = t => [.353 + .185 * (1 - t) ** 1.9, low + H * t], inside = t => [.340 - .120 * t ** 2.2, top - (H - .012) * t];
    for (const e of [-1, 1]) {
      const out = range(0, 1, n).map(outer), inn = range(0, 1, n).map(inside), ring = [...out, ...inn, [.215, low]].map(([y, z]) => [e * y, z]), a = ring.reduce((s, q, i) => { const r = ring[(i + 1) % ring.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0) > 0 ? ring : [...ring].reverse();
      g.mat(OAK); for (const [x, flip] of [[x1, false], [x0, true]]) g.fill(a, ([y, z]) => [x, y, z], {flip, step: .12});
      g.loft([...out, ...inn].map(([y, z]) => [[x0, e * y, z], [x1, e * y, z]]), {both: true});
      // A raised fillet along both edges of the face, and a small scroll at the tip.
      if (!far) for (const [line, d] of [[out, -1], [inn, 1]]) g.tube(line.map(([y, z]) => [x1 + .002, e * (y + d * .010), z - .004]), .0055, 5);
      g.mat(CARVED); g.at(place(x0 - .004, e * .345, top - .014, 0, {tilt: Math.PI / 2}), () => g.turn([[.0004, 0], [.010, 0], [.011, .004], [.011, .090], [.008, .094], [.0004, .096]], far ? 6 : 12));
    }
    // Pale leaves stand round the disc in the plate: a wreath. Their number and form are inferred.
    const c = 2.213, r = .130, leaves = far ? 10 : 26; g.mat(CARVED);
    for (let i = 0; i < leaves; i++) { const q = (i + .5) / leaves * 2 * Math.PI; if (c + r * Math.cos(q) < low + .012) continue; /* those would lie in the top board */ const w = far ? .040 : .018, l = i % 2 ? .034 : .030, s = 0; g.loft(range(0, 1, far ? 2 : 4).map(t => { const R1 = r - .006 + l * t, b = q + s * t * l / r, h = w * Math.sin(Math.PI * (.18 + .80 * t)); return [-1, 0, 1].map(k => [x0 + .046 + .014 * Math.sin(Math.PI * t) * (1 - .7 * Math.abs(k)), R1 * Math.sin(b) + k * h * Math.cos(b), c + R1 * Math.cos(b) - k * h * Math.sin(b)]); }), {both: true}); }
    // The clock: a white dial .26 across in a brass ring, down on the cornice. Its works hang on the
    // ship's circuit; the hands stand at rest in the model, and the page sets them.
    g.at(place(x0, 0, c, 0, {tilt: Math.PI / 2}), () => { const m = far ? 16 : 32; g.mat('store/brass-lacquered'); g.turn([[.0004, 0], [r - .006, 0], [r + .002, .012], [r + .002, .078], [r - .004, .086], [r - .012, .084], [r - .014, .076]], m); });
    // Its back, seen from the desk: an iron pan let into the case, four screws and the cover of its two terminals. Inferred.
    if (!far) {
      g.mat('store/black-paint-cast'); g.at(place(x0, 0, c, Math.PI, {tilt: Math.PI / 2}), () => { g.turn([[r + .003, .001], [r + .001, .008], [r - .013, .008], [r - .015, .0045]], 20); }); g.fill(range(0, 2 * Math.PI, 20).slice(0, -1).map(t => [(r - .015) * Math.cos(t), (r - .015) * Math.sin(t)]), ([y, z]) => [x0 - .0045, y, c + z], {flip: true, step: .12});
      g.box([x0 - .020, -.030, c - .088], [x0 - .004, .030, c - .050], {bevel: 0}); g.mat('store/nickel-plate');
      for (const [y, z, d] of [[-.070, .070, .0045], [.070, .070, .0045], [-.070, -.070, .0045], [.070, -.070, .0045], [-.021, -.069, .020], [.021, -.069, .020]]) g.at(place(x0 - d, y, c + z, Math.PI, {tilt: Math.PI / 2}), () => g.turn([[.0050, 0], [.0004, .0024]], 6));
    }
    const X = x0 + .077, dial = r - .013;
    g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, 0, c], flip: false}, () => {
      g.mat('store/enamelled-iron'); face(g, dial, X, {n: far ? 16 : 40, rings: far ? 1 : 3}); g.mat('store/ink-black');
      for (let i = 0; i < 60; i += far ? 5 : 1) tick(g, i * 6, dial * (i % 5 ? .92 : .87), dial * .96, i % 5 ? .0009 : .0026, X + .0006);
      if (!far) ROMAN.forEach((t, i) => { const a = i / 6 * Math.PI, h = .020; line(g, t, dial * .73 * Math.sin(a), dial * .73 * Math.cos(a) - h / 2, h, X + .0006, {weight: .13, gap: .2}); });
    });
    // The hands are prop/clock-hands, set at the joint `dial`: they move, and these doors are hinged by hand.
  },
};
