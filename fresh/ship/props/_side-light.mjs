// Side lights as Utley and Roby cast them: what all patterns share. Round lights of
// every size here; the light that turns on two pins in side-light-pivot.mjs.
//
// Axes: x inboard, y to the right of whoever faces it in the cabin, z up. x 0 is the
// INNER face of the shell plate, in the middle of the hole. The spigot goes out through
// the plate, the flange lies on it inside, and nothing stands outside: the Big Piece,
// inside and out. Metres.
//
// Order of opening, all from one hand: the ring nuts are turned back along their
// threads, the bolts swing out of the forks, the light opens on its hinge.
import {works} from '../works.mjs';
import {PLATE} from '../structure/lights.mjs';

export const TAU = 2 * Math.PI, LEAD = .0254 / 11;  // 5/8 in Whitworth, 11 threads to the inch: inferred from the stem in the pictures
export const TURNS = 3, BOLT = .0079, RAD = Math.PI / 180;
export const DARK = 'store/bronze-dark', IRON = 'store/black-paint', WASH = 'store/gasket';
export const RUBBER = 'store/rubber-black';
// Facing inboard: the local z of g.turn becomes x.
export const FACE = {X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [0, 0, 0], flip: false};
export const facing = (x, y, z) => ({...FACE, o: [x, y, z]});
// At an angle about the light: X inboard, Y outward from the middle, Z along the rim.
export const about = (a, r = 0) => ({X: [1, 0, 0], Y: [0, Math.cos(a * RAD), Math.sin(a * RAD)], Z: [0, -Math.sin(a * RAD), Math.cos(a * RAD)], o: [0, r * Math.cos(a * RAD), r * Math.sin(a * RAD)], flip: false});

// Sizes of a round light by the hole in the plate. Glass over hole: .836 on the small
// light of the Big Piece, .76 on the third-class light at Holywood. Flange: what the
// ring of screws in the plate needs there, and .231 / .1715 of the hole at Holywood.
export function sizes(pattern, d) {
  const R = d / 2, iron = pattern === 'iron', deep = pattern === 'three' || pattern === 'fixed', c = {R, pattern, iron, deep};
  c.rim = R - .002; c.bore = R - .012; c.glass = iron ? R * .76 : R - .026; c.flange = iron ? R * 1.35 : R + .047; c.flat = iron ? R * 1.13 : 0;
  c.tf = iron ? .014 : .012; c.seat = deep ? .040 : .026; c.x0 = c.seat + .004; c.thick = deep ? .032 : .026; c.x1 = c.x0 + c.thick; c.pane = deep ? .0254 : .019;
  c.lid = R + .010; c.bolt = c.lid + .021; c.pin = c.seat - .003; c.hinge = [c.x0 + .010, c.lid + .017];
  // Hinge: half width of the barrel, out to the lugs, radius. Tongue: half width of a cheek along its length.
  c.hw = .017; c.hl = .034; c.hr = .0105; c.horn = [.026, .0165, .0125, .0135, .0175];
  // Read on the light at Holywood, .38 mm to the pixel: ring no wider than the hole, a broad barrel, a plain slotted tongue.
  if (iron) { c.lid = R + .001; c.bolt = c.lid + .038; c.hinge = [c.x0 + .010, c.lid + .024]; c.hw = .036; c.hl = .062; c.hr = .0185; c.horn = [.026, .0232, .0232, .0232, .0215]; }
  c.hung = iron || pattern === 'vent' ? 90 : 0; c.lugs = pattern === 'fixed' ? [] : iron ? [-90] : pattern === 'three' ? [90, 180, 270] : pattern === 'vent' ? [210, 330] : [120, 240];
  c.screws = Math.max(8, Math.round(TAU * (R + .022) / .13)); c.circle = iron ? R * 1.18 : R + .022;
  return c;
}
export const REACH = 110; // degrees the light opens; as far as its hinge lets it: inferred
// The storm cover: a cast disc on the same pin as the light, hung up out of the way. Let
// down over the shut light it takes the same bolt. UP: how far it is swung up.
export const UP = 135, OVER = .0045, DISC = .012;
export function opening(c, cover = false) {
  const parts = {hand: {turn: [1, 0, 0], at: [0, 0, 0], hidden: true}}, links = [], touch = [], one = c.lugs.length || 1;
  c.lugs.forEach((a, i) => {
    const F = about(a, c.bolt);
    parts['bolt-' + i] = {turn: F.Z, at: [c.pin, F.o[1], F.o[2]]};
    parts['run-' + i] = {slide: [1, 0, 0], on: 'bolt-' + i, hidden: true};
    parts['nut-' + i] = {turn: [1, 0, 0], at: [0, F.o[1], F.o[2]], on: 'run-' + i};
    // One after the other: each nut its three turns, then its bolt.
    const s = 40 * i / one, m = s + 28 / one, e = s + 40 / one;
    links.push({name: `thread ${i}`, cam: ['hand', 'nut-' + i], law: [[-1, 0], [s, 0], [m, 360 * TURNS], [101, 360 * TURNS]]},
      {name: `along ${i}`, cam: ['hand', 'run-' + i], law: [[-1, 0], [s, 0], [m, TURNS * LEAD], [101, TURNS * LEAD]]},
      {name: `swings ${i}`, cam: ['hand', 'bolt-' + i], law: [[-1, 0], [m, 0], [e, 80], [101, 80]]});
    touch.push(['bolt-' + i, 'frame', 'its pin in the cheeks', {at: [c.pin, F.o[1], F.o[2]], r: .019}], ['bolt-' + i, 'nut-' + i, 'thread', {at: [c.x1 + .018, F.o[1], F.o[2]], on: 'bolt-' + i, r: .032}]);
  });
  const H = about(c.hung, c.hinge[1]);
  parts.light = {turn: H.Z, at: [c.hinge[0], H.o[1], H.o[2]]};
  links.push({name: 'opens', cam: ['hand', 'light'], law: [[-1, 0], [42, 0], [100, REACH], [101, REACH]]});
  touch.push(['light', 'frame', 'the pin of the hinge', {at: parts.light.at, r: c.hl + .008}]);
  const drives = {}, mine = links.map(l => l.name);
  if (cover) {
    const T = 8, over = OVER + DISC, law = (to, L) => ({name: 'storm to ' + to, cam: ['storm', to], law: [[-1, L[0][1]], ...L, [101, L.at(-1)[1]]]});
    parts.storm = {turn: [1, 0, 0], at: [0, 0, 0], hidden: true}; parts.cover = {turn: H.Z, at: parts.light.at, zero: UP};
    const own = [law('cover', [[35, UP], [70, 0]])];
    c.lugs.forEach((_, i) => own.push(law('nut-' + i, [[0, 0], [25, 360 * T], [80, 360 * T], [100, 360 * over / LEAD]]), law('run-' + i, [[0, 0], [25, T * LEAD], [80, T * LEAD], [100, over]]), law('bolt-' + i, [[25, 0], [35, 80], [70, 80], [80, 0]])));
    links.push(...own); touch.push(['cover', 'frame', 'the pin of the hinge', {at: parts.light.at, r: c.hl + .022}], ['cover', 'light', 'side by side on one pin', {at: parts.light.at, r: c.hl + .022}]);
    drives.storm = {part: 'storm', unit: 'degrees', from: 0, to: 100, rest: 0, secs: 25, without: mine, by: 'by a steward or seaman before heavy weather; the time is a guess'};
    return works({parts, links, touch, driver: {part: 'hand', unit: 'degrees', from: 0, to: 100, rest: 0, secs: 14, without: own.map(l => l.name), by: 'by hand: ring nut, bolt, then the light; the time is a guess'}, drives});
  }
  return works({parts, links, touch, driver: {part: 'hand', unit: 'degrees', from: 0, to: 100, rest: 0, secs: 14, by: 'by hand: ring nuts, bolts, then the light; the time is a guess'}});
}

// --- pieces ----------------------------------------------------------------
export const FINE = {near: {n: 48, s: 16, t: 12, nut: 14}, plain: {n: 28, s: 8, t: 6, nut: 8}, far: {n: 16, s: 0, t: 4, nut: 5}};
// The iron flange is round, cut off straight at both sides.
const cut = (r, w, n) => Array.from({length: n}, (_, i) => { const t = (i + .5) / n * TAU; return [Math.max(-w, Math.min(w, r * Math.cos(t))), r * Math.sin(t)]; });
export function pane(g, r, x0, x1, n, mats) {
  for (const [x, s, m] of [[x0, -1, mats[0]], [x1, 1, mats[1]]]) {
    if (!m) continue; g.mat(m); const N = [s, 0, 0], at = k => Array.from({length: n}, (_, i) => { const t = i / n * TAU; return g.vertex([x, r * k * Math.cos(t), r * k * Math.sin(t)], N, [.5 + k * .5 * Math.cos(t), .5 + k * .5 * Math.sin(t)]); });
    const c = g.vertex([x, 0, 0], N, [.5, .5]), a = at(.6), b = at(1); // open rings, or the baker leaves it dark (#1616)
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, T = s > 0 ? g.tri.bind(g) : (p, q, r) => g.tri(p, r, q); T(c, a[i], a[j]); T(a[i], b[i], b[j]); T(a[i], b[j], a[j]); }
  }
}
// A turned ring facing inboard, [[radius, x], ...]. The stuff lies on it as on a flat
// casting; wound round, its pattern looked like the figure of wood.
export const flat = rows => ({uv: (i, j) => { const [x, y, z] = rows[i][j % rows[i].length]; return [y + x * .7, z + x * .7]; }});
export function lathe(g, P, n) {
  const rows = P.map(([r, x]) => Array.from({length: n}, (_, i) => { const t = (i + .5) / n * TAU; return [x, r * Math.cos(t), r * Math.sin(t)]; })), dir = i => Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]);
  const creaseRow = P.map((_, i) => i).slice(1, -1).filter(i => { const d = dir(i) - dir(i - 1); return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > .6; });
  g.loft(rows, {closeU: true, creaseRow, ...flat(rows)});
}
// A countersunk screw head with its slot, lying flush in the flange.
export function head(g, r, slot, n = 10) { g.turn([[r, 0], [r * .96, .0012], [.0005, .0016]], n); if (slot) { const m = g.material; g.mat(RUBBER); g.box([-r * .8, -.0009, .0012], [r * .8, .0009, .0019]); g.material = m; } }
// Bolt from its pin inboard along x, and the ring nut on it. In the frame of a lug.
export function stem(g, x, len, F) {
  g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [x, 0, 0], flip: false}, () => {
    g.turn([[BOLT * .9, 0], [BOLT * .9, len * .42], [BOLT, len * .44], [BOLT, len - .002], [BOLT * .75, len], [.0003, len]], F.t);
    // Thread: rings at the true pitch, drawn as ridges where the nut has left it.
    if (F.t > 8) for (let z = len * .46; z < len - .004; z += LEAD) g.turn([[BOLT * .96, z], [BOLT * 1.03, z + LEAD * .5], [BOLT * .96, z + LEAD]], F.t);
  });
  g.tube([[x, 0, -.0085], [x, 0, .0085]], .0098, F.t + 2, {caps: true});
}
// `k`: the ring by itself larger, as on the pivot light, where it reads 7 cm across.
export function ringNut(g, x, F, k = 1) {
  g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [x, 0, 0], flip: false}, () => g.turn([[BOLT + .0004, 0], [.0135, 0], [.0145, .002], [.0145, .006], [.0115, .009], [.0105, .014], [BOLT + .0004, .016]], Math.max(6, F.nut)));
  const c = x + .0155 + .0165 * k, R = .0165 * k, n = F.nut + 4;
  g.loft(Array.from({length: n + 1}, (_, i) => { const t = i / n * TAU, d = [Math.cos(t), Math.sin(t)]; return Array.from({length: Math.max(4, F.t - 2)}, (_, j) => { const q = j / Math.max(4, F.t - 2) * TAU, r = R + .0050 * k ** .5 * Math.cos(q); return [c + r * d[0], r * d[1], .0043 * k ** .5 * Math.sin(q)]; }); }), {closeU: true, flip: true});
}
// Two cheeks with a slot between them, seen along x: on the light a fork for the bolt.
function fork(g, x0, x1, y0, y1, gap, w, bevel) { for (const s of [-1, 1]) g.box([x0, y0, s > 0 ? gap : -gap - w], [x1, y1, s > 0 ? gap + w : -gap], {bevel}); }
// The horns of the light spread at root and tip, as cast: Big Piece and 04/0002.
function horns(g, x0, x1, y0, y1, gap, wide) {
  const L = y1 - y0, side = [0, .22, .5, .78, 1].map((t, i) => [t, wide[i]]);
  for (const s of [-1, 1]) {
    const ring = [...side.map(([t, w]) => [y0 + t * L, gap + w]), [y1, gap + .006], [y0 + .8 * L, gap], [y0, gap]].map(([y, z]) => [y, s * z]); if (s > 0) ring.reverse();
    const n = ring.length, N = ring.map((_, i) => { const p = ring[i], q = ring[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [0, (q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
    for (const [x, o] of [[x0, -1], [x1, 1]]) { const v = ring.map(q => g.vertex([x, ...q], [o, 0, 0], q)); for (const [a, b, c] of [[0, 1, 7], [1, 6, 7], [1, 2, 6], [2, 3, 6], [3, 4, 5], [3, 5, 6]]) { const [i, j, k] = s < 0 ? [a, b, c] : [7 - a, 7 - c, 7 - b]; if (o > 0) g.tri(v[i], v[j], v[k]); else g.tri(v[i], v[k], v[j]); } }
    ring.forEach((p, i) => { const q = ring[(i + 1) % n], v = [[x0, p], [x0, q], [x1, q], [x1, p]].map(([x, r]) => g.vertex([x, ...r], N[i], [x, r[0]])); g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); });
  }
}

// --- in a room -------------------------------------------------------------
// Set down in a room (ship/lights-inside.mjs, option `room`) a light leaves out what
// ports() in underwater.mjs draws for the sea: the spigot in the hole and the outer face
// of the glass. In their place it brings the piece of painted plate it is screwed to.
export const glassOf = o => o.room ? [null, 'portInside'] : o.sea ? ['portOutside', 'portInside'] : ['store/glass-clear', 'store/glass-clear'];
//
// room(pattern, d) says how much of the wall a light needs, as half breadth, foot and
// head from the middle of the hole: `plate` that piece of plating, `clear` the least
// opening in a lining through which the light is seen whole and can be worked.
const ROOM = {pivot: {plate: [.470, -.470, .470], clear: [.390, -.425, .425]}, vent: {plate: [.285, -.245, .725], clear: [.255, -.215, .700]}, window: {plate: [.480, -.540, .540], clear: [.450, -.510, .510]}, flush: {plate: [.390, -.490, .490], clear: [.360, -.460, .460]}};
export function room(pattern, d) {
  if (ROOM[pattern]) return ROOM[pattern];
  const c = sizes(pattern, d), w = c.flange + .045, v = c.iron ? c.flange + .020 : c.R + .080; return {plate: [w, -w, w], clear: [v, -v, v]};
}
// With `room: 'bare'` the wall itself goes up to the ring, by seatPlate() of lights-inside.mjs: an object takes
// one light for the whole of itself, and its square stood out white from the plating (walk-2, 157, 158).
export const seatRing = (pattern, d, n = 16) => { if (pattern === 'pivot') return Array.from({length: n}, (_, i) => { const t = (i + .5) / n * TAU; return [(.425 - .02) * Math.cos(t), (.425 - .02) * Math.sin(t)]; }); const c = sizes(pattern, d); return cut(c.flange - .02, c.flat ? c.flat - .012 : 9, n); };
export function backing(g, [w, lo, hi], ring, how) {
  if (how === 'bare') return; const n = ring.length, x = .004, at = ([y, z]) => g.vertex([x, y, z], [1, 0, 0], [y, z]), box = [[w, lo], [w, hi], [-w, hi], [-w, lo]];
  g.mat('steelWhite');
  // Counterclockwise from inboard: each point of the ring goes with the corner of its quarter.
  const q = ([y, z]) => y >= 0 ? z >= 0 ? 1 : 0 : z >= 0 ? 2 : 3, R = ring.map(at), B = box.map(at);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = q(ring[i]), b = q(ring[j]); g.tri(R[i], B[a], R[j]); if (a !== b) g.tri(R[j], B[a], B[b]); }
}
// Where the plating leans, so does the light: `lean` in degrees, its face turned down.
export const tilted = (g, p, draw) => { const a = (p.with.lean ?? 0) * RAD, c = Math.cos(a), s = Math.sin(a); if (!a) return draw(); g.at({X: [c, 0, -s], Y: [0, 1, 0], Z: [s, 0, c], o: [0, 0, 0], flip: false}, draw); };

export function round(g, p, c) { tilted(g, p, () => whole(g, p, c)); }
export function whole(g, p, c) {
  const F = FINE[p.with.form], far = p.with.form === 'far', near = p.with.form === 'near', glass = glassOf(p.with), inside = !!p.with.room;
  const frame = c.iron ? IRON : p.with.paint ? 'store/gloss-white' : DARK;
  if (inside) backing(g, room(c.pattern, 2 * c.R).plate, seatRing(c.pattern, 2 * c.R), p.with.room);
  // From afar: two rings, the glass, a knob for each nut.
  if (far) {
    const n = F.n, X = c.x1 - .002; g.mat(frame); lathe(g, inside ? [[c.flat ? c.flange * .95 : c.flange, 0], [c.flat ? c.flange * .95 : c.flange, c.tf], [c.lid, c.tf], [c.lid, c.seat]] : [[c.bore, c.seat], [c.bore, -PLATE + .004], [c.rim, -PLATE + .004], [c.rim, 0], [c.flat ? c.flange * .95 : c.flange, 0], [c.flat ? c.flange * .95 : c.flange, c.tf], [c.lid, c.tf], [c.lid, c.seat], [c.bore, c.seat]], n);
    const lid = () => { g.mat(DARK); lathe(g, [[c.glass, c.x0], [c.lid, c.x0], [c.lid, X], [c.glass, X], [c.glass, c.x0]], n); pane(g, c.glass + .0015, c.x0 + .0045, c.x0 + .020, n, glass); for (const a of c.lugs) g.at(about(a, 0), () => g.box([c.x0, c.lid - .006, -.022], [X, c.bolt + .012, .022])); };
    c.lugs.forEach((a, i) => { p.move('bolt-' + i, () => {}); p.move('nut-' + i, () => { g.mat(DARK); g.at(about(a, c.bolt), () => g.box([X, -.017, -.006], [X + .045, .017, .006])); }); });
    if (c.lugs.length) p.move('light', lid); else lid();
    if (p.works?.parts.cover) p.move('cover', () => { const S = Math.sin(UP * RAD), C = Math.cos(UP * RAD), [hx, hr] = c.hinge, back = {X: [C, S, 0], Y: [-S, C, 0], Z: [0, 0, 1], o: [hx - C * hx + S * hr, hr - S * hx - C * hr, 0], flip: false}; g.at(about(c.hung), () => g.at(back, () => { const x = c.x1 + OVER; g.mat(IRON); lathe(g, [[.0005, x], [c.lid, x], [c.lid, x + DISC], [.0005, x + DISC]], n); g.box([x, c.lid - .01, -.045], [x + DISC, hr, .045]); })); });
    return;
  }
  // Fixed ring: spigot through the plate, flange, seat.
  g.mat(frame);
  if (c.iron) {
    const A = (r, x) => Array.from({length: F.n}, (_, i) => { const t = (i + .5) / F.n * TAU; return [x, r * Math.cos(t), r * Math.sin(t)]; }), B = x => cut(c.flange, c.flat, F.n).map(q => [x, ...q]);
    if (inside) { const R =[B(0), B(c.tf - .002), B(c.tf).map(([x, y, z]) => [x, y * .99, z * .99]), A(c.R + .008, c.tf), A(c.R + .006, c.seat), A(c.bore + .002, c.seat)]; g.loft(R, {closeU: true, creaseRow: [1, 2, 3, 4], ...flat(R)}); }
    else g.loft([A(c.bore, -PLATE + .004), A(c.rim, -PLATE + .004), A(c.rim, 0), B(0), B(c.tf - .002), B(c.tf).map(([x, y, z]) => [x, y * .99, z * .99]), A(c.R + .008, c.tf), A(c.R + .006, c.seat), A(c.bore, c.seat), A(c.bore, -PLATE + .004)], {closeU: true, creaseRow: [1, 2, 3, 4, 5, 6, 7, 8], uv: (i, j) => { const x = [-PLATE, -PLATE, 0, 0, c.tf, c.tf, c.tf, c.seat, c.seat, -PLATE][i] * .7, r = [c.bore, c.rim, c.rim, c.flange, c.flange, c.flange, c.R, c.R, c.bore, c.bore][i], t = (j + .5) / F.n * TAU; return [r * Math.cos(t) + x, r * Math.sin(t) + x]; }});
  } else if (inside) lathe(g, [[c.flange, 0], [c.flange, c.tf - .002], [c.flange - .002, c.tf], [c.R + .010, c.tf], [c.R + .008, c.tf + .002], [c.R + .006, c.seat], [c.bore + .002, c.seat]], F.n);
  else (lathe(g, [[c.bore, -PLATE + .004], [c.rim, -PLATE + .004], [c.rim, 0], [c.flange, 0], [c.flange, c.tf - .002], [c.flange - .002, c.tf], [c.R + .010, c.tf], [c.R + .008, c.tf + .002], [c.R + .006, c.seat], [c.bore, c.seat], [c.bore, -PLATE + .004]], F.n));
  if (!far) for (let i = 0; i < c.screws; i++) {
    const a = (i + .5) / c.screws * 360, q = [c.circle * Math.cos(a * RAD), c.circle * Math.sin(a * RAD)];
    if (c.flat && Math.abs(q[0]) > c.flat - .012) q[0] = Math.sign(q[0]) * (c.flat - .014);
    // Countersunk from outside, a nut on the flange within: stubs with nuts on the Big Piece.
    g.at(facing(c.tf - .0002, ...q), () => { if (near) { g.turn([[.0095, 0], [.0095, .006], [.0075, .0075], [.0050, .0075], [.0045, .0105], [.0003, .011]], 6); } else g.turn([[.0092, 0], [.008, .007], [.0003, .0095]], 5); });
  }
  // Lugs on the flange: a pair of cheeks for each bolt, and the knuckles of the hinge.
  if (!far) c.lugs.forEach(a => g.at(about(a, c.bolt), () => { g.mat(frame); fork(g, c.tf - .001, c.pin + .010, -.013, .013, .0095, .006, .001); g.mat(DARK); g.tube([[c.pin, 0, -.0165], [c.pin, 0, .0165]], .005, F.t, {caps: true}); }));
  if (c.lugs.length) g.at(about(c.hung, c.hinge[1]), () => { g.mat(frame); g.box([c.tf - .001, -c.hr, -c.hw], [c.hinge[0] - .004, c.hr, c.hw], {bevel: .001}); g.tube([[c.hinge[0], 0, -c.hw], [c.hinge[0], 0, c.hw]], c.hr, F.t + 2, {caps: true}); if (!far) { g.mat(DARK); const q = c.hl + (p.works?.parts.cover ? .019 : .006); g.tube([[c.hinge[0], 0, -q], [c.hinge[0], 0, q]], .0052, F.t, {caps: true}); } });
  c.lugs.forEach((a, i) => {
    const at = d => g.at(about(a, c.bolt), d);
    p.move('bolt-' + i, () => { if (!far) { g.mat(DARK); at(() => stem(g, c.pin, c.x1 + .034 - c.pin, F)); } });
    p.move('nut-' + i, () => { g.mat(DARK); at(() => ringNut(g, c.x1 + .0002, F)); });
  });
  const lid = () => {
    g.mat(DARK); const r = c.glass, L = c.lid;
    (lathe(g, [[r, c.x0 + .003], [r + .002, c.x0], [L - .002, c.x0], [L, c.x0 + .002], [L, c.x1 - .004], [L - .004, c.x1], [r + .010, c.x1], [r + .008, c.x1 - .003], [r + .002, c.x1 - .003], [r, c.x1 - .005], [r, c.x0 + .003]], F.n));
    if (!far) { g.mat(RUBBER); const w = Math.min(c.R + .004, L - .002); (lathe(g, [[c.R - .010, c.seat + .0003], [w, c.seat + .0003], [w, c.x0 + .0002], [c.R - .010, c.x0 + .0002], [c.R - .010, c.seat + .0003]], F.n)); }
    pane(g, r + .0015, c.x0 + .0045, c.x0 + .0045 + Math.min(c.pane, c.thick - .010), F.n, glass);
    g.mat(DARK);
    for (const a of c.lugs) g.at(about(a, 0), () => horns(g, c.pin + .0125, c.x1 - .0005, L - .005, c.bolt + (c.iron ? .026 : .014), .0092, c.horn));
    if (c.lugs.length) g.at(about(c.hung, 0), () => { for (const s of [-1, 1]) { const z = [s * (c.hw + .0008), s * c.hl].sort((a, b) => a - b); g.box([c.x0 + .001, L - (c.iron ? .012 : .004), z[0]], [c.x1 - .004, c.hinge[1], z[1]], {bevel: far ? 0 : .0015}); g.tube([[c.hinge[0], c.hinge[1], z[0]], [c.hinge[0], c.hinge[1], z[1]]], c.hr, F.t + 2, {caps: true}); } });
    else if (!far) for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU, q = (r + .010 + L) / 2; g.at(facing(c.x1 - .0006, q * Math.cos(a), q * Math.sin(a)), () => head(g, .0065, near)); }
  };
  if (c.lugs.length) p.move('light', lid); else lid();
  if (p.works?.parts.cover) p.move('cover', () => {
    // Drawn shut, in the frame of its hinge, and laid back by UP.
    const H = about(c.hung), C = Math.cos(UP * RAD), S = Math.sin(UP * RAD), [hx, hr] = c.hinge, x = c.x1 + OVER, L = c.lid;
    const back = {X: [C, S, 0], Y: [-S, C, 0], Z: [0, 0, 1], o: [hx - C * hx + S * hr, hr - S * hx - C * hr, 0], flip: false};
    g.at(H, () => g.at(back, () => {
      g.mat(IRON);
      // A disc dished outward, with a rim that bears on the light and a rib across.
      g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [x, 0, 0], flip: false}, () => lathe(g, [[.0005, .002], [c.glass, .002], [c.glass + .006, 0], [L - .002, 0], [L, .002], [L, DISC - .003], [L - .003, DISC], [c.glass + .004, DISC], [c.glass - .008, .009], [.0005, .009]], F.n));
      if (!far) { g.box([x + .008, -L + .02, -.006], [x + .015, L - .02, .006], {bevel: .002}); g.tube(Array.from({length: 9}, (_, i) => { const t = i / 8 * Math.PI; return [x + .012 + .020 * Math.sin(t), -L * .62 + .018 * Math.cos(t), 0]; }), .0035, F.t); }
      g.at({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [0, 0, 0], flip: false}, () => horns(g, x + .0005, x + DISC - .0005, L - .005, c.bolt + .024, .0092, c.horn));
      for (const s of [-1, 1]) { const z = [s * (c.hl + .0015), s * (c.hl + .0135)].sort((a, b) => a - b); g.box([x + .0005, L - .040, z[0]], [x + DISC, hr + .004, z[1]], {bevel: far ? 0 : .0015}); g.box([hx, hr - .009, z[0]], [x + .001, hr + .004, z[1]]); g.tube([[hx, hr, z[0]], [hx, hr, z[1]]], .0105, F.t + 2, {caps: true}); }
    }));
  });
}
