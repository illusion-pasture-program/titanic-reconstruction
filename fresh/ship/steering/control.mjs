// How the helm reaches the engine: telemotor cylinder, cross shaft, long rod, control shaft, link,
// nut and screw of the control valve; and the hand gear of the after bridge. Measures and works:
// numbers.mjs. Side view, front view and plan of Fig. 139 show every one of these.
import {T, LEVER, V, H2, CROSS_Z, OUT, SWING, WORM, BRACKETS, PEDESTALS, sectorR, LEAD, deckAt, hand, mirrored} from './numbers.mjs';
import {place, PI, TAU, aim, drum, studs, slab, side, box, lathe, rodTo, hex, ring, soft, SIDE, shaftW, onRod, sub, len, CAST, BRIGHT, OILED, FORGED, NUT, BRONZE, BRASS} from './shapes.mjs';
import {wheel} from '../rooms/machinery-kit.mjs';

const forms = p => ({far: p.with.form === 'far', near: p.with.form === 'near', h: hand(p.with.side), out: p.with.idle ? OUT : 0});
const [CU, CZ] = T.cross, NUT_Z = .80;
export const SHAFT_END = [.42, 3.40];
// Flat link with an eye at each end, between two pins that lie athwart.
function link(g, a, b, r, {eye = r * 2.1, pin = r * 1.1, wide = r * 1.6, at = 0, n = 12} = {}) { const L = len(sub(b, a)); g.at(onRod(a, b), () => { g.at(place(0, at, 0), () => { drum(g, r, eye * .7, L - eye * .7, 8, {step: 2}); for (const z of [0, L]) g.at(place(0, 0, z), () => g.at(SIDE(), () => slab(g, ring(eye, n), -wide / 2, wide / 2, {holes: [ring(pin, 10)]}))); }); }); }
const lever = (g, a, b, r0, r1, w0, w1, n = 7) => { const d = Math.atan2(b[1] - a[1], b[0] - a[0]), cap = (c, r, f) => Array.from({length: n}, (_, k) => { const t = d + f + PI * k / (n - 1); return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]; }); side(g, [...cap(b, r1, -PI / 2), ...cap(a, r0, PI / 2)], w0, w1, {step: 1, bevel: .003}); };

export function drawControl(g, p) {
  const {far, near, h, out} = forms(p), M = mirrored(h), n = far ? 7 : near ? 22 : 14, zd = deckAt;
  g.at(M, () => {
    if (far) { g.mat(CAST); for (const w of BRACKETS) side(g, [[.76, .14], [.84, .14], [1.19, zd(1.1) + .10], [1.19, zd(1.19)], [.95, zd(.95)]], w - .04, w + .04, {step: 2}); for (const w of PEDESTALS) side(g, [[CU - .2, zd(CU)], [CU + .2, zd(CU)], [CU + .06, CZ + .07], [CU - .06, CZ + .07]], w - .06, w + .06, {step: 2}); return; }
    // Raking brackets of the control shaft on the deck, before the ground plate.
    for (const w of BRACKETS) {
      g.mat(CAST); side(g, soft([[.748, .10], [.748, .03], [.965, zd(.97) + .04], [.965, zd(.97)], [1.20, zd(1.2)], [1.20, zd(1.2) + .22], [.90, .03], [.852, .10]], [0, .03, .02, 0, 0, .06, .05, 0], 4), w - .011, w + .011, {step: 1});
      for (const [q, r] of [[[.80, .03], [.985, zd(.98) + .02]], [[.875, .06], [1.185, zd(1.19) + .2]]]) { const d = sub([r[0], 0, r[1]], [q[0], 0, q[1]]); g.at(aim([q[0], w, q[1]], d), () => box(g, [-.012, -.045, 0], [.012, .045, len(d)], .003)); }
      box(g, [.95, w - .085, zd(1.07)], [1.215, w + .085, zd(1.07) + .032], .004); g.at(place(LEVER.u, w, LEVER.z), () => { g.at(SIDE(), () => slab(g, soft([[-.075, -.06], [.075, -.06], [.085, .0], [.075, .05], [.05, .075], [-.05, .075], [-.075, .05], [-.085, .0]], .015, 3), -.045, .045, {holes: [ring(.0415, 16)]})); });
      g.mat(BRONZE); lathe(g, LEVER.u, LEVER.z, [[.0405, w - .053], [.055, w - .053], [.055, w + .053], [.0405, w + .053], [.0405, w - .053]], n); g.mat(NUT); for (const s of [1, -1]) hex(g, [LEVER.u + s * .062, w, LEVER.z + .062], [0, 0, 1], .013, .018); for (const s of [1, -1]) hex(g, [1.17, w + s * .06, zd(1.07) + .032], [0, 0, 1], .018, .022);
    }
    // Pedestals of the cross shaft.
    for (const w of PEDESTALS) { g.mat(CAST); const z0 = zd(CU); box(g, [CU - .23, w - .16, z0 - .004], [CU + .23, w + .16, z0 + .03], .005); side(g, soft([[CU - .19, z0 + .03], [CU + .19, z0 + .03], [CU + .075, CZ - .02], [CU + .075, CZ + .055], [CU + .045, CZ + .08], [CU - .045, CZ + .08], [CU - .075, CZ + .055], [CU - .075, CZ - .02]], .02, 3), w - .035, w + .035, {holes: [ring(.0415, 16, [CU, CZ]), soft([[CU - .09, z0 + .08], [CU + .09, z0 + .08], [CU + .035, CZ - .10], [CU - .035, CZ - .10]], .025, 3)]}); g.mat(BRONZE); lathe(g, CU, CZ, [[.0405, w - .055], [.058, w - .055], [.058, w + .055], [.0405, w + .055], [.0405, w - .055]], n); g.mat(NUT); for (const s of [1, -1]) for (const q of [1, -1]) hex(g, [CU + s * .19, w + q * .12, z0 + .03], [0, 0, 1], .02, .024); g.mat(BRASS); g.at(place(CU, w, CZ + .08), () => drum(g, .016, 0, .03, 8)); }
  });
  const P = (name, f) => p.move(name, () => g.at(M, f)), slid = f => g.at(place(out, 0, 0), f);
  P('ram', () => { g.mat(BRIGHT); rodTo(g, [T.body[0] - .2, T.w, T.z], [T.ram - .05, T.w, T.z], .026, n); g.mat(OILED); g.at(place(T.ram, T.w, T.z), () => { for (const s of [1, -1]) side(g, soft([[-.075, -.03], [.028, -.03], [.028, .03], [-.075, .03]], far ? 0 : .02, 3), ...[s * .017, s * .036].sort((a, b) => a - b), {step: 1}); box(g, [-.09, -.036, -.03], [-.045, .036, .03], .003); shaftW(g, 0, 0, .013, -.045, .045, 8); }); });
  P('link', () => { g.mat(FORGED); link(g, [T.ram, T.w, T.z], [CU, T.w, CZ - T.arm], .014, {pin: .0135, wide: .028, n: far ? 6 : 14}); });
  P('cross', () => { g.mat(OILED); shaftW(g, CU, CZ, .04, .40, 3.55, n); g.mat(FORGED); for (const s of [1, -1]) lever(g, [CU, CZ], [CU, CZ - T.arm], .062, .03, ...[T.w + s * .017, T.w + s * .042].sort((a, b) => a - b)); for (const s of [1, -1]) lever(g, [CU, CZ], [CU, CZ - T.arm], .062, .032, ...[LEVER.w + s * .02, LEVER.w + s * .045].sort((a, b) => a - b)); g.mat(NUT); shaftW(g, CU, CZ - T.arm, .013, T.w - .055, T.w + .055, 8); shaftW(g, CU, CZ - T.arm, .017, LEVER.w - .06, LEVER.w + .06, 8); });
  P('reach', () => { g.mat(BRIGHT); link(g, [CU, LEVER.w, CZ - T.arm], [LEVER.u, LEVER.w, LEVER.z - LEVER.down], .021, {eye: .036, pin: .0175, wide: .034, n: far ? 6 : 14}); });
  P('control', () => {
    g.mat(BRIGHT); shaftW(g, LEVER.u, LEVER.z, .04, SHAFT_END[0], SHAFT_END[1], n); g.mat(FORGED); const A = [LEVER.u, LEVER.z];
    for (const s of [1, -1]) lever(g, A, [LEVER.u, LEVER.z - LEVER.down], .062, .032, ...[LEVER.w + s * .02, LEVER.w + s * .045].sort((a, b) => a - b)); g.mat(NUT); shaftW(g, LEVER.u, LEVER.z - LEVER.down, .017, LEVER.w - .06, LEVER.w + .06, 8);
    g.mat(FORGED); for (const s of [1, -1]) lever(g, A, [LEVER.u - LEVER.valve, LEVER.z], .06, .024, ...[V.w + s * .178, V.w + s * .198].sort((a, b) => a - b)); g.mat(NUT); for (const s of [1, -1]) shaftW(g, LEVER.u - LEVER.valve, LEVER.z, .012, ...[V.w + s * .149, V.w + s * .206].sort((a, b) => a - b), 8);
    // Coupling toward the hand gear, its halves apart while the telemotor steers.
    g.mat(CAST); lathe(g, LEVER.u, LEVER.z, [[.041, .415], [.088, .415], [.088, .442], [.06, .446], [.06, .455], [.041, .455]], n + 4);
  });
  P('drop', () => slid(() => { g.mat(FORGED); const a = out ? [V.u, V.w, NUT_Z - .697] : [LEVER.u - LEVER.valve, V.w, LEVER.z], b = [V.u, V.w, NUT_Z]; for (const s of [1, -1]) link(g, a, b, .011, {eye: .023, pin: .0125, wide: .018, at: s * .165, n: far ? 6 : 12}); }));
  P('nut', () => slid(() => { g.mat(BRONZE); g.at(place(V.u, V.w, NUT_Z), () => { g.turn([[.024, -.045], [.045, -.045], [.045, -.03], [.052, -.028], [.052, .028], [.045, .03], [.045, .045], [.024, .045]], far ? 6 : 16); g.mat(OILED); for (const s of [1, -1]) shaftW(g, 0, 0, .012, ...[s * .047, s * .182].sort((a, b) => a - b), 8); }); }));
  P('valve', () => slid(() => { g.mat(BRIGHT); g.at(place(V.u, V.w, 0), () => { drum(g, .018, 1.03, 1.60, n, {step: 1}); g.mat(NUT); g.turn([[.026, .955], [.042, .955], [.042, 1.045], [.03, 1.052], [.018, 1.052]], far ? 6 : 14); }); }));
  P('screw', () => slid(() => { g.mat(OILED); g.at(place(V.u, V.w, 0), () => { drum(g, .0135, .32, .67, 10, {step: 1}); drum(g, .0135, .94, 1.0, 10); }); if (far) { g.at(place(V.u, V.w, 0), () => drum(g, .02, .66, .95, 6)); return; }
    // Two starts, so that each turn lifts it .0205.
    const seg = near ? 12 : 8, turns = .28 / LEAD, m = Math.ceil(turns * seg), prof = [[.0165, -.0045], [.0235, -.0027], [.0235, .0027], [.0165, .0045]]; g.at(place(V.u, V.w, .665), () => { drum(g, .0168, 0, .28, 10, {step: 1}); for (const s of [0, PI]) g.loft(Array.from({length: m + 1}, (_, i) => { const q = i / seg * TAU * h + s, z = .003 + i / m * .274; return prof.map(([r, d]) => [r * Math.cos(q), r * Math.sin(q), z + d]); }), {closeU: true, creaseCol: [0, 1, 2, 3, 4], flip: h < 0}); }); }));
  p.move('collar', () => slid(() => { if (far) { g.mat(BRONZE); g.at(M, () => g.at(place(V.u, V.w, 0), () => drum(g, .13, .49, .52, 10))); return; } g.mat(BRONZE); p.works.teeth(g, 'collar', {link: 'bevels to the valve, forward pair', points: 3, rim: .02}); g.at(M, () => g.at(place(V.u, V.w, CROSS_Z - H2.teeth[0] * H2.module / 2), () => g.turn([[.0145, -.056], [.04, -.056], [.04, -.03], [.112, -.028], [.118, -.012], [.118, .004], [.05, .012], [.04, .03], [.0145, .03]], n + 4))); }));
}

// The hydraulic cylinder that answers the one on the bridge: a frame with two springs that bring it
// back to the middle, the cylinder behind on a stool of its own, the pipes at its after end.
export function drawTelemotor(g, p) {
  const {far, near, h} = forms(p), n = far ? 8 : near ? 28 : 18, [a, b] = T.body, [c, d] = T.small;
  g.at(mirrored(h), () => g.at(place(0, T.w, T.z), () => {
    const X = r => aim([0, 0, 0], [1, 0, 0]); g.mat(CAST);
    for (const [u, w] of [[a - .012, .024], [b + .012, .024]]) g.at(X(), () => g.turn([[.03, u - w], [.118, u - w], [.118, u + w], [.03, u + w]], n)); g.mat(BRASS); g.at(X(), () => g.turn([[.09, b + .03], [.092, b + .05], [.092, a - .05], [.09, a - .03]], n));
    g.mat(BRIGHT); if (!far) for (const s of [1, -1]) for (const q of [1, -1]) rodTo(g, [b - .03, s * .098, q * .05], [a + .03, s * .098, q * .05], .009, 8);
    g.mat(BRONZE); g.at(X(), () => g.turn([[.05, d], [.055, c], [.055, b - .01]], n)); g.mat(CAST); g.at(X(), () => { g.turn([[.02, d - .06], [.05, d - .055], [.05, d - .03], [.085, d - .028], [.085, d + .005], [.055, d + .008]], n); g.turn([[.055, c - .02], [.08, c - .018], [.08, c + .012], [.055, c + .014]], n); });
    const floor = u => deckAt(u) - T.z; for (const [u, w] of [[a - .03, .10], [(c + d) / 2, .11]]) { const z = floor(u); g.mat(CAST); box(g, [u - w, -.15, z - .004], [u + w, .15, z + .026], .004); const r = u > c ? .10 : .055; g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [u, 0, 0], flip: false}, () => slab(g, [[-.12, z + .025], [.12, z + .025], [.07, -r * .4], [-.07, -r * .4]], -.03, .03, {step: 1})); if (!far) { g.mat(NUT); for (const s of [1, -1]) for (const q of [1, -1]) hex(g, [u + s * (w - .025), q * .125, z + .026], [0, 0, 1], .014, .018); } }
    if (!far) { g.mat(BRASS); for (const s of [1, -1]) { rodTo(g, [d - .01, s * .03, .04], [d - .01, s * .03, .105], .014, 10); hex(g, [d - .01, s * .03, .085], [0, 0, 1], .019, .022); } g.at(place((c + d) / 2, 0, .05), () => { drum(g, .012, 0, .05, 8); g.at(place(0, 0, .055), () => wheel(g, .032, .004, {spokes: 4, seg: 14})); }); }
  }));
}
export const PIPE_ENDS = h => ({a: [T.small[1] - .01, h * (T.w + .03), T.z + .105], b: [T.small[1] - .01, h * (T.w - .03), T.z + .105]});

// Hand gear on the middle line: the shaft from the wheel of the after bridge comes down through
// the deck, a worm on it turns a sector on a short shaft, a coupling on either side.
export function drawHand(g, p) {
  const {far, near} = forms(p), n = far ? 8 : near ? 22 : 14, u = LEVER.u, z = LEVER.z, x = u + sectorR + WORM.radius, zd = deckAt;
  g.mat(CAST); for (const s of [1, -1]) { const w = s * .235; side(g, soft([[u - .05, z + .06], [u - .06, z - .05], [u - .06, zd(u) + .03], [1.20, zd(1.2) + .03], [1.20, zd(1.2) + .16], [u + .07, z - .02], [u + .05, z + .06]], [0, .02, 0, 0, .05, .05, 0], 3), w - .02, w + .02, {step: 1}); box(g, [u - .08, w - .08, zd(u) - .01], [1.22, w + .08, zd(1.0) + .03], .004); g.at(place(u, w, z), () => { g.at(SIDE(), () => slab(g, ring(.075, far ? 8 : 18), -.05, .05, {holes: far ? [] : [ring(.0415, 14)]})); }); if (!far) { g.mat(BRONZE); lathe(g, u, z, [[.0405, w - .058], [.055, w - .058], [.055, w + .058], [.0405, w + .058], [.0405, w - .058]], n); g.mat(CAST); } }
  // Table between the two, with the footstep and the upper bearing of the worm.
  box(g, [x - .075, -.225, z - .20], [x + .075, .225, z - .165], .004); g.at(place(x, 0, 0), () => { g.turn([[.022, z - .175], [.045, z - .175], [.045, z - .13], [.022, z - .128]], n); g.mat(NUT); g.turn([[.0, z - .245], [.022, z - .245], [.03, z - .235], [.03, z - .2]], 8); });
  if (!far) { g.mat(CAST); side(g, soft([[x - .06, z - .17], [x + .10, z - .17], [x + .10, z + .16], [x - .03, z + .16], [x - .03, z + .125], [x + .062, z + .125], [x + .062, z - .13], [x - .06, z - .13]], .015, 3), .045, .075, {step: 1}); g.at(place(x, 0, z + .142), () => slab(g, soft([[-.045, -.045], [.045, -.045], [.045, .06], [-.045, .06]], .02, 3), -.02, .02, {holes: [ring(.0205, 12)]})); }
  p.move('wheel', () => { g.mat(OILED); g.at(place(x, 0, 0), () => { drum(g, .02, z - .235, .55, n, {step: 1}); g.mat(BRONZE); }); if (!far) p.works.thread(g, 'wheel', {link: 'worm and sector', from: -.07, to: .07, segments: near ? 14 : 10}); else g.at(place(x, 0, z), () => drum(g, .04, -.07, .07, 7)); g.at(place(x, 0, .345), () => { g.mat(BRASS); wheel(g, .24, .013, {spokes: 6, seg: far ? 12 : 36, hub: .045}); g.mat(FORGED); g.turn([[.021, .05], [.042, .055], [.042, .28], [.021, .285]], far ? 6 : 12); }); });
  p.move('sector', () => {
    g.mat(BRONZE); if (far) g.at(place(u, 0, z), () => side(g, ring(sectorR, 10), -.02, .02)); else p.works.teeth(g, 'sector', {link: 'worm and sector', from: -42, to: 42, rim: .025, points: 4});
    if (!far) { g.mat(CAST); const m = 10, r = sectorR - .036; side(g, [...Array.from({length: m + 1}, (_, k) => { const t = (-42 + 84 * k / m) * PI / 180; return [u + r * Math.cos(t), z + r * Math.sin(t)]; }), ...Array.from({length: m}, (_, k) => { const t = (70 + 220 * k / (m - 1)) * PI / 180; return [u + .062 * Math.cos(t), z + .062 * Math.sin(t)]; })], -.014, .014, {step: 1}); }
    g.mat(BRIGHT); shaftW(g, u, z, .04, -.37, .37, n); g.mat(CAST); for (const s of [1, -1]) lathe(g, u, z, s > 0 ? [[.041, .35], [.06, .35], [.06, .36], [.088, .364], [.088, .391], [.041, .391]] : [[.041, -.391], [.088, -.391], [.088, -.364], [.06, -.36], [.06, -.35], [.041, -.35]], n + 4);
  });
}
void studs; void SWING;
