// Which plants reach through a wall, a door or a ceiling: the leaves of the palm in B-52 stood in the passage outside
// (31 December). Every plant is asked, whatever its name: whatever is set down and has leaves in one of these stuffs.
//
//   plantsThrough(ship)   [{kind, part, p, scale, turn, points, out, n, by}]
//     out   how far the farthest leaf stands behind a surface, as seen from the middle of the plant, in metres
//     n     how many points of leaves do; by: the part of the ship that most of them go through
//
// Measured on the triangles as drawn, and on the doors that are set down as things. What stands about in the room does
// not count: a leaf may hang over a chair. Nor do things thinner than a finger, such as trellis, that a creeper grows through.
import {MATERIALS} from '../ship/core.mjs';
const GREEN = /^(leaf|restIvy(Pale)?|loungeIvy(Pale)?|store\/leaf-.*)$/, DOOR = /door/i;
const LET = /trellis|lattice|\/growth$|ivy|plants?$/i; // what creepers are trained on, and the creepers

export function plantsThrough(ship) {
  const names = Object.keys(MATERIALS), K = ship.kinds, own = new Map(), solid = new Map(), byPart = new Map();
  // The points and triangles of each kind.
  const kindOf = i => K.parts[K.vpart[i]]?.kind, wanted = new Set(ship.placed.map(p => p.kind));
  for (let i = 0; i < K.vpart.length; i++) { const k = kindOf(i); if (k && wanted.has(k) && GREEN.test(names[K.vmat[i]])) (own.get(k) ?? own.set(k, []).get(k)).push([K.pos[i * 3], K.pos[i * 3 + 1], K.pos[i * 3 + 2]]); }
  for (let i = 0; i < K.idx.length; i += 3) { const k = kindOf(K.idx[i]); if (k && DOOR.test(k) && wanted.has(k)) (solid.get(k) ?? solid.set(k, []).get(k)).push([0, 1, 2].map(j => { const v = K.idx[i + j] * 3; return [K.pos[v], K.pos[v + 1], K.pos[v + 2]]; })); }
  const into = s => { const c = Math.cos(s.turn), n = Math.sin(s.turn); return ([x, y, z]) => { x *= s.scale[0]; y *= s.scale[1]; z *= s.scale[2]; return [s.p[0] + x * c - y * n, s.p[1] + x * n + y * c, s.p[2] + z]; }; };
  // The plain rooms draw their potted palms straight into the ship (furnish.mjs): the leaves of one lie within .8 m of each other.
  const loose = []; for (let i = 0; i < ship.vpart.length; i++) { if (!GREEN.test(names[ship.vmat[i]])) continue; const id = ship.parts[ship.vpart[i]].id; if (!id.endsWith('/things')) continue; const p = [0, 1, 2].map(k => ship.pos[i * 3 + k]); let c = loose.find(c => c.id === id && Math.hypot(...c.P[0].map((v, k) => v - p[k])) < 1.6); if (!c) loose.push(c = {id, P: []}); c.P.push(p); }
  const set = [...ship.placed.filter(s => own.has(s.kind)).map(s => ({...s, id: ship.parts[s.part].id, P: own.get(s.kind).map(into(s))})), ...loose.map(c => ({kind: 'plain plant', p: c.P[0], scale: [1, 1, 1], turn: 0, ...c}))];
  const plants = set.map(s => {
    const P = s.P, lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9], mid = [0, 0, 0];
    for (const p of P) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); mid[k] += p[k] / P.length; }
    return {kind: s.kind, part: s.id, p: s.p, scale: s.scale, turn: s.turn, points: P.length, P, lo, hi, mid, T: []};
  });
  // To each plant the triangles about it.
  const cell = v => Math.floor(v / 2), grid = new Map(); plants.forEach((p, i) => { for (let x = cell(p.lo[0]); x <= cell(p.hi[0]); x++) for (let y = cell(p.lo[1]); y <= cell(p.hi[1]); y++) { const k = x + '/' + y; (grid.get(k) ?? grid.set(k, []).get(k)).push(i); } });
  const give = (A, id) => {
    const lo = [0, 1, 2].map(k => Math.min(A[0][k], A[1][k], A[2][k])), hi = [0, 1, 2].map(k => Math.max(A[0][k], A[1][k], A[2][k])), meets = p => [0, 1, 2].every(k => p.lo[k] <= hi[k] && p.hi[k] >= lo[k]);
    const X = [cell(lo[0]), cell(hi[0])], Y = [cell(lo[1]), cell(hi[1])], done = new Set();
    if ((X[1] - X[0] + 1) * (Y[1] - Y[0] + 1) > 60) { for (const p of plants) if (meets(p)) p.T.push([A, id]); return; }
    for (let x = X[0]; x <= X[1]; x++) for (let y = Y[0]; y <= Y[1]; y++) for (const i of grid.get(x + '/' + y) ?? []) if (!done.has(i)) { done.add(i); if (meets(plants[i])) plants[i].T.push([A, id]); }
  };
  const {pos, idx, vpart, vmat} = ship;
  for (let i = 0; i < idx.length; i += 3) { const v = idx[i], k = cell(pos[v * 3]) + '/' + cell(pos[v * 3 + 1]), w = idx[i + 1]; if (!grid.has(k) && Math.abs(pos[v * 3] - pos[w * 3]) < .5 && Math.abs(pos[v * 3 + 1] - pos[w * 3 + 1]) < .5 && !grid.has(cell(pos[idx[i + 2] * 3]) + '/' + cell(pos[idx[i + 2] * 3 + 1]))) continue; const id = ship.parts[vpart[v]].id; if (LET.test(id) || GREEN.test(names[vmat[v]])) continue; give([0, 1, 2].map(j => { const o = idx[i + j] * 3; return [pos[o], pos[o + 1], pos[o + 2]]; }), id); }
  for (const s of ship.placed) if (solid.has(s.kind) && plants.some(p => Math.hypot(p.p[0] - s.p[0], p.p[1] - s.p[1]) < 3 && Math.abs(p.p[2] - s.p[2]) < 3)) { const to = into(s); for (const t of solid.get(s.kind)) give(t.map(to), s.kind); }
  return plants.map(({P, mid, T, lo, hi, ...o}) => {
    let out = 0, n = 0; const by = new Map(), box = new Map(), S = .05, PAD = .011, spot = p => p.map((v, k) => Math.floor((v - lo[k]) / S)), last = spot(hi);
    // The triangles by cells of .05 m, each a little larger than it is, so that a line looked at every .02 m misses none.
    for (const [[a, b, c], id] of T) { const t = {a, u: sub(b, a), v: sub(c, a), id, seen: null}, m = [0, 1, 2].map(k => Math.max(0, Math.floor((Math.min(a[k], b[k], c[k]) - PAD - lo[k]) / S))), w = [0, 1, 2].map(k => Math.min(last[k], Math.floor((Math.max(a[k], b[k], c[k]) + PAD - lo[k]) / S))); for (let x = m[0]; x <= w[0]; x++) for (let y = m[1]; y <= w[1]; y++) for (let z = m[2]; z <= w[2]; z++) { const k = x * 1e6 + y * 1e3 + z; (box.get(k) ?? box.set(k, []).get(k)).push(t); } }
    const asked = new Set(); // one point of leaf in each centimetre
    for (const p of P) {
      const near1 = p.map(v => Math.round(v * 100)).join(); if (asked.has(near1)) continue; asked.add(near1);
      const d = sub(p, mid), L = Math.hypot(...d); let first = 2, whose = null, face = null; if (L < 1e-6) continue;
      const pre = []; for (let i = 0, N = Math.ceil(L / .02), was = -1; i <= N; i++) { const [x, y, z] = spot(mid.map((v, k) => v + d[k] * i / N)), k = x * 1e6 + y * 1e3 + z; if (k === was) continue; was = k; for (const t of box.get(k) ?? []) if (t.seen !== p) { t.seen = p; pre.push(t); } }
      for (const {a, u, v, id} of pre) { const h = cross(d, v), e = dot(u, h); if (Math.abs(e) < 1e-12) continue; const s = sub(mid, a), f = dot(s, h) / e; if (f < 0 || f > 1) continue; const q = cross(s, u), g = dot(d, q) / e; if (g < 0 || f + g > 1) continue; const t = dot(v, q) / e; if (t > 1e-4 && t < 1 && t < first) { first = t; whose = id; face = cross(u, v); } }
      // How deep: square to the surface, for a leaf of ivy flat on a wall is met at a slant.
      if (whose) { const far = (1 - first) * Math.abs(dot(d, face)) / Math.hypot(...face); if (far > .004) { n++; by.set(whose, (by.get(whose) ?? 0) + 1); } out = Math.max(out, far); }
    }
    return {...o, out, n, by: [...by].sort((p, q) => q[1] - p[1])[0]?.[0] ?? null};
  });
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
