// Movable things in the smoking room. Each is drawn on the floor about its
// own middle, facing +x. Forms from Fig. 82; sizes from Fig. 83 and Fig. 82.
import {place, mix} from './core.mjs';

const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);

// Tub chair or settee: one padded wrap that is high behind and sweeps down
// into the arms. `n` squares the plan for a settee.
export function tub(g, {w = .72, d = .74, hb = 1.0, ha = .66, seat = .42, n = 2.4, sweep = 1.5, legs = 2} = {}) {
  const N = 34, half = N / 2, R = d * .52, front = d / 2 - .03;
  const plan = i => {
    const t = (i - half) / half, q = t * 1.42;                    // quarter turn, then a straight arm
    if (Math.abs(q) <= 1) { const a = q * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), k = 2 / n; return [-d / 2 + R - R * Math.sign(c) * Math.abs(c) ** k, w / 2 * Math.sign(s) * Math.abs(s) ** k]; }
    return [mix(-d / 2 + R, front, (Math.abs(q) - 1) / .42), w / 2 * Math.sign(q)];
  };
  const P = range(0, N, N).map(plan), out = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const head = P.map((_, i) => { const t = Math.abs(i - half) / half; return ha + (hb - ha) * Math.cos(Math.min(1, t * 1.06) * Math.PI / 2) ** sweep; });
  const foot = .19, lean = (i, z) => .085 * Math.max(0, z - seat) / .5 * (1 - .75 * (Math.abs(i - half) / half) ** 3);
  const wrap = (off, z0, rows) => range(0, 1, rows).map(t => P.map((p, i) => { const z = mix(z0, head[i], t), o = off * (1 - .25 * t) + lean(i, z); return [p[0] + out[i][0] * o, p[1] + out[i][1] * o, z]; }));
  g.mat('smokeCloth');
  // travel along the wrap runs from starboard to port, outside on its right
  g.loft(wrap(.04, foot, 7), {flip: true});
  const inner = wrap(-.045, seat - .04, 7).map((r, j, all) => r.map((p, i) => { const t = j / (all.length - 1), pad = .022 * Math.sin(Math.PI * t); return [p[0] - out[i][0] * pad, p[1] - out[i][1] * pad, p[2]]; }));
  g.loft(inner);
  const top = P.map((p, i) => { const o = lean(i, head[i]); return [p[0] + out[i][0] * o, p[1] + out[i][1] * o, head[i]]; });
  g.tube(top, .042, 9);
  // Arm fronts: padded rolls down to the rail.
  for (const i of [0, N]) {
    const p = top[i], b = P[i];
    g.tube(range(0, 1, 7).map(t => [mix(p[0], b[0] + .005, t) + .018 * Math.sin(t * Math.PI), mix(p[1], b[1], t), mix(p[2], foot, t)]), .043, 9, {caps: true});
  }
  // Seat: a crowned cushion on a covered rail.
  const lip = 8, U = P.map((p, i) => [p[0] - out[i][0] * .05, p[1] - out[i][1] * .05]);
  const bow = range(1, lip - 1, lip - 2).map(k => { const y = mix(w / 2 - .05, -w / 2 + .05, k / lip); return [front + .03 * Math.sin(k / lip * Math.PI), y]; });
  const ring = [...U, ...bow], c = [ring.reduce((s, p) => s + p[0], 0) / ring.length, 0];
  const at = (k, z) => ring.map(p => [mix(c[0], p[0], k), mix(c[1], p[1], k), z]);
  g.loft([at(.985, seat - .1), at(1, seat - .07), at(1, seat - .03), at(.97, seat), at(.86, seat + .025), at(.6, seat + .045), at(.3, seat + .053), at(.01, seat + .055)], {closeU: true, flip: true});
  g.loft([at(.985, foot), at(.985, seat - .1)], {closeU: true, flip: true, creaseCol: [U.length - 1]});
  g.mat('mahoganyDark');
  g.loft([at(.96, foot - .022), at(1.02, foot - .022), at(1.02, foot + .004), at(.98, foot + .006)], {closeU: true, flip: true, creaseRow: [1, 2]});
  // Bright nails along the outside edge.
  g.mat('brass');
  const nail = p => { const r = .0045; g.at(place(...p), () => g.turn([[r, -r], [r, r]].concat([[0, r * 1.6]]), 5, {crease: 90})); };
  for (let i = 0; i < N; i++) for (const t of w > 1 ? [0, .33, .66] : [0, .5]) {
    const a = i + t, i0 = Math.floor(a), f = a - i0, q = [0, 1].map(k => mix(P[i0][k] + out[i0][k] * (.047 + lean(i0, head[i0])), P[i0 + 1][k] + out[i0 + 1][k] * (.047 + lean(i0 + 1, head[i0 + 1])), f));
    nail([q[0], q[1], mix(head[i0], head[i0 + 1], f) - .05]);
    nail([mix(P[i0][0], P[i0 + 1][0], f) + mix(out[i0][0], out[i0 + 1][0], f) * .045, mix(P[i0][1], P[i0 + 1][1], f) + mix(out[i0][1], out[i0 + 1][1], f) * .045, foot + .02]);
  }
  // Short cabriole legs in front, raked square ones behind.
  g.mat('mahoganyDark');
  for (const s of [-1, 1]) {
    g.tube([[front - .05, s * (w / 2 - .06), foot], [front - .02, s * (w / 2 - .04), foot - .05], [front - .03, s * (w / 2 - .05), .07], [front - .01, s * (w / 2 - .035), .022], [front + .005, s * (w / 2 - .025), .004]], t => t < .3 ? .031 : t < .7 ? .017 : .021, 8, {caps: true});
    g.tube([[-d / 2 + .13, s * (w / 2 - .14), foot], [-d / 2 + .07, s * (w / 2 - .11), .1], [-d / 2 + .02, s * (w / 2 - .09), 0]], t => mix(.027, .017, t), 4);
  }
  if (legs > 2) for (const x of [front - .03, -d / 2 + .08]) g.tube([[x, 0, foot], [x, 0, 0]], t => mix(.025, .018, t), 7);
}

const edge = [[0, 0], [.012, .002], [.02, .012], [.02, .024], [.008, .034], [-.012, .034], [-.012, .028], [-.02, .028]];

// Table on a clustered pedestal with three round feet.
export function table(g, {w = .7, l = .7, round = 0, h = .73, laid = null} = {}) {
  const ring = round ? range(0, 31, 31).map(i => [round / 2 * Math.cos(i / 32 * 6.28319), round / 2 * Math.sin(i / 32 * 6.28319)]) : [[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]];
  g.mat('mahogany');
  g.mould(edge.map(([o, u]) => [o, u + h - .034]), ring.map(p => [...p, 0]), {closed: true});
  g.fill(ring.map(([x, y]) => [x * .98, y * .98]), ([x, y]) => [x, y, h - .034], {step: .25, flip: true});
  g.mat('leather');
  g.fill(ring.map(([x, y]) => [x * .975, y * .975]), ([x, y]) => [x, y, h - .0068], {step: .2}); // tucked under the rim
  g.mat('mahoganyDark');
  const s = round || Math.min(w, l);
  if (l > w * 1.4) {
    // Long table on two turned ends and a stretcher.
    for (const k of [-1, 1]) { g.box([k * l * .34 - .03, -w * .4, 0], [k * l * .34 + .03, w * .4, .05], {bevel: .012}); g.at(place(k * l * .34, 0, .05), () => g.turn([[.05, 0], [.03, .05], [.026, h * .3], [.045, h * .45], [.028, h * .6], [.05, h - .1]], 12)); g.box([k * l * .34 - .025, -w * .38, h - .07], [k * l * .34 + .025, w * .38, h - .034], {bevel: .008}); }
    g.box([-l * .34, -.02, .13], [l * .34, .02, .17], {bevel: .008});
  } else {
    for (let i = 0; i < 3; i++) {
      const q = i * 2.0944 + .5, c = Math.cos(q), n = Math.sin(q);
      g.tube([[c * .15, n * .15, h - .04], [c * .09, n * .09, h - .14], [c * .035, n * .035, h * .55], [c * .03, n * .03, .22], [c * .07, n * .07, .1], [c * s * .3, n * s * .3, .05]], .019, 8);
      g.at(place(c * s * .3, n * s * .3, 0), () => g.turn([[.085, .02], [.095, .03], [.095, .042], [.08, .05], [0, .05]], 16));
      g.at(place(c * s * .3, n * s * .3, 0), () => g.turn([[.03, 0], [.034, .02]], 8));
    }
    g.turn([[.05, .26], [.062, .28], [.05, .3]], 12);
  }
  if (laid) g.at(place(0, 0, h), () => laid(g));
}

// Coffee service and cigar box, as on the near table in Fig. 82.
export function service(g) {
  g.at(place(.08, -.12, 0), () => {
    g.mat('silver');
    g.turn([[0, .004], [.15, .006], [.165, .016], [.178, .018], [.172, .010], [.15, 0]].reverse(), 28);
    for (const [x, y, k] of [[-.02, .02, 1], [.035, -.05, .86]]) g.at(place(x, y, .008, 1.1), () => {
      g.mat('silver');
      g.turn([[.032, 0], [.036, .01], [.03, .03], [.026, .12], [.021, .16], [.024, .165], [.013, .185], [.004, .19], [.006, .2], [0, .205]].map(([r, z]) => [r * k * 1.1, z * k]), 16);
      g.tube(range(0, 1, 8).map(t => [-.026 * k - .035 * k * Math.sin(t * Math.PI), 0, (.05 + .1 * t) * k]), .004, 6);
      g.tube([[.026 * k, 0, .06 * k], [.05 * k, 0, .1 * k], [.058 * k, 0, .15 * k]], t => .008 - .004 * t, 6);
    });
    g.mat('china');
    for (const [x, y] of [[-.09, -.05], [-.08, .07], [.09, .05]]) g.at(place(x, y, .008), () => { g.turn([[.012, .004], [.045, .008], [.047, .011], [.02, .010]], 14); g.turn([[.014, .01], [.026, .022], [.03, .042], [.028, .042], [.02, .02], [0, .016]], 12); });
  });
  g.mat('book');
  g.at(place(-.12, .16, 0, .35), () => { g.box([-.09, -.065, 0], [.09, .065, .028], {bevel: .004}); g.box([-.085, -.062, .03], [.085, .062, .062], {bevel: .004}); });
}
export function glasses(g) {
  g.mat('silver');
  g.turn([[.13, 0], [.145, .01], [.135, .012], [0, .004]], 24);
  g.mat('china');
  g.at(place(.03, .02, .006), () => g.turn([[.03, 0], [.05, .02], [.054, .05], [.05, .05], [.03, .012], [0, .01]], 16));
  g.mat('book');
  g.at(place(-.22, -.14, 0, -.3), () => g.box([-.07, -.05, 0], [.07, .05, .045], {bevel: .004}));
}

// Electrolier of the smoking room, close to the ceiling: a pierced rose, a scrolled stem and arms that
// rise a little and turn down into cut-glass shades like acorns. Origin at the ceiling. `foot` is how
// far the shades on the arms hang down, `mid` the one under the stem; without it the stem ends in a drop.
export function electrolier(g, {arms = 8, r = .33, foot = .40, mid = .53, rose = .125, glass = [.0575, .17]} = {}) {
  const [R, H] = glass, shade = (x, z) => g.at(place(x, 0, z), () => {
    g.mat('bronze'); g.turn([[R * .72, H * .93], [R * .80, H * .99], [R * .52, H * 1.05], [R * .22, H * 1.12], [.006, H * 1.2]], 10);
    g.mat('shade'); g.turn([[0, 0], [R * .36, H * .035], [R * .70, H * .17], [R * .93, H * .40], [R, H * .64], [R * .93, H * .85], [R * .74, H * .95]], 12);
  });
  const top = foot - H * 1.2, stem = mid ? mid - H * 1.12 : top + H * 1.35;
  g.mat('bronze');
  g.turn([[rose * .34, -.075], [rose * .62, -.062], [rose * .74, -.040], [rose * .95, -.034], [rose, -.012], [rose * .98, 0]], 18);
  g.turn([[.004, -stem], [.013, -stem + .02], [.009, -stem + .045], [.022, -stem * .72], [.030, -stem * .60], [.016, -stem * .48], [.026, -stem * .36], [.040, -.085], [.040, -.06]], 10);
  // Leaves in the round about the stem, which make it look pierced from below.
  for (let i = 0; i < 6; i++) g.at(place(0, 0, 0, i * 1.0472 + .3), () => g.tube(range(0, 1, 7).map(t => [.026 + rose * .42 * Math.sin(t * 3.1), 0, -.055 - (stem - .10) * .8 * t]), .006, 4));
  for (let i = 0; i < arms; i++) g.at(place(0, 0, 0, i / arms * 6.28319), () => {
    const z0 = -stem * .52, up = -Math.max(.055, top - H * .42);
    g.mat('bronze');
    g.tube([[.02, 0, z0], [r * .25, 0, z0 - .018], [r * .48, 0, mix(z0, up, .55)], [r * .72, 0, up], [r * .90, 0, up - .010], [r * .99, 0, mix(up, -top, .45)], [r, 0, -top]], .0075, 5);
    g.tube(range(0, 1, 9).map(t => { const a = 1.2 + t * 6.6, k = r * .13 * (1 - .8 * t); return [r * .55 + k * Math.cos(a), 0, mix(z0, up, .45) - r * .10 + k * Math.sin(a)]; }), .005, 4);
    shade(r, -foot);
  });
  if (mid) shade(0, -mid);
}
