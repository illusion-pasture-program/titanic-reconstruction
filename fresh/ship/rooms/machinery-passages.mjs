// The passages through the cross bunkers, and the feed pipes that go through them
// from one boiler room to the next: The Shipbuilder 1911, Plates V and VI.
//
// Owner's notes 38, 39, 45 and 46. What was wrong: the floor plates of a passage lay
// over nothing, so that every joint of 5 mm showed the bright void under the ship;
// two pipes ended in the air at each mouth; and round the opening stood three plates
// a finger's breadth before one another, the ship's white one among them, one with
// its sheet dragged out of shape. Now each bunker face is one plate from side to side
// in the plane FACE before its bulkhead, and the opening is cut in it and framed.
import {mix} from '../core.mjs';
import {plan} from '../plan.mjs';
import {between as frames, middle} from '../steel.mjs';
import {sheet} from '../sheets.mjs';
import {PI, PLATE, aim, lamp, pipe, rivet, side} from './machinery-kit.mjs';
import {RIM, gland, saddle} from './machinery-joints.mjs';
import {lineOf, listOf, named} from '../networks.mjs';
import {plates} from './machinery-floors.mjs';
import {along} from './machinery-doors.mjs';

const M = plan.machinery, TANK = 1.599; // just under the cement of the stokeholds
// How far the plating of a bunker stands before its bulkhead. hull.mjs draws the
// bulkhead .03 to either side of its middle, and a door is hung .033 out.
export const FACE = .037;
// The feed lines high on a bunker face: the hot one over the cold. `f` says which way
// the bunker lies from the room. Far enough out to pass the gear of a door, the flat
// boxes of the air trunks and the pipes of the ash ejectors behind them.
export const FEED = {hot: {r: .085, z: 6.62, mat: 'machLagSooty', up: .07}, cold: {r: .038, z: 6.36, mat: 'machCopper', up: .045}};
// The two feed checks at the shoulders of a boiler: the valve and the pipe that comes down to
// it, so far from the middle of the boiler. The two large feed mains and the lines over the
// boilers go down the gap between two of them: the pipes stand on either side of those.
// From the line the pipe comes level to `out` before the boiler, clear of the uptakes, whose
// front stands .91 before it, and past the bar on the smokebox, 2.37 to a side; from `under`
// that bar it leans in between two boxes, as their fronts and sides lean, down to `low`.
// It once stood .42 before the boiler and 2.165 from its middle all the way: every one of
// the 100 went through an uptake and down through a smokebox (owner's note 111).
// Low down at the wings it so keeps clear of the web frames.
export const CHECK = {valve: 1.93, low: 2.165, pipe: 2.46, out: 1.04, under: 5.62};
// The two large feed mains rise and run in the same gap to starboard, and the upper stringer and the
// web frames of the ship's side come close at the wings forward: there a pipe comes down elsewhere. The course nearest
// to the usual one that is clear of both, its flange too: {out, pipe}. `t` the firing end, `k` 1 for
// the hot pipe and -1 for the cold, `X(y)` where its line runs along the bunker.
const SPARE = .012, segment = (p, a, b) => { const d = b.map((v, i) => v - a[i]), t = Math.max(0, Math.min(1, d.reduce((s, v, i) => s + v * (p[i] - a[i]), 0) / (d.reduce((s, v) => s + v * v, 0) || 1))); return Math.hypot(...p.map((v, i) => v - a[i] - d[i] * t)); };
export function checkWay(t, k, X) {
  const c = Math.round(Math.cos(t.angle)), z = (k > 0 ? FEED.hot : FEED.cold).z, r = k > 0 ? .055 : .035, near = p => Math.abs(p[0] - t.x) < 3 && Math.abs(p[1] - t.y) < 4;
  const mains = ['port', 'stbd'].map(s => lineOf(`fresh/feed-main-${s}`)).map(({line, sec}) => ({r: sec.d / 2, bits: line.slice(1).map((p, i) => [line[i], p]).filter(l => l.some(near) || Math.abs(l[0][1] - t.y) < 4 && (l[0][0] - t.x) * (l[1][0] - t.x) < 0)}));
  const stringer = listOf('hull').get(`steel/stringer/upper-${c * k * CHECK.pipe + t.y > 0 ? 'p' : 's'}`), i = stringer.path.findIndex(p => p[0] > t.x + c), edge = Math.min(...[i - 1, i].map(j => Math.abs(stringer.path[j][1]))) - stringer.size[0] / 2;
  // The web frames that the level part passes stand out as far, or farther.
  const webs = [...listOf('hull').values()].filter(e => e.g === 'web' && e.path[0][1] * (t.y + c * k) > 0 && c * (e.path[0][0] - t.x) > .4 && c * (e.path[0][0] - X(t.y + c * k * CHECK.pipe)) < .1 && e.path.at(-1)[2] > z).map(e => { const j = e.path.findIndex(p => p[2] > z), [a, b] = [e.path[j - 1], e.path[j]]; return Math.abs(mix(a[1], b[1], (z - a[2]) / (b[2] - a[2]))) - e.size[0] / 2; });
  const wing = Math.min(edge, ...webs);
  const off = (p, R) => mains.every(m => m.bits.every(([a, b]) => segment(p, a, b) > m.r + R));
  for (const out of [CHECK.out, CHECK.out + .30]) for (const pipe of [CHECK.pipe, 2.20, 2.10]) {
    const at = (o, u, h) => [t.x + c * o, t.y + c * k * u, h], y = t.y + c * k * pipe, P = [[X(y), y, z], at(out, pipe, z), at(out, pipe, CHECK.under), at(.42, CHECK.low, t.z - .25), at(.42, CHECK.low, t.z - .60)];
    if (Math.abs(P[0][1]) + r + SPARE > wing || !off(at(out, pipe, z - .20), RIM(r) + .004)) continue;
    if (P.slice(1).every((p, i) => { const a = P[i], n = Math.ceil(Math.hypot(...p.map((v, j) => v - a[j])) / .03); return Array.from({length: n + 1}, (_, j) => a.map((v, q) => mix(v, p[q], j / n))).every(p => off(p, r + SPARE)); })) return {out, pipe};
  }
  throw Error(`No way for the ${k > 0 ? 'hot' : 'cold'} feed to the check at ${t.x}, ${t.y}`);
}
export function feedLine(wallX, f, n, what) {
  const out = .80, x = wallX - f * out, outer = Math.max(...M.plant.shells.filter(s => s.room === n).map(s => Math.abs(s.y))) + 2.47, w = Math.max(n === 6 && f > 0 ? 0 /* web frame 74 stands in its line */ : side(x, 6.7) - .6, outer + .17) /* past its last branch */, big = along(wallX, -f, out, -w, w, FEED.hot.z, FEED.hot.r), z = FEED[what].z;
  // In room 6 the pair makes a set towards the bunker, behind the ladders of either face.
  if (n === 6) {
    const S = SET[f < 0 ? 'aft' : 'fore'].map(([y, o]) => [wallX - f * o, y]), y0 = S[0][1], y1 = S.at(-1)[1], pts = big.points.flatMap((p, i, all) => { const q = all[i + 1]; return q && p[1] < y0 && q[1] > y1 ? [p, ...S] : [p]; });
    return {x, w, bent: (a, b) => { const y = (a[1] + b[1]) / 2; return y > y0 && y < y1; }, at: y => { if (y <= y0 || y >= y1) return big.at(y); const i = S.findIndex(p => p[1] >= y), [a, b] = [S[i - 1], S[i]]; return mix(a[0], b[0], (y - a[1]) / (b[1] - a[1])); }, points: pts.map(([x, y]) => [x, y, z])};
  }
  return {x, w, at: big.at, points: big.points.map(([x, y]) => [x, y, z])};
}
// [y, how far from the bunker]. Aft: past the branch at 5.50, to beyond the body of the climber.
// Forward: behind the upper ladder from G and whoever stands on its platform (y 3.98 to 5.02),
// and out again before the branch to the feed check at 4.82 and the flat box of the air trunk,
// whose front stands .385 from the bunker from y 5.06 on.
const SET = {aft: [[5.68, .80], [5.98, .50], [7.10, .50], [7.40, .80]], fore: [[2.00, .80], [2.56, .24], [4.28, .24], [4.63, .59], [5.22, .59], [5.43, .80]]};
// Where the pipes of a passage come out beside its door, clear of the gear.
export const RISERS = {hot: -1.70, cold: -1.50};

function arch(t) {
  const y0 = t.lo + .04, y1 = t.hi - .04, c = (y0 + y1) / 2, w = (y1 - y0) / 2, z0 = t.floor, sp = t.top - w - .06, n = 14;
  return {y0, y1, c, w, z0, sp, sec: [[y1, z0], ...[.33, .66].map(k => [y1, mix(z0, sp, k)]), ...Array.from({length: n + 1}, (_, i) => { const q = i / n * PI; return [c + w * Math.cos(q), sp + w * Math.sin(q)]; }), ...[.66, .33].map(k => [y0, mix(z0, sp, k)]), [y0, z0]]};
}

// What a passage mirrors. Without these each got a box from its outline on the plan,
// 7 m high and a finger's breadth behind the bunker plates, and the page counted the
// plates round both mouths to it: a square of another colour on the bulkhead (notes 39
// and 46). With a box of its true size the lining itself turned blue: that picture is
// far colder than the lamps. Sooty paint mirrors nothing one could name, so a passage
// has none: a box in mid air, which no surface comes near, holds the place on the list.
export const passageProbes = Object.fromEntries(M.throats.map((t, i) => { const probe = [(t.a + t.b) / 2, (t.lo + t.hi) / 2, 3.2]; return [`bunker-passage-${i + 1}`, {lo: probe.map(v => v - .3), hi: probe.map(v => v + .3), probe}]; }));

export function passages(s) {
  s.part({id: 'machinery-passages', name: 'Passages through the bunkers', parent: 'machinery', material: 'machBunker', net: named('machinery-drawn', /^fresh\/stoke-pass-/), evidence: `${PLATE('V, VI')}: the passages, and the feed pipes that run through them and rise at both ends`, status: 'sister', ship: 'Olympic', note: 'Arched head and frames inferred. How the pipes pass the watertight door is not drawn: beside it, through the bunker, inferred'}, g => {
    for (const t of M.throats) {
      const {a, b} = t, {y0, y1, c, w, z0, sec} = arch(t), door = M.doors.find(d => Math.abs(d.x - a) < .05), hole = [[door.y - door.width / 2, z0 - .001], [door.y + door.width / 2, z0 - .001], [door.y + door.width / 2, door.base + door.height], [door.y - door.width / 2, door.base + door.height]];
      // Lining, from the inner face of the door's bulkhead out to the other mouth.
      const A = a + FACE - .003, B = b + FACE, m = Math.ceil((B - A) / .7);
      g.mat('machWhiteSooty'); g.loft(Array.from({length: m + 1}, (_, i) => sec.map(([y, z]) => [mix(A, B, i / m), y, z])), {flip: true});
      // The face of each bunker over the breadth of the passage: the same plate as beside
      // and over it, in the same plane, with the opening cut out.
      const ring = [[t.lo, 1.6], [t.hi, 1.6], [t.hi, t.top], [t.lo, t.top]], face = (x, k, r, h, mat) => { g.mat(mat); sheet(g, r, {holes: [h], step: .4, lift: ([y, z]) => [x, y, z], normal: () => [k, 0, 0], uv: p => p, flip: k < 0}); };
      face(a - FACE, -1, ring, hole, 'machBunker'); face(b + FACE, 1, ring, sec, 'machBunker'); face(a + FACE, 1, sec.map(([y, z], i) => [y, i && i < sec.length - 1 ? z : z0 - .004]), hole, 'machWhiteSooty');
      // Edge of the doorway between the two faces.
      g.mat('machBunker'); for (const [i, k] of [[0, 1], [1, -1]]) g.quad([a - FACE, hole[i][0], z0], [2 * FACE, 0, 0], [0, 0, door.height], {step: 1, back: k > 0}); g.quad([a - FACE, hole[0][0], hole[2][1]], [2 * FACE, 0, 0], [0, door.width, 0], {step: 1, back: true});
      // Flat bar round the mouth, riveted to the plate.
      { const wide = q => sec.map(([y, z], i) => { const k = i < 3 ? [1, 0] : i > sec.length - 4 ? [-1, 0] : [(y - c) / w, (z - (t.top - w - .06)) / w]; return [y + k[0] * q, z + k[1] * q]; }), X = b + FACE, row = (x, q) => wide(q).map(([y, z]) => [x, Math.min(t.hi + .06, Math.max(t.lo - .06, y)), z]);
        g.mat('machBed'); /* plain iron: the sheet of machPlate has rivets, which the bend drags aslant */ g.loft([row(X, .001), row(X + .014, .001), row(X + .014, .085), row(X, .085)], {creaseRow: [1, 2], both: true}); wide(.043).forEach(([y, z], i, all) => { rivet(g, aim([X + .014, y, z + (i ? 0 : .05)], [1, 0, 0]), .013); const n = all[i + 1]; if (n) for (const k of Math.hypot(n[0] - y, n[1] - z) > .3 ? [.25, .5, .75] : [.5]) rivet(g, aim([X + .014, mix(y, n[0], k), mix(z, n[1], k)], [1, 0, 0]), .013); }); }
      // Hoops on the ship's frames.
      g.mat('machPlate'); for (const {x} of frames(a + .2, b - .1)) g.loft([sec.map(([y, z]) => [x, y, z]), sec.map(([y, z]) => [x, mix(y, c, .08), mix(z, z0 + 1, .035)]), sec.map(([y, z]) => [x + .05, mix(y, c, .08), mix(z, z0 + 1, .035)])], {both: true});
      plates(g, a, b, z0, {lo: t.lo, hi: t.hi, step: .5, mat: (x, y) => Math.abs(y - c) < .5 ? 'machCheckWorn' : 'machCheckDark'});
      // A flat bar under both its ends, where the floors of the rooms begin: 7 to 11 mm stood open across the whole
      // way, and one looked down on the tank top (note 125, crew/tools/floor-slots.mjs). It lies under the bars of
      // plates(), which end with their own floor: 1 mm apart the two flickered, now 4 mm.
      g.mat('machPlate'); for (const x of [a, b]) g.quad([x - .06, t.lo, z0 - .0105], [.12, 0, 0], [0, t.hi - t.lo, 0], {step: .5});
      // Under the plates the bunker sides go on down to the tank top. Without them one
      // looked through every joint out of the ship.
      g.mat('cement'); g.quad([a - .02, t.lo, TANK], [b - a + .04, 0, 0], [0, t.hi - t.lo, 0], {step: 1.5}); g.mat('machBunker');
      g.quad([a - .02, t.lo, TANK - .01], [b - a + .04, 0, 0], [0, 0, z0 - TANK + .05], {step: 1.5, back: true}); g.quad([a - .02, t.hi, TANK - .01], [b - a + .04, 0, 0], [0, 0, z0 - TANK + .05], {step: 1.5}); for (const [x, back] of [[a - .02, false], [b + .02, true]]) g.quad([x, t.lo, TANK - .01], [0, t.hi - t.lo, 0], [0, 0, z0 - TANK - .01], {step: 1.5, back});
      // The two feed pipes. They come from the lines on the bunker face before the
      // passage, go through under its crown, and on the side of the door through its
      // wall and the bunker plate to the lines of the next room.
      const room = M.throats.indexOf(t) + 1;
      for (const [what, y, z, off, turn] of [['hot', y1 - .16, 4.0, .20, .62], ['cold', y1 - .14, 3.78, .36, .45]]) {
        const {r, up, mat, z: high} = FEED[what], out = RISERS[what], fore = feedLine(a, 1, room, what), aft = feedLine(b, -1, room + 1, what); g.mat('machBed');
        const p = saddle(g, [fore.at(out), out, high], [0, 1, 0], r, [1, 0, 0], up), q = saddle(g, [aft.at(y), y, high], [0, 1, 0], r, [-1, 0, 0], up);
        g.mat('machBed'); gland(g, [a + turn, y1, z], [0, -1, 0], up); gland(g, [a - FACE, out, z], [-1, 0, 0], up);
        g.mat(mat); pipe(g, [p, [a - .20, out, high], [a - .20, out, z], [a + turn, out, z], [a + turn, y, z], [b + off, y, z], [b + off, y, high], q], up, {seg: 10, flanges: 2.6, bend: 2});
      }
      for (const k of [.28, .72]) lamp(g, middle(mix(a, b, k)) + .025, c, t.top - .061, t.top - .08); // close under the crown, midway between two hoops: 1.86 m are left for heads
    }
  });
}
