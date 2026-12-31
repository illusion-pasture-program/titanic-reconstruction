// The two Sirocco fans of a boiler room: Davidson & Co., Belfast, with motors of W. H. Allen.
// Twelve in six fan rooms on F: eight of 55 in, two of 50, two of 40 (Shipbuilder 1911, p0240).
//
// The object is the pair, for they are one machine in the photograph: mirror images on parallel
// shafts, blowing down side by side at the middle line into the two trunks under the deck, with a
// flap between them. When one fan stands, the flap shuts its mouth and the other feeds both trunks.
//
// x along the shafts, motors at +x; y to port and starboard of the middle line; z 0 on the deck.
// Sizes. Plate VI shows them from the side and Fig. 44 from ahead, both to scale, for boiler
// rooms 1 (small) and 2 (55 in). The outline of the scroll there is a circle, c and R; s is the shaft.
import {place, mix, unit, cross, sub} from '../core.mjs';
import {sheet} from '../sheets.mjs';
import {works} from '../works.mjs';

// Fig. 49: the end plates, covers and joint bars far darker than the motor's foot, which faces the same way; the wrapper as pale as the motor.
const TAU = Math.PI * 2, PLATE = 'store/grey-paint', SIDE = 'store/engine-bed-paint', CAST = 'store/grey-paint-cast', BED = 'store/engine-bed-paint', DIRTY = 'store/engine-bed-foot', DUST = 'store/coal-dust', WORN = 'store/steel-worn', DARK = 'store/black-paint', STEEL = 'store/steel-forged', OIL = 'store/iron-oily', BRASS = 'store/brass-polished';
const BIG = {half: .5735, c: [1.53, .86], R: 1.47, s: [1.80, .935], cover: .72, eye: .60, out: 1.15, wheel: .6985, m: 1, bed: .18};
export const SIZES = {
  55: BIG,
  50: {...Object.fromEntries(Object.entries(BIG).map(([k, v]) => [k, Array.isArray(v) ? v.map(q => q * .909) : v * .909])), m: .93, bed: .17},
  40: {half: .42, c: [1.14, .855], R: 1.13, s: [1.35, .86], cover: .62, eye: .45, out: .81, wheel: .508, m: .85, bed: .16},
};
// How they ran that night. Ranger was told about a quarter of an hour after the blow to stop all
// fans, those of the stokeholds first, and went from room to room (British inquiry, 4008 to 4033).
// `stop`: seconds after 23:40. Turns a minute, the order of the rooms and the time to run down: inferred.
export const TURNS = 300, FIRST = 900, EACH = 110, RUN_DOWN = 45;
const log = (stop, rpm) => [[0, rpm], [stop, rpm], [stop + RUN_DOWN, 0], [stop + RUN_DOWN + 1, 0]];
const FORM = {
  near: {arc: 44, round: 36, small: 6, bolts: 1, blades: 64, bevel: .005},
  plain: {arc: 28, round: 20, small: 6, bolts: 0, blades: 24, bevel: 0},
  far: {arc: 14, round: 10, small: 4, bolts: 0, blades: 0, bevel: 0},
};
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => mix(a, b, i / n));
const lie = (x, y, z) => place(x, y, z, 0, {tilt: Math.PI / 2}); // what is turned upright lies along +x
const SPINDLE = P => [0, P.c[1] + .09];

export default {
  name: 'stokehold-fans', label: 'Pair of Sirocco fans for a boiler room',
  evidence: 'The Shipbuilder 1911: Fig. 49 (photograph of a pair) for form; Plate VI and Fig. 44, to scale, for size and place; p. 49 for number, diameters and makers', status: 'sister', ship: 'Olympic',
  note: 'Not seen, so inferred: the side by which they draw, its bearing and guard, the wheel, the flap inside, the colour of the paint. The 50 in pair is the 55 in one made smaller',
  mount: 'floor', budget: 16000, wear: 3, material: PLATE,
  options: {form: 'plain', size: 55, stop: FIRST},
  forms: {near: {with: {form: 'near'}, at: 6, budget: 48000} /* from the middle of a pair 6 m broad: whoever is in the room */, far: {with: {form: 'far'}, at: 22, budget: 1500}},
  look: [.4, 0, 1.1],
  // Of the 55 in pair (the network's list has those of the others): mouth over the deck, eye, gland of the motor's box.
  joints: {'out/p': [0, .581, 0], 'out/s': [0, -.581, 0], 'in/p': [-.655, 1.80, .935], 'in/s': [-.655, -1.80, .935], 'el/p': [1.144, 1.205, .725], 'el/s': [1.144, -1.205, .725]},
  works: ({size, stop}) => { const P = SIZES[size], one = (part, t) => ({part, unit: 'turns', from: 0, to: 1, rest: 0, secs: 60 / TURNS, runs: TURNS, log: log(t, TURNS), by: 'its motor of W. H. Allen'});
    return works({parts: {port: {turn: [1, 0, 0], at: [0, P.s[0], P.s[1]]}, starboard: {turn: [-1, 0, 0], at: [0, -P.s[0], P.s[1]]}, flap: {turn: [1, 0, 0], at: [0, ...SPINDLE(P)]}},
      driver: one('port', stop), drives: {starboard: one('starboard', stop + EACH / 2), flap: {part: 'flap', unit: 'degrees', from: -52, to: 52, rest: 0, secs: 4, by: 'hand, by the lever between the fans'}}}); },
  photos: [{file: '../cleanTitanic2/evidence/magazine/figures/p0241_fig_49.jpg', note: 'A pair in the shop, 1911', light: 'day',
    // Bearing, crown of the casing, foot, corners of the bed; the same of the other fan; spindle and foot of the joint between.
    points: [[1.957, 1.80, .965, 1314, 1127], [.58, 1.53, 2.31, 1748, 372], [.58, 2.98, .18, 2347, 1473], [1.50, 2.54, 0, 1858, 1668], [1.50, 1.06, 0, 1167, 1579], [.753, 2.54, .18, 2038, 1525], [.753, 3.06, .18, 2267, 1546], [-.653, 3.06, .18, 2646, 1424],
      [1.957, -1.80, .965, 120, 1073], [.58, -1.53, 2.31, 690, 477], [1.50, -1.06, 0, 489, 1489], [1.50, -2.54, 0, 95, 1432], [.67, 0, .95, 1106, 1066], [.58, 0, 0, 1130, 1467]]}],

  draw(g, p) {
    const F = FORM[p.with.form] ?? FORM.plain, near = F === FORM.near, far = F === FORM.far, P = SIZES[p.with.size] ?? BIG, {half: H, c: [cy, cz], R, s: [sy, sz], cover, eye, out, wheel, m, bed} = P, T = .007, LIP = cy - R;
    // A bolt head or rivet at `at`, standing out along `to`.
    const bolt = (at, to, r = .011) => { if (!F.bolts) return; const Z = unit(to), X = unit(cross(Math.abs(Z[2]) > .9 ? [1, 0, 0] : [0, 0, 1], Z)); g.at({X, Y: cross(Z, X), Z, o: at, flip: false}, () => g.turn([[r, 0], [r * .92, r * .45], [.0004, r * .65]], 6)); };
    const nut = (at, to, r = .018) => { if (far) return; const Z = unit(to), X = unit(cross(Math.abs(Z[2]) > .9 ? [1, 0, 0] : [0, 0, 1], Z)); g.at({X, Y: cross(Z, X), Z, o: at, flip: false}, () => g.turn(!near ? [[r, 0], [r, r], [.0004, r * 1.2]] : [[r * 1.5, .0005], [r, .004], [r, .004 + r], [.0004, .004 + r * 1.3]], 6)); };
    const circle = (a, r = R) => [cy + r * Math.cos(a), cz + r * Math.sin(a)];
    // Where the wrapper meets the bed on the outer side, and the joint in which the casing parts.
    const foot = -Math.asin((cz - bed) / R), tilt = Math.atan(.57), joint = y => sz + .065 - .57 * (y - sy);
    const cross2 = up => { let a = up ? Math.PI : 0, b = up ? Math.PI / 2 : foot; for (let i = 0; i < 40; i++) { const q = (a + b) / 2, [y, z] = circle(q); if ((z - joint(y) > 0) === up) b = q; else a = q; } return circle((a + b) / 2); };
    const J0 = cross2(true), J1 = [cy + R, joint(cy + R)];

    const fan = () => {
      const arc = range(Math.PI, foot, F.arc).map(a => circle(a)), side = [[LIP, 0], ...arc.filter(([, z], i) => i <= F.arc * Math.PI / (Math.PI - foot) + .001 && z >= cz - .001), [cy + R, bed], [out, bed], [out, 0]];
      const ring = (r, n = F.round) => range(0, TAU, n).slice(0, -1).map(a => [sy + r * Math.cos(a), sz + r * Math.sin(a)]);
      g.mat(SIDE);
      for (const s of [1, -1]) {
        const x = s * (H + T), holes = s < 0 && !far ? [ring(eye)] : [], put = (at, n) => sheet(g, side, {holes, lift: ([y, z]) => [at, y, z], normal: () => [n, 0, 0], flip: n < 0, uv: q => q, step: 2});
        put(x, s); if (!far && s < 0) put(s * H, -s);
        // The edge of the plate, which stands .02 beyond the wrapper: there it is flanged and riveted.
        g.loft([[x - s * T, 0], [x, 0]].map(([q]) => side.map(([y, z]) => [q, y, z])), {closeU: true, flip: s > 0, creaseCol: side.map((_, i) => i).filter(i => i < 2 || i > side.length - 5)});
        if (far) continue;
        // The joint: two angle bars back to back, from the wrapper at the inner side to the outer foot.
        const L = Math.hypot(J1[0] - J0[0], J1[1] - J0[1]), at = [(J0[0] + J1[0]) / 2, (J0[1] + J1[1]) / 2], d = [0, Math.cos(tilt), -Math.sin(tilt)], n = [0, Math.sin(tilt), Math.cos(tilt)];
        g.at({X: d, Y: cross(n, d), Z: n, o: [x, ...at], flip: false}, () => { const v = cross(n, d)[0] * s; // which way is outward
          const skip = [[-L / 2, -cover * .985], [cover * .985, L / 2]].map(([a, b]) => [a - (0), b]); void skip;
          for (const q of [1, -1]) { g.box([-L / 2, 0, q > 0 ? .0005 : -.0085], [L / 2, v * .062, q > 0 ? .0085 : -.0005]); g.box([-L / 2, 0, q > 0 ? .0085 : -.055], [L / 2, v * .008, q > 0 ? .055 : -.0085]); }
          for (let t = -L / 2 + .06; t < L / 2; t += .11) { if (near) { nut([t, v * .036, .0085], [0, 0, 1], .010); nut([t, v * .036, -.0085], [0, 0, -1], .010); for (const q of [1, -1]) bolt([t + .055, v * .008, q * .034], [0, v, 0], .008); } } });
        // Heads of the rivets round the edge.
        if (near) { const seam = [...arc.filter(([, z]) => z >= cz).map(([y, z]) => { const l = Math.hypot(y - cy, z - cz), k = (l - .03) / l; return [cy + (y - cy) * k, cz + (z - cz) * k]; }), [cy + R - .03, bed + .05]]; let left = .05; for (let i = 1; i < seam.length; i++) { const a = seam[i - 1], b = seam[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; left < l; left += .115) bolt([x, mix(a[0], b[0], left / l), mix(a[1], b[1], left / l)], [s, 0, 0], .010); left -= l; } }
      }
      // The wrapper, and the straight inner side below it, down to the deck.
      // Rows of points in the open: light is kept at the points, and those at the edges lie under the angle bars.
      g.mat(PLATE); const wrap = [[LIP, sz * .98], ...arc.slice(1)], rows = far ? [-H, -H * .6, H * .6, H] : [-H, -H + .07, -H * .3, H * .3, H - .07, H]; const round = [0]; for (let i = 1; i < wrap.length; i++) round.push(round[i - 1] + Math.hypot(wrap[i][0] - wrap[i - 1][0], wrap[i][1] - wrap[i - 1][1]));
      // The paint was brushed the way the plate is bent: marks along the shaft looked like streaks of light.
      g.loft(rows.map(x => wrap.map(([y, z]) => [x, y, z])), {flip: true, uv: (i, j) => [rows[i], round[j]]});
      if (!far) {
        g.loft([-H, H].map(x => wrap.map(([y, z]) => { const l = Math.hypot(y - cy, z - cz), k = (l - .005) / l; return [x, cy + (y - cy) * k, cz + (z - cz) * k]; })));
        // Its foot: an angle bolted to the bed. The bars of the joint go on across it at the top.
        const [fy] = circle(foot); g.box([-H + .01, fy - .004, bed], [H - .01, fy + .075, bed + .01]); g.box([-H + .01, fy - .004, bed + .01], [H - .01, fy + .008, bed + .075]);
        for (let x = -H + .08; x < H; x += .14) { nut([x, fy + .045, bed + .01], [0, 0, 1], .010); bolt([x, fy + .008, bed + .05], [0, 1, 0], .009); }
        for (const [y, z] of [J0]) { const n = unit([0, y - cy, z - cz]), t = [0, -n[2], n[1]]; for (const q of [1, -1]) g.at({X: [1, 0, 0], Y: t, Z: n, o: [0, y, z], flip: false}, () => { g.box([-H, q > 0 ? .0005 : -.0085, -.002], [H, q > 0 ? .0085 : -.0005, .055]); g.box([-H, q > 0 ? .0085 : -.05, -.002], [H, q > 0 ? .05 : -.0085, .007]); if (near) for (let x = -H + .07; x < H; x += .12) nut([x, q * .0085, .033], [0, q, 0], .010); }); }
        // A door in the wrapper over the wheel, by which the inside is cleaned: a plate on four rows of bolts.
        const a0 = Math.PI * .325, a1 = Math.PI * .185, d0 = -.15 * H, d1 = .47 * H, door = range(a0, a1, 6).map(a => circle(a, R + .014)); g.loft([d0, d1].map(x => door.map(([y, z]) => [x, y, z])), {flip: true});
        g.loft([[...door.map(q => [d0, ...q]), ...[...door].reverse().map(q => [d1, ...q])], [...range(a0, a1, 6).map(a => [d0, ...circle(a, R)]), ...range(a1, a0, 6).map(a => [d1, ...circle(a, R)])]], {closeU: true, both: true, creaseCol: [0, 6, 7, 13]});
        if (near) for (const a of range(a0 - .03, a1 + .03, 5)) for (const x of [d0 + .03, d1 - .03]) bolt([x, ...circle(a, R + .014)], [0, Math.cos(a), Math.sin(a)], .014);
        g.mat(SIDE); // The cover on the motor's side, by which the wheel comes out: a ring and, within, a plate in two halves.
        g.at(lie(H + T, sy, sz), () => { g.turn([[cover, 0], [cover, .012], [.10, .012]], F.round); g.turn([[cover * .60, .012], [cover * .60, .019], [.09, .019]], F.round); });
        for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * TAU; nut([H + T + .012, sy + (cover - .045) * Math.cos(a), sz + (cover - .045) * Math.sin(a)], [1, 0, 0], .011); if (near) bolt([H + T + .019, sy + cover * .54 * Math.cos(a), sz + cover * .54 * Math.sin(a)], [1, 0, 0], .010); }
        // The mouth by which it draws, on the other side: a bell, and a guard of wire before it.
        g.at(place(-H - T, sy, sz, Math.PI, {tilt: Math.PI / 2}), () => g.turn([[cover, 0], [cover, .010], [eye + .07, .012], [eye + .065, .060], [eye + .045, .078], [eye + .02, .070], [eye, .03], [eye - .01, -.06]], F.round));
        g.mat(STEEL); { const x = -H - T - .074, r = eye + .045, w = near ? .16 : .24; for (let k = -Math.floor(r / w); k <= r / w; k++) { const v = k * w, l = Math.sqrt(Math.max(0, r * r - v * v)); if (l < .08) continue; if (Math.abs(v) > .085) g.tube([[x, sy + v, sz - l], [x, sy + v, sz + l]], .004, 4); for (const [a, b] of Math.abs(v) > .085 ? [[-l, l]] : [[-l, -.09], [.09, l]]) g.tube([[x - .006, sy + a, sz + v], [x - .006, sy + b, sz + v]], .004, 4); } }
        // The bearing outside the mouth, on a pedestal of its own (Plate VI).
        g.mat(CAST); const bx = -H - .245; { const row = (z, a, b) => [[bx - a, sy - b, z], [bx + a, sy - b, z], [bx + a, sy + b, z], [bx - a, sy + b, z]]; g.loft([row(bed, .15, .25), row(bed + .03, .15, .25), row(bed + .035, .11, .19), row(sz - .13, .085, .12), row(sz - .10, .12, .15), row(sz - .07, .12, .15)], {closeU: true, creaseCol: [0, 1, 2, 3], creaseRow: [1, 2, 4]}); g.fill(row(sz - .07, .12, .15).map(([x, y]) => [x, y]), ([x, y]) => [x, y, sz - .07], {step: 1}); }
        g.at(lie(bx - .115, sy, sz), () => g.turn([[.05, 0], [.082, .004], [.088, .02], [.088, .21], [.082, .226], [.05, .23]], F.small * 2)); g.box([bx - .09, sy - .13, sz - .07], [bx + .09, sy + .13, sz - .005]); g.box([bx - .07, sy - .125, sz + .003], [bx + .07, sy + .125, sz + .035], {bevel: F.bevel});
        for (const x of [-.045, .045]) for (const y of [-.105, .105]) nut([bx + x, sy + y, sz + .035], [0, 0, 1], .013); g.mat(BRASS); g.at(place(bx, sy, sz + .086), () => g.turn([[.012, 0], [.012, .018], [.026, .02], [.026, .055], [.018, .062], [.0004, .064]], F.small));
        // Grease pressed out of both ends of the bearing, and coal dust that settled along the feet of casing and pedestal.
        if (near) g.mat(OIL); if (near) for (const q of [-.1165, .1165]) g.at(lie(bx + q, sy, sz), () => g.turn([[.043 * m, -.009], [.056 * m, -.006], [.060 * m, 0], [.056 * m, .006], [.043 * m, .009]], F.small * 2));
        g.mat(DUST); for (const [x, a, b] of [[H + T, out + .02, cy + R - .02]]) g.loft([[0, .016], [.012, .006], [.034, .001]].map(([d, z]) => range(a, b, near ? 12 : 4).map((y, k) => [x + d * (k % 2 ? .7 : 1), y, bed + z])), {both: true});
        g.loft([[0, .012], [.010, .005], [.026, .001]].map(([d, z]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [bx + p * (.15 + d), sy + q * (.25 + d), bed + z])), {closeU: true, both: true, creaseCol: [0, 1, 2, 3]}); g.mat(PLATE);
      }

      // The bed: of plate and angle, broad under the casing, narrow under the motor.
      g.mat(BED); const back = H + .91 * m /* the open end of the motor stands out beyond it */, my0 = sy - .72 * m, my1 = sy + .72 * m, y1 = cy + R + .06, x0 = far ? -H - .06 : -H - .42;
      const plan = [[-H - .06, out + .01], [H + .03, out + .01], [H + .03, my0], [back, my0], [back, my1], [H + .16, my1], [H + .16, y1], [-H - .06, y1], ...(far ? [] : [[-H - .06, sy + .32], [x0, sy + .32], [x0, sy - .32], [-H - .06, sy - .32]])];
      const clean = plan, n = clean.length, wide = clean.map((q, i) => { const a = clean[(i + n - 1) % n], b = clean[(i + 1) % n], e = unit([q[0] - a[0], q[1] - a[1], 0]), f = unit([b[0] - q[0], b[1] - q[1], 0]); return [q[0] + (e[1] + f[1]) * .02, q[1] - (e[0] + f[0]) * .02]; });
      const every = clean.map((_, i) => i).concat(n);
      if (far) g.loft([0, bed].map(z => clean.map(q => [...q, z])), {closeU: true, creaseCol: every}); else {
        // Its sides are dirty from the deck up: the sheet of the engine's bed plate, laid by height.
        const levels = [[wide, 0], [wide, .028], [clean, .030], [clean, bed - .02], [wide, bed - .02], [wide, bed]], run = [0]; for (let i = 1; i <= n; i++) run.push(run[i - 1] + Math.hypot(clean[i % n][0] - clean[i - 1][0], clean[i % n][1] - clean[i - 1][1]));
        g.mat(DIRTY); g.loft(levels.map(([r, z]) => r.map(q => [...q, z])), {closeU: true, creaseCol: every, creaseRow: [1, 2, 3, 4], uv: (i, j) => [run[j], levels[i][1] + .002]}); g.mat(BED);
      }
      g.fill(far ? clean : wide, q => [...q, bed], {step: 2});
      for (const [x, y] of [[H + .22, my0 + .07], [back - .07, my0 + .07], [H + .22, my1 - .07], [back - .07, my1 - .07], [H + .09, y1 - .07], [-H + .02, y1 - .07]]) nut([x, y, bed], [0, 0, 1], .020);

      // The motor. Barrel, a gap with a band, and the open end in which the brushes are.
      const M = H + .06, X = v => M + v * m, r = v => v * m * .93; g.mat(CAST);
      g.at(lie(M, sy, sz), () => g.turn((far ? [[.12, 0], [.30, .10], [.60, .22], [.61, .72], [.53, .80], [.53, 1.0], [.40, 1.10]] : [[.13, 0], [.135, .05], [.20, .075], [.34, .10], [.50, .145], [.575, .20], [.60, .235], [.61, .25], [.61, .64], [.598, .652], [.50, .656], [.50, .715], [.565, .718], [.565, .735], [.545, .74], [.545, .98], [.535, 1.03], [.505, 1.075], [.455, 1.105], [.42, 1.112]]).map(([a, b]) => [r(a), r(b)]), F.round));
      // The end plate with its openings: an arch above, two round ones below; the arms between carry the bearing.
      const E = X(1.112), rim = range(0, TAU, F.round).slice(0, -1).map(a => [r(.42) * Math.cos(a), r(.42) * Math.sin(a)]);
      if (far) g.fill(rim, ([y, z]) => [E, sy + y, sz + z], {step: 1});
      else {
        const n2 = near ? 14 : 8, arch = [...range(.16, Math.PI - .16, n2).map(a => [r(.365) * Math.cos(a), r(.365) * Math.sin(a)]), ...range(Math.PI - .42, .42, n2).map(a => [r(.165) * Math.cos(a), r(.165) * Math.sin(a)])], hole = q => range(0, TAU, F.small * 2).slice(0, -1).map(a => [q * r(.225) + r(.085) * Math.cos(a), r(-.235) + r(.085) * Math.sin(a)]), holes = [arch, hole(1), hole(-1)];
        sheet(g, rim, {holes, lift: ([y, z]) => [E, sy + y, sz + z], normal: () => [1, 0, 0], uv: q => q, step: 1});
        for (const h of holes) g.loft([0, -.05].map(d => h.map(([y, z]) => [E + d, sy + y, sz + z])), {closeU: true, both: true});
        // The thick bead round the arch, and thin ones round the holes.
        g.tube(range(.02, Math.PI - .02, n2 + 4).map(a => [E + .012, sy + r(.392) * Math.cos(a), sz + r(.392) * Math.sin(a)]), r(.050), F.small, {caps: true}); for (const q of [1, -1]) g.tube(range(0, TAU, F.small * 2).map(a => [E, sy + q * r(.225) + r(.09) * Math.cos(a), sz - r(.235) + r(.09) * Math.sin(a)]), .012, 5);
        // Two arms stand in the arch and, with the closed half below, carry the bearing; the joint runs across as a flange.
        for (const q of [1, -1]) { const c = Math.sin(q * .42), s = Math.cos(.42), at = (l, w, d) => [E + d, sy + r(l) * c + w * s, sz + r(l) * s - w * c]; g.loft([.10, .38].map((l, i) => [[-.013, -.09], [.013, -.09], [.013, i ? -.02 : .0], [-.013, i ? -.02 : .0]].map(([w, d]) => at(l, w * m, d * m))), {closeU: true, both: true, creaseCol: [0, 1, 2, 3]}); }
        for (const q of [1, -1]) g.box([E - .01, Math.min(sy + q * r(.10), sy + q * r(.47)), sz - .017], [E + r(.045), Math.max(sy + q * r(.10), sy + q * r(.47)), sz + .017]);
        // Within: the dark, the commutator and its brushes.
        g.mat(DARK); g.fill(rim, ([y, z]) => [E - r(.30), sy + y, sz + z], {step: 1}); g.loft([[-.30, .42], [-.02, .42]].map(([d]) => rim.map(([y, z]) => [E + r(d), sy + y, sz + z])), {closeU: true, flip: true});
        g.mat(BRASS); for (const a of near ? [.25, .75, 1.25, 1.75] : [.5, 1.5]) { const [y, z] = [Math.cos(a * Math.PI), Math.sin(a * Math.PI)].map(v => v * r(.235)); g.tube([[E - r(.28), sy + y, sz + z], [E - r(.03), sy + y, sz + z]], r(.012), 6); for (const d of [-.22, -.15, -.08]) g.box([E + r(d) - .018, sy + y * .86 - .016, sz + z * .86 - .016], [E + r(d) + .018, sy + y * .98 + .016, sz + z * .98 + .016]); }
        g.mat(CAST);
        // Bearing: a round housing, its cap held by bolts at the height of the joint, a rib below it.
        g.at(lie(E - .01, sy, sz), () => g.turn([[.155, 0], [.150, .02], [.112, .05], [.108, .19], [.095, .205], [.06, .212], [.0004, .213]].map(([a, b]) => [r(a), r(b)]), F.small * 2));
        g.box([E + r(.05), sy - r(.155), sz - .022], [E + r(.17), sy + r(.155), sz + .022], {bevel: F.bevel}); for (const q of [1, -1]) for (const x of [.08, .14]) nut([E + r(x), sy + q * r(.135), sz + .022], [0, 0, 1], .012);
        g.loft([[[E, -.02], [E, -.40], [E + r(.17), -.09]].map(([x, z]) => [x, sy - r(.018), sz + r(z)]), [[E, -.02], [E, -.40], [E + r(.17), -.09]].map(([x, z]) => [x, sy + r(.018), sz + r(z)])], {both: true, closeU: true, creaseCol: [0, 1, 2]});
        g.fill([[0, -.02], [0, -.40], [.17, -.09]], ([x, z]) => [E + r(x), sy + r(.018), sz + r(z)], {step: 1, flip: true}); g.fill([[0, -.02], [0, -.40], [.17, -.09]], ([x, z]) => [E + r(x), sy - r(.018), sz + r(z)], {step: 1});
        // The joint in which the motor opens: a flange round it, with bolts at the shoulders.
        for (const q of [1, -1]) { g.box([X(.24), sy + q * r(.600), sz - .016], [X(.72), sy + q * r(.655), sz + .016]); g.box([X(.75), sy + q * r(.535), sz - .014], [X(1.06), sy + q * r(.575), sz + .014]); for (const x of [.30, .66]) { const y = sy + q * r(.645); for (const [z0, z1] of [[-.13, -.022], [.022, .13]]) g.at(place(X(x), y, sz + z0), () => g.turn([[.0004, 0], [.030, 0], [.030, z1 - z0], [.0004, z1 - z0]], F.small)); nut([X(x), y, sz + .13], [0, 0, 1], .016); } }
        // Eyes to lift it by; openings of the band; the box where the cable comes in.
        for (const x of [.40, .56]) { g.at(place(X(x), sy, sz + r(.605)), () => g.turn([[.030, 0], [.030, .012], [.014, .018], [.014, .03]], F.small)); g.tube(range(0, TAU, F.small * 2).map(a => [X(x), sy + .042 * Math.sin(a), sz + r(.605) + .068 - .042 * Math.cos(a)]), .011, 6); }
        g.box([X(.42), sy - r(.70), sz - .16], [X(.60), sy - r(.575), sz - .035], {bevel: F.bevel}); g.box([X(.43), sy - r(.715), sz - .15], [X(.59), sy - r(.70), sz - .045]); g.at(place(X(.51), sy - r(.64), sz - .16, 0, {tilt: Math.PI}), () => g.turn([[.034, 0], [.034, .02], [.022, .024], [.022, .05]], F.small)); // the gland; the ship's cable ends in it
      }
      // Feet: a saddle under the barrel on two blocks across the bed.
      // One casting with the barrel (Fig. 49): each foot leaves it at the side and spreads to a pad.
      const zf = bed + .20 * m, zp = zf + .05; for (const q of [1, -1]) { const row = (z, a, y0, y1) => [[X(.27) + a, y0], [X(.72) - a, y0], [X(.72) - a, y1], [X(.27) + a, y1]].map(([x, y]) => [x, sy + q * r(y), z]);
        g.loft([row(zp, 0, .35, .60), row(zp + .035, 0, .35, .60), row(mix(zp + .035, sz - r(.42), .3), .009, .341, .57), row(mix(zp + .035, sz - r(.42), .7), .021, .329, .53), row(sz - r(.42), .03, .32, .50), row(sz - r(.28), .03, .30, .515)], {closeU: true, flip: q < 0, creaseCol: [0, 1, 2, 3], creaseRow: [1]}); }
      g.mat(CAST); for (const q of [1, -1]) { g.box([X(.24), sy + q * r(.36), bed], [X(.75), sy + q * r(.58), zf], {bevel: F.bevel}); g.box([X(.26), sy + q * r(.38), zf], [X(.73), sy + q * r(.56), zf + .05], {bevel: F.bevel}); for (const x of [.32, .67]) nut([X(x), sy + q * r(.515), zf + .05], [0, 0, 1], .017); }
    };

    // Two fans, one the mirror of the other.
    fan(); g.at({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: true}, fan);

    // Between them: a bar across the open gap, the upright joint, the ring round the spindle of the flap.
    const [, zs] = SPINDLE(P); g.mat(SIDE);
    if (!far) {
      const gap = z => { const k = (z - cz) / R; return cy - R * Math.sqrt(Math.max(0, 1 - k * k)); }, zt = J0[1] - .01, zr = zs + .05;
      for (const s of [1, -1]) {
        const x = s * (H + T); /* Above the spindle the gap is open: the pale wedge in the photograph is the lit back of the other casing, seen through it. */ g.loft([-1, 1].map(q => [[x, q * gap(zr), zr], [x, q * LIP, cz], [x, q * LIP, 0]]), {both: true}); g.box([x - s * .002, -gap(zt), zt - .055], [x + s * .009, gap(zt), zt + .008]); if (near) for (let y = -gap(zt) + .06; y < gap(zt); y += .09) bolt([x + s * .009, y, zt - .028], [s, 0, 0], .009);
        g.box([x, -.055, .02], [x + s * .008, .055, zs - .06]); g.box([x + s * .008, -.007, .02], [x + s * .06, .007, zs - .06]); if (near) for (let z = .07; z < zs - .1; z += .115) for (const y of [-.034, .034]) bolt([x + s * .008, y, z], [s, 0, 0], .009);
        // Half a ring of angle, on which the lever is pinned at either end of its way.
        const arcs = range(-.12, Math.PI + .12, near ? 40 : 16), rr = .30 * m; g.loft([[rr - .045, 0], [rr - .045, .010], [rr, .010], [rr, .045], [rr + .010, .045], [rr + .010, 0]].map(([q, d]) => arcs.map(a => [x + s * d, q * Math.cos(a), zs + q * Math.sin(a)])), {both: true, creaseRow: [1, 2, 3, 4]});
        if (near) for (const a of range(.1, Math.PI - .1, 8)) bolt([x + s * .010, (rr - .022) * Math.cos(a), zs + (rr - .022) * Math.sin(a)], [s, 0, 0], .008);
        g.at(s > 0 ? lie(x, 0, zs) : place(x, 0, zs, Math.PI, {tilt: Math.PI / 2}), () => g.turn([[.062, 0], [.062, .016], [.045, .022], [.045, .07], [.026, .072]], F.small * 2));
      }
      // The roof of the narrow box in which the flap hangs, just over its spindle.
      g.loft([-H, H].map(x => [-1, 1].map(s => [x, s * gap(zr), zr])), {both: true});
    }
    p.move('flap', () => {
      if (far) return; g.mat(OIL); g.tube([[-H - .09, 0, zs], [H + .128, 0, zs]], .024, F.small, {caps: true});
      // It reaches down through the opening in the deck to where the two trunks part, .3 m below (Fig. 44).
      g.mat(PLATE); g.box([-H + .05, -.005, -.25 * m], [H - .05, .005, zs]); for (const x of [-H * .6, 0, H * .6]) g.box([x - .03, -.032, zs - .5], [x + .03, .032, zs + .032], {bevel: F.bevel});
      // The lever stands across the flap, so that it shows how the flap stands; a pin on a chain holds it.
      g.mat(STEEL); g.at(lie(H + .085, 0, zs), () => g.turn([[.045, 0], [.045, .03], [.0004, .03]], F.small * 2)); const d = unit([0, -.62, .50]), at = v => [H + .10, d[1] * v, zs + d[2] * v];
      g.tube([at(0), at(.52 * m)], .013, F.small); g.mat(WORN); g.tube([at(.52 * m), at(.72 * m)], .020, near ? 12 : 6, {caps: true}); g.mat(STEEL); // the grip, bright from hands
      if (near) { const a = at(.36 * m); g.tube(range(0, 1, 10).map(t => [a[0] + .02, a[1] - .05 * Math.sin(t * Math.PI) - .02 * t, a[2] - .17 * t]), .004, 4); g.tube([[a[0] + .02, a[1] - .02, a[2] - .17], [a[0] + .02, a[1] + .02, a[2] - .24]], .008, 6, {caps: true}); }
    });

    // Shaft and wheel of each. The wheel is broad and shallow, with many blades curved forward: the maker's pattern.
    for (const [name, s] of [['port', 1], ['starboard', -1]]) p.move(name, () => {
      const y = s * sy; g.mat(OIL); g.tube([[-H - .37, y, sz], [H + .075, y, sz]], .042 * m, F.small + 2, {caps: true}); if (far) return;
      const w0 = -H + .10, w1 = H - .16; g.mat(STEEL); g.at(lie(H + .062, y, sz), () => g.turn([[.042, 0], [.085 * m, 0], [.085 * m, .03], [.042, .03]], F.small * 2));
      g.at(lie(w1, y, sz), () => g.turn([[.0004, -.10], [.10, -.095], [.115, -.02], [.24, -.006], [wheel, -.004], [wheel, .004], [.0004, .006]], F.round));
      g.at(lie(w0, y, sz), () => g.turn([[wheel * .875, 0], [wheel, 0], [wheel, .008], [wheel * .875, .008], [wheel * .875, 0]], F.round));
      for (let i = 0; i < F.blades; i++) { const a = i / F.blades * TAU, row = x => range(0, 1, near ? 2 : 1).map(t => { const q = wheel * mix(.88, .995, t), b = a + s * .10 * t * t; return [x, y + q * Math.cos(b), sz + q * Math.sin(b)]; }); g.loft([row(w0 + .004), row(w1)], {both: true}); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.tube([[w0 + .005, y + wheel * .885 * Math.cos(a), sz + wheel * .885 * Math.sin(a)], [w1 - .06, y + .09 * Math.cos(a), sz + .09 * Math.sin(a)]], .009, 5); } // stays from rim to hub
    });
    void sub;
  },
};
