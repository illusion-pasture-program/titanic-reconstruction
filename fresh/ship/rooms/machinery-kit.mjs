// Shapes and fittings shared by the machinery spaces.
//
// Frames: `aim(o, dir)` turns local z to any direction, so that flanges,
// studs and turned work can lie along a pipe or a shaft.
import {place, mix, add, sub, mul, unit, len, cross} from '../core.mjs';
import {plan, deckZ} from '../plan.mjs';
import {SIDE} from '../section.mjs';
import {CHANNEL, beamAt, between as framesOf, facing, frameFacing, isWeb, pieces} from '../steel.mjs';
import {free, rooms, upright} from './machinery-doors.mjs';
import {joint, note, sides} from './machinery-joints.mjs';

export const PI = Math.PI, TAU = 2 * PI;
export const FIG = n => `The Shipbuilder 1911, Fig. ${n}`;
export const PLATE = n => `The Shipbuilder 1911, Plate ${n}`;

// --- frames ------------------------------------------------------------------
export function aim(o, dir) {
  const Z = unit(dir), X = unit(cross(Math.abs(Z[2]) > .95 ? [0, 1, 0] : [0, 0, 1], Z)), Y = cross(Z, X);
  return {X, Y, Z, o, flip: false};
}
// A turned shape along x: local z forward, local y to port.
export const alongX = (x, y, z) => place(x, y, z, 0, {tilt: PI / 2});
export const alongY = (x, y, z) => ({X: [0, 0, 1], Y: [1, 0, 0], Z: [0, 1, 0], o: [x, y, z], flip: false});

// --- turned work and rods ------------------------------------------------------
// Closed cylinder from a to b along local z, with points along it for light.
export function drum(g, r, a, b, seg = 20, {edge = 0, step = .9} = {}) {
  const n = Math.max(1, Math.ceil((b - a - 2 * edge) / step)), side = Array.from({length: n + 1}, (_, i) => [r, mix(a + edge, b - edge, i / n)]);
  g.turn([[0, a], [r - edge, a], ...side, [r - edge, b], [0, b]], seg);
}
// Round bar between two points of the ship.
export function bar(g, a, b, r, seg = 8, {step = .45, caps = true} = {}) {
  const n = Math.max(1, Math.ceil(len(sub(b, a)) / step));
  // Ends are often buried in other work and so quite dark: a short bar needs
  // points between them to take the light.
  const at = n === 1 && len(sub(b, a)) > 6 * r ? [0, .16, .84, 1] : Array.from({length: n + 1}, (_, i) => i / n);
  g.tube(at.map(t => [0, 1, 2].map(k => mix(a[k], b[k], t))), r, seg, {caps});
}
// Studs or nuts in a ring round local z, standing on height z.
export function studs(g, R, n, r = .018, h = .025, z = 0, from = 0, to = TAU) {
  const full = Math.abs(to - from - TAU) < 1e-6;
  for (let i = 0; i < n; i++) {
    const t = mix(from, to, full ? i / n : (i + .5) / n);
    g.at(place(R * Math.cos(t), R * Math.sin(t), z, t), () => g.turn([[r, 0], [r, h], [0, h * 1.05]], 6));
  }
}
export const rivet = (g, m, r = .016) => g.at(m, () => g.turn([[r, 0], [r * .72, r * .5], [0, r * .72]], 6, {crease: 90}));
export function flange(g, o, dir, r, {t = .05, n = 8, stud = .014} = {}) {
  // Small flanges go without studs: they would cost more than they show.
  if (r < .13) n = 0;
  const from = g.idx.length;
  g.at(aim(o, dir), () => { drum(g, r, -t / 2, t / 2, sides(r), {edge: r > .3 ? .004 : 0}); if (n) { studs(g, r * .86, n, stud, stud * 1.3, t / 2); if (r > .7) g.at(place(0, 0, 0, 0, {tilt: PI}), () => studs(g, r * .86, n, stud, stud * 1.3, t / 2)); } });
  note(g, 'flange', [o, add(o, unit(dir))], {R: r, t, from});
}
// Pipe through corner points with bends at the corners.
export function pipe(g, pts, r, {seg = 12, bend = 2.4, flanges = 0, step = r < .13 ? 1.7 : 1.2, ends = true, n = 8, bent = null /* which straights are of one piece with their bends: no joint there */} = {}) {
  const out = [pts[0]], runs = [];
  let last = pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = unit(sub(pts[i - 1], p)), b = unit(sub(pts[i + 1], p)), d = Math.min(bend * r, len(sub(pts[i - 1], p)) * (i > 1 ? .48 : .96), len(sub(pts[i + 1], p)) * (i < pts.length - 2 ? .48 : .96)); // a leg with one bend has all its length for it
    const from = add(p, mul(a, d)), to = add(p, mul(b, d));
    runs.push([last, from]); out.push(null);
    const m = r > .3 ? 8 : 5; for (let k = 0; k <= m; k++) { const t = k / m; out.push([0, 1, 2].map(q => (1 - t) ** 2 * from[q] + 2 * t * (1 - t) * p[q] + t * t * to[q])); }
    last = to;
  }
  runs.push([last, pts.at(-1)]); out.push(null, pts.at(-1));
  // Points along the straights, so that the light on them varies.
  const path = [];
  for (let i = 0; i < out.length; i++) {
    if (out[i]) { path.push(out[i]); continue; }
    const a = path.at(-1), b = out[i + 1], k = Math.ceil(len(sub(b, a)) / step);
    // Points at both ends of a short length lie inside its flanges, in the dark.
    const at = flanges && k < 3 ? [.16, .84] : Array.from({length: k - 1}, (_, j) => (j + 1) / k);
    for (const t of at) path.push([0, 1, 2].map(q => mix(a[q], b[q], t)));
  }
  const from = g.idx.length; g.tube(path.filter((p, i) => !i || len(sub(p, path[i - 1])) > 1e-4), r, seg);
  note(g, 'pipe', path, {r, from}); note(g, 'course', pts, {r, turn: bend * r, mat: g.material}); // the corners: crew/tools/machinery-drawn-runs.mjs makes its runs of them
  // Two at every joint, face to face, never one by itself (owner's notes 41 to 43).
  if (!flanges) return;
  for (const [a, b] of runs) {
    const l = len(sub(b, a)), d = sub(b, a); if (l < r * 1.2 || bent?.(a, b)) continue;
    const k = Math.max(1, Math.round(l / flanges));
    for (let j = 0; j <= k; j++) { const t = j / k; if (!ends && (a === pts[0] && !j || b === pts.at(-1) && j === k)) continue; joint(g, [0, 1, 2].map(q => mix(a[q], b[q], mix(.03, .97, t))), d, r, {R: r * 1.5 + .02, n: r * 1.5 + .02 < .13 ? 0 : n}); }
  }
}
// Handwheel round local z.
export function wheel(g, R, r = .014, {spokes = 4, seg = R > .16 ? 40 : 32, hub = .035} = {}) {
  const ring = Array.from({length: seg + 1}, (_, i) => { const t = i / seg * TAU; return Array.from({length: 7}, (_, j) => { const q = j / 7 * TAU, k = R + r * Math.cos(q); return [k * Math.cos(t), k * Math.sin(t), r * Math.sin(q)]; }); });
  g.loft(ring, {closeU: true, flip: true});
  for (let i = 0; i < spokes; i++) { const t = i / spokes * TAU; bar(g, [0, 0, 0], [R * Math.cos(t), R * Math.sin(t), 0], r * .75, 5, {caps: false}); }
  const h = Math.min(hub, R * .2); drum(g, h, -h * .8, h * .8, 10);
}
export function valve(g, o, dir, r, {up = [0, 0, 1], stem = 2.4, body = 'machBed', hand = 'machRed', least = .09} = {}) {
  g.mat(body); { const d = unit(dir); note(g, 'valve', [o, add(o, mul(d, -r * 1.9)), add(o, mul(d, r * 1.9))], {r, L: r * 1.9}); }
  g.at(aim(o, dir), () => g.turn([[r * 1.5, -r * 1.9], [r * 1.5, -r * 1.65], [r * 1.05, -r * 1.6], [r * 1.5, -r * .7], [r * 1.65, 0], [r * 1.5, r * .7], [r * 1.05, r * 1.6], [r * 1.5, r * 1.65], [r * 1.5, r * 1.9]], 14));
  g.at(aim(o, up), () => {
    g.turn([[r * .9, 0], [r * .9, r * 1.7], [r * 1.25, r * 1.75], [r * 1.25, r * 2], [r * .4, r * 2.05], [r * .3, r * 2.5], [0, r * 2.5]], 12);
    g.mat('machSteel'); drum(g, Math.max(.012, r * .13), r * 2, r * (2 + stem), 8);
    g.mat(hand); g.at(place(0, 0, r * (2 + stem)), () => wheel(g, Math.max(least, r * 1.15), Math.max(.009, r * .09)));
  });
}

// --- framed plates --------------------------------------------------------------
// A limb with a boxed section carried through stations {c: [x, y, z], a, b}:
// half breadths along x and y.
export function limb(g, list, {bevel = .03} = {}) {
  const rows = list.map(({c, a, b, e = bevel}) => [[a, -b + e], [a, b - e], [a - e, b], [-a + e, b], [-a, b - e], [-a, -b + e], [-a + e, -b], [a - e, -b]].map(([x, y]) => [c[0] + x, c[1] + y, c[2]]));
  const up = list.at(-1).c[2] > list[0].c[2];
  g.loft(rows, {closeU: true, flip: !up, creaseCol: [0, 1, 2, 3, 4, 5, 6, 7, 8]});
}
// Upright stiffeners of angle bar on a wall that faces `face` along an axis.
export function stiffeners(g, axis, at, face, from, to, z0, z1, {every = .76, deep = .09, skip = []} = {}) {
  // On a wall that runs along the ship and is stiffened at the spacing of the frames,
  // or at twice that, each stands on a frame, under its beam: steel.mjs.
  const n = Math.max(1, Math.round((to - from) / every)), step = Math.round(every / .9), stations = axis === 'y' && every >= .85 && to - from > 2.5 ? framesFrom(from, to, .08).map(f => facing(f.x) > 0 ? f.x + .018 : f.x - .078 /* riveted against the web of the beam, not in its plane; .06 wide */).filter((_, i) => i % step === 0) : Array.from({length: n - 1}, (_, i) => mix(from, to, (i + 1) / n));
  for (const s0 of stations) {
    if (skip.some(([a, b]) => s0 > a && s0 < b)) continue;
    // Beside or over a watertight door, never where its plate is raised.
    const {s, lengths} = axis === 'x' ? upright(at, face, s0, .06, z0, z1, deep + .03) : {s: s0, lengths: [[z0, z1]]}, d = face * deep;
    for (const [lo, hi] of lengths) {
      const up = [0, 0, hi - lo];
      if (axis === 'x') { g.quad([at, s, lo], [d, 0, 0], up, {step: 1}); g.quad([at + d, s, lo], [0, .06, 0], up, {step: 1}); }
      else { g.quad([s, at, lo], [0, d, 0], up, {step: 1}); g.quad([s, at + d, lo], [.06, 0, 0], up, {step: 1}); }
    }
  }
}
// Open grating of upright blades. `run` is the way the blades lie.
export function grating(g, x0, y0, x1, y1, z, {run = 'y', pitch = .05, deep = .035, frame = .07} = {}) {
  const was = g.material; g.mat('machGrate');
  const U = run === 'y', a = U ? x0 : y0, b = U ? x1 : y1, n = Math.max(1, Math.round((b - a) / pitch));
  for (let i = 0; i <= n; i++) { const s = mix(a, b, i / n); if (U) g.quad([s, y0, z - deep], [0, y1 - y0, 0], [0, 0, deep], {step: .7}); else g.quad([x0, s, z - deep], [x1 - x0, 0, 0], [0, 0, deep], {step: .7}); }
  const m = Math.max(1, Math.round((U ? y1 - y0 : x1 - x0) / .3));
  for (let i = 0; i <= m; i++) { const s = mix(U ? y0 : x0, U ? y1 : x1, i / m); if (U) g.quad([x0, s, z - deep * .7], [x1 - x0, 0, 0], [0, 0, .012], {step: .9}); else g.quad([s, y0, z - deep * .7], [0, y1 - y0, 0], [0, 0, .012], {step: .9}); }
  if (frame) {
    g.mat('machPlate'); const e = .012;
    g.box([x0, y0, z - frame], [x1, y0 + e, z + .004], {step: .8}); g.box([x0, y1 - e, z - frame], [x1, y1, z + .004], {step: .8});
    g.box([x0, y0, z - frame], [x0 + e, y1, z + .004], {step: .8}); g.box([x1 - e, y0, z - frame], [x1, y1, z + .004], {step: .8});
  }
  g.material = was;
}
// Upright iron ladder against a wall; `turn` points away from the wall.
export function ladder(g, x, y, z0, z1, turn, {w = .4, off = .17, mat = 'machPlate'} = {}) {
  g.at(place(x, y, 0, turn), () => {
    g.mat(mat);
    for (const s of [-1, 1]) g.box([off - .03, s * w / 2 - .006, z0], [off + .03, s * w / 2 + .006, z1], {step: 1});
    for (let z = z0 + .25; z < z1 - .05; z += .25) bar(g, [off, -w / 2, z], [off, w / 2, z], .011, 4, {caps: false});
    for (let z = z0 + .6; z < z1; z += 2.4) for (const s of [-1, 1]) g.box([0, s * w / 2 - .02, z], [off, s * w / 2 + .02, z + .012], {step: 1});
  });
}
// Inclined ladder with plate treads, as `plan` records them.
export function stairs(g, f, {mat = 'machCheck'} = {}) {
  const dir = Math.sign(f.end - f.x), y0 = f.y - f.w / 2, y1 = f.y + f.w / 2, t = f.treads;
  g.mat(mat);
  for (const s of t) g.box([s.a, s.lo + .012, s.z - .035], [s.b + .02 * dir, s.hi - .012, s.z], {step: .5});
  g.mat('machPlate');
  const L = Math.hypot(f.end - f.x, f.head - f.z), a = Math.atan2(f.head - f.z, f.end - f.x), n = Math.ceil(L);
  for (const y of [y0, y1]) for (let i = 0; i < n; i++) {
    const p = i / n, q = (i + 1) / n, P = [mix(f.x, f.end, p), y, mix(f.z, f.head, p)], Q = [mix(f.x, f.end, q), y, mix(f.z, f.head, q)], up = [-Math.sin(a) * .11, 0, Math.cos(a) * .11];
    for (const o of [-.006, .006]) g.quad(add(sub(P, up), [0, o, 0]), sub(Q, P), mul(up, 2), {step: 1, back: o > 0});
    g.quad(add(add(P, up), [0, -.006, 0]), sub(Q, P), [0, .012, 0], {step: 1});
  }
}
// Loose heap on a level floor: coal, ash. `h(u, v)` runs 0..1 to its edge.
export function heap(g, x, y, z, rx, ry, high, seed = 1, {n = 14, m = 7, cut = null} = {}) {
  const rnd = k => { const v = Math.sin(k * 127.1 + seed * 311.7) * 43758.5453; return v - Math.floor(v); };
  const rows = Array.from({length: m + 1}, (_, i) => Array.from({length: n}, (_, j) => {
    const t = j / n * TAU, e = 1 - i / m, k = i === m ? .5 : rnd(i * 37 + j),
      // A fine edge is drawn as tongues with a crumbled rim, not as spikes.
      wob = n < 36 ? .86 + .28 * rnd(j * 3 + 900) : 1 + .09 * Math.sin(3 * t + seed) + .06 * Math.sin(7 * t + seed * 2.3) + .035 * Math.sin(13 * t + seed * 5.1) + .07 * (rnd(j * 3 + 900) - .5);
    let px = x + rx * e * wob * Math.cos(t), py = y + ry * e * wob * Math.sin(t);
    if (cut) [px, py] = cut(px, py);
    return [px, py, z - (i ? 0 : .03) + (i ? high * (1 - e ** 1.35) * (.86 + .24 * k) : 0)];
  }));
  g.loft(rows, {closeU: true, uv: (i, j) => [rows[i][j % n][0] + rows[i][j % n][2] * .5, rows[i][j % n][1]]});
}

// --- light ---------------------------------------------------------------------
export function lampKinds(s) {
  const guess = {evidence: 'No picture known. Ship fittings of the date', status: 'inferred'};
  // On a wall; +x points into the room.
  s.kind('machinery/bracket', {...guess, material: 'machPlate', label: 'Guarded electric bracket'}, g => {
    g.at(alongX(0, 0, 0), () => drum(g, .055, 0, .03, 12, {edge: .006}));
    pipe(g, [[0, 0, 0], [.2, 0, 0], [.2, 0, -.06]], .011, {seg: 6});
    g.mat('enamel'); g.at(place(.2, 0, .08), () => { g.turn([[.13, -.20], [.135, -.195], [.06, -.135], [.03, -.12], [0, -.12]], 14); g.turn([[0, -.128], [.03, -.128], [.06, -.143], [.13, -.20]].reverse(), 14); });
    g.mat('machBulb'); g.at(place(.2, 0, .08), () => g.turn([[0, -.30], [.025, -.292], [.038, -.265], [.034, -.23], [.018, -.19], [.015, -.15]], 10, {crease: 90}));
    g.mat('machPlate'); g.at(place(.2, 0, .08), () => { for (let i = 0; i < 4; i++) { const t = i * PI / 4; g.tube([[-.075, -.17], [-.075, -.29], [-.04, -.33], [.04, -.33], [.075, -.29], [.075, -.17]].map(([r, z]) => [r * Math.cos(t), r * Math.sin(t), z]), .0035, 4); } });
  });
}
// Few and small lamps for such large dark rooms: the eye opens up to them,
// and corners stay dim.
const WARM = [.14, .108, .070];
// The maker's lamp (#2114): its round box is screwed to what is at `from`, and gas
// barrel goes down from there to about `z`. Lengths are rounded, for every one is a
// shape of its own. `bulb: 'carbon'` near the engines; `power` a part of its own.
export function lamp(g, x, y, from, z, {power = 1, ...more} = {}) {
  const long = from - z, stem = long < .06 ? .03 : long < .35 ? Math.max(.1, Math.round(long * 10) / 10) : Math.round(long * 4) / 4;
  g.put('prop/stokehold-hanging-lamp', x, y, from, 0, {with: {stem, ...more}, power});
}
// Between two boilers whose lagging, `r` from the axis at `axis`, leaves a gap: on
// a flat bar across it at z, y the middle.
export function between(g, x, y, z, apart, axis, r) { g.put('prop/stokehold-hanging-lamp', x, y, z, 0, {with: {bar: +(apart - 2 * Math.sqrt(r * r - (z - axis) ** 2) + .012).toFixed(3), stem: .2}, power: .4}); }
// Floor from a straight line out to the ship's side, port and starboard.
export function margin(g, a, b, y, z, {mat = 'machCheck'} = {}) {
  const n = Math.ceil((b - a) / .9), m = Math.max(1, Math.ceil((side((a + b) / 2, z) - y) / .7)); g.mat(mat);
  for (const s of [1, -1]) { const rows = Array.from({length: m + 1}, (_, k) => Array.from({length: n + 1}, (_, i) => { const x = mix(a, b, i / n); return [x, s * mix(Math.min(y, side(x, z)), side(x, z) + .03, k / m), z]; })); g.loft(rows, {flip: s < 0, uv: (i, j) => [rows[i][j][0], rows[i][j][1]]}); }
}
// On a bulkhead it goes to the nearest place that no watertight door needs.
export function bracket(g, x, y, z, turn, power = 6) { if (Math.abs(Math.sin(turn)) < .01) y = free(x, y, .15, z - .3, z + .15); g.put('machinery/bracket', x, y, z, turn); g.lamp([x + .22 * Math.cos(turn), y + .22 * Math.sin(turn), z - .32], WARM, power, .06); }

// --- instruments -----------------------------------------------------------------
export function dial(g, R, {rim = 'brass', marks = 12, hand = .8} = {}) {
  // Faces local z.
  g.mat(rim); g.turn([[R * 1.12, -.05], [R * 1.12, .02], [R * 1.06, .03], [R, .02], [R, .006]], 24);
  g.mat('enamel'); g.turn([[R * 1.01, .006], [0, .0061]], 24);
  g.mat('machGloss');
  for (let i = 0; i < marks; i++) { const t = i / marks * TAU, a = R * .76, b = R * .92, w = R * .025; g.at(place(0, 0, .008, t), () => g.quad([a, -w, 0], [b - a, 0, 0], [0, 2 * w, 0])); }
  g.at(place(0, 0, .011, hand * TAU), () => { g.quad([-R * .2, -R * .03, 0], [R * .95, R * .02, 0], [0, R * .04, 0]); });
}

// --- the shell and the decks round these spaces -------------------------------------
const H = plan.hull;
const slot = (list, v) => { let i = 0; while (i < list.length - 2 && list[i + 1] < v) i++; return [i, Math.min(1, Math.max(0, (v - list[i]) / (list[i + 1] - list[i])))]; };
export function hullHalf(x, z) {
  const [i, t] = slot(H.x, x), [j, u] = slot(H.z, z);
  return mix(mix(H.half[i][j], H.half[i][j + 1], u), mix(H.half[i + 1][j], H.half[i + 1][j + 1], u), t);
}
// The lining stands close within the plating, so that the ship's frames, .254 deep
// from the plate, stand out from it. It was .40 in, over the frames, and drew frames
// of its own by three feet of each room.
export const CLEAR = .2;
export const side = (x, z) => hullHalf(x, z) - CLEAR;
// Where the inner face of the frame at x lies: a 10 in channel, or a web frame.
// Frames between two walls, whose flanges, turned forward or aft as steel.mjs has it,
// have room before them; `near` is what the back of the web keeps from its wall.
// `turned`: which way, for beams; those of the ship's side look the other way.
export const framesFrom = (a, b, near, turned = facing) => framesOf(a, b).filter(({x}) => turned(x) > 0 ? x > a + near && x < b - .10 : x < b - near && x > a + .10);
// From where to where a section at x reaches along the ship.
const span = (x, S) => facing(x) > 0 ? [x, x + S.flange] : [x - S.flange, x];
const DEEP = .762, FACE = .15, OVER = .006; // hull.mjs draws the same frame as a bare sheet: this one goes round it
export const frameFace = (x, z) => hullHalf(x, z) - SIDE.plate - (isWeb(x) ? DEEP : CHANNEL.deep) - OVER;
// Inner lining of the shell from a to b, with the ship's own frames and stringers
// from steel.mjs. `stringers`: heights to use where the skeleton has none; [] for none.
// Its head is a height, or a height at each x where the deck above has sheer.
export function skin(g, a, b, z0, head, {mat = 'machPlate', frames = true, stringers = null} = {}) {
  const zh = typeof head === 'function' ? head : () => head, least = Math.min(...Array.from({length: 9}, (_, i) => zh(mix(a, b, i / 8))));
  const nx = Math.max(1, Math.ceil((b - a) / .9)), nz = Math.max(2, Math.ceil((zh(a) - z0(a)) / .45));
  const known = pieces('side stringer', a, b), rails = stringers?.length === 0 ? [] : known.length ? [...new Map(known.map(r => [r.path[0][2], {z: r.path[0][2], w: r.size?.[0] ?? .6, a: r.path[0][0], b: r.path.at(-1)[0]}])).values()] : (stringers ?? []).map(z => ({z, w: .6, a, b}));
  for (const s of [1, -1]) {
    g.mat(mat);
    g.loft(Array.from({length: nz + 1}, (_, k) => Array.from({length: nx + 1}, (_, i) => { const x = mix(a, b, i / nx), z = mix(z0(x), zh(x), k / nz); return [x, s * side(x, z), z]; })), {flip: s < 0});
    if (!frames) continue;
    for (const {x} of framesFrom(a, b, .03, frameFacing)) {
      // Web, flange and its lip, once round, over the bare sheet of hull/inside and turned like it.
      const way = frameFacing(x), w =(isWeb(x) ? FACE : CHANNEL.flange) + .003, t = CHANNEL.thick, at = Array.from({length: nz + 1}, (_, k) => mix(z0(x), zh(x), k / nz));
      const out = [[-.003, z => side(x, z) + .02], [-.003, z => frameFace(x, z)], [w, z => frameFace(x, z)], [w, z => frameFace(x, z) + t], [t, z => frameFace(x, z) + t], [t, z => side(x, z) + .02]];
      g.loft(at.map(z => out.map(([d, y]) => [x + way * d, s * y(z), z])), {flip: s * way < 0, creaseCol: [1, 2, 3, 4]});
    }
    for (const {z, w, a: from, b: to} of rails) if (z < least - .3) {
      const p = Math.max(a, from), q = Math.min(b, to), m = Math.max(1, Math.ceil((q - p) / .9)); if (q - p < .3) continue;
      const line = off => Array.from({length: m + 1}, (_, i) => { const x = mix(p, q, i / m); return [x, s * (hullHalf(x, z) - off), z]; }), inner = SIDE.plate + w;
      g.loft([line(CLEAR - .02), line(inner)], {both: true}); g.loft([line(inner), line(inner).map(v => [v[0], v[1], v[2] + .1])], {both: true});
    }
  }
}
export const top = (d, x) => deckZ(d, x) - .1;
// Strong beams, 15 in deep, that cross the open boiler rooms at G: their frames.
export const STRONG = {deep: .381, flange: .1, thick: .014};
export const strongs = (a, b) => pieces('strong beam', a, b).map(r => r.path[0][0]);
// Bracket plate in the corner between the beam overhead and the frame at the side.
function knee(g, x, s, y, z, arm = .5) {
  const ring = [[y + .02, z + .012], [y - arm, z + .012], ...[.25, .5, .75].map(t => [mix(y - arm, y, t) + .16 * Math.sin(t * PI) * arm, mix(z, z - arm, t) + .16 * Math.sin(t * PI) * arm]), [y + .02, z - arm]];
  const way = facing(x); for (const [d, flip] of [[.017, s * way < 0], [.027, s * way > 0]]) g.fill(ring, ([p, q]) => [x + way * d, s * p, q], {flip: !flip, step: 1});
}
// Stretches of y that the gear of a door needs between x0 and x1, z0 and z1.
const geared = (x0, x1, z0, z1) => rooms(.036).filter(({box: [a, , c, d, , f]}) => a < x1 && d > x0 && c < z1 && f > z0).map(({box}) => [box[1], box[4]]);
// Deckhead of plates between x a..b round openings, with the ship's beams under it:
// one at every frame, as steel.mjs has them, cut at the coaming of an opening. Where
// the deck reaches the ship's side (`wide`), each meets its frame in a knee, and the
// strong beams go right across. `section`: another than the 10 in channel.
// `clear(x)`: [y0, y1] that a strong beam must leave, for a ladder.
export function deckhead(g, a, b, y0, y1, z, holes = [], {mat = 'machWhite', section = CHANNEL, wide = null, clear = () => null} = {}) {
  // The deck itself has its under side at this height: the plating here lies under it.
  const deep = section.deep; z -= .010;
  // `wide(x)` gives the half breadth where the deck tapers with the ship.
  const lo = x => wide ? -wide(x) : y0, hi = x => wide ? wide(x) : y1; if (wide) { y1 = Math.max(wide(a), wide(b)); y0 = -y1; }
  g.mat(mat);
  const hs = holes.map(h => [Math.max(a, h[0]), Math.max(y0, h[1]), Math.min(b, h[2]), Math.min(y1, h[3])]).filter(h => h[2] - h[0] > .02 && h[3] - h[1] > .02);
  // Over the gear of a watertight door it stays out, as the beams do: there the deck itself shows.
  // Where an opening begins within the length of the gear, the hole ends at the opening.
  const upTo = h => hs.filter(o => o[1] <= h[1] && o[3] >= h[3]).reduce((h, o) => o[0] > h[0] && o[0] < h[2] ? h.with(2, o[0]) : o[2] > h[0] && o[2] < h[2] ? h.with(0, o[2]) : h, h);
  const over = rooms(.036).map(({box: [p, q, c, d, e, f]}) => upTo([Math.max(a, p), q, Math.min(b, d), e, c, f])).filter(h => h[2] - h[0] > .02 && h[4] < z && h[5] > z - .01 && h[1] > lo(h[0]) && h[3] < hi(h[0]) && !hs.some(o => o[0] < h[2] && o[2] > h[0] && o[1] < h[3] && o[3] > h[1])).map(h => h.slice(0, 4));
  g.fill([[a, lo(a)], [b, lo(b)], [b, hi(b)], [a, hi(a)]], ([x, y]) => [x, y, z], {holes: [...hs, ...over], flip: true, step: .7});
  const heavy = wide ? strongs(a, b) : [];
  for (const {x} of framesFrom(a, b, .02)) {
    // An opening begins at a frame: a beam that would stand in its coaming is cut too.
    const strong = heavy.some(v => Math.abs(v - x) < .02), S = strong ? STRONG : section, gap = strong ? clear(x) : null, cuts = strong ? gap ? [[a, gap[0], b, gap[1]]] : [] : hs.filter(h => span(x, S)[1] > h[0] && span(x, S)[0] < h[2]).sort((p, q) => p[1] - q[1]), end = wide ? Math.min(hi(x) - .04, frameFace(x, z - .1) + .012) : hi(x); let at = wide ? -end : lo(x);
    // Beside a bulkhead the rods and cylinder of a watertight door may go up past it.
    cuts.push(...geared(...span(x, S), z - S.deep, z).map(([p, q]) => [a, p, b, q])); cuts.sort((p, q) => p[1] - q[1]);
    for (const [from, to] of [...cuts.map(h => [h[1], h[3]]), [end, end]]) { if (from - at > .1) beamAt(g, x, [at, from], z - .001, S, {step: .8}); at = Math.max(at, to); }
    if (wide) for (const s of [1, -1]) { const y = frameFace(x, z - deep - .2); if (!cuts.some(h => s > 0 ? h[3] > y - .6 : -h[1] > y - .6)) knee(g, x, s, y, z - S.deep); }
  }
  // Coaming round each opening, except where it runs to the wall: there it would
  // lie in the plane of the plating.
  // It stands .03 inside the opening, clear of the edge of the deck itself.
  const k = .03;
  // Nor where one opening runs on into the next: a man on a stair goes through.
  const free = (h, x, out) => hs.filter(o => o !== h && x + out > o[0] && x + out < o[2] && o[1] < h[3] && o[3] > h[1]).sort((p, q) => p[1] - q[1]);
  const across = (h, x, at, out) => { const list = []; let y = h[1]; for (const o of free(h, x, out)) { if (o[1] - y > .02) list.push([[at, y], [0, o[1] - y]]); y = Math.max(y, o[3]); } if (h[3] - y > .02) list.push([[at, y], [0, h[3] - y]]);
    // It is left out where the gear of a watertight door goes up past it.
    return geared(at - .05, at + .05, z - deep, z).reduce((l, [p, q]) => l.flatMap(([o, [, d]]) => [[o[1], Math.min(o[1] + d, p)], [Math.max(o[1], q), o[1] + d]].filter(([r, t]) => t - r > .02).map(([r, t]) => [[at, r], [0, t - r]])), list); };
  // The same along the ship: the coaming of the turbine's opening ran at the height of the head through the round stair beside it.
  const along = (h, y, at, out) => { const list = []; let x = h[0]; for (const o of hs.filter(o => o !== h && y + out > o[1] && y + out < o[3] && o[0] < h[2] && o[2] > h[0]).sort((p, q) => p[0] - q[0])) { if (o[0] - x > .02) list.push([[x, at], [o[0] - x, 0]]); x = Math.max(x, o[2]); } if (h[2] - x > .02) list.push([[x, at], [h[2] - x, 0]]); return list; };
  for (const h of hs) for (const [list, wall] of [[along(h, h[1], h[1] + k, -.02), h[1] - y0], [along(h, h[3], h[3] - k, .02), y1 - h[3]], [across(h, h[0], h[0] + k, -.05), h[0] - a], [across(h, h[2], h[2] - k, .05), b - h[2]]]) if (wall > .02) for (const [p, d] of list) {
    g.quad([...p, z - deep], [...d, 0], [0, 0, deep + .1], {step: .8});
    // Flanges that close the strip out to the plating, and in to a casing.
    const way = d[0] ? [0, Math.sign(p[1] - (h[1] + h[3]) / 2)] : [Math.sign(p[0] - (h[0] + h[2]) / 2), 0], back = d[0] * way[1] - d[1] * way[0] > 0;
    g.quad([...p, z - .003], [...d, 0], [way[0] * .05, way[1] * .05, 0], {step: 1.2, back}); for (const b of [back, !back]) g.quad([...p, z - deep + .002], [...d, 0], [way[0] * -.036, way[1] * -.036, 0], {step: 1.2, back: b});
  }
}
// Four walls of a casing seen from within.
export function casing(g, a, b, y0, y1, z0, z1, {mat = 'machWhite', every = .76, stiff = true, inset = .06, step = .95} = {}) {
  a += inset; b -= inset; y0 += inset; y1 -= inset; g.mat(mat);
  const opt = {step};
  g.quad([a, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0], {...opt, back: true, uv: (s, t) => [t, s]});
  g.quad([b, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0], {...opt, uv: (s, t) => [t, s]});
  g.quad([a, y0, z0], [b - a, 0, 0], [0, 0, z1 - z0], {...opt, back: true});
  g.quad([a, y1, z0], [b - a, 0, 0], [0, 0, z1 - z0], opt);
  if (!stiff) return;
  stiffeners(g, 'x', a, 1, y0, y1, z0, z1, {every}); stiffeners(g, 'x', b, -1, y0, y1, z0, z1, {every});
  stiffeners(g, 'y', y0, 1, a, b, z0, z1, {every}); stiffeners(g, 'y', y1, -1, a, b, z0, z1, {every});
}
export const wells = (d, a, b) => plan.cuts.filter(c => c.deck === d && c.b > a + .05 && c.a < b - .05 && Math.abs(c.lo + c.hi) < 1.2 && c.hi - c.lo > 4).map(c => [c.a, c.lo, c.b, c.hi]);
// The page leaves out whatever lies more than 6 m above or below the eye,
// unless its box is over 5 m high. A hall 15 m high needs its roof and floor,
// so hair-thin upright strips, too narrow to see, make those boxes tall.
export function tall(g, x0, x1, z0, z1, y) {
  for (let c = Math.floor((x0 + 10) / 12); c * 12 - 10 < x1; c++) {
    const x = Math.min(x1 - .01, Math.max(x0 + .01, c * 12 - 4));
    // Boxes are 2.9 m high from z = 1, sorted by the middles of triangles.
    for (let k = Math.max(0, Math.floor((z0 - 1) / 2.9)); k <= Math.floor((z1 - 1) / 2.9); k++) g.quad([x, y, k ? 1 + 2.9 * k - 1.15 : .4], [.0002, 0, 0], [0, 0, 5.2], {step: 99});
  }
}
// Built by itself, the module lacks the bulkheads and decks that the ship's
// general code draws. Plain sheets stand in for them so that it can be judged.
const only = process.argv.indexOf('--only');
export const alone = only > 0 && !/hull/.test(process.argv[only + 1] ?? '');
