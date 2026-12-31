// The painted wooden casing in which cables lie where they are in sight in a finished place: one form for every trade.
//
//   split(pieces)           [{id, line, size}] -> {bare, cased}: each cut where the finish of the place changes (finished.mjs)
//   casings(cased, o)       -> [box]; cables side by side share one casing
//   drawCasing(g, box, o)   draws one, with its lid and, at each beam, its clip
//
// piece   {id, line: [[x, y, z] ..], size}: the bent line of the cable, or a leg of it. `size` is its diameter, or
//         [high, wide] for lead and return one over the other. Anything else in it is kept in `bare` and `cased`.
// o       material   what it is painted or grained as: 'firstCeiling' (default), the white of the cased beams on which it
//                    lies; on oak or mahogany the material of that wall
//         round      wood round the cables, .010
//         lid        thickness of the lid, .006; it stands .003 over each side. 0: none
//         clip       breadth of the clips, .022; 0: none
//
// Each end is closed. Along the ship it lies under the cases of the beams and is fixed at each. In the bay between two
// beams it goes up to the panel, on a flat ceiling to the plaster. A cable that hangs more than .18 below has it only round itself.
//
// Known: wood casing, grooved, for wires (crew/briefs/electrical.md, 7) and a flat boxed casing under the ceiling
// close to the wall in the working passage of Olympic (H1598). Inferred: that a panelled passage or hall had it too,
// that neighbours shared one, its sizes, the lid and the clips.
import {above, deckZ, headAt, stripsAt} from './plan.mjs';
import {CASE, GROUND, footOver, over} from './overhead.mjs';
import {placeOver, showsAt} from './bare-steel.mjs';
import {finishedAt} from './finished.mjs';

export const CASING = {evidence: 'H1598, Olympic, working passage: a flat boxed casing under the ceiling, close to the wall; wood casing for wires: crew/briefs/electrical.md, 7', status: 'inferred', material: 'firstCeiling', note: 'That cables in finished passages and halls lay in a painted casing is inferred, and so are its sizes.'};
const DECKS = ['boat', 'A', 'B', 'C', 'D', 'E', 'F', 'G'], hyp = Math.hypot, sub = (a, b) => a.map((v, k) => v - b[k]), O = {round: .010, lid: .006, clip: .022, material: CASING.material};
export const deckOf = p => DECKS.find(d => stripsAt(d, p[0]).length && deckZ(d, p[0]) < p[2] - .3);
const fine = p => { const d = deckOf(p); return !!d && finishedAt(d, p[0], p[1]); };

export function split(pieces) {
  const bare = [], cased = [];
  for (const e of pieces) {
    // Points every .05 m at most; then the stretches of one finish. Less than .3 m of bare cable between two casings is no place of its own.
    const P = [e.line[0]], F = []; for (let i = 1; i < e.line.length; i++) { const a = e.line[i - 1], v = sub(e.line[i], a), n = Math.max(1, Math.ceil(hyp(...v) / .05)); for (let k = 1; k <= n; k++) { P.push(k === n ? e.line[i] : a.map((q, j) => q + v[j] * k / n)); F.push({f: fine(a.map((q, j) => q + v[j] * (k - .5) / n)), l: hyp(...v) / n, corner: k === n}); } }
    const cuts = []; F.forEach((q, i) => { const last = cuts.at(-1); if (last?.f === q.f) { last.b = i + 1; last.l += q.l; } else cuts.push({f: q.f, a: i, b: i + 1, l: q.l}); });
    if (cuts.length > 1) for (const c of cuts) if (!c.f && c.l < .3) c.f = true;
    const joined = []; for (const c of cuts) { const last = joined.at(-1); if (last?.f === c.f) last.b = c.b; else joined.push({...c}); }
    for (const c of joined) { const line = [P[c.a]]; for (let i = c.a; i < c.b; i++) if (F[i].corner || i === c.b - 1) line.push(P[i + 1]); (c.f ? cased : bare).push({...e, d: deckOf(line[line.length >> 1]), line}); }
  }
  return {bare, cased};
}

// How high the casing of a cable whose top is at z reaches there.
function topAt(d, x, y, z, round) {
  const foot = deckZ(d, x) + footOver(d, x), kind = showsAt(d, placeOver(d, x, y), x, y), under = kind === 'flat' ? foot - GROUND : kind === 'cased' ? foot - CASE + .004 : foot + .002;
  if (z < under + .012) return under - z > .18 ? z + round : Math.max(under, z + .002);
  if (kind === 'flat') return z + .002; // over the lining, unseen
  return Math.max(z + .002, kind === 'cased' ? deckZ(above(d), x) - .17 : headAt(d, x));
}
export function casings(cased, o = {}) {
  const {round} = {...O, ...o}, out = [], level = []; // level: {d, k: 0 along the ship or 1 across, v: its line, u0, u1, z0, z1, h, w, id}
  const single = (d, id, p, q, w, h) => { const v = sub(q, p), L = hyp(...v); if (L < .004) return; const X = v.map(c => c / L), f = hyp(X[0], X[1]), Y = f > .2 ? [-X[1] / f, X[0] / f, 0] : [0, 1, 0], Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]], e = Math.min(w, h);
    out.push({d, ids: [id], X, Y, Z, o: p, a: [-e, -w, -h], b: [L + e, w, h], clips: []}); };
  for (const {id, d, line, size} of cased) { const [h, w] = [size].flat().length > 1 ? [size[0] / 2, size[1] / 2] : [[size].flat()[0] / 2, [size].flat()[0] / 2];
    for (let i = 1; i < line.length; i++) { const p = line[i - 1], q = line[i], D = [0, 1, 2].map(k => Math.abs(q[k] - p[k])), k = D[0] > D[1] ? 0 : 1, L = D[k];
      if (L > .12 && D[1 - k] < .002 && D[2] < .06 * L) { const [a, b] = p[k] < q[k] ? [p, q] : [q, p]; level.push({d, k, v: p[1 - k], u0: a[k], u1: b[k], z0: a[2], z1: b[2], h, w, id}); } else single(d, id, p, q, w + round, h + round); } }
  // Cables side by side lie in one casing.
  const zOf = (l, u) => l.z0 + (l.z1 - l.z0) * (u - l.u0) / (l.u1 - l.u0 || 1), up = level.map((_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, by = new Map();
  level.forEach((l, i) => { for (let c = Math.floor(l.u0 / 2); c <= Math.floor(l.u1 / 2); c++) { const q = `${l.d}${l.k}/${c}`; (by.get(q) ?? by.set(q, []).get(q)).push(i); } });
  for (const list of by.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = level[list[i]], b = level[list[j]], u0 = Math.max(a.u0, b.u0), u1 = Math.min(a.u1, b.u1); if (u1 - u0 < -.02 || Math.abs(a.v - b.v) > .08 || Math.abs(zOf(a, (u0 + u1) / 2) - zOf(b, (u0 + u1) / 2)) > .11) continue; up[root(list[i])] = root(list[j]); }
  const groups = new Map(); level.forEach((l, i) => { const k = root(i); (groups.get(k) ?? groups.set(k, []).get(k)).push(l); });
  for (const G of groups.values()) { const {d, k} = G[0], U = [...new Set(G.flatMap(l => [l.u0, l.u1]))].sort((a, b) => a - b).filter((u, i, L) => !i || u - L[i - 1] > .01), side = L => [Math.min(...L.map(l => l.v - l.w)) - round, Math.max(...L.map(l => l.v + l.w)) + round], all = side(G), one = all[1] - all[0] < .19;
    const P = (u, v) => k ? [v, u] : [u, v], rows = [];
    for (let i = 1; i < U.length; i++) { const u0 = U[i - 1], u1 = U[i], m = (u0 + u1) / 2, L = G.filter(l => l.u0 < m && l.u1 > m); if (!L.length) continue; const s = one ? all : side(L), low = u => Math.min(...L.map(l => zOf(l, u) - l.h)) - round, top = u => Math.max(...L.map(l => topAt(d, ...P(u, l.v), zOf(l, u) + l.h, round)));
      rows.push({u0, u1, s, v: (s[0] + s[1]) / 2, L, b0: low(u0), b1: low(u1), t0: top(u0), t1: top(u1)}); }
    rows.forEach((q, i) => { const o = [...P(q.u0, q.v), q.b0], v = sub([...P(q.u1, q.v), q.b1], o), len = hyp(...v), X = v.map(c => c / len), Y = k ? [-1, 0, 0] : [0, 1, 0], Z = k ? [0, -X[2], X[1]] : [-X[2], 0, X[0]], w = (q.s[1] - q.s[0]) / 2, first = !rows[i - 1] || rows[i - 1].u1 < q.u0 - .02, last = !rows[i + 1] || rows[i + 1].u0 > q.u1 + .02;
      const clips = k ? [] : over(d, q.u0, q.u1).beams.filter(b => q.v > b.y0 && q.v < b.y1).map(b => (b.x - q.u0) * len / (q.u1 - q.u0));
      out.push({d, ids: [...new Set(q.L.map(l => l.id))], X, Y, Z, o, a: [first ? -round : 0, -w, 0], b: [len + (last ? round : 0), w, Math.max(q.t0 - q.b0, q.t1 - q.b1)], clips}); }); }
  return out;
}
export function drawCasing(g, {X, Y, Z, o: at, a, b, clips}, o = {}) {
  const {lid, clip, material} = {...O, ...o}, far = {step: 1.2}; g.mat(material);
  g.at({X, Y, Z, o: at, flip: false}, () => { g.box([a[0], a[1], a[2] + lid], b, far); if (lid) g.box([a[0], a[1] - .003, a[2]], [b[0], b[1] + .003, a[2] + lid], far);
    if (clip) for (const u of clips) g.box([Math.max(a[0], u - clip / 2), a[1] - .005, a[2] - .002], [Math.min(b[0], u + clip / 2), b[1] + .005, b[2]]); });
}
