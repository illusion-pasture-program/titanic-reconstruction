// Shared joinery of the second- and third-class rooms: linings that follow
// the plan, panelling by rows, doors, windows, side lights, beams, columns.
//
// A lining is drawn in the frame of one wall: x along it with the room on the
// left of travel, y into the room, z up from the floor. The frame is sheared
// to follow the sheer of the deck.
import {place, mix, clamp} from '../core.mjs';
import {plan, roomOf, above, inside} from '../plan.mjs';
import {backFace, backFrame, farSide} from '../door-back.mjs';
import {freeEdge} from '../free-edge.mjs';
import {mitred} from '../fittings.mjs';

export const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
export const SB = 'The Shipbuilder 1911', OLY = {status: 'sister', ship: 'Olympic'};
export const fig = n => `${SB}, Fig. ${n}`;

// --- walls -------------------------------------------------------------------
// Inner face of each wall of a room: .05 m in from a wall, further in where
// the room runs out to the shell.
const atShell = w => w.open.reduce((s, [a, b]) => s + b - a, 0) > w.length * .5;
// The side of the ship in one straight length, for joinery that needs it.
const straight = W => {
  const k = W.findIndex((w, i) => !atShell(w) && atShell(W[(i + 1) % W.length])), out = [];
  for (const w of [...W.slice(k), ...W.slice(0, k)]) {
    const l = out.at(-1);
    if (l && atShell(w) && atShell(l)) { l.q = w.q; l.length = Math.hypot(l.q[0] - l.p[0], l.q[1] - l.p[1]); l.open = [[0, l.length]]; } else out.push({...w});
  }
  return out;
};
export function lining(id, {face = .05, shell = .2, height, merge = false} = {}) {
  const r = roomOf(id), h = height ?? r.height, W = merge ? straight(r.walls) : r.walls, n = W.length;
  const isShell = W.map(w => w.open.reduce((s, [a, b]) => s + b - a, 0) > w.length * .5);
  const line = W.map((w, i) => {
    const e = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length], o = isShell[i] ? shell : face;
    return {e, p: [w.p[0] - e[1] * o, w.p[1] + e[0] * o]};
  });
  const corner = line.map((b, i) => {
    const a = line[(i + n - 1) % n], k = a.e[0] * b.e[1] - a.e[1] * b.e[0];
    if (Math.abs(k) < .02) return b.p;
    const t = ((b.p[0] - a.p[0]) * b.e[1] - (b.p[1] - a.p[1]) * b.e[0]) / k;
    return [a.p[0] + a.e[0] * t, a.p[1] + a.e[1] * t];
  });
  return W.map((w, i) => {
    const p = corner[i], q = corner[(i + 1) % n], {e} = line[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const lead = (p[0] - w.p[0]) * e[0] + (p[1] - w.p[1]) * e[1];
    const holes = w.openings.map(o => ({...o, a: Math.max(.02, o.a - lead), b: Math.min(L - .02, o.b - lead), hi: Math.min(o.hi, h - .06)})).filter(o => o.b - o.a > .15);
    return wallFrame(p, q, r.floor(p[0]), r.floor(q[0]), h, {i, id, d: r.d, e, holes, shell: isShell[i]});
  });
}
export function wallFrame(p, q, z0, z1, h, more = {}) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
  return {p, q, L, h, z0, holes: [], e, ...more, frame: {X: [e[0], e[1], (z1 - z0) / L], Y: [-e[1], e[0], 0], Z: [0, 0, 1], o: [p[0], p[1], z0], flip: false}};
}
export const onIt = (g, W, draw) => g.at(W.frame, () => draw(W));

// Side lights of the plan that fall on one wall: distance along and height.
export function lightsOn(W, d = W.d) {
  const out = [];
  for (const p of plan.ports) {
    if (p.d !== d || p.symbol === 'ladder') continue;
    const v = [p.x - W.p[0], p.y - W.p[1]], s = v[0] * W.e[0] + v[1] * W.e[1], off = v[0] * -W.e[1] + v[1] * W.e[0];
    if (s < .12 || s > W.L - .12 || off > .6 || off < -2.5) continue;
    const z = p.z - W.z0 - s * W.frame.X[2];
    if (z > .5 && z < W.h - .1) out.push({s, z, r: Math.max(p.rx, p.rz), kind: p.kind, id: p.id});
  }
  return out.sort((a, b) => a.s - b.s);
}

// Lengths of wall left between the openings that reach into a band of height.
export function gaps(W, lo = 0, hi = W.h, holes = W.holes) {
  const out = []; let at = 0;
  for (const h of holes.filter(h => h.lo < hi - .01 && h.hi > lo + .01).map(h => ({a: h.a - (h.pad ?? 0), b: h.b + (h.pad ?? 0)})).sort((a, b) => a.a - b.a)) { if (h.a - at > .03) out.push([at, h.a]); at = Math.max(at, h.b); }
  if (W.L - at > .03) out.push([at, W.L]);
  return out;
}
// Everywhere here v runs along the grain: up a wall, along a board.
export function wallFace(g, W, mat, {lo = 0, hi = W.h, y = 0, step = .5, uv = ([u, v]) => [u, v]} = {}) {
  g.mat(mat);
  g.fill([[-W.L, lo], [0, lo], [0, hi], [-W.L, hi]], ([u, v]) => [-u, y, v], {step, uv, holes: W.holes.filter(h => h.hi > lo && h.lo < hi).map(h => [-h.b, Math.max(lo, h.lo), -h.a, Math.min(hi, h.hi)])});
}
// Moulding along the lengths of wall that are free at its height.
export function run(g, W, outline, z, {list, y = 0, step = .9} = {}) {
  const zs = outline.map(o => o[1]);
  for (const [a, b] of list ?? gaps(W, z + Math.min(...zs), z + Math.max(...zs))) sweep(g, outline, [b, y, z], [a, y, z], step);
}
export const SKIRT = [[.024, 0], [.024, .10], [.014, .125], [.006, .14], [0, .142]];
export const RAIL = [[0, -.045], [.014, -.04], [.02, -.02], [.038, -.012], [.042, .008], [.030, .020], [0, .024]];
export const THIN = [[0, -.018], [.012, -.014], [.018, 0], [.012, .012], [0, .016]];
export const CROWN = [[0, -.13], [.014, -.125], [.02, -.10], [.035, -.09], [.045, -.055], [.075, -.03], [.085, 0]];

const BEAD = [[.020, 0], [.020, .010], [.008, .016], [-.004, .008], [-.010, 0]];
// One panel: a moulding round a field that stands a little proud.
export function pan(g, x0, z0, x1, z1, {wood, field = wood, y = 0, raise = .010, bead = BEAD, flat = false} = {}) {
  if (x1 - x0 < .07 || z1 - z0 < .06) return;
  g.mat(wood);
  g.mould(bead, [[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]], {closed: true, up: [0, 1, 0], step: 1.2});
  g.mat(field);
  const b = flat ? .012 : Math.min(.05, (x1 - x0) * .16, (z1 - z0) * .16), up = z1 - z0 > (x1 - x0) * .6;
  const f = flat ? .003 : raise;
  g.quad([x1 - b, y + f, z0 + b], [x0 - x1 + 2 * b, 0, 0], [0, 0, z1 - z0 - 2 * b], {step: .4, uv: up ? (s, t) => [s + x0 * 1.7, t + z0] : (s, t) => [t + z0, s + x0 * 1.7]});
  if (flat) return;
  const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], d = [[x0 + b, z0 + b], [x1 - b, z0 + b], [x1 - b, z1 - b], [x0 + b, z1 - b]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, q = i % 2, e = [[c[j], c[i]], [d[j], d[i]]]; g.loft(e.map((r, k) => r.map(p => [p[0], y + (k ? f : .001), p[1]])), {uv: (k, m) => [k * b + i * .13 + x0 * 1.7, e[k][m][q]]}); }
}
// Rows of panels between openings. `alt` makes every other one narrow.
export function rowOf(g, W, z0, z1, {w = .6, stile = .05, alt = 0, end = .05, y = 0, ...o}) {
  for (const [a, b] of gaps(W, z0 - .02, z1 + .02)) {
    const l = b - a - 2 * end; if (l < .1) continue;
    if (alt) {
      // narrow, wide, narrow, wide, narrow
      const k = Math.max(0, Math.round((l - w * alt) / (w * (1 + alt)))), unit = l / (k * (1 + alt) + alt);
      let x = a + end;
      for (let i = 0; i < 2 * k + 1; i++) { const v = unit * (i % 2 ? 1 : alt); pan(g, x + stile, z0, x + v - stile, z1, {y, ...o}); x += v; }
    } else {
      const n = Math.max(1, Math.round(l / w));
      for (let i = 0; i < n; i++) pan(g, a + end + l * i / n + stile, z0, a + end + l * (i + 1) / n - stile, z1, {y, ...o});
    }
  }
}

// --- doors ---------------------------------------------------------------------
// The near half of the leaf is here. The far half is that of door-back.mjs, unless a room with
// a maker of its own lies there: the general code leaves the doors of such rooms alone.
export function doorway(g, o, {wood = 'secondOak', field = 'secondOakField', trim = wood, light = null, bars = null, arch = .085, head = false, hinge = '' /* of a single leaf: 'a' or 'b', the edge at o.a or o.b; '' leaves it to the page */} = {}) {
  const w = o.b - o.a, x = (o.a + o.b) / 2, h = o.hi;
  g.at(place(x, 0, 0), () => {
    g.mat(trim);
    g.mould([[0, 0], [0, .022], [arch * .3, .030], [arch * .55, .022], [arch * .9, .034], [arch, .030], [arch, 0]].map(([a, b]) => [-a, b]),[[-w / 2, 0, 0], [-w / 2, 0, h], [w / 2, 0, h], [w / 2, 0, 0]].reverse(), {up: [0, 1, 0], step: .8});
    if (head) { g.box([-w / 2 - arch, 0, h + arch], [w / 2 + arch, .05, h + arch + .07], {bevel: .01}); g.box([-w / 2 - arch - .03, 0, h + arch + .07], [w / 2 + arch + .03, .08, h + arch + .10], {bevel: .008}); }
    // Reveal.
    const D = -.05, turned = (s, t) => [t, s];
    g.quad([-w / 2, D, 0], [0, 0, h], [0, -D, 0], {back: false, uv: turned});
    g.quad([w / 2, D, 0], [0, -D, 0], [0, 0, h]);
    g.quad([-w / 2, D, h], [w, 0, 0], [0, -D, 0], {back: true, uv: turned});
    if (w > 2.3 || o.leafed) return; // leafed: the outside draws its door
    const n = w > 1.3 ? 2 : 1, far = farSide(g, 0, -.05); backFrame(g, far, -w / 2, w / 2, h, -.05, -.034);
    for (let k = 0; k < n; k++) {
      const a = mix(-w / 2, w / 2, k / n) + .003, b = mix(-w / 2, w / 2, (k + 1) / n) - .003, y = -.034, f = -.012,
        free = n > 1 ? k ? a : b : hinge ? hinge === 'a' ? b : a : freeEdge(g, a, b, y); // the knobs of both faces stand away from the hinge
      g.leaf([a, y], [b, y], n > 1 ? 'ab'[k] : hinge, () => {
      backFace(g, far, a, b, h, -.05, {to: y, free}); g.mat(wood);
      g.box([a, y, .008], [b, f, h - .004], {step: .5, skip: '-y', grain: 2});
      const s = .095, L = a + s, R = b - s, mid = h * .46;
      for (const [u, v] of [[.20, mid - .10], ...(light ? [] : [[mid + .10, h - .12]])]) pan(g, L, u, R, v, {wood, field, y: f, raise: .008});
      if (light) {
        pan(g, L, mid + .06, R, mid + .07, {wood, y: f});
        g.mat(light);
        g.quad([R, f + .004, mid + .08], [L - R, 0, 0], [0, 0, h - .12 - mid - .08], {step: .3, uv: (s, t) => [s / (R - L), t / (h - .2 - mid)]});
        g.mat(wood);
        if (bars) {
          const lo = mid + .08, hi = h - .12;
          for (let i = 1; i < bars[0]; i++) { const x = mix(L, R, i / bars[0]); g.box([x - .009, f, lo], [x + .009, f + .014, hi], {skip: '-y'}); }
          for (let i = 1; i < bars[1]; i++) { const z = mix(lo, hi, i / bars[1]); g.box([L, f, z - .009], [R, f + .013, z + .009], {skip: '-y'}); }
        }
        g.mould(BEAD, [[L, f, mid + .08], [L, f, h - .12], [R, f, h - .12], [R, f, mid + .08]], {closed: true, up: [0, 1, 0], step: 1});
      }
      g.mat('brass');
      const kx = n === 2 ? (k ? a + .05 : b - .05) : free === a ? a + .055 : b - .055;
      g.box([kx - .022, f, mid - .09], [kx + .022, f + .004, mid + .11], {});
      g.tube([[kx, f, mid], [kx, f + .03, mid], [kx, f + .048, mid]], t => t < .4 ? .008 : .022, 8, {caps: true});
      });
    }
  });
}

// --- windows ---------------------------------------------------------------------
export function disc(g, x, z, rx, rz, y, mat, N = 24, uv = (a, b) => [a, b]) {
  g.mat(mat);
  const c = g.vertex([x, y, z], [0, 1, 0], uv(.5, .5)), v = Array.from({length: N}, (_, j) => { const t = j / N * 2 * Math.PI; return g.vertex([x + rx * Math.cos(t), y, z + rz * Math.sin(t)], [0, 1, 0], uv(.5 - .5 * Math.cos(t), .5 + .5 * Math.sin(t))); });
  v.forEach((a, j) => g.tri(c, v[(j + 1) % N], a));
}
// Ring that stands on a wall, as the frame of a scuttle. rows are [radius, out].
export function hoop(g, x, z, rows, N = 28, squash = 1) {
  g.loft(rows.map(([r, o]) => Array.from({length: N}, (_, j) => { const t = j / N * 2 * Math.PI; return [x + r * Math.cos(t), o, z + r * squash * Math.sin(t)]; })), {closeU: true, creaseRow: range(1, rows.length - 2, rows.length - 3)});
}
// Wooden sash with small panes, seen from the room. Glass faces the weather.
export function panes(g, x0, x1, z0, z1, cols, rows, {y = -.03, wood = 'secondWhite', frame = .045, bar = .016, glass = 'glass', depth = .025} = {}) {
  g.mat(wood);
  const b = .004, y1 = y + depth;
  mitred(g, x0, z0, x1, z1, -frame, y, y1, {b});
  for (let i = 1; i < cols; i++) { const x = mix(x0 + frame, x1 - frame, i / cols); g.box([x - bar / 2, y + .003, z0 + frame], [x + bar / 2, y1 - .003, z1 - frame], {}); }
  for (let i = 1; i < rows; i++) { const z = mix(z0 + frame, z1 - frame, i / rows); g.box([x0 + frame, y + .004, z - bar / 2], [x1 - frame, y1 - .004, z + bar / 2], {}); }
  g.mat(glass);
  if (glass === 'glass') g.quad([x0 + frame, y + depth / 2, z0 + frame], [x1 - x0 - 2 * frame, 0, 0], [0, 0, z1 - z0 - 2 * frame], {step: .4});
  else g.quad([x1 - frame, y + depth / 2, z0 + frame], [x0 - x1 + 2 * frame, 0, 0], [0, 0, z1 - z0 - 2 * frame], {step: .3, uv: (s, t) => [s / (x1 - x0), t / (z1 - z0)]});
}
export function reveal(g, o, D, mat) {
  g.mat(mat); const uv = (s, t) => [t, s];
  g.quad([o.a, -D, o.lo], [0, 0, o.hi - o.lo], [0, D, 0], {uv});
  g.quad([o.b, -D, o.lo], [0, D, 0], [0, 0, o.hi - o.lo]);
  g.quad([o.a, -D, o.hi], [0, D, 0], [o.b - o.a, 0, 0]);
  g.quad([o.a, -D, o.lo], [o.b - o.a, 0, 0], [0, D, 0], {uv});
}
// The same for a window with a round head, whose hole in the lining is square: a board
// with the arch cut out fills it. The sash and the glass are the house's (houses.mjs).
// `trim` is the section of a moulding round the opening, as for `mould`.
export function archReveal(g, o, D, mat, trim, n = 14) {
  const m = (o.a + o.b) / 2, r = (o.b - o.a) / 2, spring = o.hi - r, bend = Array.from({length: n + 1}, (_, i) => { const t = Math.PI * i / n; return [m - r * Math.cos(t), spring + r * Math.sin(t)]; });
  const way = [[o.a, o.lo], ...bend, [o.b, o.lo]], at = y => way.map(([x, z]) => [x, y, z]); g.mat(mat);
  g.loft([at(0), at(-D)], {creaseCol: [1, way.length - 2], uv: (i, j) => [i * D, j * .1]}); g.quad([o.a, -D, o.lo], [o.b - o.a, 0, 0], [0, D, 0]);
  for (const k of [-1, 1]) { const half = bend.filter(([x]) => (x - m) * k >= -1e-6); if (k > 0) half.reverse(); g.fill([[m + k * r, o.hi], ...half], ([x, z]) => [x, 0, z], {step: 1, flip: true}); }
  if (trim) g.mould(trim, at(0).reverse(), {closed: true, up: [0, 1, 0]});
}

// --- decks and ceilings -----------------------------------------------------------
// Openings for stairs and lifts in a deck, inside one room.
export const holesIn = (id, d, kinds = ['stairs', 'lift']) => {
  const r = roomOf(id);
  return plan.cuts.filter(c => c.deck === d && kinds.includes(c.kind) && inside(r.ring, (c.a + c.b) / 2, (c.lo + c.hi) / 2)).map(c => [c.a, c.lo, c.b, c.hi]);
};
// Floor and ceiling leave the hatches open too: on D both lay across No. 2 and No. 3.
const OVERHEAD = ['stairs', 'lift', 'cargo'];
export function floorIn(g, id, mat, {step = .4, lift = .004, uv = ([x, y]) => [y, x], holes = holesIn(id, roomOf(id).d, OVERHEAD)} = {}) {
  const r = roomOf(id); g.mat(mat);
  g.fill(r.ring, ([x, y]) => [x, y, r.floor(x) + lift], {step, uv, holes});
}
export function ceilingIn(g, id, mat, {step = .4, holes = holesIn(id, above(roomOf(id).d), OVERHEAD), height = roomOf(id).height, uv = p => p} = {}) {
  const r = roomOf(id); g.mat(mat);
  g.fill(r.ring, ([x, y]) => [x, y, r.floor(x) + height], {step, uv, flip: true, holes});
}
// Where a line across the room (or along it) is inside the room and clear of holes.
export function spans(id, axis, at, holes = holesIn(id, above(roomOf(id).d), OVERHEAD), pad = .05) {
  const ring = roomOf(id).ring, k = axis === 'x' ? 0 : 1, m = 1 - k, hits = [];
  for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; if ((p[k] > at) !== (q[k] > at)) hits.push(p[m] + (q[m] - p[m]) * (at - p[k]) / (q[k] - p[k])); }
  hits.sort((a, b) => a - b);
  let out = []; for (let i = 0; i + 1 < hits.length; i += 2) out.push([hits[i] + pad, hits[i + 1] - pad]);
  for (const h of holes) if (at > h[k] - .02 && at < h[k + 2] + .02) out = out.flatMap(([a, b]) => h[m + 2] <= a || h[m] >= b ? [[a, b]] : [[a, h[m]], [h[m + 2], b]].filter(([u, v]) => v - u > .08));
  return out;
}
const U = (w, d, c) => c < .02 ? [[-w / 2, 0], [-w / 2, -d], [w / 2, -d], [w / 2, 0]] : [[-w / 2 - c, 0], [-w / 2 - c * .7, -.014], [-w / 2 - c * .25, -.05], [-w / 2, -.06], [-w / 2, -d + .01], [-w / 2 + .01, -d], [w / 2 - .01, -d], [w / 2, -d + .01], [w / 2, -.06], [w / 2 + c * .25, -.05], [w / 2 + c * .7, -.014], [w / 2 + c, 0]];
// Cased beams. axis 'x' means a beam at one x that runs across the ship.
export function beam(g, id, axis, at, {w = .14, d = .16, cove = .05, height = roomOf(id).height, holes, z = 0} = {}) {
  const r = roomOf(id), top = x => r.floor(x) + height + z;
  for (const [a, b] of spans(id, axis, at, holes)) sweep(g, U(w, d, cove), ...(axis === 'x' ? [[at, a, top(at)], [at, b, top(at)]] : [[a, at, top(a)], [b, at, top(b)]]), .75);
}
// Moulding in one straight length. Its faces share their points along the
// run, so the light on them is even.
export function sweep(g, outline, a, b, step = .9, sharp = range(1, outline.length - 2, Math.max(1, outline.length - 3))) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], n = Math.max(1, Math.ceil(L / step));
  g.loft(range(0, 1, n).map(t => outline.map(([o, u]) => [mix(a[0], b[0], t) + s[0] * o, mix(a[1], b[1], t) + s[1] * o, mix(a[2], b[2], t) + u])), {flip: true, creaseCol: sharp});
}
// Beamed ceiling of a second-class public room, solved from H&W H1601 (library) and H1602
// (smoking room). Every frame has a beam (major); over the columns runs a deeper girder with its
// own mouldings; between the beams stands one short fore-and-aft piece (minor), not so deep.
// Both photographs put that piece midway between the face of the girder and the side of the room:
// 3.00 from the columns in the library, where the rule gives 2.96, and 3.28 in the smoking room,
// where it gives 3.265. It is under no girder of the ship: it only divides the panels.
// `half` is half an outline from the ceiling down, [out from the middle, depth].
const whole = half => [...half.map(([o, d]) => [-o, -d]), ...half.map(([o, d]) => [o, -d]).reverse()];
// `stops` are places along the run where the light is read. They lie clear of whatever crosses it:
// a point inside a beam is dark, and the dark would run out over the piece beside it.
export function moulded(g, id, axis, at, half, height, {limits = [-1e9, 1e9], stops = []} = {}) {
  const r = roomOf(id), top = x => r.floor(x) + height, o = whole(half), all = range(0, o.length - 1, o.length - 1), p = axis === 'x' ? q => [at, q, top(at)] : q => [q, at, top(q)];
  for (const [a0, b0] of spans(id, axis, at)) {
    const a = Math.max(a0, limits[0]), b = Math.min(b0, limits[1]); if (b - a < .1) continue;
    const s = [a, ...stops.filter(q => q > a + .03 && q < b - .03).sort((m, n) => m - n), b]; for (let i = 0; i + 1 < s.length; i++) sweep(g, o, p(s[i]), p(s[i + 1]), .9, all);
  }
}
export const beamed = {
  // Steps down from the plaster: cove, fascia, bulge, then a plain face with a bead over the arris.
  library: {
    beam: D => [[.243, 0], [.243, .012], [.220, .022], [.214, .044], [.186, .058], [.181, .108], [.166, .116], [.160, .146], [.146, .160], [.110, .168], [.090, .174], [.087, D - .032], [.092, D - .026], [.092, D - .018], [.087, D - .012], [.084, D]],
    cross: () => [[.150, 0], [.150, .012], [.130, .022], [.124, .050], [.102, .064], [.096, .100], [.080, .110], [.074, .158], [.062, .170]],
    upright: .155},
  smoke: {
    beam: D => [[.150, 0], [.150, .010], [.128, .018], [.118, .032], [.098, .038], [.090, .044], [.088, D - .042], [.096, D - .036], [.096, D - .022], [.088, D - .016], [.084, D]],
    cross: () => [[.135, 0], [.135, .010], [.118, .018], [.108, .036], [.088, .044], [.080, .076], [.062, .086], [.055, .115]],
    upright: .062},
};
export const FACE = .22, UNDER = .155;   // half the girder over the columns; how far its foot lies under that of the beams
export const crossAt = (y, side) => Math.sign(y) * (Math.abs(y) + FACE + side) / 2;
// Fasciae of the girder below the foot of the beams, D down.
const fasciae = D => [[FACE + .006, D - .004], [.262, D], [.262, D + .014], [.246, D + .026], [.240, D + .050], [.222, D + .058], [.218, D + .098], [.200, D + .106], [.194, D + .138], [.178, D + UNDER]];
export function beamsOver(g, id, kind, {height, depth, xs, girders, side, wood, lower = wood, middle = false}) {
  const K = beamed[kind], beam = K.beam(depth), up = beam.filter(([o]) => o > .1).map(([o, d]) => [o - beam.at(-1)[0] + FACE, d]);
  const cross = [...girders.map(y => crossAt(y, side)), ...(middle ? [0] : [])], clear = (list, by) => list.flatMap(q => [q - by, q + by]), stops = clear(xs, beam[0][0] + .02);
  g.mat(wood); for (const x of xs) moulded(g, id, 'x', x, beam, height, {stops: [...clear(girders, up[0][0] + .03), ...clear(cross, K.cross()[0][0] + .02)]});
  for (const y of cross) moulded(g, id, 'y', y, K.cross(), height, {limits: [xs[0], xs.at(-1)], stops});
  for (const y of girders) moulded(g, id, 'y', y, [...up, [FACE, up.at(-1)[1] + .004], [FACE, depth]], height, {stops});
  g.mat(lower); for (const y of girders) moulded(g, id, 'y', y, fasciae(depth), height, {stops});
}
// The light on a repeated piece is worked out over a floor just below it. A
// speck far beneath a ceiling piece keeps that floor out of its way.
export const hung = g => g.quad([0, 0, -1.3], [.0004, 0, 0], [0, .0004, 0]);
// The light on a placed piece is read beside its middle, which for a chair
// pushed in is under the table. A speck above lifts that point over the top.
export const tall = g => g.quad([0, 0, 1.9], [.0004, 0, 0], [0, .0004, 0]);
// Edge of a hole through a deck, from the ceiling below to the floor above.
export function lip(g, [a, lo, b, hi], z0, z1, mat) {
  g.mat(mat);
  const h = z1 - z0, uv = (s, t) => [t, s];
  g.quad([a, lo, z0], [0, hi - lo, 0], [0, 0, h], {uv}); g.quad([b, lo, z0], [0, 0, h], [0, hi - lo, 0]);
  g.quad([a, lo, z0], [0, 0, h], [b - a, 0, 0]); g.quad([a, hi, z0], [b - a, 0, 0], [0, 0, h], {uv});
}

// --- columns and fluted work ----------------------------------------------------
// Shaft with round flutes.
export function fluted(g, r0, r1, z0, z1, n = 16, {depth = .3, sides = 2} = {}) {
  const N = n * sides * 2, at = (r, z, d) => Array.from({length: N}, (_, j) => { const t = j / N * 2 * Math.PI, k = Math.abs(Math.sin(t * n / 2)); return [(r - r * d * depth * .25 * k ** .6) * Math.cos(t), (r - r * d * depth * .25 * k ** .6) * Math.sin(t), z]; });
  const q = r => (z1 - z0) * r, R = t => mix(r0, r1, t ** 1.6);
  g.loft([[0, 0], [.03, 0], [.05, 1], [.35, 1], [.65, 1], [.95, 1], [.97, 0], [1, 0]].map(([t, d]) => at(R(t), z0 + q(t), d)), {closeU: true, uv: (i, j) => [j / N * 2 * Math.PI * r0, z0 + [0, .03, .05, .35, .65, .95, .97, 1][i] * (z1 - z0)]});
}
export function ionic(g, r, z0, h, {scroll = 'x'} = {}) {
  // Neck, egg band, then a pair of scrolls on each face and a square top.
  g.turn([[r, z0], [r * 1.12, z0 + h * .10], [r * 1.12, z0 + h * .16], [r * 1.02, z0 + h * .2], [r * 1.35, z0 + h * .55], [r * 1.42, z0 + h * .7]], 16);
  const a = r * 1.5;
  g.box([-a, -a, z0 + h * .84], [a, a, z0 + h], {bevel: .006});
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    const c = [e * a * .86, z0 + h * .55], pts = range(0, 1, 15).map(t => { const q = Math.PI / 2 - e * t * 9, k = h * .34 * (1 - .82 * t); return scroll === 'x' ? [c[0] + k * Math.cos(q), s * a * .92, c[1] + k * Math.sin(q)] : [s * a * .92, c[0] + k * Math.cos(q), c[1] + k * Math.sin(q)]; });
    g.tube(pts, h * .055, 5);
    g.box(scroll === 'x' ? [c[0] - h * .25, -a * .9, c[1] - h * .24] : [-a * .9, c[0] - h * .25, c[1] - h * .24], scroll === 'x' ? [c[0] + h * .25, a * .9, c[1] + h * .24] : [a * .9, c[0] + h * .25, c[1] + h * .24], {bevel: .02});
  }
}
// Flat pilaster on a wall, with flutes sunk in it.
export function pilaster(g, x, w, z0, z1, {y = 0, proud = .035, wood = 'secondOak', n = 5, capital = .13} = {}) {
  g.mat(wood);
  const h = w / 2;
  g.box([x - h - .018, y, z0], [x + h + .018, y + proud + .018, z0 + .07], {bevel: .006});
  const a = z0 + .07, b = z1 - capital, f = (w - .024) / n;
  const sect = d => {
    const p = [[x + h, y], [x + h, y + proud]];
    for (let i = n - 1; i >= 0; i--) { const c = x - h + .012 + f * (i + .5); for (const q of range(0, Math.PI, 4)) p.push([c + f * .36 * Math.cos(q), y + proud - f * .34 * d * Math.sin(q)]); }
    p.push([x - h, y + proud], [x - h, y]); return p;
  };
  const rows = [[a, 0], [a + .05, 0], [a + .07, 1], [(a + b) / 2, 1], [b - .07, 1], [b - .05, 0], [b, 0]], N = sect(0).length;
  g.loft(rows.map(([z, d]) => sect(d).map(p => [p[0], p[1], z])), {creaseCol: range(1, N - 2, N - 3), uv: (i, j) => [x + j * .008, rows[i][0]]});
  // Ionic head.
  g.box([x - h - .008, y, b], [x + h + .008, y + proud + .01, b + capital * .25], {bevel: .005});
  g.box([x - h - .02, y, z1 - capital * .22], [x + h + .02, y + proud + .03, z1], {bevel: .005});
  g.box([x - h, y, b + capital * .25], [x + h, y + proud + .012, z1 - capital * .22], {});
  for (const e of [-1, 1]) g.tube(range(0, 1, 14).map(t => { const q = Math.PI / 2 - e * t * 8.5, k = capital * .32 * (1 - .82 * t); return [x + e * h * .82 + k * Math.cos(q), y + proud + .022, b + capital * .46 + k * Math.sin(q)]; }), capital * .06, 5);
}

// Row of small blocks along a wall.
export function dentils(g, W, z, h, {pitch = .075, w = .042, out = .03, y = 0, list} = {}) {
  for (const [a, b] of list ?? gaps(W, z, z + h)) for (let x = a + .02; x < b - w; x += pitch) g.box([x, y, z], [x + w, y + out, z + h], {skip: '-y', step: 1});
}
export {place, mix, clamp};
