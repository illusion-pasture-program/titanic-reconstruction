// The trial of drawn relief: one door and one bolted door frame, each drawn,
// modelled and mixed, in six cells that are alike: same lamp, same window.
// Built only by fresh/relief.mjs. Sizes in mm come from textures/relief.json,
// which textures/relief.py writes, so all three versions are of one design.
//
// In a cell the piece stands on the wall y = 0 and is seen from y > 0. x runs
// to the LEFT of whoever looks at it. X() takes mm from the left edge.
import {readFileSync} from 'node:fs';
import {place, sub} from '../core.mjs';

const R = JSON.parse(readFileSync(new URL('../../textures/relief.json', import.meta.url), 'utf8'));
const {door: D, frame: F, wall: W, at: AT} = R;
const STEP = .3, W2 = 2.4, DEEP = 3, HIGH = 2.64, HOME = [138.7, -10.4, 22.473], PITCH = 3.4;
export const KINDS = ['drawn', 'modelled', 'mixed'];
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);

const EV = {
  door: {evidence: 'H1728 (Harland & Wolff), Titanic B-58, entry door at the left edge; opening .72 from the plan of B deck', status: 'photograph', note: 'Read by proportion. Left fifth mirrored: the picture cuts it off. Depth of relief, metal and gilt are inferred.'},
  frame: {evidence: 'H1598 (Harland & Wolff), Olympic, alleyway, May 1911', status: 'sister', ship: 'Olympic', note: 'Bolts spaced by proportion from an opening of .78, which is inferred. Heights of bolt heads from the size of nut.'},
  wall: {evidence: 'H1598 (Harland & Wolff), Olympic, far wall of the alleyway, May 1911', status: 'sister', ship: 'Olympic', note: 'Scaled by the door in it. That the outline is a rib, and its depth, are inferred.'},
};

// A piece of a drawn layer over the rectangle `box` of its sheet, or part of it.
const uvOf = name => { const p = AT[name], [x0, y0, x1, y1] = p.box, [u0, u1] = p.u, [v0, v1] = p.v;
  return p.turn ? (x, y) => [u1 - (y - y0) / (y1 - y0) * (u1 - u0), v0 + (x - x0) / (x1 - x0) * (v1 - v0)] : (x, y) => [u0 + (x - x0) / (x1 - x0) * (u1 - u0), v0 + (y - y0) / (y1 - y0) * (v1 - v0)]; };

// Tools for one piece `w` mm wide whose foot is at `z` and face at `y`.
function tools(g, w, y = 0, z = 0, left = w / 2000) {
  const X = x => left - x / 1000, Z = v => z + v / 1000, P = (x, v, out = 0) => [X(x), y + out / 1000, Z(v)];
  const sheet = (x0, y0, x1, y1, out = 0, uv, step = STEP) => g.quad(P(x0, y0, out), [(x0 - x1) / 1000, 0, 0], [0, 0, (y1 - y0) / 1000], {step, ...(uv && {uv: (s, t) => uv(x0 + s * 1000, y0 + t * 1000)})});
  // The light of a point is smoothed with that of its neighbours on the same
  // face, so where two pieces of one door meet, a step showed. Points close to
  // the edges keep the smoothing short there.
  const drawn = (name, box = AT[name].box, out = 0, dx = 0, dy = 0) => {
    g.mat(AT[name].layer); const f = uvOf(name), [a, b, c, d] = box, e = Math.min(12, (d - b) / 5);
    g.fill([[a, b], [c, b], [c, d], [a, d]], ([x, v]) => P(x + dx, v + dy, out), {step: STEP * 1000, rows: [b + e, b + 4 * e, d - 4 * e, d - e], uv: ([x, v]) => f(x, v)});
  };
  // Moulding inward from a rectangle: [[inward, out], ...] in mm.
  const mould = (x0, y0, x1, y1, line) => g.mould(line.map(([t, h]) => [-t / 1000, h / 1000]), [P(x1, y0), P(x1, y1), P(x0, y1), P(x0, y0)], {closed: true, up: [0, 1, 0], step: STEP});
  const box = (x0, y0, x1, y1, h, bevel = 1) => g.box(P(x1, y0, -1), P(x0, y1, h), {bevel: bevel / 1000, step: STEP, skip: '-y'});
  // Turned work whose axis comes out of the wall.
  const round = (x, v, line, n = 16) => g.at(place(X(x), y, Z(v), Math.PI / 2, {tilt: Math.PI / 2}), () => g.turn(line.map(([r, h]) => [Math.max(r, .01) / 1000, h / 1000]), n));
  // A low dome with a long outline: berries, leaves, the knob.
  const dome = (x, v, a, b, h, {turn = 0, from = 0, n = 8, rows = 3} = {}) => {
    const c = Math.cos(turn), s = Math.sin(turn);
    g.loft(range(0, 1, rows).map(t => { const k = Math.cos(t * Math.PI / 2 * .999), up = from + h * Math.sin(t * Math.PI / 2); return Array.from({length: n}, (_, i) => { const q = i / n * 2 * Math.PI, u = a * k * Math.cos(q), w = b * k * Math.sin(q); return P(x + u * c - w * s, v + u * s + w * c, up); }); }), {closeU: true});
  };
  const bars = (x0, y0, x1, y1, w, h = .4) => { for (const b of [[x0, y0, x1, y0 + w], [x0, y1 - w, x1, y1], [x0, y0 + w, x0 + w, y1 - w], [x1 - w, y0 + w, x1, y1 - w]]) sheet(...b, h, undefined, 1); };
  return {X, Z, P, sheet, drawn, mould, box, round, dome, bars};
}

// --- the door ------------------------------------------------------------------
const quarter = (n, f) => range(0, 1, n).slice(1).map(f);
// The same outline as mould() in relief.py.
const MOULD = [[0, 0], ...quarter(3, t => [5 * t, D.stand * Math.sqrt(1 - (1 - t) ** 2)]), [8, D.stand], ...quarter(5, t => [8 + 14 * t, D.stand - (D.stand + D.sink - 2) * Math.sqrt(1 - (1 - t) ** 2)]), [31, 2 - D.sink], [31.3, -D.sink], [42, -D.sink]];

function leafFace(g, t) {
  const {sheet, mould, dome, bars} = t, holes = [D.upper, D.lower];
  g.mat('reliefWhite');
  for (const b of [[0, 0, D.w, D.lower[1]], [0, D.lower[1], D.lower[0], D.upper[3]], [D.lower[2], D.lower[1], D.w, D.upper[3]], [0, D.upper[3], D.w, D.h], [D.lower[0], D.lower[3], D.lower[2], D.upper[1]]]) sheet(...b);
  for (const [x0, y0, x1, y1] of holes) {
    g.mat('reliefWhite'); mould(x0, y0, x1, y1, MOULD);
    g.mat('reliefLine'); bars(x0 - 3, y0 - 3, x1 + 3, y1 + 3, 2.4);
    for (const [a, b] of [[[x0 + 27, y0 + 27], [x1 - 27, y0 + 27]], [[x0 + 27, y1 - 27], [x1 - 27, y1 - 27]], [[x0 + 27, y0 + 27], [x0 + 27, y1 - 27]], [[x1 - 27, y0 + 27], [x1 - 27, y1 - 27]]]) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 16), turn = b[1] > a[1] ? Math.PI / 2 : 0, at = k => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
      for (let k = 0; k <= n; k++) {
        g.mat('reliefWhite'); dome(...at(k), 2.6, 2.6, 2.2, {from: 2 - D.sink, n: 6, rows: 2});
        if (k < n) { g.mat('reliefLine'); dome(...at(k + .5), 5, 2.4, 2.4, {from: 2 - D.sink, turn, n: 6, rows: 2}); }
      }
    }
  }
  // Upper field with its line.
  g.mat('reliefWhite'); const [a, b, c, d] = D.upper; sheet(a + 42, b + 42, c - 42, d - 42, -D.sink);
  g.mat('reliefLine'); const S = D.string, N = D.notch; bars(...S, D.line, .4 - D.sink);
  for (const x of [S[0], S[2] - N]) for (const y of [S[1], S[3] - N]) bars(x, y, x + N, y + N, D.line, .5 - D.sink);
  for (const x of [S[0], S[2] - D.spot]) for (const y of [S[1], S[3] - D.spot]) sheet(x, y, x + D.spot, y + D.spot, .6 - D.sink);
  // Slats.
  const [x0, y0, x1, y1] = D.slats, L = D.lower, q = (x1 - x0) / D.n;
  g.mat('reliefWhite'); for (const f of [[L[0] + 42, L[1] + 42, L[2] - 42, y0], [L[0] + 42, y1, L[2] - 42, L[3] - 42], [L[0] + 42, y0, x0, y1], [x1, y0, L[2] - 42, y1]]) if (f[3] > f[1]) sheet(...f, -D.sink);
  g.mat('reliefBand'); sheet(x0, y0, x1, y1, -D.sink - 14);
  for (let i = 0; i < D.n; i++) {
    const l = x0 + i * q + D.gap, h = x0 + (i + 1) * q, e = D.lean / 2, o = -D.sink;
    g.mat('reliefWhite');
    const p = (x, y, k) => t.P(x, y, o + k);
    g.quad(p(l, y0, -e), sub(p(h, y0, e), p(l, y0, -e)), [0, 0, (y1 - y0) / 1000], {step: STEP});
    g.quad(p(h, y0, e), sub(p(h, y0, e - 7), p(h, y0, e)), [0, 0, (y1 - y0) / 1000], {step: STEP});
    g.quad(p(l, y0, -e - 6), sub(p(l, y0, -e), p(l, y0, -e - 6)), [0, 0, (y1 - y0) / 1000], {step: STEP});
  }
  // Band on the lock rail: a running stem with leaves.
  const B = D.band, m = (B[1] + B[3]) / 2;
  g.mat('reliefBand'); sheet(...B, .3); g.mat('reliefLine'); bars(...B, 1.2, .6);
  g.mat('reliefWhite');
  g.tube(range(B[0] + 6, B[2] - 6, 66).map(x => t.P(x, m + D.wave * Math.sin((x - B[0]) / D.turn * Math.PI), .6)), .0012, 5);
  for (let k = 0; k < (B[2] - B[0]) / D.turn - .5; k++) { const x = B[0] + (k + .5) * D.turn, up = k % 2 ? -1 : 1; for (const s of [-1, 1]) { const a = Math.atan2(up * .64, s * .77); dome(x + s * .5 + 8.5 * Math.cos(a), m - up * 9 + 8.5 * Math.sin(a), 8.5, 3.5, 1.4, {turn: a, from: .3, n: 6, rows: 2}); } dome(x, m - up * 13, 4.5, 4.5, 1.8, {from: .3, n: 6, rows: 2}); }
}
// What stands out more than 10 mm. The mixed version has these as well.
function furniture(g, t, plates) {
  const {box, round, dome} = t, [kx, ky] = D.knob, [bx, by] = D.button, a = D.plate, m = (a[0] + a[2]) / 2;
  g.mat('reliefBrass');
  if (plates) {
    box(...D.case, 4, 1.5); box(a[0] + 8, a[1] + 18, a[2] - 8, a[3] - 18, 4, 1.5);
    for (const [y, k] of [[a[1] + 18, -1], [a[3] - 18, 1]]) { dome(m, y, 28, 15, 4, {n: 16, rows: 2}); round(m, y + k * 11, [[9, -1], [9, 3], [7.5, 4], [0, 4]], 12); }
    for (const [x, y] of [[m, a[1] + 9], [m, a[3] - 9], [D.case[0] + 7, D.case[1] + 7], [D.case[0] + 7, D.case[3] - 7]]) round(x, y, [[3.2, 4], [2.6, 4.8], [0, 5]], 8);
  }
  round(kx, ky, [[17, 3], [16, 7], [8, 8], [8, 14]], 16); dome(kx, ky, 15, 24, 24, {from: 12, n: 16, rows: 6}); g.loft([12, 14].map((o, i) => Array.from({length: 16}, (_, j) => t.P(kx + 15 * (i ? 1 : .6) * Math.cos(j / 16 * 2 * Math.PI), ky + 24 * (i ? 1 : .6) * Math.sin(j / 16 * 2 * Math.PI), o - 2 + i * 0))), {closeU: true});
  round(bx, by, [[11, 3], [10, 6], [0, 6.5]], 14); dome(bx, by, 9, 4, 9, {from: 5, n: 10});
  g.mat('reliefLine'); round(...D.bolt, [[9, 0], [8, 2], [4, 2.5]], 12); dome(...D.bolt, 5.5, 5.5, 5.5, {from: 2, n: 10});
  g.mat('reliefRubber'); round(...D.stop, [[21, 0], [20, 5], [17, 6.5], [13, 7], [13, 12], [5, 12.5], [5, 9.5], [0, 9.5]], 18);
}
function header(g, t) {
  const {sheet, box, dome, bars, P} = t, [x0, y0, x1, y1] = D.grille, slots = [], n = Math.floor((x1 - x0 - 24) / 16), l = (y1 - y0 - 28 - 7) / 2;
  for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const x = (x0 + x1) / 2 + (i - (n - 1) / 2) * 16; slots.push([x - 3.5, y0 + 14 + k * (l + 7), x + 3.5, y0 + 14 + k * (l + 7) + l]); }
  g.mat('reliefWhite');
  g.fill([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], ([x, y]) => P(x, y, 3), {holes: slots, step: 1000});      // no cut line: one through a slot closed it
  g.mat('dark'); sheet(x0 + 2, y0 + 2, x1 - 2, y1 - 2, -9);      // the wall is cut open here: doorWall
  g.mat('reliefWhite'); for (const [a, b, c, d] of slots) { g.quad(P(a, b, 3), [0, -.008, 0], [0, 0, (d - b) / 1000], {step: 1, back: true}); g.quad(P(c, b, 3), [0, -.008, 0], [0, 0, (d - b) / 1000], {step: 1}); g.quad(P(a, b, 3), [(a - c) / 1000, 0, 0], [0, -.008, 0], {step: 1, back: true}); }
  for (const [a, b, c, d] of [[x0, y0, x1, y0 + .1], [x0, y1 - .1, x1, y1], [x0, y0, x0 + .1, y1], [x1 - .1, y0, x1, y1]]) box(a, b, c, d, 3, 0);
  for (const T of D.tablet) {
    const m = (T[0] + T[2]) / 2, h = T[3] - T[1], at = f => T[1] + h * f;
    g.mat('reliefWhite'); sheet(...T, .3); g.mat('reliefLine'); bars(T[0] + 5, T[1] + 5, T[2] - 5, T[3] - 5, 2.2, .6);
    for (const k of [-1, 1]) { for (const [a, r, w] of [[Math.PI / 2 - k * 1.05, 17, 5], [-Math.PI / 2 + k * .95, 15, 4.5]]) dome(m + r * Math.cos(a), at(.6) + r * Math.sin(a), r, w, 2.6, {turn: a}); for (let i = 0; i < 5; i++) dome(m + k * 22 + 5 * Math.cos(i * 1.257), at(.76) + 5 * Math.sin(i * 1.257), 5, 4, 3, {turn: i * 1.257, n: 6, rows: 2}); }
    for (let i = 0; i < 6; i++) dome(m + 8 * Math.cos(i * 1.047), at(.62) + 8 * Math.sin(i * 1.047), 7, 5, 4.5, {turn: i * 1.047, n: 6, rows: 2}); dome(m, at(.62), 4, 4, 6, {n: 6});
    for (let i = 0; i < 3; i++) for (const a of [-.5, 0, .5]) dome(m + 6 * Math.sin(a), at(.46) - i * 11 - 6 * Math.cos(a), 7, 3.2 - .4 * i, 2.2, {turn: -Math.PI / 2 + a, n: 6, rows: 2});
  }
}
function door(g, how) {
  const leaf = tools(g, D.w, -.014, .008), top = tools(g, D.w, 0, .008);
  if (how === 'modelled') { leafFace(g, leaf); furniture(g, leaf, true); header(g, top); }
  else {
    leaf.drawn('doorUp'); leaf.drawn('doorLow');
    // The lock lies finer on the sheet than the door, so it has faces of its own.
    const L = D.lock, C = D.case, P = D.plate, f = uvOf('lock'), uv = (x, y) => f(x - L[0], y - L[1]);
    g.mat(AT.lock.layer); leaf.sheet(...C, .6, uv);
    // The finger plate with the outline of its ends.
    const [a, b, c, d] = P, m = (a + c) / 2, ring = []; const arc = (x, y, r, s, q0, q1, n) => range(q0, q1, n).forEach(q => ring.push([x + r * Math.cos(q), y + s * Math.sin(q)]));
    arc(m, d - 18, 28, 15, -.35, 1.15, 5); arc(m, d - 7, 9, 9, .3, Math.PI - .3, 6); arc(m, d - 18, 28, 15, Math.PI - 1.15, Math.PI + .35, 5);
    arc(m, b + 18, 28, 15, Math.PI - .35, Math.PI + 1.15, 5); arc(m, b + 7, 9, 9, Math.PI + .3, 2 * Math.PI - .3, 6); arc(m, b + 18, 28, 15, -1.15, .35, 5);
    const mid = g.vertex(leaf.P(m, (b + d) / 2, .8), [0, 1, 0], uv(m, (b + d) / 2)), v = ring.map(q => g.vertex(leaf.P(...q, .8), [0, 1, 0], uv(...q)));
    v.forEach((p, i) => g.tri(mid, p, v[(i + 1) % v.length]));
    top.drawn('grille', AT.grille.box, .5, D.grille[0], D.grille[1]); for (const T of D.tablet) top.drawn('tablet', AT.tablet.box, .3, T[0], T[1]);
    if (how === 'mixed') furniture(g, leaf, false);
  }
}
// Round every door: a plain moulded architrave and the wall.
function doorWall(g, how) {
  const o = .36, h = 2.02, wall = [[-W2, 0], [W2, 0], [W2, HIGH], [-W2, HIGH]], G = D.grille, at = (v, k) => (v + k) / 1000;
  const vent = [at(G[0], 4) - D.w / 2000, at(G[1], 4) + .008, at(G[2], -4) - D.w / 2000, at(G[3], -4) + .008];
  g.mat('reliefWhite'); g.fill(wall, ([x, z]) => [-x, 0, z], {holes: [[-o, 0, o, h], ...(how === 'modelled' ? [vent] : [])], step: STEP});
  g.mould([[.06, 0], [.055, .02], [.04, .02], [.035, .014], [.012, .014], [0, .008], [0, -.02]], [[-o, 0, 0], [-o, 0, h], [o, 0, h], [o, 0, 0]], {up: [0, 1, 0], step: STEP});
  g.mat('dark'); g.quad([o, -.05, 0], [-2 * o, 0, 0], [0, 0, h], {step: 1});
}

// --- the bolted frame and the pressed wall -------------------------------------
export const boltTurn = k => k * .37 % (Math.PI / 3);
function bolts(g, t) {
  const r = F.flats / 2, R = r / Math.cos(Math.PI / 6), h = F.head;
  [...F.left, ...F.right, ...F.over].forEach(([x, y], k) => {
    const hex = (q, o) => Array.from({length: 6}, (_, i) => { const a = boltTurn(k) + (i + .5) * Math.PI / 3; return t.P(x + q * Math.cos(a), y + q * Math.sin(a), o); });
    const [a, b, c] = [hex(R, -1), hex(R, h - 3), hex(R * .86, h)];
    g.loft([a, b, c], {closeU: true, creaseRow: [1], creaseCol: [0, 1, 2, 3, 4, 5]});
    const m = g.vertex(t.P(x, y, h), [0, 1, 0], [0, 0]), v = c.map(p => g.vertex(p, [0, 1, 0], [0, 0])); v.forEach((p, i) => g.tri(m, p, v[(i + 1) % 6]));
    t.round(x, y, [[F.rod / 2, h - .5], [F.rod / 2, h + F.end - 2], [F.rod / 2 - 2, h + F.end], [0, h + F.end]], 10);
  });
}
function frame(g, t, how) {
  const {a, b, top, r, w, h} = F, arc = (x, s) => range(0, Math.PI / 2, 6).map(q => [x + s * r * Math.cos(q), top - r + r * Math.sin(q)]);
  const corner = uv => { for (const [x, s] of [[a + r, -1], [b - r, 1]]) { const p = [x + s * r, top], n = [0, 1, 0], c = g.vertex(t.P(...p), n, uv ? uv(...p) : [0, 0]), v = arc(x, s).map(q => g.vertex(t.P(...q), n, uv ? uv(...q) : [0, 0])); for (let i = 1; i < v.length; i++) if (s < 0) g.tri(c, v[i - 1], v[i]); else g.tri(c, v[i], v[i - 1]); } };
  // Depth of the opening, the same for all.
  const path = [[a, 0], ...arc(a + r, -1), ...arc(b - r, 1).reverse(), [b, 0]], e = how === 'modelled' ? 6 : 0;
  g.mat('reliefSteel'); g.loft([0, 1].map(k => path.map(p => t.P(...p, k ? -110 : -e))), {flip: true});
  if (how === 'modelled') {
    // Rounded edge, then the plate.
    const out = (p, d) => { const x = p[0] < a + r ? a + r : p[0] > b - r ? b - r : p[0], y = Math.min(p[1], top - r), dx = p[1] > top - r ? p[0] - x : p[0] < (a + b) / 2 ? -1 : 1, dy = p[1] > top - r ? p[1] - y : 0, l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * d, p[1] + dy / l * d]; };
    g.loft(range(0, Math.PI / 2, 4).map(q => path.map(p => t.P(...out(p, 6 - 6 * Math.cos(q)), -6 + 6 * Math.sin(q)))));
    g.loft([6, 26].map(d => path.map(p => t.P(...out(p, d)))));
    const s = 26 - .5;
    for (const q of [[0, 0, a - s, h], [b + s, 0, w, h], [a - s, top + s, b + s, h]]) t.sheet(...q);
    for (const [x, k] of [[a - s, 1], [b + s, -1]]) { const n = [0, 1, 0], c = g.vertex(t.P(x, top + s), n, [0, 0]), v = arc(k > 0 ? a + r : b - r, -k).map(p => g.vertex(t.P(...out(p, 26)), n, [0, 0])); for (let i = 1; i < v.length; i++) if (k > 0) g.tri(c, v[i - 1], v[i]); else g.tri(c, v[i], v[i - 1]); }
    t.box(0, F.strip, w, h, 2, 1); for (const [x, y] of F.screws) t.round(x, y, [[4.5, 1], [3.5, 3.8], [0, 4.5]], 8);
    bolts(g, t);
  } else {
    for (const n of ['leftUp', 'leftLow', 'rightUp', 'rightLow']) t.drawn(n);
    t.drawn('head', [a, top, b, h]); corner(uvOf('head'));
    if (how === 'mixed') { g.mat('reliefSteel'); bolts(g, t); }
  }
}
function wall(g, t, how) {
  if (how !== 'modelled') { t.drawn('wallUp'); t.drawn('wallLow'); return; }      // 8 mm: drawn in both
  g.mat('reliefSteel'); t.sheet(0, 0, W.pitch, W.h);
  const [x0, y0, x1, y1] = W.panel, r = W.r, k = W.rib, arc = (x, y, q) => range(q, q + Math.PI / 2, 5).map(a => t.P(x + r * Math.cos(a), y + r * Math.sin(a)));
  const path = [...arc(x1 - r, y0 + r, -Math.PI / 2), ...arc(x1 - r, y1 - r, 0), ...arc(x0 + r, y1 - r, Math.PI / 2), ...arc(x0 + r, y0 + r, Math.PI)];
  g.mould([[0, 0], [.15, .3], [.35, .8], [.5, 1], [.65, .8], [.85, .3], [1, 0]].map(([u, h]) => [-u * k / 1000, h * W.up / 1000]), path, {closed: true, up: [0, 1, 0], step: STEP});
}
const WIDE = F.w + 2 * W.pitch;
function frameWall(g) {
  const o = WIDE / 2000, h = F.h / 1000;
  g.mat('reliefSteel'); g.fill([[-W2, 0], [W2, 0], [W2, HIGH], [-W2, HIGH]], ([x, z]) => [-x, 0, z], {holes: [[-o, 0, o, h]], step: STEP});
}

// --- the cells -------------------------------------------------------------------
// A dark shell round a cell, open at the window only. Without it daylight came
// in round the first door and along the corners, and the six were not alike.
const PANE = [.25, .3, 2.75, 2.45];
function shell(g) {
  const o = .1, x = W2 + o, a = -.2, b = DEEP + o, u = -o, v = HIGH + o, [p, q, r, s] = PANE;
  g.mat('dark');
  g.quad([-x, a, u], [2 * x, 0, 0], [0, 0, v - u]); g.quad([-x, b, u], [2 * x, 0, 0], [0, 0, v - u]); g.quad([-x, a, u], [0, b - a, 0], [0, 0, v - u]);
  g.quad([-x, a, u], [2 * x, 0, 0], [0, b - a, 0]); g.quad([-x, a, v], [2 * x, 0, 0], [0, b - a, 0]);
  g.fill([[a, u], [b, u], [b, v], [a, v]], ([y, z]) => [x, y, z], {holes: [PANE], step: STEP});
  g.quad([W2, p, q], [o, 0, 0], [0, 0, s - q]); g.quad([W2, r, q], [o, 0, 0], [0, 0, s - q]); g.quad([W2, p, q], [o, 0, 0], [0, r - p, 0]); g.quad([W2, p, s], [o, 0, 0], [0, r - p, 0]);
}
const CELLS = ['door', 'frame'].flatMap(what => KINDS.map(how => ({what, how})));
export const views = {}, probes = {};
CELLS.forEach((c, i) => {
  c.at = [HOME[0], HOME[1] + PITCH * i, HOME[2]];
  const [x, y, z] = c.at, id = `relief-${c.what}-${c.how}`;
  // A little larger than the cell: on the very wall the page cannot tell in from out.
  probes[id] = {lo: [x - W2 - .06, y - .06, z - .06], hi: [x + W2 + .06, y + DEEP + .06, z + HIGH + .06],probe: [x, y + 1.6, z + 1.5]};
  // Near, the eye is on the lock and slats, or on the bolts of the left jamb
  // and the edge of the opening. From 2 m the whole piece.
  const near = c.what === 'door' ? [.05 - .2, .88] : [WIDE / 2000 - .12, 1.45], far = [0, 1.1];
  for (const [r, [tx, tz]] of [[.5, near], [2, far]]) for (const deg of [0, 70]) for (const light of ['lamp', 'day']) {
    const q = deg * Math.PI / 180, s = c.what === 'frame' && r < 1 ? -1 : 1;
    views[`${id}-${r * 100}-${deg}-${light}`] = {name: `${c.what}, ${c.how}, ${r} m, ${deg} degrees, ${light}`, group: 'Trial of relief', fov: r < 1 ? 62 : deg ? 50 : 64,
      eye: [x + tx + s * r * Math.sin(q), y + r * Math.cos(q), z + tz], target: [x + tx, y, z + tz], ...(light === 'lamp' ? {day: 0, lamp: 1, exposure: c.what === 'door' ? .6 : .72} : {day: 1, lamp: 0, exposure: 6})};
  }
});

export default function relief(s) {
  s.part({id: 'relief', name: 'Trial of drawn relief', parent: 'ship', material: 'reliefWhite', evidence: 'crew/TEXTURES.md: a trial, not a place in the ship', status: 'inferred', region: 'relief'});
  for (const c of CELLS) {
    const id = `relief/${c.what}-${c.how}`, frm = place(...c.at), steel = c.what === 'frame';
    s.part({id: id + '/room', name: 'Cell', parent: 'relief', material: 'reliefWhite', evidence: 'A trial, not a place in the ship', status: 'inferred'}, g => g.at(frm, () => {
      g.step = STEP; shell(g); (steel ? frameWall : doorWall)(g, c.how);
      g.mat('lino'); g.quad([-W2, 0, 0], [2 * W2, 0, 0], [0, DEEP, 0]);
      g.mat('deckhead'); g.quad([-W2, 0, HIGH], [0, DEEP, 0], [2 * W2, 0, 0]);
      g.mat(steel ? 'reliefSteel' : 'reliefWhite'); g.quad([-W2, DEEP, 0], [2 * W2, 0, 0], [0, 0, HIGH]);
      g.quad([-W2, 0, 0], [0, DEEP, 0], [0, 0, HIGH]);
      // Daylight comes from the left of whoever looks at the piece.
      g.fill([[0, 0], [DEEP, 0], [DEEP, HIGH], [0, HIGH]], ([y, z]) => [W2, y, z], {holes: [PANE], step: STEP, flip: true});
      // One lamp over the piece, .8 m out.
      g.mat('brass'); g.at(place(0, .8, HIGH), () => g.turn([[.05, -.055], [.11, -.045], [.125, -.012], [.13, 0]], 16)); g.mat('bulkhead'); g.at(place(0, .8, HIGH), () => g.turn([[0, -.135], [.05, -.127], [.09, -.098], [.105, -.05]], 16));
      g.lamp([0, .8, HIGH - .16], [1, .8, .56], 5, .07);
    }));
    if (steel) {
      s.part({id, name: `Door frame, ${c.how}`, parent: 'relief', material: 'reliefSteel', ...EV.frame}, g => g.at(frm, () => { g.step = STEP; frame(g, tools(g, F.w, 0, 0, WIDE / 2000), c.how); g.mat('reliefSteel'); }));
      s.part({id: id + '/wall', name: `Pressed wall, ${c.how}`, parent: 'relief', material: 'reliefSteel', ...EV.wall}, g => g.at(frm, () => { g.step = STEP; for (const k of [0, 1]) wall(g, tools(g, W.pitch, 0, 0, WIDE / 2000 - (F.w + k * W.pitch) / 1000), c.how); }));
      // Something dark beyond the opening.
      s.part({id: id + '/beyond', name: 'Dark beyond', parent: 'relief', material: 'dark', evidence: 'A trial, not a place in the ship', status: 'inferred'}, g => g.at(frm, () => g.quad([WIDE / 2000 - .1, -.111, 0], [-1, 0, 0], [0, 0, 2.05], {step: 1})));
    } else s.part({id, name: `Stateroom door, ${c.how}`, parent: 'relief', material: 'reliefWhite', ...EV.door}, g => g.at(frm, () => { g.step = STEP; door(g, c.how); }));
  }
}
