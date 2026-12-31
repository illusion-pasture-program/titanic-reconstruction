// Do all hidden runs fit together? The check `fit` of clash.mjs (RULES.md
// section 5, Clash). Runs are not drawn, so their solids are made here, in
// memory, from the systems file: round legs as cylinders, ducts, trays and
// steel as boxes, flanges as discs, hangers as rods. Distances between them
// are worked out exactly; against the built ship every triangle near a leg is
// measured. Method, trust and results: briefs/fit.md.
import {edgeEdge, pointTri} from './clash.mjs';
import {at as placeOn} from './clash-runs.mjs';

export const FIT = {
  hard: .02,    // two runs this far into each other cannot both be there; a path may stray .02 from its line
  touch: .01,   // nearer than this they touch: no room for paint, lagging or a spanner
  skin: .01,    // sunk less than this into the ship counts as lying against it
  hot: .15,     // least distance of hot things from cable
  head: 2,      // clear height
  trip: .6,     // a level run below this lies across the floor, it does not hang at a head
  say: .5,      // a declared opening within this distance of a crossing is that opening
  wall: .35,    // within this of a wall a run is out of the way of heads
  boxed: .15,   // within this of a wall a riser may stand in a box
  end: .35,     // near its own ends a run may touch what it serves
  split: 1.5,   // contacts further apart than this along a run are two clashes
};
const sub =(a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), more = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// --- solids -------------------------------------------------------------------
// One leg: a line from a to b with a radius R, or with a half width and height
// along W and H.
export function legOf(a, b, size, W, more1 = {}) {
  const e = sub(b, a), L = len(e), d = unit(e), g = {a, b, d, L, s: 0, ...more1}; if (typeof size === 'number') { g.R = size; } else { g.w = size[0]; g.h = size[1]; g.W = W; g.H = cross(d, W); g.R = 0; }
  const r = k => g.W ? Math.abs(g.W[k]) * g.w + Math.abs(g.H[k]) * g.h : g.R; g.lo = [0, 1, 2].map(k => Math.min(a[k], b[k]) - r(k)); g.hi = [0, 1, 2].map(k => Math.max(a[k], b[k]) + r(k)); return g;
}
export const boxLeg = (lo, hi) => legOf([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]], [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, hi[2]], [(hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2], [1, 0, 0]);
export function legsOf(run) {
  const out = [], n = run.line.length, sec = run.sec, d = sec.d;
  for (let i = 1; i < n; i++) { const a = run.line[i - 1], b = run.line[i]; if (len(sub(a, b)) < 1e-6) continue; const s = {s: run.along[i - 1], i: i - 1, first: i === 1, last: i === n - 1}; out.push(d ? legOf(a, b, d / 2, null, s) : legOf(a, b, [sec.w / 2, sec.h / 2], square(run.sides?.[i - 1], sub(b, a)), s)); }
  return out;
}
const square = (s, e) => { const d = unit(e); let q = s ? sub(s, d.map(v => v * dot(s, d))) : cross([0, 0, 1], d); if (len(q) < .05) q = Math.abs(d[2]) > .9 ? [1, 0, 0] : cross([0, 0, 1], d); return unit(q); };

// Least distance between two lines a-b and c-d, and the nearest points.
function segSeg(a, u, L, c, v, M) {
  const wx = a[0] - c[0], wy = a[1] - c[1], wz = a[2] - c[2], uv = u[0] * v[0] + u[1] * v[1] + u[2] * v[2], uw = u[0] * wx + u[1] * wy + u[2] * wz, vw = v[0] * wx + v[1] * wy + v[2] * wz, D = 1 - uv * uv; let s = D > 1e-9 ? clamp((uv * vw - uw) / D, 0, L) : L / 2, t = clamp(uv * s + vw, 0, M); s = clamp(uv * t - uw, 0, L); if (D <= 1e-9) { t = clamp(uv * s + vw, 0, M); }
  return {g: Math.hypot(wx + u[0] * s - v[0] * t, wy + u[1] * s - v[1] * t, wz + u[2] * s - v[2] * t), s, t};
}
const local = (B, p) => { const q = sub(p, B.a); return [dot(q, B.W), dot(q, B.H), dot(q, B.d)]; };
const toBox = (B, q) => { const x = Math.max(0, Math.abs(q[0]) - B.w), y = Math.max(0, Math.abs(q[1]) - B.h), z = Math.max(0, -q[2], q[2] - B.L); return Math.sqrt(x * x + y * y + z * z); };
// A line against a box: distance, or how far it lies within as a negative number.
function segBox(p, u, L, B) {
  const o = local(B, p), d = [dot(u, B.W), dot(u, B.H), dot(u, B.d)], f = s => toBox(B, [o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s]);
  let lo = 0, hi = L, in0 = 0, in1 = L; const half = [[-B.w, B.w], [-B.h, B.h], [0, B.L]]; for (let k = 0; k < 3; k++) { if (Math.abs(d[k]) < 1e-9) { if (o[k] < half[k][0] || o[k] > half[k][1]) in1 = -1; continue; } let a = (half[k][0] - o[k]) / d[k], b = (half[k][1] - o[k]) / d[k]; if (a > b) [a, b] = [b, a]; in0 = Math.max(in0, a); in1 = Math.min(in1, b); }
  if (in1 > in0) { const s = (in0 + in1) / 2, b = [o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s], e = (in1 - in0) / 2; let out = 1e9; // shortest way out, square to the line
    for (let k = 0; k < 3; k++) { const side = Math.sqrt(Math.max(0, 1 - d[k] * d[k])); if (side < .05) continue; out = Math.min(out, (half[k][1] - b[k] + Math.abs(d[k]) * e) / side, (b[k] - half[k][0] + Math.abs(d[k]) * e) / side); } return {g: -out, s, long: in1 - in0}; }
  for (let i = 0; i < 40; i++) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (f(a) <= f(b)) hi = b; else lo = a; } const s = (lo + hi) / 2; return {g: f(s), s, long: 0};
}
// Two boxes: greatest gap along any of the fifteen directions, or least overlap.
function boxBox(A, B) {
  const ca = more(A.a, A.d, A.L / 2), cb = more(B.a, B.d, B.L / 2), t = sub(cb, ca), X = [A.W, A.H, A.d], Y = [B.W, B.H, B.d], ea = [A.w, A.h, A.L / 2], eb = [B.w, B.h, B.L / 2]; let best = -1e9;
  const axis = n => { const l = len(n); if (l < 1e-4) return; const g = (Math.abs(dot(t, n)) - ea[0] * Math.abs(dot(X[0], n)) - ea[1] * Math.abs(dot(X[1], n)) - ea[2] * Math.abs(dot(X[2], n)) - eb[0] * Math.abs(dot(Y[0], n)) - eb[1] * Math.abs(dot(Y[1], n)) - eb[2] * Math.abs(dot(Y[2], n))) / l; if (g > best) best = g; };
  for (const n of X) axis(n); for (const n of Y) axis(n); for (const m of X) for (const n of Y) axis(cross(m, n)); return best;
}
// Distance between two legs, negative where they are in each other, with the
// place and the length they share.
export function gapOf(A, B, piece = false) {
  let r; if (!A.W && !B.W) { const q = segSeg(A.a, A.d, A.L, B.a, B.d, B.L); r = {g: q.g - A.R - B.R, s: q.s, p: more(more(A.a, A.d, q.s), sub(more(B.a, B.d, q.t), more(A.a, A.d, q.s)), A.R / (A.R + B.R || 1))}; }
  else if (!A.W) { const q = segBox(A.a, A.d, A.L, B); r = {g: q.g - A.R, s: q.s, p: more(A.a, A.d, q.s)}; }
  else if (!B.W) { const q = segBox(B.a, B.d, B.L, A), p = more(B.a, B.d, q.s); r = {g: q.g - B.R, s: clamp(dot(sub(p, A.a), A.d), 0, A.L), p}; }
  else { const q = segSeg(A.a, A.d, A.L, B.a, B.d, B.L); r = {g: boxBox(A, B), s: q.s, p: more(more(A.a, A.d, q.s), sub(more(B.a, B.d, q.t), more(A.a, A.d, q.s)), .5)}; }
  r.long = 0; if (Math.abs(dot(A.d, B.d)) > .94) { const a = dot(sub(B.a, A.a), A.d), b = dot(sub(B.b, A.a), A.d), lo = Math.max(0, Math.min(a, b)), hi = Math.min(A.L, Math.max(a, b)); r.long = Math.max(0, hi - lo); if (r.long) { r.s = (lo + hi) / 2; r.p = more(A.a, A.d, r.s);
    // Nearly side by side: only the pieces that really are that near count, and the place is among them.
    if (!piece && r.long > .1 && Math.abs(dot(A.d, B.d)) < .99999) { const n = Math.min(24, Math.ceil(r.long / .1)), step = r.long / n; let best = null; r.long = 0; for (let i = 0; i < n; i++) { const q = gapOf(legOf(more(A.a, A.d, lo + i * step), more(A.a, A.d, lo + (i + 1) * step), A.W ? [A.w, A.h] : A.R, A.W), B, true); if (q.g < Math.max(.01, r.g + .005)) r.long += step; if (!best || q.g < best.g) best = {g: q.g, s: lo + (i + .5) * step}; } r.s = best.s; r.p = more(A.a, A.d, r.s); } } }
  return r;
}
// A flange is a disc: only what passes within its thickness can meet it.
function discGap(f, d, B) {
  const T = f.thick / 2, q = local1(f.p, f.dir, B); let lo = 0, hi = B.L; const m = T + (B.W ? Math.min(B.w, B.h) : B.R); if (Math.abs(q.v) < 1e-6) { if (Math.abs(q.o) > m) return 1e9; } else { let a = (-m - q.o) / q.v, b = (m - q.o) / q.v; if (a > b) [a, b] = [b, a]; lo = Math.max(lo, a); hi = Math.min(hi, b); if (hi <= lo) return 1e9; }
  if (!B.W) return segSeg(f.p, f.dir, 0, more(B.a, B.d, lo), B.d, hi - lo).g - d / 2 - B.R; return segBox(more(f.p, f.dir, -T), f.dir, 2 * T, B).g - d / 2;
}
const local1 = (p, n, B) => ({o: dot(sub(B.a, p), n), v: dot(B.d, n)});

// --- where things are near each other -----------------------------------------
class Grid {
  constructor(step = 2) { this.step = step; this.by = new Map(); }
  key(i, j, k) { return (i + 512) * 4194304 + (j + 512) * 2048 + (k + 512); }
  each(lo, hi, f) { const s = this.step; for (let i = Math.floor(lo[0] / s); i <= Math.floor(hi[0] / s); i++) for (let j = Math.floor(lo[1] / s); j <= Math.floor(hi[1] / s); j++) for (let k = Math.floor(lo[2] / s); k <= Math.floor(hi[2] / s); k++) f(this.key(i, j, k), i, j, k); }
  add(g, extra = 0) { const lo = g.lo.map(v => v - extra), hi = g.hi.map(v => v + extra); this.each(lo, hi, k => { const l = this.by.get(k); if (l) l.push(g); else this.by.set(k, [g]); }); }
  near(lo, hi, f) { const s = this.step; this.each(lo, hi, (key, i, j, k) => { for (const g of this.by.get(key) ?? []) { if (g.lo[0] > hi[0] || g.hi[0] < lo[0] || g.lo[1] > hi[1] || g.hi[1] < lo[1] || g.lo[2] > hi[2] || g.hi[2] < lo[2]) continue; // once for each pair: in the first cell both share
    if (i !== Math.floor(Math.max(lo[0], Math.floor(g.lo[0] / s) * s) / s) || j !== Math.floor(Math.max(lo[1], Math.floor(g.lo[1] / s) * s) / s) || k !== Math.floor(Math.max(lo[2], Math.floor(g.lo[2] / s) * s) / s)) continue; if (f(g)) return; } }); }
}
const CABLE = r => ['el', 'signal'].includes(r.sys) && /cable|tray|trunk|main|riser|lead/.test(r.what) && !/pipe|rod|wires/.test(r.what);
const halfOf = r => r.sec ? r.sec.d ? r.sec.d / 2 : Math.max(r.sec.w, r.sec.h) / 2 : 0;
const PLATE = /floor|intercostal|longitudinal|keelson/i; // plates of the double bottom: a pipe needs a hole there, not another place
const FRAME =/girder|beam|web|stringer|longitudinal|floor|keelson|division|pillar|frame|tank top/i;

// Places where two entries are joined: there they may meet.
function joints(A, B, by) {
  const out = [], z = (halfOf(A) + halfOf(B)) * 1.5 + .1, say = (p, r) => out.push([p, r]);
  for (const j of A.joins) if (j.to === B.id) say(j.p, z); for (const j of B.joins) if (j.to === A.id) say(j.p, z);
  for (const j of A.joins) for (const k of B.joins) if (j.to === k.to) { const o = by.get(j.to), g = len(sub(j.p, k.p)); if (o && !o.line) { if (g < 1.2) { say(j.p, z + .25); say(k.p, z + .25); } } else if (g < .06) say(j.p, z); }
  return out;
}
// The parts of a leg that lie outside these balls.
function outside(g, balls) {
  let list = [[0, g.L]]; for (const [p, r] of balls) { const s = dot(sub(p, g.a), g.d), h2 = r * r - Math.max(0, len(sub(p, more(g.a, g.d, s))) ** 2); if (h2 <= 0) continue; const h = Math.sqrt(h2); list = list.flatMap(([a, b]) => [[a, Math.min(b, s - h)], [Math.max(a, s + h), b]].filter(([m, n]) => n - m > .02)); }
  return list.map(([a, b]) => a === 0 && b === g.L ? g : Object.assign(legOf(more(g.a, g.d, a), more(g.a, g.d, b), g.W ? [g.w, g.h] : g.R, g.W, {s: g.s + a, i: g.i, run: g.run, first: g.first && a === 0, last: g.last && b === g.L})));
}
// Round legs are tested with round ends, so a run's own flat end is drawn in.
const trimmed = g => { if (g.W || !(g.first || g.last)) return g; const c = Math.min(g.R, g.L * .49), a = g.first ? c : 0, b = g.last ? g.L - c : g.L; return legOf(more(g.a, g.d, a), more(g.a, g.d, b), g.R, null, {s: g.s + a, i: g.i, run: g.run}); };

// --- run against run, thing and steel, and against space to keep clear ----------
export function between(entries, by, site, o = {}) {
  const out = [], grid = new Grid(), runs = entries.filter(e => e.line), box = o.box, touches = g => !box || g.lo[0] < box[3] && g.hi[0] > box[0] && g.lo[1] < box[4] && g.hi[1] > box[1] && g.lo[2] < box[5] && g.hi[2] > box[2], mine = p => !box || p.every((v, k) => v >= box[k] && v < box[k + 3]);
  runs.forEach((r, n) => { r.n = n; r.cable = CABLE(r); });
  const solids = []; for (const r of runs) for (const g of legsOf(r)) { g.run = r; const t = trimmed(g); if (!touches(t)) continue; t.id = solids.length; t.run = r; solids.push(t); }
  const boxes = entries.filter(e => !e.line && (e.solid || Array.isArray(e.size) && e.size.length === 3)).map(e => { const s = e.solid ?? {lo: e.at.map((v, k) => v - e.size[k] / 2), hi: e.at.map((v, k) => v + e.size[k] / 2)}, g = boxLeg(s.lo, s.hi); g.thing = e; return g; }).filter(touches);
  const spaces = (site?.spaces ?? []).map(s => Object.assign(s.leg ?? boxLeg(s.lo, s.hi), {space: s})).filter(touches);
  const pairs = new Map(), meet = (kind, A, B, r, g) => { if (!mine(r.p)) return; const key = kind + '|' + A.id + '|' + (BEAMS(kind) ? row(B.id) : B.id ?? B.name), l = pairs.get(key) ?? {kind, A, B, list: []}; l.list.push({...r, s: g.s + r.s}); pairs.set(key, l); };
  const known = new Map(), balls = (A, B) => { const k = A.n * 1e6 + (B.n ?? 0); if (B.n === undefined) return joints(A, B, by); let v = known.get(k); if (!v) known.set(k, v = joints(A, B, by)); return v; };
  const framed = (A, p, d) => A.through.some(t => FRAME.test(t.what) && len(sub(t.at, p)) < FIT.say + d);
  for (const g of boxes) grid.add(g); for (const g of spaces) grid.add(g);
  // Each solid is laid into the grid after it was compared with those before it.
  for (const g of solids) {
    const A = g.run, steel = A.sys === 'steel', wide = A.hot || A.cable ? FIT.hot : FIT.touch, lo = g.lo.map(v => v - wide), hi = g.hi.map(v => v + wide);
    grid.near(lo, hi, h => {
      if (h.space) { if (steel || h.space.not?.(A)) return; const r = gapOf(g, h); if (r.g < -FIT.hard) meet(h.space.kind, A, h.space, r, g); return; }
      if (h.thing) { if (steel || A.part && A.part === h.thing.part) return; const T = h.thing; if ([A.line[0], A.line.at(-1)].some(p => p.every((v, k) => v > h.lo[k] - .15 && v < h.hi[k] + .15))) return; /* it serves this */ for (const q of outside(g, [...balls(A, T), ...[A.line[0], A.line.at(-1)].map(p => [p, FIT.end + halfOf(A)])])) { const r = gapOf(q, h); if (r.g < -FIT.hard) meet('thing', A, T, r, q); } return; }
      const B = h.run; if (A === B || steel && B.sys === 'steel' || A.inside && (A.inside === B.id || A.inside === B.inside) || B.inside === A.id) return;
      const near = A.hot && B.cable || B.hot && A.cable, first = gapOf(g, h); if (first.g > (near ? FIT.hot : FIT.touch)) return;
      const [P, p, Q, q] = A.sys === 'steel' ? [B, h, A, g] : [A, g, B, h];
      if (steel || B.sys === 'steel') { if (first.g < -FIT.hard && !framed(P, first.p, halfOf(P))) meet(PLATE.test(Q.what) ? 'hole' : site?.open?.(Q.id.split('/')[2], first.p) ? 'uncut' : 'steel', P, Q, P === A ? first : gapOf(p, q), p); return; }
      const free = balls(P, Q); for (const c of outside(p, free)) { const r = c === g ? first : gapOf(c, q); if (r.g < FIT.touch) meet('run', P, Q, r, c); else if (near && r.g < FIT.hot) meet('hot', P, Q, r, c); }
    });
    grid.add(g);
  }
  // Flanges against the bodies and flanges of other runs.
  for (const A of runs) for (const f of A.flanges ?? []) { const R = f.d / 2, lo = f.p.map(v => v - R), hi = f.p.map(v => v + R); if (box && !mine(f.p)) continue;
    grid.near(lo, hi, h => { const B = h.run; if (!B || B === A || A.inside && A.inside === B.inside) return; if (B.sys === 'steel' ? framed(A, f.p, R) : balls(A, B).some(([p, r]) => len(sub(p, f.p)) < r + R)) return; const g = discGap(f, f.d, h); if (g < -FIT.hard) { const P = B.sys === 'steel' ? 'steel-flange' : 'flange', key = P + '|' + A.id + '|' + (B.sys === 'steel' ? row(B.id) : B.id), l = pairs.get(key) ?? {kind: P, A, B, list: []}; l.list.push({g, s: f.at, p: f.p, long: 0}); pairs.set(key, l); } }); }
  for (const {kind, A, B, list} of pairs.values()) {
    const beams = BEAMS(kind), other = beams ? row(B.id) : B.id;
    if (kind.endsWith('flange') && (pairs.has((kind === 'flange' ? 'run|' : 'steel|') + A.id + '|' + other) || pairs.has('run|' + B.id + '|' + A.id))) continue; // the bodies meet already
    // A run through a row of beams is one clash, however many beams.
    list.sort((a, b) => a.s - b.s); let from = 0; for (let i = 1; i <= list.length; i++) if (i === list.length || list[i].s - list[i - 1].s > (beams ? 3 : FIT.split) + (list[i].long + list[i - 1].long) / 2) {
      const l = list.slice(from, i), worst = l.reduce((a, b) => b.g < a.g ? b : a), long = beams ? l.at(-1).s - l[0].s : l.reduce((s, v) => s + (v.g < FIT.touch ? v.long : 0), 0); from = i; const deep = Math.max(0, -worst.g);
      const hard = kind === 'run' ? worst.g < -FIT.hard : true, name = beams && l.length > 1 ? other : B.id ?? B.name, text = {run: hard ? `${cm(deep)} into each other` : worst.g < 0 ? `touch, ${cm(deep)}` : `only ${cm(worst.g)} apart`, flange: `flange ${cm(deep)} into the other`, steel: `${cm(deep)} into the steel`, 'steel-flange': `flange ${cm(deep)} into the steel`, hole: `goes through ${l.length > 1 ? l.length + ' plates' : 'a plate'} of the double bottom with no hole declared`, uncut: 'the beam runs across an opening of the deck where this goes up', hot: `${cm(worst.g)} between hot and cable`, thing: `${cm(deep)} into it`}[kind] ?? `${cm(deep)} into the ${kind}`;
      out.push({check: 'fit', kind: kind === 'run' && !hard ? 'touch' : kind, weight: kind === 'touch' || kind === 'run' && !hard ? 1 : kind.endsWith('flange') || ['hot', 'hole', 'uncut'].includes(kind) ? 2 : 3, at: worst.p.map(r3), a: A.id, b: name, by: A.by, with: B.by ?? 'ship', text: text + (long > .3 ? `, along ${long.toFixed(1)} m` : ''), size: +deep.toFixed(3), long: +long.toFixed(2), s: +worst.s.toFixed(2)});
    }
  }
  return out;
}
const BEAMS = kind => kind.startsWith('steel') || kind === 'hole' || kind === 'uncut';
const row = id => id.split('/').slice(0, 3).join('/'); // steel/beam/D/37F is one of the row steel/beam/D
const cm = v => (v * 100).toFixed(v < .1 ? 1 : 0) + ' cm', r3 = v => +v.toFixed(3);

// --- a run by itself against the plan: decks, bulkheads, rooms -------------------
export function alone(entries, site, o = {}) {
  const out = [], pass = [], box = o.box, mine = p => !box || p.every((v, k) => v >= box[k] && v < box[k + 3]), say = (kind, weight, r, p, b, text, more = {}) => { if (mine(p)) out.push({check: 'fit', kind, weight, at: p.map(r3), a: r.id, b, by: r.by, with: 'ship', text, size: 0, long: 0, ...more}); };
  for (const r of entries) {
    if (!r.line || ['steel', 'rig'].includes(r.sys)) continue; const used = new Set();
    // Openings: every deck, bulkhead and casing it crosses must be declared.
    for (let i = 1; i < r.line.length; i++) for (const c of site.crossings(r.line[i - 1], r.line[i])) {
      const t = r.through.findIndex((t, k) => !used.has(k) && len(sub(t.at, c.p)) < FIT.say + halfOf(r) && (c.fits ?? (() => true))(t.what)) ; if (t >= 0) { used.add(t); r.through.forEach((u, k) => { if (len(sub(u.at, c.p)) < .12) used.add(k); }); continue; }
      const again = r.through.some(t => len(sub(t.at, c.p)) < FIT.say + halfOf(r) && (c.fits ?? (() => true))(t.what)); if (!again) say('opening', c.tight ? 3 : 2, r, c.p, c.what, 'crossed and not declared');
    }
    if (site.lists) r.through.forEach((t, k) => { if (!used.has(k) && /^(deck|bulkhead) /.test(t.what) && !site.open?.(t.what.split(' ')[1], t.at) && ![r.line[0], r.line.at(-1)].some(p => len(sub(t.at, p)) < .3) && !r.line.some((p, i) => i && site.crossings(r.line[i - 1], p).some(c => len(sub(t.at, c.p)) < FIT.say + halfOf(r) && (c.fits ?? (() => true))(t.what)))) say('listed', 1, r, t.at, t.what, 'declared and not crossed there'); });
    // Hidden stretches in the open, and heads.
    const shown = s => r.seen.some(([a, b]) => s >= a - .05 && s <= b + .05), step = .25, open = new Map(), low = new Map(); let last = null;
    for (let s = step / 2; s < r.length; s += step) {
      const q = placeOn(r, s), R = halfOf(r), room = last && last.holds(q.p) ? last : last = site.room(q.p); if (!room || room.hollow) continue;
      const up = Math.abs(q.dir[2]) > .8, half = r.sec.d ? r.sec.d / 2 : up ? 0 : heightOf(r, q), w = room.wall(q.p), under = q.p[2] - (up ? 0 : half) - room.floor(q.p);
      if (!shown(s) && !room.hidden(q.p, R) && w > .05) { const k = up && w < R + FIT.boxed ? 'box' : 'open', g = open.get(k + room.id) ?? {k, room, n: 0, p: q.p}; g.n++; open.set(k + room.id, g); }
      if (under > .1 && under < FIT.head && room.walk && w > FIT.wall + (up ? R : 0) && s > FIT.end && s < r.length - FIT.end) { const g = low.get(room.id) ?? {room, n: 0, p: q.p, z: 9, up: 0}; g.n++; if (up) g.up++; if (under < g.z) { g.z = under; g.p = q.p; } low.set(room.id, g); }
    }
    for (const g of open.values()) say(g.k, g.k === 'box' ? 1 : g.room.fine ? 3 : 1, r, g.p, g.room.id, g.k === 'box' ? `${(g.n * step).toFixed(1)} m stand against a wall: needs a box` : `${(g.n * step).toFixed(1)} m hidden, but in the open of a ${g.room.kind}`, {long: g.n * step, fine: g.room.fine});
    for (const g of low.values()) if (g.up <= g.n / 2 && g.z < FIT.trip) say('floor', g.n * step > .7 ? 2 : 1, r, g.p, g.room.id, `${(g.n * step).toFixed(1)} m across the floor, ${g.z.toFixed(2)} m up`, {long: g.n * step}); else say(g.up > g.n / 2 ? 'stand' : 'head', 2 + (g.n > 1 ? 1 : 0), r, g.p, g.room.id, g.up > g.n / 2 ? `stands free in the room, ${(g.n * step).toFixed(1)} m` : `hangs ${g.z.toFixed(2)} m over the floor`, {long: g.n * step});
  }
  return {out, pass};
}
const heightOf = (r, q) => { const s = r.sides?.[q.i]; if (!s) return halfOf(r); const W = square(s, q.dir), H = cross(q.dir, W); return Math.abs(W[2]) * r.sec.w / 2 + Math.abs(H[2]) * r.sec.h / 2; };

// --- runs against the built ship, in one region ---------------------------------
const T1 = new Float64Array(6);
// Distance from a leg's middle line to a triangle.
function triLine(T, o, a, b) { T1[0] = a[0]; T1[1] = a[1]; T1[2] = a[2]; T1[3] = b[0]; T1[4] = b[1]; T1[5] = b[2]; if (goes(T, o, a, b)) return 0; let g = Math.min(pointTri(a[0], a[1], a[2], T, o), pointTri(b[0], b[1], b[2], T, o)); for (let k = 0; k < 3; k++) g = Math.min(g, edgeEdge(T1, 0, 3, T, o + k * 3, o + (k + 1) % 3 * 3)); return g; }
function goes(T, o, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], ux = T[o + 3] - T[o], uy = T[o + 4] - T[o + 1], uz = T[o + 5] - T[o + 2], vx = T[o + 6] - T[o], vy = T[o + 7] - T[o + 1], vz = T[o + 8] - T[o + 2], px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-13) return false;
  const tx = a[0] - T[o], ty = a[1] - T[o + 1], tz = a[2] - T[o + 2], s = (tx * px + ty * py + tz * pz) / det; if (s < 0 || s > 1) return false; const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, t = (dx * qx + dy * qy + dz * qz) / det; if (t < 0 || s + t > 1) return false; const l = (vx * qx + vy * qy + vz * qz) / det; return l >= 0 && l <= 1;
}
// How far a triangle reaches into a box leg; 0 if it does not.
function triBox(T, o, g) {
  const c = more(g.a, g.d, g.L / 2), X = [g.W, g.H, g.d], E = [g.w, g.h, g.L / 2], V = [0, 3, 6].map(k => { const q = [T[o + k] - c[0], T[o + k + 1] - c[1], T[o + k + 2] - c[2]]; return [dot(q, X[0]), dot(q, X[1]), dot(q, X[2])]; }), F = [sub(V[1], V[0]), sub(V[2], V[1]), sub(V[0], V[2])]; let deep = 1e9;
  const axis = (n, count) => { const l = len(n); if (l < 1e-7) return true; const p = V.map(v => dot(v, n)), r = E[0] * Math.abs(n[0]) + E[1] * Math.abs(n[1]) + E[2] * Math.abs(n[2]), a = Math.min(...p), b = Math.max(...p); if (a >= r || b <= -r) return false; if (count) deep = Math.min(deep, (r - a) / l, (b + r) / l); return true; };
  if (!axis([1, 0, 0], 1) || !axis([0, 1, 0], 1) || !axis([0, 0, 1], 0) || !axis(cross(F[0], F[1]), 1)) return 0; for (const f of F) for (const e of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) if (!axis(cross(e, f), 0)) return 0; return deep;
}
// The model's own pipes, wires and trunks stand where these runs will: they are counted, not judged.
export const STANDIN = /pipe|duct|cable|conduit|mains\b|wiring|wires|steam|exhaust|drain|soil|waste|scupper|trunking|fan-trunk|rigging|aerial|stays|cowl|eduction|machinery-er-cold|changeover|throttle/i;
const TRIM = /^cabins\/[^/]+\/[^/]+$/; // cornices, skirtings and cased beams of a plain room: joinery that is cut round a pipe
const DOOR = /door|gate|leaf/i, CASING = /casing|uptake/i, SHELL = /^hull\/(bottom|black|white|line|stem|ends|bulwarks|keels)/;
export function against(R, runs, site) {
  const {T, N, U, F, units, tree} = R, out = [], pass = [], core = R.core, meets = g => [0, 1, 2].every(k => g.lo[k] < core[k + 3] && g.hi[k] >= core[k]);
  const say = (kind, weight, r, p, b, text, more = {}) => { if (R.mine(p)) out.push({check: 'fit', kind, weight, at: p.map(r3), a: r.id, b, by: r.by, with: 'ship', text, size: 0, long: 0, ...more}); };
  const steel = new Grid(); for (const r of runs) if (r.sys === 'steel') for (const g of legsOf(r)) if (meets(g)) steel.add(g);
  const name = u => u.kind ? `${u.kind} in ${u.part.id}` : u.name, stand = u => !u.kind && STANDIN.test(u.part.id) && !u.sheet || !u.kind && /-pipes|rigging|aerial|fan-trunk|machinery-er-steam|machinery-er-cold|eduction/.test(u.part.id);
  // The basin or closet that a run ends at is what it serves: it may stand in it.
  const boxes = new Map(), spotOf = u => u.m + '|' + u.kind + '|' + u.spot; for (const u of units) if (u.kind) { const k = spotOf(u), b = boxes.get(k); if (!b) boxes.set(k, {lo: [...u.lo], hi: [...u.hi]}); else for (let q = 0; q < 3; q++) { b.lo[q] = Math.min(b.lo[q], u.lo[q]); b.hi[q] = Math.max(b.hi[q], u.hi[q]); } }
  const serves = (r, u) => { const b = boxes.get(spotOf(u)); return [r.line[0], r.line.at(-1)].some(p => p.every((v, k) => v > b.lo[k] - .15 && v < b.hi[k] + .15)); };
  for (const r of runs) {
    if (r.sys === 'steel') continue; const rig = r.sys === 'rig', hits = [], legs = legsOf(r), half = halfOf(r);
    for (const g of legs) {
      if (!meets(g)) continue; const deep = g.W ? 0 : FIT.skin, lo = g.lo.map(v => v + deep / 2), hi = g.hi.map(v => v - deep / 2);
      tree.near(lo[0], lo[1], lo[2], hi[0], hi[1], hi[2], t => {
        const u = units[U[t]], o = t * 9; if (u.soft || r.part && u.part.id === r.part || rig && /^(upper|front)\b/.test(u.part.id)) return; const into = g.W ? triBox(T, o, g) : g.R - triLine(T, o, g.a, g.b); if (into < FIT.skin) return;
        const m = [0, 1, 2].map(k => (T[o + k] + T[o + 3 + k] + T[o + 6 + k]) / 3), nd = Math.abs(N[t * 3] * g.d[0] + N[t * 3 + 1] * g.d[1] + N[t * 3 + 2] * g.d[2]);
        // Where the leg's line meets the triangle's plane, else the point beside its middle.
        const off = dot(sub([T[o], T[o + 1], T[o + 2]], g.a), [N[t * 3], N[t * 3 + 1], N[t * 3 + 2]]), v = N[t * 3] * g.d[0] + N[t * 3 + 1] * g.d[1] + N[t * 3 + 2] * g.d[2], s = clamp(nd > .5 ? off / v : dot(sub(m, g.a), g.d), 0, g.L), p = more(g.a, g.d, s); if (!R.mine(p)) return;
        hits.push({s: g.s + s, p, u, nz: Math.abs(N[t * 3 + 2]), nd, into, up: Math.abs(g.d[2]) > .8});
      });
    }
    hits.sort((a, b) => a.s - b.s); const holes = [...r.through.map(t => t.at)], told = p => holes.some(h => len(sub(h, p)) < FIT.say + half), sheet = u => u.sheet && !u.kind && !DOOR.test(u.name);
    // What it goes through.
    let group = []; const cross1 = [], flush = () => { if (!group.length) return; const p = group[0].p, names = [...new Set(group.map(h => h.u.name))], level = group.some(h => h.nz > .7); cross1.push({s: group[0].s, e: group.at(-1).s, p, names, level}); group = []; };
    for (const h of hits) if (sheet(h.u) && h.nd > .5 && !stand(h.u)) { if (group.length && h.s - group.at(-1).s > .2) flush(); group.push(h); } flush();
    for (const c of cross1) {
      if (c.names.some(n => /^(deck|hull\/bulkheads)/.test(n))) continue; // judged on the plan
      const shell = c.names.find(n => SHELL.test(n)), casing = c.names.find(n => CASING.test(n)); if (casing && /uptake-\d/.test(casing)) say('stands', 3, r, c.p, casing, 'goes through the uptake', {size: half * 2}); else if (shell || casing) { if (!told(c.p)) say('opening', shell ? 3 : 2, r, c.p, shell ?? casing, 'crossed and not declared'); } else if (R.mine(c.p)) pass.push({id: r.id, at: c.p.map(r3), through: c.names[0], level: c.level});
    }
    const by = new Map(), at1 = h => cross1.some(c => h.s > c.s - .15 - half && h.s < c.e + .15 + half) || told(h.p);
    for (const h of hits) {
      const s = sheet(h.u); if (s && h.nd > .5) continue; const door = DOOR.test(h.u.name), ends = h.s < FIT.end + half || h.s > r.length - FIT.end - half;
      if (stand(h.u)) { const k = 'standin|' + h.u.part.id; if (!by.has(k)) by.set(k, {kind: 'standin', h, n: 0, a: h.s, b: h.s, into: 0}); const g = by.get(k); g.b = h.s; g.into = Math.max(g.into, h.into); continue; }
      if (h.u.kind && serves(r, h.u)) continue; if (!door && (at1(h) || ends && !s) || ends && s && h.into < half + .02) continue; const own = r.joins.some(j => len(sub(j.p, h.p)) < .4 + half); if (own) continue;
      const kind = s ? 'lies' : !h.u.kind && !door && TRIM.test(h.u.part.id) ? 'trim' : 'stands', k = kind + '|' + (h.u.kind ? h.u.name + h.u.spot : h.u.name), g = by.get(k); if (g && h.s - g.b < FIT.split) { g.b = h.s; g.n++; if (h.into > g.into) { g.into = h.into; g.h = h; } } else by.set(g ? k + h.s.toFixed(1) : k, {kind, h, n: 1, a: h.s, b: h.s, into: h.into});
    }
    for (const g of by.values()) { const long = g.b - g.a, u = g.h.u; if (g.kind === 'standin') say('standin', 0, r, g.h.p, name(u), 'where the model has its own'); else say(g.kind, g.kind === 'trim' ? 1 : g.into > .03 || long > .5 ? DOOR.test(u.name) || g.kind === 'stands' ? 3 : 2 : 1, r, g.h.p, name(u), g.kind === 'lies' ? `${cm(g.into)} into its face, along ${long.toFixed(1)} m` : `stands ${cm(g.into)} in it`, {size: r3(g.into), long: +long.toFixed(2)}); }
    // Supports.
    if (!rig) { let bad = null, n = 0, all = 0, along = 0; for (const h of r.holds) { if (!R.mine(h.p)) continue; all++; const {dir} = placeOn(r, h.at); let ds = h.dir ? [unit(h.dir)] : null; if (ds && Math.abs(dot(ds[0], dir)) > .8) { ds = null; along++; } ds ??= [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].filter(d => Math.abs(dot(d, dir)) < .8);
      const far = h.reach + half; if (ds.some(d => { tree.cast(...h.p, ...d, far, t => { const u = units[U[t]]; return !u.soft && !(F[t] & 2) && !stand(u) && u.part.id !== r.part; }); if (tree.hit >= 0) return true; const g = legOf(h.p, more(h.p, d, far), .012, null); let ok = false; steel.near(g.lo, g.hi, q => { if (gapOf(g, q).g < 0) { ok = true; return true; } }); return ok; })) continue; n++; bad ??= h; }
      if (bad) say('support', n > all / 2 && all > 1 ? 2 : 1, r, bad.p, bad.by ?? 'hanger', `${n} of ${all} supports reach nothing within ${(bad.reach).toFixed(2)} m`, {size: n, of: all}); if (along) out.push({check: 'fit', kind: 'alongdir', weight: 0, at: r.holds[0].p.map(r3), a: r.id, b: '', by: r.by, with: 'ship', text: '', size: along, long: 0}); }
  }
  return {out, pass};
}

// --- the report --------------------------------------------------------------------
export const KINDS = {run: 'run in run', flange: 'flange in run', touch: 'runs touch', hot: 'hot by cable', steel: 'run in steel', 'steel-flange': 'flange in steel', thing: 'run in plant', hole: 'hole in floors', uncut: 'beam not cut', stands: 'run in a thing', trim: 'run in joinery', lies: 'run in a face', opening: 'not declared', listed: 'not crossed', door: 'in a doorway', stair: 'on a stair', lift: 'in a lift', hatch: 'in a hatch', window: 'at a window', head: 'under 2.0 m', floor: 'across a floor',stand: 'free in a room', open: 'open, unseen', box: 'needs a box', support: 'no support'};
export function pairsOf(found) { const m = new Map(); for (const f of found) if (['run', 'flange', 'touch', 'hot'].includes(f.kind)) { const k = [f.by, f.with].sort().join(' x '), q = m.get(k) ?? {k, run: 0, flange: 0, touch: 0, hot: 0, long: 0}; q[f.kind]++; q.long += f.long; m.set(k, q); } return [...m.values()].sort((a, b) => b.run + b.flange - a.run - a.flange); }
export function placesOf(found, kinds = ['run', 'flange']) { const m = new Map(); for (const f of found) if (kinds.includes(f.kind)) { const k = `${f.deck}, ${f.bay}, ${f.side}`, q = m.get(k) ?? {k, n: 0, by: new Map(), rooms: new Map()}; q.n++; const p = [f.by, f.with].sort().join(' x '); q.by.set(p, (q.by.get(p) ?? 0) + 1); q.rooms.set(f.room, (q.rooms.get(f.room) ?? 0) + 1); m.set(k, q); } return [...m.values()].sort((a, b) => b.n - a.n); }
export function told(found, passed, links, limit = 20, min = 1) {
  const out = [], by = [...new Set(found.map(f => f.by))].sort(), pad = (s, n) => String(s).padStart(n), top = m => [...m].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k} ${n}`).join(', ');
  out.push('kind'.padEnd(16) + by.map(b => pad(b.replace('plumbing-', 'pl-').slice(0, 11), 12)).join('') + pad('all', 8)); for (const [k, name] of Object.entries(KINDS)) { const l = found.filter(f => f.kind === k); if (l.length) out.push(name.padEnd(16) + by.map(b => pad(l.filter(f => f.by === b).length || '.', 12)).join('') + pad(l.length, 8)); }
  out.push('', 'pairs of trades: hard, flange, touching, hot by cable, metres side by side'); for (const q of pairsOf(found)) out.push(`  ${q.k.padEnd(36)}${pad(q.run, 6)}${pad(q.flange, 6)}${pad(q.touch, 6)}${pad(q.hot, 6)}${pad(q.long.toFixed(0), 7)}`);
  out.push('', 'where most runs clash'); for (const q of placesOf(found).slice(0, 10)) out.push(`  ${pad(q.n, 5)}  ${q.k}: ${top(q.by)}; ${top(q.rooms)}`);
  out.push('', `links: ${links.lost.length} do not meet or name nothing, ${links.loose.length} ends no link uses, ${links.unfed.length} entries no source reaches; ${passed.length} light walls and ceilings passed`, '');
  for (const f of found.filter(f => f.weight >= Math.max(1, min)).sort((a, b) => b.weight - a.weight || b.size - a.size).slice(0, limit)) out.push(`${f.weight} ${KINDS[f.kind]} [${f.a}] <> [${f.b}] ${f.at.map(v => v.toFixed(2)).join()} ${f.deck} ${f.bay}: ${f.text}`);
  return out;
}

// --- what the plan says of the ship ------------------------------------------------
// `P` is fresh/ship/plan.mjs, `ceil` the rows of runs/ceilings.json.
export function siteOf(P, ceil = []) {
  const {plan, DECKS, deckZ, deckHalf, stripsAt, inside, headAt, raisedAt} = P, spaces = [], over = new Map(ceil.map(c => [c.id, c]));
  const nextUp = (d, x) => { for (let i = DECKS.indexOf(d) + 1; i < DECKS.length; i++) if (stripsAt(DECKS[i], x).length && deckZ(DECKS[i], x) > deckZ(d, x) + 1.7) return DECKS[i]; return null; };
  const add = (kind, name, lo, hi, more = {}) => spaces.push({kind, name, lo, hi, ...more});
  // Doorways and windows in the walls of the plan.
  for (const [d, h] of Object.entries(plan.houses)) for (const w of h.walls ?? []) if (w.opening) {
    const l = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]); if (l < .2) continue; const door = w.opening.type === 'door' || w.opening.type === 'loading', m = [(w.p[0] + w.q[0]) / 2, (w.p[1] + w.q[1]) / 2], z = deckZ(d, m[0], m[1]) + raisedAt(d, m[0], m[1]) + (w.opening.sill ?? (door ? 0 : .98)), e = [(w.q[0] - w.p[0]) / l, (w.q[1] - w.p[1]) / l, 0];
    spaces.push({kind: door ? 'door' : 'window', name: `${door ? 'doorway' : 'window'} of ${w.room}`, leg: legOf([m[0], m[1], z + .03], [m[0], m[1], z + (w.opening.height ?? (door ? 2.02 : 1.19))], [l / 2 - .02, door ? .2 : .08], e)});
  }
  const sill = ref => plan.bulkheads.find(b => b.id === 'Sill ' + ref)?.h0 ?? 0; // pipes may pass below the sill
  for (const w of plan.machinery.doors) add('door', 'watertight door ' + w.ref, [w.x - .35, w.y - w.width / 2, Math.max(w.base, sill(w.ref)) + .02], [w.x + .35, w.y + w.width / 2, w.base + w.height]);
  for (const [d, h] of Object.entries(plan.houses)) for (const q of h.passages ?? []) if (q.ref) { const b = plan.bulkheads.find(b => b.id === 'Bulkhead ' + q.ref && b.d === d); if (b) { const z = deckZ(d, b.a[0], q.y); add('door', `watertight door ${q.ref} on ${d}`, [b.a[0] - .35, q.y - q.width / 2, (d === 'tankTop' ? Math.max(z, sill(q.ref)) : z) + .02],[b.a[0] + .35, q.y + q.width / 2, z + q.height]); } }
  for (const p of plan.ports) { const s = p.side, y = Math.abs(p.y); add('window', p.id, [p.x - p.rx, s > 0 ? y - .4 : -y - .05, p.z - p.rz], [p.x + p.rx, s > 0 ? y + .05 : .4 - y, p.z + p.rz]); }
  // Stairs: two metres over every tread.
  const treads = (name, list) => { for (const f of list ?? []) for (const t of f.treads ?? []) { const q = t.polygon ?? t.ring; if (!q || t.z == null) continue; const xs = q.map(p => p[0]), ys = q.map(p => p[1]); add('stair', name, [Math.min(...xs), Math.min(...ys), t.z + .02], [Math.max(...xs), Math.max(...ys), t.z + FIT.head]); } };
  for (const h of plan.halls) treads('stair ' + h.c.name + ' ' + h.c.from + '-' + h.c.to, h.c.flights); for (const r of plan.runs) if (r.c) treads('stair ' + r.id, r.c.flights); treads('engine room stair', plan.engineStair?.climb?.flights);
  for (const f of plan.fidleys) for (const b of f.bounds ?? []) if (b.max.z - b.min.z > 2) add('stair', 'escape ladder ' + f.room, Object.values(b.min), Object.values(b.max));
  // Lifts, hatches, spirals: from the lowest hole to the highest.
  const cuts = new Map(); for (const c of plan.cuts) if (['lift', 'cargo', 'shaft'].includes(c.kind)) { const k = c.kind + '|' + c.name; (cuts.get(k) ?? cuts.set(k, []).get(k)).push(c); }
  for (const [k, l] of cuts) { const [kind, name] = k.split('|'), c = l[0], x = (c.a + c.b) / 2, zs = l.map(v => deckZ(v.deck, x)), low = DECKS.indexOf(l.reduce((a, b) => DECKS.indexOf(b.deck) < DECKS.indexOf(a.deck) ? b : a).deck), under = low > 0 ? [...DECKS].slice(0, low).reverse().find(d => stripsAt(d, x).length) : null; add(kind === 'lift' ? 'lift' : kind === 'cargo' ? 'hatch' : 'stair', name, [Math.max(...l.map(v => v.a)), Math.max(...l.map(v => v.lo)), kind === 'cargo' || !under ? Math.min(...zs) - .3 : deckZ(under, x)], [Math.min(...l.map(v => v.b)), Math.min(...l.map(v => v.hi)), Math.max(...zs) + .1], {not: r => r.sys === 'rig' || r.by === 'fittings' || r.id.includes('lift')}); }

  // Decks and bulkheads a leg goes through.
  const holes = new Map(DECKS.map(d => [d, plan.cuts.filter(c => c.deck === d && c.kind !== 'pool')])), walls = plan.bulkheads.filter(b => b.kind !== 'end' && Math.abs(b.a[0] - b.b[0]) < .05), hall = (d, x, y) => holes.get(d).some(c => x > c.a && x < c.b && y > c.lo && y < c.hi && inside(c.outline, x, y));
  const deckWords = d => what => what.startsWith('deck ' + d) || FRAME.test(what) || /tank top|flat|casing/.test(what) && ['tankTop', 'orlop', 'lowerOrlop'].includes(d);
  const crossings = (a, b) => {
    const out = [];
    if (Math.abs(a[2] - b[2]) > .02) for (const d of DECKS) { const m = (a[0] + b[0]) / 2; if (!stripsAt(d, m).length) continue; const u = a[2] - deckZ(d, a[0], a[1]), v = b[2] - deckZ(d, b[0], b[1]); if (u * v > 0 || u === v) continue; const t = u / (u - v), p = a.map((q, k) => q + (b[k] - q) * t); if (t >= 1 || Math.abs(p[1]) > deckHalf(d, p[0]) || hall(d, p[0], p[1])) continue; out.push({what: 'deck ' + d, p, fits: deckWords(d), tight: ['tankTop', 'orlop'].includes(d)}); }
    if (Math.abs(a[0] - b[0]) > .02) for (const w of walls) { const u = a[0] - w.a[0], v = b[0] - w.a[0]; if (u * v > 0 || u === v) continue; const t = u / (u - v), p = a.map((q, k) => q + (b[k] - q) * t); if (t >= 1 || p[1] < Math.min(w.a[1], w.b[1]) || p[1] > Math.max(w.a[1], w.b[1]) || p[2] < w.z0 || p[2] > w.h0) continue; out.push({what: 'bulkhead ' + w.id.at(-1), p, fits: what => what.startsWith('bulkhead ' + w.id.at(-1)) || /passage/.test(what), tight: true}); }
    return out;
  };
  // Rooms, with what is hollow in them.
  const HOLLOW = /uptake|trunk|shaft|recess|ventilation|void|tank|casing/i, rooms = P.rooms.map(r => { const xs = r.ring.map(p => p[0]), ys = r.ring.map(p => p[1]); return {r, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]}; }), made = new Map();
  const roomOf = ({r, box}) => { let q = made.get(r.id); if (q) return q; const d = r.d, c = over.get(r.id), mach = d === 'tankTop' && /generation|propulsion|turbine/.test(r.purpose), kind = c?.kind ?? r.purpose, area = (box[2] - box[0]) * (box[3] - box[1]);
    const floor = p => deckZ(d, p[0], mach ? 0 : p[1]) + raisedAt(d, p[0], p[1]) + (mach && p[0] > 102.413 ? .76 : 0), top = p => { const u = nextUp(d, p[0]); return u ? deckZ(u, p[0]) : floor(p) + (r.rise ?? 2.6) + .1; }, wall = p => { let g = 9; for (let i = 0; i < r.ring.length; i++) { const a = r.ring[i], b = r.ring[(i + 1) % r.ring.length], ex = b[0] - a[0], ey = b[1] - a[1], l = ex * ex + ey * ey, t = l ? clamp(((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / l, 0, 1) : 0; g = Math.min(g, Math.hypot(p[0] - a[0] - ex * t, p[1] - a[1] - ey * t)); } return g; };
    q = {id: r.id, kind, floor, wall, hollow: HOLLOW.test(r.purpose) && !/turbine|electr/.test(r.purpose), fine: /first|second|officer|public|suite|convertible|Turkish|swimming/i.test(kind) && !/third/i.test(kind), walk: true, holds: p => p[0] >= box[0] && p[0] <= box[2] && p[1] >= box[1] && p[1] <= box[3] && inside(r.ring, p[0], p[1]) && p[2] > floor(p) - (mach ? .01 : .02) && p[2] < top(p) - .1,
      // Under the plates, over a lining, or behind the lining of the ship's side.
      hidden: (p, R) => c?.lined && c.below != null && p[2] - R > top(p) - c.below - .02 || deckHalf(d, p[0]) - Math.abs(p[1]) < .3}; made.set(r.id, q); void area; return q; };
  const bins = new Map(); for (const q of rooms) for (let i = Math.floor(q.box[0] / 4); i <= Math.floor(q.box[2] / 4); i++) { const k = i; (bins.get(k) ?? bins.set(k, []).get(k)).push(q); }
  const room = p => { let best = null; for (const q of bins.get(Math.floor(p[0] / 4)) ?? []) { const b = q.box; if (p[0] < b[0] || p[0] > b[2] || p[1] < b[1] || p[1] > b[3]) continue; const m = roomOf(q); if (m.holds(p) && (!best || (b[2] - b[0]) * (b[3] - b[1]) < best.a)) best = {m, a: (b[2] - b[0]) * (b[3] - b[1])}; } return best?.m ?? null; };
  const X = plan.bulkheads.filter(b => b.d === 'tankTop' && /^Bulkhead [A-P]$/.test(b.id)).map(b => [b.a[0], b.id.at(-1)]).filter((v, i, l) => l.findIndex(q => q[1] === v[1]) === i).sort((a, b) => a[0] - b[0]);
  const place = p => { let deck = 'double bottom'; for (const d of DECKS) if (stripsAt(d, p[0]).length && deckZ(d, p[0]) <= p[2] + .05) deck = d; if (deck === 'boat' && p[2] > deckZ('boat', p[0]) + 3) deck = 'over the roofs'; let a = 'stern', b = 'P'; for (const [x, n] of X) if (p[0] >= x) { a = n; const k = X.findIndex(v => v[1] === n); b = X[k + 1]?.[1] ?? 'stem'; } return {deck, bay: `${a}-${b}`, side: Math.abs(p[1]) < 3.1 ? 'middle' : p[1] > 0 ? 'port' : 'starboard', room: room(p)?.id ?? ''}; };
  return {spaces, crossings, room, place, lists: true, headAt, open: (d, p) => holes.has(d) && hall(d, p[0], p[1])};
}
