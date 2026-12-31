// The winch right forward on C with the steel hawser of the centre anchor. Place, drum and the
// cylinder with its rod on either side: NARA 5722336, plan of C. Rope: The Shipbuilder 1911,
// p0330. All else inferred, after steam winches of the date; numbers.mjs.
import {HW, G1, G2, ROPE, layerR, hwPin, hwHead, TAU} from './numbers.mjs';
import {LOOK, fan} from './engine.mjs';
import {place, PI, aim, drum, studs, slab, side, box, lathe, shaftW, rodTo, hex, onRod, ring, soft, SIDE, CAST, BRIGHT, OILED, FORGED, NUT, BRONZE, TEETH, BRASS} from '../steering/shapes.mjs';

const FRAME = 1.26, BAR = .086; // side frames from the middle line; slide bars from the axis of the cylinder
export const HPORTS = {steam: [HW.crank[0] - 1.36, -.45, .21], exhaust: [HW.crank[0] - 1.26, .15, .115]}; // where the network ends, on the cross pipes under the drum
export function drawWinch(g, p) {
  const o = LOOK(p), {far, near, n} = o, W = p.works, move = (a, f) => p.move(a, f), e = far ? 0 : .006, [dx, dz] = HW.drum, [sx, sz] = HW.second, [cx, cz] = HW.crank, T = HW.throw;
  // Bed: two girders fore and aft under the frames, two athwart.
  g.mat('store/teak-worn'); for (const s of [1, -1]) box(g, [-1.30, s * FRAME - .13, -.06], [2.12, s * FRAME + .13, .001], 0);
  g.mat(CAST); for (const s of [1, -1]) box(g, [-1.32, s * FRAME - .15, 0], [2.14, s * FRAME + .15, .07], e); for (const x of [-1.22, 1.98]) box(g, [x - .10, -FRAME - .14, .005], [x + .10, FRAME + .14, .065], e);
  if (!far) { g.mat(NUT); for (const s of [1, -1]) for (let x = -1.22; x < 2.1; x += .40) for (const q of [1, -1]) hex(g, [x, s * FRAME + q * .125, .07], [0, 0, 1], .014, .018); }
  for (const s of [1, -1]) {
    // Side frame: one casting with two windows, in which the three shafts lie.
    const out = [[-.95, .07], [2.05, .07], [2.05, .16], [1.93, cz - .07], [cx + .17, cz + .02], [cx - .17, cz + .02], [sx + .20, sz + .02], [sx - .20, sz + .02], [dx + .22, dz + .02], [dx - .22, dz + .02], [-.36, dz - .25]], windows = far ? [] : [soft([[-.55, .20], [.20, .20], [.05, .72], [-.16, .72]], .06, 3), soft([[.44, .20], [1.30, .20], [1.24, .46], [.95, .66], [.42, .72]], .06, 3)];
    g.mat(CAST); g.at(SIDE(), () => slab(g, far ? out : soft(out, [0, 0, .02, .05, .01, .01, .01, .01, .01, .01, .08], 3), -s * FRAME - .03, -s * FRAME + .03, {holes: windows, step: 1}));
    for (const [x, z, r] of [[dx, dz, .10], [sx, sz, .07], [cx, cz, .062]]) {
      const R = r + .05, arch = fan(far ? 3 : 9, t => [x + R * Math.cos(t * PI), z + .022 + (R - .02) * Math.sin(t * PI)]);
      g.mat(CAST); side(g, [[x + R + .05, z + .021], [x + R + .05, z + .05], ...arch.slice(1, -1), [x - R - .05, z + .05], [x - R - .05, z + .021]], s * FRAME - .05, s * FRAME + .05, {step: 1});
      if (far) continue; g.mat(BRONZE); lathe(g, x, z, [[r + .001, s * FRAME - .058], [r + .02, s * FRAME - .058], [r + .02, s * FRAME + .058], [r + .001, s * FRAME + .058], [r + .001, s * FRAME - .058]], n); g.mat(NUT); for (const q of [1, -1]) hex(g, [x + q * (R + .026), s * FRAME, z + .05], [0, 0, 1], .014, .018); g.mat(BRASS); g.at(place(x, s * FRAME, z + R), () => g.turn([[.010, -.01], [.010, .016], [.022, .016], [.022, .05], [0, .056]], 10));
    }
    // Cylinder with its chest over it, lying abaft the crank, on two feet; slide bars before it.
    const y = s * HW.cylY, x1 = cx - HW.rod - T - .20, x0 = x1 - 2 * T - .20, R = HW.bore / 2 + .035; g.mat(CAST);
    for (const x of [x0 + .06, x1 - .06]) side(g, [[x - .05, .07], [x + .05, .07], [x + .05, cz - R * .7], [x - .05, cz - R * .7]], y - .10, y + .10, {step: 1}); box(g, [x0 - .04, y - .15, 0], [x1 + .04, y + .15, .07], e); box(g, [x0 + .3, s * FRAME + (s > 0 ? .14 : -.30), .01], [x0 + .4, s * FRAME + (s > 0 ? .30 : -.14), .06], 0);
    g.at(aim([x0, y, cz], [1, 0, 0]), () => { const L = x1 - x0; g.turn([[0, -.034], [R * .7, -.032], [R + .018, -.022], [R + .022, 0], [R + .022, .022], [R, .026], [R, L - .026], [R + .022, L - .022], [R + .022, L + .004], [R * .8, L + .018], [.055, L + .02], [.055, L + .055], [.030, L + .058], [.024, L + .058]], n + 2); if (!far) { g.mat(NUT); studs(g, R + .004, 8, .010, .014, L + .004); g.at(place(0, 0, -.022, 0, {tilt: PI}), () => studs(g, R + .004, 8, .010, .014)); } });
    g.mat(CAST); box(g, [x0 + .05, y - .085, cz + R * .75], [x1 - .05, y + .085, cz + R + .13], e); if (!far) { g.mat(NUT); for (const q of [1, -1]) for (let i = 0; i < 4; i++) hex(g, [x0 + .08 + i * (x1 - x0 - .16) / 3, y + q * .068, cz + R + .13], [0, 0, 1], .009, .011); }
    const xb = cx - HW.rod + T + .055; g.mat(BRIGHT); for (const q of [1, -1]) box(g, [x1 + .01, y - .045, cz + (q > 0 ? BAR : -BAR - .026)], [xb, y + .045, cz + (q > 0 ? BAR + .026 : -BAR)], far ? 0 : .003); g.mat(CAST); box(g, [xb - .035, y - .055, .02], [xb, y + .055, cz - BAR - .025], 0); box(g, [x1 - .01, y - .055, cz - BAR - .026], [x1 + .035, y + .055, cz - BAR - .002], 0); box(g, [x1 - .01, y - .055, cz + BAR + .002], [x1 + .035, y + .055, cz + BAR + .026], 0);
    // Steam and exhaust from the pipes athwart.
    const [px, , px0] = HPORTS.steam, pe = HPORTS.exhaust; g.mat('store/copper-dull'); g.tube([[px, 0, px0], [px, y - s * .26, px0], [px - .08, y - s * .21, px0 + .03], [x0 - .10, y - s * .205, px0 + .08], [x0 - .10, y - s * .205, cz + R + .15], [x0 - .06, y - s * .17, cz + R + .19], [x0 + .10, y, cz + R + .19], [x0 + .16, y, cz + R + .13]], .026, far ? 4 : 9);
    g.mat(CAST); g.tube([[pe[0], 0, pe[2]], [pe[0], y - s * .06, pe[2]], [pe[0] + .03, y, pe[2] + .06], [pe[0] + .03, y, cz - R * .9]], .034, far ? 4 : 9);
  }
  g.mat(BRASS); g.at(aim(HPORTS.steam, [0, 1, 0]), () => drum(g, .050, -.03, .03, n)); g.mat(CAST); g.at(aim(HPORTS.exhaust, [0, 1, 0]), () => drum(g, .052, -.035, .035, n)); // tees

  move('crank', () => {
    g.mat(TEETH); const t = W.teeth(g, 'crank', {link: 'first pair', rim: .03, far, points: near ? 5 : 3}); void t; g.mat(OILED); const r = .062, w = [.055, .105], y = HW.cylY; shaftW(g, cx, cz, r, -y + w[0], y - w[0], n);
    g.mat(CAST); lathe(g, cx, cz, [[r, -HW.wheelY - .085], [t.inner + .002, -HW.wheelY - .085], [t.inner + .002, -HW.wheelY + .085], [r, -HW.wheelY + .085]], n);
    for (const s of [1, -1]) {
      const [u, , z] = hwPin(s), a = Math.atan2(u - cx, z - cz), arc = (R, c0, q) => fan(far ? 3 : 8, t => { const b = q * PI / 2 - PI * t; return [R * Math.sin(b), c0 + R * Math.cos(b)]; }), out = [...arc(.092, T, 1), ...arc(.105, 0, 3)].map(([x, q]) => [cx + x * Math.cos(a) + q * Math.sin(a), cz - x * Math.sin(a) + q * Math.cos(a)]);
      g.mat(FORGED); side(g, out, ...[s * (y - w[1]), s * (y - w[0])].sort((q, v) => q - v), {bevel: far ? 0 : .005, step: 1}); g.mat(OILED); shaftW(g, u, z, .045, ...[s * (y - w[0] - .004), s * (y + .065)].sort((q, v) => q - v), n); g.mat(NUT); lathe(g, u, z, [[0, 0], [.058, 0], [.058, .014], [0, .014]].map(([q, v]) => [q, s > 0 ? y + .058 + v : -y - .072 + v]), n); // cranks at the ends of the shaft
    }
  });
  move('second', () => {
    for (const [link, y, rim] of [['first pair', -HW.wheelY, .03], ['second pair', HW.wheelY, .03]]) {
      g.mat(TEETH); const t = W.teeth(g, 'second', {link, rim, far, points: near ? 5 : 3}), R = t.inner + .001, big = link === 'first pair', b = big ? G2.width : G1.width; g.mat(CAST);
      if (big) { const holes = far ? [] : Array.from({length: 5}, (_, i) => { const c = i / 5 * TAU, q = (r, d) => [sx + r * Math.cos(c + d), sz + r * Math.sin(c + d)]; return soft([q(.17, -.30), q(R - .06, -.42), q(R - .05, 0), q(R - .06, .42), q(.17, .30)], [.02, .04, 0, .04, .02], 3); }); side(g, ring(R, far ? 14 : 48, [sx, sz]), y - .014, y + .014, {holes, step: 1}); lathe(g, sx, sz, [[.07, y - .075], [.13, y - .075], [.135, y], [.13, y + .075], [.07, y + .075]], n); }
      else lathe(g, sx, sz, [[.07, y - b / 2], [R, y - b / 2], [R, y + b / 2], [.07, y + b / 2]], n);
    }
    g.mat(OILED); shaftW(g, sx, sz, .070, -1.34, 1.34, n);
  });
  move('barrel', () => {
    g.mat(TEETH); const t = W.teeth(g, 'barrel', {link: 'second pair', rim: .035, far, points: near ? 5 : 3}), R = t.inner + .001, y = HW.wheelY, half = HW.half, m = far ? 14 : near ? 56 : 36; g.mat(CAST);
    const spoke = far ? [] : Array.from({length: 6}, (_, i) => { const c = i / 6 * TAU, q = (r, d) => [dx + r * Math.cos(c + d), dz + r * Math.sin(c + d)]; return soft([q(.24, -.28), q(R - .08, -.40), q(R - .07, 0), q(R - .08, .40), q(.24, .28)], [.03, .06, 0, .06, .03], 3); });
    side(g, ring(R, m, [dx, dz]), y - .018, y + .018, {holes: spoke, step: 1}); lathe(g, dx, dz, [[.10, y - .10], [.19, y - .10], [.195, y], [.19, y + .10], [.10, y + .10]], n);
    for (const s of [1, -1]) { const q = [[.10, .06], [.18, .05], [.20, .004], [HW.flange - .02, .004], [HW.flange, .010], [HW.flange, .032], [HW.flange - .02, .038], [.24, .042], [.20, .075], [.10, .075]].map(([r, v]) => [r, s * (half + v)]); lathe(g, dx, dz, s > 0 ? [...q.slice(3, 10)] : [...q.slice(3, 10)].reverse(), m); lathe(g, dx, dz, s > 0 ? [[HW.core - .03, half + .004], [HW.flange - .02, half + .004]].reverse() : [[HW.core - .03, -half - .004], [HW.flange - .02, -half - .004]], m); } // inner faces
    // Core with a groove for every turn of the first layer; the rope over it, layer on layer.
    const d = ROPE.d, turns = HW.turns, y0 = -turns * d / 2; if (!far) { g.mat(CAST); lathe(g, dx, dz, [[HW.core - .008, -half - .003], ...Array.from({length: turns + 1}, (_, i) => [[HW.core, y0 + i * d - .003], [HW.core, y0 + i * d + .003], ...(i < turns ? [[HW.core - .010, y0 + (i + .5) * d]] : [])]).flat(), [HW.core - .008, half + .003]], near ? 40 : 24); }
    g.mat('store/wire-rope'); const top = HW.layers - 1; if (far) lathe(g, dx, dz, [[HW.core, -half], [layerR(top) + d / 2, -half], [layerR(top) + d / 2, half], [HW.core, half]], 14);
    else { // only the outermost layer shows: laid turn by turn, as a screw of the pitch of the rope
      const seg = near ? 36 : 22, r = layerR(top), a1 = hawserLeaves(), N = Math.round((turns - 1) * seg), pts = Array.from({length: N + 1}, (_, i) => { const a = a1 - i / seg * TAU; return [dx + r * Math.cos(a), half - d / 2 - .003 - i / seg * (2 * half - d - .006) / (turns - 1), dz + r * Math.sin(a)]; }); g.tube(pts, d / 2 * .985, near ? 8 : 6, {caps: true}); lathe(g, dx, dz, [[r - d * .32, -half + .002], [r - d * .32, half - .002]], near ? 40 : 24);
    }
    g.mat(OILED); shaftW(g, dx, dz, .10, -1.36, 1.36, n);
  });
  for (const s of [1, -1]) {
    const N = s > 0 ? 1 : 2, P = hwPin(s), C = hwHead(s), L = HW.rod;
    move('rod' + N, () => g.at(onRod(P, C), () => {
      g.mat(FORGED); g.loft([[.044, .085], [.032, .12], [.024, L - .09], [.028, L - .045]].map(([q, z]) => ring(q, far ? 5 : n).map(([x, y]) => [x, y, z])), {closeU: true}); g.mat(OILED);
      if (far) { box(g, [-.08, -.045, -.08], [.08, .045, .09], 0); return; }
      g.at(SIDE(), () => { slab(g, soft([[-.088, -.080], [.088, -.080], [.088, .062], [.045, .090], [-.045, .090], [-.088, .062]], [.02, .02, .01, .01, .01, .01], 2), -.048, .048, {holes: [ring(.0455, 18)], bevel: .004}); }); g.mat(NUT); for (const x of [-.068, .068]) for (const q of [1, -1]) hex(g, [x, 0, q > 0 ? .066 : -.078], [0, 0, q], .013, .016);
      g.mat(OILED); g.at(place(0, 0, L), () => g.at(SIDE(), () => slab(g, ring(.046, n), -.024, .024, {holes: [ring(.0225, 12)], bevel: .003})));
    }));
    move('head' + N, () => { const [x, y, z] = C; g.mat(OILED); for (const q of [1, -1]) box(g, [x - .055, q > 0 ? y + .026 : y - .050, z - .046], [x + .045, q > 0 ? y + .050 : y - .026, z + .046], far ? 0 : .004); box(g, [x - .085, y - .050, z - .046], [x - .052, y + .050, z + .046], far ? 0 : .004); shaftW(g, x, z, .022, y - .056, y + .056, far ? 5 : 12); g.mat(BRONZE); for (const q of [1, -1]) box(g, [x - .08, y - .042, q > 0 ? z + .045 : z - BAR + .0005], [x + .045, y + .042, q > 0 ? z + BAR - .0005 : z - .045], far ? 0 : .002); g.mat(BRIGHT); rodTo(g, [x - .08, y, z], [x - .08 - 2 * T - .20, y, z], .0225, far ? 5 : 12); });
  }
}
// Angle about the axis of the drum at which the hawser goes off forward and up to the deck.
export const hawserLeaves = () => PI / 2;
