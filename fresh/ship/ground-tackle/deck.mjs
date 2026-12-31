// What stands on the open deck: capstan, cable holder with its box, stands with hand wheels.
// Radii and heights are read off Rau's plate of Olympic's forecastle through the fitted camera
// (out/ground-tackle/camera2.py) and Fig. 33 of The Shipbuilder 1911; see numbers.mjs.
import {CAP, HOLD, HOLDER, CABLE, TAU, RAD} from './numbers.mjs';
import {place, PI, aim, drum, studs, slab, box, rodTo, hex, ring, soft, FORGED, NUT} from '../steering/shapes.mjs';

const BLACK = 'store/black-paint-cast', GREY = 'store/grey-paint', BRASS = 'store/brass-satin', DARK = 'store/iron-japanned';
const mix = (a, b, t) => a + (b - a) * t;

// The drum of a capstan: skirt, waist with whelps so low that they only show as soft waves, and the
// broad flat disc on top that keeps the ropes on. `scale` for the lower drums, z 0 at its foot.
export function drumBody(g, {far, near, scale: k = 1}) {
  const m = far ? 16 : near ? 96 : 48, W = 8, {skirt, waist, neck, disc, top, rim} = CAP;
  // [height, radius, depth of the wave between two whelps]
  const rows = [[rim[0], skirt - .012, 0], [rim[0] + .012, skirt, 0], [rim[1] - .012, skirt, 0], [rim[1], skirt - .010, 0], [rim[1] + .035, .530, .002], [.315, .468, .006], [.375, .424, .009], [.445, .400, .010], [.52, waist, .010], [.62, waist + .008, .009], [.72, waist + .024, .007], [.80, neck - .010, .004], [.855, neck, 0], [.868, neck + .012, 0]];
  const pick = far ? rows.filter((_, i) => [0, 2, 3, 6, 8, 12].includes(i)) : rows;
  g.mat(BLACK); g.loft(pick.map(([z, r, d]) => Array.from({length: m}, (_, i) => { const t = i / m * TAU, q = r - d * (.5 - .5 * Math.cos(W * t)); return [q * k * Math.cos(t), q * k * Math.sin(t), z * k]; })), {closeU: true, creaseRow: far ? [1, 2] : [1, 2, 3]});
  g.turn([[.09, rim[0] + .004], [skirt - .012, rim[0]]].map(([r, z]) => [r * k, z * k]), m / 2); // underside
  g.mat(BRASS); g.turn([[neck - .02, .866], [disc - .03, .872], [disc - .006, .884], [disc, .898], [disc - .006, .912], [disc - .03, top - .006], [disc * .6, top + .010], [.075, top + .018], [.072, top + .030], [.060, top + .036], [0, top + .038]].map(([r, z]) => [r * k, z * k]), far ? 16 : near ? 64 : 36);
  if (far) return;
  // The plugs of the two screws that hold the disc, and two slots at the foot of the body (Fig. 33, near).
  g.mat(DARK); for (const t of [.35, .62]) g.at(place(0, 0, 0, t * PI), () => g.box([(skirt - .010) * k - .10, -.016, (rim[1] + .010) * k], [(skirt - .010) * k - .055, .016, (rim[1] + .030) * k], {step: 1}));
  g.mat(NUT); g.at(place(0, 0, (top + .036) * k), () => g.turn([[.026, 0], [.026, .018], [.020, .022], [0, .022]], 6));
}
export function drawCapstan(g, p) {
  const far = p.with.form === 'far', near = p.with.form === 'near', o = {far, near}, [R1, R0] = [CAP.ring[0], CAP.ring[1]];
  // Two rings of the bed on the deck, a pawl ring between them and the skirt.
  g.mat(BLACK); g.turn([[R1, -.03], [R1, .030], [R1 - .012, .042], [R0 + .004, .044], [R0, .052], [R0, .078], [R0 - .012, .088], [.60, .090], [.58, .098], [.09, .099]], far ? 16 : near ? 72 : 40, {crease: 40});
  if (near) { g.mat(NUT); g.at(place(0, 0, .043), () => studs(g, (R1 + R0) / 2 + .001, 16, .0085, .008)); }
  p.move('drum', () => drumBody(g, o));
}

// ---------------------------------------------------------------------- cable holder
// Box with a rounded edge, wider aft; its brake and clutch gear shows under an arch in the after side.
export function drawHolder(g, p) {
  const far = p.with.form === 'far', near = p.with.form === 'near', h = p.with.side === 'port' ? 1 : -1, n = far ? 14 : near ? 48 : 28, M = place(0, 0, 0, 0, {mirror: h < 0});
  const {box: top, a, b} = HOLD, first = p.with.first ?? 0;
  g.at(M, () => {
    // y runs outboard here. The outline follows the plan of the forecastle: 1.92 by 1.86, a corner off at each side aft.
    const arch = {y: -.42, w: .26, h: .235}, out = soft([[a[0], -a[1]], [b[0], -.93], [b[0], .62], [b[0] - .28, .93], [a[0], a[1]]], [.09, .06, .05, .06, .14], far ? 1 : 5), shrink = d => out.map(([x, y]) => [mix(x, .1, d), mix(y, 0, d)]);
    const row = (d, z) => shrink(d).map(([x, y]) => [x, y, z]);
    g.mat(BLACK);
    if (far) { g.loft([row(0, -.02), row(0, top - .03), row(.03, top)], {closeU: true}); g.mat(GREY); g.fill(shrink(.03), ([x, y]) => [x, y, top], {step: 1}); }
    else {
      // The after side is left open where the arch stands, and closed round it by a plate with that hole.
      const x0 = a[0]; g.loft([row(0, -.02), row(0, .045), row(0, top - .035), row(.012, top - .012), row(.035, top)].map(r => r), {closeU: true, creaseRow: [2]});
      g.mat(GREY); g.fill(shrink(.035), ([x, y]) => [x, y, top + .0005], {step: .5});
      // A bright angle along the edge, as both pictures show it.
      g.mat('store/steel-oiled'); g.loft([row(.010, top - .010), row(.030, top + .004), row(.048, top + .003)], {closeU: true});
      // The arch: a hood that stands out abaft the box, over the end of the brake band, its screw and the bright treadle.
      const A = q => Array.from({length: 13}, (_, i) => { const t = PI - i / 12 * PI; return [arch.y + (arch.w + q) * Math.cos(t), .02 + (arch.h + q) * Math.sin(t) * 1.02]; });
      g.mat(BLACK); g.loft([[-.02, .03], [-.19, .03], [-.20, .018], [-.20, 0], [-.19, -.003], [-.02, -.003]].map(([dx, q]) => A(q).map(([y, z]) => [x0 + dx, y, z])), {creaseRow: [1, 4], both: true});
      g.mat(DARK); g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [x0 - .004, 0, 0], flip: false}, () => slab(g, A(-.002), -.002, .002, {step: 1}));
      g.mat('store/steel-dressed'); g.box([x0 - .13, arch.y - .10, .105], [x0 - .115, arch.y + .10, .165], {bevel: .004}); g.mat(NUT); for (const s of [1, -1]) hex(g, [x0 - .13, arch.y + s * .07, .135], [-1, 0, 0], .014, .018);
      g.mat('store/steel-turned~1'); rodTo(g, [x0 - .005, arch.y, .135], [x0 - .17, arch.y, .135], .017, 10); g.at(aim([x0 - .175, arch.y, .135], [-1, 0, 0]), () => g.turn([[0, -.03], [.040, -.03], [.040, .015], [.03, .02], [0, .02]], 6));
      g.mat(BRASS); g.tube(Array.from({length: 13}, (_, i) => { const t = i / 12 * PI; return [x0 - .16 - .05 * Math.sin(t), arch.y - .10 * Math.cos(t), .055]; }), .012, 7, {caps: true});
      if (near) { g.mat(NUT); for (const [x, y] of [[-.55, .72], [-.55, 0], [-.55, -.82], [.15, -.85], [.80, -.82], [.80, 0], [.72, .58], [.1, .85]]) hex(g, [x, y, top + .001], [0, 0, 1], .017, .016); }
    }
    // Pedestal under the holder, fast on the box, with the ring in which the brake band lies.
    g.mat(BLACK); g.turn([[.60, top - .01], [.60, top + .020], [.585, top + .028], [.42, top + .030]], n);
  });
  const snug = CABLE.snugs, rh = HOLDER.r, zc = HOLDER.chain, cr = HOLD.rim, [r0, r1] = HOLD.rimZ;
  p.move('holder', () => {
    // Lower flange, waist for the cable, eight-sided rim with hollowed sides.
    g.mat(BLACK); g.turn([[.10, top + .032], [.52, top + .032], [.52, top + .046], [.44, top + .052], [.375, top + .075], [.352, zc - .06], [.352, zc + .06], [.375, zc + .13], [.44, r0 - .02], [.50, r0]], n, {crease: 30});
    const side = 8, m = far ? 16 : 64, R = (t, q) => { const u = ((t / TAU * side) % 1 + 1) % 1 - .5; return q * (1 - .072 * (1 - (2 * Math.abs(u)) ** 2.2)); }, edge = (q, z) => Array.from({length: m}, (_, i) => { const t = i / m * TAU + first; return [R(t, q) * Math.cos(t), R(t, q) * Math.sin(t), z]; });
    g.loft([edge(.50, r0), edge(cr - .012, r0), edge(cr, r0 + .012), edge(cr, r1 - .012), edge(cr - .012, r1), edge(.545, r1)], {closeU: true, creaseRow: [1, 4]});
    // A snug in every second link: those that stand on edge.
    for (let k = 0; k < snug; k++) g.at(place(0, 0, zc, first + k / snug * TAU), () => { if (far) { g.box([.34, -.06, -.10], [.44, .06, .10], {step: 1}); return; } g.loft([[.335, .085, .150], [.405, .075, .135], [.450, .055, .105], [.462, .035, .080]].map(([x, y, z]) => soft([[-y, -z], [y, -z], [y, z], [-y, z]], .02, 3).map(([u, v]) => [x, u, v])), {closeU: true}); g.fill(soft([[-.035, -.080], [.035, -.080], [.035, .080], [-.035, .080]], .02, 3), ([u, v]) => [.462, u, v], {step: 1}); });
    // Rings between rim and dome.
    g.turn([[.55, r1 - .002], [.535, r1 + .010], [.520, r1 + .012], [.520, r1 + .022], [.500, r1 + .026]], n);
  });
  p.move('spindle', () => {
    const D = HOLD.dome, z = r1 + .022, w = HOLD.wheel, t = HOLD.top;
    g.mat(BLACK); g.turn([[D + .02, z], [D + .02, z + .010], [D, z + .014], [D - .003, z + .050], [D - .025, z + .080], [D - .06, z + .092], [.16, z + .094]], n);
    if (!far) { g.mat(DARK); for (let i = 0; i < 8; i++) g.at(place(0, 0, 0, i / 8 * TAU + .2), () => g.box([D - .02, -.022, z + .026], [D + .001, .022, z + .042], {step: 1})); }
    // The wheel by which the holder is taken in and out of gear: eight long holes for a bar, boss and nut.
    const holes = far ? [] : Array.from({length: 8}, (_, i) => { const c = i / 8 * TAU, q = [.185, .365]; return soft([[q[0], -.030], [q[1], -.085], [q[1] + .012, 0], [q[1], .085], [q[0], .030]].map(([x, y]) => [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)]), [.02, .05, 0, .05, .02], near ? 5 : 3); });
    g.mat('store/steel-oiled'); slab(g, ring(w - .012, n), t - .042, t - .012, {holes, step: 1, bevel: .003}); g.turn([[w - .013, t - .044], [w - .004, t - .046], [w, t - .036], [w, t - .012], [w - .004, t - .004], [w - .014, t - .004], [w - .018, t - .013]], n);
    g.mat(BLACK); g.turn([[.10, z + .092], [.10, t - .04], [.135, t - .012], [.135, t + .006], [.118, t + .014], [.062, t + .016]], n); g.mat(FORGED); g.turn([[.062, t + .014], [.062, t + .048], [.052, t + .054], [.035, t + .054], [.035, t + .072], [.030, t + .076], [0, t + .076]], 6, {crease: 25});
  });
}

// ------------------------------------------------------------- stands with hand wheels
// Rau shows three kinds abaft the windlass: a tall cone with a small wheel, a low stand under a
// black wheel with a cross of lugs, and a low stand under a light wheel with six spokes, one of them with a crank handle.
export const STAND = {tall: .84, low: .37};
export function drawStand(g, p) {
  const far = p.with.form === 'far', near = p.with.form === 'near', n = far ? 8 : near ? 24 : 14, {kind, handle} = p.with;
  const wheel = (R, r, spokes, mat, z) => { g.mat(mat); const m = far ? 12 : near ? 40 : 24; g.tube(Array.from({length: m + 1}, (_, i) => { const t = i / m * TAU; return [R * Math.cos(t), R * Math.sin(t), z]; }), r, far ? 4 : 8); for (let i = 0; i < spokes; i++) { const t = i / spokes * TAU; rodTo(g, [.02 * Math.cos(t), .02 * Math.sin(t), z], [R * Math.cos(t), R * Math.sin(t), z], r * .7, far ? 3 : 6); } g.at(place(0, 0, z), () => g.turn([[0, -.022], [.030, -.022], [.030, .016], [.018, .020], [.018, .034], [0, .036]], far ? 6 : 12)); };
  if (kind === 'tall') {
    const H = STAND.tall; g.mat(BLACK); g.turn([[.18, -.02], [.18, .018], [.172, .026], [.098, .030], [.092, .05], [.055, .50], [.040, H - .10], [.052, H - .085], [.052, H - .04], [.030, H - .034]], n + 4, {crease: 35});
    if (!far) { g.mat(NUT); studs(g, .145, 8, .016, .022, .026); }
    p.move('wheel', () => { g.mat(FORGED); drum(g, .016, H - .06, H, far ? 5 : 10); wheel(.13, .011, 5, 'store/steel-oiled', H); });
    return;
  }
  const H = STAND.low; g.mat(BLACK); g.turn([[.125, -.02], [.125, .016], [.115, .024], [.085, .030], [.072, .07], [.066, .16], [.040, .19], [.034, H - .09], [.046, H - .08], [.046, H - .05], [.026, H - .045]], n + 2, {crease: 35});
  if (!far) { g.mat(NUT); studs(g, .102, 6, .012, .016, .024); g.mat(BLACK); g.box([.055, -.030, .075], [.115, .030, .15], {bevel: .006}); } // a small box on its side: seen, its use not known
  p.move('wheel', () => {
    g.mat(FORGED); drum(g, .017, H - .07, H, far ? 5 : 10);
    if (kind === 'brake') { wheel(.23, .015, 4, DARK, H); if (!far) { g.mat(DARK); for (let i = 0; i < 4; i++) g.at(place(0, 0, H, i * PI / 2 + PI / 4), () => { g.box([-.01, -.022, .012], [.135, .022, .030], {bevel: .004}); g.box([.095, -.032, .028], [.140, .032, .046], {bevel: .004}); }); } }
    else { wheel(.235, .012, 6, 'store/steel-oiled', H); if (handle && !far) { g.mat('store/steel-oiled'); g.at(place(.225, 0, H), () => g.turn([[.009, 0], [.009, .02], [.016, .035], [.019, .08], [.014, .11], [0, .113]], 10)); } }
  });
}
void box; void RAD;
