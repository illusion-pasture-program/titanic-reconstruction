// Floors of loose plates, steps between them, chairs under the boilers, and
// sloping ladders with their gratings, for all the machinery spaces.
//
// Heights are those of FLOORS in plan.mjs, read from The Shipbuilder 1911,
// Plates VI to VIII and Figs. 44, 51 and 53. The size of a plate is inferred.
import {mix, add, sub, mul, unit, cross, len} from '../core.mjs';
import {LEG, lines, stiffening} from '../bulkhead-bars.mjs';
import {bar, side} from './machinery-kit.mjs';

const chance = (a, b) => { const v = Math.sin(a * 91.7 + b * 47.3) * 43758.5453; return v - Math.floor(v); };
// A rectangle [x0, y0, x1, y1] less another: up to four that are left.
export function less(r, h) {
  const [a, b, c, d] = r, [p, q, s, t] = [Math.max(a, h[0]), Math.max(b, h[1]), Math.min(c, h[2]), Math.min(d, h[3])];
  if (p >= s - 1e-6 || q >= t - 1e-6) return [r];
  return [[a, b, p, d], [s, b, c, d], [p, b, s, q], [p, t, s, d]].filter(k => k[2] - k[0] > .004 && k[3] - k[1] > .004);
}
// Cutting lines of the ship: a joint of the plates falls on each.
export const CUTS = [98.3, 120];
// Between two plates 1/16 in. It was 5 mm with the bar 6 mm down in it, so that every joint was a black line (note 125: "I can
// see seams elsewhere"). Loose plates do lie edge to edge, and close by one sees a fine joint; its breadth is inferred. The
// bar stays 3 mm clear of the lowest corner a plate can have (.0025 + .0009 below z): nearer, the two lie in one plane.
const FRAME = .9144, WIDE = 1.2, GAP = .0008, SEAT = {half: .038, under: .0065};

// Chequered plates lying loose on angle bars, from a to b, with true joints.
// `wide(x)` is the half breadth, or give `lo` and `hi`. `holes` are left open.
export function plates(g, a, b, z, {lo = null, hi = null, wide = null, holes = [], step = .62, mat = 'machCheck', bearers = true} = {}) {
  const xs = [a], start = Math.ceil((a + .2) / FRAME) * FRAME; for (let x = start; x < b - .2; x += FRAME) xs.push(x); xs.push(b);
  for (const c of CUTS) if (c > a + .05 && c < b - .05) { const k = xs.reduce((m, x, i) => i && i < xs.length - 1 && Math.abs(x - c) < Math.abs(xs[m] - c) ? i : m, 0); if (k) xs[k] = c; else xs.splice(1, 0, c); }
  const top = wide ? Math.max(...xs.map(wide)) : hi, low = wide ? -top : lo, ys = [low]; for (let y = Math.ceil((low + .15) / WIDE) * WIDE; y < top - .15; y += WIDE) ys.push(y); ys.push(top);
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) {
    let list = [[xs[i - 1] + GAP, ys[j - 1] + GAP, xs[i] - GAP, ys[j] - GAP]]; for (const h of holes) list = list.flatMap(r => less(r, h));
    // No two loose plates lie quite alike, and the light finds it out.
    const dz = -.0025 * chance(i + a, j + z), tx = .0018 * (chance(i, j + 9) - .5), ty = .0018 * (chance(i + 7, j) - .5);
    g.mat(typeof mat === 'function' ? mat((xs[i - 1] + xs[i]) / 2, (ys[j - 1] + ys[j]) / 2) : mat);
    for (const [x0, y0, x1, y1] of list) {
      const nx = Math.max(1, Math.ceil((x1 - x0) / step)), ny = Math.max(1, Math.ceil((y1 - y0) / step)), fit = (x, y) => wide ? Math.sign(y) * Math.min(Math.abs(y), wide(x)) : y;
      if (wide && Math.min(Math.abs(y0), Math.abs(y1)) > Math.max(wide(x0), wide(x1))) continue;
      const rows = Array.from({length: ny + 1}, (_, k) => Array.from({length: nx + 1}, (_, n) => { const x = mix(x0, x1, n / nx), y = fit(x, mix(y0, y1, k / ny)); return [x, y, z + dz + tx * (n / nx - .5) + ty * (k / ny - .5)]; }));
      g.loft(rows, {uv: (k, n) => [rows[k][n][0], rows[k][n][1]]});
    }
  }
  g.mat('machPlate');
  // The edges of the plates rest on the flanges of the bars under them, so nobody sees through a joint (note 125).
  // Of 139 joints in the engine rooms every one was open to the bilge. crew/tools/floor-slots.mjs counts them.
  // At both ends of the floor as well, where the next floor meets it; at the ship's side they follow its line.
  const fits = (x, y) => wide ? Math.sign(y) * Math.min(Math.abs(y), wide(x)) : y, seat = r => { let list = [r]; for (const h of holes) list = list.flatMap(q => less(q, h)); for (const [x0, y0, x1, y1] of list) { const n = Math.max(1, Math.ceil((x1 - x0) / 1.2)), m = Math.max(1, Math.ceil((y1 - y0) / 1.2)); g.loft(Array.from({length: m + 1}, (_, k) => Array.from({length: n + 1}, (_, i) => { const x = mix(x0, x1, i / n); return [x, fits(x, mix(y0, y1, k / m)), z - SEAT.under]; }))); } };
  for (const x of xs) seat([Math.max(a, x - SEAT.half), low, Math.min(b, x + SEAT.half), top]);
  for (const y of ys.slice(1, -1)) for (let i = 1; i < xs.length; i++) if (!wide || Math.abs(y) - SEAT.half < Math.max(wide(xs[i - 1]), wide(xs[i]))) seat([xs[i - 1] + SEAT.half - .001, y - SEAT.half, xs[i] - SEAT.half + .001, y + SEAT.half]);
  if (!bearers) return;
  for (let i = 1; i < xs.length - 1; i++) { const w = wide ? wide(xs[i]) - .1 : null; let list = [[xs[i] - .01, wide ? -w : lo, xs[i] + .01, wide ? w : hi]]; for (const h of holes) list = list.flatMap(r => less(r, h)); for (const [, y0, , y1] of list) g.quad([xs[i], y0, z - .114], [0, y1 - y0, 0], [0, 0, .1], {step: 3}); }
}
// Notches in a floor at height z round the stiffeners of the bulkhead at x, on the face `side`
// (-1 aft): where they really stand (bulkhead-bars.mjs).
export function notches(x, z, side = -1) {
  return lines().filter(l => Math.abs(l.x - x) < .01).flatMap(l => stiffening(l).bars).filter(b => b.k === side && z > b.from - .05 && z < b.to + .05).map(b => {
    const y0 = Math.min(b.y, b.y + b.k * LEG) - .02, y1 = Math.max(b.y, b.y + b.k * LEG) + .02; return side < 0 ? [x - .20, y0, x, y1] : [x, y0, x + .20, y1];
  });
}
// Low coaming of angle bar round an opening in the plates.
export function coaming(g, [x0, y0, x1, y1], z, high = .1, {skip = ''} = {}) {
  g.mat('machPlate'); const t = .012, o = {step: .9};
  if (!skip.includes('-x')) g.box([x0 - t, y0 - t, z - .1], [x0, y1 + t, z + high], o); if (!skip.includes('+x')) g.box([x1, y0 - t, z - .1], [x1 + t, y1 + t, z + high], o);
  if (!skip.includes('-y')) g.box([x0, y0 - t, z - .1], [x1, y0, z + high], o); if (!skip.includes('+y')) g.box([x0, y1, z - .1], [x1, y1 + t, z + high], o);
}
// Steps of chequered plate across a doorway: `treads` are [x0, x1, z] and the
// floor they lead to is `foot`.
export function steps(g, treads, y0, y1, foot) {
  for (const [x0, x1, z] of treads) {
    g.mat('machCheck'); g.box([x0, y0, z - .012], [x1, y1, z], {step: .3}); g.mat('machPlate');
    g.box([x0 + .02, y0, foot], [x0 + .032, y1, z - .012], {step: .4}); g.box([x1 - .032, y0, foot], [x1 - .02, y1, z - .012], {step: .4});
    for (const y of [y0, y1 - .012]) g.box([x0 + .032, y, foot], [x1 - .032, y + .012, z - .012], {step: .4});
    // Bright nosing, where every boot lands.
    g.mat('store/steel-worn'); for (const x of [x0, x1]) bar(g, [x, y0 + .01, z - .006], [x, y1 - .01, z - .006], .008, 6);
  }
}

// The boilers stand in plate chairs, a pair to each frame: Fig. 44. Origin at
// the foot of the shell's middle line on the tank top, plate across the ship.
export function chairKind(s, R, H) {
  s.kind('machinery/chair', {material: 'machChair', evidence: 'The Shipbuilder 1911, Fig. 44: a pair of plate chairs under each boiler, feet .54 to 2.25 from its middle', status: 'sister', ship: 'Olympic', note: 'Outline drawn. Thickness, face bars and brackets inferred', label: 'Boiler chair'}, g => chair(g, R, H));
}
// A pair of them. `wing` is the side, 1 or -1, on which the ship's own side is
// near: `room(z)` says how far out, from the middle of the boiler, there is room
// at the height z. Fig. 44 ends the plate there and lets it rise with the bilge.
export function chair(g, R, H, wing = 0, room = () => 9) {
  g.mat('machChair'); g.step = .5; const at = y => H - Math.sqrt(R * R - y * y) - .012, N = 6, y0 = .72, y1 = 2.02;
  for (const q of [-1, 1]) {
    const max = q === wing ? room : () => 9, edge = z => Math.min(mix(2.25, y1, z / at(y1)), Math.max(.6, max(z))), foot = edge(0), low = y => { let z = .02; while (max(z) < y && z < at(y)) z += .02; return z; };
    const arc = Array.from({length: N + 1}, (_, i) => { const y = mix(y0, y1, i / N); return [q * y, at(y)]; }), out = q === wing ? Array.from({length: 6}, (_, i) => { const z = at(y1) * i / 6; return [q * edge(z), z]; }) : [[q * foot, 0]], ring = [[q * .54, 0], ...out, ...[...arc].reverse()];
    for (const x of [-.014, .014]) g.fill(q > 0 ? ring : [...ring].reverse(), ([y, z]) => [x, y, z], {flip: x < 0, step: .6});
    // Face bar bent to the shell, foot plate, and edge bars down each side.
    g.loft([arc.map(([y, z]) => [-.14, y, z]), arc.map(([y, z]) => [.14, y, z])], {both: true});
    const f1 = Math.min(foot + .04, max(0)); g.box([-.16, Math.min(q * .5, q * f1), 0], [.16, Math.max(q * .5, q * f1), .022], {step: .8});
    for (const line of [[[q * .54, .02], arc[0]], [[out[0][0], .02], ...out.slice(1), arc[N]]]) g.loft(line.map(([y, z]) => [[-.09, y, z], [.09, y, z]]), {both: true});
    for (const i of [2, 4]) { const [y, z] = arc[i], z0 = low(Math.abs(y)); if (z - z0 > .1) for (const f of [-1, 1]) g.quad([f * .014, y, z0], [f * .11, 0, 0], [0, 0, z - .02 - z0], {step: .8}); }
    for (let i = 0; i < 5; i++) { const y = mix(.72, 2.1, i / 4); if (y < f1 - .03) for (const f of [-1, 1]) g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [f * .1, q * y, .022], flip: false}, () => g.turn([[.022, 0], [.022, .018], [0, .02]], 6)); }
  }
}
// The holes a pair of chairs takes in the plates laid at `z` over the tank top.
export const chairHoles = (x, y, foot, z, R, axis) => { const h = z - foot, H = axis - foot, up = v => H - Math.sqrt(R * R - v * v), lean = t => t < up(.72) ? mix(.54, .72, t / up(.72)) : Math.sqrt(R * R - (H - t) ** 2), out = mix(2.25, 2.02, Math.min(1, h / up(2.02))); return [-1, 1].map(q => [x - .17, y + (q > 0 ? lean(h) - .03 : -out - .03), x + .17, y + (q > 0 ? out + .03 : -lean(h) + .03)]); };

// --- ladders ---------------------------------------------------------------------
// Flat bar between two points: `u` half its depth, `v` half its thickness.
function flat(g, a, b, u, v, step = .6) {
  const n = Math.max(1, Math.ceil(len(sub(b, a)) / step)), row = p => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => add(p, add(mul(u, i), mul(v, j))));
  g.loft(Array.from({length: n + 1}, (_, i) => row([0, 1, 2].map(k => mix(a[k], b[k], i / n)))), {closeU: true, creaseCol: [0, 1, 2, 3], flip: true});
}
// Iron ladder along any slope, with the record a man climbs by. `side` points
// from the rungs to his body. Its strings stand up past the head for a hand.
export function slope(s, g, {id, foot, head, wide = .41, side: body, tread = .2, past = .95, rails = false, rung = .3}) {
  const n = [body[0], body[1], 0], way = sub(head, foot), L = len(way), e = unit(way), across = [-n[1], n[0], 0], face = unit(cross(across, e)), k = Math.round(way[2] / rung);
  g.mat('machPlate');
  for (const q of [-1, 1]) {
    const o = mul(across, q * (wide / 2 + .006)); flat(g, add(foot, o), add(head, o), mul(face, .032), mul(across, .005));
    // A grab iron: it leaves the string at its head and comes back to it lower.
    if (past) { const up = add(head, [0, 0, past]), at = (d, z) => add(add(up, [0, 0, z]), add(o, mul(n, -d))); flat(g, add(head, o), add(up, o), mul([n[0], n[1], 0], .02), mul(across, .005)); g.mat('store/steel-worn'); g.tube([at(0, -.02), at(.11, -.04), at(.15, -.11), at(.15, -.43), at(.11, -.50), at(0, -.52)], .013, 6); g.mat('machPlate'); }
    if (rails) { const out = mul(across, q * (wide / 2 + .03)), r = [0, .5, 1].map(t => add(add(add(foot, mul(way, mix(.08, .96, t))), out), mul(face, .1))); g.mat('store/steel-worn'); g.tube(r, .013, 6, {caps: true}); g.mat('machPlate'); }
  }
  // Pairs of square bars make each tread; the steepest have a single rung.
  for (let i = 1; i < k; i++) { const p = add(foot, mul(way, i / k)); g.mat('store/steel-worn'); for (const d of tread ? [-tread / 4, 0, tread / 4] : [0]) { const c = add(p, mul([n[0], n[1], 0], d)); bar(g, add(c, mul(across, -wide / 2)), add(c, mul(across, wide / 2)), .010, 4, {step: 1, caps: false}); } }
  void L; s.ladder({id, foot, head, wide, side: body});
}
// Grated stair along x or y with thin side plates. No ladder: a man walks it.
export function stair(g, foot, head, wide, risers, {deep = .22} = {}) {
  const way = sub(head, foot), run = unit([way[0], way[1], 0]), across = [-run[1], run[0], 0], n = risers;
  for (let i = 1; i < n; i++) {
    const c = add(foot, mul(way, i / n)), a = add(c, mul(run, -.02)), go = Math.hypot(way[0], way[1]) / n + deep * .12;
    footing(g, add(a, add(mul(across, -wide / 2), [0, 0, -.012])), go, wide, Math.atan2(run[1], run[0]));
    g.mat('machGrate'); for (let k = 0; k <= 6; k++) { const p = add(a, mul(run, go * k / 6)); flat(g, add(p, add(mul(across, -wide / 2), [0, 0, -.012])), add(p, add(mul(across, wide / 2), [0, 0, -.012])), [0, 0, .012], mul(run, k === 0 ? .006 : .0025), .3); }
    for (const q of [-1, -.34, .34, 1]) flat(g, add(a, add(mul(across, q * (wide / 2 - .006)), [0, 0, -.014])), add(add(a, mul(run, go)), add(mul(across, q * (wide / 2 - .006)), [0, 0, -.014])), [0, 0, .01], mul(across, .003), .4);
  }
  const e = unit(way), face = unit(cross(across, e));
  for (const q of [-1, 1]) {
    const o = mul(across, q * (wide / 2 + .005)); g.mat('machPlate'); flat(g, add(foot, o), add(head, o), mul(face, .085), mul(across, .004));
    // Stanchions and a hand rail.
    const n2 = Math.max(2, Math.round(len(way) / 1.2)), r = Array.from({length: n2 + 1}, (_, i) => add(add(add(foot, mul(way, i / n2)), mul(across, q * (wide / 2 + .02))), [0, 0, .9]));
    g.mat('store/steel-worn'); g.tube(r, .013, 6, {caps: true}); for (const p of r) bar(g, sub(p, [0, 0, .9]), p, .010, 5, {step: .5, caps: false});
  }
}
// Hand rail with stanchions along a level line of points. Every bar ends in the ball of a
// stanchion, as on the galleries of the engine room (The Shipbuilder 1911, Plates VII and VIII):
// two bars that met at a corner, or a bar at its last post, showed their cut ends (note 69).
export const BALL = .025;
export function rail(g, pts, z, {high = .95} = {}) {
  g.mat('store/steel-worn');
  const ball = ([x, y, h]) => g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [x, y, h], flip: false}, () => g.turn([-1, -.72, -.3, .3, .72, 1].map(t => [Math.max(.0003, BALL * Math.sqrt(1 - t * t)), BALL * t]), 8));
  // A piece too short for two stanchions would be a knob, not a rail.
  for (let i = 1; i < pts.length; i++) {
    const a = [...pts[i - 1], z], b = [...pts[i], z], long = len(sub(b, a)), n = Math.max(1, Math.round(long / 1.1)); if (long < 2 * BALL) continue;
    for (const h of [high, high * .52]) bar(g, add(a, [0, 0, h]), add(b, [0, 0, h]), .013, 6, {step: .6});
    for (let k = i > 1 ? 1 : 0; k <= n; k++) { const p = a.map((v, j) => mix(v, b[j], k / n)); bar(g, p, add(p, [0, 0, high]), .012, 6, {step: .5, caps: false}); for (const h of [high, high * .52]) ball(add(p, [0, 0, h])); }
  }
}
// What bears a man on open bars. The walker finds no foothold on their edges, so a
// clear sheet lies between them. It must never be seen: under the lamps it mirrored
// the whole room, and the gallery looked glazed (note 48). The walker always takes
// the plain form of a thing and the page the one that suits its size on the screen
// (app/forms.ts), so this one has a near form that stands for it at every size: a
// chip of iron of 2 mm. `run` and `across` are the two sides from the corner `at`.
export function footing(g, at, long, wide, turn = 0) {
  const by = {material: 'machPlate', evidence: 'For the walker: what lies here is drawn beside it', status: 'inferred'};
  g.kind('machinery/footing-seen', {...by, label: 'Footing between the bars, as drawn'}, k => k.quad([0, 0, 0], [.002, 0, 0], [0, .002, 0]));
  g.kind('machinery/footing', {...by, material: 'glass', label: 'Footing between the bars'}, k => { k.mat('glass'); k.quad([0, 0, 0], [1, 0, 0], [0, 1, 0]); });
  const rec = g.kinds.byId.get('kind/machinery/footing'); rec.forms ??= {near: {kind: 'machinery/footing-seen', px: .001}};
  g.put('machinery/footing', ...at, turn, {scale: [long, wide, 1]});
}
// Level of open grating with holes, laid as panels round them on bearers of angle
// bar. `run` is the way of its bars. Object: props/engine-grating.mjs.
export function level(g, [x0, y0, x1, y1], z, holes = [], {run = 'x'} = {}) {
  let list = [[x0, y0, x1, y1]]; for (const h of holes) list = list.flatMap(r => less(r, h));
  const round = v => Math.max(.1, Math.round(v * 10) / 10), X = run === 'x', was = g.material;
  for (const [a, b, c, d] of list) {
    if (c - a < .05 || d - b < .05) continue;
    footing(g, [a + .01, b + .01, z - .014], c - a - .02, d - b - .02); // a black sheet here made a mat of it (note 48)
    const along = X ? c - a : d - b, across = X ? d - b : c - a, m = Math.max(1, Math.ceil(along / 1.6 - .01)), n = Math.max(1, Math.round(across / FRAME)), l = along / m, w = across / n, L = round(l), W = round(w);
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const u = (i + .5) * l, v = (j + .5) * w; g.put('prop/engine-grating', a + (X ? u : v), b + (X ? v : u), z - .045, X ? 0 : Math.PI / 2, {with: {long: L, wide: W}, scale: [(l - .002) / L, (w - .002) / W, 1]}); }
    g.mat('machPlate'); for (let i = 0; i <= m; i++) { const u = Math.min(along - .035, Math.max(.035, i * l)); for (const [p, q, h] of [[-.035, .035, .008], [-.004, .004, .065]]) { const lo = [u + p, .004], hi = [u + q, across - .004], at = ([s, t]) => X ? [a + s, b + t] : [a + t, b + s]; g.box([...at(lo), z - .046 - h], [...at(hi), z - .046], {step: .6}); } }
  }
  g.material = was;
}
// Stair between two platforms, after a flight of the plan data. Its strings stand
// `inset` within the opening, clear of the edge bars of the platforms beside it,
// the treads end at the strings, and the rails stand on the strings outside, so
// that nothing runs through anything else (note 49). `to` gives for each side the
// line of the rail that it meets at the head, or null: there it stops where the
// edge of the platform beside it comes within reach, at `stop` over the foot.
export function flight(g, f, {inset = [.04, .04], to = [null, null], stop = [null, null]} = {}) {
  const dir = Math.sign(f.end - f.x), run = f.end - f.x, rise = f.head - f.z, L = Math.hypot(run, rise), v = .10 * L / Math.abs(run), ys = [f.y - f.w / 2 + inset[0], f.y + f.w / 2 - inset[1]], at = t => [f.x + run * t, f.z + rise * t];
  // String: cut level at its foot and at its head, plumb where it meets the platform.
  let ring = [at(0), [at(v / rise)[0], f.z], [f.end, f.head - v], [f.end, f.head - .002], [at(1 - v / rise)[0], f.head - .002], [f.x, f.z + v]]; if (dir < 0) ring = ring.toReversed();
  g.mat('machPlate'); for (const y of ys) { for (const s of [-1, 1]) g.fill(ring, ([x, z]) => [x, y + s * .005, z], {step: .5, flip: s > 0}); g.loft([y - .005, y + .005].map(k => [...ring, ring[0]].map(([x, z]) => [x, k, z])), {both: true}); }
  // Treads of chequered plate with a turned-down lip, on a cleat at each end.
  const y0 = ys[0] + .006, y1 = ys[1] - .006;
  for (const s of f.treads) { const nose = dir > 0 ? s.a : s.b, back = (dir > 0 ? s.b : s.a) + .015 * dir; g.mat('machCheck'); g.box([nose, y0, s.z - .008], [back, y1, s.z], {step: .3}); g.mat('machPlate'); g.box([nose, y0, s.z - .045], [nose + .008 * dir, y1, s.z - .008], {step: .4}); for (const [p, q] of [[y0, y0 + .045], [y1 - .045, y1]]) g.box([nose + .02 * dir, p, s.z - .016], [back - .01 * dir, q, s.z - .008], {step: .4}); g.mat('store/steel-worn'); bar(g, [nose, y0, s.z - .005], [nose, y1, s.z - .005], .007, 6, {step: .4, caps: false}); }
  ys.forEach((y, i) => {
    const out = y + (i ? 1 : -1) * .020, high = .92, end = stop[i] === null ? .985 : Math.min(.985, stop[i] / rise), n = Math.max(1, Math.round(L * (end - .05) / 1.15)), P = Array.from({length: n + 1}, (_, k) => { const [x, z] = at(mix(.05, end, k / n)); return [x, out, z]; });
    g.mat('store/steel-worn'); for (const p of P) { bar(g, [p[0], p[1], p[2] - .04], [p[0], p[1], p[2] + high], .011, 6, {step: .5}); g.tube([[p[0], y + (i ? .004 : -.004), p[2]], [p[0], out, p[2]]], .013, 6); }
    for (const h of [high, high / 2]) g.tube([...P.map(p => [p[0], p[1], p[2] + h]), ...(to[i] === null ? [] : [[f.end, to[i], f.head + (h === high ? .98 : .5)]])], .015, 7, {caps: true});
  });
}
export const shipside = side;
