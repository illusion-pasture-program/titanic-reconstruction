// Large flat and curved sheets: decks with holes of any shape, and the lines
// of the hull.
import {plan, deckZ, half, aftEnd, foreEnd, keelCurve, lines, SOLE_FOOT} from './plan.mjs';
import {A_FORE} from './side.mjs';
import {mix} from './core.mjs';

// Half breadth of the shell and its two ends, with the round of the counter: plan.mjs.
export {half, aftEnd, foreEnd, lines};
const H = plan.hull;
const keelLine = x => { if (x > 235.5) return Math.min(8.6, keelCurve(x)); const v = Math.min(H.keel.length - 1.001, Math.max(0, (x - H.x[0]) / .5)), i = Math.floor(v); return mix(H.keel[i], H.keel[i + 1], v - i); };
// Abaft x 5.2 the sole piece is the lowest of her, and the plating ends just within it.
const soleFoot = x => { const T = SOLE_FOOT, i = Math.max(1, T.findIndex(p => p[0] >= x)), [a, b] = [T[i - 1], T[i]]; return x >= T.at(-1)[0] ? T.at(-1)[1] : mix(a[1], b[1], Math.max(0, (x - a[0]) / (b[0] - a[0]))); };
export const keelAt = x => x < 5.2 ? Math.max(keelLine(x), soleFoot(x) + .015) : keelLine(x);
export const topAt = x => { const v = Math.min(H.top.length - 1.001, Math.max(0, (x - H.x[0]) / .5)), i = Math.floor(v); return mix(H.top[i], H.top[i + 1], v - i); };
// Walls end where the deck meets the plating, but the plating curves between
// the decks. Any point of the inside left outside it is drawn in to .03 m
// within, from keel to rail and from end to end: while it left out what lay under
// z 2, over 20, abaft x 5 and before 245, the walls of the fore stores stood out
// at the stem, and daylight ran in along them (#2065). Returns the farthest that
// anything stood out; `far`, if given, takes for each part that stood out more than
// .12 m how far and where.
export const inboard = p => !/^(front|out)/.test(p.region ?? '') && !/^(hull|front|upper|deck)/.test(p.id);
export function tuck(ship, far) {
  const within = ship.parts.map(inboard), {pos} = ship;
  let most = 0;
  for (let i = 0; i < ship.vpart.length; i++) {
    if (!within[ship.vpart[i]]) continue;
    let [x, y, z] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    if (z > topAt(x) || z < 0) continue;
    const w = half(x, z), over = Math.abs(y) - w; if (over < 0) continue;
    most = Math.max(most, over);
    if (far && over > .12) { const id = ship.parts[ship.vpart[i]].id; if (!(far.get(id)?.over >= over)) far.set(id, {over, at: [x, y, z]}); }
    // Past the stem or the stern there is no breadth: first back to the end itself.
    x = Math.min(foreEnd(z) - .05, Math.max(aftEnd(z) + .05, x)); pos[i * 3] = x;
    pos[i * 3 + 1] = Math.sign(y) * Math.min(Math.abs(y), Math.max(0, half(x, z) - .03));
  }
  return most;
}
// Half breadth of the edge of A and of the boat deck. Amidships 14.326, which is .305
// outside the shell; aft it draws in with the shell. Read on fourteen posts of the open
// promenade and the after corner of A, x in st0386 and breadth in Stuart: the nine aft
// of x 80 lie within .10 of this line, the six from 86 to 131 within .02 of 14.326
// (board #1854). The bridge front has a curve of its own: readings.wing.
export const edgeHalf = x => x > 100 ? 14.326 : Math.min(14.326, half(x, deckZ('C', x) + 1.8) + .305);
// The edge of A alone: forward of x 191.96 it draws in to its front corner (A_FORE in side.mjs).
export const aHalf = x => x > A_FORE.from ? A_FORE.half(x) : edgeHalf(x);
// Outward normal of the starboard side.
export function outward(x, z) {
  const e = .15, dx = (half(x + e, z) - half(x - e, z)) / (2 * e), dz = (half(x, z + e) - half(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz);
  return [-dx / l, -1 / l, -dz / l];
}

const crossings = (ring, x) => {
  const out = [];
  for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; if ((p[0] > x) !== (q[0] > x)) out.push({y: p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]), at: u => p[1] + (q[1] - p[1]) * (u - p[0]) / (q[0] - p[0])}); }
  return out.sort((a, b) => a.y - b.y);
};
// What is left of a ring once the holes are taken out, between two lines
// close together. Each piece has a lower and an upper edge.
function pieces(ring, holes, x) {
  let list = []; const c = crossings(ring, x);
  for (let i = 0; i + 1 < c.length; i += 2) list.push([c[i], c[i + 1]]);
  for (const h of holes) {
    const k = crossings(h, x);
    for (let i = 0; i + 1 < k.length; i += 2) list = list.flatMap(([a, b]) => k[i + 1].y <= a.y || k[i].y >= b.y ? [[a, b]] : [...(k[i].y > a.y + 1e-4 ? [[a, k[i]]] : []), ...(k[i + 1].y < b.y - 1e-4 ? [[k[i + 1], b]] : [])]);
  }
  return list;
}
// Fill a ring with holes of any outline. `lift` takes [x, y] into the ship,
// `mat` may choose a material for each patch or leave it out with ''.
export function sheet(g, ring, {holes = [], lift, normal = () => [0, 0, 1], step = 1, stepY = step, uv = ([x, y]) => [y, x], flip = false, mat, breaks = [], breaksY = []}) {
  const xs = ring.map(p => p[0]), lo = Math.min(...xs), hi = Math.max(...xs), near = holes.map(h => ({h, a: Math.min(...h.map(p => p[0])), b: Math.max(...h.map(p => p[0]))})).filter(h => h.b > lo && h.a < hi);
  const cuts = [...new Set([...xs, ...near.flatMap(h => h.h.map(p => p[0])), ...breaks, ...Array.from({length: Math.floor((hi - lo) / step) + 2}, (_, i) => (Math.floor(lo / step) + i) * step)].filter(v => v >= lo - 1e-6 && v <= hi + 1e-6).map(v => Math.round(v * 1000) / 1000))].sort((a, b) => a - b)
    // Two cuts within 2 mm become one. Such a column used to be left out, and daylight
    // came through a slit right across the deck wherever a hole has a round end (#2006).
    .reduce((l, v, i, all) => { if (l.length && v - l.at(-1) < .0025) { if (i === all.length - 1 && l.length > 1) l[l.length - 1] = v; } else l.push(v); return l; }, []);
  const seen = new Map(), mine = g.material;
  const v = (x, y) => { const k = g.material + '/' + x.toFixed(3) + '/' + y.toFixed(3); if (!seen.has(k)) seen.set(k, g.vertex(lift([x, y]), normal(x, y), uv([x, y], g.material))); return seen.get(k); };
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i], m = (a + b) / 2; if (b - a < 2e-3) continue;
    for (const [L, U] of pieces(ring, near.filter(h => h.a < m && h.b > m).map(h => h.h), m)) {
      // The rows lie at the same heights in every column, so that neighbours share
      // their corners. Cut in equal parts column by column, each was a net of its
      // own, and the baked light on a ceiling showed a step from one to the next.
      const from = Math.max(L.at(a), L.at(b)) + .02, to = Math.min(U.at(a), U.at(b)) - .02, rows = breaksY.filter(y => y > from && y < to);
      for (let k = Math.ceil(from / stepY); k * stepY < to; k++) if (!rows.some(y => Math.abs(y - k * stepY) < .02)) rows.push(k * stepY);
      const levels = [L.at, ...rows.sort((p, q) => p - q).map(y => () => y), U.at];
      for (let k = 1; k < levels.length; k++) {
        const s = levels[k - 1], t = levels[k];
        if (mat) { const c = mat(m, (s(m) + t(m)) / 2); if (!c) continue; g.mat(c); }
        const q = [v(a, s(a)), v(b, s(b)), v(b, t(b)), v(a, t(a))];
        if (flip) { g.tri(q[0], q[2], q[1]); g.tri(q[0], q[3], q[2]); } else { g.tri(q[0], q[1], q[2]); g.tri(q[0], q[2], q[3]); }
      }
    }
  }
  g.material = mine;
}

// Lettering as strokes, one unit high, for signs. The names on the hull are outlines, below.
const FONT = {
  T: [[[0, 1], [.8, 1]], [[.4, 1], [.4, 0]]], I: [[[.1, 0], [.1, 1]]], A: [[[0, 0], [.42, 1], [.84, 0]], [[.16, .36], [.68, .36]]], N: [[[0, 0], [0, 1], [.75, 0], [.75, 1]]],
  C: [Array.from({length: 13}, (_, i) => { const t = .75 + i / 12 * (2 * Math.PI - 1.5); return [.42 + .42 * Math.cos(t), .5 + .5 * Math.sin(t)]; })],
  L: [[[0, 1], [0, 0], [.6, 0]]], V: [[[0, 1], [.4, 0], [.8, 1]]], E: [[[.62, 0], [0, 0], [0, 1], [.62, 1]], [[0, .5], [.5, .5]]], R: [[[0, 0], [0, 1], [.42, 1], [.62, .88], [.62, .62], [.42, .5], [0, .5]], [[.34, .5], [.7, 0]]],
  P: [[[0, 0], [0, 1], [.42, 1], [.64, .87], [.64, .6], [.42, .47], [0, .47]]], O: [Array.from({length: 19}, (_, i) => { const t = i / 18 * 2 * Math.PI; return [.45 + .45 * Math.cos(t), .5 + .5 * Math.sin(t)]; })],
};
const wide = {T: .8, I: .2, A: .84, N: .75, C: .8, L: .6, V: .8, E: .62, R: .7, P: .64, O: .9};
export const textWidth = (t, gap = .3) => [...t].reduce((s, c) => s + (wide[c] ?? .5) + gap, -gap);
// The names on the hull: block capitals cut to their outline, exactly one unit high, strokes
// meeting edge to edge. Each piece is four corners, counterclockwise. `weight` is the stroke
// in heights; `narrow` how far the letter is drawn together across, so uprights stay as thick
// as bars. Pieces are cut finer than `step` so that they follow the plating.
function outlines(c, X, Y) {
  const W = wide[c], bar = (a, b, lo, hi) => [[a, lo], [b, lo], [b, hi], [a, hi]], post = x => bar(x - X, x + X, 0, 1), flip = Q => Q.map(q => q.map(([u, v]) => [u, 1 - v]).reverse());
  const bow = (cx, cy, rx, ry, t0, t1, n) => Array.from({length: n}, (_, i) => { const at = (k, dx, dy) => { const t = t0 + (t1 - t0) * k / n; return [cx + (rx - dx) * Math.cos(t), cy + (ry - dy) * Math.sin(t)]; }; return [at(i, 2 * X, 2 * Y), at(i, 0, 0), at(i + 1, 0, 0), at(i + 1, 2 * X, 2 * Y)]; });
  const wedge = bars => { // the A, and upside down the V
    const m = W / 2, f = X * .9, s = X * 2.1, L = v => -X + v * (m - f + X), top = (m + X - s) / (m - f + X), b = top * .46, R = v => W - L(v);
    return [[[L(0), 0], [L(0) + s, 0], [m, top], [L(top), top]], [[R(0) - s, 0], [R(0), 0], [R(top), top], [m, top]], [[L(top), top], [R(top), top], [R(1), 1], [L(1), 1]], ...(bars ? [[[L(b - Y) + s, b - Y], [R(b - Y) - s, b - Y], [R(b + Y) - s, b + Y], [L(b + Y) + s, b + Y]]] : [])];
  };
  const head = (r, low) => { const lo = low - Y, ry = (1 - lo) / 2, rx = Math.min(r + X - X * 2, ry), cx = r + X - rx; return [bar(X, cx, 1 - 2 * Y, 1), bar(X, cx, lo, lo + 2 * Y), ...bow(cx, lo + ry, rx, ry, -Math.PI / 2, Math.PI / 2, 14)]; };
  switch (c) {
    case 'T': return [bar(-X * .7, W + X * .7, 1 - 2 * Y, 1), bar(W / 2 - X, W / 2 + X, 0, 1 - 2 * Y)];
    case 'I': return [post(W / 2)];
    case 'A': return wedge(true);
    case 'V': return flip(wedge(false));
    case 'N': return [post(0), post(W), [[X, 1 - 2 * X / W], [W - X, 0], [W - X, 2 * X / W], [X, 1]]];
    case 'C': return bow(.42, .5, .42 + X, .5, .8, 2 * Math.PI - .8, 24);
    case 'O': return bow(W / 2, .5, W / 2 + X, .5, 0, 2 * Math.PI, 32);
    case 'L': return [post(0), bar(X, W + X * .7, 0, 2 * Y)];
    case 'E': return [post(0), bar(X, W + X * .7, 0, 2 * Y), bar(X, W - .06, .5 - Y, .5 + Y), bar(X, W + X * .7, 1 - 2 * Y, 1)];
    case 'P': return [post(0), ...head(W, .47)];
    case 'R': { const lo = .5 - Y; return [post(0), ...head(.62, .5), [[W - 1.1 * X, 0], [W + 1.1 * X, 0], [.34 + 1.1 * X, lo], [.34 - 1.1 * X, lo]]]; }
    default: throw Error(`No outline for the letter ${c}`);
  }
}
export function blockLetter(g, c, put, {weight, narrow = 1, step = .25}) {
  const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  for (const [a, b, d, e] of outlines(c, weight / 2 / narrow, weight / 2)) {
    const nu = Math.ceil(Math.max(far(a, b), far(e, d)) / step), nv = Math.ceil(Math.max(far(a, e), far(b, d)) / step);
    const V = Array.from({length: nv + 1}, (_, j) => Array.from({length: nu + 1}, (_, i) => { const [s, t] = [i / nu, j / nv], [p, n] = put(...[0, 1].map(k => mix(mix(a[k], b[k], s), mix(e[k], d[k], s), t))); return g.vertex(p, n, [0, 0]); }));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { g.tri(V[j][i], V[j][i + 1], V[j + 1][i + 1]); g.tri(V[j][i], V[j + 1][i + 1], V[j + 1][i]); }
  }
}
// `put` takes (across, up) in units of the letter height into the ship.
export function lettering(g, text, put, {weight = .15, gap = .3} = {}) { // strokes for small signs on a flat ground
  let x = 0;
  for (const c of text) {
    for (const line of FONT[c] ?? []) for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l * weight / 2, (q[0] - p[0]) / l * weight / 2], e = [(q[0] - p[0]) / l * weight * .35, (q[1] - p[1]) / l * weight * .35];
      const c4 = [[p[0] - n[0] - e[0], p[1] - n[1] - e[1]], [q[0] - n[0] + e[0], q[1] - n[1] + e[1]], [q[0] + n[0] + e[0], q[1] + n[1] + e[1]], [p[0] + n[0] - e[0], p[1] + n[1] - e[1]]], v = c4.map(([s, t]) => { const [p, n] = put(x + s, t); return g.vertex(p, n, [0, 0]); });
      g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]);
    }
    x += (wide[c] ?? .5) + gap;
  }
  return x;
}
