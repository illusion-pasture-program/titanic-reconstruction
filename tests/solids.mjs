// All that is solid in a ship put together, as triangles to be asked for by place. Nothing is left out;
// what is set down is carried to its place only when somebody asks near it.
//
// The tests of masts and cranes held every triangle as an object of its own. When the bulkheads
// got the heads of their rivets (plate-work.mjs, `plate/heads-*`) that was 14 million of
// them, more than 9 GB for a ship of 1.3, and both tests died before their first question.
//
//   const {near, hits} = solids(ship, {name: o => ..., skip: id => ...})
//   near(lo, hi)   [{id, t: [a, b, c], lo, hi}] every triangle whose box meets that box
//   hits(a, b)     [{id, t}] where the piece a-b goes through one, t from 0 to 1 along it, in order
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function through(a, b, [p, q, r]) {
  const d = sub(b, a), e1 = sub(q, p), e2 = sub(r, p), h = cross(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-12) return null;
  const s = sub(a, p), u = dot(s, h) / det; if (u < 0 || u > 1) return null; const w = cross(s, e1), v = dot(d, w) / det; if (v < 0 || u + v > 1) return null; const t = dot(e2, w) / det; return t >= 0 && t <= 1 ? t : null;
}

export function solids(ship, {name = o => o.kind, skip = () => false} = {}) {
  const key = (x, y) => (x + 500) * 1000 + y + 500, cells = new Map(), put = (x0, x1, y0, y1, what, v) => { for (let x = Math.floor(x0); x <= x1; x++) for (let y = Math.floor(y0); y <= y1; y++) { const k = key(x, y); let c = cells.get(k); if (!c) cells.set(k, c = {tris: [], things: []}); c[what].push(v); } };
  // The parts, by whole metres on the plan: the number of each triangle, no more.
  const own = ship.parts.map(p => skip(p.id)), {pos, idx, vpart} = ship;
  for (const p of ship.parts) if (!own[p.index]) for (let i = p.from; i < p.to; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]; put(Math.min(pos[a], pos[b], pos[c]), Math.max(pos[a], pos[b], pos[c]), Math.min(pos[a + 1], pos[b + 1], pos[c + 1]), Math.max(pos[a + 1], pos[b + 1], pos[c + 1]), 'tris', i); }
  // What is set down: the box of each in its place, from its own corners.
  const K = ship.kinds, forms = new Map(), form = kind => {
    if (!forms.has(kind)) { const k = K.byId.get('kind/' + kind), out = k ? new Float64Array((k.to - k.from) * 3) : null; if (k) for (let i = k.from, n = 0; i < k.to; i++) for (let j = 0; j < 3; j++) out[n++] = K.pos[K.idx[i] * 3 + j]; forms.set(kind, out); }
    return forms.get(kind);
  };
  const carry = o => { const f = form(o.kind), out = new Float64Array(f.length), c = Math.cos(o.turn), s = Math.sin(o.turn), e = o.scale; for (let i = 0; i < f.length; i += 3) { const x = f[i] * e[0], y = f[i + 1] * e[1]; out[i] = o.p[0] + x * c - y * s; out[i + 1] = o.p[1] + x * s + y * c; out[i + 2] = o.p[2] + f[i + 2] * e[2]; } return out; };
  const things = [];
  for (const o of ship.placed) {
    if (!form(o.kind)?.length) continue; const P = carry(o), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < lo[k]) lo[k] = P[i]; if (P[i] > hi[k]) hi[k] = P[i]; }
    things.push({o, id: name(o), lo, hi, at: null}); put(lo[0], hi[0], lo[1], hi[1], 'things', things.length - 1);
  }
  const apart = (l, h, lo, hi) => l[0] > hi[0] || h[0] < lo[0] || l[1] > hi[1] || h[1] < lo[1] || l[2] > hi[2] || h[2] < lo[2];
  // One that was asked near is carried once, and its triangles sorted by metres too: a crane is asked at every edge.
  const carried = new Map(), bring = q => {
    const P = q.at = carry(q.o);
    for (let i = 0; i < P.length; i += 9) { const s = {id: q.id, t: [[P[i], P[i + 1], P[i + 2]], [P[i + 3], P[i + 4], P[i + 5]], [P[i + 6], P[i + 7], P[i + 8]]]}; s.lo = [0, 1, 2].map(k => Math.min(P[i + k], P[i + 3 + k], P[i + 6 + k])); s.hi = [0, 1, 2].map(k => Math.max(P[i + k], P[i + 3 + k], P[i + 6 + k])); for (let x = Math.floor(s.lo[0]); x <= s.hi[0]; x++) for (let y = Math.floor(s.lo[1]); y <= s.hi[1]; y++) { const k = key(x, y), c = carried.get(k); if (c) c.push(s); else carried.set(k, [s]); } }
  };
  const near = (lo, hi) => {
    const out = [], tris = new Set(), some = new Set(), K = []; for (let x = Math.floor(lo[0]); x <= hi[0]; x++) for (let y = Math.floor(lo[1]); y <= hi[1]; y++) K.push(key(x, y));
    for (const k of K) { const c = cells.get(k); if (!c) continue; for (const n of c.things) { const q = things[n]; if (!q.at && !apart(q.lo, q.hi, lo, hi)) bring(q); } }
    for (const k of K) {
      for (const i of cells.get(k)?.tris ?? []) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3; let off = false; for (let j = 0; j < 3 && !off; j++) { const u = pos[a + j], v = pos[b + j], w = pos[c + j]; off = u > hi[j] && v > hi[j] && w > hi[j] || u < lo[j] && v < lo[j] && w < lo[j]; } if (!off) tris.add(i); }
      for (const s of carried.get(k) ?? []) if (!apart(s.lo, s.hi, lo, hi)) some.add(s);
    }
    for (const i of tris) { const t = [0, 1, 2].map(k => { const v = idx[i + k] * 3; return [pos[v], pos[v + 1], pos[v + 2]]; }); out.push({id: ship.parts[vpart[idx[i]]].id, t, lo: [0, 1, 2].map(k => Math.min(t[0][k], t[1][k], t[2][k])), hi: [0, 1, 2].map(k => Math.max(t[0][k], t[1][k], t[2][k]))}); }
    out.push(...some); return out;
  };
  const hits = (a, b) => near(a.map((v, i) => Math.min(v, b[i])), a.map((v, i) => Math.max(v, b[i]))).flatMap(s => { const t = through(a, b, s.t); return t === null ? [] : [{id: s.id, t}]; }).sort((m, n) => m.t - n.t);
  return {near, hits};
}
