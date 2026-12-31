// The two verandah cafés and palm courts at the after end of A deck.
//
// Plan, openings and furniture: Titanic's plan. Walls: Olympic, Figs. 85 and
// 86 of The Shipbuilder 1911, and st0284, whose ship is not certain.
import {roomOf, itemsIn} from '../plan.mjs';
import {flatOf, falsely} from '../overhead.mjs';
import {door} from '../fittings.mjs';
import {besideWalls} from '../plant-room.mjs';
import {level, lined, around, course, gaps, shape, frame, FINE, hang, range, TAU, shell, place, mix, smooth} from './lounge-kit.mjs';

const OLY = {status: 'sister', ship: 'Olympic'};
const F85 = 'Shipbuilder 1911, Fig. 85', F86 = 'Shipbuilder 1911, Fig. 86', ST = 'st0284 (verandah, ship uncertain)', NARA = 'NARA 5722336';
// The ceiling is a lining under the beams: Fig. 85 has fields over 2 m broad and no beam across
// them. Its height comes from the steel, 2.607; the panelling of Olympic's café sold in 1935 was
// 8 ft 6, 2.59. It was 2.795, the plate itself, and ten beams came .15 through it.
const H = flatOf('a-palm-port'), LINED = .05 /* the walls stand so far inside the plan's line */, FACE = .16, SPRING = 1.93, OUT = .34, RISE = H - SPRING, PITCH = .105, BAT = .011, THICK = .014, BAND = .10, LO = .584, HI = 2.491;
// The wall face stands upright, then curves forward to the ceiling.
const F = z => z <= SPRING ? FACE : FACE + OUT * (1 - Math.sqrt(Math.max(0, 1 - ((z - SPRING) / RISE) ** 2)));
// Head of an opening whose corners have radius r. r equal to half the width
// makes a round arch.
const top = (o, x) => o.hi - o.r + Math.sqrt(Math.max(0, o.r ** 2 - Math.max(0, Math.abs(x - o.c) - (o.h - o.r)) ** 2));
const half = (o, z) => z < o.hi - o.r ? o.h : z > o.hi ? 0 : o.h - o.r + Math.sqrt(Math.max(0, o.r ** 2 - (z - o.hi + o.r) ** 2));
const outline = (o, by = 0, n = 26) => {
  const h = o.h + by, r = o.r + by, s = o.hi - o.r, a = range(Math.PI, Math.PI / 2, n / 2).map(t => [o.c - (h - r) + r * Math.cos(t), s + r * Math.sin(t)]);
  return [[o.c - h, o.lo], ...a, ...[...a].reverse().map(([x, z]) => [2 * o.c - x, z]).slice(h - r < .001 ? 1 : 0), [o.c + h, o.lo]];
};

export function palms(s) {
  s.part({id: 'lounge/verandahs', name: 'Verandah cafés and palm courts', parent: 'ship', material: 'loungeTrellis', evidence: `${NARA}; ${F85}; ${F86}; ${ST}`, region: 'lounge', ...OLY,
    note: 'Plans from Titanic. Finish from Olympic. The two rooms are taken to match.'});
  for (const [id, side] of [['a-palm-starboard', -1], ['a-palm-port', 1]]) one(s, id, side);
}

function one(s, id, side) {
  const r = roomOf(id), walls = lined(r, LINED), L = level(r), name = side > 0 ? 'port' : 'starboard', P = 'lounge/' + name;
  s.part({id: P, name: side > 0 ? 'Port palm court' : 'Starboard palm court', parent: 'lounge/verandahs', material: 'loungeTrellis', evidence: NARA, ...OLY});
  const part = (o, draw) => s.part({parent: P, material: 'loungeTrellis', evidence: `${F86}; ${F85}; ${ST}`, ...OLY, ...o, id: `${P}/${o.id}`}, g => { g.step = .3; g.at(L, () => draw(g)); });
  for (const w of walls) w.arches = openings(w);

  part({id: 'floor', name: 'Chequered floor', material: 'loungeCheck', evidence: F85}, g => g.fill(r.ring, ([x, y]) => [x, y, .004], {step: .4, uv: ([x, y]) => [(x + y) * Math.SQRT1_2, (y - x) * Math.SQRT1_2]}));
  part({id: 'ground', name: 'Wall ground', material: 'loungeCream'}, g => { for (const w of walls) g.at(w.frame, () => ground(g, w)); });
  part({id: 'trellis', name: 'Trellis', note: 'Square mesh of about 10 cm, scaled from the chairs.'}, g => {
    for (const w of walls) g.at(w.frame, () => { lattice(g, w); for (const o of w.arches) band(g, o); });
    const runs = around(walls, w => w.arches.filter(o => !o.lo).map(o => [o.c - o.h - .02, o.c + o.h + .02]));
    course(g, runs, [[FACE, 0], [FACE + .03, 0], [FACE + .03, .10], [FACE + .018, .12], [FACE, .125]]);
    course(g, runs, [[FACE, LO - .075], [FACE + .025, LO - .07], [FACE + .045, LO - .045], [FACE + .045, LO - .02], [FACE + .03, LO - .012], [FACE, LO - .010]]);
  });
  part({id: 'glazing', name: 'Arched windows', material: 'loungeBronze', evidence: `${NARA} for place; ${F85}; ${F86}`}, g => { for (const w of walls) for (const o of w.arches) if (o.kind === 'window' || o.kind === 'mirror') g.at(w.frame, () => glazing(g, o)); });
  part({id: 'doors', name: 'Doors', material: 'loungeBronze', evidence: `${NARA} for place`, status: 'inferred', ship: 'Titanic', note: 'The plan gives a turning door to the smoking room from the port side only. Its form, and that of the bar doors, is inferred.'}, g => { for (const w of walls) for (const o of w.arches) if (!o.lo) g.at(w.frame, () => g.at(place(o.c, 0, 0), () => way(g, o, side))); });
  part({id: 'ceiling', name: 'Ceiling', material: 'loungeCream', note: 'Square cased ribs, bulbs where they cross.'}, g => ceiling(g, r, walls));
  part({id: 'growth', name: 'Ivy, trees and brackets', material: 'loungeIvy'}, g => { for (const w of walls) g.at(w.frame, () => growth(g, w, r.ring)); });
  furnish(s, P, id, L, side);
}

// Titanic's openings, with mirrored arches in the blank lengths between them.
function openings(w) {
  const out = [];
  for (const h of w.holes) {
    const c = (h.a + h.b) / 2, k = (h.b - h.a) / 2;
    if (h.type === 'window') out.push({kind: 'window', c, h: k - .01, r: k - .01, lo: h.lo, hi: h.hi, hole: h});
    else out.push({kind: k > .9 ? 'open' : k > .5 ? 'turning' : 'door', c, h: k, r: k > .9 ? .42 : .02, lo: 0, hi: h.hi, hole: h});
  }
  if (!w.holes.some(h => h.type === 'window')) {
    for (const [a, b] of gaps(w.l, w.holes.map(h => ({a: h.a - .16, b: h.b + .16})))) {
      const A = a < .01 ? .34 : a, B = b > w.l - .01 ? w.l - .34 : b, l = B - A;
      if (l < .62) continue;
      const n = Math.max(1, Math.round((l + .36) / 1.56)), p = .36, k = Math.min(1.25, (l - p * (n - 1)) / n), gap = n > 1 ? (l - k * n) / (n - 1) : 0;
      for (let i = 0; i < n; i++) out.push({kind: 'mirror', c: n > 1 ? A + k / 2 + i * (k + gap) : (A + B) / 2, h: k / 2, r: k / 2, lo: LO, hi: HI});
    }
  }
  return out.sort((p, q) => p.c - q.c);
}
const ends = w => [z => F(z) / Math.tan(w.a0 / 2), z => w.l - F(z) / Math.tan(w.a1 / 2)];

function ground(g, w) {
  const [L0, L1] = ends(w), clamp = (x, z) => Math.min(Math.max(x, L0(z)), L1(z));
  const sheet = (xs, z0, z1, n) => g.loft(range(0, 1, n).map(t => [...xs].reverse().map(x => { const a = typeof z0 === 'function' ? z0(x) : z0, z = mix(a, z1, t); return [x === 0 ? L0(z) : x === w.l ? L1(z) : clamp(x, z), F(z), z]; })), {uv: (i, j) => [j * .2, i * .2]});
  g.mat('loungeCream');
  for (const [a, b] of gaps(w.l, w.arches.map(o => ({a: o.c - o.h, b: o.c + o.h})))) { const xs = range(a, b, Math.max(1, Math.ceil((b - a) / .4))); xs[0] = a; xs[xs.length - 1] = b; sheet(xs, 0, SPRING, 4); sheet(xs, SPRING, H, 9); }
  for (const o of w.arches) {
    const xs = range(0, Math.PI, 28).map(t => o.c - o.h * Math.cos(t)); if (o.r < o.h - .01) { xs.length = 0; for (const t of range(0, Math.PI / 2, 9)) xs.push(o.c - o.h + o.r - o.r * Math.cos(t)); for (const t of range(0, Math.PI / 2, 9)) xs.push(o.c + o.h - o.r + o.r * Math.sin(t)); }
    sheet(xs, x => top(o, x), H, 9);
    if (o.lo) { sheet(range(o.c - o.h, o.c + o.h, 5), 0, o.lo, 5); g.quad([o.c + o.h, -.02, o.lo], [-2 * o.h, 0, 0], [0, FACE + .02, 0], {back: true}); g.quad([o.c - o.h, -.02, o.lo], [2 * o.h, 0, 0], [0, FACE + .02, 0]); }
    // Inside of the arch, deeper where the wall curves forward.
    const p = outline(o); g.loft([0, .5, 1].map(t => p.map(([x, z]) => [x, mix(F(z), -.05, t), z])), {});
    if (o.kind === 'window') {
      // Board behind the corners of the square opening, seen from the deck.
      const h = o.hole; for (const e of [-1, 1]) { const arc = outline(o).filter(([x, z]) => z > o.hi - o.r - .001 && e * (x - o.c) >= -1e-6); if (e < 0) arc.reverse(); g.fill([...arc.map(([x, z]) => [x, z]), [e > 0 ? h.b : h.a, o.hi - o.r], [e > 0 ? h.b : h.a, h.hi], [o.c, h.hi]], ([x, z]) => [x, -.052, z], {step: .5}); g.fill([...arc.map(([x, z]) => [x, z]), [e > 0 ? h.b : h.a, o.hi - o.r], [e > 0 ? h.b : h.a, h.hi], [o.c, h.hi]], ([x, z]) => [x, -.05, z], {step: .5, flip: true}); }
    }
  }
}

function lattice(g, w) {
  const [L0, L1] = ends(w); g.mat('loungeTrellis');
  const up = (x, z0, z1) => {
    const zs = [z0, ...range(0, 1, 7).map(t => mix(SPRING, H, t)).filter(z => z > z0 + .01 && z < z1 - .01), z1].filter(z => L0(z) < x - BAT && L1(z) > x + BAT); if (zs.length < 2 || zs.at(-1) - zs[0] < .02) return;
    g.loft(zs.map(z => [[x + BAT, F(z), z], [x + BAT, F(z) + THICK, z], [x - BAT, F(z) + THICK, z], [x - BAT, F(z), z]]), {creaseCol: [1, 2]});
  };
  const n = Math.floor(w.l / PITCH), x0 = (w.l - n * PITCH) / 2;
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * PITCH, o = w.arches.find(o => Math.abs(x - o.c) < o.h + BAND - .01);
    if (!o) { up(x, .02, H); continue; }
    if (o.lo) up(x, .02, o.lo - .03);
    const big = {...o, h: o.h + BAND - .01, r: o.r + BAND - .01, hi: o.hi + BAND - .01}; up(x, top(big, x), H);
  }
  for (let k = 1; k * PITCH < H - .03; k++) {
    const z = k * PITCH, holes = w.arches.map(o => { const q = {...o, h: o.h + BAND - .01, r: o.r + BAND - .01, hi: o.hi + BAND - .01}; return z > o.lo - .02 && z < q.hi ? {a: o.c - half(q, z), b: o.c + half(q, z)} : null; }).filter(Boolean);
    let a = L0(z); const end = L1(z), y = F(z) + THICK * .5;
    for (const h of [...holes, {a: end, b: end}]) { const b = Math.min(h.a, end); if (b - a > .02) g.box([a, y - THICK * .5, z - BAT], [b, y + THICK * .45, z + BAT], {skip: '-y', step: 2}); a = Math.max(a, h.b); }
  }
  // Inside the arches.
  for (const o of w.arches) {
    if (!o.lo && o.kind !== 'open') continue;
    const p = outline(o, 0, 26), far = [0]; for (let i = 1; i < p.length; i++) far.push(far[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const at = s => { let i = far.findIndex(v => v >= s - 1e-9); i = Math.max(1, i); const t = (s - far[i - 1]) / (far[i] - far[i - 1] || 1), d = [p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]], l = Math.hypot(...d) || 1; return {x: mix(p[i - 1][0], p[i][0], t), z: mix(p[i - 1][1], p[i][1], t), n: [d[1] / l, -d[0] / l]}; };
    const N = Math.round(far.at(-1) / PITCH);
    for (let i = 0; i < N; i++) { const q = at((i + .5) * far.at(-1) / N); g.tube([[q.x + q.n[0] * .005, 0, q.z + q.n[1] * .005], [q.x + q.n[0] * .005, F(q.z) - .003, q.z + q.n[1] * .005]], .011, 4); }
    for (const y of [.075, .18]) { let run = []; const done = () => { if (run.length > 1) g.tube(run, .010, 4); run = []; }; for (const s of range(0, far.at(-1), 40)) { const q = at(s); if (F(q.z) > y + .01) run.push([q.x + q.n[0] * .008, y, q.z + q.n[1] * .008]); else done(); } done(); }
  }
}
// Chain of small rings round each opening, between two rods.
function band(g, o) {
  g.mat('loungeTrellis');
  const on = (p, y = .010) => p.map(([x, z]) => [x, F(z) + y, z]);
  g.tube(on(outline(o, .010, 30)), .011, 5); g.tube(on(outline(o, BAND - .010, 30)), .010, 5);
  const p = outline(o, BAND / 2, 40), far = [0]; for (let i = 1; i < p.length; i++) far.push(far[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const N = Math.round(far.at(-1) / .072);
  for (let k = 0; k < N; k++) {
    const s = (k + .5) * far.at(-1) / N; const i = Math.max(1, far.findIndex(v => v >= s)), t = (s - far[i - 1]) / (far[i] - far[i - 1] || 1), d = [p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]], l = Math.hypot(...d) || 1, c = [mix(p[i - 1][0], p[i][0], t), mix(p[i - 1][1], p[i][1], t)];
    g.tube(range(0, 8, 8).map(j => { const a = j / 8 * TAU, u = .031 * Math.cos(a), v = .026 * Math.sin(a), x = c[0] + d[0] / l * u + d[1] / l * v, z = c[1] + d[1] / l * u - d[0] / l * v; return [x, F(z) + .008, z]; }), .0055, 3);
  }
}

function glazing(g, o) {
  const glass = o.kind === 'window', y = glass ? -.040 : .0, x0 = o.c - o.h, x1 = o.c + o.h, s = o.hi - o.r, p = outline(o);
  g.mat(glass ? 'glass' : 'mirror'); shape(g, p, y, {step: .3});
  g.mat('loungeBronze');
  frame(g, p, y, [[.004, -.02], [.004, .035], [-.012, .042], [-.036, .034], [-.042, .012], [-.042, -.02], [.004, -.02]]);
  // Bright border between two dark lines, tied by small square blocks.
  const W = o.h > .34 ? .105 : .085, mid = outline(o, -(W + .04) / 2), wide = (W - .04) / 2 - .008;
  g.mat('loungeSilver'); frame(g, mid, y, [[wide, .004], [wide, .016], [-wide, .016], [-wide, .004]], false);
  g.mat('loungeBronze'); frame(g, outline(o, -W), y, [[.010, -.01], [.010, .030], [-.010, .030], [-.010, -.01], [.010, -.01]], false);
  const far = [0]; for (let i = 1; i < mid.length; i++) far.push(far[i - 1] + Math.hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1]));
  for (let k = 0; k < 9; k++) {
    const v = far.at(-1) * (k + .5) / 9, i = Math.max(1, far.findIndex(q => q >= v)), t = (v - far[i - 1]) / (far[i] - far[i - 1] || 1), a = Math.atan2(mid[i][1] - mid[i - 1][1], mid[i][0] - mid[i - 1][0]);
    g.at({X: [Math.cos(a), 0, Math.sin(a)], Y: [0, 1, 0], Z: [-Math.sin(a), 0, Math.cos(a)], o: [mix(mid[i - 1][0], mid[i][0], t), y, mix(mid[i - 1][1], mid[i][1], t)], flip: false}, () => { for (const e of [-1, 1]) { g.box([e * .026 - .005, .005, -.024], [e * .026 + .005, .024, .024], {step: 1}); g.box([-.026, .005, e * .021 - .004], [.026, .024, e * .021 + .004], {step: 1}); g.box([e * .10 - .10 + (e < 0 ? .05 : .05), .005, -.003], [e * .10 + .05, .020, .003], {step: 1}); } });
  }
  const bar = (a, b, c, d, k = .022) => g.box([a, y - (glass ? .022 : 0), b], [c, y + k, d], {bevel: .004, step: 1}), t1 = mix(o.lo, s, .60), t2 = s;
  // The upright stops below the oval in a window and runs through a mirror.
  bar(o.c - .016, o.lo, o.c + .016, glass ? t2 : o.hi - W, .030);
  bar(x0 + W, t2 - .018, x1 - W, t2 + .018, .032); bar(x0 + W, t1 - .012, x1 - W, t1 + .012);
  bar(x0 + .02, o.lo, x1 - .02, o.lo + .04, .030); bar(x0 + W, o.lo + .085, x1 - W, o.lo + .105, .026);
  if (!glass) return;
  // Fan: an oval in the middle and a sweeping bar at each side.
  const R = o.r - W; g.tube(range(0, 24, 24).map(i => [o.c + R * .44 * Math.cos(i / 24 * TAU), y + .008, s + R * .52 + R * .46 * Math.sin(i / 24 * TAU)]), .010, 5);
  for (const e of [-1, 1]) g.tube(range(0, 1, 10).map(t => [o.c + e * R * (.42 + .54 * t), y + .008, s + R * (.44 - .40 * Math.sin(t * Math.PI / 2))]), .009, 5);
}

function way(g, o, side) {
  if (o.kind === 'door') {
    g.at(place(0, 0, 0, Math.PI), () => door(g, o.h * 2 - .02, o.hi - .02, {wood: 'loungeCream', light: true}));
    return;
  }
  // The white leaves of the way to the after deck (st0401): trades/deck-windows.mjs.
  if (o.kind === 'open') return;
  // Turning door: a round case with four leaves.
  // Only the half on this side is drawn; the smoking room draws its own face.
  const R = o.h - .03, h = o.hi - .02;
  g.mat('loungeWalnut'); shape(g, [[-o.h, 0], [-o.h, o.hi], [o.h, o.hi], [o.h, 0]], .012);
  g.at(place(0, .02, 0), () => {
    g.mat('loungeWalnut');
    const arc = (a0, a1, r, z) => range(a0, a1, 12).map(a => [r * Math.cos(a), r * Math.sin(a), z]);
    for (const e of [0, 1]) { const a0 = e ? Math.PI - .72 : 0, a1 = e ? Math.PI : .72; for (const [z0, z1] of [[0, .10], [.80, .87], [h - .24, h]]) g.loft([[R + .02, z0], [R + .02, z1], [R - .02, z1], [R - .02, z0], [R + .02, z0]].map(([r, z]) => arc(a0, a1, r, z)), {creaseRow: [1, 2, 3], both: true}); for (const a of [a0, a1]) g.tube([[R * Math.cos(a), R * Math.sin(a), 0], [R * Math.cos(a), R * Math.sin(a), h]], .035, 8); g.mat('glass'); g.loft([.10, h - .24].map(z => arc(a0, a1, R, z)), {both: true}); g.mat('loungeWalnut'); }
    g.loft([h - .24, h].map(z => arc(.72, Math.PI - .72, R, z)), {both: true});
    const lid = range(0, Math.PI, 18).map(a => [R * Math.cos(a), R * Math.sin(a)]); g.fill(lid, ([u, v]) => [u, v, h], {}); g.fill(lid, ([u, v]) => [u, v, h - .24], {flip: true});
    g.tube([[0, 0, 0], [0, 0, h - .24]], .03, 9);
    g.leaf([-R, 0], [R, 0], 'mid', () => { for (let i = 0; i < 2; i++) g.at(place(0, 0, 0, i * Math.PI / 2 + .55), () => { const w = R - .04, k = h - .25, bar = (a, b, c, d) => g.box([a, -.018, b], [c, .018, d], {bevel: .004, step: 1}); bar(.03, .02, .09, k); bar(w - .06, .02, w, k); bar(.09, .02, w - .06, .24); bar(.09, .72, w - .06, .80); bar(.09, k - .08, w - .06, k); g.box([.09, -.008, .24], [w - .06, .008, .72], {}); g.mat('glass'); g.quad([w - .05, 0, .79], [-w + .13, 0, 0], [0, 0, k - .86]); g.mat('loungeSilver'); g.tube([[.12, .045, 1.0], [w - .10, .045, 1.0]], .010, 6, {caps: true}); g.mat('loungeWalnut'); }); });
  });
  // Glazed panel with an oval over it, and bright strips down the sides.
  const f = .24, z0 = o.hi + .09, z1 = 2.56, w = o.h + .04, bar = (a, b, c, d, t = .02) => g.box([a, .10, b], [c, f + t, d], {bevel: .004, step: 1});
  g.mat('mirror'); g.quad([w, f - .02, z0], [-2 * w, 0, 0], [0, 0, z1 - z0], {step: .3}); g.mat('loungeBronze');
  bar(-w - .03, z0 - .03, w + .03, z0); bar(-w - .03, z1, w + .03, z1 + .03); for (const e of [-1, 1]) { bar(e * w - .015, z0, e * w + .015, z1); bar(e * (w - .16) - .010, z0, e * (w - .16) + .010, z1); }
  const c = (z0 + z1) / 2, q = (z1 - z0) / 2; g.tube(range(0, 28, 28).map(i => [.24 * Math.cos(i / 28 * TAU), f, c + (q - .01) * Math.sin(i / 28 * TAU)]), .011, 5);
  for (const e of [-1, 1]) for (const v of [-1, 1]) g.tube(range(0, 1, 8).map(t => [e * (.22 + (w - .40) * t), f, c + v * q * (.35 + .60 * t * t)]), .009, 5);
  void side;
}

function ceiling(g, r, walls) {
  g.mat('loungeCream'); g.fill(r.ring, ([x, y]) => [x, y, H], {flip: true, step: .4});
  const all = [{path: walls.map(w => w.p).reverse(), closed: true}], e = F(H);
  course(g, all, [[e - .03, H - .035], [e, H - .05], [e + .02, H - .035], [e + .035, H - .025], [e + .06, H - .02], [e + .07, H]]);
  const b = r.box, sgn = b[1] < 0 ? -1 : 1, xs = [58.3, 60.55, 62.8], ys = [5.3, 7.55].map(y => y * sgn), inner = Math.min(Math.abs(b[1]), Math.abs(b[3])), outer = Math.max(Math.abs(b[1]), Math.abs(b[3]));
  // The bay has cut corners, so a rib ends where the outline does.
  const edge = x => { let far = inner; r.ring.forEach((p, i) => { const q = r.ring[(i + 1) % r.ring.length], lo = Math.min(p[0], q[0]), hi = Math.max(p[0], q[0]); if (hi - lo > 1e-3 && x >= lo && x <= hi) far = Math.max(far, Math.abs(mix(p[1], q[1], (x - p[0]) / (q[0] - p[0])))); }); return far; };
  const end = x => Math.min(edge(x - .15), edge(x), edge(x + .15)) - (Math.abs(x - 60.55) < 1 ? .45 : .56);
  const span = x => [inner + .45, end(x)].map(v => v * sgn).sort((p, q) => p - q), X = [b[0] + .45, b[2] - .45], stepBox = (p, q) => { g.box([p[0], p[1], H - .055], [q[0], q[1], H + .002], {bevel: .008, skip: '+z', step: .5}); };
  // The ribs make fields of 2.25 m, where the beams stand .91 apart over the lining: they are false.
  falsely('ribs of the palm court', 'Fig. 85: square fields over 2 m broad under a flat lining. The beams stand .91 apart above it', {d: 'A', xs, ys});
  for (const x of xs) { const Y = span(x); stepBox([x - .15, Y[0]], [x + .15, Y[1]]); g.box([x - .09, Y[0], H - .10], [x + .09, Y[1], H - .05], {bevel: .012, skip: '+z', step: .5}); }
  for (const y of ys) { stepBox([X[0], y - .15], [X[1], y + .15]); g.box([X[0], y - .09, H - .0995], [X[1], y + .09, H - .05], {bevel: .012, skip: '+z', step: .5}); }
  const bulb = (x, y, z) => { g.mat('loungeBronze'); g.at(place(x, y, z), () => { g.turn([[.022, -.07], [.030, -.05], [.045, -.012], [.055, 0]], 14); g.mat('loungeBulb'); g.turn([[0, -.17], [.022, -.163], [.034, -.14], [.033, -.115], [.020, -.085], [.016, -.068]], 12); }); g.lamp([x, y, z - .15], [1, .76, .48], 1.05, .06); };
  for (const x of xs) for (const y of ys) bulb(x, y, H - .10);
  for (const x of xs) for (const v of [inner + .85, end(x) - .40]) bulb(x, v * sgn, H - .10);
  for (const y of ys) for (const x of [b[0] + .85, b[2] - .85]) bulb(x, y, H - .10);
}

// Ivy and a light on each pier between arches, and trees by the corners.
function growth(g, w, ring) {
  const a = w.arches;
  // Trees in urns on brackets before the mirrors.
  for (const [i, o] of a.entries()) if (o.kind === 'mirror') {
    g.mat('loungeTrellis'); g.at(place(o.c, FACE, LO - .02), () => {
      const D = range(0, Math.PI, 12).map(t => [.19 * Math.cos(t), .30 * Math.sin(t)]); g.fill(D, ([x, y]) => [x, y, .02]); g.fill(D, ([x, y]) => [x, y, -.01], {flip: true}); g.loft([-.01, .02].map(z => D.map(([x, y]) => [x, y, z])), {flip: true, both: true});
      for (const x of [-.10, 0, .10]) g.tube(smooth([[x, .24 - Math.abs(x) * .5, -.01], [x * .8, .16, -.10], [x * .5, .05, -.22], [x * .4, .02, -.36]]), .011, 6);
    });
    besideWalls(g, g.put((w.i + i) % 2 ? 'lounge/palm' : 'lounge/bay', o.c, FACE + .15, LO, i, {scale: (w.i + i) % 2 ? .72 : .85}), ring, {lining: LINED + FACE});
  }
  // More ivy at the ends of a wall.
  // The face of the wall round the corner stands FACE and a lath in from this one's end, and what is left beside the arch is
  // narrow: the ivy fills it and hangs over the band by .12, as between two arches. It grew through that wall before.
  for (const [end, k] of a.length ? [[0, a[0].c - a[0].h - BAND], [1, w.l - a.at(-1).c - a.at(-1).h - BAND]] : []) if (k > .17) {
    const y = FACE + THICK, wide = Math.min(.42, k - y + .12), sx = wide / .42, x = end ? w.l - y - wide / 2 : y + wide / 2;
    for (const [n, z, q, h] of [[2, .62, 1, 1], [1, 1.14, 1, 1], [3, 1.62, .9, .55]]) besideWalls(g, g.put('lounge/ivy-' + n, x, y, z, Math.PI / 2, {scale: [1, sx * q, h]}), ring, {lining: LINED + y, climbs: true});
  }
  for (let i = 1; i < a.length; i++) {
    const p = a[i - 1].c + a[i - 1].h + BAND, q = a[i].c - a[i].h - BAND, m = (p + q) / 2, k = q - p;
    if (k < .12 || !a[i].lo && a[i].kind === 'door' || !a[i - 1].lo && a[i - 1].kind === 'door') continue;
    const sx = Math.min(1.1, Math.max(.62, (k + .12) / .42)), y = FACE + THICK;
    g.put('lounge/ivy-1', m, y, .16, Math.PI / 2, {scale: [1, sx, 1]}); g.put('lounge/ivy-2', m, y, .66, Math.PI / 2, {scale: [1, sx, 1]}); g.put('lounge/ivy-3', m, y, 1.14, Math.PI / 2, {scale: [1, sx * .85, .7]});
    // Fluted corbel under a dark plate with three lights.
    g.at(place(m, y, 1.50), () => {
      g.mat('loungeCream'); g.loft([[.012, 0], [.035, .05], [.055, .11], [.085, .17], [.095, .20], [.095, .225]].map(([q, z], n) => range(-1, 1, 14).map(t => { const f = n < 4 ? 1 - .10 * Math.abs(Math.sin(t * Math.PI * 3.5)) : 1; return [q * Math.sin(-t * Math.PI / 2) * f, q * Math.cos(t * Math.PI / 2) * f, z]; })), {both: true}); g.fill(range(-1, 1, 14).map(t => [.095 * Math.sin(-t * Math.PI / 2), .095 * Math.cos(t * Math.PI / 2)]), ([u, v]) => [u, v, .225], {});
      g.mat('loungeBronze'); shape(g, range(0, 23, 23).map(n => [-.085 * Math.cos(n / 24 * TAU), .40 + .13 * Math.sin(n / 24 * TAU)]), .004); shell(g, 0, .40, .05, {n: 7, spread: 2.8, y: .008});
    });
    hang(g, 'lounge/sconce', m, y + .008, 1.86, .85); g.lamp([m, y + .16, 2.0], [1, .74, .46], .8, .1);
  }
}

function furnish(s, P, id, L, side) {
  s.part({id: P + '/furniture', name: 'Cane furniture', parent: P, material: 'loungeCane', evidence: `${NARA} for place; ${F86}; ${ST} for form`, ...OLY}, g => g.at(L, () => {
    let n = 0; const b = roomOf(id).box;
    for (const i of itemsIn(id)) {
      const turn = i.angle + Math.PI / 2, x = Math.min(b[2] - .62, Math.max(b[0] + .62, i.x)), put = (k, z = 0) => g.put('lounge/' + k, i.x, i.y, .004 + z, turn); void x;
      if (i.kind === 'palmSofa') put('cane-settee');
      else if (i.kind === 'palmTea') { const k = n++; put(k % 3 === 2 ? 'cane-square' : 'cane-round'); if (k % 2) put('tea', .72); }
      else if (i.kind === 'palmChair') put('cane-chair');
      else if (i.kind === 'plant') besideWalls(g, put((n + side) % 2 ? 'palm' : 'bay'), roomOf(id).ring, {lining: LINED + FACE + THICK});
    }
  }));
}
