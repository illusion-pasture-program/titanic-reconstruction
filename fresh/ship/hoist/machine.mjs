// The winding machine of a Waygood lift: sheave or drum on its shaft, worm gear in its case, brake,
// motor, outer pedestal. Measures and trains: numbers.mjs. Every part is drawn as it stands at rest.
// Drawn in the axes of the installation (numbers.mjs): u toward the weight, v across, z up.
import {place, aim, drum, studs, slab, side, box, rodTo, hex, ring, soft, PI, TAU, BRIGHT, OILED, FORGED, NUT, BRONZE, TEETH, BRASS} from '../steering/shapes.mjs';
import {cast, breadth} from './letters.mjs';
import {ROPE, brakeAt, leads} from './numbers.mjs';

export const WHITE = 'store/gloss-white-cast', PAINT = 'store/gloss-white' /* the same on rolled iron and tube */, GREY = 'store/green-grey-paint', DARK = 'store/black-paint', WIRE = 'store/wire-rope', RUBBER = 'store/rubber-black', COPPER = 'store/copper-dull', IRON = 'store/iron-japanned';
// One machine, one paint: white for the goods lifts as in H1528, grey for the passenger lifts (inferred).
const coat = q => q.kind === 'drum' ? GREY : WHITE;
// How round things are, near, plain and far.
export const grain = p => { const form = p.with.form, near = form === 'near', far = form === 'far'; return {near, far, open: !!p.with.open && !far, n: near ? 40 : far ? 8 : 20, m: near ? 20 : far ? 6 : 12, s: near ? 12 : far ? 4 : 8, bevel: near ? .004 : 0}; };
// Turned work about an axis through `o` along `dir`; the profile is [radius, place along it].
export const turned = (g, o, dir, profile, n) => g.at(aim(o, dir), () => g.turn(profile, n));
const U = [1, 0, 0], V = [0, 1, 0], arcOf = (r, a, b, n, c = [0, 0]) => Array.from({length: n + 1}, (_, i) => { const t = a + (b - a) * i / n; return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]; });

// A grooved wheel for two ropes, about (u, z), its middle at v: rim, web with six holes between six ribs, boss.
// H1528: ribs at 54, 114, 174 ... degrees, holes at .66 of the rope circle, both wheels of one family of castings.
export function sheave(g, F, {u, v, z, r}, {bore, name = null, paint = WHITE, turn = 24}) {
  const k = r / .31, out = r + .034 * Math.min(1, k * 1.15), hw = .023, d = ROPE.d / 2 + .0010, N = F.near ? 56 : F.n, inn = r - .014, [a, b] = ROPE.off;
  // Rim: outside faces, and two round grooves with a low land between them; the rope lies on the bottom.
  const cup = c => arcOf(d, PI, 0, F.near ? 5 : 3).map(([x, y]) => [r - y, c + x]), rim = F.far ? [[inn, -hw], [out, -hw], [out, hw], [inn, hw]] : [[inn, -hw], [out - .004, -hw], [out, -hw + .003], [out, a - d - .006], ...cup(a), ...cup(b), [out, b + d + .006], [out, hw - .003], [out - .004, hw], [inn, hw], [inn, -hw]];
  g.mat(paint); g.at(aim([u, v, z], V), () => { if (F.far) { g.turn([[0, -hw], ...rim.slice(1, 3), [0, hw]], F.n); return; } g.mat(DARK); const i0 = 3, i1 = rim.length - 5; g.turn(rim.slice(i0, i1 + 1), N); g.mat(paint); g.turn(rim.slice(0, i0 + 1), N); g.turn(rim.slice(i1), N); });
  if (F.far) return;
  const at = (rad, t) => [u + rad * Math.cos(t), z + rad * Math.sin(t)], T = turn * PI / 180, holes = Array.from({length: 6}, (_, i) => ring(.050 * k, F.near ? 16 : 8, at(.205 * k, T + i * PI / 3 + PI / 6)));
  side(g, ring(inn + .001, F.n, [u, z]), v - .007, v + .007, {holes: [...holes, ring(Math.max(bore + .004, .060 * k), F.m, [u, z])], step: 1});
  for (let i = 0; i < 6; i++) { const t = T + i * PI / 3, q = {X: [Math.cos(t), 0, Math.sin(t)], Y: [0, 1, 0], Z: [-Math.sin(t), 0, Math.cos(t)], o: [u, v, z], flip: false}; g.at(q, () => { for (const e of [-1, 1]) g.box([.070 * k, Math.min(e * .006, e * .0225), -.016 * k], [inn + .002, Math.max(e * .006, e * .0225), .016 * k], {bevel: F.near ? .003 : 0, step: 1}); }); }
  const h = Math.max(.034, .046 * k); g.at(aim([u, v, z], V), () => g.turn([[bore, -h], [.074 * k, -h], [.080 * k, -h + .006], [.085 * k, -.010], [.085 * k, .010], [.080 * k, h - .006], [.074 * k, h], [bore, h]], F.m));
  if (name && F.near) cast(g, name, (s, y, o) => { const t = T + 1.6 * PI / 3 + PI / 6 - s / (.265 * k), R = .265 * k + y; return [u + R * Math.cos(t), v - .0068 - o, z + R * Math.sin(t)]; }, .016 * k, {high: .0015});
}
// A nut with its bolt end, and a square head with its washer.
const nut = (g, F, o, dir, r) => { g.mat(NUT); if (F.near) hex(g, o, dir, r, r * 1.0); else g.at(aim(o, dir), () => g.turn([[r, 0], [r, r], [0, r]], 6)); };
const head = (g, F, [x, y, z], r) => { g.mat(NUT); if (F.near) g.at(place(x, y, z), () => g.turn([[r * 1.5, 0], [r * 1.5, .003], [0, .003]], 12)); g.box([x - r, y - r, z], [x + r, y + r, z + r * 1.5], {bevel: F.near ? .002 : 0}); };

// Winding drum of the passenger lifts: spiral grooves filled by the ropes, end flanges, spider of six arms.
// The ropes wind on into the grooves that the others leave, so the drum is always full but for half a turn.
function winding(g, F, q, bore) {
  const {D, drum: d} = q, l = leads(q), w = l.wide / 2, r = D.r, seg = F.near ? 48 : F.far ? 10 : 24;
  g.mat(DARK); g.at(aim([D.u, 0, D.z], V), () => g.turn([[r - .034, -w - .03], [r + .030, -w - .03], [r + .030, -w - .012], [r - .006, -w - .010], [r - .006, w + .010], [r + .030, w + .012], [r + .030, w + .03], [r - .034, w + .03]], F.n));
  if (F.far) { g.mat(GREY); for (const e of [-1, 1]) side(g, ring(r, 10, [D.u, D.z]), e * (w + .024) - .003, e * (w + .024) + .003); return; }
  // One spiral: along it v grows by the lead for each turn of the angle in the plane (u, z). The car's ropes come up at
  // 180 degrees and lie over the top toward -v; the weight's come up at 0 and lie over the top toward +v.
  const near = F.near, vc = l.car(q.rest), vw = l.weight(q.rest), wound = (from, way, v0, turns) => { for (const o of ROPE.off) { const N = Math.max(2, Math.ceil(turns * (near ? 28 : 14))); g.tube(Array.from({length: N + 1}, (_, i) => { const t = way * turns * i / N, a = from + t * TAU; return [D.u + r * Math.cos(a), v0 + o + t * d.lead, D.z + r * Math.sin(a)]; }), ROPE.d / 2, near ? 5 : 3, {caps: false}); } };
  g.mat(WIRE); wound(PI, -1, vc, (vc + w) / d.lead); wound(0, 1, vw, (w - vw) / d.lead);
  g.mat(GREY); for (const e of [-1, 1]) {
    const y = e * (w + .004), holes = Array.from({length: 6}, (_, i) => soft([[.15, -.045], [r - .075, -.135], [r - .075, .135], [.15, .045]], .03, near ? 4 : 2).map(([x, s]) => { const t = (i + .5) * PI / 3; return [D.u + x * Math.cos(t) - s * Math.sin(t), D.z + x * Math.sin(t) + s * Math.cos(t)]; }));
    side(g, ring(r - .033, F.n, [D.u, D.z]), y - .008, y + .008, {holes, step: 1});
  }
  g.at(aim([D.u, 0, D.z], V), () => { g.turn([[bore, -w - .05], [.095, -w - .05], [.105, -w + .02], [.085, 0], [.105, w - .02], [.095, w + .05], [bore, w + .05]], F.m); g.mat(NUT); });
}

// Pedestal beside the wheel: base on a packing, block split at the shaft line, cap with two studs, greaser.
function pedestal(g, F, q, foot) {
  const WHITE = coat(q), {m, D} = q, k = m.k, v = m.pv, u = D.u, z = D.z, r = m.shaft, w = .070 * k + .008, B = .275 * k, top = foot + .055 * k, front = v - w * .9, b = r + .024 * k;
  if (F.far) { g.mat(WHITE); box(g, [u - B * .6, v - w * .7, foot], [u + B * .6, v + w * .7, z + b], 0); return; }
  g.mat(FORGED); g.box([u - B - .01, v - w - .006, foot], [u + B + .01, v + w + .006, foot + .012 * k], {bevel: F.near ? .002 : 0});
  g.mat(WHITE); g.box([u - B, v - w, foot + .012 * k], [u + B, v + w, top], {bevel: F.near ? .006 : 0});
  const s = b + .038 * k, gap = .003, bore = r + .0015, n = F.near ? 10 : 5, low = side_ => arcOf(bore, side_ ? PI : TAU, side_ ? 0 : PI, n, [u, z]);
  // Lower half with its hollow for the shaft, waisted down to the base; upper half arched over it.
  side(g, [[u - s, z - gap], [u - s, z - .048 * k], [u - s + .020 * k, z - .07 * k], [u - s + .006 * k, top + .03 * k], [u - s - .02 * k, top], [u + s + .02 * k, top], [u + s - .006 * k, top + .03 * k], [u + s - .020 * k, z - .07 * k], [u + s, z - .048 * k], [u + s, z - gap], ...arcOf(bore, -.03, -PI + .03, n, [u, z])], v - w * .78, v + w * .78, {bevel: F.near ? .004 : 0, step: 1});
  side(g, [[u - s, z + gap], ...arcOf(bore, PI - .03, .03, n, [u, z]), [u + s, z + gap], [u + s, z + .036 * k], [u + b * 1.05, z + .044 * k], ...arcOf(b, .50, PI - .50, n, [u, z]), [u - b * 1.05, z + .044 * k], [u - s, z + .036 * k]], v - w * .78, v + w * .78, {bevel: F.near ? .004 : 0, step: 1}); void low;
  if (F.near) { // sunk panels of the front are edged with a bead; brasses show in the bore
    for (const e of [-1, 1]) box(g, [Math.min(u + e * (s - .012 * k), u + e * (s - .050 * k)), v - w * .78 - .004, top + .045 * k], [Math.max(u + e * (s - .012 * k), u + e * (s - .050 * k)), v - w * .78 + .001, z - .085 * k], .002);
    g.mat(BRONZE); turned(g, [u, v, z], V, [[r + .0004, -w * .80], [r + .012 * k, -w * .80], [r + .012 * k, -w * .775]], F.m);
  }
  for (const e of [-1, 1]) {
    const x = u + e * (b + .014 * k); g.mat(NUT); if (F.near) rodTo(g, [x, v, z + .03 * k], [x, v, z + .098 * k], .0085 * k, 8); nut(g, F, [x, v, z + .036 * k], [0, 0, 1], .017 * k); nut(g, F, [x, v, z + .058 * k], [0, 0, 1], .017 * k);
    head(g, F, [u + e * (B - .045 * k), v + .0, top], .015 * k);
  }
  // Screw-down greaser of brass on the cap.
  g.mat(BRASS); g.at(place(u, v, z + b - .002), () => g.turn([[.009 * k, 0], [.009 * k, .018 * k], [.024 * k, .020 * k], [.026 * k, .026 * k], [.026 * k, .078 * k], [.031 * k, .079 * k], [.031 * k, .092 * k], [.022 * k, .101 * k], [0, .104 * k]], F.s + 4)); void front;
}

// Worm gear in its case. The case is a shell: cheeks, band and barrel; `open` leaves the near cheek off.
function wormGear(g, p, F, q, foot) {
  const {m, D, zw, works: W} = {...q, works: p.works}, k = m.k, e = m.over ? 1 : -1, u0 = D.u, dir = m.dir, R = q.gear.wheel + m.module + .012 * k, t = m.t, [a, b, rb] = m.barrel, X = x => u0 + dir * x, v = m.gv, n = F.near ? 18 : 7, wall = .009 * k + .002;
  // Outline in the plane of the wheel: round the wheel, and into the barrel of the worm.
  const C = [u0, D.z], s = (e > 0 ? R : Math.min(R, Math.abs(b))) * .98 /* upright sides have to clear the wheel */, y = zw - e * (m.rw * .62 + .003);
  const lay = grow => { const RR = R + grow, h = Math.sqrt(Math.max(0, RR * RR - (s + grow) ** 2)), A = Math.atan2(h, s + grow); if (e > 0) { // H1528: upright sides that flare toward the bed; only the bottom of the wheel hangs in a sump through the planks
      const S = s + grow, dip = D.z - foot, c = RR > dip ? Math.sqrt(RR * RR - dip * dip) : 0, B = Math.asin(Math.min(1, dip / RR)), left = [[-S, D.z - .05 * k], [-S - .006 * k, foot + .07 * k], [-S - .016 * k, foot + .02 * k], [-S - .018 * k, foot]]; return [[u0 + S, y], [u0 - S, y], ...left.map(([x, z]) => [u0 + x, z]), ...c ? arcOf(RR, PI + B, TAU - B, n, C) : [], ...[...left].reverse().map(([x, z]) => [u0 - x, z])]; }
    return[[u0 - s - grow, y], [u0 + s + grow, y], ...arcOf(RR, -A, PI + A, 2 * n, C)]; };
  const paint = coat(q); g.mat(paint);
  if (F.far) { side(g, lay(wall), v - t, v + t, {step: 1}); g.at(aim([X(a), v, zw], [dir, 0, 0]), () => drum(g, rb, 0, b - a, 8, {step: 1})); box(g, [u0 - s, v - t, foot], [u0 + s, v + t, D.z], 0); return; }
  const outer = lay(wall), inner = lay(0), bore = ring(m.shaft + .002, F.m, C);
  // Cheeks with a boss each, the band between them.
  for (const f of F.open ? [1] : [-1, 1]) { side(g, outer, v + f * t - (f > 0 ? wall : 0), v + f * t + (f > 0 ? 0 : wall), {holes: [bore], step: 1}); turned(g, [u0, v + f * t, D.z], [0, f, 0], [[m.shaft + .012 * k, 0], [m.shaft + .036 * k, 0], [m.shaft + .036 * k, .016 * k], [m.shaft + .030 * k, .022 * k], [m.shaft + .002, .022 * k]], F.m); }
  // The band stays open toward the worm: there the barrel goes on from it.
  const round = [...outer.slice(1), outer[0]]; g.loft([v + t, v - t].map(w => round.map(([x, z]) => [x, w, z])), {both: true}); void inner;
  // Barrel, open at both ends for the worm shaft; round its middle the arched inspection cover.
  if (F.open) { const cut = Math.sqrt(Math.max(0, R * R - (q.gear.apart - rb) ** 2)); for (const [p, r] of [[a, Math.max(a + .002, Math.min(a + .07 * k, -cut))], [Math.min(b - .002, Math.max(b - .07 * k, cut)), b]]) turned(g, [X(0), v, zw], [dir, 0, 0], [[m.rw * .62, p], [rb, p], [rb, r], [m.rw * .62, r]], F.n); }
  else turned(g, [X(0), v, zw], [dir, 0, 0], [[m.rw * .62, a], [rb - .008 * k, a], [rb, a + .008 * k], [rb, a + .035 * k], [rb - .012 * k, a + .045 * k], [rb - .012 * k, b - .045 * k], [rb, b - .035 * k], [rb, b - .008 * k], [rb - .008 * k, b], [m.rw * .62, b]], F.m + 8);
  if (e > 0 && !F.open) {
    // Cover of H1528: arched plate with a thick edge, hinge eye at its corner, over the upper half of the barrel.
    const A = arcOf(rb + .010 * k, .30, PI - .30, F.near ? 14 : 6), E = arcOf(rb + .018 * k, .22, PI - .22, F.near ? 14 : 6), c0 = X(a * .62), c1 = X(b * .72), [x0, x1] = [Math.min(c0, c1), Math.max(c0, c1)], strip = (L, p0, p1) => { const inside = arcOf(rb - .014 * k, L[0] === E[0] ? .22 : .30, PI - (L[0] === E[0] ? .22 : .30), L.length - 1).reverse(); g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [0, v, zw], flip: false}, () => slab(g, [...L, ...inside], p0, p1, {step: 1})); };
    for (const f of [-1, 1]) box(g, [x0 - .004, Math.min(v + f * (rb - .02 * k), v + f * (rb + .019 * k)), zw + rb * .10], [x1 + .004, Math.max(v + f * (rb - .02 * k), v + f * (rb + .019 * k)), zw + rb * .10 + .018 * k], F.bevel); // ledge the cover sits on
    strip(A, x0, x1); strip(E, x0 - .004, x0 + .014 * k); strip(E, x1 - .014 * k, x1 + .004);
    if (F.near) { g.mat(NUT); for (const x of [x0 + .005, x1 - .005]) for (const f of [-1, 1]) nut(g, F, [x, v + f * (rb + .010 * k) * Math.cos(.36), zw + (rb + .012 * k) * Math.sin(.36)], [0, f * .9, .42], .008 * k); g.mat(paint); }
  }
  // Split at the shaft line, as in the advertisement: two flanges with bolts through them. H1528 shows no such flange;
  // there the case opens at its cover, and round plugs close the ends of the shaft.
  const fl = .040 * k, reach = Math.max(R + wall, Math.min(R + wall + .03 * k, m.brake[0] - m.brake[2] - .0105)); if (e < 0) for (const f of F.open ? [1] : [-1, 1]) { const w0 = v + f * t, w1 = v + f * (t + fl); box(g, [u0 - reach, Math.min(w0, w1), D.z - .013 * k], [u0 - m.shaft - .040 * k, Math.max(w0, w1), D.z - .0008], F.bevel); box(g, [u0 - reach, Math.min(w0, w1), D.z + .0008], [u0 - m.shaft - .040 * k, Math.max(w0, w1), D.z + .013 * k], F.bevel); box(g, [u0 + m.shaft + .040 * k, Math.min(w0, w1), D.z - .013 * k], [u0 + reach, Math.max(w0, w1), D.z - .0008], F.bevel); box(g, [u0 + m.shaft + .040 * k, Math.min(w0, w1), D.z + .0008], [u0 + reach, Math.max(w0, w1), D.z + .013 * k], F.bevel);
    for (const x of [-.94, -.48, .48, .94]) { const o = [u0 + x * (reach - .015 * k), v + f * (t + fl * .55), D.z]; nut(g, F, [o[0], o[1], D.z + .013 * k], [0, 0, 1], .011 * k); nut(g, F, [o[0], o[1], D.z - .013 * k], [0, 0, -1], .011 * k); g.mat(paint); } }
  // Feet: lugs with bosses for the holding-down bolts.
  const f0 = Math.min(R * .92, m.brake[0] - m.brake[2] - .009 - .045 * k), low = D.z - R - wall, foot1 = foot + .020 * k; if (e > 0) { // foot along each cheek, and on the near one the plug seen through the holes of the sheave
    const half = Math.min(s + wall + .055 * k, m.brake[0] - m.brake[2] - .0105); for (const f of F.open ? [1] : [-1, 1]) box(g, [u0 - half, Math.min(v + f * (t - .004), v + f * (t + .046 * k)), foot + .0004], [u0 + half, Math.max(v + f * (t - .004), v + f * (t + .046 * k)), foot1], F.bevel); if (!F.open) turned(g, [u0 - .01 * k, v - t, D.z + .125 * k], [0, -1, 0], [[.036 * k, -.002], [.036 * k, .050 * k], [.031 * k, .055 * k], [.012 * k, .055 * k], [.012 * k, .062 * k], [0, .062 * k]], F.m); }
  for (const x of [-1, 1]) for (const f of e > 0 && F.open ? [1] : [-1, 1]) { const c = [u0 + x * f0, v + f * (e > 0 ? t + .024 * k : t * .62)]; if (e < 0) box(g, [Math.min(c[0] - .045 * k, c[0] + .045 * k), c[1] - .035 * k, foot], [c[0] + .045 * k, c[1] + .035 * k, foot1], F.bevel); g.at(place(c[0] + x * .012 * k, c[1], foot1 - .001), () => g.turn([[.026 * k, 0], [.024 * k, .040 * k], [0, .040 * k]], F.s)); head(g, F, [c[0] + x * .012 * k, c[1], foot1 + .039 * k], .011 * k); g.mat(paint);
    // A rib from the lug up to the case.
    if (e < 0) side(g, x > 0 ? [[c[0] - .04 * k, foot1], [c[0], foot1], [u0 + R * .97, D.z - .03 * k], [u0 + R * .80, D.z - .03 * k]] : [[c[0], foot1], [c[0] + .04 * k, foot1], [u0 - R * .80, D.z - .03 * k], [u0 - R * .97, D.z - .03 * k]], c[1] - .007 * k, c[1] + .007 * k, {step: 1}); }
  void low;
  if (e < 0 && !F.open) { // the front of the advertisement: round cover, oil gauge
    const w = v - t - wall * 0 - .001, zc = D.z - .235 * k; turned(g, [u0, w, zc], [0, -1, 0], [[0, .018], [.075, .018], [.080, .012], [.098, .012], [.102, .008], [.102, 0]].reverse(), F.m); g.at(aim([u0, w - .012, zc], [0, -1, 0]), () => { g.mat(NUT); studs(g, .089, 6, .007, .006); });
    g.mat(BRASS); const x = u0 - .175; box(g, [x - .012, w - .016, D.z - .32], [x + .012, w, D.z - .29], .002); box(g, [x - .012, w - .016, D.z - .11], [x + .012, w, D.z - .09], .002); g.mat('store/glass-clear'); rodTo(g, [x, w - .010, D.z - .29], [x, w - .010, D.z - .11], .005, F.s); g.mat(paint);
  }
  // Cast letters.
  if (F.near && !F.open) { const w = v - t + .0004, name = (T, z, most) => cast(g, T, (x, y, o) => [u0 + x, w - o, z + y], Math.min(most, 1.8 * s / breadth(T))); if (e > 0) { name('R.WAYGOOD & CO LD', zw - rb * .98 + .022 * k, .030 * k); name('ENGINEERS LONDON S.E.', zw - rb * .98 - .018 * k, .024 * k); } else { const r = R * .80; cast(g, 'R.WAYGOOD & CO LD', (x, y, o) => { const a = PI / 2 - x / r; return [u0 + (r + y) * Math.cos(a), w - o, D.z + (r + y) * Math.sin(a)]; }, .042, {high: .003}); name('LONDON', D.z + .075, .030); } }
  // Thrust end: flanged housing for the double ball bearing, its cap, and an oil cup.
  g.mat(paint); const c = m.cap; turned(g, [X(0), v, zw], [dir, 0, 0], [[0, c], [.036 * k, c], [.040 * k, c + .005 * k], [.040 * k, c + .045 * k], [.058 * k, c + .047 * k], [.062 * k, c + .053 * k], [.062 * k, a - .024 * k], [.084 * k, a - .022 * k], [.084 * k, a + .001], [m.rw * .62, a + .001]], F.m);
  if (F.near) { g.mat(NUT); g.at(aim([X(a - .022 * k), v, zw], [-dir, 0, 0]), () => studs(g, .073 * k, 4, .007 * k, .008 * k)); g.mat(BRASS); g.at(place(X(c + .075 * k), v, zw + .058 * k), () => g.turn([[.006 * k, 0], [.006 * k, .012 * k], [.012 * k, .014 * k], [.012 * k, .032 * k], [.008 * k, .038 * k], [0, .038 * k]], 8)); }
  if (F.open) { // double ball thrust bearing, seen in the cut only
    g.mat(BRONZE); }
}

// Everything on the worm's axis that turns: thread, shaft, brake drum on the coupling, armature stub.
export function drawTurning(g, p, F, q) {
  const {m, zw, D} = q, k = m.k, dir = m.dir, X = x => D.u + dir * x, o = [X(0), m.gv, zw], W = p.works, [bu, br, bw] = m.brake, sr = m.rw * .56, km = m.motor[2] / .31, stub = m.motor[0] - .015 * km, hub = Math.min(bu + bw + .030 * k, m.motor[0] - .030 * km - .003);
  p.move('motor', () => {
    if (F.open) { g.mat(TEETH); W.thread(g, 'motor', {from: -m.module * PI * 3.4, to: m.module * PI * 3.4, segments: F.near ? 20 : 12}); }
    if (!F.far) { g.mat(OILED); turned(g, o, [dir, 0, 0], [[0, m.barrel[0] + .004], [sr, m.barrel[0] + .004], [sr, stub], [0, stub]], F.m); }
    // Brake drum: a flange coupling between worm and motor, its rim turned true for the shoes.
    g.mat(DARK); turned(g, o, [dir, 0, 0], F.far ? [[0, bu - bw], [br, bu - bw], [br, bu + bw], [0, bu + bw]] : [[sr, bu - bw - .030 * k], [.040 * k, bu - bw - .030 * k], [.044 * k, bu - bw * .5], [br - .020 * k, bu - bw * .35], [br - .012 * k, bu - bw], [br, bu - bw], [br, bu + bw], [br - .012 * k, bu + bw], [br - .020 * k, bu + bw * .35], [.044 * k, bu + bw * .5], [.040 * k, hub], [sr, hub]], F.n);
    if (F.near) { g.mat(NUT); for (const f of [-1, 1]) g.at(aim([X(bu + f * bw * .34), m.gv, zw], [f * dir, 0, 0]), () => studs(g, br * .56, 6, .0075 * k, .010 * k)); }
  });
  p.move('wheel', () => {
    const r = m.shaft, v1 = m.gv + m.t + .034 * k, v0 = m.pv - (.070 * k + .008) * .60;
    g.mat(OILED); turned(g, [D.u, 0, D.z], V, [[0, v0], ...(F.near ? [[.004, v0 + .004], [.007, v0]] : []), [r - .003, v0], [r, v0 + .003], [r, v1 - .003], [r - .003, v1], [0, v1]], F.m);
    if (q.kind === 'drum') winding(g, F, q, r); else sheave(g, F, {...D, v: 0}, {bore: r, name: 'LONDON S.E.', turn: 54});
    if (F.near) { // the key in the boss: half in the shaft, half in the wheel
      g.mat(FORGED); const w = (q.kind === 'drum' ? leads(q).wide / 2 + .05 : Math.max(.034, .046 * D.r / .31)); for (const s of [-1, 1]) box(g, [D.u - .006 * k, Math.min(s * w, s * (w + .014)), D.z + r - .004 * k], [D.u + .006 * k, Math.max(s * w, s * (w + .014)), D.z + r + .006 * k], .001); }
    if (F.open) { g.mat(BRONZE); const {inner} = W.teeth(g, 'wheel', {rim: .016 * k, points: 4}); g.mat(FORGED); g.at(place(0, m.gv, 0), () => side(g, ring(inner + .001, F.n, [D.u, D.z]), -.012 * k, .012 * k, {holes: Array.from({length: 5}, (_, i) => ring(inner * .17, 12, [D.u + inner * .62 * Math.cos(i * TAU / 5), D.z + inner * .62 * Math.sin(i * TAU / 5)]))})); turned(g, [D.u, m.gv, D.z], V, [[r, -m.t * .6], [r + .030 * k, -m.t * .6], [r + .034 * k, 0], [r + .030 * k, m.t * .6], [r, m.t * .6]], F.m); g.mat(NUT); g.at(aim([D.u, m.gv - .012 * k, D.z], [0, -1, 0]), () => studs(g, inner - .014 * k, 10, .007 * k, .008 * k)); }
  });
}

// Brake: two shoes held to the drum by one spring, taken off by a magnet under it.
export function drawBrake(g, p, F, q, foot) {
  const WHITE = coat(q), {m, zw} = q, B = brakeAt(q), {k, u, pin, toe, top} = B, v = m.gv, r = m.brake[1], w = m.brake[2] * .92;
  if (F.far) { // every part still goes its own way, as a strip of one face
    const flat = (n, p, q_) => p_move(n, () => { g.mat(n === 'plunger' ? BRIGHT : WHITE); g.quad([u, v + p[0], p[1]], [0, q_[0] - p[0], 0], [0, 0, q_[1] - p[1]], {back: true, step: 9}); }), p_move = (n, f) => p.move(n, f);
    g.mat(WHITE); box(g, [u - w, v - r * .8, foot], [u + w, v + r * .8, toe[1] - .03 * k], 0); for (const [n, f] of [['arm-a', -1], ['arm-b', 1]]) flat(n, [f * pin[0], pin[1]], [f * (pin[0] + .02 * k), top]); flat('plunger', [-.01, toe[1] - .03 * k], [.01, toe[1] - .015 * k]); flat('spring', [B.spring.from, B.spring.z], [B.spring.to, B.spring.z + .02 * k]); return;
  }
  for (const [name, f] of [['arm-a', -1], ['arm-b', 1]]) p.move(name, () => {
    // Bent lever of flat steel, one on each side of the shoe: toe, pin, shoe, top.
    const at = (y, z) => [v + f * y, z], bow = (y, z, h) => at(y + h, z), W = .013 * k, line = [[toe[0], toe[1]], [pin[0], pin[1]], [pin[0] + .010 * k, zw - .10 * k], [r + .030 * k, zw], [pin[0] + .012 * k, zw + .10 * k], [pin[0] + .002 * k, top]];
    const L = line.map((c, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), h = [-(b[1] - a[1]) / l * W, (b[0] - a[0]) / l * W]; return [at(c[0] + h[0], c[1] + h[1]), at(c[0] - h[0], c[1] - h[1])]; });
    const outline = [...L.map(a => a[0]), ...L.map(a => a[1]).reverse()], frame = {X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [0, 0, 0], flip: false}; g.mat(WHITE);
    for (const s of F.near ? [-1, 1] : [0]) g.at(frame, () => slab(g, outline, u + s * w * .62 - (s ? .005 * k : w * .62), u + s * w * .62 + (s ? .005 * k : w * .62), {bevel: F.near ? .0015 * k : 0, step: 1})); void bow;
    // Shoe of cast iron lined with leather, over a sixth of the drum.
    const a0 = -.62, a1 = .62, mir = L_ => L_.map(([y, z]) => at(y, zw + z)), shoe = (i, o) => [...arcOf(o, a0, a1, F.near ? 10 : 5), ...arcOf(i, a1, a0, F.near ? 10 : 5)]; g.mat(DARK); g.at(frame, () => slab(g, mir(shoe(r + .0066 * k + .0003, r + .024 * k)), u - w * .8, u + w * .8, {step: 1})); g.mat('store/leather-brown'); g.at(frame, () => slab(g, mir(shoe((r + .0003) / Math.cos(F.near ? .062 : .124), r + .0066 * k)), u - w * .76, u + w * .76, {step: 1}));
    if (F.near) { g.mat(OILED); rodTo(g, [u - w * .62 - .0056 * k, ...at(...pin)], [u + w * .62 + .0056 * k, ...at(...pin)], .008 * k, 10); }
    // At the top a cross-piece between the plates; through it a rod with two nuts, and at its end a plug that holds the spring.
    const y = v + f * pin[0], z = B.spring.z, end = v + (f < 0 ? B.spring.from : B.spring.to); g.mat(WHITE); box(g, [u - w * .62, y - .012 * k, z - .012 * k], [u + w * .62, y + .012 * k, z + .010 * k], 0);
    g.mat(OILED); rodTo(g, [u, y + f * .034 * k, z], [u, end, z], .0055 * k, F.s); nut(g, F, [u, y + f * .0118 * k, z], [0, f, 0], .012 * k); g.mat(NUT); turned(g, [u, end, z], [0, f, 0], [[0, -.004 * k], [.0135 * k, -.004 * k], [.0185 * k, 0], [.0185 * k, .007 * k], [0, .007 * k]], F.near ? 12 : 6);
  });
  // One coil spring draws the two arms together over the drum, as H1528 shows it: between them, nearer the far arm.
  p.move('spring', () => { g.mat(FORGED); const l = B.spring.long, y0 = v + B.spring.from, N = F.near ? 7 : 5, S = F.near ? 12 : 6; g.tube(Array.from({length: N * S + 1}, (_, i) => { const a = i / S * TAU; return [u + .015 * k * Math.cos(a), y0 + .003 + (l - .006) * i / (N * S), B.spring.z + .015 * k * Math.sin(a)]; }), .0026 * k, F.near ? 5 : 3); });
  // Magnet: iron box with its coil on the bed, plunger through the lid.
  const lid = toe[1] - .030 * k, half = [Math.min(w * 1.15, .055 * k + .006), .075 * k]; g.mat(WHITE); box(g, [u - half[0], v - half[1], foot], [u + half[0], v + half[1], lid], F.near ? .006 * k : 0);
  if (F.near) { g.mat(COPPER); turned(g, [u, v, 0], [0, 0, 1], [[.013 * k, lid], [.030 * k, lid], [.030 * k, lid + .006 * k], [.013 * k, lid + .006 * k]], 14); g.mat(NUT); for (const a of [-1, 1]) for (const b of [-1, 1]) nut(g, F, [u + a * half[0] * .8, v + b * half[1] * .84, lid], [0, 0, 1], .005 * k); }
  p.move('plunger', () => { g.mat(BRIGHT); turned(g, [u, v, 0], [0, 0, 1], [[0, lid - .05 * k], [.011 * k, lid - .05 * k], [.011 * k, toe[1] - .0145 * k - .006 * k], [.024 * k, toe[1] - .0145 * k - .005 * k], [.024 * k, toe[1] - .0142 * k], [0, toe[1] - .0142 * k]], F.s + 2); });
  // Brackets that carry the pins, on the bed.
  g.mat(WHITE); for (const f of [-1, 1]) for (const s of [-1, 1]) { const x = u + s * (Math.max(w * 1.02 - .0045, w * .62 + .006 * k) + .0045), y = v + f * pin[0], z = pin[1]; g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [0, 0, 0], flip: false}, () => slab(g, [[y - .032 * k, foot], [y + .032 * k, foot], ...arcOf(.018 * k, 0, PI, F.near ? 8 : 4, [y, z])], x - .0045, x + .0045, {step: 1})); }
}

// Motor: four poles, enclosed, shunt wound. Barrel, end shields with raised panels, bearing housings, feet, eye.
export function drawMotor(g, F, q, foot, term) {
  const {m, zw, D} = q, [a, b, R] = m.motor, dir = m.dir, k = R / .31, X = x => D.u + dir * x, v = m.gv, o = [X(0), v, zw], d = [dir, 0, 0], paint = coat(q); g.mat(paint);
  if (F.far) { turned(g, o, d, [[0, a], [R, a + .02], [R, b], [0, b + .04 * k]], F.n); box(g, [X((a + b) / 2) - .3 * (b - a), v - R * .8, foot], [X((a + b) / 2) + .3 * (b - a), v + R * .8, zw - R * .55], 0); return; }
  // The bearing of the shield reaches out to the brake drum, as far as the boss of the drum leaves room.
  const e = .055 * k, hub = .072 * k, nose = Math.max(a - .090 * k, Math.min(a - .030 * k, m.brake[0] + m.brake[2] + .030 * m.k + .005));
  turned(g, o, d, [[m.rw * .60, nose], [hub * .8, nose], [hub * .88, nose + .008 * k], [hub, a - .020 * k], [hub, a + .006 * k], [R * .55, a], [R - .030 * k, a + .010 * k], [R - .006 * k, a + .020 * k], [R, a + .032 * k], [R, a + e], [R - .006 * k, a + e + .002], [R - .006 * k, b - e - .002], [R, b - e], [R, b - .030 * k], [R - .010 * k, b - .012 * k], [R * .62, b + .012 * k], [R * .40, b + .040 * k], [hub, b + .046 * k], [hub, b + .075 * k], [hub * .8, b + .082 * k], [0, b + .082 * k]], F.near ? 56 : F.n);
  if (F.near) {
    // Raised panels of the shield toward the brake: three round the bearing, as in the plate, and the strap across it.
    const E = aim([X(a + .0015), v, zw], [-dir, 0, 0]); g.at(E, () => { for (let i = 0; i < 3; i++) { const c = PI / 2 + i * TAU / 3, w = .80, L = soft([...arcOf(R * .84, c - w, c + w, 12), ...arcOf(R * .42, c + w * .8, c - w * .8, 8)], .012, 2); slab(g, L, -.012 * k, .0045 * k, {bevel: .003 * k, step: 1}); } });
    const xs = X(a - .012 * k); box(g, [Math.min(xs, xs + dir * .019 * k), v - R * .92, zw - .026 * k], [Math.max(xs, xs + dir * .019 * k), v + R * .92, zw + .026 * k], .004 * k); for (const s of [-1, 1]) for (const q_ of [.28, .68]) { const y = v + s * R * q_, c = X(a - .024 * k); g.mat(paint); box(g, [c - .012 * k, y - .016 * k, zw - .052 * k], [c + .012 * k, y + .016 * k, zw + .052 * k], .003 * k); nut(g, F, [c, y, zw + .052 * k], [0, 0, 1], .009 * k); nut(g, F, [c, y, zw - .052 * k], [0, 0, -1], .009 * k); }
    // Bolts that hold the shields, round covers over the brushes at the commutator end, drain plug.
    g.mat(NUT); for (const [x, s] of [[a + .024 * k, -1], [b - .022 * k, 1]]) for (const t of [PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4]) nut(g, F, [X(x), v + (R - .010 * k) * Math.cos(t), zw + (R - .010 * k) * Math.sin(t)], [s * dir, 0, 0], .010 * k);
    g.mat(paint); for (const t of [.45, PI - .45]) turned(g, [X(b - e - .075 * k), v + (R - .008 * k) * Math.cos(t), zw + (R - .008 * k) * Math.sin(t)], [0, Math.cos(t), Math.sin(t)], [[.050 * k, 0], [.050 * k, .010 * k], [.044 * k, .014 * k], [.012 * k, .014 * k], [.010 * k, .024 * k], [0, .024 * k]], 16);
    // Maker's plate, six lines that cannot be read.
    g.mat(BRASS); const t = 1.0; g.at({X: [1, 0, 0], Y: [0, Math.sin(t), Math.cos(t)], Z: [0, -Math.cos(t), Math.sin(t)], o: [X(a + .15 * k), v - (R - .007 * k) * Math.cos(t), zw + (R - .007 * k) * Math.sin(t)], flip: false}, () => { g.box([-.055 * k, -.038 * k, -.003], [.055 * k, .038 * k, .0025], {bevel: .001}); g.mat(DARK); for (let i = 0; i < 5; i++) g.box([-.042 * k, (.026 - i * .013) * k, .0024], [(.042 - (i % 2) * .02) * k, (.029 - i * .013) * k, .0029]); });
    g.mat(paint);
  }
  // Lifting eye.
  const eye = [X(a + .14 * k), v, zw + R - .006 * k]; g.mat(FORGED); g.at(place(...eye), () => { g.turn([[.024 * k, 0], [.022 * k, .010 * k], [.013 * k, .018 * k], [.013 * k, .058 * k]], F.s); g.tube(ring(.030 * k, F.m).map(([x, z]) => [x, 0, .092 * k + z]).concat([[.030 * k, 0, .092 * k]]), .010 * k, F.near ? 8 : 5); });
  // Feet: thick bolted blocks on each side, and their webs to the barrel.
  g.mat(paint); const [x0, x1] = [X(a + .045 * k), X(b - .045 * k)].sort((p, r) => p - r), t0 = foot + .065 * k; for (const f of [-1, 1]) { const y = [v + f * R * .52, v + f * R * 1.02].sort((p, r) => p - r); box(g, [x0, y[0], foot], [x1, y[1], t0], F.near ? .006 * k : 0);
    // H1528: the body goes over into its feet in one sloping casting, no separate webs.
    g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [0, 0, 0], flip: false}, () => slab(g, [[v + f * R * .50, t0 - .001], [v + f * R * .80, t0 - .001], [v + f * R * .78, zw - R * .72], [v + f * R * .86, zw - R * .48], [v + f * R * .50, zw - R * .84]], x0 + .012 * k, x1 - .012 * k, {step: 1, bevel: F.near ? .004 * k : 0})); for (const x of [x0 + .075 * k, x1 - .075 * k]) { nut(g, F, [x, v + f * R * .90, t0], [0, 0, 1], .017 * k); g.mat(paint); } }
  // Terminal box on the side toward the panel; the conduit goes on from it (rest.mjs).
  if (term) { g.mat(paint); const [x, y, z] = term; box(g, [x - .055 * k, y - .032 * k, z - .045 * k], [x + .055 * k, y + .032 * k, z + .045 * k], F.near ? .004 : 0); if (F.near) { g.mat(BRASS); for (const s of [-1, 1]) for (const c of [-1, 1]) g.at(aim([x + s * .044 * k, y - .032 * k, z + c * .034 * k], [0, -1, 0]), () => g.turn([[.005 * k, 0], [.004 * k, .003], [0, .0035]], 8)); } }
}

// The whole machine on what carries it. `foot`: height of the bed's top.
export function drawMachine(g, p, F, q, foot, term) {
  if (q.kind === 'sheave' || !F.far) pedestal(g, F, q, foot);
  wormGear(g, p, F, q, foot); drawTurning(g, p, F, q); drawBrake(g, p, F, q, foot); drawMotor(g, F, q, foot, term);
}
void TEETH;
