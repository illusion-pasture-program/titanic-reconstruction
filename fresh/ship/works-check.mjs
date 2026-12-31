// Does a machine of works.mjs work? Measured over its whole travel, from where
// its parts really stand and not from the ratios that put them there.
//
//   check(drive, {mesh})  ->  [{ok, what, says}]
//
// `mesh`: {pos, idx, leaf}, the drawing at rest, leaf 0 for what stands still
// and 1.. for the parts in their order. Without it only the train is checked.
import {STILL, through, along, after, undo, flank, rackFlank, ADDENDUM, DEDENDUM} from './works.mjs';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), TAU = 2 * Math.PI;
export const TOLERANCE = {cut: .02, apart: .05}; // in modules: how deep a tooth may cut, how far centres may be off
const mm = v => (v * 1000).toFixed(Math.abs(v) < .01 ? 2 : 1) + ' mm';

// One side of a pair in the plane of the wheels, seen along the axis: x toward
// the other, y along the pitch line, from where they touch.
function sides(w, l, v) {
  const M = [l.a, l.b].map(n => n === 'frame' ? STILL : w.place(v, n)), m = M.map((q, i) => after(q, undo(l.M[i]))), s = w.mesh(l, v).s.map(q => q - Math.round(q)), F = l.form, mod = F.module;
  // The wheel carried by a nut takes the place of contact with it.
  const c0 = l.wheel[0] ? through(m[0], l.wheel[0].O) : null, O = c0 && l.kind === 'rack' ? add(c0, mul(l.d, l.wheel[0].r)) : l.P, flat = p => [dot(sub(p, O), l.d), dot(sub(p, O), l.t)];
  return [0, 1].map(i => {
    const W = l.wheel[i], sg = i ? -1 : 1;
    if (!W) {
      const y0 = l.bar.worm ? s[i] * l.pitch : s[i] * l.pitch, f = rackFlank(F, 24), x0 = l.bar.worm ? 0 : flat(through(m[i], l.bar.P))[0];
      return {pts: [-1, 0, 1].flatMap(k => f.flatMap(([h, b]) => [[x0 + sg * h, y0 + k * l.pitch - b], [x0 + sg * h, y0 + k * l.pitch + b]])),
        deep: ([x, y]) => { const h = (x - x0) * sg, o = y - y0, e = Math.abs(o - l.pitch * Math.round(o / l.pitch)), H = Math.max(h, f[0][0]); if (h > ADDENDUM * mod) return null; const b = half(f, H); return h < f[0][0] ? f[0][0] - h : Math.min(b - e, ADDENDUM * mod - h); }};
    }
    // A bevel wheel is judged on its back cone, laid flat.
    const k = W.cone !== undefined ? 1 / Math.cos(W.cone) : 1, R = W.r * k, z = W.z * k, inn = W.inside, f = flank(z, {...F, inside: inn}, 24), dir = inn ? 1 : sg, C = W.cone !== undefined ? [-dir * R, 0] : flat(through(m[i], W.O)), side = l.type === 'internal' ? 1 : dir;
    const a0 = s[i] * TAU / z + (inn ? Math.PI / z : 0), at = (r, a) => [C[0] + side * r * Math.cos(a), C[1] + r * Math.sin(a)], lo = f[0][0], hi = f.at(-1)[0], step = TAU / z;
    return {pts: [-2, -1, 0, 1, 2].flatMap(n => f.flatMap(([r, b]) => [at(r, a0 + n * step - b), at(r, a0 + n * step + b)])),
      deep: ([x, y]) => {
        const X = (x - C[0]) * side, Y = y - C[1], r = Math.hypot(X, Y), o = Math.atan2(Y, X) - a0, e = Math.abs(o - step * Math.round(o / step));
        if (inn) { if (r < lo) return null; const b = half(f, Math.min(r, hi)); return r > hi ? r - hi : Math.min((e - b) * r, r - lo); }
        if (r > hi) return null; const b = half(f, Math.max(r, lo)); return r < lo ? lo - r : Math.min((b - e) * r, hi - r);
      }};
  });
}
const half = (f, r) => { let i = 0; while (i < f.length - 2 && f[i + 1][0] < r) i++; const [r0, a0] = f[i], [r1, a1] = f[i + 1]; return a0 + (a1 - a0) * Math.max(0, Math.min(1, (r - r0) / (r1 - r0))); };

// How deep the teeth of a pair cut into each other here, and how near they
// come: the space left between the flanks that are nearest.
export function bite(w, l, v) {
  const [A, B] = sides(w, l, v); let deep = -Infinity;
  for (const [P, Q] of [[A, B], [B, A]]) for (const p of P.pts) { const d = Q.deep(p); if (d !== null && d > deep) deep = d; }
  return {cut: Math.max(0, deep), gap: Math.max(0, -deep)};
}

export function check(w, {mesh, steps = 33, fine = 97} = {}) {
  const out = [], say = (ok, what, says) => out.push({ok, what, says}), S = w.spec, main = w.drives.main;
  const states = (d, n) => Array.from({length: n}, (_, i) => { const x = d.from + (d.to - d.from) * i / (n - 1), v = w.at(x, {drive: d.name}); return {x, v}; });

  // --- pairs at rest: pitch and centres
  for (const l of w.links) {
    if (l.right !== undefined) { const e = l.apart - l.right; say(Math.abs(e) <= TOLERANCE.apart * l.module, `${l.name}: distance of the centres`, `${mm(l.apart)}, ${JSON.stringify(l.teeth)} teeth of ${(l.pitch * 1000).toFixed(2)} mm pitch ask for ${mm(l.right)}`); }
    if (l.miss !== undefined) say(l.miss <= TOLERANCE.apart * l.module, `${l.name}: axes meet`, `they pass each other by ${mm(l.miss)}`);
    if (l.clash) say(false, `${l.name}: tooth to gap`, `the train closes on itself, and here tooth stands to tooth by ${l.clash.toFixed(2)} of a pitch`);
  }
  // --- the same pair, all the way
  const moved = new Set();
  for (const d of Object.values(w.drives)) {
    let all; try { all = states(d, fine); } catch (e) { say(false, `drive ${d.name}`, e.message); continue; }
    for (const n of w.names) if (all.some(({v}) => Math.abs(v[n] - all[0].v[n]) > 1e-7) || n in d.set || ['rod', 'hang'].includes(w.parts[n].how)) moved.add(n); // a rod goes with its pins, a plate with its rods
    for (const n of w.names) if (w.parts[n].how === 'hang') for (const {o, a, b, long} of w.parts[n].by) { let e = 0; for (const {v} of all) e = Math.max(e, Math.abs(len(sub(o === 'frame' ? a : through(w.place(v, o), a), through(w.place(v, n), b))) - long)); say(e < 1e-9, `${n}: its rod from ${o} keeps its length (drive ${d.name})`, `off by ${mm(e)} at most`); }
    for (const l of w.links) {
      if (l.P && !d.without.includes(l.name) && !(l.when && !d.order.some(o => o.l === l))) {
        let cut = 0, gap = 0, where = 0, lost = null, pitch = 0; const drawn = [w.drawn?.[l.name + '/0'], w.drawn?.[l.name + '/1']];
        for (const {x, v} of all) {
          const b = bite(w, l, v); if (b.cut > cut) { cut = b.cut; where = x; } gap = Math.max(gap, b.gap); pitch = Math.max(pitch, Math.abs(w.mesh(l, v).off));
          // Is there still toothed rim on both sides where they touch?
          if (l.kind === 'rack' && l.bar && drawn[1]) { const c = through(w.place(v, l.a), l.wheel[0].O), y = dot(sub(add(c, mul(l.d, l.wheel[0].r)), l.b === 'frame' ? l.bar.P : through(w.place(v, l.b), l.bar.P)), l.t); if (y < drawn[1][0] || y > drawn[1][1]) lost ??= `rack ends at ${mm(drawn[1][y < 0 ? 0 : 1])}, needed at ${mm(y)}, drive at ${x.toFixed(2)}`; }
          if (l.kind === 'rack' && drawn[0] && drawn[0][1] - drawn[0][0] < 359) { const D = l.d, q = along(undo(w.place(v, l.a)), D), a = Math.atan2(dot(q, cross(l.wheel[0].axis, D)), dot(q, D)) * 360 / TAU; if (a < drawn[0][0] || a > drawn[0][1]) lost ??= `the teeth of ${l.a} end at ${drawn[0].join(' and ')} degrees, needed at ${a.toFixed(1)}`; }
        }
        const allow = TOLERANCE.cut * l.module, near = (l.form.play / 2 + .06) * l.module;
        say(cut <= allow, `${l.name}: teeth do not cut (drive ${d.name}, ${fine} positions)`, cut <= allow ? `deepest ${mm(cut)}, allowed ${mm(allow)}` : `they cut ${mm(cut)} at ${where.toFixed(2)}, allowed ${mm(allow)}`);
        say(gap <= near, `${l.name}: teeth in contact (drive ${d.name})`, `never more than ${mm(gap)} apart, play allows ${mm(near)}; tooth off the gap by ${pitch.toFixed(4)} of a pitch at most`);
        if (drawn[0] || drawn[1]) say(!lost, `${l.name}: never runs off its teeth (drive ${d.name})`, lost ?? 'teeth on both sides at every position');
      }
      if (l.kind === 'rod') { let e = 0; for (const {v} of all) { const p = [l.a, l.b].map((n, i) => through(w.place(v, n), l.pins[i])); e = Math.max(e, Math.abs(len(sub(p[0], p[1])) - l.long)); } say(e < 1e-6, `${l.name}: the rod keeps its length (drive ${d.name})`, `off by ${mm(e)} at most`); }
    }
    for (const n of w.names) { const p = w.parts[n]; if (!p.limits) continue; const r = all.map(({v}) => w.reading(v, n)), lo = Math.min(...r), hi = Math.max(...r); say(lo >= Math.min(...p.limits) - 1e-4 && hi <= Math.max(...p.limits) + 1e-4, `${n}: within its stops (drive ${d.name})`, `${lo.toFixed(3)} to ${hi.toFixed(3)}, stops ${p.limits.join(' and ')}`); }
  }
  for (const n of w.names) say(moved.has(n) || !!S.parts[n].still, `${n}: is driven`, moved.has(n) ? 'by the drive or what follows it' : 'nothing moves it: it hangs on no link and rides on nothing that moves. If that is right, say still: <why>');

  // --- against the evidence
  // Each part is judged in the drive that moves it: the main one if it can.
  const A = w.at(main.from), B = w.at(main.to), run = Object.values(w.drives).map(d => { try { return {A: w.at(d.from, {drive: d.name}), B: w.at(d.to, {drive: d.name})}; } catch { return {A, B}; } });
  for (const [n, [a, b, tol]] of Object.entries(S.ends ?? {})) { const {A, B} = run.find(r => Math.abs(r.A[n] - r.B[n]) > 1e-7) ?? run[0], p = w.parts[n], ra = w.reading(A, n), rb = w.reading(B, n), t = tol ?? (p.how === 'turn' ? 1 : .02); say(Math.abs(ra - a) <= t && Math.abs(rb - b) <= t, `${n}: ends as the evidence says`, `${ra.toFixed(3)} to ${rb.toFixed(3)}, evidence ${a} to ${b}, within ${t}`); }
  for (const [n, [k, tol = k * .01]] of Object.entries(S.turns ?? {})) { const t = Math.abs(B[n] - A[n]) / TAU; say(Math.abs(t - k) <= tol, `${n}: number of turns`, `${t.toFixed(3)} by the train, known ${k}, within ${tol.toFixed(3)}`); }

  if (mesh) for (const r of crossings(w, mesh, Object.values(w.drives).flatMap(d => { try { return states(d, steps).map(s => ({...s, d: d.name})); } catch { return []; } }))) say(r.ok, r.what, r.says);
  return out;
}

// --- everything against everything -------------------------------------------------
// Triangles that cross. Where parts are meant to run in one another the maker
// says so: touch: [[part, part or 'frame', why, {at, r}], ...]; crossings
// farther than r from that point still count. Meshing teeth and threads are
// left out within their own depth: they are measured above, and better.
function tree(tris) {
  const nodes = [], build = list => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of list) for (let k = 0; k < 9; k++) { const c = k % 3, v = tris[t][k]; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; }
    const me = nodes.push({lo, hi, a: -1, b: -1, list: null}) - 1; if (list.length <= 6) { nodes[me].list = list; return me; }
    const s = hi.map((v, k) => v - lo[k]), c = s.indexOf(Math.max(...s)), by = [...list].sort((p, q) => tris[p][c] + tris[p][c + 3] + tris[p][c + 6] - tris[q][c] - tris[q][c + 3] - tris[q][c + 6]), h = by.length >> 1;
    nodes[me].a = build(by.slice(0, h)); nodes[me].b = build(by.slice(h)); return me;
  };
  if (tris.length) build(tris.map((_, i) => i)); return {nodes, tris};
}
const EPS = 1e-4; // a tenth of a millimetre: faces that only touch do not cross
function pierce(a, b, put) { // edges of a through triangle b
  // Written out in plain numbers: it is asked millions of times.
  const px = b[0], py = b[1], pz = b[2], ux = b[3] - px, uy = b[4] - py, uz = b[5] - pz, vx = b[6] - px, vy = b[7] - py, vz = b[8] - pz;
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l < 1e-12) return; nx /= l; ny /= l; nz /= l;
  const e = nx * px + ny * py + nz * pz, d0 = a[0] * nx + a[1] * ny + a[2] * nz - e, d1 = a[3] * nx + a[4] * ny + a[5] * nz - e, d2 = a[6] * nx + a[7] * ny + a[8] * nz - e;
  if (d0 > -EPS && d1 > -EPS && d2 > -EPS || d0 < EPS && d1 < EPS && d2 < EPS) return;
  for (let k = 0; k < 3; k++) {
    const i = k * 3, j = (k + 1) % 3 * 3, p = k === 0 ? d0 : k === 1 ? d1 : d2, q = k === 0 ? d1 : k === 1 ? d2 : d0;
    if (!(p > EPS && q < -EPS || p < -EPS && q > EPS)) continue;
    const t = p / (p - q), x = a[i] + (a[j] - a[i]) * t, y = a[i + 1] + (a[j + 1] - a[i + 1]) * t, z = a[i + 2] + (a[j + 2] - a[i + 2]) * t, rx = x - px, ry = y - py, rz = z - pz;
    const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, ru = rx * ux + ry * uy + rz * uz, rv = rx * vx + ry * vy + rz * vz, D = uu * vv - uv * uv, s = (vv * ru - uv * rv) / D, w = (uu * rv - uv * ru) / D;
    if (s > 1e-3 && w > 1e-3 && s + w < 1 - 1e-3) put([x, y, z], Math.min(Math.abs(p), Math.abs(q)));
  }
}
const MANY = 60; // so many places of one crossing are enough to say so
export function crossings(w, mesh, states) {
  const N = w.names.length, bag = Array.from({length: N + 1}, () => []); for (let i = 0; i < mesh.idx.length; i += 3) { const t = [0, 1, 2].flatMap(k => { const v = mesh.idx[i + k] * 3; return [mesh.pos[v], mesh.pos[v + 1], mesh.pos[v + 2]]; }); bag[mesh.leaf[mesh.idx[i]] ?? 0].push(t); }
  const T = bag.map(tree), name = i => i ? w.names[i - 1] : 'frame', out = [], touch = (w.spec.touch ?? []).map(([a, b, why, o]) => ({key: [a, b].sort().join('|'), why, ...o}));
  for (const [a, b, why] of w.spec.touch ?? []) if (!why) out.push({ok: false, what: `${a} against ${b}`, says: 'touch without a reason'});
  const found = new Map(), soft = w.names.filter(n => w.parts[n].how === 'stretch'), tried = new Map();
  for (const {x, v, d} of states) {
    const P = w.pose(v), at = i => i ? P[name(i)] : STILL;
    for (let a = 0; a <= N; a++) for (let b = a + 1; b <= N; b++) {
      if (!T[a].nodes.length || !T[b].nodes.length) continue;
      const [i, j] = bag[a].length < bag[b].length ? [a, b] : [b, a]; // the small one is brought to the large one
      if (w.parts[name(i)]?.how === 'stretch' || w.parts[name(j)]?.how === 'stretch') continue; // rope lies on what it runs over
      const m = after(undo(at(j)), at(i)), back = at(j), key = [name(a), name(b)].sort().join('|'), pairs = w.links.filter(l => [l.a, l.b].sort().join('|') === key), rules = touch.filter(t => t.key === key);
      if (rules.some(r => !r.at)) continue; // let pass anywhere
      // Two that stand to each other as before need not be asked again.
      const stand = [m.X, m.Y, m.Z, m.o].flat().map(q => q.toFixed(6)).join(), had = tried.get(key) ?? new Set(); if (had.has(stand)) continue; had.add(stand); tried.set(key, had); let hits = 0;
      const own = pairs.map(l => { if (l.P) { const c = l.wheel[0] && l.kind === 'rack' ? add(through(w.place(v, l.a), l.wheel[0].O), mul(l.d, l.wheel[0].r)) : l.P; return p => { const q = sub(p, c), M = l.module; return Math.abs(dot(q, l.d)) < (l.type === 'bevel' ? 3 : 1.6) * M + (l.bar?.worm ? l.radius : 0) && Math.abs(dot(q, l.t)) < 4 * l.pitch; }; } if (l.kind === 'screw') { const A = w.parts[l.a]; return p => { const q = sub(p, A.at); return len(sub(q, mul(A.axis, dot(q, A.axis)))) < (l.radius ?? l.lead * 3); }; } return () => false; });
      const seen = new Map(), corner = t => t.map((_, k) => 0) && [0, 3, 6].flatMap(k => through(m, [t[k], t[k + 1], t[k + 2]]));
      const box = n => { const c = n.lo.map((l, k) => (l + n.hi[k]) / 2), h = n.lo.map((l, k) => (n.hi[k] - l) / 2), q = through(m, c), r = [0, 1, 2].map(k => Math.abs(m.X[k]) * h[0] + Math.abs(m.Y[k]) * h[1] + Math.abs(m.Z[k]) * h[2]); return [q.map((s, k) => s - r[k]), q.map((s, k) => s + r[k])]; };
      const walk = (p, q) => {
        if (hits > MANY) return;
        const A = T[i].nodes[p], B = T[j].nodes[q], [lo, hi] = A.box === undefined || A.for !== m ? (A.for = m, A.box = box(A)) : A.box; for (let k = 0; k < 3; k++) if (lo[k] > B.hi[k] || hi[k] < B.lo[k]) return;
        if (A.list && B.list) { for (const s of A.list) { let t = seen.get(s); if (!t) seen.set(s, t = corner(T[i].tris[s])); for (const o of B.list) { const u = T[j].tris[o], put = (c, deep) => { const g = through(back, c); if (own.some(f => f(g)) || rules.some(r => !r.at || len(sub(g, r.on ? through(P[r.on], r.at) : r.at)) < (r.r ?? .05))) return; const f = found.get(key) ?? {n: 0, deep: 0, at: g, x, d, all: new Set()}; f.n++; hits++; f.all.add(d + x); if (deep > f.deep) Object.assign(f, {deep, at: g, x, d}); found.set(key, f); }; pierce(t, u, put); pierce(u, t, put); } } return; }
        if (B.list || !A.list && T[i].nodes[p].hi[0] - A.lo[0] + A.hi[1] - A.lo[1] + A.hi[2] - A.lo[2] > B.hi[0] - B.lo[0] + B.hi[1] - B.lo[1] + B.hi[2] - B.lo[2]) { walk(A.a, q); walk(A.b, q); } else { walk(p, B.a); walk(p, B.b); }
      };
      walk(0, 0);
    }
  }
  for (const [key, f] of found) out.push({ok: false, what: `${key.replace('|', ' against ')}: do not pass through each other`, says: `they cross at ${f.all.size} of ${states.length} positions, worst at ${f.x.toFixed(2)} of drive ${f.d}, near ${f.at.map(v => v.toFixed(3)).join(', ')}, by ${mm(f.deep)} or more. If one runs in the other there: touch: ['${key.split('|').join("', '")}', <why>, {at: [...], r: ...}]`});
  const free = [...touch.map(t => `${t.key.replace('|', ' in ')}${t.at ? ' at one place' : ' ANYWHERE'}, ${t.why}`), ...soft.map(n => `${n}, which stretches, is NOT CHECKED`)];
  if (!found.size) out.push({ok: true, what: `nothing passes through anything (${states.length} positions, ${mesh.idx.length / 3} triangles)`, says: free.length ? 'let pass: ' + free.join('; ') : 'no exceptions'});
  else if (free.length) out.push({ok: true, what: 'not looked at', says: free.join('; ')});
  return out;
}
void DEDENDUM;
