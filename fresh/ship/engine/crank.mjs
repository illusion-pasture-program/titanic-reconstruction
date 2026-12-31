// The running line of a main engine: built crankshaft, connecting rods, crossheads, piston
// rods and pistons, the wheel that turns the engine in port, and the small engine that
// drives it. How they move is in ../main-engines.mjs; here is only what they look like.
//
// Axes of the engine: u forward along the shaft, w outboard, z up. Along a connecting rod:
// x forward, y across, z from the crank pin to the pin of the crosshead.
//
// Measured in the drawings of Olympic, The Shipbuilder 1911. Plate VII, elevation, 89.16 px/m:
// webs of the cranks, couplings, turning wheel, its engine. Fig. 53, section, 118.4 px/m:
// pins and shaft, length of the rod, worm and upright shaft. Fig. 59: outline of the webs,
// ends of pins and journals flush in them, faces planed and edges left rough. Fig. 54: caps,
// brasses and nuts of the crosshead, slippers with their screws, the wheel in four segments,
// the turning engine. p. 247: shaft 27 in with a hole of 9 in.
// Inferred: the big end, which no picture shows open: a marine end of the usual kind, held to
// what the pit leaves free; the fork; oil gear; piston; all small radii and small bolts.
import {place, mix, unit, cross, clamp} from '../core.mjs';
import {sheet} from '../sheets.mjs';
import {works} from '../works.mjs';
import {CYL, THROW, ROD, PISTON, WHEEL, END, ZS, crank, crossAt, hand, turningGear} from '../main-engines.mjs';
import {PI, TAU, aim, alongX, drum, bar, pipe} from '../rooms/machinery-kit.mjs';
import {sides} from '../rooms/machinery-joints.mjs';

const OIL = 'store/steel-oiled', FORGED = 'store/steel-dressed', ROUGH = 'store/steel-rough', BRONZE = 'store/bronze-bearing', WHITE = 'store/white-metal', CAST = 'store/green-grey-paint~5', PAINT = 'store/engine-enamel', D = PI / 180;
// Webs of a crank, from the middle of the cylinder: HP and IP have the longer pin.
export const WEB = {LP: [.315, .825], IP: [.44, .95], HP: [.44, .95]};
export const R = {pin: .35, shaft: .343, bore: .1143, webShaft: .585, webPin: .565, waist: .46, piston: .134};
// Middle, half length and radius of the couplings. Measured .17 at -5.10, .06 and 5.16: moved
// and shortened by what the bearings and eccentrics beside them need for the bolts.
export const COUPLINGS = [-5.215, .06, 5.173], COUPLING = {half: .15, r: .566, bolts: .05};
export const SLIPPER = {LP: .46, IP: .56, HP: .56, half: .43, back: .455, face: .592};
export const NUT = .37; // top of the nut of the crosshead over its pin

// --- shapes ------------------------------------------------------------------------
// An outline from corners [x, y, radius], anticlockwise. Close to each end of a straight
// side stands a further point, so that the side is flat and only the corner is round.
function poly(corners, n = 4, step = .3) {
  const N = corners.length, out = [], push = p => { const q = out.at(-1); if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 2e-4) out.push(p); };
  for (let i = 0; i < N; i++) {
    const [x, y, r = 0] = corners[i], A = corners[(i + N - 1) % N], B = corners[(i + 1) % N], a = [A[0] - x, A[1] - y], b = [B[0] - x, B[1] - y], la = Math.hypot(...a), lb = Math.hypot(...b), ua = a.map(v => v / la), ub = b.map(v => v / lb);
    const half = Math.acos(clamp(ua[0] * ub[0] + ua[1] * ub[1], -1, 1)) / 2, t = r && n ? Math.min(r / Math.tan(half), la * .45, lb * .45) : 0;
    let last = [x, y];
    if (t < 1e-4) push([x, y]);
    else {
      const g = Math.min(.006, la * .04, lb * .04); push([x + ua[0] * (t + g), y + ua[1] * (t + g)]);
      const s = [x + ua[0] * t, y + ua[1] * t], e = [x + ub[0] * t, y + ub[1] * t], rr = t * Math.tan(half), m = unit([ua[0] + ub[0], ua[1] + ub[1], 0]), c = [x + m[0] * rr / Math.sin(half), y + m[1] * rr / Math.sin(half)];
      const a0 = Math.atan2(s[1] - c[1], s[0] - c[0]); let da = Math.atan2(e[1] - c[1], e[0] - c[0]) - a0; da = Math.atan2(Math.sin(da), Math.cos(da));
      for (let k = 0; k <= n; k++) push([c[0] + rr * Math.cos(a0 + da * k / n), c[1] + rr * Math.sin(a0 + da * k / n)]);
      last = [x + ub[0] * (t + g), y + ub[1] * (t + g)]; push(last);
    }
    const k = Math.floor(Math.hypot(B[0] - last[0], B[1] - last[1]) / step); for (let j = 1; j < k; j++) push([mix(last[0], B[0], j / k), mix(last[1], B[1], j / k)]);
  }
  return out;
}
const arc = (r, a, b, n, c = [0, 0]) => Array.from({length: n + 1}, (_, i) => { const t = mix(a, b, i / n); return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]; });
const circle = (r, n, c) => arc(r, 0, TAU, n, c).slice(0, -1);
function inset(ring, d) {
  const n = ring.length, way = (p, q) => { const a = q[0] - p[0], b = q[1] - p[1], k = Math.hypot(a, b) || 1; return [b / k, -a / k]; };
  return ring.map((p, i) => { const s = way(ring[(i + n - 1) % n], p), t = way(p, ring[(i + 1) % n]), m = [s[0] + t[0], s[1] + t[1]], k = Math.max(.5, m[0] * t[0] + m[1] * t[1]); return [p[0] - m[0] / k * d, p[1] - m[1] / k * d]; });
}
const sharp = ring => ring.flatMap((p, i) => { const n = ring.length, o = ring[(i + n - 1) % n], q = ring[(i + 1) % n], t = Math.atan2(q[1] - p[1], q[0] - p[0]) - Math.atan2(p[1] - o[1], p[0] - o[0]); return Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) > 30 * D ? [i] : []; });
// A flat face seen whole from the place c: strips run from its outline to the hole in it, or to
// c itself. Far fewer triangles than a net, and none of them thin.
function star(g, outer, hole, c, lift, normal, flip, rows = 1) {
  const angle = p => Math.atan2(p[1] - c[1], p[0] - c[0]);
  const ray = (ring, t) => { const d = [Math.cos(t), Math.sin(t)]; let best = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], ex = b[0] - a[0], ey = b[1] - a[1], w = d[0] * ey - d[1] * ex; if (Math.abs(w) < 1e-12) continue; const x = a[0] - c[0], y = a[1] - c[1], r = (x * ey - y * ex) / w, s = (x * d[1] - y * d[0]) / w; if (r > 0 && s > -1e-9 && s < 1 + 1e-9) best = Math.max(best, r); } return [c[0] + d[0] * best, c[1] + d[1] * best]; };
  const all = [...outer, ...(hole ?? [])].map(angle).sort((a, b) => a - b).filter((t, i, l) => !i || t - l[i - 1] > 1e-4), out = all.map(t => ray(outer, t)), inn = hole ? all.map(t => ray(hole, t)) : null, v = p => g.vertex(lift(p), normal(...p), p), m = hole ? rows : rows + 1, net = [];
  for (let k = 0; k <= (hole ? m : m - 1); k++) net.push(out.map((p, i) => { const q = inn ? inn[i] : c; return v([mix(p[0], q[0], k / m), mix(p[1], q[1], k / m)]); }));
  const tri = (a, b, d) => flip ? g.tri(a, d, b) : g.tri(a, b, d), N = all.length;
  for (let k = 1; k < net.length; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N; tri(net[k - 1][i], net[k - 1][j], net[k][j]); tri(net[k - 1][i], net[k][j], net[k][i]); }
  if (!hole) { const o = v(c); for (let i = 0; i < N; i++) tri(net.at(-1)[i], net.at(-1)[(i + 1) % N], o); }
}
const convex = l => l.every((p, i) => { const n = l.length, o = l[(i + n - 1) % n], q = l[(i + 1) % n]; return (p[0] - o[0]) * (q[1] - p[1]) - (p[1] - o[1]) * (q[0] - p[0]) > -1e-7; });
const middle = l => [0, 1].map(k => (Math.min(...l.map(p => p[k])) + Math.max(...l.map(p => p[k]))) / 2);
// A body with one outline along x, from x0 to x1, its arrises rounded by e. x0 and x1 may be
// functions of the place. `rim`: stuff of the edge. `low`, `high`: holes in the two faces.
function slab(g, ring, x0, x1, {e = 0, n = 3, rim, low = [], high = [], step = .25, skip = ''} = {}) {
  const f = v => typeof v === 'function' ? v : () => v, a = f(x0), b = f(x1), mat = g.material, on = k => 1 - Math.sin(k / n * PI / 2), up = k => 1 - Math.cos(k / n * PI / 2), rows = [];
  if (!e) rows.push([ring, 0, 0], [ring, 1, 0]);
  else { const cut = Array.from({length: n + 1}, (_, k) => inset(ring, e * on(k))); for (let k = 0; k <= n; k++) rows.push([cut[k], 0, e * up(k)]); const span = Math.max(...ring.map(p => b(p) - a(p))), m = Math.ceil((span - 2 * e) / .4); for (let k = 1; k < m; k++) rows.push([ring, k / m, 0]); for (let k = n; k >= 0; k--) rows.push([cut[k], 1, -e * up(k)]); }
  if (rim) g.mat(rim);
  const lines = rows.map(([r, t, d]) => r.map(p => [mix(a(p), b(p), t) + (d > 0 ? d : d < 0 ? d : 0), ...p]));
  g.loft(lines, {closeU: true, creaseCol: sharp(ring)}); g.material = mat;
  const face = (fn, way, holes) => { const l = e ? inset(ring, e) : ring, h = 1e-3, bent = typeof (way > 0 ? x1 : x0) === 'function'; if (!bent && holes.length < 2 && convex(l)) { const c = middle(holes[0] ?? l), big = Math.max(...l.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))); star(g, l, holes[0], c, p => [fn(p), ...p], () => [way, 0, 0], way < 0, big > .45 ? 2 : big > .2 ? 1 : 0); } else sheet(g, l, {holes, lift: p => [fn(p), ...p], normal: (y, z) => bent ? unit([way, -way * (fn([y + h, z]) - fn([y - h, z])) / (2 * h), -way * (fn([y, z + h]) - fn([y, z - h])) / (2 * h)]) : [way, 0, 0], step, stepY: step, uv: p => p, flip: way < 0}); };
  if (!skip.includes('+')) face(b, 1, high); if (!skip.includes('-')) face(a, -1, low);
}
// A six-sided nut with its collar, the end of the bolt and a split pin, on local z.
function nut(g, r, h, lod, {collar = true, bolt = r * .62, out = r * .35, split = lod > 1, turn = 0} = {}) {
  let z = 0; if (collar) { g.turn([[r * 1.14, 0], [r * 1.14, h * .16], [r * .8, h * .16]], lod > 1 ? 20 : 10); z = h * .16; }
  const ring = k => Array.from({length: 6}, (_, i) => [k * Math.cos(turn + i / 6 * TAU), k * Math.sin(turn + i / 6 * TAU)]), rows = [[1, z], [1, h * .88], [.87, h]].map(([k, v]) => ring(r * k).map(p => [...p, v]));
  g.loft(rows, {closeU: true, creaseCol: [0, 1, 2, 3, 4, 5, 6], creaseRow: [1]}); g.fill(ring(r * .87), ([x, y]) => [x, y, h], {step: 1});
  if (bolt && out && lod) g.turn(lod > 1 ? [[bolt, h], [bolt, h + out - .003], [bolt - .003, h + out], [0, h + out]] : [[bolt, h], [bolt * .95, h + out], [0, h + out]], lod > 1 ? 14 : 7);
  if (split) bar(g, [-bolt * 1.5, 0, h + out * .5], [bolt * 1.5, 0, h + out * .5], bolt * .13, 6);
}
const n = (r, lod) => lod > 1 ? sides(r) : Math.max(10, Math.round(sides(r) * .6));
// Profile along z made of straight and swelling lengths: [z, r] pairs, `k` points between.
const swell = (list, k) => list.flatMap(([z, r], i) => { const q = list[i + 1]; return q ? Array.from({length: k}, (_, j) => { const t = j / k, s = t * t * (3 - 2 * t); return [mix(r, q[1], s), mix(z, q[0], t)]; }) : [[r, z]]; });

// --- the webs ----------------------------------------------------------------------
// Two circles joined by hollow curves that touch both: Fig. 59. The waist is given, and the
// curve follows from it.
function webRing(N) {
  const a = R.webShaft, b = R.webPin, T = THROW, w = R.waist; let rf = .45, tw = T / 2;
  for (let i = 0; i < 40; i++) { tw = (T * T + (a + rf) ** 2 - (b + rf) ** 2) / (2 * T); const X = w + rf; rf += ((X * X + tw * tw) - (a + rf) ** 2) / (2 * (a - w)) ; }
  const X = w + rf, p = Math.atan2(tw, X), q = Math.atan2(T - tw, X), m = Math.max(3, Math.round(N * (p + q) / TAU));
  // Up the right side, over the pin, down the left, round the shaft.
  return [...arc(a, -PI - p, p, Math.round(N * (PI + 2 * p) / TAU)).slice(0, -1), ...arc(rf, PI + p, PI - q, m, [X, tw]).slice(0, -1), ...arc(b, -q, PI + q, Math.round(N * (PI + 2 * q) / TAU), [0, T]).slice(0, -1), ...arc(rf, q, -p, m, [-X, tw]).slice(0, -1)];
}
// The end of a pin or journal, flush in the web: a fine groove round it, the hole down its middle.
function end(g, x, y, z, way, r, lod, few) { // y, z: its middle
  g.mat(OIL); g.at(aim([x, y, z], [way, 0, 0]), () => {
    g.turn(lod > 1 ? [[r - .001, -.012], [r - .007, .0015], [R.bore + .008, .0015], [R.bore, -.006], [R.bore, -.22], [0, -.22]] : [[r - .004, .0015], [R.bore, .0015], [R.bore, -.22], [0, -.22]], few);
    if (lod > 1) for (const t of [.6, .6 + PI]) g.at(place((r - .001) * Math.cos(t), (r - .001) * Math.sin(t), -.004), () => g.turn([[.026, 0], [.026, .006], [.024, .008], [0, .008]], 12)); // fitted keys, half in the one and half in the other
  });
}
function cranks(g, type, lod) {
  const [w0, w1] = WEB[type], ring = webRing(lod > 1 ? 88 : lod ? 40 : 18), few = lod > 1 ? 44 : 20, T = THROW;
  for (const q of [-1, 1]) {
    const lo = q > 0 ? w0 : -w1, hi = q > 0 ? w1 : -w0; g.mat(OIL);
    if (!lod) { slab(g, ring, lo, hi, {step: 2, rim: ROUGH}); continue; }
    // On the side of the pin one sees the end of the journal, outside the end of the pin.
    const e = lod > 1 ? .016 : .014, l = inset(ring, e), tw = T / 2, waist = Math.min(...l.filter(p => Math.abs(p[1] - tw) < .12).map(p => Math.abs(p[0]))), line = Array.from({length: 5}, (_, i) => [mix(waist, -waist, i / 4), tw]);
    slab(g, ring, lo, hi, {e, n: lod > 1 ? 2 : 1, rim: ROUGH, skip: '+-'}); g.mat(OIL);
    // Each face in two halves, one round the shaft and one round the pin.
    const from = (l, ok) => { const i = l.findIndex((p, j) => ok(p) && !ok(l[(j + l.length - 1) % l.length])); return [...l.slice(i), ...l.slice(0, i)].filter(ok); }, low = [...from(l, p => p[1] < tw - 1e-3), ...line], high = [...from(l, p => p[1] > tw + 1e-3), ...line.toReversed()];
    for (const [x, way, seen] of [[lo, -1, q > 0 ? 0 : 1], [hi, 1, q > 0 ? 1 : 0]]) for (const [half, c, r, k] of [[low, [0, 0], R.shaft, 0], [high, [0, T], R.pin, 1]]) star(g, half, k === seen ? circle(r, few, c) : null, c, p => [x, ...p], () => [way, 0, 0], way < 0, lod > 1 ? 2 : 1);
    end(g, q * w1, 0, T, q, R.pin, lod, few); end(g, q * w0, 0, 0, -q, R.shaft, lod, few);
  }
  g.mat(OIL); g.at(alongX(0, 0, T), () => g.turn(lod > 1 ? [[.366, -w0], [.356, -w0 + .003], [.35, -w0 + .012], [.35, -w0 / 2], [.35, 0], [.35, w0 / 2], [.35, w0 - .012], [.356, w0 - .003], [.366, w0]] : [[.35, -w0], [.35, 0], [.35, w0]], few));
}

// --- the connecting rod ----------------------------------------------------------------
const BOLT = {y: .445, r: .045}, SHELL = .395, WIDE = .515;
// Outer end of the eyes. HP and IP have the longer pin: on eyes of .23 it would carry 1375 lb a
// square inch (engine-checker, #2939) against 1200 in Seaton and Rounthwaite, rule 72.
const eyeEnd = type => type === 'LP' ? .43 : .465;
// Side of the fork and half its depth, and the radius of the rod, at a height over the crank pin.
const ease = t => t * t * (3 - 2 * t), foot0 = () => ROD - .97 /* ROD is not there yet while the files load */, forkSide = (z, eye) => mix(.143, eye, ease(clamp((z - foot0()) / .47))), forkDeep = z => mix(.140, .30, ease(clamp((z - foot0()) / .705))), rodAt = z => mix(.166, .142, (z - 1.05) / (ROD - 2.19));
// The pipe from the cup by the eye to the crank pin. It keeps 8 mm off the metal all the way: down
// the side of the fork, out over the round below it, there to the front, and down to the palm.
// It goes into metal at the union on the palm alone.
const OFF = .019;
export function oilWay(s, eye = .43) {
  const way = [[eye + .02, .245, ROD + .30], [eye + .02, .245, ROD - .45]];
  for (const d of [.54, .62, .70, .78, .86]) { const z = ROD - d, slope = (forkSide(z + .01, eye) - forkSide(z - .01, eye)) / .02; way.push([forkSide(z, eye) + OFF * Math.hypot(1, slope), Math.min(.245, forkDeep(z) - .035), z]); }
  const [x, y] = way.at(-1), a = Math.atan2(y, x), ring = (r, t, z) => way.push([r * Math.cos(t), r * Math.sin(t), z]);
  for (const d of [.94, 1.02]) ring(.226, a, ROD - d);
  for (let i = 0; i <= 5; i++) { const z = ROD - 1.18 - .075 * i; ring(rodAt(z) + OFF, mix(a, PI / 2, i / 5), z); }
  ring(.166 + OFF, PI / 2, 1.05); way.push([0, .205, .92], [0, .345, .74], [0, .345, .596]);
  return way.map(([p, q, z]) => [s * p, s * q, z]);
}
// The same with its corners taken off, for the near form.
const eased = l => l.flatMap((p, i) => { if (!i || i === l.length - 1) return [p]; const to = q => { const d = Math.hypot(...q.map((v, k) => v - p[k])), t = Math.min(.045, d * .3) / d; return p.map((v, k) => mix(v, q[k], t)); }; return [to(l[i - 1]), to(l[i + 1])]; });
function rod(g, type, lod) {
  const [w0] = WEB[type], X = w0 - .012, V = type === 'LP' ? .165 : .27, few = lod > 1 ? 24 : 10, e = lod > 1 ? .012 : .010, k = lod > 1 ? 2 : 1, opt = {e, n: k, step: lod > 1 ? .3 : .8}, gap = .009;
  if (!lod) {
    g.mat(OIL); g.turn([[.29, .598], [.18, .85], [.165, 1.1], [.142, ROD - .97]], 8); g.box([-X, -WIDE, .47], [X, WIDE, .60], {step: 2}); g.mat(BRONZE); g.box([-X, -WIDE, 0], [X, WIDE, .47], {step: 2}); g.mat(ROUGH); g.box([-X, -.47, -.46], [X, .47, 0], {step: 2});
    g.mat(OIL); for (const q of [-1, 1]) { slab(g, [[-.2, ROD - .9], [.2, ROD - .9], [.3, ROD - .2], [.3, ROD + .36], [-.3, ROD + .36], [-.3, ROD - .2]], q > 0 ? .2 : -.43, q > 0 ? .43 : -.2, {step: 2}); }
    g.box([-.42, -.18, ROD - .84], [.42, .18, ROD - .52], {step: 2}); return;
  }
  // Shaft of the rod, turned, thicker below. It swells into the palm and into the fork.
  const up = lod > 1 ? 5 : 3;
  g.mat(OIL); g.turn([...swell([[.598, .292], [.66, .262], [.82, .190], [1.05, .166]], lod > 1 ? 3 : 1).slice(0, -1), ...Array.from({length: up + 1}, (_, i) => [mix(.166, .142, i / up), mix(1.05, ROD - 1.14, i / up)]), ...swell([[ROD - 1.13, .142], [ROD - 1.0, .196], [ROD - .97, .203], [ROD - .93, .196], [ROD - .86, .15]], lod > 1 ? 2 : 1).slice(1)], lod > 1 ? 32 : 14); // it swells into the round below the fork
  slab(g, poly([[WIDE, .47, .004], [WIDE, .60, .03], [-WIDE, .60, .03], [-WIDE, .47, .004]], k), -X, X, opt);
  // Brasses: a block above, a shell below in its keep, and liners between them that are taken out as they wear.
  const inner = R.pin + .002, a = Math.asin(gap / inner), b = Math.asin(gap / SHELL);
  g.mat(BRONZE);
  const B = BOLT.y - .004; // the bolts lie half bedded in the sides of the block, half in the open
  slab(g, [...poly([[B, gap, .004], [B, .467, .006], [-B, .467, .006], [-B, gap, .004]], k), ...arc(inner, PI - a, a, few)], -X, X, opt);
  slab(g, [...arc(inner, -PI + a, -a, few), ...arc(SHELL - .001, -a, -PI + a, few)].reverse(), -X - .004, X + .004, {...opt, e: 0});
  g.mat(ROUGH);
  const cap = [[-SHELL, -gap], [-WIDE, -gap, .004], [-WIDE, -.37, .016], [-.392, -.37, .012], [-.25, -.53, .10], [.25, -.53, .10], [.392, -.37, .012], [WIDE, -.37, .016], [WIDE, -gap, .004], [SHELL, -gap]];
  slab(g, [...poly(cap, k).filter(p => Math.abs(p[0]) > SHELL + 1e-3 || p[1] < -gap - 1e-3), ...arc(SHELL, -b, -PI + b, few)], -X, X, {...opt, rim: OIL}); g.mat(OIL);
  for (const s of [-1, 1]) for (const [z0, z1, m] of [[-gap, -.001, WHITE], [.001, gap, BRONZE]]) { g.mat(m); const y = [s * (inner + .012), s * (m === WHITE ? WIDE - .006 : B - .004)].sort((p, q) => p - q); g.box([-X + .003, y[0], z0], [X - .003, y[1], z1], {step: .5}); }
  // The white metal shows as a ring at both ends of the brasses.
  g.mat(WHITE); for (const s of [-1, 1]) g.at(aim([s * X, 0, 0], [s, 0, 0]), () => g.turn([[SHELL - .012, 0], [SHELL - .014, .0045], [inner + .003, .0045], [inner, 0]], few * 2));
  // Four bolts, heads let into the keep, nuts with collars on the palm.
  g.mat(OIL);
  for (const y of [-BOLT.y, BOLT.y]) for (const v of [-V, V]) {
    g.at(place(v, y, .60), () => nut(g, .074, .092, lod, {bolt: BOLT.r, out: .045, turn: PI / 6}));
    g.at(place(v, y, -.37, 0, {tilt: PI}), () => nut(g, .058, .046, lod, {collar: false, bolt: 0, split: false, turn: PI / 6}));
    g.at(place(v, y, 0), () => g.turn([[BOLT.r, -gap - .002], [BOLT.r, .06], [BOLT.r - .005, .075], [BOLT.r - .005, .39], [BOLT.r, .405], [BOLT.r, .472]], lod > 1 ? 18 : 10)); // turned down in the middle, a fit at the ends
    if (lod > 1) { /* set screw in the collar */ const s = Math.sign(y); g.box([v - .012, y - s * .098, .598], [v + .012, y - s * .078, .626], {bevel: .003}); }
  }
  // The fork: one forging, flat before and behind, thicker toward the seats of the brasses.
  const J = [.20, eyeEnd(type)], mid = (J[0] + J[1]) / 2, top = ROD - .205, foot = ROD - .97, m = lod > 1 ? 10 : 5, out = Array.from({length: m + 1}, (_, i) => { const t = i / m; return [mix(.143, J[1], t * t * (3 - 2 * t)), mix(foot, ROD - .50, t)]; }), throat = arc(J[0], 0, PI, lod > 1 ? 14 : 8).map(([x, z]) => [x, ROD - .30 - z]);
  const dep = ([, z]) => { const t = clamp((z - foot) / (top - .06 - foot)); return mix(.140, .30, t * t * (3 - 2 * t)); }, ring = [...out, [J[1], ROD - .33], [J[1], top], [J[0], top], ...throat, [-J[0], top], [-J[1], top], [-J[1], ROD - .33], ...out.toReversed().map(([x, z]) => [-x, z])];
  g.mat(FORGED); g.at({X: [0, 1, 0], Y: [-1, 0, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: false}, () => slab(g, ring, p => -dep(p), dep, {...opt, e: lod > 1 ? .024 : .016, n: lod > 1 ? 3 : 1, step: lod > 1 ? .12 : .3}));
  // Two eyes, each with brasses in halves and a cap: Fig. 54.
  const pr = .168, pa = Math.asin(.006 / pr), H = .300;
  for (const q of [-1, 1]) {
    const x0 = q > 0 ? J[0] : -J[1], x1 = q > 0 ? J[1] : -J[0];
    g.at(place(0, 0, ROD), () => {
      g.mat(BRONZE); slab(g, [...poly([[H, -.006], [H, .180, .004], [-H, .180, .004], [-H, -.006]].map(([y, z, r]) => [y, z < 0 ? .006 : z, r]), k), ...arc(pr, PI - pa, pa, few)], x0, x1, {...opt, e: e * .6});
      slab(g, [...poly([[-H, -.006, .003], [-H, -.203, .004], [H, -.203, .004], [H, -.006, .003]], k), ...arc(pr, -pa, -PI + pa, few)], x0, x1, {...opt, e: e * .6});
      g.box([x0 + .006, -H + .005, -.007], [x1 - .006, -pr - .01, .007], {step: .5}); g.box([x0 + .006, pr + .01, -.007], [x1 - .006, H - .005, .007], {step: .5});
      g.mat(OIL); slab(g, poly([[H + .008, .182, .012], [H + .008, .335, .035], [.17, .365, .05], [-.17, .365, .05], [-H - .008, .335, .035], [-H - .008, .182, .012]], k), x0 - .004, x1 + .004, {...opt, e: e * 1.3});
      for (const y of [-.232, .232]) { const x = q * mid; g.mat(OIL); g.at(place(x, y, .345), () => { g.turn([[.080, 0], [.080, .012], [.05, .012]], few); g.at(place(0, 0, .010), () => nut(g, .069, .078, lod, {collar: false, bolt: .044, out: .022, turn: PI / 6})); }); }
      // Lubricator on the cap, over the middle of the brass.
      g.mat(BRONZE); g.at(place(q * mid, 0, .355), () => { g.box([-.055, -.075, 0], [.055, .075, .055], {bevel: .006}); if (lod > 1) { g.box([-.058, -.078, .055], [.058, .078, .063], {bevel: .003}); drum(g, .010, .063, .080, 10); } });
    });
  }
  // From a cup beside each eye the oil goes down the rod to the crank pin.
  for (const s of [-1, 1]) {
    const way = oilWay(s, J[1]); g.mat('store/copper-dull'); g.tube(lod > 1 ? eased(way) : way, .011, lod > 1 ? 8 : 5); g.mat(BRONZE);
    g.at(place(...way[0]), () => g.turn([[.012, -.015], [.016, 0], [.034, .022], [.036, .070], [.032, .070], [.030, .026], [0, .018]], lod > 1 ? 18 : 10));
    if (lod > 1) { g.at(place(...way.at(-1)), () => drum(g, .022, 0, .022, 6)); g.mat(OIL); for (const z of [1.25, 1.95, 2.65]) { const r = rodAt(z), o = r + OFF + .015; g.at(place(0, 0, z), () => g.turn([[r - .001, -.016], [r + .005, -.014], [r + .005, .014], [r - .001, .016]], 24)); g.box([-.022, s > 0 ? r : -o, z - .014], [.022, s > 0 ? o : -r, z + .014], {bevel: .003}); }
      { const [x, y, z] = way[4]; g.box([Math.min(s * (forkSide(z, J[1]) - .02), x + s * .016), y - .020, z - .013], [Math.max(s * (forkSide(z, J[1]) - .02), x + s * .016), y + .020, z + .013], {bevel: .003}); } for (const z of [ROD - .30, ROD - .12]) g.box([Math.min(s * (J[1] - .002), s * (J[1] + .036)), s * .245 - .018, z - .014], [Math.max(s * (J[1] - .002), s * (J[1] + .036)), s * .245 + .018, z + .014], {bevel: .003}); }
  }
}

// --- crosshead, piston rod and piston ----------------------------------------------------
function crosshead(g, type, bore, lod) {
  const S = SLIPPER[type], f = SLIPPER.face, k = lod > 1 ? 2 : 1, e = lod > 1 ? .018 : .014, few = lod > 1 ? 28 : 14;
  if (!lod) {
    g.mat(OIL); g.at(alongX(0, 0, 0), () => drum(g, .165, -.45, .45, 8)); g.mat(ROUGH); g.box([-.185, -.47, -.24], [.185, .47, .27], {step: 2}); for (const q of [-1, 1]) g.box([-S, q * .455, -.43], [S, q * f, .43], {step: 2});
    g.mat(OIL); drum(g, R.piston, .27, PISTON - .15, 8, {step: 2}); g.mat('machCast'); g.at(place(0, 0, PISTON), () => drum(g, bore / 2 - .012, -.14, .14, 24)); return;
  }
  const E = eyeEnd(type);
  g.mat(OIL); slab(g, poly([[.268, -.25, .05], [.268, .272, .05], [-.268, .272, .05], [-.268, -.25, .05]], lod > 1 ? 5 : 2), -.186, .186, {e, n: k, step: .2});
  for (const q of [-1, 1]) {
    g.at(alongX(0, 0, 0), () => g.turn(q > 0 ? [[.185, .184], [.178, .190], [.165, .197], [.165, .31], [.165, E + .002]] : [[.165, -E - .002], [.165, -.31], [.165, -.197], [.178, -.190], [.185, -.184]], few));
    // The plate that closes the eye, with its rim: Fig. 54.
    g.at(aim([q * (E + .006), 0, 0], [q, 0, 0]), () => { g.turn([[.200, 0], [.204, .004], [.204, .018], [.198, .024], [.188, .024], [.184, .018], [.05, .018], [.046, .012], [0, .012]], few); if (lod > 1) for (let i = 0; i < 6; i++) g.at(place(.12 * Math.cos(i / 6 * TAU), .12 * Math.sin(i / 6 * TAU), .018, i), () => nut(g, .014, .012, 1, {collar: false, bolt: 0})); }); // small screws
    // Arm and slipper. Its face is of white metal, held by a strip with screws.
    const ring = poly([[.269, -.17, 0], [.33, -.175, .05], [.456, -.33, .0], [.456, .33, .0], [.33, .175, .05], [.269, .17, 0]], k); g.mat(OIL);
    slab(g, q > 0 ? ring : ring.map(([y, z]) => [-y, z]).reverse(), -.165, .165, {e: .012, n: 1, step: .3});
    const plate = (a, b, o, m, bev) => { g.mat(m); const top = m === WHITE ? .39 : SLIPPER.half; /* the white metal ends .39 over the pin and so stays on the slide */ const outline = poly([[S - o, -SLIPPER.half + o, .03], [S - o, top, .03], [-S + o, top, .03], [-S + o, -SLIPPER.half + o, .03]], k); g.at({X: [0, 1, 0], Y: [-1, 0, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: false}, () => slab(g, outline, Math.min(q * a, q * b), Math.max(q * a, q * b), {e: bev, n: 1, step: lod > 1 ? .3 : .9, skip: m === WHITE ? q > 0 ? '-' : '+' : q > 0 ? '+' : '-'})); };
    plate(SLIPPER.back, .562, 0, OIL, .010); plate(.560, f, .010, WHITE, .006);
    // Ribs on the back of it, and the screws along both edges.
    g.mat('store/steel-forged'); for (const s of [-1, 1]) for (const z of [-.13, .13]) { const l = [[.17, .368], [S - .04, .445], [S - .04, .458], [.17, .458]].map(([x, y]) => [s * x, q * y]), up = v => l.map(([x, y]) => [x, y, v]), r = s * q > 0 ? 1 : -1, L = r > 0 ? l : [...l].reverse(); g.loft([z - .018, z + .018].map(v => L.map(([x, y]) => [x, y, v])), {closeU: true, creaseCol: [0, 1, 2, 3, 4]}); for (const v of [-1, 1]) { const c = L.map(([x, y]) => g.vertex([x, y, z + v * .018], [0, 0, v], [x, y])); if (v > 0) { g.tri(c[0], c[1], c[2]); g.tri(c[0], c[2], c[3]); } else { g.tri(c[0], c[2], c[1]); g.tri(c[0], c[3], c[2]); } } }
    g.mat(OIL); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = mix(-.36, .36, i / 5); g.at(aim([s * S, q * .512, z], [s, 0, 0]), () => lod > 1 ? nut(g, .021, .016, 1, {bolt: 0}) : g.turn([[.021, 0], [.018, .014], [0, .014]], 5)); }
    // Oil box over the slipper and its two pipes.
    g.mat(BRONZE); g.box([-.10, q * .468 - .045, .432], [.10, q * .468 + .045, .487], {bevel: .006}); if (lod > 1) { g.box([-.104, q * .468 - .049, .487], [.104, q * .468 + .049, .495], {bevel: .003}); g.mat('store/copper-dull'); for (const s of [-1, 1]) { g.mat('store/copper-dull'); pipe(g, [[s * .08, q * .435, .44], [s * .08, q * .40, .40], [s * .08, q * .40, .245]], .008, {seg: 8}); g.mat(BRONZE); g.at(place(s * .08, q * .40, .225), () => g.turn([[.017, 0], [.017, .052], [.013, .056], [.0085, .058]], 6)); } } // each ends in a union on the arm
  }
  // Collar and nut that hold the piston rod, which goes on through the stuffing box.
  g.mat(OIL); drum(g, .186, .268, .286, few, {edge: .003}); g.at(place(0, 0, .284), () => nut(g, .172, NUT - .284, lod, {collar: false, bolt: 0, out: 0, split: false}));
  g.turn([[R.piston + .012, NUT - .004], [R.piston, NUT + .012], ...Array.from({length: 7}, (_, i) => [R.piston, mix(NUT + .05, PISTON - .15, i / 6)])], n(R.piston, lod) * (lod > 1 ? 2 : 1));
  if (lod > 1) { g.at(aim([0, 0, -.25], [0, 0, -1]), () => { drum(g, .050, 0, .02, 20); g.at(place(0, 0, .018), () => { const l = Array.from({length: 13}, (_, i) => { const t = -.6 + i / 12 * (PI + 1.2); return [.032 * Math.cos(t), 0, .032 * Math.sin(t) + .034]; }); g.tube(l, .009, 8); }); }); } // the eye under it, by which it is lifted: Fig. 54
  const r = bore / 2 - .012; g.mat('machCast'); g.turn([[R.piston, PISTON - .15], [.30, PISTON - .15], [r * .8, PISTON - .13], [r, PISTON - .13], [r, PISTON + .13], [r * .8, PISTON + .13], [.30, PISTON + .15], [0, PISTON + .15]], 40);
}

const LOD = {near: 2, plain: 1, far: 0}, mirrored = h => place(0, 0, 0, 0, {mirror: h < 0});
// One crank with all it drives, on the middle of the shaft.
export function crankLine(g, p) {
  const {side, cyl, form} = p.with, lod = LOD[form] ?? 1, M = mirrored(hand(side)), c = CYL[cyl], a = c.turn, [, py, pz] = crank(a), zc = crossAt(a)[2], s = Math.sin(a), t = Math.cos(a), Z = unit([0, -py, zc - pz]), X = [1, 0, 0];
  g.step = lod ? .5 : 2;
  p.move('shaft', () => g.at(M, () => g.at({X, Y: [0, t, -s], Z: [0, s, t], o: [0, 0, 0], flip: false}, () => cranks(g, c.type, lod))));
  p.move('rod', () => g.at(M, () => g.at({X, Y: cross(Z, X), Z, o: [0, py, pz], flip: false}, () => rod(g, c.type, lod))));
  p.move('head', () => g.at(M, () => g.at(place(0, 0, zc), () => crosshead(g, c.type, c.bore, lod))));
}

// --- the shaft between the cranks ---------------------------------------------------------
function flanges(g, lod) {
  const {half, r, bolts} = COUPLING, s = R.shaft, on = .465, N = 10; g.mat(OIL);
  if (!lod) { g.turn([[s, -half], [r, -half], [r, half], [s, half]], 14); return; }
  g.turn([[s, -half - .05], [s + .012, -half - .012], [s + .045, -half], [r - .010, -half], [r, -half + .010], [r, -.006], [r - .006, -.0015], [r - .006, .0015], [r, .006], [r, half - .010], [r - .010, half], [s + .045, half], [s + .012, half + .012], [s, half + .05]], n(r, lod));
  for (const k of [0, 1]) g.at(place(0, 0, k ? -half : half, 0, {tilt: k * PI}), () => { for (let i = 0; i < N; i++) { const t = (i + .5) / N * TAU; g.at(place(on * Math.cos(t), on * Math.sin(t), 0, t), () => k ? g.turn(lod > 1 ? [[.066, 0], [.066, bolts * .7], [.055, bolts], [0, bolts]] : [[.066, 0], [.066, bolts], [0, bolts]], lod > 1 ? 16 : 8) : nut(g, .066, bolts * .8, lod, {collar: false, bolt: .044, out: bolts * .2, split: false})); } });
}
export function shaftLine(g, p) {
  const lod = LOD[p.with.form] ?? 1, h = hand(p.with.side); g.step = lod ? .5 : 2;
  p.move('shaft', () => g.at(mirrored(h), () => {
    const free = []; let from = END.aft, face = 0;
    for (const c of CYL) { const w = WEB[c.type][1]; free.push([from, c.u - w, face, 1]); from = c.u + w; face = 1; } free.push([from, END.fore, 1, 0]);
    g.mat(OIL);
    for (const [a, b, l, r] of free) { const s = R.shaft, e = .014, k = Math.max(2, Math.ceil((b - a) / (lod ? .6 : 2))), body = Array.from({length: k + 1}, (_, i) => [s, mix(a + (l ? e : 0), b - (r ? e : 0), i / k)]);
      g.at(alongX(0, 0, 0), () => g.turn([...(l && lod ? [[s + .016, a], [s + .005, a + .004]] : []), ...body, ...(r && lod ? [[s + .005, b - .004], [s + .016, b]] : []), ...(r ? [] : [[s - .012, b + .012], [R.bore, b + .012], [R.bore, b - .25], [0, b - .25]])], lod > 1 ? 48 : lod ? 24 : 12)); }
    for (const u of COUPLINGS) g.at(alongX(u, 0, 0), () => flanges(g, lod));
    g.at(place(WHEEL.u, 0, 0), () => turningWheel(g, lod));
  }));
}

// --- the turning wheel ----------------------------------------------------------------------
// Fig. 54: cast in four segments (joints seen at 51 and 142 degrees), bolted together by flanges
// along the radius, with two openings in each, a rim and a lip round the bore. It is held between the last coupling.
// The teeth from some way off: the same outline at the same place, but each tooth one straight piece.
function plainTeeth(g, gear) {
  const [l, i] = gear.meshes('wheel')[0], W = l.wheel[i], b = l.width, ring = gear.outline(l, i, {points: 2}).ring.filter((p, k) => k % 5 < 4), low = Math.min(...ring.map(p => p[0])) - .05, N = ring.length;
  const at = (r, a, z) => { const t = a - z * Math.tan(W.helix ?? 0) / W.r; return [r * Math.cos(t), r * Math.sin(t), z]; };
  g.at(gear.frameOf(l, i), () => {
    g.loft([-b / 2, b / 2].map(z => ring.map(([r, a]) => at(r, a, z))), {closeU: true, creaseCol: ring.map((p, k) => k)});
    for (const s of [-1, 1]) { const v = ring.map(([r, a]) => [r, low].map(q => { const p = at(q, a, s * b / 2); return g.vertex(p, [0, 0, s], [p[0], p[1]]); })); for (let k = 0; k < N; k++) { const [p, c] = v[k], [r, d] = v[(k + 1) % N]; if (s > 0) { g.tri(c, p, r); g.tri(c, r, d); } else { g.tri(c, r, p); g.tri(c, d, r); } } }
  });
}
export function turningWheel(g, lod) {
  const {teeth, module: m} = WHEEL, gear = turningGear(), root = teeth * m / 2 - 1.157 * m, rim = .10, ri = root - rim, half = .11, web = .038, few = lod > 1 ? 96 : lod ? 48 : 20;
  g.mat(OIL); if (lod === 1) plainTeeth(g, gear); else gear.teeth(g, 'wheel', {far: !lod, rim: .05, points: 2});
  g.mat(CAST);
  // Openings as the photograph has them, unrolled on the circle of its teeth: from .84 to 1.27, 29
  // degrees wide at the rim and less below, two to a segment at 22 degrees from its middle.
  const mid = i => (90 + (i % 2 ? 22 : -22) + (i >> 1) * 90) * D, holes = Array.from({length: 8}, (_, i) => { const t = mid(i), w = 14.5 * D, v = 11.5 * D, a = .84, b = 1.255, c = lod > 1 ? 5 : 2, at = (r, x, e) => [r * Math.cos(t + x), r * Math.sin(t + x), e]; return lod ? poly([at(a, -v, .13), at(b, -w, .10), at(b + .015, 0, .4), at(b, w, .10), at(a, v, .13)], c) : [at(a, -v), at(b, -w), at(b, w), at(a, v)].map(p => p.slice(0, 2)); });
  g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: false}, () => {
    const outer = circle(ri + .01, few), hub = circle(.60, lod ? 36 : 14);
    for (const way of [-1, 1]) {
      if (!lod) { sheet(g, outer, {holes: [hub, ...holes], lift: q => [way * web, ...q], normal: () => [way, 0, 0], step: 2, uv: q => q, flip: way < 0}); continue; }
      holes.forEach((h, i) => { const a = (i % 2 ? 90 : 45) + (i >> 1) * 90, m = lod > 1 ? 8 : 4; star(g, [...arc(ri + .01, a * D, (a + 45) * D, m), ...arc(.60, (a + 45) * D, a * D, m)], h, [1.05 * Math.cos(mid(i)), 1.05 * Math.sin(mid(i))], q => [way * web, ...q], () => [way, 0, 0], way < 0, 1); });
    }
    // The openings have a raised, rounded lip.
    if (lod) for (const h of holes) { const o = inset(h, -.030), row = (l, x) => l.map(q => [x, ...q]), all = lod > 1 ? [row(o, web - .001), row(inset(h, -.022), web + .014), row(h, web + .010), row(h, -web - .010), row(inset(h, -.022), -web - .014), row(o, -web + .001)] : [row(o, web), row(h, web + .012), row(h, -web - .012), row(o, -web)]; g.loft(all, {closeU: true, creaseRow: lod > 1 ? [] : [1, 2]}); }
  });
  g.at(alongX(0, 0, 0), () => {
    // Rim, open toward the middle; lip round the bore; flanges of the shaft with their bolts.
    g.turn(lod ? [[ri + .06, half + .008], [ri + .010, half + .006], [ri, half - .004], [ri + .004, web + .05], [ri - .03, web]] : [[ri, half], [ri, 0]], few);
    g.turn(lod ? [[ri - .03, -web], [ri + .004, -web - .05], [ri, -half + .004], [ri + .010, -half - .006], [ri + .06, -half - .008]] : [[ri, 0], [ri, -half]], few);
    g.turn([[.60, -.085], [.70, -.085], [.712, -.075], [.716, -web], [.716, web], [.712, .075], [.70, .085], [.60, .085]], few);
    g.mat(OIL); g.turn([[R.shaft, -.19], [R.shaft + .012, -.142], [R.shaft + .04, -.13], [.595, -.13], [.605, -.12], [.605, .12], [.595, .13], [R.shaft + .04, .13], [R.shaft + .012, .142], [R.shaft, .19]], few);
    if (lod) for (const k of [0, 1]) g.at(place(0, 0, k ? -.13 : .13, 0, {tilt: k * PI}), () => { for (let i = 0; i < 12; i++) { const t = (i + .5) / 12 * TAU; g.at(place(.49 * Math.cos(t), .49 * Math.sin(t), 0, t), () => nut(g, .062, .040, lod, {collar: false, bolt: .041, out: .010, split: false})); } });
  });
  // Joints of the segments: two flanges face to face, bright where they were planed.
  for (let k = 0; k < 4; k++) g.at({X: [1, 0, 0], ...(t => ({Y: [0, Math.cos(t), Math.sin(t)], Z: [0, -Math.sin(t), Math.cos(t)]}))((45 + k * 90) * D), o: [0, 0, 0], flip: false}, () => {
    g.mat(CAST); if (!lod) { g.box([-.10, .70, -.05], [.10, ri + .01, .05], {step: 2}); return; }
    for (const s of [-1, 1]) { const z = [s * .0015, s * .048].sort((a, b) => a - b); g.box([-.10, .705, z[0]], [.10, ri + .005, z[1]], {bevel: .006}); }
    g.mat(OIL); for (const y of [.82, 1.0, 1.18]) for (const x of [-.070, .070]) for (const s of [-1, 1]) g.at(aim([x, y, s * .048], [0, 0, s]), () => nut(g, .027, .024, 1, {collar: false, bolt: lod > 1 ? .016 : 0, out: .010}));
  });
}

// --- what drives it: a small engine, a worm, an upright shaft and a second worm --------------
// Fig. 54 and Plate VII. Its crankshaft lies across the ship; the worm in its middle turns a wheel
// that lies flat on the upright shaft, and that has the worm for the great wheel below.
export const TURNER = {u: -9.25, w: 1.70 /* WHEEL.stands */, z: 4.895, teeth: 48, module: .02, worm: .07, lean: 16 * D, throw: .085, rod: .40, at: .41};
export const turningEngine = () => works({
  driver: {part: 'crank', unit: 'turns', from: 0, to: 48},
  parts: {crank: {turn: [0, 1, 0], at: [TURNER.u, TURNER.w, TURNER.z]}, upright: {turn: [0, 0, 1], at: [WHEEL.u, TURNER.w, TURNER.z]}},
  links: [{worm: ['crank', 'upright'], teeth: TURNER.teeth, module: TURNER.module, radius: TURNER.worm, width: .13, name: 'worm of the turning engine'}]});
// u, w and z of the ship's keel line. It is bolted to the aft leg of the after LP column, which
// rakes as the engine leans. `half`: half width of that column at a height, from columns.mjs,
// handed in because the two files would else wait for one another.
export function turner(g, half) {
  const leg = z => CYL[0].u - half(z);
  const {u, w, z, module: m, teeth, lean, at, rod: L} = TURNER, up = WHEEL.u, clear = w - WHEEL.teeth * WHEEL.module / 2 - WHEEL.worm, gear = turningEngine(), R0 = teeth * m / 2; g.step = .4;
  // The great worm, free of the wheel at sea.
  g.mat(OIL); g.at(place(up, clear, ZS), () => turningGear().teeth(g, 'worm', {long: .44, segments: 40}));
  g.at(place(up, w, 0), () => {
    drum(g, .056, 2.30, 5.04, 24, {edge: .004}); g.turn([[.058, 3.40], [.125, 3.405], [.130, 3.412], [.130, 3.445], [.125, 3.452], [.058, 3.455]], 32); g.turn([[.058, 3.92], [.125, 3.925], [.130, 3.932], [.130, 3.965], [.125, 3.972], [.058, 3.975]], 32);
    // Coupling, by which the worm is thrown out of gear.
    g.turn([[.057, 4.325], [.085, 4.33], [.088, 4.38], [.150, 4.39], [.155, 4.396], [.155, 4.446], [.150, 4.4485], [.150, 4.4515], [.155, 4.454], [.155, 4.504], [.150, 4.51], [.088, 4.52], [.085, 4.595], [.057, 4.60]], 40);
    for (const k of [0, 1]) g.at(place(0, 0, k ? 4.39 : 4.51, 0, {tilt: k * PI}), () => { for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; g.at(place(.118 * Math.cos(t), .118 * Math.sin(t), 0, t), () => nut(g, .020, .018, 1, {collar: false, bolt: .012, out: .006})); } });
  });
  // Footstep on the tank top; bearing over the coupling, on a bracket from the column.
  g.mat(CAST); g.at(place(up, w, 0), () => { g.turn([[.24, 1.907], [.24, 1.94], [.21, 1.955], [.13, 2.10], [.12, 2.30], [.135, 2.32], [.135, 2.60], [.125, 2.62], [.060, 2.62]], 40); for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; g.at(place(.205 * Math.cos(t), .205 * Math.sin(t), 1.95, t), () => nut(g, .022, .022, 1, {bolt: .013, out: .008})); } });
  for (const [z0, z1] of [[4.17, 4.31], [4.65, 4.79]]) {
    const zm = (z0 + z1) / 2, f = leg(zm), rake = Math.atan2(leg(zm + .08) - leg(zm - .08), .16); g.mat(CAST); g.at(place(up, w, 0), () => g.turn([[.060, z0], [.105, z0], [.112, z0 + .007], [.112, z1 - .007], [.105, z1], [.060, z1]], 32));
    for (const s of [-1, 1]) g.box([up + .06, w + s * .085 - .016, z0 + .02], [f - .012, w + s * .085 + .016, z1 - .02], {bevel: .005}); g.box([up + .08, w - .10, zm - .014], [f - .012, w + .10, zm + .014], {bevel: .004});
    g.at({X: [Math.cos(rake), 0, -Math.sin(rake)], Y: [0, 1, 0], Z: [Math.sin(rake), 0, Math.cos(rake)], o: [f, w, zm], flip: false}, () => { g.box([-.034, -.20, -.085], [.006, .20, .085], {bevel: .008}); g.mat(OIL); for (const y of [-.155, .155]) for (const v of [-.045, .045]) g.at(aim([-.034, y, v], [-1, 0, 0]), () => nut(g, .022, .020, 1, {bolt: .013, out: .008})); });
    g.mat(BRONZE); g.at(place(up, w, 0), () => g.turn([[.057, z1 - .001], [.082, z1], [.082, z1 + .010], [.057, z1 + .012]], 28));
  }
  // The worm wheel: bright teeth on a cast wheel of six arms.
  g.mat(BRONZE); gear.teeth(g, 'upright', {rim: .022, points: 3}); g.mat(CAST);
  g.at(place(up, w, z), () => {
    g.turn([[.057, -.075], [.088, -.075], [.094, -.068], [.094, .068], [.088, .075], [.057, .075]], 32); const ri = R0 - .047; g.turn([[ri, .062], [ri - .024, .055], [ri - .028, .02], [ri - .028, -.02], [ri - .024, -.055], [ri, -.062]], 72);
    for (let i = 0; i < 6; i++) g.at(place(0, 0, 0, (i + .5) / 6 * TAU), () => slab(g, [[.010, -.045], [.010, -.012], [.030, -.012], [.030, .012], [.010, .012], [.010, .045], [-.010, .045], [-.010, .012], [-.030, .012], [-.030, -.012], [-.010, -.012], [-.010, -.045]], .092, ri - .026, {skip: '+-'}));
    g.mat(OIL); g.at(place(0, 0, .14), () => nut(g, .066, .05, 1, {collar: true, bolt: .036, out: .02}));
  });
  g.mat(OIL); gear.teeth(g, 'crank', {long: .24, segments: 28});
  // The engine leans with the column: x from the crankshaft toward it, y across, z up.
  const c = Math.cos(lean), s = Math.sin(lean), stand = .24 * c;
  g.at({X: [c, 0, -s], Y: [0, 1, 0], Z: [s, 0, c], o: [u, w, z], flip: false}, () => {
    g.mat(OIL); g.at(alongY(0, 0, 0), () => { for (const [a, b] of [[-.80, -.47], [-.35, .35], [.47, .80]]) drum(g, .036, a, b, 20, {edge: .003}); });
    // Frame: a plate on the column with a window in it, bearings, guides and the cylinders above.
    g.mat(PAINT); const plate = poly([[-.62, -.20, .05], [.62, -.20, .05], [.62, .98, .02], [-.62, .98, .02]], 4), win = poly([[-.19, .30, .08], [.19, .30, .08], [.19, .74, .08], [-.19, .74, .08]], 5), eye = poly([[-.15, -.10, .06], [.15, -.10, .06], [.15, .13, .06], [-.15, .13, .06]], 4);
    slab(g, plate, stand - .045, stand - .004, {e: .008, n: 2, low: [win, eye], step: .3, skip: '+'});
    for (const h of [win, eye]) { const lip = [[inset(h, -.03), .046], [inset(h, -.024), .058], [inset(h, -.008), .060], [h, .052], [h, -.05]].map(([l, d]) => l.map(q => [stand - d, ...q])); g.loft(lip, {closeU: true, flip: true}); }
    for (const y of [-.70, -.22, .22, .70]) { // bearings, their caps toward the eye
      g.mat(PAINT); g.box([-.01, y - .055, -.075], [stand - .02, y + .055, .075], {bevel: .008}); g.mat(BRONZE); g.box([-.012, y - .058, -.052], [.0, y + .058, .052], {bevel: .002}); g.mat(PAINT); g.box([-.075, y - .052, -.075], [-.012, y + .052, .075], {bevel: .012}); g.mat(OIL); for (const v of [-.056, .056]) g.at(aim([-.075, y, v], [-1, 0, 0]), () => nut(g, .016, .014, 1, {bolt: .010, out: .006}));
    }
    // Cylinders: one casting, two barrels with a valve chest at either end, stiffened between.
    g.mat(PAINT); slab(g, poly([[-.875, .985, .03], [-.60, .985, .02], [.60, .985, .02], [.875, .985, .03], [.875, 1.36, .05], [-.875, 1.36, .05]], 4), -.10, stand - .01, {e: .035, n: 3, step: .4});
    for (const y of [-at, at]) g.at(place(0, y, 0), () => g.turn([[.170, .985], [.186, .988], [.190, 1.0], [.190, 1.03], [.178, 1.045], [.178, 1.325], [.200, 1.345], [.200, 1.372], [.196, 1.375]], 40));
    for (const s of [-1, 1]) { g.box([-.150, s * .735 - .105, 1.03], [-.09, s * .735 + .105, 1.32], {bevel: .012}); g.mat(OIL); for (const y of [-.085, .085]) for (const v of [1.055, 1.175, 1.295]) g.at(aim([-.150, s * .735 + y, v], [-1, 0, 0]), () => nut(g, .013, .012, 1, {collar: false, bolt: .007, out: .005})); g.mat(PAINT); }
    g.box([-.215, -.64, .955], [stand - .005, .64, .985], {bevel: .006}); g.at(place(0, 0, 0), () => { for (const y of [-at, at]) { g.at(place(0, y, 1.375), () => { g.turn([[.200, 0], [.200, .026], [.194, .032], [.12, .038], [.10, .052], [0, .056]], 40); for (let i = 0; i < 10; i++) { const t = (i + .5) / 10 * TAU; g.at(place(.172 * Math.cos(t), .172 * Math.sin(t), .032, t), () => nut(g, .014, .013, 1, {collar: false, bolt: .008, out: .005})); } }); } });
    for (const q of [-1, 1]) { const y = q * at, a = q > 0 ? 40 * D : 130 * D, px = -TURNER.throw * Math.sin(a), pz = TURNER.throw * Math.cos(a), hz = pz + Math.sqrt(L * L - px * px);
      g.mat(OIL); for (const v of [-1, 1]) g.at({X: [0, 1, 0], Y: [-Math.cos(a), 0, -Math.sin(a)], Z: [-Math.sin(a), 0, Math.cos(a)], o: [0, y, 0], flip: false}, () => slab(g, poly([[.058, -.058, .045], [.058, .085 + .048, .045], [-.058, .085 + .048, .045], [-.058, -.058, .045]], 4), Math.min(v * .032, v * .062), Math.max(v * .032, v * .062), {e: .004, n: 1, step: 1}));
      g.at(alongY(px, y, pz), () => drum(g, .030, -.034, .034, 20));
      const dir = unit([-px, 0, hz - pz]), F = {X: [dir[2], 0, -dir[0]], Y: [0, 1, 0], Z: dir, o: [px, y, pz], flip: false};
      g.at(F, () => { g.mat(BRONZE); g.at(alongY(0, 0, 0), () => g.turn([[.031, -.030], [.050, -.030], [.053, -.027], [.053, .027], [.050, .030], [.031, .030]], 24)); g.mat(OIL); for (const v of [-.062, .062]) bar(g, [v, 0, -.055], [v, 0, .075], .010, 10); g.box([-.078, -.030, .052], [.078, .030, .072], {bevel: .004}); g.box([-.078, -.026, -.068], [.078, .026, -.048], {bevel: .004});
        g.turn([[.032, .07], [.020, .11], [.017, .20], [.016, L - .13]], 18); /* forked top */ slab(g, poly([[-.052, L - .035, 0], [-.052, L - .075, .01], [-.014, L - .145, .02], [.014, L - .145, .02], [.052, L - .075, .01], [.052, L - .035, 0], [.030, L - .035, 0], [.030, L - .070, .02], [-.030, L - .070, .02], [-.030, L - .035, 0]], 2), -.016, .016, {e: .003, n: 1, step: 1}); for (const v of [-1, 1]) g.box([-.030, v * .034 - .008, L - .06], [.030, v * .034 + .008, L + .030], {bevel: .006}); });
      g.box([-.045, y - .045, hz - .06], [.045, y + .045, hz - .045], {bevel: .003});
      g.at(place(0, y, hz), () => { g.at(alongY(0, 0, 0), () => drum(g, .018, -.060, .060, 16)); g.box([-.032, -.024, -.030], [.032, .024, .040], {bevel: .006}); g.mat(BRONZE); g.box([.030, -.075, -.055], [.058, .075, .055], {bevel: .004}); g.mat(OIL); drum(g, .021, .035, .975 - hz, 18); }); // crosshead, its shoe, piston rod
      g.mat(PAINT); g.box([.058, y - .085, .24], [stand - .03, y + .085, .80], {bevel: .008}); g.mat(BRONZE); g.at(place(0, y, .905), () => { g.turn([[.024, 0], [.050, 0], [.054, .006], [.054, .050]], 24); });
      // Eccentric with its strap, rod and valve spindle, outside.
      const ye = q * .60, ez = -.034; g.mat(OIL); g.at(alongY(-.012, ye, ez), () => drum(g, .070, -.018, .018, 28)); g.mat(BRONZE); g.at(alongY(-.012, ye, ez), () => g.turn([[.071, -.022], [.090, -.022], [.093, -.019], [.093, .019], [.090, .022], [.071, .022]], 32)); g.mat(OIL); g.box([-.036, ye - .014, .052], [.012, ye + .014, .072], {bevel: .003}); bar(g, [-.012, ye, .07], [-.012, ye, .56], .013, 12); g.box([-.030, ye - .024, .55], [.006, ye + .024, .62], {bevel: .005}); bar(g, [-.012, ye, .62], [-.012, ye, .975], .014, 12);
    }
  });
}
const alongY = (x, y, z) => ({X: [0, 0, 1], Y: [1, 0, 0], Z: [0, 1, 0], o: [x, y, z], flip: false});
