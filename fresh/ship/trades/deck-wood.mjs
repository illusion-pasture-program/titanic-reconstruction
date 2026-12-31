// The wood under foot on the open decks: planks one by one, margin planks along
// houses, hatches and sides, and the waterways. Boat deck, A, B, the wells of C,
// poop, forecastle, and the raised roofs of lounge and smoking room.
//
// The owners of those decks (hull, front, upper) go on drawing their sheets, UNDER
// lower and in `deckUnder`: they say where wood lies, and close the cracks. This
// module reads those triangles, so wood can neither overlap a floor nor leave a gap.
//
// What the photographs give, through their cameras (crew/tools/deck-wood-flat.py):
//   pitch .134 +-.001, a seam near the middle line           st0399, Titanic, A
//   round a raised roof .17 to .20 wide, corners round        st0393, Titanic; Rau, Olympic
//   along the gymnasium .60 wide, from x 144 to the door,
//   and hardly sunk: its floor .01 to .02 down                st0400, Titanic
//   margin plank .20 along the officers' house, no waterway   st0286, st0403, Titanic
//   margin plank .26 round a raised roof, corners cut off     Rau, Olympic
//   black along the bulwark of A from .22 to .3 inboard       st0399, Titanic; Fig. 14
//   butts few and faint; on one frame every ninth plank       Rau, Olympic
// Inferred: that butts lie on frames, planks 12 frame spaces long (11 m: yellow pine
// of 36 ft, board #894), the waterways of B, wells, poop and forecastle, all depths but
// those above, and that houses without a photograph have a margin plank as the officers'.
import {plan, deckZ, rooms, roomOf} from '../plan.mjs';
import {foreTop} from '../front.mjs';
import {A_FORE} from '../side.mjs';
import {FRAMES} from '../steel.mjs';
import {WELLS, PORCH, RECESS} from '../air.mjs';
import {PLANK, TILE, ALONG, TONES} from '../palette/deck-wood.mjs';

export {PLANK};
export const UNDER = .05, SEAM = .005, PLATE = .049;
export const WATER = {roof: {wide: .20, deep: .04}, gym: {wide: .60, deep: .015, from: 144, to: 151.35}, side: {boat: .25, A: .22, B: .30, C: .30, deep: .015}};
export const MARGIN = {house: .20, roof: .26, hatch: .133, side: .17};
// Butts: nine planks one after another start their lengths at these frames of twelve.
export const LONG = 12, SHIFT = [0, 5, 11, 4, 9, 3, 8, 1, 7];

const hash = (a, b = 0, c = 0) => { let h = Math.imul(a + 7919, 374761393) ^ Math.imul(b + 104729, 668265263) ^ Math.imul(c + 1299709, 2147483647 - 60); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const area = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const box = r => [Math.min(...r.map(p => p[0])), Math.max(...r.map(p => p[0])), Math.min(...r.map(p => p[1])), Math.max(...r.map(p => p[1]))];
const rect = (a, b, lo, hi) => [[a, lo], [b, lo], [b, hi], [a, hi]];

// A ring moved out by r, round at its corners in `n` steps. Loops that fall inside
// themselves turn the other way, and `within` does not count those.
export function grow(ring, r, n = 5) {
  const P = (area(ring) < 0 ? [...ring].reverse() : ring).filter((p, i, l) => { const q = l[(i + 1) % l.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-4; }), out = [];
  P.forEach((p, i) => {
    const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], n1 = Math.atan2(-(p[0] - a[0]), p[1] - a[1]), n2 = Math.atan2(-(b[0] - p[0]), b[1] - p[1]);
    let t = n2 - n1; while (t > Math.PI) t -= 2 * Math.PI; while (t < -Math.PI) t += 2 * Math.PI;
    if (t < .02) { const m = n1 + t / 2, l = r / Math.max(.3, Math.cos(t / 2)); out.push([p[0] + l * Math.cos(m), p[1] + l * Math.sin(m)]); return; }
    // Outside the arc, so that no corner comes nearer than r.
    const k = Math.max(1, Math.round(n * t / (Math.PI / 2))), l = r / Math.cos(t / k / 2);
    for (let j = 0; j < k; j++) { const m = n1 + t * (j + .5) / k; out.push([p[0] + l * Math.cos(m), p[1] + l * Math.sin(m)]); }
  });
  return out;
}
// Winding of a ring round a point, counted where a line along x meets it.
export function within(ring, x, y) {
  let w = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const p = ring[j], q = ring[i]; if ((p[1] > y) !== (q[1] > y) && x < p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1])) w += q[1] > p[1] ? 1 : -1; }
  return w > 0;
}

// The outline of the wood in a part: sides of its triangles that have no neighbour.
export function outline(s, part, material) {
  const seen = new Map(), up = new Map(), out = [], P = s.pos, K = v => Math.round(v * 1e4), key = i => K(P[i * 3]) + ',' + K(P[i * 3 + 1]);
  for (let t = part.from; t < part.to; t += 3) {
    const v = [s.idx[t], s.idx[t + 1], s.idx[t + 2]]; if (s.vmat[v[0]] !== material || s.nrm[v[0] * 3 + 2] < .5) continue;
    for (let i = 0; i < 3; i++) { const a = v[i], b = v[(i + 1) % 3], ka = key(a), kb = key(b); if (ka === kb) continue; if (seen.has(kb + '/' + ka)) seen.delete(kb + '/' + ka); else seen.set(ka + '/' + kb, [a, b]); }
  }
  for (const [a, b] of seen.values()) {
    const p = [P[a * 3], P[a * 3 + 1]], q = [P[b * 3], P[b * 3 + 1]];
    // Columns of a sheet meet with different corners: along one x what goes up and what comes down cancels.
    if (Math.abs(p[0] - q[0]) < 1e-4) { const k = K(p[0]); if (!up.has(k)) up.set(k, []); up.get(k).push([p[1], q[1]]); } else out.push([p, q]);
  }
  for (const [k, l] of up) {
    const ys = [...new Set(l.flat().map(K))].sort((a, b) => a - b); let run = null;
    for (let i = 1; i <= ys.length; i++) {
      const m = i < ys.length ? (ys[i - 1] + ys[i]) / 2e4 : 0, n = i < ys.length ? l.reduce((n, [a, b]) => n + (Math.min(a, b) < m && Math.max(a, b) > m ? Math.sign(b - a) : 0), 0) : 0;
      if (run && run.n !== n) { const p = [k / 1e4, run.a / 1e4], q = [k / 1e4, ys[i - 1] / 1e4]; out.push(run.n > 0 ? [p, q] : [q, p]); run = null; }
      if (n && !run) run = {n, a: ys[i - 1]};
    }
  }
  return out;
}
const has = (edges, x, y) => { let q = false; for (const [a, b] of edges) if ((a[1] > y) !== (b[1] > y) && x < a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])) q = !q; return q; };

// What lies at a point: '' no deck, 'water', 'margin', 'grey', 'seam' or 'wood'.
export function field(edges, bands) {
  const B = bands.map(b => ({...b, box: box(b.ring)})), L = [];
  for (const [p, q] of edges) L.push({p, q});
  for (const b of B) b.ring.forEach((p, i) => L.push({p, q: b.ring[(i + 1) % b.ring.length], b}));
  for (const e of L) { e.x0 = Math.min(e.p[0], e.q[0]); e.x1 = Math.max(e.p[0], e.q[0]); e.y0 = Math.min(e.p[1], e.q[1]); e.y1 = Math.max(e.p[1], e.q[1]); }
  const RANK = ['water', 'margin', 'grey', 'seam'], at = (x, y) => {
    if (!has(edges, x, y)) return '';
    let best = 9; for (const b of B) { const r = RANK.indexOf(b.is); if (r < best && x > b.box[0] && x < b.box[1] && y > b.box[2] && y < b.box[3] && within(b.ring, x, y)) best = r; }
    return RANK[best] ?? 'wood';
  };
  return {L, B, at};
}

// One cell, cut into pieces with two sides along x. Calls put(kind, y0, y1, [xl0, xl1], [xr0, xr1]).
function cell({at}, near, xa, xb, ya, yb, put) {
  const e = near.filter(e => e.x1 > xa && e.x0 < xb && e.y1 > ya && e.y0 < yb);
  if (!e.length) { const k = at((xa + xb) / 2, (ya + yb) / 2); if (k) put(k, ya, yb, [xa, xa], [xb, xb]); return; }
  const X = (e, y) => e.q[1] === e.p[1] ? e.p[0] : e.p[0] + (e.q[0] - e.p[0]) * (y - e.p[1]) / (e.q[1] - e.p[1]), ys = [ya, yb];
  for (const a of e) {
    ys.push(a.p[1], a.q[1]);
    if (a.p[1] !== a.q[1] && a.p[0] !== a.q[0]) for (const x of [xa, xb]) ys.push(a.p[1] + (x - a.p[0]) * (a.q[1] - a.p[1]) / (a.q[0] - a.p[0]));
    for (const b of e) if (b !== a) { const d1 = [a.q[0] - a.p[0], a.q[1] - a.p[1]], d2 = [b.q[0] - b.p[0], b.q[1] - b.p[1]], d = d1[0] * d2[1] - d1[1] * d2[0]; if (Math.abs(d) < 1e-9) continue; const t = ((b.p[0] - a.p[0]) * d2[1] - (b.p[1] - a.p[1]) * d2[0]) / d, u = ((b.p[0] - a.p[0]) * d1[1] - (b.p[1] - a.p[1]) * d1[0]) / d; if (t > 0 && t < 1 && u > 0 && u < 1) ys.push(a.p[1] + t * d1[1]); }
  }
  // Rows thinner than .2 mm go together, none is left out: along a side in many short pieces, all
  // nearly level, every row of a seam is that thin, and with them the seam was gone (a black slit
  // 1.9 m long on A at x 80, #2409). A piece that ends within its row is not drawn out beyond its end.
  const rows = [], lim = x => Math.min(xb, Math.max(xa, x)), ends = (e, y) => lim(Math.min(e.x1, Math.max(e.x0, X(e, y))));
  for (const y of [...new Set(ys.filter(y => y > ya + 2e-4 && y < yb - 2e-4))].sort((a, b) => a - b)) if (y - (rows.at(-1) ?? ya) >= 2e-4) rows.push(y);
  rows.unshift(ya); rows.push(yb);
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i], m = (a + b) / 2;
    const cut = e.filter(e => (e.p[1] > m) !== (e.q[1] > m)).map(e => ({m: X(e, m), s: [ends(e, a), ends(e, b)]})).filter(c => c.m > xa + 1e-5 && c.m < xb - 1e-5).sort((p, q) => p.m - q.m);
    const all = [{m: xa, s: [xa, xa]}, ...cut, {m: xb, s: [xb, xb]}]; let run = null;
    for (let j = 1; j < all.length; j++) {
      const l = all[j - 1], r = all[j], k = r.m - l.m < 2e-5 ? run?.k ?? null : at((l.m + r.m) / 2, m); if (k === null) continue;
      if (run && run.k === k) { run.r = r; continue; }
      if (run?.k) put(run.k, a, b, run.l.s, run.r.s); run = {k, l, r};
    }
    if (run?.k) put(run.k, a, b, run.l.s, run.r.s);
  }
}

const F = FRAMES.map(f => f.x);
export const frameOf = x => { let i = F.findIndex(f => f > x); if (i < 0) i = F.length; return i - 1; };
// Does plank i of a deck have a butt on frame n?
export const buttAt = (i, n) => (((n - SHIFT[((i % 9) + 9) % 9]) % LONG) + LONG) % LONG === 0;
const lengthOf = (i, n) => Math.floor((n - SHIFT[((i % 9) + 9) % 9]) / LONG);

// Lays a deck. `z(x)` is the walking surface, `depth(x, y)` how far a waterway is sunk
// there, `walk(x, y)` in tones how pale the wood is worn.
export function lay(g, map, {z, depth, walk = () => 0, seed = 0}) {
  const {L, at} = map, R = L.filter(e => !e.b), xs = [Math.min(...R.map(e => e.x0)), Math.max(...R.map(e => e.x1))], ys = [Math.min(...R.map(e => e.y0)), Math.max(...R.map(e => e.y1))];
  const from = Math.floor(ys[0] / PLANK), to = Math.ceil(ys[1] / PLANK), frames = F.map((x, n) => ({x, n})).filter(f => f.x > xs[0] + .02 && f.x < xs[1] - .02), up = [0, 0, 1], n0 = frameOf(xs[0]);
  const quad = (a, b, [l0, l1], [r0, r1], dz, uv) => { const v = [[l0, a], [r0, a], [r1, b], [l1, b]].map(([x, y]) => g.vertex([x, y, z(x) - (typeof dz === 'function' ? dz(x, y) : dz)], up, uv(x, y))); if (r0 - l0 > 1e-6) g.tri(v[0], v[1], v[2]); if (r1 - l1 > 1e-6) g.tri(v[0], v[2], v[3]); };
  for (let i = from; i < to; i++) {
    const ya = i * PLANK, yb = ya + PLANK, group = Math.floor(i / 16), shift = hash(group, seed, 1) * TILE, near = L.filter(e => e.y1 > ya && e.y0 < yb), flat = (x, y) => [x, y];
    const wood = (x, y) => [y, x / ALONG + shift];
    const stops = [{x: xs[0], n: n0}, ...frames.filter(f => f.n % 2 === 0 || buttAt(i, f.n)), {x: xs[1], n: -1}];
    for (let j = 1; j < stops.length; j++) {
      const a = stops[j - 1], b = stops[j], butt = j > 1 && buttAt(i, a.n), n = lengthOf(i, a.n), xa = a.x + (butt ? SEAM / 2 : 0), xb = b.x - (j < stops.length - 1 && buttAt(i, b.n) ? SEAM / 2 : 0);
      const tone = Math.min(TONES.length - 1, Math.max(0, Math.round(3 + (hash(i, n, seed) + hash(i, n, seed + 50) - 1) * 2.3 + walk((a.x + b.x) / 2, (ya + yb) / 2))));
      const put = (k, y0, y1, l, r) => {
        g.mat(k === 'wood' ? 'deckWood' + tone : k === 'water' ? 'deckGutter' : k === 'margin' ? 'deckMargin' : k === 'grey' ? 'deckMarginGrey' : 'deckSeam');
        quad(y0, y1, l, r, k === 'water' ? depth : 0, k === 'wood' ? wood : k === 'margin' || k === 'grey' ? (x, y) => [y, x] : flat);
      };
      cell(map, near, xa, xb, ya, yb, put);
      if (butt) cell(map, near, a.x - SEAM / 2, xa, ya, yb, (k, ...q) => put(k === 'wood' ? 'seam' : k, ...q));
    }
  }
  // The faces of the waterways: the edge of the wood, and the foot of what stands beside.
  const e = .004, OFF = .002, done = new Map();
  for (const {p, q, b} of L) {
    if (b && b.is !== 'water') continue;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1e-3) continue;
    const m = Math.max(1, Math.ceil(l / .12)), nx = (q[1] - p[1]) / l, ny = -(q[0] - p[0]) / l, pt = k => [p[0] + (q[0] - p[0]) * k / m, p[1] + (q[1] - p[1]) * k / m]; let run = null;
    // The side of the ship is there twice, as the edge of the deck and as the edge of its waterway, and
    // the waterways of two pieces of side run past each other: what is drawn is not drawn again.
    // Where no wood lies behind, the edge of the deck or the plating of a house stands in the same
    // line: the face goes OFF before it.
    const end = k => { if (!run) return; let left = [[run.k * l / m, k * l / m]]; const s = run.s, off = run.other ? 0 : OFF, X = [Math.floor(Math.min(p[0], q[0])), Math.floor(Math.max(p[0], q[0]))];
      for (let x = X[0] - 1; x <= X[1] + 1; x++) for (const d of done.get(x) ?? []) {
        const [u0, u1] = [d.a, d.c].map(w => (w[0] - p[0]) * (-ny) + (w[1] - p[1]) * nx).sort((a, b) => a - b); if (d.nx * nx * s + d.ny * ny * s < .999 || [d.a, d.c].some(w => Math.abs((w[0] - p[0]) * nx + (w[1] - p[1]) * ny) > .0015)) continue;
        left = left.flatMap(([a, b]) => u0 >= b || u1 <= a ? [[a, b]] : [[a, u0], [u1, b]].filter(([a, b]) => b - a > 1e-4));
      }
      for (const [a, c] of left) { const o = u => [p[0] - ny * u, p[1] + nx * u], d = {a: o(a), c: o(c), nx: nx * s, ny: ny * s}; for (let x = Math.floor(Math.min(d.a[0], d.c[0])); x <= Math.floor(Math.max(d.a[0], d.c[0])); x++) { if (!done.has(x)) done.set(x, []); done.get(x).push(d); } face([d.a, d.c].map(w => [w[0] + nx * s * off, w[1] + ny * s * off]), s); }
      run = null; };
    const face = ([a, c], s) => { const N = [nx * s, ny * s, 0]; g.mat('deckGutter');
      const v = [[a, 1], [c, 1], [c, 0], [a, 0]].map(([w, low]) => g.vertex([w[0], w[1], z(w[0]) - (low ? depth(w[0] + nx * s * .02, w[1] + ny * s * .02) + .001 : 0)], N, [w[0] + w[1], low * .04])); if (s > 0) { g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); } else { g.tri(v[0], v[2], v[1]); g.tri(v[0], v[3], v[2]); } };
    for (let k = 0; k < m; k++) {
      const [x, y] = pt(k + .5), o = at(x + nx * e, y + ny * e), i = at(x - nx * e, y - ny * e), s = o === 'water' && i !== 'water' ? 1 : i === 'water' && o !== 'water' ? -1 : 0, other = s === 1 ? i : o;
      if (run && (run.s !== s || !!run.other !== !!other)) end(k); if (s && !run) run = {k, s, other};
    }
    end(m);
  }
}

// Sides of the wood that look out over the ship's side: no wood further out at that x.
export function sides(edges) {
  const lo = Math.min(...edges.map(e => Math.min(e[0][0], e[1][0]))), hi = Math.max(...edges.map(e => Math.max(e[0][0], e[1][0])));
  return edges.filter(([p, q]) => {
    const x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2; if (Math.abs(p[0] - q[0]) < 1e-3) return false; if (x < lo || x > hi) return false;
    return !edges.some(([a, b]) => (a[0] > x) !== (b[0] > x) && Math.sign(y) * (a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])) > Math.abs(y) + .02);
  });
}
const inward = ([p, q], w) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l * w, (q[0] - p[0]) / l * w], t = [(q[0] - p[0]) / l * .02, (q[1] - p[1]) / l * .02]; return [[p[0] - t[0], p[1] - t[1]], [q[0] + t[0], q[1] + t[1]], [q[0] + t[0] + n[0], q[1] + t[1] + n[1]], [p[0] - t[0] + n[0], p[1] - t[1] + n[1]]]; };

export const COAMING = {boat: plan.strips.boat[0].b, A: plan.strips.A.at(-1).a};
// What is known of the foot of each house of the boat deck. A house that is not named here
// has a margin plank as the officers' has, inferred.
export const HOUSES = {
  officers: {edge: 'margin', grey: true, status: 'photograph', evidence: 'st0286, st0403 (Titanic): a grey margin plank, no waterway'},
  gymnasium: {edge: 'waterway to starboard, x 144 to the door; margin elsewhere', status: 'photograph', evidence: 'st0400 (Titanic); the rest of the house inferred'},
  'boat-lounge-raised-roof': {edge: 'waterway', status: 'sister', evidence: 'Rau 1911 (Olympic)'},
  'boat-smoking-room-raised-roof': {edge: 'waterway', status: 'photograph', evidence: 'st0393 (Titanic)'},
};
const ROOFS = () => plan.houses.boat.platforms.filter(p => /raised-roof/.test(p.id));
// Everything that has a margin or a waterway of its own on a deck, given its outline.
export function bandsOf(d, edges, {raised = false} = {}) {
  const out = [], margin = (ring, w, is = 'margin', n = 2) => { out.push({ring: grow(ring, w, n), is}, {ring: grow(ring, w + SEAM, n), is: 'seam'}); }, water = ring => out.push({ring, is: 'water'});
  if (raised) return out;
  if (d === 'boat') {
    for (const r of plan.houses.boat.roofs) margin(rect(r.a, r.b, r.lo, r.hi), PLATE + MARGIN.house, HOUSES[r.id]?.grey ? 'grey' : 'margin');
    for (const p of ROOFS()) { water(grow(p.ring, WATER.roof.wide)); margin(p.ring, WATER.roof.wide + MARGIN.roof); }
    const G = WATER.gym, y = plan.houses.boat.roofs.find(r => r.id === 'gymnasium').lo - PLATE - G.wide, r = .4; // round at its after end
    const turn = Array.from({length: 7}, (_, i) => { const t = Math.PI + i * Math.PI / 12; return [G.from + r + r * Math.cos(t), y + r + r * Math.sin(t)]; }), gym = [...turn, [G.to, y], [G.to, y + G.wide + .2], [G.from, y + G.wide + .2]];
    water(gym); out.push({ring: grow(gym, SEAM, 2), is: 'seam'});
  } else for (const r of rooms) if (r.d === d) {
    const ring = roomOf(r.id).ring, b = box(ring); if (edges.some(([p, q]) => Math.max(p[0], q[0]) > b[0] - .4 && Math.min(p[0], q[0]) < b[1] + .4 && Math.max(p[1], q[1]) > b[2] - .4 && Math.min(p[1], q[1]) < b[3] + .4)) margin(ring, PLATE + .15);
  }
  for (const c of plan.cuts) if (c.deck === d && /cargo|stairs/.test(c.kind)) margin(c.outline, MARGIN.hatch);
  const S = WATER.side, w = S[d];
  // At the after ends of boat deck and A the planks run up to a white coaming: st0402.
  // So they do on B beside the after entrance (st0402). Under the poop nobody has seen the side.
  const bare = x => x < (COAMING[d] ?? -99) || d === 'B' && x > WELLS[0][0] && x < WELLS[0][1] || d === 'C' && x < WELLS[0][0];
  for (const e of sides(edges)) if (!bare((e[0][0] + e[1][0]) / 2)) { water(inward(e, w)); out.push({ring: inward(e, w + MARGIN.side), is: 'margin'}, {ring: inward(e, w + MARGIN.side + SEAM), is: 'seam'}); }
  // At the front of A the planks end .68 before the plating, and from there on it is waterway:
  // read by deck-a in st0339 (Titanic) to starboard, y -2 to -8 (board #2311); port inferred.
  if (d === 'A') water(rect(A_FORE.front - .68, 203, -A_FORE.flat, A_FORE.flat));
  // Before the poop, and at both ends of each well: st0402 has the dark band there.
  // Not across the mouths of the porches: there the planks run on under the poop (st0402).
  if (d === 'C') WELLS.forEach(([a, b], i) => { for (const [lo, hi] of i ? [[-15, 15]] : [[-15, -10.65], [-PORCH.side, PORCH.side], [10.65, 15]]) water(rect(a - .1, a + w, lo, hi)); water(rect(b - w, b + .1, -15, 15)); });
  return out;
}

// Paler where one walks, darker close to walls and bulwark: st0399, Titanic.
const worn = edges => { const E = edges.filter(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1]) > .05); return (x, y) => { let m = 9; for (const [p, q] of E) { if (Math.min(p[0], q[0]) > x + 2 || Math.max(p[0], q[0]) < x - 2) continue; const l = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2, t = Math.min(1, Math.max(0, ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / l)); m = Math.min(m, Math.hypot(p[0] + (q[0] - p[0]) * t - x, p[1] + (q[1] - p[1]) * t - y)); } return m < .6 ? -1.2 : m < 1.1 ? -.4 : m < 3.2 ? .6 : 0; }; };

const clampZ = (d, a, b) => x => deckZ(d, Math.min(b - 1e-4, Math.max(a + 1e-4, x)));
// The decks: the part whose sheet says where wood lies, and its walking surface.
export const DECKS = [
  {id: 'boat', from: 'deck/boat', d: 'boat', name: 'Planks of the boat deck', evidence: 'st0393, st0400, st0403 (Titanic); Rau 1911 (Olympic)', status: 'photograph', z: () => clampZ('boat', 51.43, 202)},
  {id: 'A', from: 'deck/A', d: 'A', name: 'Planks of the promenade deck A', evidence: 'st0399 (Titanic); H1519, H1541 (Olympic)', status: 'photograph', z: () => clampZ('A', 35.567, A_FORE.front)},
  {id: 'B', from: 'deck/B/open', d: 'B', name: 'Planks of B and of the poop', evidence: 'st0402 (Titanic), poop and the deck beside the after second-class entrance; the rest of B as A', status: 'inferred', z: () => x => x < 30 ? clampZ('B', -9.249, 23.06)(x) : clampZ('B', RECESS.from + .02, 205.02)(x)},
  {id: 'C', from: 'deck/C/open', d: 'C', name: 'Planks of the well decks and of the porches under the poop', evidence: 'st0402 (Titanic), after well and into the starboard porch', status: 'photograph', z: () => clampZ('C', -7.1257, 259.494)},
  {id: 'forecastle', from: 'front/forecastle', d: 'B', name: 'Planks of the forecastle', evidence: 'Rau 1911, fore deck (Olympic): broad margin at the side, planks fore and aft', status: 'sister', ship: 'Olympic', z: () => x => foreTop(x) - .12},
  {id: 'roofs', from: 'upper/platforms', d: 'boat', raised: true, name: 'Planks of the raised roofs', evidence: 'Rau 1911 (Olympic)', status: 'sister', ship: 'Olympic', z: () => x => { const p = ROOFS().find(p => x > p.a - .3 && x < p.b + .3); return clampZ('boat', 51.43, 202)(x) + (p?.rise ?? 0); }},
  // Small floors, `plain`: no margin or waterway is known. Their height is that of their sheet.
  // "All exposed decks were sheathed with wood": The Shipbuilder 1911, scan p0213.
  ...[['docking-bridge', 'upper/docking-bridge', 'B', 'Planks of the docking bridge'], ['navigating-bridge', 'cabins/boat/open-navigation-bridge', 'boat', 'Planks of the navigating bridge'], ['cab-port', 'cabins/boat/open-port-cab', 'boat', 'Planks of the port wing cab'], ['cab-starboard', 'cabins/boat/open-starboard-cab', 'boat', 'Planks of the starboard wing cab']]
    .map(([id, from, d, name]) => ({id, from, d, raised: true, plain: true, name, evidence: 'The Shipbuilder 1911: all exposed decks sheathed with wood. No photograph shows this floor', status: 'inferred'})),
];

// Height of the planks over a sheet, along x.
function heights(s, part, under) {
  const at = new Map(); for (let t = part.from; t < part.to; t++) { const v = s.idx[t]; if (s.vmat[v] === under && s.nrm[v * 3 + 2] > .5) at.set(s.pos[v * 3], s.pos[v * 3 + 2] + UNDER); }
  const l = [...at].sort((a, b) => a[0] - b[0]);
  return x => { const i = Math.min(l.length - 1, Math.max(1, l.findIndex(p => p[0] >= x))), [a, b] = [l[i - 1], l[i]]; return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))); };
}

export const planksOf =id => `deck/${id}/planks`;

// Tells hull, front and upper to leave the wood to this module.
export function before(s) { s.planked = true; }

const underOf = s => { const was = s.material; s.mat('deckUnder'); const i = s.material; s.material = was; return i; };

// In a drawing without triangles (modules.mjs, mesh: false) each module's triangles go as soon as it is
// done, and the wood is cut from those of the bare decks: their outlines and heights are kept here.
const kept = new WeakMap();
export function keep(s) {
  if (!kept.has(s)) kept.set(s, new Map()); const K = kept.get(s), under = underOf(s);
  for (const {from, z} of DECKS) { const part = s.byId.get(from); if (!part || K.has(from) || !(part.to > part.from)) continue; const edges = outline(s, part, under); K.set(from, {edges, z: z || !edges.length ? null : heights(s, part, under)}); }
}

export default function (s) {
  s.part({id: 'deck-wood', name: 'Wood of the open decks', parent: 'ship', material: 'deckWood3', evidence: 'st0399, st0400, st0403 (Titanic)', status: 'photograph', region: 'out-deck-wood'});
  const under = underOf(s);
  DECKS.forEach(({id, from, d, z, raised, plain, ...more}, n) => {
    const seed = plain && d === 'boat' ? 0 : n; // the planks of the boat deck run on into the bridge
    const part = s.byId.get(from); if (!part) return;
    const had = kept.get(s)?.get(from), edges = had?.edges ?? outline(s, part, under); if (!edges.length) return;
    // A draft without this trade draws the sheet at full height, where the planks lie: around.mjs takes them off there.
    s.laidOver.push({id: from, by: s.by || 'deck-wood', lo: [...part.lo], hi: [...part.hi]});
    const bands = bandsOf(d, edges, {raised}), roofs = ROOFS().map(p => grow(p.ring, .3));
    s.part({id: planksOf(id), parent: 'deck-wood', material: 'deckWood3', region: 'out-deck-wood', ...more}, g => lay(g, field(edges, bands), {z: z?.() ?? had?.z ?? heights(s, part, under), depth: (x, y) => d === 'boat' && roofs.some(r => within(r, x, y)) ? WATER.roof.deep : WATER.side.deep, walk: worn(edges), seed}));
  });
}
