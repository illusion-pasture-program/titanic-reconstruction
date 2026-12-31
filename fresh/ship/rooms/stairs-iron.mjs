// Wrought-iron panels, hand rails and strings of the first-class staircases.
//
// Drawn from Rau's photograph of Olympic, 1911 (3,888 dots wide; see RAU). One
// panel fills each length between two posts of oak: an oval with a gilt knot of
// leaves at each end, scrolls, and in the middle a larger oval under a ribbon
// bow, from which two garlands hang out to the foot. The ovals stand upright
// on a slope too.
import {place, mix, clamp} from '../core.mjs';
import {along as bend} from '../props/_bend.mjs';
import {range} from './stairs-sculpt.mjs';
import {band, drop, taken, POSTS, PEDESTAL} from './stairs-parts.mjs';

export const RAU = 'Rau, grand staircase of Olympic from A deck, 1911 (titanic-references, found/stairs)';
const TAU = Math.PI * 2, REC = {evidence: RAU, status: 'sister', ship: 'Olympic'};
const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);

// Measured on two plates against the newel, .235 broad: the rail runs .81 to
// .87 over the nosings (Rau, LoC 13235; H1575 from starboard) and the opening
// for the iron is .48 to .50 high there, .53 on the level (LoC 8468).
export const RAIL = .95;                       // top of a level hand rail over the floor
export const SLOPE = .84, STRING = .165;       // rail and foot of the iron over the line of the nosings
const SILL = .24, UNDER = .137;                // oak base of a level rail; depth of the hand rail
// The oak frame round the iron: a moulding under the rail that turns down
// beside every post. How deep under the rail, and how wide beside the post.
export const ARCH = .055, STILE = .060;
// The top of a rail meets a post just below the top of its cap.
const NECK = .012;

// Point at a distance along a line of [x, y, z], measured on the floor.
function along(path) {
  const at = [0]; for (let i = 1; i < path.length; i++) at.push(at[i - 1] + dist(path[i - 1], path[i]));
  const total = at.at(-1), P = s => { let i = 1; while (i < path.length - 1 && at[i] < s) i++; const t = (s - at[i - 1]) / (at[i] - at[i - 1] || 1); return [0, 1, 2].map(k => mix(path[i - 1][k], path[i][k], t)); };
  return {total, P, turn: s => { const a = P(Math.max(0, s - .02)), b = P(Math.min(total, s + .02)); return Math.atan2(b[1] - a[1], b[0] - a[0]); }};
}
const volute = (cx, cz, r, from, turns, tight = .2, n = 15) => range(0, 1, n).map(t => { const q = from + turns * TAU * t, k = r * (1 - (1 - tight) * t ** .8); return [cx + k * Math.cos(q), cz + k * Math.sin(q)]; });
const curve = (a, b, c, d, n = 7) => range(0, 1, n).map(t => [0, 1].map(k => (1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * b[k] + 3 * (1 - t) * t * t * c[k] + t ** 3 * d[k]));
const oval = (cx, cz, rx, rz, n = 20) => range(0, 1, n).map(t => [cx + rx * Math.cos(t * TAU), cz + rz * Math.sin(t * TAU)]);

// One panel, w wide and h high, both in metres. Lines are iron, touches gilt.
export function panelOf(w, h) {
  const lines = [], gilt = [], swags = [], m = .022, c = w / 2, line = (p, r = .0065) => lines.push({p, r});
  const pair = (p, r) => { line(p, r); line(p.map(([u, v]) => [w - u, v]), r); };
  line([[m, m], [w - m, m]]); line([[m, h - m], [w - m, h - m]]); pair([[m, m], [m, h - m]]);
  const rose = (u, v) => { gilt.push({k: 'rose', u, v}); if (Math.abs(u - c) > .01) gilt.push({k: 'rose', u: w - u, v}); };
  // A step in the line round each corner, with a rosette on it.
  for (const f of [0, 1]) { const v = q => f ? h - q : q; pair([[m, v(.105)], [m + .05, v(.105)], [m + .05, v(m)]], .005); rose(m + .025, v(.064)); }
  const medal = (u, k) => {
    const rx = .098 * k, rz = Math.min(h * .37, .205 * k);
    line(oval(u, h / 2, rx, rz), .0065);
    gilt.push({k: 'medal', u, v: h / 2, s: k});
    // A second oval inside the first, and a collar each side that holds the leaves (Rau).
    line(oval(u, h / 2, rx * .81, rz * .83), .0045);
    for (const e of [-1, 1]) line([[u + e * .052 * k, h / 2], [u + e * rx, h / 2]], .0055);
    // Small rings hold it to the frame.
    for (const e of [-1, 1]) { line(oval(u, h / 2 + e * (rz + .013), .012, .012, 8), .0035); if (h / 2 - rz - .025 > m) line([[u, h / 2 + e * (rz + .024)], [u, h / 2 + e * (h / 2 - m)]], .0045); }
  };
  if (w < .62) { medal(c, Math.min(1, w / .30)); return {w, h, lines, gilt, swags}; }
  const ends = w > 1.18, e0 = ends ? .125 + (w - 1.18) * .02 : 0, E = ends ? e0 + .15 : .11;
  if (ends) { medal(e0, .86); medal(w - e0, .86); }
  // Two uprights with a step between them.
  pair([[E, m], [E, h - m]]); pair([[E + .055, m], [E + .055, h * .22], [E, h * .22]], .005); pair([[E + .055, h - m], [E + .055, h * .78], [E, h * .78]], .005);
  if (ends) for (const v of [.05, h - .05]) { rose(E - .012, v); rose(E + .066, v); }
  medal(c, 1);
  // Scrolls: one long bar from a coil at the foot to a coil at the head, and a
  // second coil that turns back from it. They widen with the panel.
  const a = E + .075, b = c - .115, W = b - a, r = Math.min(.082, W * .30);
  const low = volute(a + r, .105 + m, r, Math.PI * .95, .95).reverse(), high = volute(b - r * .8, h - .095 - m, r * .8, 0, -.95);
  const S = [...low, ...curve(low.at(-1), [low.at(-1)[0], h * .55], [high[0][0] - W * .1, h * .42], high[0]).slice(1, -1), ...high]; pair(S, .0075);
  const head = volute(a + r * .8, h - .10 - m, r * .72, Math.PI, -1.1); pair([...curve([a + W * .42, h * .40], [a + W * .20, h * .52], [a, h * .58], head[0], 5).slice(0, -1), ...head], .006);
  const foot = volute(b - r * .75, .085 + m, r * .62, 0, 1.0); pair([...curve([a + W * .60, h * .52], [a + W * .80, h * .44], [b, h * .34], foot[0], 5).slice(0, -1), ...foot], .006);
  // Square key at the foot, each side of the middle.
  const q = c - .19; pair([[q - .055, m], [q - .055, .092], [q + .035, .092], [q + .035, .048], [q - .015, .048], [q - .015, .068]], .005);
  gilt.push({k: 'bow', u: c, v: h - .055}, {k: 'husk', u: c, v: .062});
  const out = Math.min(.25, c - E - .02);
  for (const e of [-1, 1]) swags.push([[.045, h - .075], [.085, h * .74], [.118, h * .55], [out * .66, h * .36], [out, h * .20]].map(([u, v]) => [c + e * u, v]));
  return {w, h, lines, gilt, swags};
}

// One bay of iron is an object, `balustrade-bay`: made flat, .565 high, for
// any breadth, and bent to its line by props/_bend.mjs. `path` runs along its
// foot. The oak frame closes the ends. It is set as much smaller as the opening
// is lower, in breadth too, so that its rings stay round. `ends`: which end the
// bay has, in the words of the object; by its length if left out.
export const BAY = .565;
export function ironwork(g, path, h, ends) {
  const known = ends && g.props?.found?.get('balustrade-bay')?.def?.options?.ends;
  bend(g, 'balustrade-bay', path, {size: [null, BAY], height: h, foot: true, even: true, options: known ? {ends} : {}, stand: w => {
    const kind = `stairs/bay-${Math.round(w * 1000)}`; g.kind(kind, {material: 'stairsIron', ...REC}, k => flatBay(k, w, BAY)); return kind;
  }});
}
// The stand-in, flat: x out of the front, the breadth along y.
function flatBay(g, w, h) {
  const b = panelOf(w, h), P = ([u, v]) => [0, w / 2 - u, v];
  g.mat('stairsIron');
  // Long bars take points on the way, to follow a curve.
  for (const l of b.lines) { const pts = []; l.p.forEach((p, i) => { const o = l.p[i - 1]; if (o && Math.abs(p[0] - o[0]) > .2) { const n = Math.ceil(Math.abs(p[0] - o[0]) / .15); for (let k = 1; k < n; k++) pts.push([mix(o[0], p[0], k / n), mix(o[1], p[1], k / n)]); } pts.push(p); }); g.tube(pts.map(P), l.r, 4); }
  for (const t of b.gilt) g.at(place(...P([t.u, t.v]), -Math.PI / 2, {scale: t.s ?? 1}), () => { g.mat('stairsGilt'); ORNAMENT[t.k](g); });
  // Garlands: husks and fruit on a string.
  g.mat('stairsGilt');
  for (const s of b.swags) g.tube(range(0, 1, 20).map(t => { const q = t * (s.length - 1), i = Math.min(s.length - 2, Math.floor(q)); return P([mix(s[i][0], s[i + 1][0], q - i), mix(s[i][1], s[i + 1][1], q - i)]); }), t => { const k = Math.round(t * 20); return (k % 2 ? .0165 : .0085) * (.75 + .45 * Math.sin(Math.PI * Math.min(1, t * .8 + .12))); }, 6, {caps: true});
}

// Leaf or petal in the x-z plane, raised towards +y, bent sideways by `bend`.
function petal(g, a, r0, r1, w, up, out, bend = 0) {
  g.loft(range(0, 1, 4).map(t => {
    const r = mix(r0, r1, t), q = a + bend * t * t, c = Math.cos(q), s = Math.sin(q), k = w * Math.sin(Math.min(1, t * .9 + .14) * Math.PI * .95), y = out + up * Math.sin(t * 2.6);
    return [-1, 0, 1].map(e => [r * c - e * k * s, y - Math.abs(e) * .004 + .004, r * s + e * k * c]);
  }), {});
}
// Pieces of gilt metal on the iron, the same on both faces. x runs along it.
const ORNAMENT = {};
{
  const faces = (g, draw) => { for (const e of [0, Math.PI]) g.at(place(0, 0, 0, e), () => draw(g)); };
  const boss = (g, r, y) => g.loft(range(0, 1, 3).map(t => Array.from({length: 8}, (_, j) => { const a = -j / 8 * TAU, k = r * Math.cos(t * 1.5); return [k * Math.cos(a), y + r * .8 * Math.sin(t * 1.5), k * Math.sin(a)]; })), {closeU: true});
  ORNAMENT.rose = (g => faces(g, () => { boss(g, .008, .010); for (let i = 0; i < 5; i++) petal(g, i / 5 * TAU, .004, .027, .011, .008, .006); }));
  // An oval filled with leaves that all turn one way.
  ORNAMENT.medal = (g => faces(g, () => {
    // Dark plate behind, so that the hollows between the leaves read.
    const sx = .066, sz = .138, P = (r, a, y) => [r * sx * Math.cos(a), y, r * sz * Math.sin(a)];
    g.mat('stairsIron'); g.fill(Array.from({length: 18}, (_, j) => P(.93, j / 18 * TAU, 0)).map(p => [p[0], p[2]]), ([x, z]) => [x, .003, z], {step: 1, flip: true});
    g.mat('stairsGilt');
    // Leaves in the shape of an S, as in the print: one half drawn, the other
    // the same half turned about the middle. A leaf has a raised rib and hooks
    // over at its tip. [x, z, direction, length, half width, lift, bend]
    const leaf = (x, z, a, l, w, lift, bend) => { let p = [x, z]; const line = range(0, 1, 5).map(t => { const q = a + bend * t * t; if (t) p = [p[0] + Math.cos(q) * l / 5, p[1] + Math.sin(q) * l / 5]; return {p, q, k: w * Math.sin(Math.min(1, .16 + t * .80) * Math.PI) ** .8, y: .005 + lift * Math.sin(Math.PI * (.15 + .70 * t))}; }); g.loft(line.map(({p, q, k, y}) => [[-1, .001], [-.5, -.003], [0, .006], [.5, -.003], [1, .001]].map(([e, d]) => [p[0] - Math.sin(q) * e * k, Math.max(.0035, y + d), p[1] + Math.cos(q) * e * k])), {}); };
    // The stem: a coil at the head, an S through the middle, a coil at the foot.
    const coil = range(0, 1, 9).map(t => { const a = 3.6 - 4.6 * t, r = .021 - .015 * t; return [.012 + r * Math.cos(a), .070 + r * Math.sin(a)]; }), up = [[0, 0], [-.013, .022], [-.017, .042], ...coil];
    for (const h of [0, 1]) {
      const e = h ? -1 : 1; g.tube(up.map(([x, z]) => [e * x, .013, e * z]), t => .0085 * (1 - .45 * t), 6);
      for (const [x, z, a, l, w, lift, bend] of [
        [-.014, .030, 2.35, .062, .019, .016, -1.9], [-.016, .058, 1.95, .070, .016, .017, -2.0], [-.006, .006, 2.95, .056, .017, .014, -1.7],
        [.004, .036, -.10, .050, .017, .015, 1.5], [.020, .088, .10, .034, .012, .013, -1.8]]) leaf(e * x, e * z, h ? a + Math.PI : a, l, w, lift, bend);
    }
  }));
  ORNAMENT.bow = (g => faces(g, () => {
    boss(g, .017, .012);
    for (const e of [0, 1]) { const f = a => e ? Math.PI - a : a; petal(g, f(.50), .008, .074, .020, .020, .008); petal(g, f(.02), .008, .092, .017, .016, .010); petal(g, f(-.62), .008, .060, .010, .010, .008); }
    petal(g, Math.PI / 2, .006, .040, .014, .012, .008);
  }));
  ORNAMENT.husk = (g => faces(g, () => { boss(g, .012, .010); for (const [a, l, w] of [[0, .070, .015], [Math.PI, .070, .015], [.7, .055, .014], [Math.PI - .7, .055, .014], [Math.PI / 2, .060, .016], [-.6, .038, .010], [Math.PI + .6, .038, .010]]) petal(g, a, .006, l, w, .010, .007); }));
}
// Upright of oak between two panels, .24 to .29 broad with a sunk panel of .11 and a
// drop in it (H1577, H1578, LoC 13235). It was .124.
// It is cut on the slope between string and rail (LoC 13235, 13234, H1578). As one
// upright block for every rail it stood before both on the raking ones.
export const UP = {z1: SLOPE - UNDER + .004, y: .036, h: .13, panel: .055, edge: .035};
export function upright(g, A, s, base, foot, i) {
  const {z1, h, y, panel: p, edge} = UP, z0 = foot - base - .004,[X, Y, Z] = A.P(s), a = A.turn(s), k = (A.P(s + h)[2] - A.P(s - h)[2]) / (2 * h), z = Z + base;
  const at = range(-h, h, 5), P = (d, o, u) => { const [q, r, t] = A.P(s + d), b = A.turn(s + d); return [q - o * Math.sin(b), r + o * Math.cos(b), t + base + u]; };
  g.mat('stairsOak');
  for (const e of [1, -1]) {
    g.loft(at.map(d => [P(d, e * y, z0), P(d, e * y, z1)]), {flip: e < 0, uv: (m, j) => [at[m], j * (z1 - z0)]});
    g.loft([-y, y].map(o => [P(e * h, o, z0), P(e * h, o, z1)]), {flip: e < 0, uv: (m, j) => [m * 2 * y, j * (z1 - z0)]});
    // On the far side the frame looks the other way, so the slope falls there.
    const q = e * k; g.at(place(X, Y, z, e > 0 ? a : a + Math.PI), () => g.mould([[0, 0], [0, .010], [-.008, .010], [-.012, .003]], [[-p, y, z0 + edge - p * q], [-p, y, z1 - edge - p * q], [p, y, z1 - edge + p * q], [p, y, z0 + edge + p * q]], {closed: true, up: [0, 1, 0], step: 1}));
    const b = a + e * Math.PI / 2; drop(g, .09, z1 - z0 - 2 * edge - .03 - .09 * Math.abs(k), X + y * Math.cos(b), Y + y * Math.sin(b), z + (z0 + z1) / 2, b, i + (e > 0 ? 0 : 1));
  }
}

// --- how a rail meets its posts ----------------------------------------------------
// Read from Rau's two plates and H1575, H1576 of Olympic, one way for each place:
//   ease   foot newel, and the foot of the upper flight: rail, iron and string
//          rise less and less until the rail runs level into the cap;
//   sweep  head of an upper flight: the rail alone curls up to a sharp crest and
//          runs level from there into the cap, the iron keeps its slope (note 52);
//   curl   head of the middle rail: the same curl, its crest right at the cap;
//   drop   foot of the middle rail: it breaks and sweeps down on the pedestal;
//   shaft  head of the lower flight: it dies straight into the shaft, low down.
// `path` is the line of the nosings, `posts` the two posts [sort, x, y, foot].
// Lengths `s` are measured on the floor, `d` from the face of the post.
//
// The curl is measured on Rau's plate 13235 with his camera, both upper flights,
// on the upright plane of the rail: crest .234 and .289 from the middle of the
// post, cap from .17 to .19 and .232, so .05 to .06 of level rail stand free of
// the cap; the rail leaves the slope .16 before the crest and rises to it in a
// quarter of an ellipse, .16 high. On LoC 8468, H1575 and H1576 it is the same.
const HOW = ['ease', 'sweep', 'curl', 'drop', 'shaft'], KNEE = .17, CAP_OUT = .04;
export const LEVEL = .06, ARC = .16;
const CREST = {sweep: CAP_OUT + LEVEL, curl: CAP_OUT};   // from the shaft of the post
export function meeting(path, posts, how) {
  const A = along(path), L = A.total, flat = z => path.map(p => [p[0], p[1], z]), given = new Set();
  for (const h of how) if (!HOW.includes(h)) throw Error(`a rail cannot meet a post by ${h}`);
  // Where the shaft of each post is left, and how high its cap stands.
  const face = [0, 1].map(e => taken(flat(posts[e][3]), [posts[e]], .5, .55)[e]), cap = posts.map(p => p[3] + (p[0] === 'pedestal' ? PEDESTAL : POSTS[p[0]][1]));
  const raw = s => { const c = clamp(s, 0, L), z = A.P(c)[2], m = s < 0 ? (A.P(.05)[2] - A.P(0)[2]) / .05 : s > L ? (A.P(L)[2] - A.P(L - .05)[2]) / .05 : 0; return z + m * (s - c); };
  const from = (e, s) => e ? L - face[1] - s : s - face[0], back = (e, d) => e ? L - face[1] - d : face[0] + d;
  // How much each end has to rise, over a length that leaves a fifth of the slope.
  const ease = how.map((h, e) => {
    if (h !== 'ease') return null;
    const rise = cap[e] - NECK - SLOPE - raw(back(e, 0)), m = Math.abs(raw(back(e, .35)) - raw(back(e, 0))) / .35;
    return {rise, over: clamp(2 * Math.abs(rise) / (.8 * m || 1), .2, (L - face[0] - face[1]) * .8)};
  });
  const line = s => raw(s) + ease.reduce((z, q, e) => { const d = from(e, s); return z + (q && d < q.over ? q.rise * (1 - Math.max(0, d) / q.over) ** 2 : 0); }, 0);
  const top = s => {
    let z = line(s) + SLOPE;
    how.forEach((h, e) => {
      const d = from(e, s);
      const c = CREST[h]; if (c && d < c + ARC) { const hi = cap[e] - NECK, up = hi - line(back(e, c)) - SLOPE; z = d <= c + 1e-6 ? hi : z + up * (1 - Math.sqrt(1 - (1 - (d - c) / ARC) ** 2)); }
      if (h === 'drop' && d < KNEE) { const z1 = line(back(e, KNEE)) + SLOPE, z0 = cap[e] + .001; z = d < -.02 ? z0 : z0 + (z1 - z0) * ((d + .02) / (KNEE + .02)) ** 1.7; }
    });
    return z;
  };
  // A line `deep` under the top, as far from it on a curl as on the slope.
  const slope = Math.abs(raw(L * .55) - raw(L * .45)) / (L * .1), c0 = 1 / Math.hypot(1, slope), bent = how.some(h => h !== 'shaft');
  const layer = deep => {
    if (deep < 1e-6) return top; if (!bent) return s => top(s) - deep;
    const R = deep * c0, n = Math.max(4, Math.ceil(R / .003)); return s => { let z = 1e9; for (let i = -n; i <= n; i++) { const q = R * i / n; z = Math.min(z, top(s + q) - Math.sqrt(Math.max(0, R * R - q * q))); } return z; };
  };
  // Points along it: close together where it bends.
  const marks = new Set(); let run = 0; path.forEach((p, i) => { if (i) run += dist(path[i - 1], p); given.add(+run.toFixed(4)); marks.add(+run.toFixed(4)); });
  for (const s of range(0, L, Math.ceil(L / .22))) marks.add(+s.toFixed(4));
  how.forEach((h, e) => { const put = (a, b, n) => { for (const d of range(a, b, n)) { const s = back(e, d); if (s > 0 && s < L) marks.add(+s.toFixed(4)); } }; if (h === 'ease') put(0, ease[e].over, 7); const c = CREST[h]; if (c) { put(0, c, 3); for (const q of range(0, Math.PI / 2, 14)) { const d = c + ARC * (1 - Math.sin(q)); put(d, d, 1); } put(c + ARC, c + ARC + .14, 5); } if (h === 'drop') { put(-.02, KNEE, 10); put(KNEE, KNEE + .14, 5); } });
  const at = [...marks].sort((a, b) => a - b).filter((s, i, l) => !i || s - l[i - 1] > (how.some((h, e) => CREST[h] && from(e, s) < CREST[h] + ARC) ? .0007 : .006) || s === L);
  const side = s => { const t = A.turn(clamp(s, 0, L)); return [Math.sin(t), -Math.cos(t)]; }, P = (s, out, z) => { const p = A.P(clamp(s, 0, L)), n = side(s); return [p[0] + n[0] * out, p[1] + n[1] * out, z]; };
  return {A, L, how, face, cap, line, top, layer, at, P, from, back, ease, marks: given, steep: 1 / c0};
}

// Its top is flat, with two pairs of fine grooves (LoC 13235).
// The section is worked out from the lines of the mouldings on five plates, each a ray
// from its own camera: H1597 32 degrees from above, H1576 43, H1577 24, LoC 8468 18 and
// LoC 13235 13 from below. The nosing ends at .052 out and .040 under the top, the fillet
// under the carving stands .048 out and begins .106 under the top; to some .004. So the
// carving is .064 broad and its middle lies .078 deep. It was .054, .102 deep, and sheared to
// .047 on a slope, of which the nosing hid up to a fifth: .038 to .044 showed from H1576 and
// H1597, where hers shows .061 and .067. Now it is .058 to .060.
export const BAND = [.046, .110], PITCH = {plain: .50, upper: .43};   // depth of the carving; its repeat, against the medallion of the iron
const half = [[.030, -BAND[0]], [.049, -.044], [.053, -.039], [.056, -.033], [.063, -.029], [.068, -.023], [.070, -.016], [.066, -.009], [.062, -.0055], [.0595, -.0075], [.057, -.0035], [.046, -.002], [.040, 0], [.037, -.004], [.034, 0], [.030, 0], [.027, -.004], [.024, 0]];
export const HEAD = [...half, ...half.map(([o, z]) => [-o, z]).reverse()];
const low = [[.030, -BAND[1]], [.047, -.108], [.049, -.112], [.047, -.116], [.040, -.119], [.037, -.126], [.034, -.130], [.034, -UNDER]];
const FOOT = [...low.map(([o, z]) => [-o, z]), ...[...low].reverse()];
// A ribbon between two lines of points, seen from the right of travel when the
// second lies over the first. The grain runs along.
const ribbon = (g, a, b, far, wide, flip = false, creaseCol = []) => g.loft([a, b], {flip, creaseCol, uv: (i, j) => [i * wide, far[j]]});
// The rail over a run M, with its carved band on both sides.
function headRail(g, M, posts, pitch = PITCH.plain) {
  // A moulding is run square to the slope: measured upright it is so much deeper there. The
  // foot takes up the difference, for the frame of the iron begins at UNDER everywhere.
  const k = M.steep, deep = d => d <= BAND[1] ? d * k : mix(BAND[1] * k, UNDER, (d - BAND[1]) / (UNDER - BAND[1]));
  g.mat('stairsOak'); const {at, P} = M, layer = d => M.layer(deep(d)), far = [0], T = at.map(s => P(s, 0, M.top(s))); for (let i = 1; i < T.length; i++) far.push(far[i - 1] + Math.hypot(...[0, 1, 2].map(k => T[i][k] - T[i - 1][k])));
  // The break of the middle rail, and the crest of a curl, are sharp on top.
  const sharp = at.map((s, j) => M.how.some((h, e) => h === 'drop' && Math.abs(M.from(e, s) - KNEE) < 1e-3 || CREST[h] && Math.abs(M.from(e, s) - CREST[h]) < 3e-4) ? j : 0).filter(j => j && j < at.length - 1);
  for (const o of [HEAD, FOOT]) {
    const rows = o.map(([out, b]) => { const z = layer(-b); return at.map(s => P(s, out, z(s))); });
    for (let i = 1; i < o.length; i++) ribbon(g, rows[i - 1], rows[i], far, Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1]), false, sharp);
  }
  // The band is as much taller on a curl as the rail is there.
  const lo = layer(BAND[1]), hi = layer(BAND[0]), tall = BAND[1] - BAND[0], path = at.map(s => { const a = lo(s), b = hi(s); return [...P(s, 0, (a + b) / 2), (b - a) / tall]; });
  band(g, 'rail-leaf-band', path, [0, -tall / 2], [0, tall / 2], {ends: [0, 1].map(e => taken(path, [posts[e]], -tall / 2, tall / 2)[e]), left: true, pitch});
}
// The frame of oak round the iron: outer edge to opening as [part of its breadth,
// half its thickness]. It is mitred in the corners. `foot` is the height of the
// iron over the line, `head` that of the opening. Returns where the iron ends.
// How far the iron goes into the pedestal. On H1597, by its camera on the plane of the
// rail, the ovals of the last bay stand at x 161.887, 161.318 and 160.751 and its opening
// begins at 162.003, so it ends at 160.635, before the pedestal and not in it. The camera
// stands so that its corner hides half of the last oval. Ours ends in the face, 160.54.
const INTO = .03;
const FRAME = [[0, .034], [.28, .034], [.36, .029], [.62, .029], [.72, .023], [.90, .023], [1, .015]];
function frame(g, M, foot, head) {
  g.mat('stairsOak');
  const {L, P, layer, line, face, back} = M, floor = s => line(s) + foot, lid = s => line(s) + head, low = layer(UNDER + ARCH);
  // On the pedestal the rail comes down before the iron. Rail and moulding follow the
  // curve to the post, there is no upright at that end, and iron and string run on
  // into the pedestal, which cuts the last oval (H1597, LoC 13235). The iron ended .25
  // before it in an upright, with a plain board behind.
  const drop = M.how.map(h => h === 'drop'), side = drop.map(d => d ? 0 : STILE);
  const s0 = face[0] - (drop[0] ? INTO : 0), s1 = L - face[1] + (drop[1] ? INTO : 0), n = Math.max(3, Math.ceil((s1 - s0) / .2));
  const inner = M.at.filter(s => s > s0 + side[0] + .01 && s < s1 - side[1] - .01).map(s => (s - s0) / (s1 - s0));
  const ts = [0, ...(inner.length > n ? inner : range(0, 1, n).slice(1, -1)), 1], far = ts.map(t => t * (s1 - s0));
  for (const e of [1, -1]) {
    const rows = FRAME.map(([r, y]) => { const z = layer(UNDER + ARCH * r), a = s0 + r * side[0], b = s1 - r * side[1]; return {y: y * e, z, a, b, top: ts.map(t => { const s = a + (b - a) * t; return P(s, y * e, z(s)); })}; });
    const post = (q, s) => { const z0 = floor(s), z1 = q.z(s); return range(0, 1, 3).map(t => P(s, q.y, z0 + (z1 - z0) * t)); };
    for (let i = 1; i < rows.length; i++) {
      const [p, q] = [rows[i - 1], rows[i]], w = (FRAME[i][0] - FRAME[i - 1][0]) * STILE + .004;
      ribbon(g, p.top, q.top, far, w, e > 0);
      const h = [0, 1, 2, 3].map(k => k * .17); if (!drop[0]) ribbon(g, post(p, p.a), post(q, q.a), h, w, e > 0); if (!drop[1]) ribbon(g, post(p, p.b), post(q, q.b), h, w, e < 0);
    }
    // Between the frame that follows a curl and the iron that does not: oak.
    const y = FRAME.at(-1)[1] * e, S = ts.map(t => s0 + side[0] + (s1 - s0 - side[0] - side[1]) * t), gap = S.map(s => low(s) - lid(s) > .003);
    for (let i = 0; i < S.length; i++) if (gap[i]) { let j = i; while (j + 1 < S.length && gap[j + 1]) j++; const c = S.slice(Math.max(0, i - 1), j + 2); if (c.length > 1) ribbon(g, c.map(s => P(s, y, Math.max(low(s), lid(s)))), c.map(s => P(s, y, lid(s))), c, .1, e > 0); i = j + 1; }
  }
  // The edge towards the opening.
  const t = FRAME.at(-1)[1], a = s0 + side[0], b = s1 - side[1], S = ts.map(q => a + (b - a) * q), up = s => range(0, 1, 3).map(q => [s, floor(s) + (low(s) - floor(s)) * q]), h = [0, 1, 2, 3].map(k => k * .17), Z = s => Math.min(low(s), lid(s));
  ribbon(g, S.map(s => P(s, t, Z(s))), S.map(s => P(s, -t, Z(s))), far, 2 * t, true);
  if (!drop[0]) ribbon(g, up(a).map(([s, z]) => P(s, t, z)), up(a).map(([s, z]) => P(s, -t, z)), h, 2 * t, true); if (!drop[1]) ribbon(g, up(b).map(([s, z]) => P(s, t, z)), up(b).map(([s, z]) => P(s, -t, z)), h, 2 * t);
  return [a, L - b];
}
// Cut a line where the uprights stand. Returns the lengths between them.
function split(g, path, n, foot, height, base, [first, last], ends) {
  const A = along(path), at = range(first, A.total - last, n), out = [];
  for (let i = 1; i < n; i++) upright(g, A, at[i], base, foot, i);
  for (let i = 0; i < n; i++) {
    const w = UP.h + .002, a = at[i] + (i ? w : 0), b = at[i + 1] - (i < n - 1 ? w : 0), m = Math.max(2, Math.ceil((b - a) / .12));
    out.push(range(a, b, m).map(A.P));
  }
  for (const p of out) ironwork(g, p.map(q => [q[0], q[1], q[2] + foot]), height, ends);
}
// The post that stands at each end of a path.
const atEnds = (path, posts) => [path[0], path.at(-1)].map(p => posts.reduce((a, b) => dist([b[1], b[2]], p) < dist([a[1], a[2]], p) ? b : a));

// A level run: base on the floor, iron, rail. z is the floor. `posts` are those
// that stand at its ends: see taken(). `ends` is for the iron: see ironwork().
export function levelRail(g, path, {parts = 1, posts, ends} = {}) {
  const two = atEnds(path, posts), M = meeting(path.map(p => [p[0], p[1], p[2] + RAIL - SLOPE]), two, ['shaft', 'shaft']);
  g.mat('stairsOak');
  // The plinth is .15 high, in two steps (H1578, LoC 8468).
  const side = [[.056, 0], [.056, .075], [.048, .083], [.045, .090], [.045, .135], [.036, .145], [.030, .152], [.030, SILL - .03], [.036, SILL - .02], [.030, SILL]]; g.mould([...side, ...side.map(([o, z]) => [-o, z]).reverse(), side[0]], path, {step: .3});
  const high = RAIL - SLOPE, open = RAIL - UNDER - ARCH - SILL;
  split(g, path, parts, SILL, open, high, frame(g, M, SILL - high, SILL + open - high), ends);
  headRail(g, M, two);
}
// A run on the slope of a flight. The path is the line of the nosings. `band`
// adds the broad rounded moulding under the raised flights. `how` it meets the
// two posts: see meeting().
export const STRING_FOOT = .014;                 // lower edge of the string's moulding over the line of the nosings
export const BAND_UNDER = .25;                 // depth of the string of a raised flight under the nosings
export function stairRail(g, nosings, {under = .34, parts = 1, band = false, posts, how, ends} = {}) {
  const M = meeting(nosings, posts, how), path = lineOver(M);
  g.mat('stairsOak');
  // The moulding of the string runs just over the noses of the steps, which touch its lower
  // edge; under it the board is flat, and tread and riser end square against that (H1576,
  // LoC 4929). It ran .04 lower: every nose was driven into the moulding, and the board
  // showed only as a dark undercut wedge at the back of each step (note 51).
  const top = [[.052, STRING_FOOT + .012], [.052, STRING_FOOT + .034], [.040, STRING_FOOT + .046], [.034, STRING_FOOT + .058], [.034, STRING - .03], [.040, STRING - .02], [.034, STRING]];
  const flat = [[.036, -under], [.036, -under + .05], [.030, -under + .06], [.030, STRING_FOOT], [.040, STRING_FOOT + .006]];
  // From below, on the side of the well: a bead, one bold half round .10 high, a hollow,
  // two beads, and a plain board (H1577, H1578, LoC 13235). It was .16 high and the
  // string .11 deeper. The side of the steps is flat like that of the lower flight.
  const outer = band ? [[.030, -under], [.048, -under + .006], [.048, -under + .020], [.040, -under + .026], ...range(-1, 1, 6).map(t => [.040 + .046 * Math.sqrt(Math.max(0, 1 - t * t)), -under + .078 + .050 * t]), [.036, -under + .136], [.050, -under + .142], [.050, -under + .150], [.042, -under + .154], [.050, -under + .158], [.050, -under + .166], [.040, -under + .172], [.040, -.045], [.052, -.02], [.052, .03], [.040, .045], [.034, .06], ...top.slice(4)] : [...flat, ...top];
  const half = [...flat, ...top];
  g.mould([...half, ...[...outer].reverse().map(([a, b]) => [-a, b]), half[0]], path, {step: .2});
  const open = SLOPE - UNDER - ARCH - STRING;
  split(g, path, parts, STRING, open, 0, frame(g, M, STRING, STRING + open), ends);
  headRail(g, M, posts, band ? PITCH.upper : PITCH.plain);
}
// The line of the nosings as rail and string follow it, eased towards the caps.
const lineOver = M => M.at.filter((s, i, l) => !i || i === l.length - 1 || M.ease.some((q, e) => q && M.from(e, s) < q.over + .05) || M.marks.has(s)).map(s => M.P(s, 0, M.line(s)));
export const easedLine = (nosings, posts, how) => lineOver(meeting(nosings, posts, how));
// The face of the string in the corner over each tread, behind its moulding. The
// long face of the string has its points under the treads, in the dark: the
// corner came out black and looked like a hole (note 51). This one has all its
// points in the open. `level(x, y)` gives the tread there, or nothing; `face` is
// the profile, [from the middle, under the line] from the top down, a hair
// proud of that of the string: the flat board alone, for the moulding is all in the open.
// A last narrow strip goes into the tread. The face stopped 1.5 mm over it, and the black
// behind showed as a crack along the end of every step (note 51).
export const CHEEK = .0320, SUNK = .003;
const FACE = [[CHEEK, -STRING_FOOT - .001], [CHEEK, .22]];
export function cheeks(g, path, level, {sides = [1]} = {}) {
  const A = along(path), F = FACE, n = Math.ceil(A.total / .012), EDGE = .0015; g.mat('stairsOak');
  for (const e of sides) {
    let run = []; const at = (c, o, z) => [c.x + Math.sin(c.a) * o * e, c.y - Math.cos(c.a) * o * e, z];
    const lay = () => {
      for (let j = 1; j < F.length; j++) {
        const [[o0, d0], [o1, d1]] = [F[j - 1], F[j]], seen = run.filter(c => c.z - d0 > c.lo + EDGE + .001); if (seen.length < 3) continue;
        // Eight along the corner, one before the nose of the next step and one in its riser,
        // and four rows on the tall flat: with four points and no row between, the light ran in
        // long folds from the moulding to the tread, and the board hung there like cloth (H1597).
        const m = seen.length - 4, q = (m > 1 ? [...range(0, m, Math.min(8, m)).map(i => seen[Math.round(i)]), seen.at(-1)] : seen), rows = d1 - d0 > .1 ? [1, .75, .5, .25, 0] : [1, 0];
        // The grain goes by the true depth under the line. By rows it was squeezed into the wedge.
        const T = (i, c) => rows[i] * Math.min(1, (c.z - d0 - c.lo - EDGE) / (d1 - d0));
        const sheet = rows.map((_, i) => q.map(c => { const t = T(i, c); return at(c, mix(o0, o1, t), c.z - mix(d0, d1, t)); }));
        g.loft([sheet[0].map(([x, y, z]) => [x, y, z - EDGE - SUNK]), ...sheet], {flip: e < 0, uv: (i, k) => [-mix(d0, d1, T(Math.max(0, i - 1), q[k])) - (i ? 0 : EDGE + SUNK), q[k].s]});
      }
      run = [];
    };
    for (let i = 0; i <= n; i++) {
      const s = A.total * i / n, [x, y, z] = A.P(s), a = A.turn(s), c = {s, x, y, z, a}, lo = level(...at(c, .032, 0));
      if (run.length && lo !== run[0].lo) { run.push({...c, lo: run[0].lo}); lay(); }
      if (lo !== undefined && z - F[0][1] > lo) run.push({...c, lo});
    }
    lay();
  }
}
