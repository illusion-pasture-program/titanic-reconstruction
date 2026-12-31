// A steering wheel of eight spokes, its axis along x, drawn round `o`. `R` over the handles.
// Proportions: Sketch 66 (rim .69 of R outside) and the photograph Fig. 490. `lined`: brass rings
// on both faces of the rim and brass on the spokes, as Olympic's outside wheel has them
// (Commons, Navigation Bridge of the Olympic; sale of 1935).
import {place, TAU, BRASS, TEAK, NUT, lathe, ringOf} from './shapes.mjs';

export function handWheel(g, o, R, {lined = false, far = false, wood = TEAK, facing = 1} = {}) {
  const r1 = R * .69, r0 = R * .575, t = .026, n = far ? 24 : 64, N = 8;
  g.at(place(...o), () => {
    // Rim: felloes with broken edges, a moulding on either face.
    const e = .005, out = far ? [[r0, -t], [r1, -t], [r1, t], [r0, t]] : [[r0, -t + e], [r0 + e, -t], [r1 - e, -t], [r1, -t + e], [r1, t - e], [r1 - e, t], [r0 + e, t], [r0, t - e]];
    g.mat(wood); g.loft([...out, out[0]].map(([r, x]) => ringOf(n, r).map(([y, z]) => [x, y, z])), {closeU: true, creaseRow: [...out.keys(), out.length]});
    const m = (r0 + r1) / 2, w = lined ? .017 : .006; // the inside wheel has only an inlaid line of brass
    g.mat(BRASS); for (const s of [-1, 1]) lathe(g, [s * t, 0, 0], [s, 0, 0], far ? [[m + w, .0016], [m - w, .0016]] : [[m + w, -.0004], [m + w - .001, .0016], [m - w + .001, .0016], [m - w, -.0004]], n);
    if (!far && lined) for (const s of [-1, 1]) for (const [y, z] of ringOf(16, m, .2)) lathe(g, [s * (t + .0014), y, z], [s, 0, 0], [[.0042, 0], [.003, .0012], [0, .0014]], 8);
    if (lined) { g.mat(BRASS); g.loft([-t + .008, t - .008].map(x => ringOf(n, r1 + .0012).map(([y, z]) => [x, y, z])), {closeU: true, flip: false}); }
    // Nave of wood between two brass plates.
    g.mat(wood); lathe(g, [0, 0, 0], [1, 0, 0], [[.030, -.034], [R * .155, -.034], [R * .165, -.028], [R * .165, .028], [R * .155, .034], [.030, .034]], far ? 16 : 36);
    g.mat(BRASS); for (const s of [-1, 1]) { lathe(g, [s * .034, 0, 0], [s, 0, 0], far ? [[R * .135, .005], [.034, .0055], [.034, .023], [0, .023]] : [[R * .135, -.001], [R * .135, .004], [R * .125, .0055], [.034, .0055], [.034, .020], [.030, .023], [0, .023]], far ? 10 : 32); if (!far) for (const [y, z] of ringOf(8, R * .108, TAU / 16)) lathe(g, [s * .0395, y, z], [s, 0, 0], [[.005, -.001], [.004, .002], [0, .003]], 8); }
    if (!far) { g.mat(NUT); lathe(g, [facing * .056, 0, 0], [facing, 0, 0], [[.015, 0], [.015, .010], [.012, .013], [.008, .013], [.008, .018], [0, .018]], 6); }
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU, d = [0, Math.sin(a), Math.cos(a)], L = r0 - R * .16, b = R * .155;
      if (far) { g.mat(wood); lathe(g, [0, 0, 0], d, [[.016, b], [.012, b + L * .3], [.016, r0 + .002]], 5); lathe(g, [0, 0, 0], d, [[.012, r1 - .001], [.018, r1 + (R - r1) * .5], [.007, R - .002], [0, R]], 6); continue; }
      g.mat(wood); lathe(g, [0, 0, 0], d, [[.017, b], [.017, b + L * .10], [.013, b + L * .13], [.018, b + L * .16], [.013, b + L * .19], [.011, b + L * .30], [.017, b + L * .55], [.013, b + L * .78], [.018, b + L * .82], [.013, b + L * .86], [.017, b + L * .90], [.017, r0 + .002]], far ? 6 : 14);
      if (lined && !far) { g.mat(BRASS); for (const q of [.13, .82]) lathe(g, [0, 0, 0], d, [[.0150, b + L * q], [.0195, b + L * q + .003], [.0195, b + L * q + .012], [.0150, b + L * q + .015]], 14); }
      // The handle outside the rim, as a fist takes it; that of the upright spoke has rings cut in it, to be felt in the dark: inferred.
      const h = R - r1; g.mat(lined ? BRASS : wood); lathe(g, [0, 0, 0], d, [[.017, r1 - .001], [.017, r1 + .006], [.012, r1 + .009]], far ? 6 : 14);
      g.mat(wood); lathe(g, [0, 0, 0], d, [[.0115, r1 + .008], [.0115, r1 + h * .14], [.016, r1 + h * .30], [.0185, r1 + h * .52], ...(i ? [] : [[.0165, r1 + h * .54], [.0185, r1 + h * .56], [.0165, r1 + h * .60], [.0185, r1 + h * .62]]), [.0165, r1 + h * .78], [.013, r1 + h * .92], [.007, R - .002], [0, R]], far ? 7 : 16);
    }
  });
}
