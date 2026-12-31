// The light on furniture: things that are set down and stop light themselves.
//
// The page lights a thing by its own light, baked once by itself under an even
// sky, times the light of the room on six sides of it. Those six were read
// .06 m before the middle of each side of its BOX, and a plain block of that
// size stood there while the ship was lit. For a sofa that is wrong twice: its
// upright back lies .7 m behind the front of the box, and the seat got the light
// from above the cap, close to the lamp. (That the back of the sofa in e-2s18 was
// black has another cause: its skin looks at the wall, #2174. What is drawn
// inside out takes the light of the side it looks at.)
//
// So a solid thing now stands in the room in its own shape, and the light is
// asked for on its own faces: AT places on what looks each way and can be seen.
// The page multiplies by the thing's own light, so what is kept is the light
// found there over the own light there. The four sides along one axis may
// change from end to end as those of long pieces do (ends.mjs); the axis is the
// one that comes nearest to what was found.
//
// What stays wrong: six numbers and a slope cannot hold the edge of a shadow
// across a table. Measured on 25 things (e-2s18, B-58) against light baked for
// every point: from 1.3 stops off to .9, and none any more five times too bright.

import {read, write} from './ends.mjs';

export const AT = 6, SEEN = .25;

// What stops the light of the room: what is drawn as `solid`, and whatever stands on
// a floor by itself as chairs and tables do. The chairs were left out while a thing
// stood in the light as a plain block, for a block the size of a chair is no chair.
// In its own shape it throws its own shadow, and without one 3,000 chairs and most
// tables stood on evenly lit floors (RMG 20506, B-58). Not what holds a lamp, which
// would shut its own light in, and no window.
//
// `door`: it is a door (doorsOf in ends.mjs), and shut as drawn. Doors were left out, for they open. But the page
// shows them shut nearly always, and an opened one is the exception: the day of a cabin lay in stripes on the
// wall of a passage behind a shut door (walk-2, 167). Leaves drawn in place always stopped it. In its own shape
// a door lets through what its panes and slats let through. Not one that stands open at rest: a pose of its
// `leaf` says so, and the watertight doors, which stand open by day, are no doors to doorsOf.
// FRESH_DOORS=open lights the ship as before, to compare.
export const shutDoor = (p, looks = -1) => process.env.FRESH_DOORS !== 'open' && looks >= 0 && p.hi[2] - p.lo[2] > 1.5 /* the 790 number plates hang on leaves too */ && !/!(.*,)?leaf=/.test(p.kind ?? p.id);
export function stopsLight(p, vmat, idx, mats, door = false) {
  if (p.solid) return true;
  const {lo, hi} = p, wide = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]);
  if (!door && (!(Math.abs(lo[2]) < .05 && hi[2] > .55 && hi[2] < 2 && wide > .3 && wide < 4) || /door|window|lamp|light/.test(p.id))) return false;
  for (let i = p.from; i < p.to; i++) if (mats[vmat[idx[i]]]?.kind === 'lamp') return false;
  return true;
}
// What stops no light but is asked on its own metal all the same: machines that move at times,
// and whatever is over a metre two ways. The points round the box lie .06 m outside it, and
// a large thing reaches from wall to wall: the spindle of a capstan engine ends in the deck over
// it, so its box was asked on the open deck. All eight engines on C stood in full day, blue
// white, in a dark room; lifts and steering engines had up to ten times the lamps of their walls.
// Not what holds a lamp: on its own metal it would be asked beside its own bulb.
export function onItsMetal(p, vmat, idx, mats) {
  const size = [0, 1, 2].map(k => p.hi[k] - p.lo[k]).sort((a, b) => b - a);
  // A watertight door is a machine 3 to 6 m high, from under the sill to the cylinder over it, and not a leaf: left
  // out for its name, it was asked round that box, under the floor and over the roof, and stood black on a white wall (walk-2, 138).
  if (!p.works && !(size[1] > 1) || /door|window|lamp|light/.test(p.id.replace(/watertight-door/g, ''))) return false;
  for (let i = p.from; i < p.to; i++) if (mats[vmat[idx[i]]]?.kind === 'lamp') return false;
  return true;
}
const FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const dot =(a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// The even sky a thing is lit under by itself is 1 above and .55 below (`even` in
// bake-gpu/src/read.rs). An open board that stands upright has .775 of it, one that
// looks down .55. That is no fold of the thing, and the light of the room on its six
// sides has its direction already: left in, whatever hangs on a wall stood in three
// quarters of the light of the wall, and its undersides in half. Carved bands, drops and
// capitals were dark beside the oak they are cut from, 1.7 to 3.7 times by H1577. So the
// own light is kept as a share of what an open face that looks the same way would have.
export const openTo = up => .775 + .225 * up;
/** `light`: eight bytes a point, day and lamps; `up(i)`: how far point i looks up, -1 to 1. Changes `light`. */
export function overOpen(light, count, up) {
  for (let i = 0; i < count; i++) { const by = 1 / openTo(Math.max(-1, Math.min(1, up(i)))); for (const o of [i * 8, i * 8 + 4]) if (light[o + 3]) write(light, o, read(light, o).map(c => c * by)); }
  return light;
}

/**
 * Where to ask on one kind of thing. `tris`: [{m, n, a, own}] in its own
 * measure: middle, direction, size and own light. Gives six lists of
 * [{p, n, own}], some of them empty: nothing to be seen looks that way. A face that has
 * moved (turned.mjs) also gives `rest`, its middle as drawn: that is `p` then, and `at`
 * is where the light is to be asked for.
 */
export function askedOn(tris, many = AT) {
  return FACES.map(f => {
    const c = tris.filter(t => t.own > SEEN && dot(t.n, f) > .7).map(t => ({...t, k: t.m[0] + 2.1 * t.m[1] + 4.3 * t.m[2]})).sort((a, b) => a.k - b.k), all = c.reduce((s, t) => s + t.a * t.own, 0), out = [];
    let sum = 0, next = 0; for (const t of c) { sum += t.a * t.own; while (next < many && sum >= (next + .5) / many * all - 1e-12) { out.push({p: t.rest ?? t.m, n: t.n, own: t.own, ...(t.rest && {at: t.m})}); next++; } }
    return out;
  });
}

/**
 * Six sides and a slope from the light found. `asked`: from askedOn, `found`: the
 * same lists with [day, lamp], each rgb; `lo`, `hi`: the thing's box, `size` how much
 * larger it stands than it was drawn. Gives {near, far, axis, from, to}: near and far
 * hold six [day, lamp].
 */
export function sidesOf(asked, found, lo, hi, size = [1, 1, 1]) {
  const mean = (list, g) => { const w = g.reduce((s, v) => s + v, 0) || 1; return list.reduce((s, v, i) => s + v * g[i], 0) / w; };
  const line = axis => {
    const near = [], far = [], from = lo[axis] * size[axis], to = hi[axis] * size[axis], long = Math.max(to - from, 1e-6); let off = 0;
    asked.forEach((list, j) => {
      const g = list.map(q => q.own ** 2), t = list.map(q => Math.max(0, Math.min(1, (q.p[axis] * size[axis] - from) / long))), tm = mean(t, g), wide = mean(t.map(v => (v - tm) ** 2), g) + .01, A = [], B = [];
      for (const part of [0, 1]) for (let c = 0; c < 3; c++) {
        const y = list.map((q, i) => found[j][i][part][c] / q.own), m = list.length ? mean(y, g) : 0, b = j >> 1 === axis || !list.length ? 0 : mean(t.map((v, i) => (v - tm) * (y[i] - m)), g) / wide;
        const keep = v => y.length ? Math.max(Math.min(...y), Math.min(Math.max(...y), v)) : 0; (A[part] ??= [])[c] = keep(m - b * tm); (B[part] ??= [])[c] = keep(m + b * (1 - tm));
        // Day and lamps are never seen in one unit: each is judged by its own share.
        y.forEach((v, i) => { off += Math.abs(Math.log((A[part][c] * (1 - t[i]) + B[part][c] * t[i] + m * .1 + 1e-5) / (v + m * .1 + 1e-5))); });
      }
      near.push(A); far.push(B);
    });
    return {near, far, axis, from, to, off};
  };
  const best = [2, 0, 1].map(line).reduce((a, b) => b.off < a.off * .98 ? b : a);
  // A side nothing can be seen of still gives a little to slanting faces near it.
  asked.forEach((list, j) => { if (!list.length) for (const end of ['near', 'far']) for (const part of [0, 1]) for (let c = 0; c < 3; c++) best[end][j][part][c] = asked.reduce((s, l, i) => s + (l.length ? best[end][i][part][c] : 0), 0) / Math.max(1, asked.filter(l => l.length).length) * .5; });
  return best;
}

/** Writes them where the page reads them: six sides at `at` of `light`, the other end at `to` of `ends`. */
export function putSides(s, light, at, ends, to) {
  s.near.forEach((v, j) => v.forEach((c, part) => write(light, at + j * 8 + part * 4, c)));
  let k = 0; s.far.forEach((v, j) => { if (j >> 1 !== s.axis) { v.forEach((c, part) => write(ends, to + k * 8 + part * 4, c)); k++; } });
  const d = new DataView(ends.buffer, ends.byteOffset, ends.length), one = 1 / Math.max(s.to - s.from, 1e-3);
  for (let a = 0; a < 3; a++) d.setFloat16(to + 32 + a * 2, a === s.axis ? one : 0, true); d.setFloat16(to + 38, -s.from * one, true);
}

/** The shape of a kind for stopping light: points in one place are one. `idx`: its triangles in `pos`, `vmat` the stuff of each point. */
export function shell(pos, vmat, idx) {
  const at = new Map(), points = [], out = [];
  for (const v of idx) {
    const k = `${Math.round(pos[v * 3] * 2000)},${Math.round(pos[v * 3 + 1] * 2000)},${Math.round(pos[v * 3 + 2] * 2000)},${vmat[v]}`; let n = at.get(k);
    if (n === undefined) { at.set(k, n = points.length); points.push({p: [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], mat: vmat[v]}); } out.push(n);
  }
  const keep = []; for (let t = 0; t < out.length; t += 3) if (out[t] !== out[t + 1] && out[t + 1] !== out[t + 2] && out[t] !== out[t + 2]) keep.push(out[t], out[t + 1], out[t + 2]);
  return {points, idx: keep};
}
