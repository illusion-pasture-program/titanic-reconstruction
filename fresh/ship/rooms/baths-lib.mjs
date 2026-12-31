// Shell of a room and the small shapes that the bath modules share.
//
// A room is drawn level, with z = 0 at its floor, and then sheared to the
// sheer of the deck (`inRoom`). Upright things stay upright.
import {place, mix, unit} from '../core.mjs';
import {plan, roomOf, inset} from '../plan.mjs';
import {onWall} from '../fittings.mjs';
import {fill, openings} from '../lights-inside.mjs';

export const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
export const TAU = Math.PI * 2;

export function inRoom(g, id, draw) {
  const r = roomOf(id), [x0, , x1] = r.box, z0 = r.floor(x0), k = (r.floor(x1) - z0) / (x1 - x0);
  g.at({X: [1, 0, k], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, 0, z0 - k * x0], flip: false}, () => draw(r));
}
// Height of the ship at a point given in a room's own level frame.
export const lift = (id, x, z = 0) => { const r = roomOf(id), [a, , b] = r.box, p = r.floor(a); return p + (r.floor(b) - p) * (x - a) / (b - a) + z; };

// Walls of a room as frames. `face` is how far the lining stands inside the
// middle of the wall, `shell` the same for the ship's side.
export function walls(id, {face = .05, shell = ['F', 'E'].includes(roomOf(id).d) ? .22 : .36} = {}) {
  const r = roomOf(id), n = r.ring.length;
  const kind = r.walls.map(w => { const c = w.open.reduce((s, [a, b]) => s + b - a, 0); return c < w.length * .9 ? 'wall' : Math.abs(w.p[1] + w.q[1]) / 2 > 7.5 ? 'shell' : 'gap'; });
  const off = kind.map(k => k === 'shell' ? shell : face);
  const e = r.walls.map(w => [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length]);
  const pts = r.ring.map((p, i) => {
    const j = (i + n - 1) % n, a = e[j], b = e[i], na = [-a[1], a[0]], nb = [-b[1], b[0]], d = a[0] * b[1] - a[1] * b[0];
    if (Math.abs(d) < .02) return [p[0] + nb[0] * off[i], p[1] + nb[1] * off[i]];
    // Where the two moved lines cross.
    const A = [p[0] + na[0] * off[j], p[1] + na[1] * off[j]], B = [p[0] + nb[0] * off[i], p[1] + nb[1] * off[i]];
    const t = ((B[0] - A[0]) * b[1] - (B[1] - A[1]) * b[0]) / d;
    return [A[0] + a[0] * t, A[1] + a[1] * t];
  });
  return r.walls.map((w, i) => {
    const p = pts[i], q = pts[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]), lead = (p[0] - w.p[0]) * e[i][0] + (p[1] - w.p[1]) * e[i][1];
    const holes = w.openings.map(o => ({...o, a: o.a - lead, b: o.b - lead}));
    const ports = kind[i] !== 'shell' ? [] : openings(r.d, p, q, [-e[i][1], e[i][0]], r.floor).map(o => ({...o, r: o.light.rz}));
    // Where the next piece goes on without a corner (a round wall in short pieces), the two meet.
    const on = j => e[i][0] * e[j][0] + e[i][1] * e[j][1] > .8, meets = [on((i + n - 1) % n), on((i + 1) % n)];
    return {i, p, q, L, holes, ports, meets, kind: kind[i], n: [-e[i][1], e[i][0]]};
  });
}
export const outline = ws => ws.map(w => w.p);
// Draw in the frame of a wall: x along, y into the room, z up.
export const onto = (g, w, draw) => g.at(onWall(w.p, w.q, 0, 0), () => draw(w));

// A flat of any outline on a wall, seen from the room.
export const flat = (g, ring, y = 0, {holes = [], uv, step, rows = []} = {}) => g.fill(ring, ([s, t]) => [s, y, t], {flip: true, holes, rows, ...(uv ? {uv} : {}), ...(step ? {step} : {})});
export const slab = (g, x0, z0, x1, z1, y = 0, o = {}) => x1 - x0 > .003 && z1 - z0 > .003 && flat(g, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y, o);

// Wall from z0 to z1, cut for doors, windows and side lights.
export function wallFace(g, w, z0, z1, {y = 0, uv, step, rows} = {}) {
  const holes = [...w.holes.map(h => [h.a, h.lo, h.b, h.hi]), ...w.ports.map(o => [o.a, o.lo, o.b, o.hi])]
    .map(([a, b, c, d]) => [Math.max(0, a), Math.max(z0, b), Math.min(w.L, c), Math.min(z1, d)]).filter(h => h[2] > h[0] && h[3] > h[1]);
  // Columns of points just clear of casings, fittings and corners: a hole
  // without width adds one and cuts nothing.
  for (const s of [.05, w.L - .05, ...w.holes.flatMap(h => [h.a - (h.clear ?? .12), h.b + (h.clear ?? .12)])]) if (s > .03 && s < w.L - .03) holes.push([s, -9, s, -9]);
  // Edges stop short of the next surface, or their light would be measured outside the room.
  // Not where the wall goes on round a curve: there ten slits of 4 mm let the day in (gym-titanic#8).
  const [e0, e1] = (w.meets ?? []).map(m => m ? 0 : .002);
  if (z0 < .01) for (const h of w.holes) if (h.lo < .01) g.quad([h.a, -.09, .003], [h.b - h.a, 0, 0], [0, .11, 0], {step: .5});
  if (z1 - z0 > .002) slab(g, e0 ?? .002, Math.max(z0, .006), w.L - (e1 ?? .002), z1 > 2.2 ? z1 - .002 : z1, y, {holes, uv, step, rows});
}

// Side light in its box behind the lining, in the material at hand: lights-inside.mjs.
export const sideLight = (g, o, how = {}) => fill(g, o, {mat: g.material, ...how});

// Floor and ceiling of a room. `holes` are [x0, y0, x1, y1].
export const floorIn = (g, ring, {z = .004, holes = [], step = .35, uv = ([x, y]) => [y, x]} = {}) => g.fill(inset(ring, .002), ([x, y]) => [x, y, z], {step, holes, uv});
export const ceilIn = (g, ring, z, {holes = [], step = .4, uv = p => p} = {}) => g.fill(inset(ring, .002), ([x, y]) => [x, y, z], {step, holes, uv, flip: true});

// Moulding along a wall at one height, between two distances. `out` is into
// the room.
export const rail = (g, a, b, z, outline, y = 0) => b - a > .004 && g.mould(outline.map(([o, u]) => [o, u + z]), [[b, y, 0], [a, y, 0]], {step: .7});
// Long straight moulding from p to q whose light runs on without a break. Its
// outline is written like that of `mould`, from its outer end inwards when
// carried round a frame.
export function bar(g, outline, p, q, {up = [0, 0, 1], step = .4} = {}) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...d), t = d.map(v => v / L), n = Math.max(1, Math.ceil(L / step));
  const out = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]];
  g.loft(range(0, 1, n).map(k => outline.map(([o, u]) => p.map((v, i) => v + d[i] * k + out[i] * o + up[i] * u))), {flip: true, creaseCol: range(0, outline.length - 1, outline.length - 1), uv: (i, j) => [j * .03, i / n * L]});
}
// Lengths of [0, L] outside the gaps.
export const between = (L, gaps, z0 = -1, z1 = 99) => { const out = []; let a = 0; for (const h of gaps.filter(h => (h.lo ?? 0) < z1 && (h.hi ?? 99) > z0).sort((p, q) => p.a - q.a)) { if (h.a - a > .01) out.push([a, h.a]); a = Math.max(a, h.b); } if (L - a > .01) out.push([a, L]); return out; };

// Raised panel: a small moulding round a field with bevelled edges.
export function field(g, x0, z0, x1, z1, y = 0, {raise = .010, mat, w = .022, deep = .012, turned = false} = {}) {
  if (x1 - x0 < .06 || z1 - z0 < .05) return;
  g.mould([[0, .0], [0, deep * .6], [-w * .35, deep], [-w * .75, deep * .7], [-w, 0]], [[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]], {closed: true, up: [0, 1, 0], step: 1.2});
  if (!raise) return;
  const mine = g.material; if (mat) g.mat(mat);
  const a = w + .008, b = a + Math.min(.03, (x1 - x0) * .12, (z1 - z0) * .14);
  const c = [[x0 + a, z0 + a], [x1 - a, z0 + a], [x1 - a, z1 - a], [x0 + a, z1 - a]], d = [[x0 + b, z0 + b], [x1 - b, z0 + b], [x1 - b, z1 - b], [x0 + b, z1 - b]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; g.loft([[c[j], c[i]], [d[j], d[i]]].map((r, k) => r.map(p => [p[0], y + (k ? raise : .001), p[1]]))); }
  const up = !turned && z1 - z0 > (x1 - x0) * .8;
  slab(g, x0 + b, z0 + b, x1 - b, z1 - b, y + raise, {uv: ([s, t]) => up ? [s, t] : [t, s]});
  g.material = mine;
}

// Closed solid of revolution between two heights, with a flat top.
export const drum = (g, r, z0, z1, n = 18, b = .004) => g.turn([[0, z0], [r - b, z0], [r, z0 + b], [r, z1 - b], [r - b, z1], [0, z1]], n);
// Rings along the way keep its light when both ends are inside something.
export const rod = (g, a, b, r, n = 8) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), k = L > .2 && r > .003 ? [0, .04, ...range(.2, .8, Math.max(1, Math.round(L / .4))), .96, 1] : [0, 1]; g.tube(k.map(t => mix(0, 1, t)).map(t => a.map((v, i) => v + (b[i] - v) * t)), r, n, {caps: true}); };
// Wheel in the x-z plane about the origin.
export function wheel(g, r, {rim = .012, spokes = 6, hub = .025, curved = 0} = {}) {
  const N = 32;
  g.loft(range(0, 7, 7).map(i => { const a = i / 7 * TAU; return range(0, N - 1, N - 1).map(j => { const q = j / N * TAU, k = r + rim * Math.cos(a); return [k * Math.cos(q), rim * Math.sin(a) * 1.3, k * Math.sin(q)]; }); }), {closeU: true, flip: true});
  for (let i = 0; i < spokes; i++) { const q = i / spokes * TAU; g.tube(range(0, 1, curved ? 6 : 1).map(t => { const a = q + curved * Math.sin(t * Math.PI), k = mix(hub * .8, r - rim * .5, t); return [k * Math.cos(a), 0, k * Math.sin(a)]; }), rim * .55, 5); }
  g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [0, 0, 0], flip: false}, () => drum(g, hub, -rim * 2, rim * 2, 12));
}
// Turn a shape drawn upright so that its axis lies along y, or along x.
export const lie = (x, y, z) => ({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [x, y, z], flip: false});
export const along = (x, y, z) => ({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [x, y, z], flip: false});

// Outline carried upright: an outline in [x, z] given thickness in y.
export function plate(g, ring, y0, y1, {uv} = {}) {
  g.fill(ring, ([s, t]) => [s, y1, t], {flip: true, step: .3, ...(uv ? {uv} : {})});
  g.fill(ring, ([s, t]) => [s, y0, t], {step: .3, ...(uv ? {uv} : {})});
  const r = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) < 0 ? [...ring].reverse() : ring;
  r.forEach((p, i) => { const q = r[(i + 1) % r.length]; g.quad([p[0], y0, p[1]], [q[0] - p[0], 0, q[1] - p[1]], [0, y1 - y0, 0], {step: 1, back: true}); });
}
// Volume with rounded shoulders, for cushions and pads: rows of half widths.
export function cushion(g, l, w, z0, z1, {puff = .02, n = 6, e = .03} = {}) {
  const ring = k => { const a = l / 2 - e + k, b = w / 2 - e + k, q = e, out = []; for (const [sx, sy, t0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 3; i++) { const t = (t0 + i / 3) * Math.PI / 2; out.push([sx * (a - q) + q * Math.cos(t), sy * (b - q) + q * Math.sin(t)]); } return out; };
  const rows = [[-e, z0], [-.004, z0 + .003], [0, mix(z0, z1, .3)], [0, mix(z0, z1, .7)], [-.01, z1 - .006], [-e, z1]].map(([k, z]) => ring(k + e * .6).map(p => [p[0], p[1], z]));
  const top = ring(-e + e * .6), shrink = t => top.map(p => [p[0] * t, p[1] * t, z1 + puff * (1 - t ** 3)]);
  for (const t of range(.85, .001, n)) rows.push(shrink(t));
  g.loft(rows, {closeU: true, uv: (i, j) => { const p = rows[i][j % rows[i].length]; return [p[1] + (i < 5 ? p[2] : 0), p[0]]; }});
  g.fill(top.map(p => p), ([x, y]) => [x, y, z0], {flip: true, step: 1});
}
// Points added along a path, so that light is measured clear of its ends.
export const dense = (pts, d = .12) => pts.flatMap((p, i) => { if (!i) return [p]; const a = pts[i - 1], n = Math.max(1, Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]) / d)); return range(1 / n, 1, Math.max(1, n - 1)).slice(0, n).map(t => a.map((v, k) => v + (p[k] - v) * t)); });
export {place, mix, unit, onWall};
