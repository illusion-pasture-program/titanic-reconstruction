// Turned and cast work shared by the instruments of the bridge. Metres.
import {place, add, sub, mul, unit, cross, len, mix} from '../core.mjs';
import {aim, PI, TAU} from '../rooms/machinery-kit.mjs';
export {place, add, sub, mul, unit, cross, len, mix, aim, PI, TAU};

export const BRASS = 'store/brass-polished', SATIN = 'store/brass-satin', GUN = 'store/gunmetal', STEEL = 'store/steel-turned', COPPER = 'store/copper-dull', NUT = 'store/steel-nut', IRON = 'store/iron-japanned', TEAK = 'store/teak', INK = 'store/ink-black', DIAL = 'store/enamelled-iron';

// Turned work on an axis from `o` towards `dir`: [[radius, along], ...].
export const lathe = (g, o, dir, profile, n = 20) => g.at(aim(o, dir), () => g.turn(profile, n));
// A solid rod with its edges broken, from a to b along the axis.
export const rod = (g, o, dir, r, a, b, n = 14, e = Math.min(.002, r / 4)) => lathe(g, o, dir, [[0, a], [r - e, a], [r, a + e], [r, b - e], [r - e, b], [0, b]], n);
// A ring or bush: open in the middle, so that a shaft can go through.
export const bush = (g, o, dir, r0, r1, a, b, n = 20, e = Math.min(.002, (r1 - r0) / 4)) => lathe(g, o, dir, [[r0, b], [r0, a], [r1 - e, a], [r1, a + e], [r1, b - e], [r1 - e, b], [r0, b]], n);
// Turned work of which a part is cut away: from a0 to a1 round local z. `closed` outline.
export function part(g, m, outline, n, a0 = 0, a1 = TAU) {
  const whole = Math.abs(a1 - a0 - TAU) < 1e-6, N = Math.max(3, Math.round(n * (a1 - a0) / TAU)), ring = [...outline, outline[0]], L = outline.length;
  // A hard edge only where the outline turns by more than 35 degrees, as in turn(): with one at every point a round pedestal was shaded in bands.
  const dir = i => { const a = outline[(i + L) % L], b = outline[(i + 1) % L]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }, sharp = i => { const d = dir(i) - dir(i - 1); return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > 35 * Math.PI / 180; }, crease = [...outline.keys()].filter(i => !i || sharp(i)).concat(L);
  g.at(m, () => {
    const at = t => ring.map(([r, z]) => [r * Math.cos(t), r * Math.sin(t), z]), rows = Array.from({length: N + 1}, (_, i) => at(mix(a0, a1, i / N)));
    g.loft(rows, {creaseCol: crease, flip: area(outline) < 0 ? false : true});
    if (!whole) for (const [t, flip] of [[a0, false], [a1, true]]) { const c = Math.cos(t), s = Math.sin(t), o = area(outline) > 0 ? outline : [...outline].reverse(); g.fill(o, ([r, z]) => [r * c, r * s, z], {step: 9, flip: !flip ? false : true}); }
  });
}
const area = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
// Hexagon head or nut with its washer.
export const nut = (g, o, dir, r = .007, h = .007, mat = NUT) => { g.mat(mat); lathe(g, o, dir, [[r * 1.35, -.001], [r * 1.35, h * .18], [r, h * .18], [r, h * .9], [r * .85, h], [r * .5, h], [r * .5, h * 1.35], [0, h * 1.35]], 6); };
export const ringOf = (n, r, from = 0) => Array.from({length: n}, (_, i) => { const t = from + i / n * TAU; return [r * Math.cos(t), r * Math.sin(t)]; });
// A pipe with round bends through its corners.
export function pipe(g, pts, r, {bend = 3.5 * r, n = 10, caps = false} = {}) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = sub(pts[i - 1], p), b = sub(pts[i + 1], p), d = Math.min(bend, len(a) * .48, len(b) * .48), A = add(p, mul(unit(a), d)), B = add(p, mul(unit(b), d));
    for (let k = 0; k <= 6; k++) { const t = k / 6; out.push([0, 1, 2].map(q => (1 - t) ** 2 * A[q] + 2 * t * (1 - t) * p[q] + t * t * B[q])); }
  }
  out.push(pts.at(-1)); g.tube(out, r, n, {caps});
}
// A smooth line through points, k steps between each two.
export const curve = (pts, k = 4) => pts.flatMap((q, i) => { if (i === pts.length - 1) return [q]; const a = pts[Math.max(0, i - 1)], b = pts[i + 1], c = pts[Math.min(pts.length - 1, i + 2)]; return Array.from({length: k}, (_, j) => { const t = j / k; return q.map((v, m) => .5 * (2 * v + (b[m] - a[m]) * t + (2 * a[m] - 5 * v + 4 * b[m] - c[m]) * t * t + (3 * v - a[m] - 3 * b[m] + c[m]) * t ** 3)); }); });
// Union nut and collar where a small pipe ends in a fitting.
export const union = (g, o, dir, r) => { g.mat(BRASS); lathe(g, o, dir, [[r, -r * 1.2], [r * 1.9, -r * 1.2], [r * 1.9, r * 1.1], [r * 1.35, r * 1.4], [r, r * 1.4]], 6); };
// A small hand wheel of five arms on its spindle.
export function handwheel(g, o, dir, R, {n = 22, rim = R * .11, mat = BRASS} = {}) {
  g.mat(mat); g.at(aim(o, dir), () => { g.tube([...ringOf(n, R), ringOf(n, R)[0], ringOf(n, R)[1]].map(([x, y]) => [x, y, 0]), rim, 7); for (const [x, y] of ringOf(5, 1)) g.tube([[x * R * .15, y * R * .15, 0], [x * R * .97, y * R * .97, 0]], rim * .7, 6); g.turn([[0, -R * .16], [R * .24, -R * .16], [R * .24, R * .14], [R * .1, R * .2], [0, R * .2]], 12); });
}
