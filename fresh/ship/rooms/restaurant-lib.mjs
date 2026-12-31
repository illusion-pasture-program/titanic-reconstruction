// Joinery for the rooms of B and C deck that are 2.64 m high. Everything here
// is drawn in the frame of a wall: x along it, y into the room, z up from the
// floor. The frame leans with the sheer, so long walls follow the deck.
import {place, cross, unit, mix, clamp, sub, MATERIALS} from '../core.mjs';
import {mitred} from '../fittings.mjs';
import {roomOf} from '../plan.mjs';
import {backFace, backFrame, farSide} from '../door-back.mjs';
import {freeEdge} from '../free-edge.mjs';
import {CRANKED} from '../side.mjs';

export const PI = Math.PI;
export const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => mix(a, b, i / n));

// Lengths of moulding each bring their own end points. Light is smoothed and
// carried under cover only between points that are shared, so join those that
// agree in place, direction, picture and material, from point `v0` on.
export function weld(g, v0, i0) {
  const n = g.pos.length / 3, seen = new Map(), to = new Int32Array(n - v0); let k = v0;
  for (let i = v0; i < n; i++) {
    const p = i * 3, u = i * 2, key = [g.pos[p] * 2e4, g.pos[p + 1] * 2e4, g.pos[p + 2] * 2e4, g.nrm[p] * 200, g.nrm[p + 1] * 200, g.nrm[p + 2] * 200, g.uv[u] * 2e3, g.uv[u + 1] * 2e3].map(v => Math.round(v)).join() + ',' + g.vmat[i] + ',' + g.vpart[i], had = seen.get(key);
    if (had !== undefined) { to[i - v0] = had; continue; }
    seen.set(key, k); to[i - v0] = k;
    for (let a = 0; a < 3; a++) { g.pos[k * 3 + a] = g.pos[p + a]; g.nrm[k * 3 + a] = g.nrm[p + a]; }
    g.uv[k * 2] = g.uv[u]; g.uv[k * 2 + 1] = g.uv[u + 1]; g.vmat[k] = g.vmat[i]; g.vpart[k] = g.vpart[i]; g.vleaf[k] = g.vleaf[i]; k++;
  }
  g.pos.length = g.nrm.length = k * 3; g.uv.length = k * 2; g.vmat.length = g.vpart.length = g.vleaf.length = k;
  for (let i = i0; i < g.idx.length; i++) g.idx[i] = to[g.idx[i] - v0];
}

// Inner faces of a room. `off(wall, i)` is how far each stands inside the ring.
// A room of B as if none of its partitions gave way to a window (`crank` in side.mjs), for
// dressing measured along a straight wall; `bent` then lays what was drawn on the slant.
export function straight(id) {
  const r = roomOf(id), C = CRANKED.filter(c => r.ring.some(p => p[0] === c.to && p[1] === c.y)); if (!C.length) return r;
  const ring = r.ring.filter(p => !C.some(c => p[0] === c.x && p[1] === c.knee)).map(p => { const c = C.find(c => p[0] === c.to && p[1] === c.y); return c ? [c.x, c.y] : p; });
  const walls = ring.map((p, i) => {
    const q = ring[(i + 1) % ring.length], length = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / length, (q[1] - p[1]) / length], openings = [];
    for (const w of r.walls) { const s = v => (v[0] - p[0]) * e[0] + (v[1] - p[1]) * e[1], away = v => Math.abs((v[0] - p[0]) * e[1] - (v[1] - p[1]) * e[0]); if (away(w.p) < .01 && away(w.q) < .01) for (const o of w.openings) if (s(w.p) + o.a > -.3 && s(w.p) + o.b < length + .3) openings.push({...o, a: s(w.p) + o.a, b: s(w.p) + o.b}); }
    return {p, q, length, openings: openings.sort((a, b) => a.a - b.a), open: []};
  });
  return {...r, ring, walls};
}
export function bent(g, id, draw) {
  const r = roomOf(id), C = CRANKED.filter((c, i, l) => r.ring.some(p => p[0] === c.to && p[1] === c.y) && l.findIndex(o => o.x === c.x && o.y === c.y) === i); if (!C.length) return draw();
  const from = g.pos.length, xs = [r.box[0], r.box[2]], by = xs.map((x, i) => { const c = C.find(c => (Math.abs(c.x - xs[0]) < Math.abs(c.x - xs[1]) ? 0 : 1) === i); return c ? c.to - c.x : 0; }), {knee, y: side} = C[0], span = side - knee;
  const set = g.placed.length; draw();
  // Ornaments hung on the wall turn and move with it.
  for (const p of g.placed.slice(set)) { const t = (p.p[1] - knee) / span; if (t <= 0) continue; const move = by[Math.abs(p.p[0] - xs[0]) < Math.abs(p.p[0] - xs[1]) ? 0 : 1]; p.p = [p.p[0] + move * t, p.p[1], p.p[2]]; p.turn -= Math.atan2(move, span); }
  for (let i = from; i < g.pos.length; i += 3) {
    const t = (g.pos[i + 1] - knee) / span; if (t <= 0) continue;
    const u = Math.min(1, Math.max(0, (g.pos[i] - xs[0]) / (xs[1] - xs[0]))), move = by[0] + (by[1] - by[0]) * u, n = [g.nrm[i], g.nrm[i + 1] - g.nrm[i] * move / span, g.nrm[i + 2]], l = Math.hypot(...n) || 1;
    g.pos[i] += move * Math.min(1.1, t); n.forEach((v, k) => { g.nrm[i + k] = v / l; });
    const p = g.current; p.lo[0] = Math.min(p.lo[0], g.pos[i]); p.hi[0] = Math.max(p.hi[0], g.pos[i]);
  }
}
export function facesOf(id, off = () => .05, r = roomOf(id)) {
  const n = r.ring.length;
  const L = r.walls.map((w, i) => { const e = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length], o = off(w, i); return {e, o, p: [w.p[0] - e[1] * o, w.p[1] + e[0] * o]}; });
  const ring = L.map((b, i) => {
    const a = L[(i + n - 1) % n], k = a.e[0] * b.e[1] - a.e[1] * b.e[0];
    if (Math.abs(k) < .3) { const m = unit([-(a.e[1] + b.e[1]), a.e[0] + b.e[0], 0]), c = m[0] * -b.e[1] + m[1] * b.e[0], o = (a.o + b.o) / 2 / c, w = r.walls[i]; return [w.p[0] + m[0] * o, w.p[1] + m[1] * o]; }
    const t = ((b.p[0] - a.p[0]) * b.e[1] - (b.p[1] - a.p[1]) * b.e[0]) / k;
    return [a.p[0] + a.e[0] * t, a.p[1] + a.e[1] * t];
  });
  const walls = r.walls.map((w, i) => {
    const p = ring[i], q = ring[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = L[i].e, lead = (p[0] - w.p[0]) * e[0] + (p[1] - w.p[1]) * e[1];
    const z = r.floor(p[0]), z1 = r.floor(q[0]);
    const m = {X: [e[0], e[1], (z1 - z) / l], Y: [-e[1], e[0], 0], Z: [0, 0, 1], o: [p[0], p[1], z], flip: false};
    const ops = w.openings.map(o => ({...o, a: clamp(o.a - lead, 0, l), b: clamp(o.b - lead, 0, l)}));
    return {i, p, q, l, ops, m, w};
  });
  return {r, ring, walls, H: r.height, at: (x, y, up = 0) => [x, y, r.floor(x) + up]};
}

// Light is kept at points, and those under a moulding see none, so every field
// needs some points well inside its edge.
export const face = (g, x0, z0, x1, z1, y = 0) => { const w = x1 - x0, h = z1 - z0; if (w < .004 || h < .004) return; g.quad([x1, y, z0], [-w, 0, 0], [0, 0, h], {uv: (s, t) => [x1 - s, t + z0], step: Math.min(g.step, Math.max(.05, Math.min(w, h) / 3))}); };
// Whole wall with its openings cut out.
export function sheet(g, l, h, ops = [], {y = 0, rows = [.02, .1, h - .3, h - .1], z0 = 0} = {}) {
  if (l < .01) return;
  // A wall shorter than the step had points at its two ends only. Those lie in the corners,
  // under the trim, and the whole of it came out black (b-promenade#1).
  g.fill([[0, z0], [l, z0], [l, h], [0, h]], ([u, v]) => [u, y, v], {flip: true, rows, step: Math.min(g.step, Math.max(.05, l / 3)), holes: ops.map(o => [o.a, o.lo, o.b, Math.min(o.hi, h)])});
}
export const plate = (g, pts, y) => { const x = pts.map(p => p[0]), z = pts.map(p => p[1]), m = Math.min(Math.max(...x) - Math.min(...x), Math.max(...z) - Math.min(...z)); g.fill(pts, ([u, v]) => [u, y, v], {flip: true, step: Math.min(g.step, Math.max(.03, m / 3.2))}); };

// --- outlines on the wall, up the left side and over -------------------------
export const rect = (x0, z0, x1, z1, n = 0) => n ? [[x0, z0 + n], [x0, z1 - n], [x0 + n, z1 - n], [x0 + n, z1], [x1 - n, z1], [x1 - n, z1 - n], [x1, z1 - n], [x1, z0 + n], [x1 - n, z0 + n], [x1 - n, z0], [x0 + n, z0], [x0 + n, z0 + n]] : [[x0, z0], [x0, z1], [x1, z1], [x1, z0]];
export const arched = (x0, z0, x1, z1, rise = (x1 - x0) / 2, n = 12) => { const c = (x0 + x1) / 2, w = (x1 - x0) / 2; return [[x0, z0], ...range(PI, 0, n).map(t => [c + w * Math.cos(t), z1 - rise + rise * Math.sin(t)]), [x1, z0]]; };
export const oval = (cx, cz, a, b, n = 28) => range(PI, -PI, n).slice(0, -1).map(t => [cx + a * Math.cos(t), cz + b * Math.sin(t)]);
const r4 = (x, z, r, a, n = 4) => range(a, a - PI / 2, n).map(t => [x + r * Math.cos(t), z + r * Math.sin(t)]);
export const rounded = (x0, z0, x1, z1, r) => [...r4(x0 + r, z0 + r, r, -PI / 2), ...r4(x0 + r, z1 - r, r, PI), ...r4(x1 - r, z1 - r, r, PI / 2), ...r4(x1 - r, z0 + r, r, 0)];

// Mouldings run round an outline. Written from the outer edge inwards.
export const SMALL = [[0, 0], [0, .012], [-.007, .017], [-.017, .010], [-.022, 0]];
export const BOLD = [[0, 0], [0, .010], [-.006, .022], [-.016, .026], [-.026, .016], [-.034, .014], [-.040, .006], [-.046, 0]];
export const FLAT = [[.022, 0], [.022, .016], [.018, .020], [-.018, .020], [-.022, .016], [-.022, 0]];
export const frame = (g, pts, y, prof = SMALL, {closed = true} = {}) => g.mould(prof, pts.map(([x, z]) => [x, y, z]), {closed, up: [0, 1, 0]});

// Carved strip between two points of an outline. k: 0 garland, 1 leaf and
// dart, 2 running scroll, 3 bead and ribbon.
export function band(g, path, a, b, k, opt = {}) {
  const from = g.uv.length, W = Math.hypot(b[0] - a[0], b[1] - a[1]);
  g.mould([a, b], path, opt);
  for (let i = from; i < g.uv.length; i += 2) { const w = g.uv[i], far = g.uv[i + 1]; g.uv[i] = far / (4 * W); g.uv[i + 1] = (k + clamp(w / W, .02, .98)) / 4; }
}
export const frameBand = (g, pts, y, a, b, k, {closed = true, h = .012} = {}) => band(g, pts.map(([x, z]) => [x, y, z]), [a, h], [b, h], k, {closed, up: [0, 1, 0]});

// --- things that run along ---------------------------------------------------
export const strip = (g, x0, x1, z, prof) => x1 - x0 > .02 && g.mould(prof, [[x1, 0, z], [x0, 0, z]]);
export const stripBand = (g, x0, x1, z, a, b, k) => x1 - x0 > .02 && band(g, [[x1, 0, z], [x0, 0, z]], a, b, k);
// Stretches of a wall not taken by openings. `z` is one height, for a rail or a skirting: then
// those count that begin below it. A panel covers a band and gives it whole, [foot, head]:
// then every opening counts that it would cover. Panels asked with one height, 1.2 or 1.3,
// stood before every window whose sill is higher: 19 of the private promenades, 17 of
// the Café Parisien, 10 of the restaurant (b-promenade#7, cafe#1).
export function free(l, ops, z = 0, pad = 0) {
  const out = []; let at = 0; const met = Array.isArray(z) ? o => o.lo < z[1] - .001 && o.hi > z[0] + .001 : o => o.lo < z + .001;
  for (const o of [...ops].filter(met).sort((a, b) => a.a - b.a)) { if (o.a - pad > at + .02) out.push([at, o.a - pad]); at = Math.max(at, o.b + pad); }
  if (l > at + .02) out.push([at, l]);
  return out;
}
export const SKIRT = [[0, 0], [.022, 0], [.022, .09], [.014, .105], [.006, .115], [0, .118]];
export const RAIL = [[0, -.03], [.008, -.026], [.014, -.012], [.030, -.006], [.034, .006], [.026, .014], [.010, .018], [0, .02]];
// Round the whole ring at a height, the room on the right.
export const around = (F, up) => [...F.ring].reverse().map(([x, y]) => F.at(x, y, up));

// --- windows and doors in an opening -----------------------------------------
export function reveal(g, o, d, y = 0) {
  const w = o.b - o.a, h = o.hi - o.lo;
  g.quad([o.a, y - d, o.lo], [0, d, 0], [0, 0, h]);
  g.quad([o.b, y - d, o.lo], [0, 0, h], [0, d, 0]);
  g.quad([o.a, y - d, o.hi], [0, d, 0], [w, 0, 0]);
  if (o.lo > .02) g.quad([o.a, y - d, o.lo], [w, 0, 0], [0, d, 0]);
}
// Sash at depth d with cols × rows panes.
export function window(g, o, {d = .07, wood, cols = 1, rows = 1, stile = .045, bar = .018, glass = 'glass', y = 0, thick = .03} = {}) {
  if (wood) g.mat(wood);
  reveal(g, o, d, y);
  const {a, b, lo, hi} = o, Y = y - d;
  mitred(g, a, lo, b, hi, -stile, Y, Y + thick, {b: .004});
  for (let i = 1; i < cols; i++) { const x = mix(a + stile, b - stile, i / cols); g.box([x - bar / 2, Y + .004, lo + stile], [x + bar / 2, Y + thick * .8, hi - stile], {skip: '-y-z+z'}); }
  for (let j = 1; j < rows; j++) { const z = mix(lo + stile, hi - stile, j / rows); g.box([a + stile, Y + .004, z - bar / 2], [b - stile, Y + thick * .78, z + bar / 2], {skip: '-y-x+x'}); }
  if (glass) { g.mat(glass); g.quad([a + stile * .8, Y + .012, lo + stile * .8], [b - a - stile * 1.6, 0, 0], [0, 0, hi - lo - stile * 1.6], {uv: (s, t) => [s / (b - a), t / (hi - lo)]}); if (wood) g.mat(wood); }
}
export const casing = (g, o, y = 0, w = .07, t = .022) => {
  const prof = [[w, 0], [w, t], [w - .008, t + .005], [w - .02, t], [w - .026, t * .72], [.014, t * .72], [.006, t * .9], [0, t * .5], [0, 0]];
  const pts = o.lo < .02 ? [[o.a, 0], [o.a, o.hi], [o.b, o.hi], [o.b, 0]] : rect(o.a, o.lo, o.b, o.hi);
  g.mould(prof, pts.map(([x, z]) => [x, y, z]), {closed: o.lo >= .02, up: [0, 1, 0]});
};
// Leaves with panels. `light`: false, 'round' or 'pane'. `split` is the height
// of the middle rail.
export function door(g, o, {wood, field = wood, leaves = o.b - o.a > 1.1 ? 2 : 1, d = .05, light = false, trim = SMALL, trimMat, split = .95, mid = .13, handle = 'brass', panels = 2} = {}) {
  const Y = -d, T = .022, h = o.hi;
  g.mat(wood); reveal(g, o, d); const far = farSide(g, (o.a + o.b) / 2, -.05); backFrame(g, far, o.a, o.b, h, -.05, Y); // who stands outside sees a door too
  for (let k = 0; k < leaves; k++) {
    const a = mix(o.a, o.b, k / leaves) + .004, b = mix(o.a, o.b, (k + 1) / leaves) - .004, s = Math.min(.11, (b - a) * .17);
    g.leaf([a, Y], [b, Y], leaves > 1 ? 'ab'[k] : '', () => {
    backFace(g, far, a, b, h, -.05, {to: Y, free: leaves > 1 ? k ? a : b : undefined}); g.mat(wood);
    const bx = {bevel: .003, skip: '-y'};
    g.box([a, Y, .008], [a + s, Y + T, h - .004], bx); g.box([b - s, Y, .008], [b, Y + T, h - .004], bx);
    const rails = panels === 3 ? [[.008, .20], [split - mid / 2, split + mid / 2], [h - .42, h - .32], [h - .115, h - .004]] : [[.008, .20], [split - mid / 2, split + mid / 2], [h - .115, h - .004]];
    for (const [u, v] of rails) g.box([a + s, Y, u], [b - s, Y + T, v], bx);
    for (let j = 1; j < rails.length; j++) {
      const u = rails[j - 1][1], v = rails[j][0], top = j === 2;
      if (light === 'pane' && top) { g.mat('glass'); g.quad([a + s, Y + .008, u], [b - a - 2 * s, 0, 0], [0, 0, v - u]); }
      else { g.mat(field); face(g, a + s, u, b - s, v, Y + .008); }
      g.mat(trimMat ?? wood); frame(g, rect(a + s, u, b - s, v), Y + .008, trim);
      if (light === 'round' && top) {
        const c = [(a + b) / 2, h - .42], q = Math.min(.15, (b - a) / 2 - s - .02);
        g.mat('brass'); frame(g, oval(...c, q, q, 24), Y + .010, [[.022, 0], [.020, .014], [0, .016], [-.006, .004]]);
        g.mat('glass'); plate(g, oval(...c, q, q, 24), Y + .012);
      }
    }
    if (handle) { g.mat(handle); const x = (leaves > 1 ? k : freeEdge(g, a, b, Y) === a) ? a + .05 : b - .05; g.box([x - .018, Y + T, split + .02], [x + .018, Y + T + .004, split + .20], {bevel: .002}); g.at(place(x, Y + T, split + .08), () => g.tube([[0, 0, 0], [0, .03, 0], [0, .055, 0]], t => t < .4 ? .008 : .022, 8, {caps: true})); }
    });
  }
}

// Curtain hanging in folds from (x0) to (x1), drawn in to (tie) at a height.
// `band`: material of the band of cloth that holds it, from a gilt knob at the outer edge round the front.
export function curtain(g, x0, x1, z0, z1, y, {folds = 5, deep = .03, tie, tieAt, border, band: cloth} = {}) {
  const C = folds * 6, rows = [.0, .22, .38, .55, .75, 1].map(k => mix(z0, z1, k));
  if (cloth) { rows.push(...[-.16, -.05, 0, .05, .16].map(d => tieAt + d)); rows.sort((a, b) => a - b); for (let i = rows.length - 2; i > 0; i--) if (rows[i] - rows[i - 1] < .03 && Math.abs(rows[i] - tieAt) > .001) rows.splice(i, 1); }
  const at = (u, z) => {
    let a = x0, b = x1;
    if (tie !== undefined) { const k = 1 - clamp(Math.abs(z - tieAt) / (z > tieAt ? z1 - tieAt : (tieAt - z0) * 1.6)) ** .8, m = tie > 0 ? x1 : x0; a = mix(x0, tie > 0 ? m - (x1 - x0) * .35 : m, k); b = mix(x1, tie > 0 ? m : m + (x1 - x0) * .35, k); }
    return [mix(a, b, u), y + deep * (.5 + .5 * Math.sin(u * folds * 2 * PI)), z];
  };
  // Runs backwards so that it faces the room.
  const grid = rows.map(z => range(1, 0, C).map(u => at(u, z)));
  g.loft(grid); // One face only: the picture shows both sides of a sheet.
  if (border) { const m = g.material; g.mat(border); const e = x => x; void e; g.loft(rows.map(z => [.12, .06, 0].map(u => { const p = at(tie > 0 ? u : 1 - u, z); return [p[0], p[1] + .004, p[2]]; })), {flip: tie > 0 ? false : true}); g.material = m; }
  // The band goes by the curtain's own edges where it is drawn in, so it neither cuts it nor stands off.
  if (cloth) {
    const m = g.material, s = tie > 0 ? -1 : 1, O = at(tie > 0 ? 1 : 0, tieAt)[0], I = at(tie > 0 ? 0 : 1, tieAt)[0], f = y + deep, W = Math.abs(I - O), z = q => tieAt + .022 - .034 * q - .010 * Math.sin(PI * q);
    const way = soft([[O - s * .016, .012, z(0)], [O - s * .012, y + deep * .6, z(.05)], [O + s * W * .15, f + .008, z(.25)], [O + s * W * .5, f + .012, z(.5)], [O + s * W * .85, f + .008, z(.75)], [I + s * .010, y + deep * .5, z(.95)], [I - s * .004, y - .010, z(1)]], 4);
    g.mat(cloth); g.loft([[-.024, 0], [-.012, .004], [.012, .004], [.024, 0]].map(([u, d]) => way.map((p, i) => { const a = way[Math.max(0, i - 1)], b = way[Math.min(way.length - 1, i + 1)], t = unit([b[0] - a[0], b[1] - a[1], 0]); return [p[0] - s * t[1] * d, p[1] + s * t[0] * d, p[2] + u]; })), {flip: s > 0});
    g.mat('restGilt'); g.at(basis([O - s * .016, 0, tieAt + .022], [0, 1, 0], [1, 0, 0]), () => g.turn([[.010, 0], [.005, .004], [.005, .018], [.013, .022], [.016, .029], [.012, .036], [0, .039]], 14));
    g.material = m;
  }
}
export const TIE = 1;

// Pelmet with a shaped lower edge, hung from z.
export function pelmet(g, x0, x1, z, y, {drop = .20, out = .07, mat, edge, scallops = 3} = {}) {
  const n = scallops * 8, w = x1 - x0, low = u => z - drop * (.62 + .38 * Math.abs(Math.sin(u * scallops * PI)));
  g.mat(mat);
  const top = range(1, 0, n).map(u => [mix(x0, x1, u), y + out, z]), bot = range(1, 0, n).map(u => [mix(x0, x1, u), y + out, low(u)]);
  g.loft([bot, top]);
  for (const [x, s] of [[x0, 1], [x1, -1]]) g.quad([x, s > 0 ? y + out : y, z - drop * .62], [0, s > 0 ? -out : out, 0], [0, 0, drop * .62]);
  g.mat(edge); g.tube(bot.map(p => [p[0], p[1] + .002, p[2]]), .006, 5);
  g.box([x0 - .015, y, z - .012], [x1 + .015, y + out + .015, z + .022], {bevel: .005, skip: '-y'});
  void w;
}

// Beam under the ceiling, p to q at the ceiling, with a carved strip each side.
export function beam(g, p, q, {w = .16, d = .16, wood, carved, soffit, k = 1, ends = false} = {}) {
  const H = w / 2, step = .55;
  g.mat(wood);
  g.mould([[-H - .035, 0], [-H - .028, -.018], [-H - .012, -.030], [-H, -.036]], [p, q], {step});
  g.mould([[-H, -d + .03], [-H + .008, -d + .018], [-H + .008, -d]], [p, q], {step});
  g.mould([[H - .008, -d], [H - .008, -d + .018], [H, -d + .03]], [p, q], {step});
  g.mould([[H, -.036], [H + .012, -.030], [H + .028, -.018], [H + .035, 0]], [p, q], {step});
  g.mat(carved ?? wood);
  band(g, [p, q], [-H, -.036], [-H, -d + .03], k, {step}); band(g, [p, q], [H, -d + .03], [H, -.036], k, {step});
  g.mat(soffit ?? wood);
  g.mould([[-H + .008, -d], [H - .008, -d]], [p, q], {step});
  if (ends) { const e = unit(sub(q, p)), r = cross(e, [0, 0, 1]); g.mat(wood); for (const [c, s] of [[p, -1], [q, 1]]) g.quad([c[0] - r[0] * H * s, c[1] - r[1] * H * s, c[2] - d], [r[0] * 2 * H * s, r[1] * 2 * H * s, 0], [0, 0, d], {back: true}); }
}
// Carved strip lying on the ceiling along a path of [x, y, z].
export const onCeiling = (g, path, w, k, {closed = false, drop = .004} = {}) => band(g, path, [-w / 2, -drop], [w / 2, -drop], k, {closed, step: .4});
export const flatFrame = (g, path, prof) => g.mould(prof, path, {closed: true, step: .5});

// --- shapes for furniture ----------------------------------------------------
export const basis = (o, zdir, xdir) => { const Z = unit(zdir), X = unit(xdir); return {X, Y: cross(Z, X), Z, o, flip: false}; };
// Upholstered pad: a rounded square w × d, domed to height h.
export function pad(g, w, d, h, {n = 24, e = 4, dome = .3, round = .012} = {}) {
  const ring = k => Array.from({length: n}, (_, i) => { const t = i / n * 2 * PI, c = Math.cos(t), s = Math.sin(t), q = (Math.abs(c) ** e + Math.abs(s) ** e) ** (-1 / e); return [w / 2 * q * c * k, d / 2 * q * s * k]; });
  const row = (k, z) => ring(k).map(([x, y]) => [x, y, z]);
  const edge = 1 - 2 * round / Math.min(w, d);
  g.loft([row(edge, 0), row(1, round), row(1, h * (1 - dome) - round), row(edge, h * (1 - dome)), row(.91, h * (1 - dome * .75)), row(.78, h * (1 - dome * .4)), row(.45, h * .97), row(0.001, h)], {closeU: true, uv: (i, j) => { const k = [.9, 1, 1, .98, .91, .78, .45, 0][i], p = ring(k)[j % n]; return [p[1], p[0] + (i < 2 ? .03 : 0)]; }});
}
// Smooth curve through points, for carved outlines.
export const soft = (pts, n = 5, closed = false) => {
  const N = pts.length, at = i => closed ? pts[(i % N + N) % N] : pts[clamp(i, 0, N - 1)], out = [];
  for (let i = 0; i < (closed ? N : N - 1); i++) for (let j = 0; j < n; j++) { const t = j / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push(b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); }
  out.push(closed ? pts[0] : pts.at(-1)); return out;
};
// Things that hang are lit standing on a floor just under them. A speck far
// below moves that floor away.
export const hung = (g, d = 1.4) => g.quad([0, 0, -d], [2e-5, 0, 0], [0, 2e-5, 0]);
// Panel of a rounded square with rim, the frame of a chair back.
export const hoop = (g, w, d, r, {e = 4, n = 20, seg = 6, z = 0} = {}) => { const p = Array.from({length: n + 1}, (_, i) => { const t = i / n * 2 * PI, c = Math.cos(t), s = Math.sin(t), q = (Math.abs(c) ** e + Math.abs(s) ** e) ** (-1 / e); return [w / 2 * q * c, d / 2 * q * s, z]; }); g.tube(p, r, seg); };
export const leg = (g, x, y, h, r = .02, n = 8) => g.at(place(x, y, 0), () => g.turn([[0, 0], [r * .55, 0], [r * .6, .02], [r * .5, .035], [r * .95, h * .78], [r * 1.15, h * .82], [r * .8, h * .85], [r * 1.25, h * .88], [r * 1.25, h]], n));
// Leaf lying near a surface: foot at o, along a, facing n. A carved leaf is rounded, with a rib, and no
// point of it lies lower than its foot. It had been the four flat triangles of the ivy, its tip within
// .1 mm of the panel, which came through, and took its picture from the sheet of carved strips by its
// place in the room: scraps of scroll. Its own shape is the carving, so it is plain metal or paint.
const PLAIN = {restGiltCarved: 'restGilt', restCreamCarved: 'restCream', restWhiteCarved: 'restWhite', carved: 'restOak'};
export function leafAt(g, o, a, side, l, w, n, green = false) {
  if (green) return foliage(g, o, a, side, l, w, n);
  const m = g.material, plain = PLAIN[Object.keys(MATERIALS)[m]], C = w < .034 ? [-1, 0, 1] : [-1, -.55, 0, .55, 1], A = [0, .10, .28, .48, .68, .86, 1];
  const at = (s, t) => { const b = Math.max(.05, Math.sin(PI * s ** .66)), k = t * b * w / 2, up = l * (.012 + .13 * b * (1 - .85 * t * t) + (t ? 0 : .02 * b)); return [0, 1, 2].map(i => o[i] + a[i] * s * l + side[i] * k + n[i] * up); };
  if (plain) g.mat(plain);
  g.loft(A.map(s => C.map(t => at(s, t))), {flip: triFacing([0, 0, 0], side, a, n) < 0, uv: (i, j) => [C[j] * w / 2, A[i] * l]});
  g.material = m;
}
// String of husks hanging from (0, 0) down the face y = 0: each a flower with four points at its mouth, out
// of which the next one comes, smaller downward, a bud at the foot. The saved panelling of the restaurant
// (ro_restaurant__rest2012-2.jpg) and Fig. 78.
export function husks(g, n, l, w) {
  const q = range(1, .72, n - 1), sum = q.reduce((s, v) => s + v, 0) + .5; let z = 0;
  const T = [0, .25, .5, .72, .88, 1], turn = range(-PI / 2, PI / 2, 12);
  q.forEach((k, i) => { const p = k * l / sum, h = p * 1.42, last = i === n - 1;
    g.loft(T.map(t => turn.map(a => { const c = (1 + Math.cos(4 * a)) / 2, r = k * w / 2 * (.40 + .60 * Math.sin(t * PI * .56)) * (1 - .16 * t * t * (1 - c)); return [r * Math.sin(a), r * .85 * Math.cos(a), z - h * (t * .86 + .14 * c * t * t)]; })));
    z -= p; if (last) g.loft([[.2, .10], [.30, .30], [.24, .62], [.03, 1]].map(([r, t]) => turn.filter((_, j) => j % 2 === 0).map(a => [k * w * r * Math.sin(a), k * w * r * .85 * Math.cos(a), z - (l + z) * t - .001]))); });
}
function foliage(g, o, a, side, l, w, n) {
  const p =(s, t, up) => [0, 1, 2].map(k => o[k] + a[k] * s * l + side[k] * t * w + n[k] * up * l);
  const L = [p(0, 0, 0), p(.35, -.5, .10), p(.35, 0, .02), p(.35, .5, .10), p(1, 0, -.06)];
  for (const s of [1]) { const v = L.map(q => g.vertex(q, n.map(c => c * s), [q[0], q[2]])); for (const [i, j, k] of [[0, 1, 2], [0, 2, 3], [1, 4, 2], [2, 4, 3]]) { if (triFacing(L[i], L[j], L[k], n) * s > 0) g.tri(v[i], v[j], v[k]); else g.tri(v[i], v[k], v[j]); } }
}
const triFacing = (a, b, c, n) => { const k = cross(sub(b, a), sub(c, a)); return k[0] * n[0] + k[1] * n[1] + k[2] * n[2]; };
export const seeded = s => () => { s = s * 1664525 + 1013904223 >>> 0; return s / 4294967296; };
