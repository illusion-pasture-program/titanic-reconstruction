// Holes in finished walls and ceilings for the mouths of the air trunks.
//
// Whoever draws a room does not know where the air comes in, and whoever lays the air does not
// know the panelling. So the mouths were set on closed walls, and the moulding of a panel ran on
// through the slats (note 176). As the joiner did it, the hole is cut last, whatever the wall is
// made of: ventilation.mjs says where, with `hole(ship, …)`, and here every surface of the lining
// that lies within the frame is cut away along its four sides. The box of sheet iron behind the
// hole belongs to the mouth itself.
//
// A hole: {o, out, across, up, w, h, back, id}. `o` middle of the mouth on the face of the wall,
// `out` the way it looks, `back` how far behind the face it goes. Faces that look the other way,
// the far side of the wall, are cut only if `through`.
export const PROUD = .07;                          // mouldings and ribs stand no further out than this

export const hole = (ship, h) => { (ship.holes ??= []).push(h); return h; };

// Not lining: these pass behind a hole and go on. The shut end of a trunk, or its underside, opens
// where its mouth sits.
const WHOLE = /^(ventilation(?!\/duct)|steel|structure|hull|shell|frames|decks?\/|electric|wiring|pipes|plumbing|networks)/;
const CELL = 1, key = (i, j, k) => (i + 100) * 4e6 + (j + 1000) * 2000 + k + 1000, cell = v => Math.floor(v / CELL);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// A mouth whose trunk is not drawn, for it lies behind the finish, was set where the trunk ends: up to
// .2 before the wall, or under open air. `seat` says how far back it may look for the finish it
// belongs in; the hole and the thing set down there (`set`) go back onto it. `within(p)`: may it
// lie there, for one that has to move along (its own room). `ahead`: how far before it the wall may stand
// where a room is lined within its plan line.
const FLAT = .03;                                  // a moulding this deep is not yet the wall
function seat(ship, holes) {
  const {pos: P, idx} = ship, grid = new Map();
  for (const h of holes) { h.found = []; const a = h.o, b = h.o.map((v, k) => v - h.out[k] * h.seat); for (let i = cell(Math.min(a[0], b[0]) - .1); i <= cell(Math.max(a[0], b[0]) + .1); i++) for (let j = cell(Math.min(a[1], b[1]) - .1); j <= cell(Math.max(a[1], b[1]) + .1); j++) for (let k = cell(Math.min(a[2], b[2]) - .1); k <= cell(Math.max(a[2], b[2]) + .1); k++) { const q = key(i, j, k); if (!grid.has(q)) grid.set(q, []); grid.get(q).push(h); } }
  const skip = ship.parts.map(p => WHOLE.test(p.id) || p.id.startsWith('ventilation'));
  for (let t = 0; t < idx.length; t += 3) {
    const v0 = idx[t]; if (skip[ship.vpart[v0]]) continue;
    const i0 = v0 * 3, i1 = idx[t + 1] * 3, i2 = idx[t + 2] * 3;
    const ax = P[i0], ay = P[i0 + 1], az = P[i0 + 2];
    const bx = P[i1], by = P[i1 + 1], bz = P[i1 + 2];
    const cx = P[i2], cy = P[i2 + 1], cz = P[i2 + 2];
    const lx = cell(ax < bx ? (ax < cx ? ax : cx) : (bx < cx ? bx : cx));
    const ly = cell(ay < by ? (ay < cy ? ay : cy) : (by < cy ? by : cy));
    const lz = cell(az < bz ? (az < cz ? az : cz) : (bz < cz ? bz : cz));
    const hx = cell(ax > bx ? (ax > cx ? ax : cx) : (bx > cx ? bx : cx));
    const hy = cell(ay > by ? (ay > cy ? ay : cy) : (by > cy ? by : cy));
    const hz = cell(az > bz ? (az > cz ? az : cz) : (bz > cz ? bz : cz));
    let those = null;
    for (let i = lx; i <= hx; i++) for (let j = ly; j <= hy; j++) for (let k = lz; k <= hz; k++) {
      const g = grid.get(key(i, j, k));
      if (g) for (let q = 0; q < g.length; q++) (those ??= new Set()).add(g[q]);
    }
    if (!those) continue;
    const a = [ax, ay, az], b = [bx, by, bz], c = [cx, cy, cz];
    const u = [bx - ax, by - ay, bz - az], v = [cx - ax, cy - ay, cz - az];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
    for (const h of those) {
      const f = dot(n, h.out) / l; if (f < .9) continue; const d = dot([ax - h.o[0], ay - h.o[1], az - h.o[2]], n) / l / f; if (d > PROUD || d < -h.seat) continue;
      const p = [h.o[0] + h.out[0] * d, h.o[1] + h.out[1] * d, h.o[2] + h.out[2] * d];
      const s = [[a, b], [b, c], [c, a]].every(([p0, p1]) => { const e = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], w = [p[0] - p0[0], p[1] - p0[1], p[2] - p0[2]]; return dot([e[1] * w[2] - e[2] * w[1], e[2] * w[0] - e[0] * w[2], e[0] * w[1] - e[1] * w[0]], n) >= -1e-9; });
      if (s) h.found.push(d);
    }
  }
  let moved = 0; for (const h of holes) { if (!h.found.length) { h.loose = true; continue; } const d = levelOf(h.found); shift(h, h.out.map(v => v * d)); if (Math.abs(d) > .005) moved++; }
  aside(ship, holes);
  return moved;
}
const levelOf = found => { const first = Math.max(...found); return Math.min(...found.filter(v => v > first - FLAT)); };
const shift = (h, by) => { h.o = h.o.map((v, k) => v + by[k]); if (h.set) h.set.p = h.set.p.map((v, k) => v + by[k]); };

// A mouth half on the casing of a beam or over a trunk that hangs free is moved along to the next
// bay: the nearest place, STEP by STEP, where all of it lies on one face and nothing hangs before it.
const STEP = .08, FAR = 9, BEFORE = .5, SPOTS = [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => [a * .46, b * .46]));
function aside(ship, holes) {
  const {pos: P, idx} = ship, R = STEP * FAR + .35, near = new Map();
  for (const h of holes) { h.tris = []; const r = [0, 1, 2].map(k => Math.abs(h.out[k]) > .5 ? h.seat + BEFORE : R); h.box = [h.o.map((v, k) => v - r[k]), h.o.map((v, k) => v + r[k])]; const [lo, hi] = h.box.map(b => b.map(cell)); for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const q = key(i, j, k); if (!near.has(q)) near.set(q, []); near.get(q).push(h); } }
  const duct = ship.parts.map(p => p.id.startsWith('ventilation/duct')), skip = ship.parts.map((p, i) => !duct[i] && (WHOLE.test(p.id) || p.id.startsWith('ventilation')));
  for (let t = 0; t < idx.length; t += 3) {
    const v0 = idx[t], part = ship.vpart[v0]; if (skip[part]) continue;
    const i0 = v0 * 3, i1 = idx[t + 1] * 3, i2 = idx[t + 2] * 3;
    const ax = P[i0], ay = P[i0 + 1], az = P[i0 + 2];
    const bx = P[i1], by = P[i1 + 1], bz = P[i1 + 2];
    const cx = P[i2], cy = P[i2 + 1], cz = P[i2 + 2];
    const minx = ax < bx ? (ax < cx ? ax : cx) : (bx < cx ? bx : cx);
    const miny = ay < by ? (ay < cy ? ay : cy) : (by < cy ? by : cy);
    const minz = az < bz ? (az < cz ? az : cz) : (bz < cz ? bz : cz);
    const maxx = ax > bx ? (ax > cx ? ax : cx) : (bx > cx ? bx : cx);
    const maxy = ay > by ? (ay > cy ? ay : cy) : (by > cy ? by : cy);
    const maxz = az > bz ? (az > cz ? az : cz) : (bz > cz ? bz : cz);
    const lx = cell(minx), ly = cell(miny), lz = cell(minz), hx = cell(maxx), hy = cell(maxy), hz = cell(maxz);
    let those = null;
    for (let i = lx; i <= hx; i++) for (let j = ly; j <= hy; j++) for (let k = lz; k <= hz; k++) {
      const g = near.get(key(i, j, k));
      if (g) for (let q = 0; q < g.length; q++) {
        const h = g[q];
        if (h.box[0][0] < maxx && h.box[1][0] > minx && h.box[0][1] < maxy && h.box[1][1] > miny && h.box[0][2] < maxz && h.box[1][2] > minz) (those ??= new Set()).add(h);
      }
    }
    if (those) {
      const tri = [[ax, ay, az], [bx, by, bz], [cx, cy, cz], duct[part]];
      for (const h of those) h.tris.push(tri);
    }
  }
  for (const h of holes) {
    // Every face in the frame of the hole: along it, up it, out of it.
    const T = h.tris.map(([a, b, c, d]) => { const q = [a, b, c].map(p => { const w = p.map((v, k) => v - h.o[k]); return [dot(w, h.across), dot(w, h.up), dot(w, h.out)]; }); return {q, d, area: (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0])}; }).filter(t => Math.abs(t.area) > 1e-9);
    delete h.tris; delete h.box; const turn = dot([h.across[1] * h.up[2] - h.across[2] * h.up[1], h.across[2] * h.up[0] - h.across[0] * h.up[2], h.across[0] * h.up[1] - h.across[1] * h.up[0]], h.out) > 0 ? 1 : -1;
    const at = (u, v) => { const faces = [], ducts = []; for (const {q: [a, b, c], d, area} of T) { const s = ((u - a[0]) * (c[1] - a[1]) - (v - a[1]) * (c[0] - a[0])) / area, r = ((b[0] - a[0]) * (v - a[1]) - (b[1] - a[1]) * (u - a[0])) / area; if (s < -1e-6 || r < -1e-6 || s + r > 1 + 1e-6) continue; const o = a[2] + s * (b[2] - a[2]) + r * (c[2] - a[2]); if (d) ducts.push(o); else if (area * turn > 0) faces.push(o); } return {faces, ducts}; };
    // The level of the mouth here, or nothing if it does not lie whole.
    const lies = (x, y) => {
      // One that found its wall stays on that wall, and does not go through a doorway to the next.
      const deep = h.loose || h.out[2] < -.5 ? h.seat : .06, all = SPOTS.map(([a, b]) => at(x + a * h.w, y + b * h.h)), mid = all[4].faces.filter(o => o < (h.loose && h.ahead || PROUD) && o > -deep); if (!mid.length) return null; const d = levelOf(mid);
      // A ceiling goes on over the casing of its beams: what stands before it counts, not only what is there.
      const front = h.out[2] < -.5 ? .3 : .12;
      return all.every(s => s.faces.some(o => o - d < PROUD && o - d > -Math.min(h.back, FLAT)) && !s.faces.some(o => o - d >= PROUD && o - d < front) &&!s.ducts.some(o => o - d > .01 && o - d < BEFORE)) ? d : null;
    };
    const steps = Array.from({length: FAR}, (_, i) => (i + 1) * STEP), ways = h.out[2] < -.5 ? [0, ...steps].flatMap((s, _, all) => all.flatMap(r => [[r, s], [r, -s], [-r, s], [-r, -s]])).sort((p, q) => Math.hypot(...p) - Math.hypot(...q)) : steps.flatMap(s => [[s, 0], [-s, 0], ...s < .2 ? [[0, -s]] : []]);
    let best = null; for (const [x, y] of [[0, 0], ...ways]) { const o = h.o.map((v, k) => v + h.across[k] * x + h.up[k] * y); if ((x || y) && h.within && !h.within(o)) continue; const d = lies(x, y); if (d !== null) { best = [x, y, d]; break; } }
    if (!best) { h.half = true; continue; } if (h.loose) delete h.loose;
    const [x, y, d] = best; if (x || y) h.aside = Math.hypot(x, y); shift(h, [0, 1, 2].map(k => h.across[k] * x + h.up[k] * y + h.out[k] * d));
  }
}

export function pierce(ship, holes = ship.holes ?? []) {
  seat(ship, holes.filter(h => h.seat));
  const {pos: P, nrm: N, uv: U, vmat, vpart, vleaf, idx} = ship, nt = idx.length / 3; for (const h of holes) h.cut = 0;
  if (!holes.length) return {holes: 0, open: 0, more: 0};
  const grid = new Map(); for (const h of holes) {
    const r = [0, 1, 2].map(k => Math.abs(h.across[k]) * h.w / 2 + Math.abs(h.up[k]) * h.h / 2 + Math.abs(h.out[k]) * Math.max(PROUD, h.back)), lo = h.o.map((v, k) => cell(v - r[k])), hi = h.o.map((v, k) => cell(v + r[k])); h.lo = h.o.map((v, k) => v - r[k]); h.hi = h.o.map((v, k) => v + r[k]);
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const q = key(i, j, k); if (!grid.has(q)) grid.set(q, []); grid.get(q).push(h); }
  }
  const skip = ship.parts.map(p => WHOLE.test(p.id));
  // A point as twelve numbers: place, normal, picture, and across, up, out in the frame of the hole.
  const read = (v, h) => { const p = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], d = [p[0] - h.o[0], p[1] - h.o[1], p[2] - h.o[2]]; return [...p, N[v * 3], N[v * 3 + 1], N[v * 3 + 2], U[v * 2], U[v * 2 + 1], dot(d, h.across), dot(d, h.up), dot(d, h.out)]; };
  // The part of a flat piece where c·x <= d, and the rest.
  const part = (poly, i, s, d) => { const a = [], b = []; for (let k = 0; k < poly.length; k++) { const p = poly[k], q = poly[(k + 1) % poly.length], x = s * p[i] - d, y = s * q[i] - d; (x <= 0 ? a : b).push(p); if (x < 0 && y > 0 || x > 0 && y < 0) { const t = x / (x - y), m = p.map((v, n) => v + (q[n] - v) * t); a.push(m); b.push(m); } } return [a, b]; };
  const size = poly => { let s = 0; for (let k = 1; k + 1 < poly.length; k++) { const u = [0, 1, 2].map(n => poly[k][n] - poly[0][n]), v = [0, 1, 2].map(n => poly[k + 1][n] - poly[0][n]); s += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; } return s; };
  const out = [], at = new Uint32Array(nt + 1);
  for (let t = 0; t < nt; t++) {
    at[t] = out.length;
    const t3 = t * 3, v0 = idx[t3], v1 = idx[t3 + 1], v2 = idx[t3 + 2];
    if (skip[vpart[v0]]) { out.push(v0, v1, v2); continue; }
    const i0 = v0 * 3, i1 = v1 * 3, i2 = v2 * 3;
    const ax = P[i0], ay = P[i0 + 1], az = P[i0 + 2];
    const bx = P[i1], by = P[i1 + 1], bz = P[i1 + 2];
    const cx = P[i2], cy = P[i2 + 1], cz = P[i2 + 2];
    const lo0 = ax < bx ? (ax < cx ? ax : cx) : (bx < cx ? bx : cx);
    const lo1 = ay < by ? (ay < cy ? ay : cy) : (by < cy ? by : cy);
    const lo2 = az < bz ? (az < cz ? az : cz) : (bz < cz ? bz : cz);
    const hi0 = ax > bx ? (ax > cx ? ax : cx) : (bx > cx ? bx : cx);
    const hi1 = ay > by ? (ay > cy ? ay : cy) : (by > cy ? by : cy);
    const hi2 = az > bz ? (az > cz ? az : cz) : (bz > cz ? bz : cz);
    const lx = cell(lo0), ly = cell(lo1), lz = cell(lo2), hx = cell(hi0), hy = cell(hi1), hz = cell(hi2);
    let those = null;
    for (let i = lx; i <= hx; i++) for (let j = ly; j <= hy; j++) for (let k = lz; k <= hz; k++) {
      const g = grid.get(key(i, j, k));
      if (g) for (let q = 0; q < g.length; q++) {
        const h = g[q];
        if (h.lo[0] < hi0 && h.hi[0] > lo0 && h.lo[1] < hi1 && h.hi[1] > lo1 && h.lo[2] < hi2 && h.hi[2] > lo2) (those ??= new Set()).add(h);
      }
    }
    if (!those) { out.push(v0, v1, v2); continue; }
    const v = [v0, v1, v2];
    let left = [v.map(q => read(q, [...those][0]))], cut = false;
    for (const h of those) {
      left = left.map(poly => poly.map(p => { const d = [p[0] - h.o[0], p[1] - h.o[1], p[2] - h.o[2]]; return [...p.slice(0, 8), dot(d, h.across), dot(d, h.up), dot(d, h.out)]; }));
      const next = []; for (const poly of left) {
        const u = [0, 1, 2].map(n => poly[1][n] - poly[0][n]), w = [0, 1, 2].map(n => poly[2][n] - poly[0][n]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1, face = dot(n, h.out) / l;
        // The far side of a wall stays shut, unless a trunk is fixed to it there.
        if (face < -.3 && !h.through) { next.push(poly); continue; }
        let in_ = poly; const rest = []; for (const [i, s, d] of [[8, 1, h.w / 2], [8, -1, h.w / 2], [9, 1, h.h / 2], [9, -1, h.h / 2], [10, 1, PROUD], [10, -1, h.back]]) { const [a, b] = part(in_, i, s, d); if (b.length > 2) rest.push(b); in_ = a; if (in_.length < 3) break; }
        const gone = in_.length > 2 ? size(in_) : 0; if (gone < 1e-7) { next.push(poly); continue; }
        cut = true; if (face > .7) h.cut += gone; next.push(...rest);
      }
      left = next;
    }
    if (!cut) { out.push(...v); continue; }
    const put = p => { const m = P.length / 3; P.push(p[0], p[1], p[2]); const l = Math.hypot(p[3], p[4], p[5]) || 1; N.push(p[3] / l, p[4] / l, p[5] / l); U.push(p[6], p[7]); vmat.push(vmat[v[0]]); vpart.push(vpart[v[0]]); vleaf.push(vleaf[v[0]]); return m; };
    for (const poly of left) { if (size(poly) < 1e-8) continue; const c = poly.map(put); for (let k = 1; k + 1 < c.length; k++) out.push(c[0], c[k], c[k + 1]); }
  }
  at[nt] = out.length;
  for (const p of ship.parts) { p.from = at[p.from / 3]; p.to = at[p.to / 3]; }
  ship.idx = out;
  return {holes: holes.length, open: holes.filter(h => h.cut > .3 * h.w * h.h).length, more: out.length / 3 - nt, loose: holes.filter(h => h.loose).length, half: holes.filter(h => h.half && !h.loose).length, aside: holes.filter(h => h.aside).length};
}
