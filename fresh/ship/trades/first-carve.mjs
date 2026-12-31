// Carving of B-58 in real relief, so that it takes light and throws shade:
// the ribbon over an arch, the bow with its drop, the husks and the console of
// a door case, the garlands of the tablet, and the leaves on the dark door.
// All of it is read from H1728 at full size, by eye; how thick it stands is
// inferred from its shadows. Metres.
//
// A pen draws in a, to the right of whoever looks; b, up; c, out of the wall.
import {mix, clamp} from '../core.mjs';
import {range} from '../rooms/restaurant-lib.mjs';

const PI = Math.PI, {sin, cos, hypot} = Math, D = PI / 180;
const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], sub = (p, q) => p.map((v, i) => v - q[i]), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];

export function pen(g, map) {
  const o = map(0, 0, 0), out = sub(map(0, 0, 1), o);
  // A skin over rows of points. Its face looks out of the wall.
  const skin = (rows, both = false) => {
    const P = rows.map(r => r.map(p => map(...p))), R = P.length, C = P[0].length; let turn = 0;
    const N = P.map((r, i) => r.map((_, j) => { const n = cross(sub(P[i][Math.min(C - 1, j + 1)], P[i][Math.max(0, j - 1)]), sub(P[Math.min(R - 1, i + 1)][j], P[Math.max(0, i - 1)][j])), l = hypot(...n) || 1; turn += dot(n, out) / l; return n.map(v => v / l); }));
    for (const s of both ? [1, -1] : [1]) {
      const f = (turn < 0 ? -1 : 1) * s, V = P.map((r, i) => r.map((p, j) => { const n = N[i][j], ok = hypot(...n) > .5; return g.vertex(p, ok ? n.map(v => v * f) : out, [rows[i][j][0], rows[i][j][1]]); }));
      for (let i = 1; i < R; i++) for (let j = 1; j < C; j++) { const [a, b, c, d] = [V[i - 1][j - 1], V[i - 1][j], V[i][j], V[i][j - 1]]; if (f > 0) { g.tri(a, b, c); g.tri(a, c, d); } else { g.tri(a, c, b); g.tri(a, d, c); } }
    }
  };
  const leaf = (a, b, l, w, turn, {c = 0, h = w * .35, curl = h * .6, bend = 0, vein = true} = {}) => skin(range(0, 1, 5).map(t => {
    const u = w / 2 * Math.max(.03, sin(PI * Math.min(1, t * .9 + .10) ** .8)), s = bend * l * sin(PI * t), x = l * t, up = c + h * sin(PI * t * .8) + curl * t * t;
    return [-1, -.45, 0, .45, 1].map(k => [a + x * cos(turn) - (s + k * u) * sin(turn), b + x * sin(turn) + (s + k * u) * cos(turn), up + (Math.abs(k) === 1 ? -h * .55 : k || !vein ? h * .15 : -h * .22)]);
  }));
  const bead = (a, b, r, {c = 0, h = r, ry = r, n = 8, turn = 0} = {}) => skin([[0, 1], [.45, .84], [.8, .45], [1, -.1]].map(([q, up]) => range(0, 2 * PI, n).map(t => { const x = r * q * cos(t), y = ry * q * sin(t); return [a + x * cos(turn) - y * sin(turn), b + x * sin(turn) + y * cos(turn), c + h * up]; })));
  const rose = (a, b, r, {c = 0, n = 5, turn = 0} = {}) => { for (let i = 0; i < n; i++) { const t = turn + i * 2 * PI / n; bead(a + r * .55 * cos(t), b + r * .55 * sin(t), r * .5, {c, h: r * .34, ry: r * .40, turn: t, n: 6}); } bead(a, b, r * .36, {c: c + r * .22, h: r * .34, n: 6}); };
  // A band of ribbon along a line of [a, b, c]. `tilt` stands it on edge.
  const ribbon = (pts, wide, tilt = () => 0, belly = .18) => skin(pts.map((p, i) => {
    const q = pts[Math.min(pts.length - 1, i + 1)], r = pts[Math.max(0, i - 1)], x = q[0] - r[0], y = q[1] - r[1], l = hypot(x, y) || 1, t = i / (pts.length - 1), w = (typeof wide === 'function' ? wide(t) : wide) / 2, e = tilt(t), n = [-y / l, x / l];
    return [-1, -.4, .4, 1].map(k => [p[0] + n[0] * w * k * cos(e), p[1] + n[1] * w * k * cos(e), p[2] + w * k * sin(e) + (Math.abs(k) < 1 ? w * belly : 0)]);
  }), true);
  // One loop out of a knot, `l` long at the angle `turn`, `w` wide in its eye.
  const loop = (a, b, l, w, turn, band, {c = .004, high = .010} = {}) => ribbon(range(0, 1, 14).map(t => { const s = 2 * PI * t, x = l * (1 - cos(s)) / 2, y = w * .5 * sin(s) * (.55 + .45 * x / l); return [a + x * cos(turn) - y * sin(turn), b + x * sin(turn) + y * cos(turn), c + high * sin(PI * t)]; }), t => band * (.75 + .5 * sin(PI * t)), t => (55 - 25 * sin(PI * t)) * D);
  return {skin, leaf, bead, rose, ribbon, loop};
}
// Kinds look along +x with y to the right of the viewer.
const own = g => pen(g, (a, b, c) => [c, a, b]);

// Ribbon tied on the crown of an arch of radius r: a cluster of open loops, a
// quarter of the arch wide, and two tails that wave down along it and end in a
// fork. Its foot, b = 0, is the outer edge of the arch at the crown.
function crest(g, r) {
  const p = own(g), on = (t, out, c) => [(r + out) * sin(t), (r + out) * cos(t) - r, c];
  for (const k of [-1, 1]) {
    p.ribbon(range(0, 1, 26).map(t => on(k * (4 + 44 * t) * D, .006 + .0065 * sin(t * 6.2 * PI) * (1 - .3 * t), .004 + .005 * (1 + cos(t * 6.2 * PI)))), t => .0165 * (1 - .28 * t), t => .95 * sin(t * 6.2 * PI + .8));
    for (const e of [-1, 1]) p.ribbon(range(0, 1, 4).map(t => on(k * (47 + 5.5 * t) * D, .004 + e * .0055 * t, .004 + .002 * t)), t => .0072 * (1 - .75 * t));
    // Big loops fall outward, smaller ones stand between and before them, so
    // that the cluster is a tangle of open eyes and not a flower.
    for (const [x, l, w, a, b, c] of [[.004, .058, .027, 63, .0115, .004], [.010, .052, .024, 27, .0110, .005], [.012, .037, .018, 2, .0095, .008], [.002, .042, .017, 84, .0088, .012], [.014, .033, .017, 52, .0085, .014], [.020, .030, .015, -10, .0080, .012]]) p.loop(k * x, .012, l, w, (k > 0 ? a : 180 - a + 9) * D, b, {c, high: .009});
    p.ribbon(range(0, 1, 12).map(t => [k * (.010 + .044 * t), .012 + .020 * sin(t * 2.7) - .008 * t, .012 + .006 * sin(t * 8)]), .0095, t => .8 * sin(t * 9));
  }
  p.bead(0, .012, .0085, {c: .009, h: .0085, ry: .0075});
}

// Bow in a ring, two waving tails, and between them a drop that thins out: at
// the head of the narrow strips. b = 0 is its top; .32 long.
function bowdrop(g) {
  const p = own(g);
  for (const k of [-1, 1]) {
    p.ribbon(range(0, 1, 16).map(t => { const s = (92 - 200 * t) * D; return [k * (.0195 * cos(s) + .0015 * sin(t * 20)), -.026 + .0215 * sin(s), .004 + .003 * sin(t * 11)]; }), .0082, t => .8 * sin(t * 11));
    p.loop(k * .002, -.010, .021, .013, (k > 0 ? 28 : 152) * D, .0065, {c: .006, high: .006});
    p.loop(k * .002, -.048, .020, .011, (k > 0 ? 12 : 168) * D, .006, {c: .005, high: .006});
    p.ribbon(range(0, 1, 18).map(t => [k * (.012 + .013 * sin(t * 2.4) + .005 * sin(t * 12)), -.050 - .066 * t, .003 + .003 * (1 + sin(t * 12))]), t => .0078 * (1 - .55 * t), t => .9 * sin(t * 12 + 1));
  }
  p.bead(0, -.010, .006, {c: .007}); p.bead(0, -.047, .0065, {c: .006});
  for (let i = 0; i < 17; i++) { const t = i / 16, b = -.056 - .238 * t, w = 1 - .62 * t, x = .0038 * sin(i * 1.25) * w; for (const k of [-1, 1]) p.leaf(x, b, .027 * w, .0145 * w, (-90 + k * (36 + 12 * sin(i * 2.3))) * D, {c: .003, bend: k * .14}); if (i % 3 === 0 && i < 14) p.rose(x + .002 * (i % 2 ? 1 : -1), b - .004, .0115 * w, {c: .005, turn: i}); }
  p.leaf(0, -.292, .026, .006, -90 * D, {c: .002});
}

// Husks on the pilaster of a door: five bells with a small tie between each
// two. b = 0 is the top; .355 long.
function husks(g) {
  const p = own(g);
  for (let i = 0; i < 5; i++) {
    const b = -.018 - i * .071, w = 1 - .045 * i;
    // A bell: two leaves swell out and close again round a third.
    for (const k of [-1, 1]) { p.leaf(k * .0010, b, .050 * w, .0125 * w, (-90 + k * 6) * D, {c: .002, h: .007, curl: 0, bend: k * .17}); p.leaf(k * .003, b + .001, .017 * w, .0085, (k > 0 ? -38 : 218) * D, {c: .004}); }
    p.leaf(0, b - .002, .056 * w, .0150 * w, -90 * D, {c: .005, h: .007, curl: 0}); p.bead(0, b + .001, .0055 * w, {c: .006});
    if (i) for (const k of [-1, 1]) p.leaf(0, b + .012, .012, .006, (90 - k * 62) * D, {c: .003});
  }
  p.leaf(0, -.004, .012, .005, -90 * D, {c: .002});
}

// Garlands of the tablet over a door, 2w wide and .13 high, b = 0 its middle.
function garland(g, w = .28) {
  const p = own(g), R = .038;
  for (let i = 0; i < 20; i++) { const t = (i / 20) * 2 * PI + PI / 2; for (const k of [-1, 1]) p.leaf(R * cos(t), R * 1.04 * sin(t), .021 + .004 * sin(i * 2.7), .0105, t + PI / 2 + k * (.62 + .25 * sin(i * 1.9)), {c: .002, bend: k * .1}); if (i % 5 === 0) p.rose(R * cos(t), R * 1.04 * sin(t), i % 10 ? .0095 : .0145, {c: .004, turn: i}); }
  for (const k of [-1, 1]) {
    const a0 = R * .95, a1 = w - .024, line = t => [k * mix(a0, a1, t), mix(-.004, .040, t) - .052 * 4 * t * (1 - t) * (1 - .2 * t)];
    p.ribbon(range(0, 1, 16).map(t => [...line(t), .002]), .0022);
    // Loose and uneven, as in the picture: leaves of several lengths, now to
    // one side and now to the other, and roses where the swag hangs lowest.
    for (let i = 0; i < 17; i++) { const t = (i + .4) / 17, [a, b] = line(t), [q, r] = line(t + .02), e = Math.atan2(r - b, q - a), fat = .85 + .45 * sin(PI * t) ** 2; for (const s of [-1, 1]) { const n = .5 + .5 * sin(i * 3.7 + s * 1.3); p.leaf(a, b, (.014 + .013 * n) * fat, (.0085 + .003 * n) * fat, e + s * (.45 + .75 * n), {c: .002, bend: s * .14}); } }
    for (const [t, s] of [[.47, .0175], [.36, .011], [.58, .0115], [.18, .0095], [.76, .010]]) { const [a, b] = line(t); p.rose(a, b + (s > .012 ? 0 : .004), s, {c: .004, turn: t * 9}); }
    for (let i = 0; i < 6; i++) { const f = 1 - .11 * i, b = .040 - i * .0145; for (const s of [-1, 1]) p.leaf(k * a1, b, .022 * f, .0105 * f, (-90 + s * (50 + 14 * sin(i * 2.9))) * D, {c: .002, bend: s * .15}); } p.rose(k * a1, .042, .0105, {c: .004}); p.rose(k * a1, .010, .0125, {c: .004, turn: 1}); p.leaf(k * a1, -.044, .018, .006, -PI / 2, {c: .002});
  }
}

// Console of a door case, seen from the side an S: a scroll that stands .078
// out under the cornice, then a flat bar with a loop hanging from it, a fluted
// neck, and a small foot that flares over a row of drops. b = 0 is its foot;
// .217 high and `w` wide. `line` draws the loop and the bar.
const FACE = [[0, .012], [.004, .020], [.011, .022], [.015, .015], [.024, .0125], [.045, .0165], [.066, .0245], [.080, .0325], [.094, .043], [.101, .046], [.1015, .056], [.112, .066], [.128, .0745], [.146, .078], [.164, .0765], [.180, .070], [.194, .060], [.204, .055], [.217, .055]];
const depth = b => { for (let i = 1; i < FACE.length; i++) if (FACE[i][0] >= b) return mix(FACE[i - 1][1], FACE[i][1], clamp((b - FACE[i - 1][0]) / (FACE[i][0] - FACE[i - 1][0]))); return FACE.at(-1)[1]; };
function console_(g, {wood, line, w = .076}) {
  const p = own(g), cols = range(-1, 1, 24);
  // Two hollows run down the scroll, with a fine reed between; the neck has two flutes.
  const cut = (u, b) => { const v = Math.abs(u); if (b < .016 || b > .206) return 0; const hollow = v > .14 && v < .62 ? sin(PI * (v - .14) / .48) : 0; return -(b > .1 ? .0085 : .0055) * hollow ** .7 - (v > .93 ? .002 : 0); };
  g.mat(wood); p.skin(FACE.map(([b, c]) => cols.map(u => [u * w / 2, b, c + cut(u, b)])));
  for (const k of [-1, 1]) {                                                       // cheeks, and the roll of the scroll on them
    const X = k * w / 2, F = FACE.map(([b, c]) => [b, c - .002]);
    for (let i = 1; i < F.length; i++) { const [b0, c0] = F[i - 1], [b1, c1] = F[i], q = k > 0 ? [[X, b0, c0], [X, b0, 0], [X, b1, 0], [X, b1, c1]] : [[X, b0, 0], [X, b0, c0], [X, b1, c1], [X, b1, 0]], M = q.map(([a, b, c]) => g.vertex([c, a, b], [0, k, 0], [c, b])); g.tri(M[0], M[1], M[2]); g.tri(M[0], M[2], M[3]); }
    const disc = (r, h, c0, b0) => { const top = range(0, 2 * PI, 16).slice(0, -1).map(t => [c0 + r * cos(t), b0 + r * sin(t)]), rim = top.map(([c, b]) => [g.vertex([c, X + k * h, b], [0, k, 0], [c, b]), c, b]), m = g.vertex([c0, X + k * h, b0], [0, k, 0], [c0, b0]); rim.forEach(([v], i) => { const n = rim[(i + 1) % 16][0]; k > 0 ? g.tri(m, n, v) : g.tri(m, v, n); }); rim.forEach(([, c, b], i) => { const [, c2, b2] = rim[(i + 1) % 16], n1 = [(c - c0) / r, 0, (b - b0) / r], n2 = [(c2 - c0) / r, 0, (b2 - b0) / r], A = g.vertex([c, X, b], n1, [0, 0]), B = g.vertex([c, X + k * h, b], n1, [0, 0]), C = g.vertex([c2, X + k * h, b2], n2, [0, 0]), E = g.vertex([c2, X, b2], n2, [0, 0]); if (k > 0) { g.tri(A, B, C); g.tri(A, C, E); } else { g.tri(A, C, B); g.tri(A, E, C); } }); };
    disc(.029, .004, .042, .148); disc(.016, .007, .042, .148); disc(.0065, .010, .042, .148);
  }
  for (const k of [-2, -1, 0, 1, 2]) p.bead(k * .014, .006, .0048, {c: .018, h: .006});
  if (!line) return;
  g.mat(line);
  p.ribbon(range(-1, 1, 6).map(u => [u * (w / 2 + .001), .1005, .0585]), .0042);                                    // the bar
  p.ribbon(range(0, PI, 14).map(t => { const b = .099 - .036 * sin(t); return [.031 * cos(t), b, depth(b) + .0045 + .006 * sin(t)]; }), .0062, () => .3);   // the loop
  // The hollows are lined out, on the scroll and again down the neck, and so is
  // each edge: in H1728 these lines, more than the shade, make the console stand out.
  for (const k of [-1, 1]) for (const [lo, hi] of [[.022, .092], [.106, .206]]) for (const [a, wide] of [[.0062, .0026], [.0236, .0026], [.0352, .0030]]) p.ribbon(range(lo, hi, 10).map(b => [k * a, b, depth(b) + .0006]), wide);
  p.ribbon(range(-1, 1, 4).map(u => [u * w / 2, .0135, .0195]), .0026);
}

export function carvings(s, ev) {
  const K = (n, label, material, note, f) => s.kind('first/' + n, {evidence: ev, status: 'photograph', solid: false, label, material, note}, f), dull = 'Dull gilt is inferred: the picture shows it dark with light edges. ';
  K('crest', 'Ribbon on an arch', 'store/gilt-dull', dull + 'Depth inferred', g => { g.mat('store/gilt-dull'); crest(g, .212); });
  K('bowdrop', 'Bow with a drop', 'store/gilt-old', dull, g => { g.mat('store/gilt-old'); bowdrop(g); });
  K('husks', 'Drop of husks', 'store/gilt-old', dull, g => { g.mat('store/gilt-old'); husks(g); });
  K('garland', 'Garlands and wreath of a door head', 'store/gilt-old', dull, g => { g.mat('store/gilt-old'); garland(g); });
  K('console', 'Console of a door case', 'firstWhite', 'Projection .078, from the camera fitted to the plan', g => console_(g, {wood: 'firstWhite', line: 'firstLine'}));
  K('console-dark', 'Console of a door case, polished', 'store/mahogany-dark', 'Form of B-58: inferred for this room', g => console_(g, {wood: 'store/mahogany-dark'}));
}

// Leaves in the corner of a dark panel, on the door itself: x to the left of
// the viewer, z up. The corner is at x, z and the spray grows into it along
// `sx`, `sz`.
export function spray(g, x, z, sx, sz, w, h, y = 0) {
  const p = pen(g, (a, b, c) => [x - a, y + c, z + b]), A = -sx;      // a runs to the right
  const at = (a, b, l, wd, t, c = .001) => p.leaf(A * a, sz * b, l, wd, Math.atan2(sz * sin(t), A * cos(t)), {c, h: wd * .4});
  const k = Math.min(w, h);
  for (const [t, l] of [[8, .95 * w], [30, .66 * k], [50, .60 * k], [66, .68 * k], [83, .95 * h]]) at(.004, .004, l, k * .20, t * D);
  p.bead(A * k * .10, sz * k * .10, k * .11, {c: .002, h: k * .10});
}
// Short upright flutes along the head of the door, from x0 to x1.
export function flutes(g, x0, x1, z0, z1, y, pitch = .017) {
  const n = Math.max(2, Math.round((x1 - x0) / pitch)), q = (x1 - x0) / n, p = pen(g, (a, b, c) => [-a, y + c, b]), us = range(0, n - 1, n - 1).flatMap(i => [[.0, 0], [.22, 0], [.36, -.004], [.72, -.004], [.86, 0]].map(([t, c]) => [-(x1 - (i + t) * q), c]));
  p.skin([z0, z1].map(z => us.map(([a, c]) => [a, z, c])));
}
