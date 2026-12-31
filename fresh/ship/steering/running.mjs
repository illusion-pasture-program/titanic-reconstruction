// What runs in a steering engine: the wheels, and crankshaft, rods, crossheads and valves.
// Numbers and how they hang together: numbers.mjs. Every part is drawn as it stands midships.
import {OUT, B, S, CYL, CHEST, BEARINGS, ENDS, ECC, SHAFT_U, CROSS_Z, HALF_W, Q, R, V, H1, H2, THROW, ROD, VALVE_EYE, hand, mirrored, pinAt, crossAt, eccAt, eyeAt, PHASE} from './numbers.mjs';
import {place, add, mul, mix, PI, TAU, aim, drum, studs, slab, side, ahead, box, lathe, shaftW, rodTo, hex, onRod, chevron, ring, soft, SIDE, ALONG_W, CAST, DARK, BRIGHT, OILED, FORGED, NUT, BRONZE, TEETH} from './shapes.mjs';

// The engine that stands by is drawn slid forward with its bed; it does not turn, so its works may stay in gear.
const RAD = PI / 180, forms = (g, p) => ({far: p.with.form === 'far', near: p.with.form === 'near', h: hand(p.with.side), move: (n, f) => p.move(n, () => p.with.idle ? g.at(place(OUT, 0, 0), f) : f())});

// --- wheels: shaft athwart, upright shaft, shaft to the valve -----------------------------
export function drawWheels(g, p) {
  const {far, near, h, move} = forms(g, p), w = p.works, M = mirrored(h), n = near ? 40 : far ? 10 : 24;
  move('across', () => {
    g.mat(TEETH); const s = chevron(g, w, 'across', 'spur wheels', {far, points: near ? 5 : 3, rim: .05});
    g.at(M, () => {
      // The body of the spur wheel: a web with five windows, as the side view draws it.
      g.mat(CAST);
      const windows = far ? [] : Array.from({length: 5}, (_, i) => soft([[.30, -.09], [.70, -.33], [.76, 0], [.70, .33], [.30, .09]], .09, near ? 5 : 3).map(([x, y]) => { const a = i / 5 * TAU + PI / 2; return [SHAFT_U + x * Math.cos(a) - y * Math.sin(a), CROSS_Z + x * Math.sin(a) + y * Math.cos(a)]; }));
      side(g, ring(s.inner + .002, far ? 20 : 64, [SHAFT_U, CROSS_Z]), S.w - .032, S.w + .032, {holes: windows, step: .9});
      lathe(g, SHAFT_U, CROSS_Z, [[.086, S.w - .15], [.17, S.w - .15], [.18, S.w - .03], [.18, S.w + .03], [.17, S.w + .15], [.086, S.w + .15]], n);
      g.mat(OILED); shaftW(g, SHAFT_U, CROSS_Z, .085, 1.44, 3.80, n);
      if (!far) for (const c of [1.945, 2.445, 3.385, 3.735]) lathe(g, SHAFT_U, CROSS_Z, [[.084, c - .018], [.115, c - .018], [.115, c + .018], [.084, c + .018]], n);
    });
    g.mat(TEETH); const b = chevron(g, w, 'across', 'bevel wheels', {far, points: near ? 6 : 4, rim: .05, shroud: far ? 0 : .042});
    g.at(M, () => { g.mat(CAST); const o = HALF_W + R.bevelWheel; lathe(g, SHAFT_U, CROSS_Z, [[.086, o - .36], [b.inner * .70, o - .345], [b.inner - .01, o - .02], [b.inner - .02, o + .03], [.17, o + .05], [.15, 1.945 - .02], [.086, 1.945 - .02]], n); });
    if (!far) { g.mat(BRONZE); w.teeth(g, 'across', {link: 'bevels to the valve, after pair', points: 3, rim: .02}); g.at(M, () => lathe(g, SHAFT_U, CROSS_Z, [[.086, V.w + .058], [.112, V.w + .060], [.125, V.w + .078], [.15, V.w + .10], [.11, V.w + .13], [.086, V.w + .13]], n)); }
  });
  move('upright', () => {
    g.mat(TEETH); const b = chevron(g, w, 'upright', 'bevel wheels', {far, points: near ? 6 : 3, rim: .045, shroud: far ? 0 : .042});
    const z = CROSS_Z - R.bevelPinion, up = place(SHAFT_U, h * HALF_W, 0);
    g.at(up, () => {
      // Dished web under the teeth, with ribs below.
      g.mat(CAST); const o = R.bevelWheel;
      g.turn([[.126, -.02], [.24, -.02], [.25, .02], [o - .12, z - .085], [o - .02, z - .085], [o - .03, z - .055], [o * .72, z + .02], [.62, z + .035], [.27, z - .02], [.22, .40], [.126, .40]], far ? 20 : 56);
      if (!far) for (let i = 0; i < 8; i++) g.at(place(0, 0, 0, i / 8 * TAU), () => g.at(SIDE(), () => slab(g, [[.23, .03], [.23, -.015], [.62, z - .125], [o - .10, z - .10], [o - .10, z - .08]], -.014, .014)));
      g.mat(OILED); drum(g, .123, -.37, 1.19, n, {step: 2}); g.mat(NUT); g.turn([[.10, 1.19], [.10, 1.235], [.09, 1.24], [0, 1.24]], 6);
    });
    g.mat(BRONZE); w.teeth(g, 'upright', {link: 'quadrant and pinion', rim: .05, far, points: near ? 6 : 4}); g.at(place(SHAFT_U, h * HALF_W, 0), () => g.turn([[.122, Q.z - Q.width / 2 + .002], [.215, Q.z - Q.width / 2 + .002], [.215, Q.z + Q.width / 2 - .002], [.20, Q.z + Q.width / 2 + .012], [.122, Q.z + Q.width / 2 + .012]], n));
  });
  move('fore', () => {
    if (far) { g.mat(OILED); rodTo(g, [SHAFT_U + .13, h * V.w, CROSS_Z], [V.u - .13, h * V.w, CROSS_Z], .018, 5); return; }
    g.mat(BRONZE); w.teeth(g, 'fore', {link: 'bevels to the valve, after pair', points: 3, rim: .02}); w.teeth(g, 'fore', {link: 'bevels to the valve, forward pair', points: 3, rim: .02});
    g.mat(OILED); const a = SHAFT_U + H1.teeth[0] * H1.module / 2, b = V.u - H2.teeth[1] * H2.module / 2; rodTo(g, [a - .035, h * V.w, CROSS_Z], [b + .028, h * V.w, CROSS_Z], .018, 10);
    g.mat(BRONZE); for (const [x, d, r] of [[a, 1, .055], [b, -1, .042]]) g.at(aim([x, h * V.w, CROSS_Z], [d, 0, 0]), () => g.turn([[.017, -.004], [r, -.004], [r, .012], [r * .75, .035], [.017, .035]], 14));
  });
}

// --- crankshaft and what it drives ----------------------------------------------------------
const WEB = [.078, .142], BIG = .13; // from the middle of the pin: the two faces of a web
export function drawMotion(g, p) {
  const {far, near, h, move} = forms(g, p), w = p.works, M = mirrored(h), n = near ? 28 : far ? 8 : 18;
  move('crank', () => {
    g.mat(TEETH); chevron(g, w, 'crank', 'spur wheels', {far, points: near ? 6 : 4, rim: .04});
    g.at(M, () => {
      g.mat(OILED); let from = ENDS[0]; const S0 = .076;
      for (const c of CYL) { shaftW(g, 0, 0, S0, from, c - WEB[0], n); from = c + WEB[0]; } shaftW(g, 0, 0, S0, from, ENDS[1], n);
      CYL.forEach((c, i) => {
        const [u, , z] = pinAt(i), a = PHASE[i] * RAD; shaftW(g, u, z, .078, c - WEB[1] + .004, c + WEB[1] - .004, n);
        // Webs drawn out over the pin and rounded, with no balance weight: none is seen in Fig. 140.
        const out = [...Array.from({length: far ? 4 : 9}, (_, k, m = far ? 3 : 8) => { const t = -PI / 2 + PI * k / m; return [.118 * Math.sin(t), THROW + .118 * Math.cos(t)]; }).reverse(), ...Array.from({length: far ? 4 : 9}, (_, k, m = far ? 3 : 8) => { const t = PI / 2 + PI * k / m; return [.128 * Math.sin(t), .128 * Math.cos(t)]; }).reverse()].map(([x, y]) => [x * Math.cos(a) + y * Math.sin(a), -x * Math.sin(a) + y * Math.cos(a)]);
        g.mat(FORGED); for (const s of [1, -1]) side(g, out, ...[c + s * WEB[0], c + s * WEB[1]].sort((q, r) => q - r), {bevel: far ? 0 : .006, step: 1}); g.mat(OILED);
      });
      if (!far) for (const i of [0, 1, 2]) { const [u, y, z] = eccAt(i); g.mat(FORGED); lathe(g, u, z, [[.05, y - .034], [.127, y - .034], [.127, y - .022], [.115, y - .022], [.115, y + .022], [.127, y + .022], [.127, y + .034], [.05, y + .034]], n + 4); }
      g.mat(CAST); lathe(g, 0, 0, [[0, 4.905], [.165, 4.905], [.172, 4.912], [.172, 4.973], [.165, 4.98], [.09, 4.98], [.085, 4.992], [0, 4.992]], n + 4); // the disc at the outer end, in the plan
      if (!far) { g.mat(OILED); for (const c of [2.665, 2.700]) lathe(g, 0, 0, [[.075, c - .014], [.15, c - .014], [.15, c + .014], [.075, c + .014]], n + 4); g.mat(NUT); g.at(ALONG_W(0, 2.714, 0), () => studs(g, .122, 6, .013, .02)); }
    });
  });
  for (const i of [0, 1, 2]) {
    const N = i + 1, P = pinAt(i), C = crossAt(i), E = eccAt(i), Y = eyeAt(i);
    move('rod' + N, () => g.at(M, () => g.at(onRod(P, C), () => {
      g.mat(FORGED); const seg = far ? 6 : n;
      g.at({X: [0, 0, 1], Y: [1, 0, 0], Z: [0, 1, 0], o: [0, 0, 0], flip: false}, () => {});
      // Shank round and tapered; big end in two halves with two bolts; eye on the pin of the crosshead.
      g.loft([[.055, .115], [.050, .15], [.036, .22], [.030, ROD - .13], [.034, ROD - .075]].map(([r, z]) => ring(r, seg).map(([x, y]) => [x, y, z])), {closeU: true});
      g.mat(OILED); if (far) { box(g, [-.12, -.07, -.10], [.12, .07, .12], 0); box(g, [-.06, -.05, ROD - .08], [.06, .05, ROD + .07], 0); return; }
      const half = (s, m) => { g.mat(m); g.at(SIDE(), () => slab(g, (s > 0 ? [[-.135, .004], [-.079, .004], ...Array.from({length: 7}, (_, k) => [-.079 * Math.cos(k / 6 * PI), .004 + .079 * Math.sin(k / 6 * PI)]).slice(1, -1), [.079, .004], [.135, .004], [.135, .075], [.07, .125], [-.07, .125], [-.135, .075]] : [[-.135, -.004], [-.135, -.07], [-.08, -.112], [.08, -.112], [.135, -.07], [.135, -.004], [.079, -.004], ...Array.from({length: 7}, (_, k) => [.079 * Math.cos(k / 6 * PI), -.004 - .079 * Math.sin(k / 6 * PI)]).slice(1, -1), [-.079, -.004]]), -.072, .072, {bevel: .005, step: 1})); };
      half(1, OILED); half(-1, OILED); g.mat(NUT); for (const x of [-.107, .107]) { g.at(place(x, 0, 0), () => { drum(g, .014, -.125, .135, 8, {step: 1}); hex(g, [0, 0, .092], [0, 0, 1], .024, .03); hex(g, [0, 0, -.085], [0, 0, -1], .024, .03); }); }
      g.mat(OILED); g.at(place(0, 0, ROD), () => { g.at(SIDE(), () => slab(g, ring(.078, n), -.048, .048, {holes: [ring(.0445, 14)], bevel: .005})); });
    })));
    move('head' + N, () => g.at(M, () => {
      const [, c, z] = C; g.mat(OILED);
      // Crosshead with one slipper, on the guide of the after column; forked over the eye of the rod.
      g.at(place(0, c, z), () => {
        for (const s of [1, -1]) side(g, soft([[-.10, -.09], [.075, -.09], [.095, .06], [.05, .115], [-.10, .115]], far ? 0 : .02, 2), ...[s * .053, s * .094].sort((a, b) => a - b), {step: 1});
        box(g, [-.10, -.094, .088], [.055, .094, .14], far ? 0 : .006); shaftW(g, 0, 0, .043, -.112, .112, far ? 6 : 14);
        g.mat(BRONZE); box(g, [-.203, -.15, -.125], [-.165, .15, .145], far ? 0 : .005); g.mat(OILED); box(g, [-.166, -.13, -.11], [-.098, .13, .13], far ? 0 : .005);
        g.mat(BRIGHT); g.at(place(0, 0, 0), () => drum(g, .035, .135, .83, far ? 6 : 14, {step: 1})); if (!far) { g.mat(NUT); g.turn([[.058, .14], [.058, .175], [.05, .18], [.034, .18]], 6); }
      });
    }));
    if (far) { move('strap' + N, () => g.at(M, () => { g.mat(OILED); rodTo(g, E, Y, .016, 5); })); move('valve' + N, () => g.at(M, () => { g.mat(BRIGHT); rodTo(g, Y, add(Y, [0, 0, .5]), .018, 5); })); continue; }
    move('strap' + N, () => g.at(M, () => g.at(onRod(E, Y), () => {
      const L = VALVE_EYE; g.mat(BRONZE); g.at({X: [0, 0, 1], Y: [1, 0, 0], Z: [0, 1, 0], o: [0, 0, 0], flip: false}, () => g.turn([[.129, -.021], [.160, -.021], [.160, .021], [.129, .021], [.129, -.021]], n + 6));
      g.mat(OILED); for (const s of [1, -1]) { box(g, [s * .158 - .022, -.02, -.028], [s * .158 + .022, .02, .028], .004); } g.mat(NUT); for (const s of [1, -1]) for (const k of [1, -1]) hex(g, [s * .162, 0, k * .028], [0, 0, k], .012, .014);
      g.mat(FORGED); g.loft([[.05, .150], [.05, .172], [.024, .20], [.017, L - .06], [.022, L - .02]].map(([x, z]) => [[x, -.015], [x, .015], [-x, .015], [-x, -.015]].map(([a, b]) => [a, b, z])), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
      g.mat(OILED); g.at(place(0, 0, L), () => g.at(SIDE(), () => slab(g, ring(.036, 14), -.016, .016, {holes: [ring(.0195, 10)]})));
    })));
    move('valve' + N, () => g.at(M, () => g.at(place(...Y), () => {
      g.mat(OILED); for (const s of [1, -1]) box(g, [-.03, s > 0 ? .019 : -.034, -.03], [.03, s > 0 ? .034 : -.019, .055], .003); box(g, [-.03, -.034, .05], [.03, .034, .085], .004); shaftW(g, 0, 0, .0185, -.042, .042, 10); g.mat(BRIGHT); drum(g, .02, .08, .62, 12, {step: 1});
    })));
  }
}
void ahead; void DARK; void mul; void mix; void BEARINGS; void CHEST; void B; void ECC;
