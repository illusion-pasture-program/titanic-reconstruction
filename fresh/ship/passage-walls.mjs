// The panelled walls of a first-class passage: skirting, low panels under a rail, tall panels in a bold raised
// moulding, flat pilasters between them, a small cornice, and a moulded architrave round every door. Over the
// cornice stands the coved frieze (frieze.mjs), and over that the beams in their cases (trades/ceilings.mjs).
//
// SISTER, Olympic. The linings of her first-class corridors, of plywood by Venesta, were fitted in the paint works at
// Haltwhistle in 1935 and stood there until 2021 (The Purser's Locker; titanic-references/found/survivors):
//   hw_49  a wall of them whole: low panels, nearly square, under a rail; a tall panel over each; narrow pilasters
//          between, with a small cap under a cornice that breaks forward over them; a moulded architrave round the
//          door, and a short panel over it; plain board; the cove with its brass straps
//   hw_84, hw_85, hw_87   panels taken down: a bold rounded moulding round a flat field, a fine line within it; white
//   hw_56  the cove
// INFERRED: that Titanic had the same; every size here, read off hw_49 against its door and then fitted to our lower
// decks (the wall at Haltwhistle is higher, so on most decks no room is left for the panel over the door, nor for the
// plain board under the cove); the skirting's height.
// NOT DRAWN: a hand rail. No picture or list of either ship has one in a first-class passage; ships of other lines
// disagree (crew/briefs/gaps-quarters.md, section 5).
//
//   on which decks          passage-decks.mjs
//   panelledAt(d, x, y)     does a passage at that place get these walls?
//   passageWall(g, p, q, z0, tall, o)   one length of wall, the passage on the right of p to q
//   stops(l, openings)      where its panels stand along it: [[a, b], ..]
import {finishedAt} from './finished.mjs';
import {footOver} from './overhead.mjs';
import {classAt} from './air.mjs';
import {LOW, oakLobby, otherHead} from './frieze.mjs';
import {placeOver} from './bare-steel.mjs';
import {existsSync, readFileSync} from 'node:fs';
import {RUNS_AT, listOf} from './networks.mjs';
import {newOn} from './passage-decks.mjs';
import {WIDE} from './props/hose-box.mjs';

export const EVIDENCE = 'The Purser’s Locker, Haltwhistle: linings of a first-class corridor of Olympic (found/survivors/hw_49, hw_84, hw_85, hw_87)';
const PAINT = 'store/enamel-white';
// Heights over the floor and breadths, in metres.
export const WALL = {skirt: .165, low: [.235, .795], cap: [.868, .925], tall: .985, crown: .060, under: .072, post: .078, proud: .010, beside: .062, pitch: .80, least: .15, arch: .085};
export const panelledAt = (d, x, y) => newOn(d) && d !== 'boat' && !placeOver(d, x, y) && classAt(d, x) === 'first' && finishedAt(d, x, y) && !oakLobby(d, x, y) && !otherHead(d, x, y);
// The top of it over the floor: the foot of the cove.
export const topOf = (d, x) => footOver(d, x) - LOW;

// [inward from the outer edge of the panel, out from the wall]
const BOLD = [[0, 0], [0, .009], [.006, .0165], [.014, .0195], [.022, .0165], [.029, .010], [.038, .0085], [.044, .003], [.046, 0]];
const FINE = [[0, 0], [.004, .0055], [.009, .0055], [.013, 0]];
// [out, up] from the foot of each
const SKIRT = [[.020, .003] /* on the very floor its corners got no light */, [.020, .118], [.0185, .127], [.013, .135], [.0125, .143], [.008, .156], [.0045, .163], [0, .165]];
const CAP = [[0, 0], [.007, .002], [.010, .012], [.019, .024], [.022, .030], [.029, .033], [.031, .040], [.029, .047], [.020, .052], [0, .057]];
// Its fascia goes up under the round moulding at the foot of the cove (frieze.mjs FACE), which bears on it: with a top of its own
// a dark slot stayed open between the two along both walls. That they meet is INFERRED; in hw_49 plain board lies between, for which our decks are too low.
const CROWN = [[0, 0], [.006, .001], [.007, .008], [.012, .016], [.022, .029], [.025, .033], [.032, .035], [.035, .039], [.035, .0605]];
// [away from the opening, out]
const ARCH = [[-.003, 0], [-.003, .0125], [0, .0145], [.028, .0145], [.031, .0185], [.056, .0185], [.061, .0235], [.070, .0265], [.078, .0245], [.084, .017], [.085, 0]];

// The bell boards that hang on a wall from p to q of deck d, as [a, b] along it: a case hangs on a plain field, not across a
// pilaster and two mouldings. INFERRED. Half breadths from props/bell-board.mjs (its cornice; the case of its cells is .208).
const BOARDS = new Map();
export function boardsOn(d, p, q) {
  if (!BOARDS.has(d)) BOARDS.set(d, [...listOf('electrical-cabins').values()].filter(e => e.deck === d && e.id.startsWith('signal/bell/board/')).map(e => ({x: e.at[0], y: e.at[1], half: Math.max(.208, .012 + ((e.cols ?? 6) === 6 ? .38 : .046 + e.cols * .0557))})));
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], CLEAR = .06 + WALL.post / 2;
  return BOARDS.get(d).map(b => ({...b, s: (b.x - p[0]) * e[0] + (b.y - p[1]) * e[1], o: (b.x - p[0]) * e[1] - (b.y - p[1]) * e[0]})).filter(b => Math.abs(b.o) < .03 && b.s > 0 && b.s < l).map(b => [b.s - b.half - CLEAR, b.s + b.half + CLEAR]);
}

// The boxes of the hydrants (crew/runs/fire-gear.json) stand on the panelling, and its mouldings run in behind them. Light is
// worked out at the points of a moulding, and the next beyond the box lay in the dark behind it: at B-p-12 two mouldings came
// out of the side of the box black, like the stubs of pipes (31 December). So each has a point close to either side of a box.
const GEAR = new URL('fire-gear.json', RUNS_AT), BOXES = existsSync(GEAR) ? JSON.parse(readFileSync(GEAR, 'utf8')).places.filter(p => p.kind === 'box').map(p => p.face) : [];
export function besideBoxes(p, q, z0) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  return BOXES.filter(b => Math.abs(b[2] - z0) < .6 && Math.abs((b[0] - p[0]) * e[1] - (b[1] - p[1]) * e[0]) < .03).map(b => (b[0] - p[0]) * e[0] + (b[1] - p[1]) * e[1]).filter(s => s > -WIDE && s < l + WIDE).flatMap(s => [-1, 1].flatMap(k => [s + k * (WIDE / 2 - .012), s + k * (WIDE / 2 + .02)])).sort((a, b) => a - b);
}

// Panels between corners and doors, all of one breadth in a stretch, with a pilaster between two.
// `plain`: [[a, b], ..] where the tall field is left without mouldings, for what hangs there.
export function stops(l, openings, plain = [], w = WALL) {
  const free = []; let at = 0; for (const o of [...openings.map(o => [o.a - w.arch, o.b + w.arch]), ...plain].sort((a, b) => a[0] - b[0])) { free.push([at, o[0]]); at = Math.max(at, o[1]); } free.push([at, l]);
  return free.map(([a, b]) => { const wide = b - a - 2 * w.beside, gap = w.post + 2 * w.beside, n = Math.max(1, Math.round((wide + gap) / (w.pitch + gap))), each = (wide - (n - 1) * gap) / n; if (each < w.least) return []; return Array.from({length: n}, (_, i) => { const s = a + w.beside + i * (each + gap); return [s, s + each]; }); });
}

// The heads of the side passages. Where a narrow way opens out of a passage, the panelled wall goes on over it as over
// a door: an architrave round the opening, cornice and cove unbroken. INFERRED, from the cornice of hw_49, which runs on over
// its door. It is also what lets a run lie behind the cove for the whole length of the passage (frieze.mjs) and not come out at each alley.
export const HEAD = {hi: 2.06, back: .098, slot: .3, least: .5, most: 1.3};
// runs: the lengths of one wall, sorted, [{a, b, holes}]; free(v, out): is that a finished passage, `out` before the wall or, negative, behind it?
// wall(v, way): how far from v, along the wall, the next wall stands square across it. Between that and the first or last length there may
// be a mouth too: at the after end of both long passages of B the cove stopped .66 m short of the end wall, and all behind it lay open.
export function heads(runs, free, face = .049, wall = () => null) {
  const out = [], IN = .02; // so far into the hollow of the end wall, where nobody sees its end
  for (const [i, r] of runs.entries()) for (const [way, v, next] of [[-1, r.a, runs[i - 1]?.b], [1, r.b, runs[i + 1]?.a]]) { if (Math.abs((next ?? 1e9) - v) < HEAD.most + .1) continue; const g = wall(v, way);
    // A hand's breadth between the corner of a casing and the end wall is no way at all: the wall is closed there.
    if (g !== null && g < HEAD.slot && free(v + way * g / 2, .3) && free(v - way * .3, .3) && !free(v - way * .3, -.35)) { out.push(way < 0 ? {i, end: -1, fill: true, a: v - g + IN, b: v} : {i, end: 1, fill: true, a: v, b: v + g - IN}); continue; }
    if (g === null || g < HEAD.least || g > HEAD.most || ![[v + way * g / 2, .3], [v + way * g / 2, -.35], [v - way * .3, .3]].every(q => free(...q)) || free(v - way * .3, -.35)) continue; out.push(way < 0 ? {i, end: -1, a: v - g + IN, b: v - face} : {i, end: 1, a: v + face, b: v + g - IN}); }
  for (let i = 1; i < runs.length; i++) { const [p, q] = [runs[i - 1], runs[i]], g = q.a - p.b, m = (p.b + q.a) / 2; if (g < HEAD.least || g > HEAD.most || ![[m, .3], [m, -.35], [p.b - .3, .3], [q.a + .3, .3]].every(v => free(...v)) || free(p.b - .3, -.35) || free(q.a + .3, -.35)) continue; out.push({i, a: p.b + face, b: q.a - face}); }
  return out.sort((p, q) => p.i - q.i);
}
// What of a head is seen from the side passage: its back and its under side.
export function backOfHead(g, p, q, z0, tall, ground = () => 0) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], r = [e[1], -e[0]], B = HEAD.back, at = (v, o) => [v[0] - r[0] * o, v[1] - r[1] * o]; g.mat(PAINT);
  g.panel(at(q, B), at(p, B), z0 + HEAD.hi, z0 + tall, {step: .85, map: v => v, ground: s => ground(l - s), rows: [.05, .12], cols: [.1, l - .1]});
  const P = (v, o, s) => [...at(v, o), z0 + HEAD.hi + ground(s)], n = [0, 0, -1], I = [P(p, 0, 0), P(q, 0, l), P(q, B, l), P(p, B, 0)].map((c, i) => g.vertex(c, n, [i === 1 || i === 2 ? l : 0, i > 1 ? B : 0])); g.tri(I[0], I[2], I[1]); g.tri(I[0], I[3], I[2]);
}

// openings: [{a, b, lo, hi}] along the wall; ground(s): how the floor rises; top: foot of the cove over the floor;
// turn: [at p, at q], true where the wall goes on round an outer corner; crossed: as in cabins.mjs; k: how far all
// stands out, less than 1 in the narrow ways between the engine casings.
// plain: where a bell board hangs (boardsOn): a plain field between two pilasters. seam: [at p, at q], true where the wall is
// carried on by another in the same line, and a pilaster covers the joint.
export function passageWall(g, p, q, z0, tall, {openings = [], ground = () => 0, top, turn = [false, false], crossed = [], k = 1, plain = [], seam = [false, false]} = {}) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1e-3) return 0;
  const W = WALL, e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], r = [e[1], -e[0]], P = (s, t, o) => [p[0] + e[0] * s + r[0] * o * k, p[1] + e[1] * s + r[1] * o * k, z0 + t + ground(s)], N = (s, t, o) => { const h = Math.hypot(s, t, o) || 1; return [(e[0] * s + r[0] * o) / h, (e[1] * s + r[1] * o) / h, t / h]; };
  // Four corners as [s, t, out] with their normals in the same frame; turned so that it looks the way they do.
  const face = (C, M, uv = C.map(c => [c[0], c[1]])) => {
    const [a, b, c] = C, u = [0, 1, 2].map(i => b[i] - a[i]), v = [0, 1, 2].map(i => c[i] - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = M[0];
    const I = C.map((c, i) => g.vertex(P(...c), N(...M[i]), uv[i])), same = n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0; // s, t, out is a right-handed frame: along, up, and out to the right of the wall
    if (same) { g.tri(I[0], I[1], I[2]); g.tri(I[0], I[2], I[3]); } else { g.tri(I[0], I[2], I[1]); g.tri(I[0], I[3], I[2]); }
  };
  // `stop`: no opening but the end of the wall in the mouth of a wider passage; its mouldings stop short of the head there.
  const doors = openings.filter(o => !o.stop && o.lo < .2 && o.hi > 1.5 && o.b - o.a > .3), crown = top - W.crown;
  g.mat(PAINT);
  // The board all of it stands on. Light is worked out at its points, so none lies under a moulding, in a corner or beside a door.
  g.panel(p, q, z0, z0 + tall, {step: .85, map: v => v, ground, openings: openings.filter(o => !o.stop), rows: [.20, .30, .55, .73, .84, .955, 1.08, 1.55, crown - W.under - .09, tall - .08].filter((v, i, L) => !i || v > L[i - 1] + .02),
    cols: [.09, l - .09, ...crossed, ...openings.flatMap(o => [o.a - W.arch - .035, o.b + W.arch + .035])].filter(v => v > .02 && v < l - .02)});
  // Normals of the points of an outline, rounded where it bends little. `out`: which of its two sides is seen.
  const normals = (L, flip) => { const S = L.slice(1).map((b, i) => { const d = [b[0] - L[i][0], b[1] - L[i][1]], h = Math.hypot(...d) || 1; return flip ? [-d[1] / h, d[0] / h] : [d[1] / h, -d[0] / h]; }); return S.map((n, i) => [i - 1, i + 1].map(j => { const m = S[j]; if (!m || m[0] * n[0] + m[1] * n[1] < .55) return n; const v = [n[0] + m[0], n[1] + m[1]], h = Math.hypot(...v); return [v[0] / h, v[1] / h]; })); };
  // A moulding round a panel, mitred at its corners.
  const MARKS = [.55, 1.08, 1.55], BESIDE = besideBoxes(p, q, z0);
  // Where a level side from u to v has points, as parts of its length: its ends, a few on the way, and those beside a box, clear of the mitres.
  const parts = (u, v, T) => [...T, ...BESIDE.filter(s => s > Math.min(u, v) + .06 && s < Math.max(u, v) - .06).map(s => (s - u) / (v - u))].sort((x, y) => x - y);
  const ring = (a, b, lo, hi, L) => {
    const M = normals(L, true), at = d => [[a + d, lo + d], [b - d, lo + d], [b - d, hi - d], [a + d, hi - d]], O = at(0);
    for (let j = 1; j < L.length; j++) { const [u, v] = [L[j - 1], L[j]], A = at(u[0]), B = at(v[0]);
      for (let i = 0; i < 4; i++) { const n = (i + 1) % 4, inw = [[0, 1], [-1, 0], [0, -1], [1, 0]][i], T = i % 2 ? [0, ...MARKS.filter(t => t > lo + .15 && t < hi - .15).map(t => (t - A[i][1]) / (A[n][1] - A[i][1])).sort((x, y) => x - y), 1] : parts(O[i][0], O[n][0], b - a > .7 ? [0, .5, 1] : [0, 1]), pt = (R, t, o) => [i % 2 === 0 && t > 0 && t < 1 ? O[i][0] + (O[n][0] - O[i][0]) * t : R[i][0] + (R[n][0] - R[i][0]) * t, R[i][1] + (R[n][1] - R[i][1]) * t, o], nn = q => [inw[0] * q[0], inw[1] * q[0], q[1]];
        for (let c = 1; c < T.length; c++) face([pt(A, T[c - 1], u[1]), pt(A, T[c], u[1]), pt(B, T[c], v[1]), pt(B, T[c - 1], v[1])], [nn(M[j - 1][0]), nn(M[j - 1][0]), nn(M[j - 1][1]), nn(M[j - 1][1])]); } }
  };
  // A moulding along the wall from a to b with its foot at t; closed at an end that stands free, mitred round an outer corner.
  const along = (L, t, a, b, shut, mitre) => {
    if (b - a < .012) return; const M = normals(L, false), n = Math.max(1, Math.ceil((b - a) / .9)), S = [0, ...(b - a > .45 ? [.10] : []), ...Array.from({length: n - 1}, (_, i) => (b - a) * (i + 1) / n), ...(b - a > .45 ? [b - a - .10] : []), b - a].filter(v => v === 0 || v === b - a || !BESIDE.some(s => Math.abs(s - a - v) < .03)).concat(BESIDE.map(s => s - a).filter(v => v > .01 && v < b - a - .01)).sort((x, y) => x - y).filter((v, i, L) => !i || v - L[i - 1] > .03 || v === b - a || BESIDE.some(s => Math.abs(s - a - v) < 1e-9));
    const pt = (i, [o, h]) => [a + S[i] + (i === 0 && mitre[0] ? -o : 0) + (i === S.length - 1 && mitre[1] ? o : 0), t + h, o];
    for (let j = 1; j < L.length; j++) for (let i = 1; i < S.length; i++) { const nn = q => [0, q[1], q[0]]; face([pt(i - 1, L[j - 1]), pt(i, L[j - 1]), pt(i, L[j]), pt(i - 1, L[j])], [nn(M[j - 1][0]), nn(M[j - 1][0]), nn(M[j - 1][1]), nn(M[j - 1][1])]); }
    for (const [i, s] of [[0, -1], [S.length - 1, 1]]) if (shut[s < 0 ? 0 : 1]) for (let j = 1; j < L.length; j++) if (L[j][1] - L[j - 1][1] > 1e-6) { const m = [s, 0, 0]; face([[...pt(i, L[j - 1])], [...pt(i, L[j])], [a + S[i], t + L[j][1], 0], [a + S[i], t + L[j - 1][1], 0]], [m, m, m, m]); }
  };
  // Runs past the doors: from one architrave to the next.
  const runs = (low, high, off) => { const cut = openings.filter(o => o.lo - (o.lo < .2 ? 0 : .06) < high && (o.stop || o.hi + off > low)).map(o => [o.a - W.arch, o.b + W.arch]).sort((x, y) => x[0] - y[0]), out = []; let at = 0, first = true; for (const [u, v] of cut) { if (u > at) out.push([at, u, !first, true]); at = Math.max(at, v); first = false; } if (l > at) out.push([at, l, !first, false]); return out; };
  const strip = (L, t, off) => { for (const [a, b, s0, s1] of runs(t, t + L.at(-1)[1], off)) along(L, t, a, b, [s0, s1], [a === 0 && turn[0], b === l && turn[1]]); };
  strip(SKIRT, 0, 0); strip(CAP, W.cap[0], 0); strip(CROWN, crown, -.02);
  // A flat post, proud of the wall: front and both sides.
  const post = (a, b, lo, hi, o) => { const T = [lo, ...MARKS.filter(t => t > lo + .12 && t < hi - .12), hi]; for (let i = 1; i < T.length; i++) { const [u, v] = [T[i - 1], T[i]]; face([[a, u, o], [b, u, o], [b, v, o], [a, v, o]], Array(4).fill([0, 0, 1])); face([[a, u, 0], [a, u, o], [a, v, o], [a, v, 0]], Array(4).fill([-1, 0, 0])); face([[b, u, 0], [b, u, o], [b, v, o], [b, v, 0]], Array(4).fill([1, 0, 0])); } };
  const lid = (a, b, t, o, up) => face([[a, t, 0], [b, t, 0], [b, t, o], [a, t, o]], Array(4).fill([0, up, 0]));
  // An architrave goes round each door, on a plain block at the floor that takes the end of the skirting.
  for (const o of doors) {
    const h = Math.min(W.arch, crown - o.hi - .002), kt = h / W.arch, M = normals(ARCH, true); if (kt < .25) continue;
    for (let j = 1; j < ARCH.length; j++) { const [u, v] = [ARCH[j - 1], ARCH[j]], n = i => M[j - 1][i], foot = .17;
      for (const s of [-1, 1]) { const x = w => s < 0 ? o.a - w[0] : o.b + w[0], T = [foot, .55, 1.08, 1.55, null], y = (t, w) => t ?? o.hi + w[0] * kt; if (s < 0 ? o.a < .02 : o.b > l - .02) continue; for (let i = 1; i < T.length; i++) face([[x(u), y(T[i - 1], u), u[1]], [x(u), y(T[i], u), u[1]], [x(v), y(T[i], v), v[1]], [x(v), y(T[i - 1], v), v[1]]], [0, 0, 1, 1].map(i => [n(i)[0] * s, 0, n(i)[1]])); }
      const X = w => [Math.max(0, o.a - w[0]), Math.min(l, o.b + w[0])], [a, b] = [X(u), X(v)], ya = o.hi + u[0] * kt, yb = o.hi + v[0] * kt; for (const [c, d] of [[0, .5], [.5, 1]]) { const m = ([p, q], t) => p + (q - p) * t; face([[m(a, c), ya, u[1]], [m(a, d), ya, u[1]], [m(b, d), yb, v[1]], [m(b, c), yb, v[1]]], [0, 0, 1, 1].map(i => [0, n(i)[0], n(i)[1]])); } }
    for (const [a, b] of [[o.a - W.arch - .004, o.a + .003], [o.b - .003, o.b + W.arch + .004]]) if (a > -.01 && b < l + .01) { post(a, b, 0, .172, .0285); lid(a, b, .172, .0285, 1); }
    // Where a deck is high enough: the short panel over the door (hw_49).
    const lo = o.hi + h + .05, hi = crown - .05; if (hi - lo > .14 && o.b - o.a > .4) ring(o.a, o.b, lo, hi, BOLD);
  }
  let n = 0; const all = stops(l, openings, plain), hi = crown - W.under;
  const pilaster = m => { const u = m - W.post / 2, v = m + W.post / 2; post(u, v, W.skirt, W.cap[0] + .002, W.proud); post(u, v, W.cap[1] - .001, crown, W.proud);
    // Its cap, and the block of the cornice that breaks forward over it.
    post(u - .009, v + .009, crown - .034, crown - .020, W.proud + .008); lid(u - .009, v + .009, crown - .034, W.proud + .008, -1); lid(u - .009, v + .009, crown - .020, W.proud + .008, 1);
    along(CROWN.map(([o, t]) => [o + W.proud, t]), crown, u - .006, v + .006, [true, true], [false, false]); };
  if (seam[0]) pilaster(0); if (seam[1]) pilaster(l);
  // The two pilasters beside a plain field, where no door or corner takes their place, and the low panel under it.
  for (const [a, b] of plain) { const clear = m => m > W.post && m < l - W.post && !openings.some(o => m > o.a - W.arch - W.post / 2 && m < o.b + W.arch + W.post / 2); for (const m of [a, b]) if (clear(m)) pilaster(m);
    const [u, v] = [Math.max(a, 0) + W.beside, Math.min(b, l) - W.beside]; if (v - u > W.least && !openings.some(o => o.a - W.arch < v && o.b + W.arch > u)) { ring(u, v, ...W.low, BOLD); if (v - u > .34) ring(u + .066, v - .066, W.low[0] + .066, W.low[1] - .066, FINE); } }
  for (const L of all) for (const [i, [a, b]] of L.entries()) {
    ring(a, b, ...W.low, BOLD); ring(a, b, W.tall, hi, BOLD); n++;
    if (b - a > .34) { ring(a + .066, b - .066, W.low[0] + .066, W.low[1] - .066, FINE); ring(a + .060, b - .060, W.tall + .060, hi - .060, FINE); }
    if (i) pilaster((L[i - 1][1] + a) / 2);
  }
  return n;
}
