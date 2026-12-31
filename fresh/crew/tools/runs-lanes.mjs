// The place of every cable in its tray, worked out for the whole tray at once.
//
// A cable that leaves a full tray through the others lies in them. So the lanes are given out
// by the order of leaving, as a cable layer does it: what leaves first lies outermost, on the
// side to which it leaves, and nobody has to cross it. A cable keeps its lane from the box to
// the place where it leaves. The lanes follow from the tray and the ends alone: if a tray is
// moved, its cables come with it, and a second call changes nothing.
//
// Called by runs-finish.mjs, after all else is laid:  lanes(net)
import {work} from '../../ship/systems.mjs';
import {add, sub, mul, dot, cross, unit, len} from '../../ship/core.mjs';

const r4 = p => p.map(v => Math.round(v * 1e4) / 1e4), list = v => v == null ? [] : Array.isArray(v) ? v : [v], GAP = .002;
const wide = e => Array.isArray(e.size) ? e.size[0] : e.size, high = e => Array.isArray(e.size) ? e.size[1] : e.size;

// The frame of each leg of a tray: along, athwart (level where it can be) and over it.
function legs(T) {
  const P = T.path, out = []; let u = unit(T.side ?? [0, 1, 0]);
  for (let i = 1; i < P.length; i++) {
    const d = unit(sub(P[i], P[i - 1])); if (out.length) { const c = out.at(-1).d, k = cross(c, d), s = len(k); if (s > 1e-6) { const n = mul(k, 1 / s), a = Math.atan2(s, dot(c, d)); u = add(add(mul(u, Math.cos(a)), mul(cross(n, u), Math.sin(a))), mul(n, dot(n, u) * (1 - Math.cos(a)))); } }
    u = unit(sub(u, mul(d, dot(u, d)))); out.push({a: P[i - 1], b: P[i], d, u, v: cross(d, u), l: len(sub(P[i], P[i - 1]))});
  }
  // `over` is up, not down, on the first leg that lies.
  const f = out.find(l => Math.abs(l.d[2]) < .7); if (f && f.v[2] < 0) for (const l of out) { l.u = mul(l.u, -1); l.v = mul(l.v, -1); }
  return out;
}
const off = (l, o) => add(mul(l.u, o[0]), mul(l.v, o[1]));
// The corner between two legs, in the lane `o`.
function corner(p, m, n, o) {
  const a = off(m, o), b = off(n, o), k = cross(m.d, n.d), s = len(k); if (s < 1e-3) return add(p, mul(add(a, b), .5));
  const z = mul(k, 1 / s), x = cross(z, m.d), t = dot(sub(b, a), cross(z, n.d)) / -dot(m.d, cross(z, n.d)); void x; return add(add(p, a), mul(m.d, -t));
}
const nearest = (L, p) => { let best = null; L.forEach((l, i) => { const t = Math.max(0, Math.min(l.l, dot(sub(p, l.a), l.d))), q = add(l.a, mul(l.d, t)), d = len(sub(p, q)); if (!best || d < best.d - 1e-6) best = {d, i, t, q}; }); best.s = L.slice(0, best.i).reduce((s, l) => s + l.l, 0) + best.t; return best; };
// Bends that find room: each corner as wide as was asked, or as its two legs let it.
export function bends(path, r) {
  const n = path.length, tan = path.map((p, i) => { if (!i || i === n - 1) return 0; const c = Math.max(-1, Math.min(1, dot(unit(sub(p, path[i - 1])), unit(sub(path[i + 1], p))))); return Math.tan(Math.acos(c) / 2); }), out = [];
  for (let i = 1; i < n - 1; i++) { if (tan[i] < 1e-3) { out.push(0); continue; } let q = r; for (const [j, l] of [[i - 1, len(sub(path[i], path[i - 1]))], [i + 1, len(sub(path[i + 1], path[i]))]]) { const need = r * (tan[i] + tan[j]); if (need > l - .002) q = Math.min(q, r * (l - .002) / need); } out.push(Math.floor(q * 1e4) / 1e4); }
  return out;
}

// Rows from the bottom up that hold all, each from both sides inward; null where none does.
function pack(cables, w, h) {
  const thick = [...new Set(cables.map(c => high(c.e)))].sort((a, b) => b - a), big = thick[0], small = thick.find(t => t < big * .7) ?? big; let best = null;
  for (let k = 0; k * (big + GAP) <= h; k++) for (let m = 0; k * (big + GAP) + m * (small + GAP) <= h + 1e-9; m++) {
    const rows = [...Array(k).fill(big), ...Array(m).fill(Math.max(...cables.map(c => high(c.e)).filter(t => t < big * .7), small))]; if (!rows.length || rows.reduce((s, t) => s + t + GAP, 0) > h + 1e-6) continue;
    const used = rows.map(() => ({1: 0, '-1': 0})), at = new Map(); let ok = true;
    for (const c of cables) { // the first to leave comes first
      const W = wide(c.e) + GAP, fits = rows.map((t, i) => i).filter(i => rows[i] >= high(c.e) - 1e-6 && used[i][1] + used[i][-1] + W <= w + 1e-6); if (!fits.length) { ok = false; break; }
      const i = fits.reduce((p, q) => used[q][c.side] < used[p][c.side] - 1e-9 || Math.abs(used[q][c.side] - used[p][c.side]) < 1e-9 && rows[q] < rows[p] ? q : p); at.set(c.e.id, [c.side * (w / 2 - used[i][c.side] - W / 2), i]); used[i][c.side] += W;
    }
    if (!ok) continue; const full = Math.max(...used.map(u => u[1] + u[-1])), sum = rows.reduce((s, t) => s + t + GAP, 0);
    if (!best || full < best.full - 1e-6) { let z = -sum / 2; const mid = rows.map(t => { const m = z + (t + GAP) / 2; z += t + GAP; return m; }); best = {full, at: new Map([...at].map(([id, [u, i]]) => [id, [u, mid[i]]]))}; }
  }
  return best?.at ?? null;
}

// --- the two trunkways --------------------------------------------------------------------
// From the board to the deck boxes. The same rule upright: what leaves at the lowest deck lies
// outermost. Aft in the lower trunk stand the cables of G, F and E, forward in two layers
// those that go on in the upper trunk; there they keep column and layer. Those of B
// have the after layer to themselves, all others the forward one, in line with their boxes.
// To port the boxes of B, C and D are on the side where those of B stand: so the cables of D
// and C, that leave below them, lie before them in a third layer, and pass through none.
const COL = .074, LOW = .19 /* the outermost of the lower trunk: clear of the column next to it when it turns out */;
const CELLS = {
  s: {out: -1, low: ['G-s-1', 'F-s-1', 'E-s-1', 'E-s-2', 'E-s-3'], up: {'D-s-1': [-2, 0], 'C-s-1': [-1, 0], 'A-s-1': [0, 0], 'boat-s-1': [1, 0], 'B-s-3': [-2, 1], 'B-s-1': [-1, 1], 'B-s-4': [0, 1], 'B-s-5': [1, 1], 'B-s-2': [2, 1]}},
  p: {out: 1, low: ['F-p-1', 'E-p-1', 'G-p-1', 'E-p-2', 'E-p-3'], up: {'D-p-1': [1.5, 2], 'C-p-1': [.5, 2], 'A-p-1': [-.5, 0], 'boat-p-1': [-1.5, 0], 'B-p-2': [1.5, 1], 'B-p-1': [.5, 1], 'B-p-4': [-.5, 1], 'B-p-3': [-1.5, 1]}},
};
export function trunks(net, tell, only = () => true /* id: the others keep the way they were given since */) {
  let n = 0; const set = (e, path) => {
    if (!only(e.id)) return;
    const P = path.map(r4).filter((p, i, a) => !i || len(sub(p, a[i - 1])) > .003), old = e.path; if (JSON.stringify(P) === JSON.stringify(old)) return;
    // The gland of the cable in its box goes with it.
    const tail = e.id.replace(/^el\/feeder\/(cable\/)?/, ''); for (const [box, was, now] of [[list(e.from)[0], old[0], P[0]], [list(e.to)[0], old.at(-1), P.at(-1)]]) { const b = net.row(box); if (b?.joints && len(sub(was, now)) > 1e-4) { const k = Object.keys(b.joints).find(k => k.endsWith(tail)); b.joints[k ?? tail] = now; } }
    e.path = P; const r = Math.ceil((wide(e) / 2 + .05) * 1e3) / 1e3; e.bend = P.length > 2 ? bends(P, r) : r; delete e.through; n++; const b = work(e).bad; if (b.length) tell(`${e.id}: ${b[0]}`);
  };
  for (const s of ['s', 'p']) {
    const {out, low, up} = CELLS[s], A = net.row('el/trunk/low-' + s), B = net.row('el/trunk/up-' + s); if (!A || !B) return 0; const [x, y, z0] = A.path[0], cable = (id, k) => net.row(`el/feeder/cable/${id}/${k}`), L = legs(B);
    low.forEach((id, i) => { const e = cable(id, 1), E = e.path.at(-1), c = y + out * (i ? .14 - i * COL : LOW); set(e, [[x - .06, c, z0], [x - .06, c, E[2]], E]); });
    for (const id in up) {
      const [c, f] = up[id], o = [c * COL, f * .04], a = cable(id, 1), b = cable(id, 2), S = add(L[0].a, off(L[0], o)), E = b.path.at(-1), X = x + .056 - .036 * f; set(a, [[X, S[1], z0], [X, S[1], S[2]], S]);
      const way = [S]; for (let i = 0; i < L.length - 1; i++) way.push(corner(L[i].b, L[i], L[i + 1], o)); const q = way.at(-1); way.push([q[0], q[1], E[2]], E); set(b, way);
    }
  }
  // The short trays from the trunkway to the deck boxes: each cable keeps its lane.
  const all = net.names.flatMap(k => net.rows(k)); for (const T of all.filter(e => e.path && /^el\/lead\//.test(e.id))) { const L = legs(T), f = L.at(-1); for (const e of all.filter(e => e.inside === T.id && e.path)) { const d = sub(e.path[0], L[0].a), o = [dot(d, L[0].u), dot(d, L[0].v)], P = [e.path[0]]; for (let i = 0; i < L.length - 1; i++) P.push(corner(L[i].b, L[i], L[i + 1], o)); P.push(add(f.b, off(f, o))); set(e, P); } }
  return n;
}

export function lanes(net, tell = () => {}) {
  let moved = trunks(net, tell); const all = net.names.flatMap(n => net.rows(n)), kids = new Map(); for (const e of all) for (const f of list(e.from)) (kids.get(f) ?? kids.set(f, []).get(f)).push(e);
  for (const T of all.filter(e => e.path && /^el\/tray\//.test(e.id))) {
    const cables = all.filter(e => e.inside === T.id && e.path).map(e => ({e})); if (!cables.length) continue; const L = legs(T), [w, h] = T.size, end = L.reduce((s, l) => s + l.l, 0);
    for (const c of cables) {
      const E = c.e.path.at(-1), k = kids.get(c.e.id)?.filter(q => q.path && len(sub(q.path[0], E)) < .02) ?? []; c.kid = k.length === 1 ? k[0] : null; c.n = nearest(L, E); const l = L[c.n.i], side = p => dot(sub(p, add(l.a, mul(l.d, c.n.t))), l.u);
      c.u = side(E); c.side = Math.sign(c.u) || 1;
      // Its end lies over the tray: it leaves to the side to which its next part goes, and
      // that part begins there.
      if (Math.abs(c.u) < w / 2 + .01 && c.kid && c.n.s < end - .05 && Math.abs(dot(sub(E, c.n.q), l.v)) < h / 2 + .02) { const i = c.kid.path.findIndex(p => Math.abs(side(p)) > w / 2 + .06); if (i > 0) { c.side = Math.sign(side(c.kid.path[i])); c.cut = i; } }
    }
    cables.sort((a, b) => a.n.s - b.n.s || (a.e.id < b.e.id ? -1 : 1)); const at = pack(cables, w, h); if (!at) { tell(`${T.id}: ${cables.length} cables find no lanes in ${w} x ${h}`); continue; }
    for (const c of cables) {
      const o = at.get(c.e.id), l = L[c.n.i], path = [add(L[0].a, off(L[0], o))]; for (let i = 0; i < c.n.i; i++) path.push(corner(L[i].b, L[i], L[i + 1], o));
      let E = c.e.path.at(-1); const out = add(add(l.a, mul(l.d, c.n.t)), off(l, o)); if (c.cut) { E = r4(add(add(l.a, mul(l.d, c.n.t)), off(l, [c.side * (w / 2 + .05), 0]))); }
      if (len(sub(out, path.at(-1))) > .01) path.push(out); if (len(sub(E, path.at(-1))) > .01) path.push(E); else path[path.length - 1] = E;
      const P = path.map(r4), r = Math.ceil((wide(c.e) / 2 + .05) * 1e3) / 1e3; if (JSON.stringify(P) === JSON.stringify(c.e.path)) continue;
      const box = net.row(list(c.e.from)[0]); if (box?.joints) for (const k in box.joints) if (k.endsWith(c.e.id.replace(/^el\/feeder\//, ''))) box.joints[k] = P[0];
      c.e.path = P; c.e.bend = P.length > 2 ? bends(P, r) : r; delete c.e.through; moved++;
      if (c.cut) { const N = c.kid.path[c.cut], X = add(E, mul(l.u, c.side * .1)); c.kid.path = [E, ...(Math.abs(N[2] - E[2]) > .08 ? [X, [X[0], X[1], N[2]]] : []), ...c.kid.path.slice(c.cut)].map(r4); if (Array.isArray(c.kid.bend)) c.kid.bend = Math.max(...c.kid.bend); delete c.kid.through; }
      const b = work(c.e).bad; if (b.length) tell(`${c.e.id}: ${b[0]}`);
    }
  }
  return moved;
}
