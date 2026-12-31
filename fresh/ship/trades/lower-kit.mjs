// What the cabins of the second and third class and the crew's rooms share:
// drawn pieces, soft things, walls, bare steel overhead, side lights.
//
// A room is drawn from its ring on the plan. frameOf() gives it axes of its
// own: X away from the wall of the washstand, Y across. Things that have a
// left and a right hand exist twice, `name` and `name-m`, so a mirrored cabin
// is a true mirror image.
import {readFileSync} from 'node:fs';
import {place, sub, add, mul, cross, dot, unit} from '../core.mjs';
import {plan, roomOf, frameX, inside, above} from '../plan.mjs';
import {facing} from '../steel.mjs';
import {items} from '../structure/list.mjs';
import {proudStrakes} from '../structure/under.mjs';
import {half} from '../sheets.mjs';
import {listOf} from '../networks.mjs';
import {YIELDED} from '../port-partitions.mjs';
import {FRONT, byFront} from '../house-fronts.mjs';
import {fill, openings} from '../lights-inside.mjs';
import {SIDE, WALL, beam} from '../section.mjs';
import {DRAWN} from '../palette/lower.mjs';
import {panelled, THIRD_PANELS} from '../panels.mjs';

const AT = JSON.parse(readFileSync(new URL('../../textures/lower.json', import.meta.url), 'utf8'));
export const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
export const both = f => { for (const k of [-1, 1]) f(k); };
export const box = (g, x0, y0, z0, x1, y1, z1, bevel = .004, skip = '') => g.box([x0, y0, z0], [x1, y1, z1], {bevel, skip});

export const SECOND = {evidence: 'RMG 20503 and 20504 (Harland & Wolff), Olympic, second-class staterooms E 89 and E 90; sizes by Olympic’s sale list of 1935, lots 3017 to 3067', status: 'sister', ship: 'Olympic'};
export const THIRD = {evidence: '“3rd Class Cabin”, Byron, Olympic; the third-class cabin in the White Star booklet; sale list of 1935, lots 2834 to 2880', status: 'sister', ship: 'Olympic'};
export const CREW = {evidence: 'Sale list of Olympic, 1935, lots 2621 and 2622, quartermasters: six iron bunks, six-door locker 3 ft 7, three-door ditto 1 ft 9, two chests 3 ft 6, table 4 ft 6, three forms, two mirrors, two-tier bracket', status: 'sister', ship: 'Olympic'};
export const TUBES = {evidence: 'Harland & Wolff H1313 (Rotterdam, 1908) and H1199 (Pericles, 1908): iron berths of tube', status: 'similar', ship: 'Rotterdam'};
export const guess = evidence => ({evidence, status: 'inferred', ship: 'Titanic'});

// --- drawn pieces ------------------------------------------------------------
// Place of a piece on its sheet, 0 to 1 across it and up it.
export const uvOf = (name, metres = false) => { const {u, v} = AT[name]; return DRAWN ? (s, t) => [u[0] + (u[1] - u[0]) * s, v[0] + (v[1] - v[0]) * t] : metres ? (s, t) => [s * AT[name].mm[0] / 1000, t * AT[name].mm[1] / 1000] : (s, t) => [s, t]; };
export const sizeOf = name => AT[name].mm.map(v => v / 1000);
const CLOTH = {curtain: 'lowerCurtain', moquette: 'lowerMoquette', lino: 'lowerLino', check: 'lowerCheck', counterpane: 'lowerCover', towel: 'lowerTowel'};

// Cuts of a length into whole repeats and `n` steps in all.
const cuts = (l, repeat, n, from) => { const out = new Set([0, l]); for (let k = Math.ceil(from / repeat + 1e-6); k * repeat < from + l - 1e-6; k++) out.add(k * repeat - from); for (let i = 1; i < n; i++) { const v = l * i / n; if (![...out].some(o => Math.abs(o - v) < l / n * .3)) out.add(v); } return [...out].sort((a, b) => a - b); };
// A curved surface P(s, t), s and t in metres of cloth, seen from the side of
// ds x dt. Cloth of a sheet cannot repeat by itself, so each repeat is a patch
// of its own; the normals come from P, and no seam shows in the light.
export function surface(g, name, P, W, H, nu, nv, {two = false, from = [0, 0], flip = false} = {}) {
  const [rw, rh] = AT[name] ? sizeOf(name) : [1e3, 1e3], uv = AT[name] ? uvOf(name, true) : null, U = cuts(W, rw, nu, from[0]), V = cuts(H, rh, nv, from[1]), e = 2e-3;
  g.mat(CLOTH[name] ?? name);
  const nrm = (s, t, k) => { const a = sub(P(Math.min(W, s + e), t), P(Math.max(0, s - e), t)), b = sub(P(s, Math.min(H, t + e)), P(s, Math.max(0, t - e))), n = cross(a, b); return mul(unit(Math.hypot(...n) < 1e-12 ? [0, 0, 1] : n), k); };
  for (const k of two ? [1, -1] : [flip ? -1 : 1]) for (let i = 1; i < U.length; i++) for (let j = 1; j < V.length; j++) {
    const [a, b, c, d] = [U[i - 1], V[j - 1], U[i], V[j]], cu = Math.floor((from[0] + (a + c) / 2) / rw), cv = Math.floor((from[1] + (b + d) / 2) / rh);
    const v = (s, t) => g.vertex(P(s, t), nrm(s, t, k), uv ? uv((from[0] + s) / rw - cu, (from[1] + t) / rh - cv) : [s, t]);
    const q = [v(a, b), v(c, b), v(c, d), v(a, d)];
    if (k > 0) { g.tri(q[0], q[1], q[2]); g.tri(q[0], q[2], q[3]); } else { g.tri(q[0], q[2], q[1]); g.tri(q[0], q[3], q[2]); }
  }
}
// A flat piece of a sheet, whole: a notice, the certificate.
export const picture = (g, name, p, du, dv, {turned = false, mat = 'lowerWhite'} = {}) => { const f = uvOf(name), a = Math.hypot(...du), b = Math.hypot(...dv); g.mat(mat); g.quad(p, du, dv, {step: 9, uv: (s, t) => turned ? f(1 - t / b, s / a) : f(s / a, t / b)}); };

// Rounds the corners of an open line.
export const soften = (p, n = 2) => { for (let k = 0; k < n; k++) p = [p[0], ...p.slice(1).flatMap((b, i) => { const a = p[i], m = t => a.map((v, j) => v + (b[j] - v) * t); return i === 0 ? [m(.75)] : i === p.length - 2 ? [m(.25)] : [m(.25), m(.75)]; }), p.at(-1)]; return p; };
// Upholstery: an outline in Y and Z carried along X, with its two ends.
export function bolster(g, name, line, x0, x1, {from = [0, 0], ends = true, round = 2} = {}) {
  const p = soften(line, round), at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const Q = t => { let i = 1; while (i < p.length - 1 && at[i] < t) i++; const k = (t - at[i - 1]) / (at[i] - at[i - 1] || 1); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; };
  // Drawn from the front at the foot, over the top, to the back.
  surface(g, name, (s, t) => { const [y, z] = Q(t); return [x1 - s, y, z]; }, x1 - x0, at.at(-1), 5, p.length - 1, {from});
  if (!ends) return;
  const f = uvOf(name, true), [w, h] = sizeOf(name), y0 = Math.min(...p.map(q => q[0])), z0 = Math.min(...p.map(q => q[1])), ring = p.map(([y, z]) => [y, z]);
  for (const [x, k] of [[x0, true], [x1, false]]) g.fill(ring, ([y, z]) => [x, y, z], {step: 9, flip: k, uv: ([y, z]) => f(Math.min(1, (y - y0) / w), Math.min(1, (z - z0) / h))});
}
// Pillow lying flat with its middle at x, y and its foot at z. `l` is along X.
export function pillow(g, name, x, y, z, l, w, h, sag = 0) {
  const lift = (a, b) => (1 - Math.abs(a) ** 3.2) ** .55 * (1 - Math.abs(b) ** 3.2) ** .55, P = k => (s, t) => { const a = Math.max(-1, Math.min(1, s / l * 2 - 1)), b = Math.max(-1, Math.min(1, t / w * 2 - 1)), e = 1 - .05 * (a * a * b * b), q = lift(a, b); return [x + a * l / 2 * e, y + b * w / 2 * e, z + h * (.34 + (k > 0 ? .66 : -.34) * q) + sag * a * h * .5 * q]; };
  surface(g, name, P(1), l, w, 10, 9); surface(g, name, P(-1), l, w, 6, 5, {flip: true});
}
// A flat piece of wood of any outline. U and V span it, W is its thickness.
export function slab(g, ring, o, U, V, W, {step = 9, edge} = {}) {
  const left = dot(cross(U, V), W) < 0, a = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); if (a < 0) ring = [...ring].reverse();
  const L = k => ([u, v]) => add(o, add(mul(U, u), add(mul(V, v), mul(W, k))));
  g.fill(ring, L(1), {step, flip: left}); g.fill(ring, L(0), {step, flip: !left});
  if (edge) g.mat(edge);
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], A = L(0)(p); g.quad(A, sub(L(0)(q), A), W, {step, back: left}); });
}
// Raised moulding round a rectangle on a face that looks along +x.
export function rim(g, x, y0, z0, y1, z1, w = .014, t = .006) {
  g.mould([[0, 0], [0, t * .8], [-w * .35, t], [-w * .7, t * .5], [-w, 0]], [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], {closed: true, up: [1, 0, 0]});
}
// Turned work with its axis along +x.
export const turned = (g, x, y, z, line, n = 10) => g.at(place(x, y, z, 0, {tilt: Math.PI / 2}), () => g.turn(line, n));
export const knob = (g, x, y, z, r = .014, mat = 'brass') => { g.mat(mat); turned(g, x, y, z, [[r * .9, 0], [r * .45, r * .3], [r * .4, r], [r, r * 1.5], [r * .8, r * 2.2], [.0005, r * 2.4]], 8); };
// Row of small turned pillars with a rail over them.
export function gallery(g, x, y0, y1, z, h, n) {
  for (const y of range(y0, y1, n)) g.at(place(x, y, z), () => g.turn([[.006, 0], [.0085, h * .3], [.004, h * .5], [.0085, h * .7], [.006, h]], 6));
  box(g, x - .008, y0 - .008, z + h, x + .008, y1 + .008, z + h + .008, 0);
}
export const tumbler = (g, x, y, z, r = .033, h = .095) => { g.mat('glass'); g.at(place(x, y, z), () => g.turn([[r * .82, .001], [r, h]], 9)); };
export const carafe = (g, x, y, z) => { g.mat('glass'); g.at(place(x, y, z), () => g.turn([[.045, .001], [.056, .03], [.054, .075], [.03, .12], [.017, .15], [.017, .185], [.028, .205]], 10)); };

// --- the room -------------------------------------------------------------------
// Rooms with a mouth of fresh air on a run: ventilation.mjs draws it, so no ventilator slide here.
const OWN_LINING = /marconi|wireless|silent|chart|wheelhouse|uptake|grand|gymnasium/; // these draw their own, nearer to the line
let airy;
export const vented = id => (airy ??= new Set([...listOf('ventilation').values()].filter(e => e.what === 'outlet' && e.room).map(e => e.room))).has(id);
const meet = (a, b) => { const d = a.e[0] * b.e[1] - a.e[1] * b.e[0], w = [b.o[0] - a.o[0], b.o[1] - a.o[1]], t = (w[0] * b.e[1] - w[1] * b.e[0]) / d; return [a.o[0] + a.e[0] * t, a.o[1] + a.e[1] * t]; };
const kept = new Map();
// Inner faces: partitions stand .05 in from their middle, the lining on the
// ship's side .30 in from the plating at the narrowest of its height.
export function shape(id) {
  if (kept.has(id)) return kept.get(id);
  const r = roomOf(id), k = Math.sign(r.mid[1]), n = r.ring.length;
  const edges = r.walls.map((w, i) => {
    const l = w.length, e = [(w.q[0] - w.p[0]) / l, (w.q[1] - w.p[1]) / l], m = [-e[1], e[0]], off = Math.abs(Math.abs(w.p[1]) - half(w.p[0], r.z + 1)), side = SIDE.decks.includes(r.d) && w.open.length > 0 && off < .9;
    // Aft she flares, at d2-s-wing1 by .66 in the first metre: there the lining stands on the
    // line of the plan, as in every other room (cabins.mjs, shell).
    if (!side || off >= .35) return {i, w, e, n: m, o: [w.p[0] + m[0] * WALL.face, w.p[1] + m[1] * WALL.face], side};
    const Y = x => k * (Math.min(...[.05, .8, 1.6, 2.4].map(v => half(x, r.z + v))) - SIDE.face), p = [w.p[0], Y(w.p[0])], q = [w.q[0], Y(w.q[0])], d = Math.hypot(q[0] - p[0], q[1] - p[1]), f = [(q[0] - p[0]) / d, (q[1] - p[1]) / d];
    return {i, w, e: f, n: [-f[1], f[0]], o: p, side};
  });
  const ring = edges.map((b, i) => meet(edges[(i + n - 1) % n], b));
  edges.forEach((b, i) => {
    b.p = ring[i]; b.q = ring[(i + 1) % n]; b.l = Math.hypot(b.q[0] - b.p[0], b.q[1] - b.p[1]);
    const lead = (b.p[0] - b.w.p[0]) * b.e[0] + (b.p[1] - b.w.p[1]) * b.e[1];
    // As one sees the wall from the room, left to right: from q to p.
    b.holes = b.side ? [] : b.w.openings.map(o => ({a: b.l - (o.b - lead), b: b.l - (o.a - lead), lo: o.lo, hi: o.hi}));
    // The fronts of the houses on B, A and the boat deck are lined .085 in (house-fronts.mjs). Taken for
    // .05, all that hangs there stood 35 mm deep in the lining: 71 hooks, 57 bells, 34 pockets (owner's
    // note 79). Ring and at() stay as they were, for the arrangements of the cabins and their wires were
    // worked out in them; what hangs is brought out by `skin` when it is drawn: proud(), below. A room
    // lined by its own maker keeps .05.
    b.skin = !b.side && byFront(r.d, b.w.p, b.w.q) && !OWN_LINING.test(id) ? FRONT - WALL.face : 0;
    b.at = (s, z, out = 0) => { const x = b.q[0] - b.e[0] * s + b.n[0] * out, y = b.q[1] - b.e[1] * s + b.n[1] * out; return [x, y, r.floor(x) + z]; };
  });
  // Walls go by number in the lists of the rooms. Where a partition slants clear of a side light
  // (port-partitions.mjs), the slant has the number of the wall it ends, and a place along the
  // wall is still counted from the corner at the ship's side.
  const slant = b => YIELDED.some(y => y.d === r.d && [b.w.p, b.w.q].some(v => Math.abs(v[0] - y.x) < .002 && Math.abs(v[1] - y.knee) < .002) && [b.w.p, b.w.q].some(v => Math.abs(v[0] - y.to) < .002 && Math.abs(v[1] - y.y) < .15));
  const plain = edges.filter(b => !slant(b));
  const wall = (no, s = 0) => { const b = plain[no], left = edges[(b.i + 1) % n], right = edges[(b.i + n - 1) % n]; if (slant(left)) return s < left.l ? {b: left, s} : {b, s: s - left.l}; return s > b.l && slant(right) ? {b: right, s: s - b.l} : {b, s}; };
  const out = {id, r, ring, edges, wall, k, floor: r.floor, h: r.height, steel: r.height - beam(r.d, r.ring[0][0])};
  // The openings for the side lights: lights-inside.mjs, as in every other room.
  for (const b of edges) if (b.side) for (const o of openings(r.d, b.q, b.p, b.n, r.floor, {hi: out.steel - .17})) b.holes.push({...o, port: o.light});
  kept.set(id, out);
  return out;
}
// The place [x, y, z, turn] of a thing that hangs flat on a wall of room R, brought out to the face of the lining there.
export function proud(R, at) {
  const n = [Math.cos(at[3]), Math.sin(at[3])];
  const b = R.edges.find(b => { const v = [at[0] - b.q[0], at[1] - b.q[1]], s = -(v[0] * b.e[0] + v[1] * b.e[1]); return b.skin && b.n[0] * n[0] + b.n[1] * n[1] > .99 && Math.abs(v[0] * b.n[0] + v[1] * b.n[1]) < .03 && s > -.02 && s < b.l + .02; });
  return b ? [at[0] + b.n[0] * b.skin, at[1] + b.n[1] * b.skin, ...at.slice(2)] : at;
}
// Axes for the furniture. `wash` is the number of the wall X starts from,
// `y0` the number of the wall Y starts from. The two must be at right angles.
export function frameOf(R, wash, y0) {
  const a = R.edges[wash], b = R.edges[y0], X = a.n, Y = b.n, o = meet({o: a.p, e: a.e}, {o: b.p, e: b.e}), mirror = X[0] * Y[1] - X[1] * Y[0] < 0, turn = Math.atan2(X[1], X[0]);
  const at = (x, y) => [o[0] + X[0] * x + Y[0] * y, o[1] + X[1] * x + Y[1] * y], f = {at, turn, mirror, o};
  f.in = (g, draw, z = 0) => g.at(place(...o, R.floor(o[0]) + z, turn, {mirror}), () => draw(g));
  // Sets a thing down. `hand` is 1 or -1 for what has a left and a right.
  f.put = (g, name, x, y, z = 0, {turn: t = 0, scale, hand = 0} = {}) => { const p = at(x, y); return g.put('lower/' + name + (hand && hand < 0 !== mirror ? '-m' : ''), ...p, R.floor(p[0]) + z, turn + (mirror ? -t : t), {scale}); };
  return f;
}

// Walls of a room. `style(edge)` chooses the lining: panel2, panel3, boards or
// steel. `foot` is a dark skirting, `top` the foot of the cornice, or none.
export function walls(g, R, {style, foot = .12, base = 'lowerBase', cornice = .115, gap = .012, keep = {}} = {}) {
  const top = R.steel - gap, head = cornice ? top - cornice : top;
  for (const b of R.edges) {
    const how = style(b), piece = how === 'steel' ? null : AT[how], [bw, bh] = piece ? sizeOf(how) : [.8, 1], low = how === 'boards' ? 0 : Math.max(0, head + .02 - bh), hi = piece ? Math.min(head + .02, low + bh) : R.h, f = piece ? uvOf(how, how === 'boards') : null;
    const holes = b.holes, n = Math.max(1, Math.round(b.l / bw)), mat = how === 'steel' ? 'steelWhite' : how === 'boards' ? 'lowerBoards' : 'lowerWhite';
    // Panels with real relief (panels.mjs). `list`: where they stand, if a picture tells.
    if (how === 'sunk') { const p = b.at(0, 0), q = b.at(b.l, 0); g.mat('store/gloss-white'); panelled(g, p, q, p[2], R.h, {...THIRD_PANELS, cornice: null, head: THIRD_PANELS.head + cornice, list: keep[b.i]?.list}, {top, openings: holes, ground: t => b.at(t, 0)[2] - p[2]}); }
    else {
    // One net for each wall, less its holes. Light passes between points that
    // share a corner only, so a wall in loose pieces comes out in patches.
    const line = (a, c, more, from) => [a, ...[...more, ...holes.flatMap(from)].filter(v => v > a + .004 && v < c - .004), c].sort((p, q) => p - q).filter((v, i, l) => !i || v - l[i - 1] > 1e-4);
    const net = (S, Z, uv) => {
      const pts = new Map(), v = (i, j) => { const k = i + j * 1e4; if (!pts.has(k)) pts.set(k, g.vertex(b.at(S[i], Z[j]), [...b.n, 0], uv(S[i], Z[j]))); return pts.get(k); };
      for (let i = 1; i < S.length; i++) for (let j = 1; j < Z.length; j++) { const s = (S[i - 1] + S[i]) / 2, z = (Z[j - 1] + Z[j]) / 2; if (holes.some(o => s > o.a && s < o.b && z > o.lo && z < o.hi)) continue; const p = v(i - 1, j - 1), q = v(i, j - 1), r = v(i, j), t = v(i - 1, j); g.tri(p, q, r); g.tri(p, r, t); }
    };
    // Every other panel is turned about, so that both agree at their joint.
    const fold = s => { const u = s / b.l * n, i = Math.min(n - 1, Math.floor(u + 1e-7)), t = u - i; return i % 2 ? 1 - t : t; };
    const S = line(0, b.l, range(0, b.l, piece ? n : Math.max(1, Math.ceil(b.l / .45))), o => [o.a, o.b]), rows = (a, c, more) => line(a, c, more, o => [o.lo, o.hi]);
    g.mat(mat);
    if (piece) net(S, rows(low, hi, [.12, .35, .65, 1, 1.35, 1.7, 2.0]), (s, z) => how === 'boards' && !DRAWN ? [s / .8, z / R.h] : DRAWN ? f(fold(s), (z - low) / bh) : [s / .75, z / R.h]);
    else net(S, rows(0, R.h, [.12, .35, .65, 1, 1.35, 1.7, 2.0, R.steel, R.h - .04]), (s, z) => [s, z]);
    if (piece) { g.mat('lowerPaint'); if (low > foot) net(S, rows(0, low, []), (s, z) => [s, z]); if (R.h - hi > .01) net(S, rows(hi, R.h, [top + .02, (top + R.h) / 2, R.h - .04]), (s, z) => [s, z]); }
    }
    if (how === 'steel' || how === 'sunk') continue; // third class: the frame runs down to the floor (BL24990/053, H1359)
    // Skirting, broken at the doors.
    const doors = holes.filter(o => o.lo < .2).map(o => [o.a - .055, o.b + .055]).sort((p, q) => p[0] - q[0]);
    let at = 0; g.mat(base);
    for (const [p, q] of [...doors, [b.l, b.l]]) { if (p - at > .03) { const u = s => b.at(s, 0, .014); g.quad(u(at), sub(u(p), u(at)), [0, 0, foot], {step: .8}); const w = b.at(at, foot, .014); g.quad(w, sub(b.at(p, foot, .014), w), sub(b.at(at, foot + .008, 0), w), {step: .8}); } at = Math.max(at, q); }
  }
  if (cornice) { g.mat('lowerPaint'); const line = [[0, 0], [.012, .004], [.012, .022], [.019, .026], [.019, .044], [.027, .048], [.027, .066], [.036, .070], [.038, .086], [.05, .092], [.05, cornice], [0, cornice]].map(([o, u]) => [o, u + head]);
    // It runs round the lined walls and ends where steel begins. `keep` gives
    // the length of a wall that is lined, when it is not all of it.
    const lined = [...R.edges].reverse().map(b => ({b, k: style(b) === 'steel' ? null : keep[b.i] ?? [0, b.l]})), foot3 = (b, s) => { const [x, y] = b.at(s, 0); return [x, y, R.floor(x)]; };
    if (lined.every(q => q.k && q.k[0] === 0 && q.k[1] === q.b.l)) g.mould(line, lined.map(q => foot3(q.b, 0)), {closed: true, step: .8});
    else {
      const start = lined.findIndex((q, i) => { const p = lined[(i + lined.length - 1) % lined.length]; return q.k && (q.k[0] > 0 || !p.k || p.k[1] < p.b.l); }), runs = []; let run = null;
      for (let j = 0; j < lined.length; j++) { const {b, k} = lined[(start + j) % lined.length]; if (!k) { run = null; continue; } if (!run || k[0] > 0) runs.push(run = [foot3(b, k[0])]); run.push(foot3(b, k[1])); if (k[1] < b.l) run = null; }
      for (const r of runs) g.mould(line, r, {step: .8});
    } }
}

// Floor. `name` is a piece of a sheet that repeats, or a material.
export function floor(g, R, name) {
  const lift = ([x, y]) => [x, y, R.floor(x) + .004];
  if (!AT[name] || !DRAWN) { g.mat(CLOTH[name] ?? name); g.fill(R.ring, lift, {step: .7, uv: ([x, y]) => [y, x]}); return; }
  const [w, h] = sizeOf(name), f = uvOf(name), xs = R.ring.map(p => p[0]), ys = R.ring.map(p => p[1]); g.mat(CLOTH[name]);
  // Repeats lie turned about, so that neighbours share their corners.
  const kept = new Map(), turn = (u, i) => (Math.abs(i) % 2 ? 1 - (u - i) : u - i);
  for (let i = Math.floor(Math.min(...xs) / w); i * w < Math.max(...xs); i++) for (let j = Math.floor(Math.min(...ys) / h); j * h < Math.max(...ys); j++) {
    const c = clip(R.ring, i * w, j * h, (i + 1) * w, (j + 1) * h); if (c.length < 3) continue;
    const v = c.map(p => { const k = p.map(q => Math.round(q * 2e3)).join(); if (!kept.has(k)) kept.set(k, g.vertex(lift(p), [0, 0, 1], f(turn(p[0] / w, i), turn(p[1] / h, j)))); return kept.get(k); }), area = c.reduce((s, p, q) => { const r = c[(q + 1) % c.length]; return s + p[0] * r[1] - r[0] * p[1]; }, 0);
    for (let q = 2; q < v.length; q++) if (area > 0) g.tri(v[0], v[q - 1], v[q]); else g.tri(v[0], v[q], v[q - 1]);
  }
}
function clip(ring, a, b, c, d) {
  for (const [k, at, s] of [[0, a, 1], [0, c, -1], [1, b, 1], [1, d, -1]]) { const out = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], u = (p[k] - at) * s, v = (q[k] - at) * s; if (u >= 0) out.push(p); if (u * v < 0) { const t = u / (u - v); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); ring = out; if (ring.length < 3) return []; }
  return ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
}

// Stations of the frames that cross a room. Forward of midships they are
// numbered F, aft of it A.
const FRAMES = [...Array.from({length: 149}, (_, i) => `${i + 1}A`), ...Array.from({length: 157}, (_, i) => `${i + 1}F`)].map(frameX).sort((a, b) => a - b);
export const crossing = (R, x) => { const c = []; R.ring.forEach((p, i) => { const q = R.ring[(i + 1) % R.ring.length]; if ((p[0] > x) !== (q[0] > x)) c.push(p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])); }); return c.sort((a, b) => a - b); };
export const beamsOf = R => FRAMES.filter(x => crossing(R, x).length > 1 && x > Math.min(...R.ring.map(p => p[0])) + .06 && x < Math.max(...R.ring.map(p => p[0])) - .06);
// Bare steel overhead: a channel at every frame, riveted through the plating,
// a lap of two plates with its double row, and an angle fore and aft beside it.
// The flanges look the way the list has them, away from amidships. The lap lies where the list
// has an edge of two strakes of the deck over the room; none, if none crosses it. `lap`: its
// share of the breadth where a photograph of that room shows it.
export function steelwork(g, R, {lap, pitch = .115} = {}) {
  const D = R.h - R.steel, t = .011, fl = .089, xs = beamsOf(R), down = (x, z) => R.floor(x) + z, step = .8, deck = above(R.r.d);
  g.mat('deckhead');
  for (const x of xs) {
    const c = crossing(R, x), [a, b] = [c[0], c.at(-1)], z = down(x, R.h), k = facing(x, deck), w = (u0, u1, z0, z1) => g.box([Math.min(x + k * u0, x + k * u1), a, z0], [Math.max(x + k * u0, x + k * u1), b, z1], {step, bevel: 0});
    w(0, t, z - D, z); w(t, fl, z - D, z - D + t); w(t, fl, z - t, z);
    const n = Math.round((b - a) / pitch); for (let i = 0; i < n; i++) for (const o of [fl * .62]) g.put('lower/rivet', x + k * o, a + (i + .5) * (b - a) / n, z - t);
    // Angle on the other side of the web, and the ends of the beam.
    w(-.075, 0, z - .010, z); w(-.010, 0, z - .075, z - .010);
    for (let i = 0; i < n; i++) g.put('lower/rivet', x - k * .045, a + (i + .5) * (b - a) / n, z - .010);
  }
  const lo = Math.min(...R.ring.map(p => p[0])), hi = Math.max(...R.ring.map(p => p[0])), ys = R.ring.map(p => p[1]), [y0, y1] = [Math.min(...ys), Math.max(...ys)], stops = [lo, ...xs, hi], mid = (lo + hi) / 2;
  const L = lap !== undefined ? [y0 + (y1 - y0) * lap] : [...new Set(proudStrakes(items(), deck, mid).flatMap(s => s.edges))].filter(y => y > y0 + .15 && y < y1 - .15);
  for (const y of L) for (let i = 1; i < stops.length; i++) {
    const p = i > 1 && facing(stops[i - 1], deck) > 0 ? fl : .075, q = i < stops.length - 1 && facing(stops[i], deck) < 0 ? fl : .075, a = stops[i - 1] + (i > 1 ? p : 0), b = stops[i] - (i < stops.length - 1 ? q : 0), m = (a + b) / 2; if (b - a < .15 || !inside(R.ring, m, y)) continue;
    const z = down(m, R.h); g.box([a, y - .06, z - .009], [b, y + .06, z], {step, bevel: 0}); const n = Math.max(1, Math.round((b - a) / .085));
    for (let k = 0; k < n; k++) for (const o of [-.03, .03]) g.put('lower/rivet', a + (k + .5) * (b - a) / n, y + o, z - .009);
  }
}
// Side lights: the hole in the lining, boxed back to the plating.
export function lights(g, R) {
  for (const b of R.edges) for (const h of b.holes) if (h.port) fill(g, h, {mat: 'lowerPaint'});
}

// --- small things that all three have ------------------------------------------
export const handed = (s, name, about, draw) => { s.kind('lower/' + name, about, draw); s.kind('lower/' + name + '-m', {...about, label: about.label + ', left hand'}, g => { g.step = 9; g.at(place(0, 0, 0, 0, {mirror: true}), () => draw(g)); }); };
export function common(s) {
  s.kind('lower/rivet', {label: 'Rivet', material: 'deckhead', ...SECOND, note: 'Heads of a blunt cone, as the pictures show them. Pitch read against the washstand.'}, g => { g.step = 9; g.mat('deckhead'); g.turn([[.0005, -.0185], [.0125, -.0165], [.0185, 0]], 7); });
  // Tens of thousands of them: from 6 m on a blunt spike of three sides. Nearer its corners show.
  s.kind('lower/rivet-far', {label: 'Rivet, from afar', material: 'deckhead', ...SECOND}, g => { g.step = 9; g.mat('deckhead'); g.turn([[.004, -.0178], [.0195, 0]], 3); });
  { const near = s.kinds?.byId.get('kind/lower/rivet'); if (near && s.kinds.byId.has('kind/lower/rivet-far')) near.forms ??= {far: {kind: 'lower/rivet-far', px: 8.5}}; }
  // Everything below hangs on a wall: front +x, wall at x = 0.
  s.kind('lower/bulb', {label: 'Lamp', material: 'brass', ...SECOND, note: 'A bare bulb in a small brass holder.'}, g => { g.step = 9; g.mat('brass'); g.turn([[.017, -.05], [.021, -.03], [.021, -.012], [.034, -.008], [.036, 0]], 10); g.mat('bulkhead'); g.turn([[.0005, -.135], [.018, -.129], [.029, -.112], [.031, -.095], [.024, -.074], [.014, -.05]], 10); });
  s.kind('lower/hook', {label: 'Triple hook', material: 'brass', ...SECOND, note: 'Brass here; the sale list calls those of the cabins plated.'}, g => {
    g.step = 9; g.mat('brass'); turned(g, 0, 0, 0, [[.024, 0], [.022, .005], [.01, .008]], 10);
    g.tube([[.004, 0, .01], [.03, 0, .02], [.055, 0, .05], [.07, 0, .085]], t => .006 - .002 * t, 6); knob(g, .066, 0, .088, .006);
    both(k => { g.mat('brass'); g.tube([[.004, 0, -.004], [.022, k * .014, -.026], [.044, k * .026, -.026], [.05, k * .03, -.002]], t => .0055 - .0018 * t, 6); knob(g, .046, k * .03, .001, .005); });
  });
  s.kind('lower/notice', {label: 'Framed notice', material: 'mahogany', evidence: 'Sale list of Olympic, 1935, lots 3036 and 3052: notice frames, about three to a cabin', status: 'sister', ship: 'Olympic', note: 'The wording is not known. Only the heading is written; the rest is drawn as lines.'}, g => {
    g.step = 9; const w = .1, h = .14; g.mat('mahogany'); for (const b of [[-w - .014, -h - .014, w + .014, -h], [-w - .014, h, w + .014, h + .014], [-w - .014, -h, -w, h], [w, -h, w + .014, h]]) box(g, 0, b[0], b[1], .014, b[2], b[3], .003);
    picture(g, 'noticea', [.006, -w, -h], [0, 2 * w, 0], [0, 0, 2 * h]);
  });
  s.kind('lower/towel', {label: 'Towel', material: 'lowerTowel', evidence: 'Harland & Wolff H1359, Laurentic, 1909: towels with stripes and fringes at the basin', status: 'similar', ship: 'Laurentic'}, g => {
    g.step = 9; surface(g, 'towel', (s, t) => { const a = s / .42, z = t - .9, k = .45 + .35 * (1 - t / .9) ** .8; return [.03 + .022 * Math.sin(a * 11) * (1.1 - t / .9) + .012, (a - .5) * .42 * k, z]; }, .42, .9, 12, 6, {two: true});
  });
  s.kind('lower/slide', {label: 'Ventilator slide', material: 'brass', evidence: 'Sale list of Olympic, 1935: twenty brass vent slides (lot 2875), copper ventilators (3037, 3050)', status: 'sister', ship: 'Olympic', note: 'Form and place inferred.'}, g => { g.step = 9; g.mat('brass'); box(g, 0, -.11, -.045, .006, .11, .045, .002); g.mat('dark'); for (const y of range(-.085, .085, 7)) g.quad([.0065, y - .006, -.03], [0, .012, 0], [0, 0, .06], {step: 9}); knob(g, .006, 0, 0, .007); });
}
