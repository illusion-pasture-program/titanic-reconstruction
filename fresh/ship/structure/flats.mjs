// The plates that are not of her side: decks, tank top, floors, bulkheads and the bottom.
//
//   flats(items)  every one, with the stiffeners of the bulkheads. `items` are the beams
//                 and floors already listed: a deck lies on its beams, not near them
//   slab(p)       closed body of a plate {ring, holes, put, flip}
//
// A plate is an outline in its own plane, less the openings, and `put(u, v, back)` carries
// it into the ship: back 0 is the face looked at, 1 the other. Landings are those of
// runs/scantlings.json; what is not read there follows two rules, and is called inferred:
// a landing runs parallel to the keel until the stringer plate cuts it off, and butts lie
// ten frame spaces apart, those of the next strake three frames on.
import {readFileSync} from 'node:fs';
import {plan, deckOn, DECKS, PIERCED} from '../plan.mjs';
import {half, sheet, keelAt} from '../sheets.mjs';
import {FRAMES, beamHalf} from '../steel.mjs';
import {foot} from '../plating.mjs';
import {butts, marks, strakes as landings} from '../plate-work.mjs';
import {lines, stiffening} from '../bulkhead-bars.mjs';
import {twentieths} from './plates.mjs';
import {SEAM} from './sizes.mjs';

const S = JSON.parse(readFileSync(new URL('../../crew/runs/scantlings.json', import.meta.url), 'utf8')), T20 = .00127, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const F = FRAMES.map(f => f.x), MID = F.slice(1).map((x, i) => (x + F[i]) / 2);
// Bays: from midway between two frames to midway between the next two. A plate is whole bays.
const baysOf = (a, b) => { const M = MID.filter(x => x > a + .3 && x < b - .3), E = [a, ...M, b]; return E.slice(1).map((q, i) => ({a: E[i], b: q, n: MID.indexOf(E[i])})); };

const net = () => { const pos = [], idx = []; return {pos, idx, material: '', mat() {}, vertex(p) { pos.push(p); return pos.length - 1; }, tri(a, b, c) { if (a !== b && b !== c && a !== c) idx.push([a, b, c]); }}; };
export function slab({ring, holes = [], put, flip = false, step = 1e4, stepY = 1e4}) {
  const flat = net(); sheet(flat, ring, {holes, lift: p => p, normal: () => [0, 0, 1], uv: q => q, step, stepY});
  const same = new Map(), ids = flat.pos.map(([x, z]) => { const k = `${x.toFixed(4)}/${z.toFixed(4)}`; if (!same.has(k)) same.set(k, same.size); return same.get(k); }), at = [...same.keys()].map(k => k.split('/').map(Number)), m = at.length;
  const T = flat.idx.map(t => t.map(i => ids[i])).filter(([a, b, c]) => a !== b && b !== c && a !== c), pos = [0, 1].flatMap(back => at.map(([u, v]) => put(u, v, back))), idx = [], add = (a, b, c) => idx.push(flip ? [a, c, b] : [a, b, c]), edge = new Set(T.flatMap(t => t.map((v, i) => v + '>' + t[(i + 1) % 3])));
  for (const [a, b, c] of T) { add(a, b, c); add(a + m, c + m, b + m); }
  for (const e of edge) { const [a, b] = e.split('>').map(Number); if (!edge.has(b + '>' + a)) { add(b, a, a + m); add(b, a + m, b + m); } }
  return {pos, idx};
}
const area = p => { const g = net(); sheet(g, p.ring, {holes: p.holes, lift: q => q, uv: q => q, step: 1e4}); return g.idx.reduce((s, [a, b, c]) => s + Math.abs((g.pos[b][0] - g.pos[a][0]) * (g.pos[c][1] - g.pos[a][1]) - (g.pos[c][0] - g.pos[a][0]) * (g.pos[b][1] - g.pos[a][1])) / 2, 0); };
const over = (hole, ring) => { const box = r => [0, 1].flatMap(k => [Math.min(...r.map(p => p[k])), Math.max(...r.map(p => p[k]))]), [a, b, c, d] = box(hole), [e, f, g, h] = box(ring); return a < f && b > e && c < h && d > g; };

// Strakes over bays. `lines[i]` is the inner edge of strake i as a function of x, `kept(i, bay)`
// whether it runs there; where it does not, the strake inside it widens to the next line that
// does, or to `edge`. Returns plates {i, x, ring}.
function strakes(bays, lines, kept, edge, {shift = 3, long = 10} = {}) {
  const out = [];
  lines.forEach((low, i) => {
    let run = null; const close = () => { if (run) out.push({i, x: [run[0].a, run.at(-1).b], bays: run}); run = null; };
    for (const b of bays) { if (!kept(i, b)) { close(); continue; } if (run && ((b.n - i * shift) % long + long) % long === 0 && run.length > 2) close(); (run ??= []).push(b); }
    close();
    // No stub of one or two bays: it goes to the plate before it.
    for (let k = out.length - 1; k > 0; k--) { const p = out[k], q = out[k - 1]; if (p.i === i && q.i === i && p.bays.length < 3 && Math.abs(q.x[1] - p.x[0]) < 1e-6 && q.bays.length < 12) { q.bays.push(...p.bays); q.x[1] = p.x[1]; out.splice(k, 1); } }
  });
  for (const p of out) {
    const lo = lines[p.i], up = []; for (const b of p.bays) { let j = p.i + 1; while (j < lines.length && !kept(j, b)) j++; const hi = j < lines.length ? lines[j] : edge; for (const x of [b.a, b.b]) up.push([x, hi(x)]); }
    p.ring = [...p.bays.map(b => [b.a, lo(b.a)]), [p.x[1], lo(p.x[1])], ...up.reverse()].filter((q, k, A) => !k || Math.hypot(q[0] - A[k - 1][0], q[1] - A[k - 1][1]) > 1e-5);
  }
  return out;
}

// --- decks -------------------------------------------------------------------
export const DECK_LAP = .14; // one or two rows of rivets: its breadth is inferred
const beamTop = {}; // how far the top of the beams lies from the deck of the plan
const midOf = p => (p.x[0] + p.x[1]) / 2;
function decks(items) {
  const out = [], LAND = {boat: S.decks.A.landings_y, F: null, G: S.decks.F.landings_y, orlop: S.decks.F.landings_y, lowerOrlop: S.decks.F.landings_y};
  for (const d of ['boat', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'orlop', 'lowerOrlop']) {
    const D = S.decks[d]?.stringer ? S.decks[d] : S.decks.G, B = items.filter(m => m.what === 'beam' && m.deck === d), off = B.map(b => b.path[0][2] + (b.section[0][3] - b.section[0][1]) / 2 - deckOn(d, b.x, b.x)).sort((a, b) => a - b);
    const rise = beamTop[d] = off.length ? off[off.length >> 1] : -.1, holes = plan.cuts.filter(c => c.deck === d).map(c => c.outline);
    const read = LAND[d] ?? D.landings_y, n = Math.max(1, Math.round(read[0] / 1.85 - .5)), c = read[0] / (n + .5), inner = Array.from({length: n}, (_, k) => c * (k + .5)), wide = D.stringer.from_y ? 14.02 - D.stringer.from_y : 1.4;
    for (const [q, s] of plan.strips[d].entries()) {
      const bays = baysOf(s.a, s.b), mid = (s.a + s.b) / 2, z = x => deckOn(d, x, mid) + rise, edge = x => { const w = beamHalf(d, clamp(x, s.a + .001, s.b - .001)), h = half(x, z(x)); return Math.max(.06, d === 'boat' || d === 'A' ? w : Math.min(w, h) - .052); };
      const least = b => Math.min(edge(b.a), edge(b.b)), stringer = b => least(b) > wide + .8, rows = [...inner, ...read].filter(y => y < 14);
      const cut = (b, x) => stringer(b) ? edge(x) - wide : edge(x), kept = (i, b) => i === 0 || (i > rows.length ? stringer(b) : Math.min(cut(b, b.a), cut(b, b.b)) > rows[i - 1] + .6);
      // Row 0 lies across the middle line, the others once a side, the last is the stringer.
      const lines = [x => -Math.min(rows[0], edge(x)), ...rows.map(y => () => y), x => edge(x) - wide];
      for (const p of strakes(bays, lines, kept, edge)) for (const side of p.i ? [-1, 1] : [1]) {
        if (!p.i && rows[0] < c * .4) continue; const x = midOf(p), last = p.i === lines.length - 1, ends = d === 'B' && (x > 205 ? D.ends.forecastle_t20 : x < 35 && D.ends.poop_t20);
        const beside = D.beside_casings && x > D.beside_casings.x?.[0] && x < D.beside_casings.x?.[1] && rows[p.i - 1] >= (D.beside_casings.from_y ?? 3) - .9 && rows[p.i - 1] < 3.8;
        const double = last && D.stringer.layers === 2 && x > D.stringer.x[0] && x < D.stringer.x[1], t20 = ends || (last ? D.stringer.t20 : beside ? D.beside_casings.t20 : D.field.t20), thick = t20 * T20;
        // In and out strakes, as the shell has them: one lies on the beams, the next over its two
        // edges, by DECK_LAP each (RMG 20508: seen from below the strakes at the middle line and
        // from 2.2 outward end over the one between, a row of rivets along each edge; the landings
        // of this list at .77 and, by 126A, 8.46 are read there at .78 and in RMG 20507 at 8.50).
        // By turns from the middle line; the stringer lies over the strake inboard of it, as RMG 20507
        // shows at 8.5 by 126A. Under other decks than B inferred.
        const here = {a: x - .01, b: x + .01}, next = lines.findIndex((_, j) => j > p.i && kept(j, here)), over1 = last || p.i % 2 === 1 && next !== lines.length - 1, rise1 = over1 ? Math.max(ends || D.field.t20, last ? 0 : D.stringer.t20) * T20 : 0;
        const wide1 = !over1 ? p.ring : p.ring.map(([u, v]) => { const V = p.ring.filter(q => Math.abs(q[0] - u) < 1e-6).map(q => q[1]), low = Math.abs(v - Math.min(...V)) < 1e-6; return [u, low ? (p.i ? v - DECK_LAP : v) : Math.min(v + DECK_LAP, Math.max(v, edge(u)))]; }), ring = side > 0 ? wide1 : wide1.map(([u, v]) => [u, -v]);
        for (const layer of double ? [0, 1] : [0]) { const e = {id: `deck/${d}/${q + 1}/${p.i === 0 ? 'mid' : last ? 'stringer' : 'row' + p.i}-${side > 0 ? 'p' : 's'}/${x.toFixed(1)}${layer ? '/upper' : ''}`, what: 'deck plate', deck: d, x: p.x, thick, t20, rolled: `plate ${t20}/20 in`, ring, holes: holes.filter(h => over(h, ring)), raised: over1, put: (u, v, back) => [u, v, z(u) + rise1 + thick * (layer + 1 - back)], flip: false, status: 'inferred', evidence: 'runs/scantlings.json decks; landings Fig. 14 amidships, butts by rule; laps RMG 20507 and 20508'}; if (area(e) > .08) out.push(e); }
      }
    }
  }
  return out;
}

// --- double bottom -----------------------------------------------------------
let floorsAt; const heads = items => floorsAt ??= items.filter(m => /floor$/.test(m.what)).map(m => ({x: m.x, z: m.path[0][2] + (m.section[0][3] - m.section[0][1]) / 2})).sort((a, b) => a.x - b.x);
// The interval in which something lies; past the end it is the last one, not the first.
const upto = (L, ok) => { const i = L.findIndex(ok); return i < 0 ? L.length - 1 : Math.max(1, i); };
const headZ = x => { const L = floorsAt, i = upto(L, f => f.x >= x), [a, b] = [L[i - 1], L[i]]; return mix(a.z, b.z, clamp((x - a.x) / (b.x - a.x), 0, 1)); };
// For half her length the tank top climbs from the margin at 9.26 to 2.13 on the side.
const WING = [69, 191], tankZ = (x, y) => { const z = headZ(x), w = half(x, 2.13); return x > WING[0] && x < WING[1] && w > 10 ? z + Math.max(0, 2.13 - z) * clamp((Math.abs(y) - 9.26) / (w - 9.26), 0, 1) : z; };
const tankEdge = x => { let z = headZ(x); for (let i = 0; i < 3; i++) z = tankZ(x, half(x, z)); return half(x, z) - .03; };
function bottomZ(x, y) { let a = keelAt(x), b = a + 6; if (half(x, a + .001) >= y) return a; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (half(x, m) >= y) b = m; else a = m; } return b; }
function tank(items) {
  heads(items); const D = S.double_bottom, out = [], a = floorsAt[0].x, b = Math.min(245.06, floorsAt.at(-1).x), rows = D.tank_top.landings_y, lines = [x => -Math.min(rows[0], tankEdge(x)), ...rows.map(y => () => y)], kept = (i, q) => i === 0 || Math.min(tankEdge(q.a), tankEdge(q.b)) > rows[i - 1] + .5;
  for (const p of strakes(baysOf(a, b), lines, kept, tankEdge)) for (const side of p.i ? [-1, 1] : [1]) {
    const x = midOf(p), t20 = x < 50 || x > 215 ? D.tank_top.ends_t20 : p.i === 0 ? D.tank_top.centre_strake_t20 : x > 113.4 && x < 200 ? D.tank_top.under_boilers_t20 : D.tank_top.t20, thick = t20 * T20;
    out.push({id: `tank-top/${p.i ? 'row' + p.i : 'mid'}-${side > 0 ? 'p' : 's'}/${x.toFixed(1)}`, what: 'tank top plate', x: p.x, thick, t20, rolled: `plate ${t20}/20 in`, ring: side > 0 ? p.ring : p.ring.map(([u, v]) => [u, -v]), holes: [], step: 2, put: (u, v, back) => [u, v, tankZ(u, v) + thick * (1 - back)], status: 'inferred', evidence: 'runs/scantlings.json double_bottom; landings Fig. 14 amidships'});
  }
  return out;
}
// The girders of the double bottom, from the bottom plating to the tank top. The one in the
// middle line runs through, in plates of ten frame spaces; those beside it stand between
// the floors, a plate to each space.
export function girderPlates(m) {
  const y = m.path[0][1], a = m.path[0][0], b = m.path.at(-1)[0], thick = m.section[0][2] - m.section[0][0], X = F.filter(x => x > a - .02 && x < b + .02), whole = !y, out = [], t = S.double_bottom.floors.t / 2 + .002;
  for (let i = 0; i + 1 < X.length; i += whole ? 10 : 1) {
    const L = whole ? X.slice(i, i + 11) : [X[i] + t, X[i + 1] - t], low = L.map(x => bottomZ(x, Math.abs(y) + .02) + .003), high = L.map(x => tankZ(x, y)); if (L.length < 2 || high.some((z, k) => z - low[k] < .15 || Math.abs(y) > tankEdge(L[k]) - .1)) continue;
    out.push({...m, id: `${m.id}/${i + 1}`, x: (L[0] + L.at(-1)) / 2, path: [[L[0], y, (low[0] + high[0]) / 2], [L.at(-1), y, (low.at(-1) + high.at(-1)) / 2]], thick, ring: [...L.map((x, k) => [x, low[k]]), ...L.map((x, k) => [x, high[k]]).reverse()], holes: [], put: (x, z, back) => [x, y + thick * (back - .5), z]});
  }
  return out;
}
// A floor fills the section from the bottom plating to the tank top, with two oval holes
// to each cell between the longitudinals, and is parted by the girder in the middle line.
// Its rectangle in hull.json serves the clash only.
export function floorPlates(m) {
  const {x} = m, D = S.double_bottom, w = tankEdge(x), n = Math.max(4, Math.ceil(w / .8)), mid = S.double_bottom.centre_girder.t / 2 + .001, Y = Array.from({length: n + 1}, (_, i) => mid + (w - mid) * i / n), under = y => bottomZ(x, Math.abs(y)) - 0 + .001, thick = m.section[0][2] - m.section[0][0], tight = /watertight/.test(m.what);
  const low = Y.map(y => [y, Math.min(under(y), tankZ(x, y) - .02)]), ring = [...low, ...[...Y].reverse().map(y => [y, tankZ(x, y)])], cells = [0, ...D.side_girders.y], holes = [];
  if (!tight) for (let i = 1; i < cells.length; i++) for (const k of [1 / 3, 2 / 3]) {
    const y = mix(cells[i - 1], cells[i], k), z0 = under(y + .25), z1 = tankZ(x, y), h = Math.min(.97, z1 - z0 - .5), v = .46; if (y + v > w || h < .5) continue;
    holes.push(Array.from({length: 16}, (_, j) => { const a = (j + .5) / 16 * 2 * Math.PI, c = Math.cos(a), q = Math.sin(a); return [y + c * v / 2, (z0 + z1) / 2 + q * v / 2 + Math.sign(q) * (h - v) / 2]; }));
  }
  return [-1, 1].map(s => ({...m, id: `${m.id}-${s > 0 ? 'p' : 's'}`, port: s, path: [[x, s * mid, m.path[0][2]], [x, s * w, m.path[0][2]]], ring, holes, thick, flip: s < 0, put: (y, z, back) => [x + thick * (.5 - back), s * y, z]}));
}

// --- bottom ------------------------------------------------------------------
// Landings by their share of the girth, from the keel to the foot of M: read amidships and
// at 72F. Toward the ends, where strakes would grow narrower than .8 m, every other one
// stops: how many reached the stem nobody has read.
export const BOTTOM = [12.3, 246.5];
const LET = [...'ABCDEFGHIJKL'], sections = new Map();
function section(x) {
  const k = x.toFixed(3); if (sections.has(k)) return sections.get(k); const z0 = keelAt(x), top = foot('M', x) + SEAM, P = [[0, z0, 0]];
  for (const z of [...new Set([.05, .15, .3, .5, ...Array.from({length: 60}, (_, i) => .5 + (i + 1) * .15)])].filter(z => z > z0 + .02 && z < top - .02).concat(top)) { const y = half(x, z), q = P.at(-1); P.push([y, z, q[2] + Math.hypot(y - q[0], z - q[1])]); }
  sections.set(k, P); return P;
}
const at = (x, g) => { const P = section(x), i = upto(P, p => p[2] >= g), [a, b] = [P[i - 1], P[i]], t = (g - a[2]) / Math.max(1e-9, b[2] - a[2]), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return {y: mix(a[0], b[0], t), z: mix(a[1], b[1], t), n: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]}; };
const girthTo = (x, {y, z}) => { const P = section(x), k = y !== undefined ? 0 : 1, v = y ?? z, i = upto(P, p => p[k] >= v), [a, b] = [P[i - 1], P[i]]; return mix(a[2], b[2], clamp((v - a[k]) / Math.max(1e-9, b[k] - a[k]), 0, 1)); };
let shares; function lands() {
  if (shares) return shares; const X = [130, S.shell.toward_the_ends.at_72F.x], E = S.shell.toward_the_ends.at_72F.landings_y, end = x => section(x).at(-1)[2] - SEAM / 2;
  const mids = LET.slice(1).map(k => girthTo(X[0], S.shell.strakes[k].from) / end(X[0])), far = LET.slice(1).map((k, i) => girthTo(X[1], {y: E[`${LET[i]}/${k}`]}) / end(X[1]));
  return shares = {mids, far, X, end};
}
const line = i => x => { if (!i) return 0; const {mids, far, X, end} = lands(), t = clamp((Math.abs(x - X[0])) / (X[1] - X[0]), 0, 1); return mix(mids[i - 1], far[i - 1], t) * end(x); };
export function bottom() {
  const LAP = .178, D = S.shell.strakes, lines = LET.map((_, i) => line(i)), edge = x => section(x).at(-1)[2], out = [];
  const level = b => { const x = (b.a + b.b) / 2, w = (edge(x) - line(1)(x)) / (LET.length - 1); return w > .8 ? 1 : w > .4 ? 2 : 4; }, kept = (i, b) => i === 0 || i === 1 || (i - 1) % level(b) === 0;
  for (const p of strakes(baysOf(...BOTTOM), lines, kept, edge)) {
    const k = LET[p.i], x = midOf(p), t20 = k === 'A' ? D.A.t20 : twentieths(x), thick = t20 * T20, lo = lines[p.i], wide = q => { const up = p.ring.filter(r => Math.abs(r[0] - q) < 1e-6).map(r => r[1]); return Math.max(...up) - lo(q); };
    // Half a lap more on each edge, but none past the foot of M, where L already lies under it.
    const ring = p.ring.map(([u, v]) => { const low = Math.abs(v - lo(u)) < 1e-6; return [u, low ? (p.i ? v - LAP / 2 : v) : Math.min(edge(u), v + LAP / 2)]; }), breadth = wide(p.x[0]);
    // Clinker: outside its neighbour toward the keel, inside the next. K lies outside L.
    const out0 = k === 'A' || k === 'L' ? () => 0 : k === 'K' ? () => thick : (u, v) => thick * clamp(1 - (v - lo(u)) / Math.max(.2, breadth), 0, 1), double = k === 'J' && x > 84 && x < 176;
    const all = k === 'A' ? [[1, [...p.ring.filter(([u, v]) => v > lo(u) + 1e-6).sort((a, b) => b[0] - a[0]).map(([u, v]) => [u, v + LAP / 2])]]] : [[-1, ring], [1, ring]];
    for (const [side, r] of all) for (const layer of double ? [0, 1] : [0]) {
      const R = k === 'A' ? [...[...r].reverse().map(([u, v]) => [u, -v]), ...r] : r, put = (u, v, back) => { const q = at(u, Math.abs(v)), s = k === 'A' ? (v < 0 ? -1 : 1) : side, o = out0(u, Math.abs(v)) - (back + layer) * thick, flat = k === 'A' && Math.abs(v) < 1e-6; return [u, s * (q.y + (flat ? 0 : q.n[0] * o)), q.z + (flat ? -1 : q.n[1]) * o]; };
      out.push({id: `shell/${k}/${k === 'A' ? 'keel' : side > 0 ? 'port' : 'starboard'}/${x.toFixed(1)}${layer ? '/inner' : ''}`, what: 'shell plate', strake: k, side: k === 'A' ? 0 : side, x: p.x, thick, t20, rolled: `plate ${t20}/20 in`, ring: R, holes: [], step: 2.4, stepY: k > 'H' ? .35 : 1.2, put, flip: k === 'A' || side > 0, status: 'inferred', evidence: 'runs/scantlings.json shell: landings read amidships and at 72F, butts by rule'});
    }
  }
  return out;
}

// The outer faces of the bottom, starboard half, for hull/bottom: drawn from the same plates.
let under; export function drawBottom(g) {
  for (const p of under ??= bottom().filter(p => p.side < 1 && !p.id.endsWith('/inner'))) {
    // The keel plate lies across: its starboard half has v below 0. The others count v outward.
    const keel = p.strake === 'A', ring = keel ? p.ring.slice(0, p.ring.length / 2).map(([u, v]) => [u, v]) : p.ring, R = keel ? [...ring, [ring.at(-1)[0], 0], [ring[0][0], 0]] : ring;
    sheet(g, R, {lift: ([u, v]) => p.put(u, v, 0), normal: (u, v) => { const {n} = at(u, Math.abs(v)); return keel && Math.abs(v) < 1e-6 ? [0, 0, -1] : [0, -n[0], n[1]]; }, uv: q => q, step: 2.4, stepY: p.stepY, flip: keel ? true : false});
    if (!keel) seams(g, p);
  }
}
// The edges of those plates as dark lines, like the laps and butts of the side (plates.mjs `shadow`,
// .022 broad): in st0061 and H1560 every lap and butt of the bottom shows as one dark line, and ours
// was a smooth skin from the keel to M. A plate lies over the one toward the keel, K over both its
// neighbours, L under both. The butt, one to two plates, is a line half as broad: they meet flush.
const SHADE = .022, UP = .003;
function seams(g, p) {
  const by = new Map(); for (const [u, v] of p.ring) { const k = u.toFixed(4), q = by.get(k) ?? [u, v, v]; by.set(k, [u, Math.min(q[1], v), Math.max(q[2], v)]); }
  const E = [...by.values()].sort((a, b) => a[0] - b[0]); if (E.length < 2) return;
  // Points of a line of the plate, `o` off the form of the hull, starboard.
  const on = (u, v, o) => { const q = at(u, Math.max(0, v)); return [[u, -(q.y + q.n[0] * o), q.z + q.n[1] * o], [0, -q.n[0], q.n[1]], [u, v]]; };
  // Two lines of points and the strip between them, its face outward.
  const band = (P, Q) => {
    const [a, b, d] = [P[0][0], P[1][0], Q[0][0]], w = b.map((v, k) => v - a[k]), r = d.map((v, k) => v - a[k]), n = P[0][1], turned = (w[1] * r[2] - w[2] * r[1]) * n[0] + (w[2] * r[0] - w[0] * r[2]) * n[1] + (w[0] * r[1] - w[1] * r[0]) * n[2] < 0;
    const [A, B] = (turned ? [Q, P] : [P, Q]).map(L => L.map(p => g.vertex(...p))); for (let i = 1; i < A.length; i++) { g.tri(A[i - 1], A[i], B[i]); g.tri(A[i - 1], B[i], B[i - 1]); }
  }, S = E.slice(1).flatMap(([b], i) => { const a = E[i][0], n = Math.max(1, Math.ceil((b - a) / 2.4)); return Array.from({length: n}, (_, j) => a + (b - a) * j / n); }).concat(E.at(-1)[0]);
  const edge = k => u => { const i = Math.max(1, E.findIndex(e => e[0] >= u - 1e-9)), [a, b] = [E[i - 1], E[i]]; return mix(a[k], b[k], (u - a[0]) / (b[0] - a[0])); }, low = edge(1), top = edge(2);
  g.mat('hullGap');
  // Lower edge: down from the plate's face to the plate under it, and the shade on that one.
  if (p.strake !== 'L') band(S.map(u => on(u, low(u) - SHADE, UP)), S.map(u => on(u, low(u), p.thick + .0005)));
  if (p.strake === 'K') band(S.map(u => on(u, top(u), p.thick + .0005)), S.map(u => on(u, top(u) + SHADE, UP)));
  // Fore butt, up its whole breadth, on the face of the plate.
  const u = E.at(-1)[0], [lo, hi] = [low(u - 1e-6), top(u - 1e-6)], n = Math.max(1, Math.ceil((hi - lo) / p.stepY)), V = Array.from({length: n + 1}, (_, i) => mix(lo, hi, i / n)), lift = v => { const q = p.put(u, v, 0), f = at(u, v); return (Math.abs(q[1]) - f.y) * f.n[0] + (q[2] - f.z) * f.n[1] + UP; };
  band(V.map(v => on(u, v, lift(v))), V.map(v => on(u - SHADE / 2, v, lift(v))));
  g.mat('antifoul');
}

// --- bulkheads ---------------------------------------------------------------
function bulkheads() {
  const out = [], B = S.bulkheads, seen = {}, IN = .0254, near = (z, x) => DECKS.slice(1).some(d => Math.abs(z - deckOn(d, x, x)) < .05);
  for (const b of plan.bulkheads) {
    const l = Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]), h = b.h0 - b.z0; if (l < .05 || h < .1) continue;
    const e = [(b.b[0] - b.a[0]) / l, (b.b[1] - b.a[1]) / l], n = [-e[1], e[0]], letter = b.id.replace(/^(Bulkhead|Sill|Doorway|Over the passage,) ?/, ''), base = `bulkhead/${letter}/${b.d}`, k = seen[base] = (seen[base] ?? 0) + 1, name = `${base}/${k}`, across = Math.abs(e[1]) > .99, X = u => b.a[0] + e[0] * u, Y = u => b.a[1] + e[1] * u, /* from the plating of one deck to the under side of the next, .03 below the plan's line */ low = b.d === 'tankTop' && b.z0 < 1.7 ? headZ(b.a[0]) + .0165 : near(b.z0, b.a[0]) ? b.z0 - .017 : b.z0, high = near(b.h0, b.a[0]) ? b.h0 - .031 : b.h0;
    const side = (u, z) => { const w = half(X(u), Math.max(z, keelAt(X(u)) + .02)) - .03; return clamp(Y(u), -w, w); }, tween = !['tankTop', 'lowerOrlop', 'orlop'].includes(b.d), zs = Array.from({length: Math.ceil(h / .5) + 1}, (_, i, A) => mix(low, high, i / (Math.ceil(h / .5))));
    // u along the bulkhead, cut to the ship's side at each height.
    const U = (u, z) => across ? (side(u, z) - b.a[1]) / e[1] : u, holes = across && !/^Doorway/.test(b.id) ? PIERCED.filter(q => Math.abs(q.x - b.a[0]) < .02).map(q => Array.from({length: 24}, (_, i) => [(q.y - b.a[1]) / e[1] + q.r * Math.cos(i * Math.PI / 12), q.z + q.r * Math.sin(i * Math.PI / 12)])) : [];
    const rowsZ = tween ? [low, high] : landings(low, high); // the drawn plate work takes its landings and butts from the same rule: plate-work.mjs
    for (let i = 1; i < rowsZ.length; i++) {
      const cols = tween ? marks(0, l, 1.52) : butts(0, l, i), z0 = rowsZ[i - 1], z1 = rowsZ[i], zm = (z0 + z1) / 2, t20 = B.plating.bands[b.d === 'F' || b.d === 'E' || b.d === 'D' ? 3 : b.d === 'G' ? 2 : zm < 5 ? 0 : 1].t20, thick = t20 * T20;
      for (let j = 1; j < cols.length; j++) {
        const L = zs.filter(z => z > z0 + .05 && z < z1 - .05); L.unshift(z0); L.push(z1); const ring = [...L.map(z => [U(cols[j - 1], z), z]).reverse(), ...L.map(z => [U(cols[j], z), z])], p = {id: `${name}/${i}.${j}`, what: 'bulkhead plate', bulkhead: letter, x: [X(cols[j - 1]), X(cols[j])], thick, t20, rolled: `plate ${t20}/20 in`, ring, holes: holes.filter(q => over(q, ring)), flip: true, put: (u, z, back) => [X(u) + n[0] * thick * (.5 - back), Y(u) + n[1] * thick * (.5 - back), z], status: 'inferred', evidence: 'plan and British report for its place and height; runs/scantlings.json bulkheads for thickness'};
        if (area(p) > .02) out.push(p);
      }
    }
  }
  // Stiffeners, 29 7/8 in apart, on the face away from the gear of the door, and the headers that carry those a
  // shaft, a pipe or a door cuts: places from the rule the drawn ones follow too (../bulkhead-bars.mjs), here every one and to the deck.
  const many = {}; for (const l of lines()) {
    const {x, d} = l, letter = l.id.replace(/^(Bulkhead|Sill|Over the passage,) ?/, ''), base = `bulkhead/${letter}/${d}`, name = `${base}/line ${many[base] = (many[base] ?? 0) + 1}`, tween = !['tankTop', 'lowerOrlop', 'orlop'].includes(d);
    const at = b => x + b.k * .2, low = b => (d === 'tankTop' && b.floor < 1.7 ? headZ(x) + .0165 : near(b.floor, at(b)) ? b.floor - .017 : b.floor) + .02, high = b => (near(b.deck, at(b)) ? b.deck - .031 : b.deck) - .02, q = d === 'G' ? [6, 3, .4, 'bulb angle 6 x 3 in'] : [4.5, 3, .35, 'angle 4 1/2 x 3 in'], g = .008;
    const shape = (y, k) => { const deep = !tween && x > 100 && x < 201 && Math.abs(y) < 9.3, aft = !tween ? deep ? [[-.61 - g, -.0057, -g, .0057], [-.021 - g, -.095, -g, -.0057], [-.021 - g, .0057, -g, .095], [-.61 - g, -.095, -.589 - g, -.0057], [-.61 - g, .0057, -.589 - g, .095]] : [[-.381 - g, 0, -g, .0146], [-.0127 - g, .0146, -g, .1016], [-.381 - g, .0146, -.3683 - g, .1016]] : [[-q[0] * IN - g, 0, -g, q[2] * IN], [-q[2] * IN - g, q[2] * IN, -g, q[1] * IN]];
      return {section: k < 0 ? aft : aft.map(([a, b, c, e]) => [-c, -e, -a, -b]), rolled: tween ? q[3] : deep ? 'built, web 24 in, four angles' : 'channel 15 in'}; };
    const {bars, headers} = stiffening(l, {full: true}), common = {what: 'bulkhead stiffener', bulkhead: letter, x, side: [1, 0, 0]};
    bars.forEach((b, i) => out.push({id: `${name}/stiffener ${b.y.toFixed(2)}${b.on[0] === 'header' ? ' above' : ''}`, ...common, path: [[x, b.y, b.on[0] === 'floor' ? low(b) : b.from], [x, b.y, b.on[1] === 'deck' ? high(b) : b.to]], ...shape(b.y, b.k), ends: b.on, status: letter === 'K' && !tween ? 'measured' : 'inferred', evidence: 'pitch Wilding, q. 20640; depth Plate VI for bulkhead K; the rest after Mauretania'}));
    headers.forEach((b, i) => out.push({id: `${name}/header ${i + 1}`, ...common, path: [[x, b.y0, b.z], [x, b.y1, b.z]], ...shape((b.y0 + b.y1) / 2, b.k), ends: b.on, status: 'inferred', evidence: `No drawing of it is known. It carries what the opening for ${b.what} cuts, tied to an upright on either hand`}));
  }
  return out;
}

export const flats = items => [...bottom(), ...tank(items), ...decks(items), ...bulkheads()];
export {tankZ, tankEdge, beamTop};
