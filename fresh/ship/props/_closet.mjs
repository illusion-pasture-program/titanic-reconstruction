// The body of both water closets: a pan with its water, a wooden seat on hinges, and a flushing valve
// on the wall in place of a cistern. wc-first.mjs and wc-pacific.mjs say how each differs.
// The Shipbuilder 1911 on the closets of the class: flushed from the sanitary main, no cistern.
// Axes: x out of the wall, y to the right of whoever faces it. Origin on the floor at the wall.
import {both} from '../trades/lower-kit.mjs';
import {oval, lathe, pipe, sides, WARE, PAINT, RUBBER, WATER, PLATE} from './_sanitary.mjs';

// The pan stands with its foot over the soil pipe: `soil` is that joint, on the floor. The valve hangs
// to the left of it, as in ms-12; the feed rises on the wall between the two.
export const SOIL = .345, VALVE = {x: .074, y: -.250, z: .600}, FEED = {x: .026, y: -.176, z: .240};
export const joints = {sc: [FEED.x, FEED.y, FEED.z], waste: [SOIL, 0, 0]};
export const HINGE = {x: .196, z: .432};
export const moving = {
  seat: {how: 'turn', at: [HINGE.x, 0, HINGE.z], axis: [0, 1, 0], from: 0, to: -98, rest: 0},
  flush: {how: 'turn', at: [VALVE.x + .036, VALVE.y, VALVE.z - .035], axis: [1, 0, 0], from: 0, to: -50, rest: 0},
};
const RIMZ = .410;

// `S.ware`: rows of [cx, a, b, z, e, eb] from the floor to the under side of the rim; `S.sharp` the rows
// at which it breaks; `S.rim`: [cx, a, b, e, eb, thick, lip]; `S.hole`: [cx, a, b, e] the mouth of the bowl.
export function closet(g, form, S) {
  const near = form === 'near', far = form === 'far', n = near ? 44 : far ? 10 : 24, o = ([cx, a, b, z, e = 2, eb = e]) => oval(cx, 0, a, b, z, n, e, eb), {ware, far: few, sharp, metal, hole: H} = S, [rx, ra, rb, e, eb, t] = S.rim; g.step = 9;
  const pick = far ? few.map(i => ware[i]) : ware, zw = .245;
  const lip = [[rx, ra - .010, rb - .010, RIMZ - t, e, eb], [rx, ra - .001, rb - .001, RIMZ - t * .72, e, eb], [rx, ra, rb, RIMZ - t * .42, e, eb], [rx, ra - .004, rb - .004, RIMZ - t * .14, e, eb], [rx, ra - .014, rb - .014, RIMZ, e, eb]];
  const inside = [[H[0], H[1] + .012, H[2] + .012, RIMZ - .001, H[3]], [H[0], H[1] + .002, H[2] + .002, RIMZ - .008, H[3]], [H[0], H[1], H[2], RIMZ - .020, H[3]], [H[0], H[1] + .010, H[2] + .010, RIMZ - .040, H[3]], [H[0] - .012, H[1] * .86, H[2] * .88, RIMZ - .100], [H[0] - .034, .072, .066, zw], [SOIL + .020, .046, .044, zw - .045], [SOIL + .015, .0006, .0006, zw - .050]];
  g.mat(WARE); const rows = [...pick, ...(far ? [lip[1], lip[4], inside[2], inside[4], inside[6], inside[7]] : [...lip, ...inside])].map(o);
  g.loft(rows, {closeU: true, creaseRow: far ? [] : [...sharp, ware.length - 1]});
  // Water stands in the outlet of the bowl and keeps the smell back.
  g.mat(WATER); { const c0 = H[0] - .030, k = oval(c0, 0, .082, .076, zw + .018, n), c = g.vertex([c0, 0, zw + .018], [0, 0, 1], [0, 0]), v = k.map(q => g.vertex(q, [0, 0, 1], [q[0], q[1]])); v.forEach((a, i) => g.tri(c, a, v[(i + 1) % n])); }
  // The horn at its back, where the flush comes in, and a mark burnt in on the bowl's back wall.
  const hx = rx - ra + .020, hz = RIMZ - .062; g.mat(WARE); lathe(g, [hx + .030, 0, hz], [-1, 0, 0], [[.027, 0], [.027, .050], [.032, .054], [.032, .072], [.023, .074]], sides(form, 20, 10, 5));
  if (!far) for (const [x, y, z] of S.bolts) { g.mat(metal); lathe(g, [SOIL + x, y, z], [0, 0, 1], [[.015, 0], [.015, .0025], [.0095, .0035], [.0095, .011], [.005, .014], [.0005, .0145]], near ? 6 : 5); }
  // --- the feed on the wall, the valve, and the flush pipe from it into the horn
  const {x: vx, y: vy, z: vz} = VALVE, top = vz + .098; g.mat(PAINT);
  pipe(g, [[FEED.x, FEED.y, FEED.z], [FEED.x, FEED.y, top], [vx, FEED.y, top], [vx, vy + .028, top]].filter((_, i) => i !== 2 || !far), .0145, form);
  if (near) for (const z of [.30, .56]) g.box([0, FEED.y - .032, z - .009], [FEED.x + .0165, FEED.y + .032, z + .009], {bevel: .0025});
  pipe(g, [[vx, vy, vz - .06], [vx, vy, hz], [vx, 0, hz], [hx - .036, 0, hz]], .0165, form, {n: sides(form, 14, 8, 3)});
  g.mat(metal); if (!far) { lathe(g, [hx - .050, 0, hz], [1, 0, 0], [[.0165, 0], [.029, .002], [.029, .016], [.022, .020]], sides(form, 8, 8)); lathe(g, [vx, FEED.y - .020, top], [0, -1, 0], [[.0145, 0], [.022, .002], [.022, .016], [.017, .018]], near ? 8 : 6); }
  lathe(g, [vx, vy, vz - .085], [0, 0, 1], far ? [[.024, 0], [.024, .03], [.0005, .031]] : [[.018, 0], [.024, .002], [.024, .018], [.020, .022], [.020, .030], [.036, .034], [.040, .038], [.040, .046], [.034, .050]], sides(form, 20, 11, 5));
  // Its body is a cylinder of white, banded; bronze head, spindle and lever (ms-12).
  g.mat(PAINT); lathe(g, [vx, vy, vz - .036], [0, 0, 1], far ? [[.035, 0], [.036, .165], [.0005, .166]] : [[.033, 0], [.034, .060], [.039, .064], [.039, .074], [.035, .078], [.036, .150]], sides(form, 24, 12, 5));
  g.mat(metal); lathe(g, [vx, vy, vz + .113], [0, 0, 1], far ? [[.036, 0], [.012, .05], [.0005, .051]] : [[.036, 0], [.040, .003], [.040, .011], [.034, .015], [.018, .018], [.018, .030], [.013, .033], [.013, .045], [.0085, .048], [.0085, .056], [.0005, .057]], sides(form, 20, 11, 4));
  if (!far) { lathe(g, [vx + .030, vy, vz - .035], [1, 0, 0], [[.013, 0], [.013, .012], [.009, .014]], sides(form, 12, 7)); g.mat(PAINT); g.box([0, vy - .018, vz + .032], [vx - .030, vy + .018, vz + .046], {bevel: near ? .003 : 0}); }
  return S;
}
// The lever hangs from its spindle, with a grip of white ware.
export function lever(g, p, form, {metal}) {
  const {x, y, z} = VALVE, q = [x + .046, y, z - .035]; p.move('flush', () => { g.mat(metal); lathe(g, [x + .038, y, q[2]], [1, 0, 0], [[.0095, 0], [.0095, .012], [.005, .016], [.0005, .017]], sides(form, 12, 6, 4)); g.tube([q, [q[0] + .004, y - .020, q[2] - .022], [q[0] + .004, y - .030, q[2] - .052]], t => .0055 - .001 * t, sides(form, 8, 5, 3)); g.mat(WARE); lathe(g, [q[0] + .004, y - .029, q[2] - .048], [0, -.2, -1], [[.005, 0], [.009, .006], [.0105, .020], [.0075, .032], [.0005, .036]], sides(form, 12, 6, 4)); });
}
// Where rays from the middle of the hole meet the outline of the board, at one set of angles for both.
function rays(line, c, A) {
  return A.map(t => { const d = [Math.cos(t), Math.sin(t)]; let far = 0; line.forEach((p, i) => { const q = line[(i + 1) % line.length], ex = q[0] - p[0], ey = q[1] - p[1], k = d[0] * ey - d[1] * ex; if (Math.abs(k) < 1e-9) return; const u = ((p[0] - c[0]) * ey - (p[1] - c[1]) * ex) / k, v = ((p[0] - c[0]) * d[1] - (p[1] - c[1]) * d[0]) / k; if (u > far && v > -1e-6 && v < 1 + 1e-6) far = u; }); return [c[0] + d[0] * far, c[1] + d[1] * far]; });
}
// The seat: a board on two hinges and rubber buffers that lifts to the wall. `line`: its outline from
// above, counter-clockwise; `corners`: those of its points that stay sharp; `hole`: [cx, a front, a back, b].
export function seat(g, p, form, {seat: T, metal}) {
  const near = form === 'near', far = form === 'far', c = [T.hole[0], 0], n = near ? 40 : far ? 10 : 22, turn = t => (t + 2 * Math.PI) % (2 * Math.PI), sharp = T.corners.map(([x, y]) => turn(Math.atan2(y, x - c[0])));
  const A = [...Array.from({length: n}, (_, i) => i / n * 2 * Math.PI).filter(t => sharp.every(s => Math.abs(s - t) > Math.PI / n * .7)), ...sharp].sort((a, b) => a - b), out = rays(T.line, c, A), inn = A.map(t => { const a = Math.cos(t) > 0 ? T.hole[1] : T.hole[2]; const r = 1 / Math.hypot(Math.cos(t) / a, Math.sin(t) / T.hole[3]); return [c[0] + r * Math.cos(t), r * Math.sin(t)]; });
  const z0 = RIMZ + .009, z1 = z0 + T.thick, to = (d, z) => out.map((q, i) => { const l = Math.hypot(q[0] - c[0], q[1]); return [q[0] - (q[0] - c[0]) / l * d, q[1] - q[1] / l * d, z]; }), hi = (d, z) => inn.map(q => { const l = Math.hypot(q[0] - c[0], q[1]); return [q[0] + (q[0] - c[0]) / l * d, q[1] + q[1] / l * d, z]; });
  p.move('seat', () => {
    // The flat faces take the grain as the board has it, along x; the round edges in their own way.
    const flat = (rows, flip = false) => g.loft(rows, {closeU: true, flip, uv: (i, j) => { const q = rows[i][j % A.length]; return [q[1], q[0]]; }}); g.mat(T.wood);
    const e = far ? 0 : .004; g.loft([to(e, z0), ...(far ? [] : [to(0, z0 + .005), to(0, z1 - .007), to(.0025, z1 - .002)]), to(far ? 0 : .008, z1)], {closeU: true}); flat([to(far ? 0 : .008, z1), hi(far ? 0 : .012, z1)]);
    g.loft([hi(far ? 0 : .012, z1), ...(far ? [] : [hi(.004, z1 - .003), hi(0, z1 - .010)]), hi(far ? 0 : .001, z0)], {closeU: true}); flat([hi(far ? 0 : .001, z0), to(e, z0)]);
    if (!far) { g.mat(RUBBER); for (const [x, y] of T.buffers) both(k => lathe(g, [x, k * y, z0 - .008], [0, 0, 1], [[.0005, 0], [.008, .0005], [.009, .009]], near ? 10 : 6)); }
    g.mat(metal); both(k => { g.box([HINGE.x - .004, k * .110 - .015, z1 - .001], [HINGE.x + .085, k * .110 + .015, z1 + .0025], {bevel: near ? .001 : 0}); if (near) for (const u of [.030, .052, .074]) lathe(g, [HINGE.x + u, k * .110, z1 + .0025], [0, 0, 1], [[.0045, 0], [.0035, .0012], [.0005, .0016]], 8); if (!far) lathe(g, [HINGE.x, k * .110 - .015, HINGE.z], [0, 1, 0], [[.0005, 0], [.0085, 0], [.0085, .030], [.0005, .030]], near ? 12 : 6); });
  });
  // The pin and its ears, screwed through the back of the ware.
  g.mat(metal); g.tube([[HINGE.x, -.140, HINGE.z], [HINGE.x, .140, HINGE.z]], .0045, sides(form, 8, 5, 3), {caps: true});
  both(k => g.tube([[HINGE.x, k * .070, HINGE.z], [HINGE.x + .004, k * .070, RIMZ - .012], [HINGE.x + .045, k * .062, RIMZ - .018]], .0065, sides(form, 8, 5, 3)));
}
export {RIMZ, PLATE};
