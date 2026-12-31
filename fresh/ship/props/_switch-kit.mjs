// Pieces that the feeder board, the dynamo pillars and the emergency board share.
// x out of the face, y to the right of whoever faces it, z up; metres.
import {place, mix, unit, sub, cross} from '../core.mjs';

export const PI = Math.PI, TAU = 2 * PI, DEG = PI / 180;
export const M = {slate: 'store/slate-black', iron: 'store/iron-japanned', cast: 'store/black-paint-cast', brass: 'store/brass-satin', bright: 'store/brass-polished', copper: 'store/copper-dull', china: 'store/porcelain', paper: 'store/paper-white', ink: 'store/ink-black', steel: 'store/steel-turned', forged: 'store/steel-forged', wood: 'store/teak', rubber: 'store/rubber-black', grey: 'store/enamelled-iron',
  sheet: 'store/steel-sheet', shell: 'store/iron-cast', casing: 'store/iron-scale',dull: 'store/grey-paint'}; // bare metal and grey as H1535 shows it; which metal is inferred
// How finely each form is cut.
export const FORM = {near: {round: 20, small: 8, wire: 7, bolts: true, bevel: .002, near: true}, plain: {round: 12, small: 6, wire: 5, bolts: false, bevel: 0}, far: {round: 8, small: 5, wire: 4, bolts: false, bevel: 0, far: true}};
export const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => mix(a, b, i / n));
export const outX = (x, y, z) => place(x, y, z, 0, {tilt: PI / 2});                                 // what is turned lies along +x
export const outY = (x, y, z) => ({X: [0, 0, 1], Y: [1, 0, 0], Z: [0, 1, 0], o: [x, y, z], flip: false}); // and along +y
export const along = (o, to) => { const Z = unit(sub(to, o)), X = unit(cross(Math.abs(Z[2]) > .9 ? [1, 0, 0] : [0, 0, 1], Z)); return {X, Y: cross(Z, X), Z, o, flip: false}; };

// Bolt head or acorn nut standing on a face.
export const stud = (g, o, r, h, seg = 6) => g.at(outX(...o), () => g.turn([[r, 0], [r, h * .55], [r * .7, h * .9], [.0003, h]], seg));
// A pin through both sides of a joint: axis along y.
export const pin = (g, x, y0, y1, z, r, seg) => g.at(outY(x, y0, z), () => g.turn([[.0003, 0], [r, 0], [r, y1 - y0], [.0003, y1 - y0]], seg));
// Eye round a pin along y, wide from y0 to y1.
export const eye = (g, x, y0, y1, z, r, R, seg) => g.at(outY(x, y0, z), () => g.turn([[r, 0], [R, 0], [R, y1 - y0], [r, y1 - y0], [r, 0]], seg));
// Handle of turned wood from `a` to `b`, on its iron.
export function grip(g, a, b, r, seg) { const l = Math.hypot(...sub(b, a)); g.at(along(a, b), () => g.turn([[r * .55, 0], [r * .75, l * .04], [r * .7, l * .1], [r, l * .5], [r * .95, l * .8], [r * .6, l * .97], [.0003, l]], seg)); }
// Flat iron from pin to pin, lying in the plane of x and z.
export function flat(g, a, b, wide, y0, y1) { const d = unit([b[0] - a[0], 0, b[2] - a[2]]), n = [-d[2] * wide / 2, 0, d[0] * wide / 2], q = [[a, 1], [a, -1], [b, -1], [b, 1]].map(([p, s]) => [p[0] + s * n[0], p[2] + s * n[2]]); g.loft([y0, y1].map(y => q.map(([x, z]) => [x, y, z])), {closeU: true, creaseCol: [0, 1, 2, 3]}); g.fill(q, ([x, z]) => [x, y1, z], {step: 1, flip: true}); g.fill(q, ([x, z]) => [x, y0, z], {step: 1}); }
// Half-round strip round a plate whose corners are rounded, on the face x.
export function strip(g, x, y0, z0, y1, z1, R, r, F) {
  const n = F.near ? 5 : 2, path = [[y1 - R, z0 + R, -90], [y1 - R, z1 - R, 0], [y0 + R, z1 - R, 90], [y0 + R, z0 + R, 180]].flatMap(([y, z, a]) => range(a, a + 90, n).map(q => [y + R * Math.cos(q * DEG), z + R * Math.sin(q * DEG)])), c = [(y0 + y1) / 2, (z0 + z1) / 2];
  const rows = (F.near ? [[1, 0], [.7, .7], [0, 1], [-.7, .7], [-1, 0]] : [[1, 0], [0, 1], [-1, 0]]).map(([a, h]) => path.map(([y, z], i) => { const p = path[(i + path.length - 1) % path.length], q = path[(i + 1) % path.length], t = unit([q[0] - p[0], q[1] - p[1], 0]); return [x + h * r, y + t[1] * a * r, z - t[0] * a * r]; }));
  void c; g.loft(rows, {closeU: true, flip: false});
}
// Round instrument in a drum that stands out by `deep`: white face with a scale over a
// sector, dark below. Its needle turns about [deep - .012, y, z] and is drawn by the caller.
export function instrument(g, F, y, z, R, deep, marks = 12, swing = 45) {
  g.mat(M.iron); g.at(outX(0, y, z), () => g.turn(F.far ? [[R, 0], [R, deep]] : [[R * 1.12, 0], [R * 1.12, .012], [R, .016], [R, deep - .018]], F.round));
  if (!F.far) { g.mat(M.bright); g.at(outX(0, y, z), () => g.turn([[R, deep - .02], [R * 1.05, deep - .018], [R * 1.05, deep - .002], [R * 1.03, deep], [R * .94, deep], [R * .92, deep - .003], [R * .92, deep - .018]], F.round)); }
  g.mat(M.paper); g.at(outX(deep - (F.far ? 0 : .018), y, z), () => g.turn([[R * .94, 0], [.0003, 0]], F.round));
  if (F.far) return;
  // A grey plate covers all but a crescent: its upper edge rises in the middle over the pivot.
  { const n = F.near ? 12 : 6; g.mat(M.dull); g.fill([...range(176, 364, n).map(a => [y + R * .92 * Math.cos(a * DEG), z + R * .92 * Math.sin(a * DEG)]), ...range(62, -62, n).map(a => [y + R * .60 * Math.sin(a * DEG), z - R * .32 + R * .60 * Math.cos(a * DEG)])], ([a, b]) => [deep - .0165, a, b], {step: 1}); }
  g.mat(M.ink); const at = (a, r) => [deep - .0168, y + r * Math.sin(a * DEG), z - R * .32 + r * Math.cos(a * DEG)];
  for (let i = 0; i <= (F.near ? marks : marks / 2); i++) { const a = mix(-swing, swing, i / (F.near ? marks : marks / 2)), long = i % 2 ? .06 : .13, w = F.near ? .0007 : .0013, p = at(a, R * 1.12), q = at(a, R * (1.12 - long)), n = [0, w * Math.cos(a * DEG), -w * Math.sin(a * DEG)]; g.quad([0, 1, 2].map(k => q[k] - n[k]), n.map(v => 2 * v), [0, 1, 2].map(k => p[k] - q[k]), {step: 1}); }
}
// Its needle, at `a` degrees from upright.
export function needle(g, F, x, y, z, R, a) { g.mat(M.ink); const o = [x, y, z - R * .32], d = [0, Math.sin(a * DEG), Math.cos(a * DEG)], n = [0, d[2], -d[1]], at = (s, w, h = 0) => [x + h, o[1] + d[1] * s + n[1] * w, o[2] + d[2] * s + n[2] * w]; g.loft([[at(-R * .2, -.002), at(-R * .2, .002)], [at(R * 1.02, -.0007), at(R * 1.02, .0007)]], {both: true}); if (!F.far) g.at(outX(x - .003, y, o[2]), () => g.turn([[.006, 0], [.006, .005], [.0003, .007]], F.small)); }
// The reading of a needle in degrees for a value, over an even scale.
export const reads = (v, most, swing = 45) => mix(-swing, swing, Math.min(1.05, v / most));
