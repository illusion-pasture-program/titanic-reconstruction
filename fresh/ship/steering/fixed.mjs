// The fixed metal of a steering engine: ground plate, sliding bed, columns, guard of the bevel
// wheel, cylinders, valve chests, control valve and its pipes. Measures from Fig. 139 (px of the
// scan over 213, from the crankshaft at px 606/2650 in the side view, 1118/503 in the front view
// and 1120/1918 in the plan); what a feature looks like from Fig. 140.
import {CYL, CHEST, BEARINGS, SHAFT_U, CROSS_Z, HALF_W, S, V, H2, OUT, LEVER, deckAt, hand, mirrored, eyeAt, eccAt} from './numbers.mjs';
import {place, PI, TAU, aim, drum, studs, slab, side, ahead, box, lathe, rodTo, hex, ring, soft, SIDE, AHEAD, ALONG_W, CAST, DARK, BRIGHT, FORGED, NUT, BRONZE, BRASS} from './shapes.mjs';

const forms = p => ({far: p.with.form === 'far', near: p.with.form === 'near', h: hand(p.with.side), out: p.with.idle ? OUT : 0});
export const BASE = {u: [-1.06, .94], w: [.62, 5.14], top: -.49, rim: -.445}, BED = {u: [-.79, .66], w: [.66, 4.86], top: -.19, foot: -.446};
export const SCREWS = [1.43, 2.70, 4.08];
// Steam comes in through the economic valve on the forward flange of the control valve, exhaust goes
// out below it: the first drawn in Fig. 139, the second inferred.
export const PORTS = {steam: {u: .80, w: V.w, z: 1.5266, r: .051, R: .105}, exhaust: {u: .70, w: 3.52, r: .070, top: 1.60}}; // the pipes pass under the beams of B
const VALVE = {r: .168, lo: 1.47, hi: 2.16, pipes: [1.685, 1.985], pipe: .052};

// --- ground plate, bed, bearings, columns, guard --------------------------------------------
export function drawBed(g, p) {
  const {far, near, h, out} = forms(p), n = near ? 24 : far ? 8 : 16, e = far ? 0 : .008;
  g.at(mirrored(h), () => {
    // Ground plate: a tray with a rim and ribs, on teak packing that takes up the slope of the deck.
    const [a, b] = BASE.u, [c, d] = BASE.w; g.mat('store/teak-worn'); const zd = u => deckAt(u) + .002;
    g.loft([[c + .03, 1], [d - .03, 1]].map(([w]) => [[a + .03, zd(a + .03)], [b - .03, zd(b - .03)], [b - .03, -.66], [a + .03, -.66]].map(([u, z]) => [u, w, z])), {closeU: true, flip: true, creaseCol: [0, 1, 2, 3, 4]});
    for (const [w, k] of [[c + .03, 1], [d - .03, -1]]) { const q = [[a + .03, w, zd(a + .03)], [b - .03, w, zd(b - .03)], [b - .03, w, -.66], [a + .03, w, -.66]].map(p => g.vertex(p, [0, -k, 0], [p[0], p[2]])); if (k > 0) { g.tri(q[0], q[1], q[2]); g.tri(q[0], q[2], q[3]); } else { g.tri(q[0], q[2], q[1]); g.tri(q[0], q[3], q[2]); } }
    g.mat(CAST); box(g, [a, c, -.66], [b, d, BASE.top], e);
    for (const [q, r] of [[[a, c], [b, c + .035]], [[a, d - .035], [b, d]], [[a, c], [a + .035, d]], [[b - .035, c], [b, d]]]) box(g, [...q, BASE.top - .02], [...r, BASE.rim], e / 2);
    if (!far) for (let i = 1; i < 6; i++) { const w = c + (d - c) * i / 6; if (Math.abs(w - S.w) > .2) box(g, [a + .03, w - .012, BASE.top - .01], [BED.u[0] - .02, w + .012, BASE.rim - .008], .003); }
    // Three screws that push the bed along: each in a bracket on the forward edge.
    for (const w of SCREWS) {
      g.mat(CAST); g.at(place(0, w, 0), () => { side(g, soft([[b - .03, BASE.top - .16], [b + .06, BASE.top - .16], [b + .06, -.41], [b + .045, -.345], [b - .045, -.345], [b - .06, -.41], [b - .06, BASE.rim]], far ? 0 : .015, 2), -.13, -.05); side(g, soft([[b - .03, BASE.top - .16], [b + .06, BASE.top - .16], [b + .06, -.41], [b + .045, -.345], [b - .045, -.345], [b - .06, -.41], [b - .06, BASE.rim]], far ? 0 : .015, 2), .05, .13); });
      g.mat(NUT); box(g, [b - .045, w - .052, -.46], [b + .045, w + .052, -.355], e); g.at(aim([BED.u[1] + out - .004, w, -.408], [1, 0, 0]), () => {
        const L = b + .13 - BED.u[1] - out; if (far) { drum(g, .03, 0, L, 6); return; }
        const m = Math.round((L - .06) / .02); g.turn([[.05, 0], [.05, .02], ...Array.from({length: m}, (_, i) => [[.024, .025 + i * .02], [.033, .032 + i * .02], [.033, .036 + i * .02]]).flat(), [.026, L - .06], [.026, L], [0, L]], near ? 14 : 8, {crease: 50}); });
    }
  });
  g.at(place(out, 0, 0), () => g.at(mirrored(h), () => {
    // The bed: two girders fore and aft joined by a wall under every bearing, open pits between, where the
    // cranks and the spur wheel go down.
    const [a, b] = BED.u, [c, d] = BED.w, top = BED.top, foot = BED.foot, gap = [S.w - S.width / 2 - .035, S.w + S.width / 2 + .035]; g.mat(CAST);
    box(g, [.40, c, foot], [b, d, top], e);
    for (const [q, r, t] of [[c, gap[0], top], [gap[0] - .01, gap[1] + .01, -.375], [gap[1], d, top]]) box(g, [a, q, foot], [-.62, r, t], e);
    const wall = (q, r) => box(g, [-.63, q, foot], [.41, r, top - .003], 0); wall(c, c + .05); wall(d - .05, d); for (const w of BEARINGS) wall(w - .085, w + .085); box(g, [-.63, 1.40, foot], [.41, 1.46, top - .003], 0);
    if (!far) { g.mat('store/engine-bed-wet'); g.quad([-.62, c + .05, foot + .012], [1.02, 0, 0], [0, d - c - .1, 0], {step: 2}); g.mat(CAST); }
    // Flanges along the foot, with the nuts that hold it down in long holes.
    for (const [q, r] of [[a - .08, a + .02], [b - .02, b + .10]]) box(g, [q, c, foot], [r, d, foot + .035], e / 2);
    if (!far) for (const u of [a - .035, b + .045]) for (const w of [.84, 1.72, 2.38, 3.30, 3.72, 4.46, 4.78]) { if (u > 0 && SCREWS.some(q => Math.abs(q - w) < .2)) continue; g.mat(FORGED); box(g, [u - .04, w - .045, foot + .035], [u + .04, w + .045, foot + .05], .003); g.mat(NUT); hex(g, [u, w, foot + .05], [0, 0, 1], .026, .034); hex(g, [u, w, foot + .084], [0, 0, 1], .025, .022); }
    // Main bearings: foot, cap with two bolts, brasses, oil box.
    for (const w of BEARINGS) {
      g.mat(CAST); side(g, [[-.235, top - .01], [.235, top - .01], [.20, -.16], [.165, -.03], [.165, .004], [.079, .004], ...Array.from({length: 7}, (_, k) => [.079 * Math.cos((k + 1) / 8 * PI), .004 - .079 * Math.sin((k + 1) / 8 * PI)]), [-.079, .004], [-.165, .004], [-.165, -.03], [-.20, -.16]], w - .062, w + .062, {step: 2});
      side(g, [[.165, .008], [.165, .055], [.11, .066], [.07, .128], [-.07, .128], [-.11, .066], [-.165, .055], [-.165, .008], [-.079, .008], ...Array.from({length: 7}, (_, k) => [-.079 * Math.cos((k + 1) / 8 * PI), .008 + .079 * Math.sin((k + 1) / 8 * PI)]), [.079, .008]], w - .062, w + .062, {step: 2});
      if (far) continue; g.mat(NUT); for (const s of [1, -1]) hex(g, [s * .138, w, .058], [0, 0, 1], .022, .028);
      g.mat(BRONZE); for (const s of [1, -1]) g.at(ALONG_W(0, w + s * .068, 0), () => g.turn(s > 0 ? [[.077, -.008], [.10, -.008], [.10, .004], [.077, .008]] : [[.077, -.008], [.10, -.004], [.10, .008], [.077, .008]], n)); g.mat(BRASS); g.at(place(0, w, .127), () => g.turn([[.028, 0], [.028, .03], [.016, .036], [0, .038]], 10));
    }
    drawColumns(g, {far, near, n, e}); drawGuard(g, {far, near, n, e});
  }));
}

function drawColumns(g, {far, near, n, e}) {
  const top = 1.53;
  CYL.forEach((c, i) => {
    // Behind each cylinder a cast column with the guide of the crosshead; the two inner ones carry the
    // cross shaft in a boss.
    g.mat(CAST); const carry = i < 2, back = carry ? [[-.50, top - .03], [-.60, 1.02], [-.70, .80], [-.80, .745], [-1.0, .745], [-1.085, .66], [-1.085, .48], [-1.0, .39], [-.985, .10], [-.985, -.19]] : [[-.50, top - .03], [-.60, .90], [-.70, .30], [-.74, -.19]];
    const front = [[-.44, -.19], [-.44, .05], [-.41, .40], [-.30, .50], [-.235, .56], [-.235, top - .03]], out = soft([...back, ...front], far ? 0 : [0, .1, .06, .05, .06, .06, .06, .05, ...Array(12).fill(.03)].slice(0, back.length + front.length).map((v, j, l) => j === 0 || j === l.length - 1 ? 0 : v), 3);
    side(g, out, c - .10, c + .10, {holes: carry ? [ring(.088, far ? 10 : 20, [SHAFT_U, CROSS_Z]), ...far ? [] : [soft([[-.42, 1.28], [-.38, .72], [-.52, .72], [-.56, .92]], .04, 3)]] : far ? [] : [soft([[-.40, 1.22], [-.36, .66], [-.52, .52], [-.545, .82]], .04, 3)], bevel: 0});
    box(g, [-.58, c - .21, top - .035], [-.165, c + .21, top], e); box(g, [carry ? -1.01 : -.80, c - .18, -.19], [-.41, c + .18, -.145], e);
    // Guide: a plate with two strips that hold the slipper to it.
    g.mat(CAST); box(g, [-.24, c - .19, .505], [-.206, c + .19, 1.32], e / 2); if (!far) { box(g, [-.30, c - .11, .52], [-.235, c + .11, 1.30], 0); g.mat(FORGED); for (const s of [1, -1]) { box(g, [-.206, ...[c + s * .157, c + s * .19].sort((q, r) => q - r).slice(0, 1), .52], [-.158, Math.max(c + s * .157, c + s * .19), 1.31], .003); } }
    if (carry && !far) { g.mat(CAST); for (const s of [1, -1]) lathe(g, SHAFT_U, CROSS_Z, s > 0 ? [[.088, c + .095], [.165, c + .095], [.165, c + .185], [.155, c + .195], [.088, c + .195]] : [[.088, c - .195], [.155, c - .195], [.165, c - .185], [.165, c - .095], [.088, c - .095]], n + 6); g.mat(BRONZE); for (const s of [1, -1]) lathe(g, SHAFT_U, CROSS_Z, s > 0 ? [[.0865, c + .19], [.108, c + .19], [.108, c + .204], [.0865, c + .204]] : [[.0865, c - .204], [.108, c - .204], [.108, c - .19], [.0865, c - .19]], n); g.mat(BRASS); g.at(place(SHAFT_U, c, .74), () => g.turn([[.03, 0], [.03, .035], [.018, .042], [0, .044]], 10)); }
    if (!far) { g.mat(NUT); for (const u of [-.55, -.19]) for (const s of [1, -1]) hex(g, [u, c + s * .175, top - .035], [0, 0, -1], .02, .026); for (const u of [carry ? -.97 : -.77, -.45]) for (const s of [1, -1]) hex(g, [u, c + s * .15, -.145], [0, 0, 1], .02, .026); }
    // In front a turned column of wrought steel, raking in to a lug on the cylinder.
    const P = [.545, c, -.19], T = [.395, c, 1.555], d = [T[0] - P[0], 0, T[2] - P[2]]; g.mat(BRIGHT); g.at(aim(P, d), () => g.turn([[.075, 0], [.075, .03], [.052, .045], [.049, .09], [.046, .9], [.043, 1.66], [.043, 1.69], [.062, 1.70], [.062, 1.735], [.036, 1.74], [.036, 1.752]], near ? 18 : far ? 7 : 12)); g.mat(FORGED); box(g, [.46, c - .12, -.192], [.63, c + .12, -.155], e / 2);
    if (!far) { g.mat(NUT); for (const s of [1, -1]) hex(g, [.545, c + s * .092, -.155], [0, 0, 1], .02, .026); hex(g, [.357, c, 1.965], [-.086, 0, 1], .05, .06); }
  });
  // Between the columns, over the spur wheel: distance pieces with flanges, as the front view and plan draw them.
  g.mat(CAST); for (const [a, b] of [[CYL[0] + .10, CYL[1] - .10], [CYL[1] + .10, CYL[2] - .10]]) { const m = (a + b) / 2, u = -.39, z = 1.425; lathe(g, u, z, [[.095, a - .01], [.095, a + .02], [.062, a + .03], [.062, m - .03], [.095, m - .024], [.095, m - .002], [.095, m + .002], [.095, m + .024], [.062, m + .03], [.062, b - .03], [.095, b - .02], [.095, b + .01]], far ? 8 : n); if (!far) { g.mat(NUT); for (const s of [1, -1]) g.at({...ALONG_W(u, m + s * .024, z), ...(s < 0 ? {X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0]} : {})}, () => studs(g, .078, 6, .01, .014)); g.mat(CAST); } }
}

// The guard is one casting: a leg forward of the bevel wheel that arches over wheel and pinion, carries
// the top bearing of the upright shaft and is tied to the first column. Fig. 140 has the name of the
// ship on it, chalked or painted for the picture: left out.
function drawGuard(g, {far, near, n, e}) {
  const lo = .75, hi = 1.27, arc = [[.635, -.19], [.625, .10], [.585, .42], [.50, .70], [.37, .88], [.20, 1.02], [.02, 1.115], [-.18, 1.158], [-.40, 1.164]], smooth = far ? arc.filter((_, i) => i % 2 === 0) : arc;
  const inner = [[-1.13, 1.164], [-1.15, 1.14], [-1.15, .865], [-.52, .865], [-.20, .82], [-.02, .70], [.085, .50], [.10, .30], [.10, -.19]];
  g.mat(CAST); side(g, [...smooth, ...inner], lo, hi, {bevel: far ? 0 : .012, step: .5});
  g.mat(CAST); box(g, [-.02, .66, -.19], [.69, 1.41, -.10], e); if (!far) { box(g, [-.02, .66, -.095], [.69, 1.41, -.055], .006); g.mat(NUT); for (const u of [.04, .25, .46, .645]) for (const w of [.695, 1.365]) hex(g, [u, w, -.055], [0, 0, 1], .02, .026); for (const w of [.86, 1.02, 1.18]) hex(g, [.66, w, -.055], [0, 0, 1], .018, .024);
    g.mat(CAST); for (const w of [.70, 1.30]) for (const u of [.20, .46]) side(g, [[u - .04, -.056], [u + .04, -.056], [u, .16]], w - .0 - (w < 1 ? 0 : .032), w + (w < 1 ? .052 : .0), {step: 1}); }
  // Top bearing and its cover; footstep on the bed.
  g.mat(CAST); g.at(place(SHAFT_U, HALF_W, 0), () => {
    g.turn([[.125, .845], [.19, .845], [.20, .866], [.20, .87]], n + 6); g.turn([[.205, 1.16], [.205, 1.205], [.17, 1.225], [.145, 1.225], [.145, 1.27], [.13, 1.28], [0, 1.285]], n + 6); if (!far) { g.mat(NUT); g.at(place(0, 0, 1.205), () => studs(g, .188, 8, .012, .018)); g.mat(CAST); }
    g.turn([[.26, BED.foot], [.26, -.40], [.235, -.38], [.20, -.18], [.20, -.075], [.225, -.065], [.225, -.03], [.165, -.03], [.165, -.024], [.125, -.024]], n + 8); if (!far) { g.mat(NUT); g.at(place(0, 0, -.03), () => studs(g, .197, 8, .013, .02)); g.mat(CAST); for (let i = 0; i < 6; i++) g.at(place(0, 0, 0, i / 6 * TAU), () => g.at(SIDE(), () => slab(g, [[.19, -.39], [.255, -.39], [.21, -.08], [.19, -.08]], -.012, .012))); }
  });
  box(g, [SHAFT_U - .27, HALF_W - .27, BED.foot], [BED.u[0] + .02, HALF_W + .27, -.38], e);
  // The tube to the first column, a flange at either end and ribs between.
  g.mat(CAST); const u = -.40, z = 1.005; lathe(g, u, z, [[.165, 1.262], [.165, 1.31], [.12, 1.335], [.105, 1.40], [.105, 1.99], [.12, 2.05], [.15, 2.075], [.15, 2.105]], n + 4);
  if (!far) { for (const a of [0, PI / 2, PI, 1.5 * PI]) g.at(ALONG_W(u, 0, z), () => g.at(place(0, 0, 0, a), () => g.at(SIDE(), () => slab(g, [[.095, 1.30], [.155, 1.305], [.125, 1.42], [.125, 1.96], [.142, 2.085], [.095, 2.09]], -.012, .012)))); g.mat(NUT); g.at(ALONG_W(u, 1.31, z), () => studs(g, .146, 8, .012, .016)); }
}

// --- cylinders, chests, control valve -------------------------------------------------------
export function drawCylinders(g, p) {
  const {far, near, h, out} = forms(p), n = near ? 40 : far ? 10 : 24, e = far ? 0 : .006;
  g.at(place(out, 0, 0), () => g.at(mirrored(h), () => {
    CYL.forEach((c, i) => {
      const v = CHEST[i]; g.mat(CAST);
      // Barrel lagged and cased in sheet, with bands; covers with their studs.
      g.at(place(0, c, 0), () => {
        g.turn([[.07, 1.545], [.24, 1.555], [.292, 1.565], [.292, 1.605], [.268, 1.612], [.268, 2.165], [.292, 2.172], [.292, 2.21], [.285, 2.214]], n);
        g.mat(CAST); g.turn([[.287, 2.216], [.287, 2.25], [.27, 2.256], [.19, 2.258], [.12, 2.275], [0, 2.279]], n); if (!far) { g.mat(NUT); g.at(place(0, 0, 2.252), () => studs(g, .262, near ? 14 : 12, .014, .024)); g.at(place(0, 0, 1.566, 0, {mirror: true}), () => { for (let k = 0; k < 10; k++) { const t = (k + .5) / 10 * TAU; hex(g, [.262 * Math.cos(t), .262 * Math.sin(t), 0], [0, 0, -1], .013, .018); } }); }
        if (!far) { g.mat(FORGED); for (const z of [1.70, 1.89, 2.08]) g.turn([[.2675, z - .014], [.2715, z - .012], [.2715, z + .012], [.2675, z + .014]], n); }
        // Stuffing box and gland of the piston rod.
        g.mat(CAST); g.turn([[.036, 1.47], [.072, 1.47], [.086, 1.478], [.086, 1.55]], far ? 8 : 16); g.mat(BRONZE); g.turn([[.036, 1.395], [.05, 1.395], [.05, 1.42], [.09, 1.424], [.09, 1.446], [.045, 1.45], [.045, 1.475]], far ? 8 : 16); if (!far) { g.mat(BRIGHT); for (const s of [1, -1]) rodTo(g, [0, s * .072, 1.405], [0, s * .072, 1.48], .009, 6); }
        g.mat(BRASS); if (!far) { drum(g, .02, 2.275, 2.31, 8); }
      });
      // Bracket to the after column, and the lug over the forward one.
      g.mat(CAST); side(g, [[-.18, 1.53], [-.575, 1.53], [-.575, 1.575], [-.50, 1.63], [-.24, 2.12], [-.18, 2.12]], c - .16, c + .16, {step: .6}); g.at(place(.383, c, 0), () => g.turn([[.036, 1.558], [.072, 1.558], [.072, 1.93], [.036, 1.94]], far ? 7 : 14)); box(g, [.20, c - .05, 1.58], [.35, c + .05, 1.92], 0);
      // Valve chest, a barrel for a piston valve, inboard of its cylinder and one casting with it.
      g.mat(CAST); box(g, [-.12, v + .10, 1.60], [.12, c - .20, 2.17], 0); g.at(place(0, v, 0), () => {
        g.turn([[.04, 1.53], [.150, 1.545], [.172, 1.552], [.172, 1.585], [.150, 1.592], [.150, 2.13], [.172, 2.137], [.172, 2.17], [.168, 2.173], [.168, 2.20], [.155, 2.206], [.10, 2.21], [0, 2.225]], far ? 9 : n - 6);
        if (!far) { g.mat(NUT); g.at(place(0, 0, 2.202), () => studs(g, .150, 8, .011, .018)); } g.mat(BRONZE); g.turn([[.021, 1.44], [.034, 1.44], [.034, 1.455], [.058, 1.458], [.058, 1.474], [.03, 1.477], [.03, 1.50], [.052, 1.505], [.052, 1.548]], far ? 6 : 12);
      });
      // Drain cocks at the foot of each cylinder, on a rail that carries the water off.
      if (!far) { g.mat(BRASS); rodTo(g, [.10, c + .20, 1.60], [.10, c + .20, 1.50], .010, 8); g.at(aim([.10, c + .20, 1.53], [1, 0, 0]), () => drum(g, .016, -.02, .03, 8)); rodTo(g, [.13, c + .20, 1.53], [.14, c + .20, 1.60], .005, 5); }
    });
    // The cocks blow into one rail, which goes down at the outer end and drips into the tray of the ground plate: inferred.
    if (!far) { const u = .20, z = 1.53, w1 = CYL[2] + .53, w0 = CYL[0] + .20, r = .05, turn = Array.from({length: 5}, (_, k) => { const t = k / 4 * PI / 2; return [u, w1 - r + r * Math.sin(t), z - r + r * Math.cos(t)]; }); g.mat('store/copper-dull'); g.tube([[u, w0 - .02, z], ...turn, [u, w1, -.30]], .011, near ? 12 : 8, {caps: true}); for (const c of CYL) rodTo(g, [.125, c + .20, z], [u, c + .20, z], .009, 8); g.mat(FORGED); box(g, [u - .02, BED.w[1] - .01, -.235], [u + .02, w1 + .014, -.215], .002); }
    // Control valve: an upright barrel forward of the chests. Two passages run from it to every
    // chest; which of them has the steam is the way the engine turns.
    const O = [V.u, V.w], q = VALVE; g.mat(CAST); g.at(place(...O, 0), () => {
      g.turn([[.05, q.lo - .02], [.20, q.lo - .015], [.20, q.lo + .025], [q.r, q.lo + .032], [q.r, q.hi - .032], [.19, q.hi - .025], [.19, q.hi], [.186, q.hi + .003], [.186, q.hi + .032], [.15, q.hi + .037], [0, q.hi + .05]], n - 4);
      if (!far) { g.mat(NUT); g.at(place(0, 0, q.hi + .032), () => studs(g, .166, 10, .011, .018)); g.mat(CAST); for (const z of q.pipes) g.turn([[q.r - .01, z - .075], [q.r + .012, z - .06], [q.r + .012, z + .06], [q.r - .01, z + .075]], n - 4); }
      g.mat(BRONZE); g.turn([[.019, q.lo - .11], [.032, q.lo - .11], [.032, q.lo - .095], [.06, q.lo - .09], [.06, q.lo - .072], [.03, q.lo - .068], [.03, q.lo - .05], [.055, q.lo - .045], [.055, q.lo - .015]], far ? 6 : 14); });
    const neck = (o, dir, r, L, R) => { g.mat(CAST); g.at(aim(o, dir), () => g.turn([[r * 1.35, 0], [r * 1.12, L * .4], [r * 1.12, L - .024], [R, L - .022], [R, L - .001], [r, L]], far ? 8 : 18)); if (!far) { g.mat(NUT); g.at(aim(o, dir), () => { g.at(place(0, 0, L - .022, 0, {mirror: true}), () => { for (let k = 0; k < 6; k++) { const t = (k + .5) / 6 * TAU; hex(g, [(R - .02) * Math.cos(t), (R - .02) * Math.sin(t), 0], [0, 0, -1], .012, .016); } }); }); } };
    const flangeOn = (o, dir, r, R) => { g.mat(CAST); g.at(aim(o, dir), () => { g.turn([[r, .001], [R, .001], [R, .022], [r * 1.1, .024], [r * 1.02, .05]], far ? 8 : 18); if (!far) { g.mat(NUT); g.at(place(0, 0, .022, .5), () => studs(g, R - .02, 6, .012, .018)); } }); };
    for (const z of q.pipes) {
      const r = q.pipe, R = .1; neck([.14, CHEST[1], z], [1, 0, 0], r, .10, R); g.mat(CAST); g.tube([[.24, CHEST[1], z], [.32, CHEST[1] + .02, z], [.44, V.w, z]], r * 1.1, far ? 7 : 14); flangeOn([.24, CHEST[1], z], [1, 0, .0001], r, R);
      for (const [to, s] of [[0, -1], [2, 1]]) {
        const w = CHEST[to], a = V.w + s * .265; neck([V.u, V.w + s * .10, z], [0, s, 0], r, .165, R); neck([.12, w, z], [1, 0, 0], r, .12, R); flangeOn([V.u, a, z], [0, s, 0], r, R); flangeOn([.24, w, z], [1, 0, 0], r, R);
        g.mat('store/copper-dull'); const bend = .22, path = [[V.u, a + s * .02, z], [V.u, w - s * bend, z], ...Array.from({length: far ? 3 : 7}, (_, k, m = far ? 4 : 8) => { const t = (k + 1) / m * PI / 2; return [V.u - bend * (1 - Math.cos(t)), w - s * bend * (1 - Math.sin(t)), z]; }), [V.u - bend, w, z], [.26, w, z]]; g.tube(path, r, far ? 7 : near ? 20 : 14);
      }
    }
    // Forward, the flange for Brown's economic valve; below, out of the barrel, the exhaust.
    const st = PORTS.steam, ex = PORTS.exhaust; g.mat(CAST); g.at(aim([V.u + .12, V.w, st.z], [1, 0, 0]), () => g.turn([[.10, 0], [.078, .035], [.072, st.u - V.u - .15], [st.R, st.u - V.u - .148], [st.R, st.u - V.u - .121], [st.r, st.u - V.u - .12]], n - 4)); if (!far) { g.mat(NUT); g.at(aim([st.u - .029, V.w, st.z], [-1, 0, 0]), () => studs(g, st.R - .017, 8, .011, .016)); }
    g.mat(CAST); g.at(place(ex.u, ex.w, 0), () => g.turn([[ex.r, ex.top - .11], [.125, ex.top - .11], [.125, ex.top - .085], [ex.r * 1.15, ex.top - .08], [ex.r * 1.15, ex.top + .05], [ex.r * .8, ex.top + .09], [0, ex.top + .10]], far ? 8 : 18)); g.tube([[V.u + .06, V.w + .08, ex.top], [ex.u, ex.w, ex.top]], ex.r * 1.12, far ? 7 : 16);
    // The bracket that holds the collar of the screw, hung from the cover of the barrel.
    g.mat(FORGED); const z0 = CROSS_Z - H2.teeth[0] * H2.module / 2; side(g, soft([[V.u + .155, q.lo + .02], [V.u + .195, q.lo + .02], [V.u + .195, z0 - .125], [V.u + .03, z0 - .125], [V.u + .03, z0 - .085], [V.u + .155, z0 - .085]], far ? 0 : .03, 3), V.w - .028, V.w + .028, {step: 1}); g.mat(BRONZE); g.at(place(...O, 0), () => g.turn([[.022, z0 - .135], [.05, z0 - .135], [.05, z0 - .06], [.022, z0 - .058]], far ? 6 : 14));
    // Bearing of the small shaft, on a pillar from the bed, as the side view draws it.
    if (!far) { g.mat(BRONZE); g.at(aim([.36, V.w, CROSS_Z], [1, 0, 0]), () => g.turn([[.019, -.03], [.036, -.03], [.036, .03], [.019, .03]], 14)); g.mat(FORGED); rodTo(g, [.36, V.w, -.19], [.36, V.w, CROSS_Z - .034], .022, 10); g.at(place(.36, V.w, -.19), () => g.turn([[.055, 0], [.055, .016], [.022, .022]], 12)); }
  }));
}
void eyeAt; void eccAt; void LEVER; void ahead; void AHEAD;
