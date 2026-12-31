// The captain's chair of the third-class dining saloons, smoking room and
// general room of Olympic and Titanic: a round seat, a flat bow on broad boards
// and slats, a crest rolled over backward, sabre legs on crossed stretchers.
//
// The legs are held to the deck by one long screw with a ball head, which goes
// down through the crossing of the stretchers; the seat, with all that stands
// on it, turns on the legs at the groove round its edge. In RMG 20506 the legs
// of one chair stand 40 degrees away from where its seat would have them, and
// those of others within 24. A room may turn a seat: {pose: {seat: 0..1}}.
//
// Sizes: six chairs in RMG 20506 (camera known) and RMG 20507 (solved with
// them), fitted together. crew/props/chair-third.md has the table.
//
// Axes: x out of the front, y to the right of whoever faces it, z up. The
// origin is on the deck under the screw.
import {add, sub, mul, dot, cross, unit} from '../core.mjs';
import {lerp, mix, smooth, along, stick} from './_chair-b58.mjs';

const WOOD = 'store/teak-worn', SCREW = 'store/brass-dull', PLATE = 'store/enamel-white', INK = 'store/ink-black';
const TAU = Math.PI * 2, DEG = Math.PI / 180, Z = [0, 0, 1];
const span = (a, b, n) => Array.from({length: n + 1}, (_, i) => lerp(a, b, i / n));

// --- the chair in numbers, metres ----------------------------------------------
const TOP = .762, BOW = .644, SEAT = .415, GROOVE = .386, APRON = .340;  // heights: crest, bow, seat, joint, foot of the apron
const RS = .213, RA = .200;                                              // seat, apron
const EL = {x: .053, a: .322, b: .284}, RAIL = .036, WIDE = .038;        // outer edge of the bow: half an ellipse; its height and breadth
const ROLL = {x: .012, r: .0265};                                         // the scroll that ends an arm
const FOOT = .232,W0 = .045, W1 = .027;                                 // legs: outer face at the foot; square at top and foot
const HUB = .073, BALL = .110;
// Outer face of a leg against its height: upright at the top, swept out, upright again at the foot.
const LEG = [[0, 1], [.03, .985], [.08, .86], [.13, .64], [.18, .40], [.23, .20], [.28, .07], [.34, .01], [.384, 0]];

// A place on the outer edge of the bow, `q` radians round from the back, `inn` in from it.
const out = q => unit([-Math.cos(q) / EL.a, Math.sin(q) / EL.b, 0]);
const bow = (q, inn, z) => { const n = out(q); return [EL.x - EL.a * Math.cos(q) - n[0] * inn, EL.b * Math.sin(q) - n[1] * inn, z]; };
const onSeat = (q, r, z) => [-r * Math.cos(q), r * Math.sin(q), z];

// A skin through rows of points, turned so that it looks away from the middle
// of its rows, or along `way`.
function skin(g, rows, {way, ...o} = {}) {
  let s = 0; for (let i = 0; i + 1 < rows.length; i++) { const R = rows[i], c = mul(R.reduce(add), 1 / R.length); for (let j = 0; j + 1 < R.length; j++) s += dot(cross(sub(R[j + 1], R[j]), sub(rows[i + 1][j], R[j])), way ?? sub(mul(add(R[j], R[j + 1]), .5), c)); }
  g.loft(rows, {...o, flip: s < 0});
}
// A flat piece, a fan from its first corner.
function flat(g, ring, n, uv = p => [p[1], p[0]]) {
  const v = ring.map(p => g.vertex(p, n, uv(p))), up = dot(ring.reduce((s, p, i) => add(s, cross(sub(p, ring[0]), sub(ring[(i + 1) % ring.length], ring[0]))), [0, 0, 0]), n) > 0;
  for (let i = 1; i + 1 < v.length; i++) up ? g.tri(v[0], v[i], v[i + 1]) : g.tri(v[0], v[i + 1], v[i]);
}
// The carved line of a volute: a low ridge that winds in on a face.
// It looks along u x v and begins at the angle `start`.
function volute(g, o, u, v, r0, r1, turns, n, wide, high, start = Math.PI / 2) {
  const N = unit(cross(u, v)), P = (r, a, h) => add(o, add(add(mul(u, r * Math.cos(a)), mul(v, r * Math.sin(a))), mul(N, h)));
  skin(g, span(0, 1, n).map(t => { const a = start - t * turns * TAU, r = lerp(r0, r1, t ** .85), w = wide / 2 * (1 - .45 * t); return [P(r + w, a, 0), P(r, a, high), P(r - w, a, 0)]; }), {way: N, creaseCol: [1]});
}

// --- the legs, held to the deck --------------------------------------------------
function base(g, {near, far}) {
  g.mat(WOOD);
  const zs = far ? [0, .15] : near ? span(0, .384, 14) : [0, .06, .12, .18, .26, .384], outer = z => lerp(RA + .001, FOOT, along(LEG, z)), wide = z => lerp(W1, W0, smooth(Math.min(1, z / .36)));
  for (let k = 0; k < 4; k++) {
    const q = (k + .5) * TAU / 4, r = [Math.cos(q), Math.sin(q), 0], a = [-r[1], r[0], 0];
    if (far) skin(g, [...zs, .345].map(z => { const o = outer(z), w = wide(z); return [[o, -w / 2], [o, w / 2], [o - w, w / 2], [o - w, -w / 2]].map(([x, y]) => add(add(mul(r, x), mul(a, y)), [0, 0, z])); }), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
    else stick(g, zs.map(z => ({p: add(mul(r, outer(z)), [0, 0, z]), a, b: r, w: wide(z), d: wide(z)})), {c: near ? .0022 : .002, wood: WOOD, ends: 's'});
    // Stretchers: four arms that swell into the crossing.
    const H = .030, rs = far ? [H, .20] : near ? [H, .036, .043, .051, .060, .072, .09, .13, .17, .207] : [H, .038, .050, .068, .11, .205], C = far ? 0 : .003, T = .012;
    const half = x => .0135 + .0165 * Math.max(0, 1 - (x - H) / .052) ** 2.2, mid = x => HUB - .008 * (x / .2) ** 1.6;
    skin(g, rs.map(x => { const w = half(x), m = mid(x), c = Math.min(C, w * .4); return (far ? [[-w, T], [w, T], [w, -T], [-w, -T]] : [[-w + c, T], [w - c, T], [w, T - c], [w, -T], [-w, -T], [-w, T - c]]).map(([y, z]) => add(add(mul(r, x), mul(a, y)), [0, 0, m + z])); }), {closeU: true, creaseCol: far ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5, 6]});
    if (!k) for (const s of [1, -1]) flat(g, [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => add(add(mul(r, x * (H + .0002)), mul(a, y * (H - (s > 0 ? C : 0)))), [0, 0, HUB + s * T])), [0, 0, s]);
  }
  // The ring under the seat.
  const n = far ? 10 : near ? 56 : 30, ring = far ? [[RA, APRON], [RA, GROOVE + .003]] : [[RA - .022, GROOVE - .002], [RA - .022, APRON + .001], [RA - .003, APRON], [RA, APRON + .003], [RA, GROOVE - .0025], [RA - .0022, GROOVE - .001], [RA - .0022, GROOVE + .002]];
  g.turn(ring, n);
  if (!far) for (const y of [-1, 1]) g.box([-RA + .02, y * .055 - .022, APRON + .012], [RA - .02, y * .055 + .022, APRON + .036]); // bearers under the seat, inferred
  // The screw: ball, neck, collar, pin, and the socket in the deck with its cover beside it.
  g.mat(SCREW); const B = .0165, s = far ? 5 : near ? 24 : 9, ball = far ? [-.9, 0, .9] : span(-1.15, Math.PI / 2, near ? 10 : 5);
  g.turn([...far ? [] : [[.0135, HUB + .010], [.0135, HUB + .0135], [.0072, HUB + .0165], [.0066, BALL - B - .001]], ...ball.map(t => [Math.max(0, B * Math.cos(t)), BALL + B * Math.sin(t)]), ...far ? [[0, BALL + B]] : []], s);
  g.turn(far ? [[.0085, 0], [.0085, HUB - .01]] : [[.0085, 0], [.0085, .043], [.0125, .046], [.0135, .049], [.0135, HUB - .0105]], far ? 4 : s);
  if (!far) { g.turn([[.0130, 0], [.0130, .0014], [.0110, .0026], [.0086, .0026]], s); g.at({X: [1, 0, 0], Y: [0, 1, 0], Z, o: [.008, .024, 0], flip: false}, () => g.turn([[.0100, 0], [.0100, .0022], [.0080, .0036], [0, .0036]], s)); }
}

// --- the seat -------------------------------------------------------------------
// Turned; dished; its edge rounded above, hollowed in below to the joint.
function disc(g, {near, far}) {
  g.mat(WOOD);
  const n = far ? 10 : near ? 56 : 30, edge = far ? [[RA, GROOVE], [RS, GROOVE + .010], [RS - .004, SEAT]] : [[RA - .003, GROOVE + .0012], [RA + .002, GROOVE + .0012], [RA + .008, GROOVE + .0035], [RS - .0005, GROOVE + .0085], [RS, SEAT - .0095], ...(near ? [15, 35, 55, 75, 90] : [30, 62, 90]).map(t => [RS - .010 * (1 - Math.cos(t * DEG)), SEAT - .010 * (1 - Math.sin(t * DEG))])];
  g.turn(edge, n);
  const r0 = edge.at(-1)[0], dish = r => SEAT - .009 * smooth(Math.min(1, Math.max(0, (r0 - .004 - r) / .10))), rs = far ? [r0, 0] : near ? [r0, .200, .186, .168, .148, .125, .10, .06, 0] : [r0, .180, .14, .10, 0];
  const top = rs.map(r => Array.from({length: n}, (_, j) => [r * Math.cos(j / n * TAU), r * Math.sin(j / n * TAU), far ? SEAT : dish(r)]));
  skin(g, top, {closeU: true, way: Z, uv: (i, j) => { const p = top[i][(j + n) % n]; return [p[1] + .3, p[0] + .3]; }});
  if (!far) flat(g, Array.from({length: 18}, (_, j) => [(RA - .004) * Math.cos(j / 18 * TAU), (RA - .004) * Math.sin(j / 18 * TAU), GROOVE + .0015]), [0, 0, -1]);
}

// --- what stands on the seat ------------------------------------------------------
const POST = [37 * DEG, 33 * DEG], INNER = 28.6 * DEG, PITCH = .034; // turn from the back at foot and head; half the opening at the head; slats at the foot
function uprights(g, {near, far}) {
  const z0 = SEAT - .004, z1 = BOW - RAIL + .003;
  const board = S => far ? skin(g, S.map(({p, a, b, w, d}) => [[-w / 2, 0], [w / 2, 0], [w / 2, -d], [-w / 2, -d]].map(([x, y]) => add(p, add(mul(a, x), mul(b, y))))), {closeU: true, creaseCol: [0, 1, 2, 3, 4]}) : stick(g, S, {c: near ? .002 : .0018, wood: WOOD});
  g.mat(WOOD);
  for (const e of [-1, 1]) {
    // Broad posts, one behind each arm.
    { const p = onSeat(e * POST[0], .206, z0), q = bow(e * POST[1], .013, z1), b = unit(add(out(e * POST[1]), mul(onSeat(e * POST[0], 1, 0), 1))), a = unit(cross(Z, b)); board([0, 1].map(t => ({p: mix(p, q, t), a, b, w: lerp(.044, .048, t), d: .020}))); }
    // The boards under the arms, sawn to an ogee and leaning out.
    const S = (far ? [0, .45, 1] : span(0, 1, near ? 16 : 7)).map(t => { const u = smooth(Math.min(1, t / .82)); return {p: [lerp(.004, -.043, u), e * lerp(.209, .269, smooth(t)), lerp(z0, z1, t)], a: [1, 0, 0], b: [0, e, 0], w: lerp(.062, .047, u) - .003 * Math.sin(Math.PI * t), d: .022}; });
    board(S);
  }
  // Five slats with six gaps between, spread at both ends so that the gaps close in points.
  // They and their rail stand on a curve flatter than the seat, .188 behind the screw.
  const HIGH = .028, line = (y, inn, z) => [-.188 + .010 * (y / .12) ** 2 + inn, y, z], head = q => bow(q, .015, z1);
  for (const i of [-2, -1, 0, 1, 2]) {
    const p = line(i * PITCH, .004, SEAT + HIGH - .004), q = head(i * INNER / 3), b = unit(add(out(i * INNER / 3), [-1, i * .06, 0])), a = unit(cross(Z, b));
    const ts = far ? [0, 1] : near ? [0, .025, .055, .09, .14, .5, .86, .91, .945, .975, 1] : [0, .045, .12, .5, .88, .955, 1];
    board(ts.map(t => { const l = Math.min(t, 1 - t) / .13, k = far ? .12 : Math.max(0, 1 - l) ** 2, m = lerp(.0335, .047, t); return {p: mix(p, q, t), a, b, w: lerp(.0165 + .004 * t, m, k), d: .011}; }));
  }
  // The low rail they stand on.
  const n = far ? 2 : near ? 14 : 6, B = .002, sec = far ? [[0, 0], [0, HIGH], [.020, HIGH], [.020, 0]] : [[0, 0], [0, HIGH - B], [B, HIGH], [.020 - B, HIGH], [.020, HIGH - B], [.020, 0]];
  const cut = y => sec.map(([d, h]) => line(y, d, h ? SEAT + h : SEAT - .004));
  skin(g, span(-.113, .113, n).map(cut), {creaseCol: far ? [1, 2] : [1, 2, 3, 4]}); if (!far) for (const e of [-1, 1]) flat(g, cut(e * .113), [0, e, 0], p => [p[0], p[2]]);
}

// --- the bow with its scrolls ---------------------------------------------------------
function rail(g, {near, far}) {
  g.mat(WOOD); const end = Math.acos((EL.x - ROLL.x) / EL.a), H = RAIL, W = WIDE;
  // Section: [in from the outer edge, down from the top]. A bead runs along the outer upper arris.
  const sec = far ? [[0, 0], [0, H], [W, H], [W, 0]] : near ? [[.0066, .0014], [.0056, .0004], [.0042, 0], [.0018, .0006], [.0004, .0024], [0, .0046], [.0008, .0064], [.0020, .0076], [.0016, .010], [.0016, H - .004], [.0030, H - .001], [.0056, H], [W - .005, H], [W - .001, H - .003], [W, H - .006], [W, .006], [W - .0015, .0022], [W - .0055, .0006]] : [[.0060, .0010], [.0040, 0], [.0006, .0020], [.0004, .0058], [.0018, .0082], [.0018, H - .003], [.0045, H], [W - .004, H], [W, H - .004], [W, .0045], [W - .0045, .0006]];
  const qs = span(-end, end, far ? 8 : near ? 50 : 24), rows = qs.map(q => sec.map(([d, h]) => bow(q, d, BOW - h)));
  skin(g, rows, {closeU: true, creaseCol: far ? [0, 1, 2, 3, 4] : near ? [0, 8] : [0, 4]});
  for (const e of [-1, 1]) scroll(g, e, near, far);
  if (!far) for (const e of [-1, 1]) tail(g, e, near);
}
// The end of an arm rolls over and down, and is a little wider than the arm.
function scroll(g, e, near, far) {
  const {r: R, x: X} = ROLL, zc = BOW - R, y = [EL.b - WIDE - .0015, EL.b + .0010], C = far ? 0 : .0028, n = far ? 6 : near ? 32 : 14, as = span(90, -200, n).map(a => a * DEG), at = (a, r, yy) => [X + r * Math.cos(a), e * yy, zc + r * Math.sin(a)];
  g.mat(WOOD); const across = far ? [[R, y[0]], [R, y[1]]] : near ? [[R - C, y[0]], [R - C * .3, y[0] + C * .3], [R, y[0] + C], [R, y[1] - C], [R - C * .3, y[1] - C * .3], [R - C, y[1]]] : [[R - C, y[0]], [R, y[0] + C], [R, y[1] - C], [R - C, y[1]]];
  // Rows run round it, so that the grain follows the arm over the end.
  { const rows = as.map(a => across.map(([r, yy]) => at(a, r, yy))); let s = 0; for (let i = 0; i < n; i++) { const [p, q, t] = [rows[i][0], rows[i].at(-1), rows[i + 1][0]]; s += dot(cross(sub(q, p), sub(t, p)), sub(p, [X, p[1], zc])); } g.loft(rows, {flip: s < 0}); }
  for (const [k, yy] of [[-1, y[0]], [1, y[1]]]) {
    const N = [0, e * k, 0], m = far ? 7 : near ? 32 : 14; g.mat(WOOD);
    flat(g, Array.from({length: m}, (_, i) => at(i / m * TAU, R - C, yy)), N, p => [p[2], p[0]]);
    // The carved spiral winds from the top forward and in.
    if (!far) { const o = [X, e * yy, zc], u = cross(Z, N); volute(g, o, u, Z, R - .0065, .0065, (near ? 1.75 : 1.5) * Math.sign(u[0]), near ? 46 : 14, .0042, .0017); g.at({X: [0, 0, 1], Y: cross(N, [0, 0, 1]), Z: N, o, flip: false}, () => g.turn([[.0052, 0], [.0044, .0016], [.0022, .0025], [0, .0028]], near ? 14 : 6)); }
  }
}
// The thin layer on top of each arm that runs forward from the crest and ends in a nib.
function tail(g, e, near) {
  g.mat(WOOD); const q0 = CREST[0] - .02, q1 = Math.acos((EL.x + .034) / EL.a), n = near ? 22 : 7, H = .006, B = .0015;
  const rows = span(0, 1, n).map(t => { const q = e * lerp(q0, q1, t), l = (1 - t) * .20, w = .0225 * Math.sqrt(Math.min(1, l / .014 + .02)), m = lerp(.0215, .0235, t), a = m - w / 2, b = m + w / 2, c = Math.min(B, w * .3), h = H * Math.min(1, .3 + l / .010); return [[a, -.001], [a, h - c], [a + c, h], [b - c, h], [b, h - c], [b, -.001]].map(([d, z]) => bow(q, d, BOW + z)); });
  skin(g, rows, {creaseCol: [1, 2, 3, 4]});
}

// --- the crest --------------------------------------------------------------------------
// Half its breadth as an angle, at the foot and at the top; between them a hollow sweep.
const CREST = [41 * DEG, 29.5 * DEG], RISE = TOP - BOW;
// Back and front of its section, foot to top: [in from the edge of the bow, up], millimetres.
// It leans back: the roll stands out 32 mm behind the bow.
const BACK = [[8, 0], [6, 20], [2, 42], [-4, 62], [-9, 78], [-11, 86], [-17.5, 89.5], [-25.5, 91.5], [-31, 96], [-32.5, 102], [-30, 109.5], [-24, 115.5], [-16, 118]], FRONT = [[33.5, 0], [31.5, 20], [27, 42], [20, 62], [12.5, 78], [9.5, 84], [7, 90], [5, 95.5], [2.5, 101], [-.5, 106], [-4, 111], [-9, 115.5], [-16, 118]];
function crest(g, {near, far}, plate) {
  g.mat(WOOD);
  const ids = far ? [0, 4, 8, 12] : near ? null : [0, 2, 4, 6, 7, 8, 10, 11, 12];
  const fine = L => { const M = []; for (let i = 0; i + 1 < L.length; i++) { const P = k => L[Math.max(0, Math.min(L.length - 1, k))]; for (const t of [0, .5]) M.push([0, 1].map(c => { const [a, b, d, f] = [P(i - 1)[c], P(i)[c], P(i + 1)[c], P(i + 2)[c]]; return b + .5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - f + t * (3 * (b - d) + f - a))); })); } return [...M, L.at(-1)]; };
  const B = ids ? ids.map(i => BACK[i]) : fine(BACK), F = ids ? ids.map(i => FRONT[i]) : fine(FRONT), half = h => CREST[1] + (CREST[0] - CREST[1]) * Math.max(0, 1 - h / 104) ** 2.1, at = (u, [d, h]) => bow(u * half(h), d / 1000, BOW + h / 1000 - (h ? 0 : .001));
  const line = [...B, ...F.slice(0, -1).reverse()], n = far ? 4 : near ? 28 : 14;
  skin(g, span(-1, 1, n).map(u => line.map(p => at(u, p))));
  for (const e of [-1, 1]) {
    const way = [.45, e, .35]; g.mat(WOOD); skin(g, B.map((b, k) => k === B.length - 1 ? [at(e, b), at(e, [b[0] + .01, b[1]])] : [at(e, b), at(e, F[k])]), {way, uv: (i, j) => [j * .025, i * .012]});
    if (far) continue;
    // A small volute on the end of the roll, and the square nib at the foot.
    const q = e * half(101), o = bow(q + e * .002, -.0145, BOW + .1015), t = unit([Math.sin(q) * EL.a, Math.cos(q) * EL.b, 0]), N = mul(t, e), v = Z, u = unit(cross(v, N)); volute(g, add(o, mul(N, .0004)), u, v, .0115, .003, 1.4, near ? 30 : 10, .0034, .0015, 0);
    stick(g, [-.012, .030].map(d => ({p: bow(e * (CREST[0] + d), .0080, BOW + .0105), a: unit(sub(bow(e * CREST[0], .034, 0), bow(e * CREST[0], .008, 0))), b: Z, w: .0275, d: .0145})).map(s => ({...s, p: add(s.p, mul(s.a, .0125))})), {c: .0012, wood: WOOD, ends: 'se'});
  }
  if (plate) badge(g, near, far, at);
}
// The oval plate of the saloons, let on to the back. Dark marks lie across its
// middle and one at the end like a screw; nobody can read them, so none is made up.
function badge(g, near, far, at) {
  const o = at(0, [4.2, 31]), up = unit(sub(at(0, [2, 42]), at(0, [6, 20]))), a = [0, 1, 0], N = [-up[2], 0, up[0]], n = far ? 8 : near ? 40 : 16, ring = (k, h) => Array.from({length: n}, (_, i) => { const q = i / n * TAU; return add(o, add(add(mul(a, .0165 * k * Math.cos(q)), mul(up, .011 * k * Math.sin(q))), mul(N, h))); });
  // The back of the crest is bent across, so the plate stands off it at the ends of its breadth.
  g.mat(PLATE); if (!far) skin(g, [ring(1, -.002), ring(1, .0012), ring(.93, .0020)], {closeU: true, creaseRow: [1]}); flat(g, ring(far ? 1 : .93, .0020), N);
  if (near) { g.mat(SCREW); for (const s of [-1, 1]) { const c = add(o, add(mul(a, s * .0122), mul(N, .0018))); g.at({X: a, Y: cross(N, a), Z: N, o: c, flip: false}, () => g.turn([[.0017, 0], [.0015, .0007], [0, .0010]], 10)); } }
}

export default {
  name: 'chair-third', label: 'Captain\'s chair of third class', ship: 'Olympic',
  evidence: 'RMG 20506, dining saloon, and RMG 20507, smoking room, Olympic; Shipbuilder 1911, Figs 118 and 119',
  status: 'sister',
  note: 'Held to the deck by one screw with a ball head through the crossing of its stretchers; the seat turns on the legs. Both read from the photographs, where legs and seat stand at different angles. Metal of the screw, the bearers under the seat and what is written on the plate are not known: brass, plain bars and nothing are put. No surviving chair was found.',
  mount: 'floor', budget: 4800, wear: 2, material: WOOD,
  // plate: the oval white plate of the saloons; the smoking and general rooms had none.
  options: {form: 'plain', plate: true},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 14100}, far: {with: {form: 'far'}, at: 8, budget: 520}},
  moving: {seat: {how: 'turn', axis: Z, at: [0, 0, 0], from: -180, to: 180, rest: 0}},
  as: ['second/spindle', 'second/smokeChair'],
  look: [-.03, 0, .42],
  photos: [
    {file: 'greenwich/RMG-20507.jpg', note: 'Olympic, smoking room', light: 'day', shift: true, crop: [950, 690, 1160, 1000],
      // The camera of the fit of all six chairs, moved by 3 pixels on to the bow of this one and
      // handed over as ten places of its space. They are worked out, not read, so how well they
      // agree says nothing; the overlay does.
      points: [[-.25, -.15, .75, 970.8, 711.6], [-.25, .15, .75, 970, 690.9], [.2, -.2, 0, 1141.9, 998.6], [.2, .2, 0, 1117.3, 930.4], [-.2, -.2, 0, 987.6, 969.3], [-.2, .2, 0, 984.4, 908.4], [.05, -.28, .62, 1086.9, 779.6], [.05, .28, .62, 1064.2, 728.7], [0, 0, .4, 1056, 820.5], [0, 0, .1, 1055.5, 916.9]]},
    {file: 'greenwich/RMG-20506.jpg', note: 'Olympic, dining saloon, the chair at the left', light: 'day', crop: [150, 740, 390, 1062]},
    {file: 'greenwich/RMG-20506.jpg', note: 'The same picture, from behind', light: 'day', crop: [490, 820, 730, 1066]},
  ],
  draw(g, p) {
    const q = {near: p.with.form === 'near', far: p.with.form === 'far'};
    base(g, q);
    p.move('seat', () => { disc(g, q); uprights(g, q); rail(g, q); crest(g, q, p.with.plate); });
  },
};
