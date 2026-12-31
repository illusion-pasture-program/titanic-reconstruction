// Change-over board of the wheelhouse: six knife switches that put the lamps she was conned by on the
// ship's mains or on the emergency circuit.
//
// Told (British report): change-over switches on the bridge for the mast, side and stern lights, the lamps
// of wheelhouse and chart room, the telegraphs and the Morse lamps, so that they could burn from the emergency sets. No tell-tale lamps are
// told of, none are drawn. The form is inferred from boards of the time: enamelled slate in an iron
// frame, copper knives between two pairs of jaws, a bar of ebonite to each pair, porcelain fuses.
// All stand on the mains: nobody tells that they were thrown over. Page: crew/props/bridge-instruments.md.
import {BRASS, DIAL, INK, IRON, lathe} from '../bridge/shapes.mjs';
import {LEAD, screw} from '../bridge/instruments.mjs';
import {line, plate} from './_engine-letters.mjs';

const PI = Math.PI, OUT = [1, 0, 0], RIGHT = [0, 1, 0], COPPER = 'store/copper-polished', X = .040, W = .230, H = .210; // face of the slate, half breadth and half height
const SIX = [['MAST', 'LIGHT'], ['SIDE', 'LIGHTS'], ['STERN', 'LIGHT'], ['BRIDGE', 'ROOMS'], ['TELE', 'GRAPHS'], ['MORSE', 'LAMPS']], Y = i => (i - 2.5) * .070, PIV = .020, ARM = .058, HIGH = .024, SWING = 124; // of a knife: height of its hinge, length, stand over the slate, degrees from jaw to jaw
export default {
  name: 'bridge-lights-board', label: 'Change-over switches of the navigation lights', evidence: 'British report: change-over switches for mast, side and stern lights, telegraphs and Morse lamps', status: 'inferred', ship: 'Titanic', note: 'What it switched is documented, its form inferred', mount: 'wall', up: 1.5, budget: 16000, wear: 1, material: 'store/slate-black',
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 4, budget: 1700}}, joints: {supply: [.020, .215, H + .012], lights: [.020, -.150, -H - .012]}, look: [X, 0, 0],
  moving: Object.fromEntries(SIX.map((_, i) => ['switch-' + (i + 1), {how: 'turn', at: [X + HIGH, Y(i), PIV], axis: RIGHT, from: 0, to: SWING, rest: 0}])),
  draw(g, p) {
    const far = p.with.form === 'far', n = v => far ? 6 : v; g.step = .3;
    g.mat(IRON); g.box([0, -W - .012, -H - .012], [X - .014, W + .012, H + .012], {bevel: far ? 0 : .002}); for (const s of [-1, 1]) { g.box([X - .016, s > 0 ? W : -W - .012, -H - .012], [X + .008, s > 0 ? W + .012 : -W, H + .012], {bevel: far ? 0 : .002}); g.box([X - .016, -W, s > 0 ? H : -H - .012], [X + .008, W, s > 0 ? H + .012 : -H], {bevel: far ? 0 : .002}); }
    g.mat('store/slate-black'); g.box([X - .014, -W, -H], [X, W, H], {step: .3}); if (!far) for (const y of [-1, 1]) for (const z of [-1, 1]) screw(g, X, y * (W - .014), z * (H - .014), .0065, 40 * y + 20 * z);
    // Bars along the top and the foot bring the two currents to the outer jaws.
    const zt = PIV + ARM * Math.sin(62 * PI / 180), zf = PIV - ARM * Math.sin(62 * PI / 180), jaw = X + HIGH - ARM * Math.cos(62 * PI / 180); g.mat(COPPER); for (const z of [zt + .026, zf - .026]) for (const e of [0, 1]) g.box([X, -.205, z + (z > 0 ? 1 : -1) * e * .012 - .004], [X + .004, .205, z + (z > 0 ? 1 : -1) * e * .012 + .004], {bevel: far ? 0 : .0006, step: .5});
    if (!far) { plate(g, 'x', 0, H - .021, .0095, X, {lines: ['NAVIGATION LIGHTS'], wide: .190}); for (const [t, z] of [['SHIPS CIRCUIT', zt + .056], ['EMERGENCY CIRCUIT', zf - .054]]) { g.mat(DIAL); line(g, t, 0, z - .0035, .0075, X + .0005, {weight: .15, gap: .4}); } }
    SIX.forEach(([a, b], i) => {
      const y = Y(i);
      for (const e of [-1, 1]) {
        const q = y + e * .011; g.mat(COPPER);
        for (const [z, s] of [[zt, 1], [zf, -1]]) { for (const k of [-1, 1]) g.box([X + .003, q + k * .0026 - .0009, z - .0065], [jaw + .012, q + k * .0026 + .0009, z + .0065], {bevel: 0, step: 1}); if (!far) { g.box([X, q - .005, z - .007], [X + .004, q + .005, z + .007], {bevel: 0, step: 1}); const strap = (a, b, x0, x1) => g.box([X + x0, q - .003, Math.min(z + s * a, z + s * b)], [X + x1, q + .003, Math.max(z + s * a, z + s * b)], {bevel: 0, step: 1});
          if (e < 0) strap(.007, .026, 0, .003); else { strap(.007, .042, .0075, .0095); strap(.007, .011, 0, .0076); strap(.034, .042, .0035, .0076); } } } // jaws, each with its foot; one pole is strapped to the near bar, the other passes over it to the far one
        for (const k of [-1, 1]) g.box([X, q + k * .0030 - .0010, PIV - .0065], [X + HIGH + .006, q + k * .0030 + .0010, PIV + .0065], {bevel: 0, step: 1}); if (!far) { g.mat(BRASS); lathe(g, [X + HIGH, q - .0055, PIV], RIGHT, [[0, 0], [.0038, 0], [.0038, .0018], [.0018, .0018], [.0018, .0092], [.0038, .0092], [.0038, .011], [0, .011]], 12); } }
      // Below it a porcelain fuse to each lamp, and its name.
      const zq = zf - .082; g.mat('store/porcelain'); g.box([X, y - .013, zq - .020], [X + .016, y + .013, zq + .020], {bevel: far ? 0 : .003}); if (!far) { g.mat(BRASS); for (const s of [-1, 1]) { lathe(g, [X + .016, y, zq + s * .013], OUT, [[.0050, -.001], [.0050, .003], [.0038, .0042], [0, .0045]], 14); } g.mat(DIAL); g.box([X, y - .029, zt + .068], [X + .0015, y + .029, zt + .092], {skip: '-x', step: 1}); g.mat(INK); line(g, a, y, zt + .0815, .0072, X + .0019, {weight: .16, gap: .26}); line(g, b, y, zt + .0715, .0072, X + .0019, {weight: .16, gap: .26}); }
      // The knives, drawn in the upper jaws.
      p.move('switch-' + (i + 1), () => { const t = 62 * PI / 180, d = [-Math.cos(t), 0, Math.sin(t)], o = [X + HIGH, y, PIV], at = (s, e, h = 0) => [o[0] + d[0] * s + d[2] * h, y + e, o[2] + d[2] * s - d[0] * h]; g.mat(COPPER); const F = {X: d, Y: RIGHT, Z: [-d[2], 0, d[0]], o, flip: false}; for (const e of [-1, 1]) g.at(F, () => g.box([-.006, e * .011 - .0015, -.0050], [ARM + .004, e * .011 + .0015, .0050], {bevel: 0, step: 1})); g.mat('store/ebonised'); g.at(F, () => g.box([ARM * .60, -.0150, -.0100], [ARM * .60 + .009, .0150, -.0045], {bevel: far ? 0 : .001})); const h = at(ARM * .60 + .0045, 0, .0095); lathe(g, h, [d[2], 0, -d[0]], far ? [[.005, 0], [.007, .024], [0, .030]] : [[.0040, 0], [.0040, .004], [.0052, .010], [.0068, .020], [.0066, .027], [.0040, .0315], [0, .0325]], n(18)); });
    });
    // The two cables: the supply in at the top, the lamps' own out at the foot.
    g.mat(BRASS); for (const [y, s] of [[.215, 1], [-.150, -1]]) lathe(g, [.020, y, s * (H + .010)], [0, 0, s], [[.0170, -.002], [.0170, .010], [.0145, .013], [.0105, .016]], far ? 6 : 24); g.mat(LEAD); for (const [y, s] of [[.215, 1], [-.150, -1]]) g.tube([[.020, y, s * (H + .012)], [.020, y, s * (H + .030)]], .0095, far ? 4 : 10);  },
};
