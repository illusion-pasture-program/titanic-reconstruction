// Where a thing that is set down reads the light it stands in (#1610, #1699).
//
// A compact thing reads it on its six sides, .06 m before the middle of each.
// For a long one, a length of moulding, that is too little: every piece of a
// row was as bright all along as one point before it, and the next piece
// leapt. So a long piece reads each of its four long sides at BOTH ends, and
// the page draws the light between them. Where two pieces touch they are given
// the very same point, so at the joint both are equal by construction. Nothing
// is smoothed: a true edge of light still falls between the two ends.
//
// spots.bin holds the six sides as ever, for long pieces those of the first
// end. ends.bin holds FAR bytes for each thing: the four long sides at the
// other end, by day and by lamps, and four short floats that tell how far a
// corner is on the way from one end to the other (nothing: a compact thing).

import {partOf} from './app/bits.ts';

export const FAR = 40;
const FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const LONG = .2, SLIM = 1.8; // long: at least so many metres, and so many times its next measure
const TOUCH = .02;           // ends nearer than this belong to one joint
const OFF = .06;

const turned = (i, q) => { const c = Math.cos(i.turn), s = Math.sin(i.turn); return [q[0] * c - q[1] * s, q[0] * s + q[1] * c, q[2]]; };

/** The long axis of a box, or -1. */
export function longAxis(lo, hi) {
  const d = lo.map((v, a) => hi[a] - v), a = d.indexOf(Math.max(...d)), next = Math.max(...d.filter((_, b) => b !== a));
  return d[a] >= LONG && d[a] >= SLIM * next ? a : -1;
}

/**
 * Lays out the points. `placed`: [{p, turn, scale, part, kind}], `boxOf(kind)`: {lo, hi}.
 * Gives `points`, [place, direction] each: six for every thing and then four
 * more for every long one; `long`, [{w, axis, from, to}], in the same order.
 */
export function layOut(placed, boxOf) {
  const points = [], long = [], more = [];
  placed.forEach((i, w) => {
    const k = boxOf(i.kind), lo = k.lo.map((v, q) => v * i.scale[q]), hi = k.hi.map((v, q) => v * i.scale[q]), mid = lo.map((v, q) => (v + hi[q]) / 2);
    const before = (f, along, axis) => {
      const q = mid.map((v, a) => f[a] ? (f[a] > 0 ? hi[a] : lo[a]) + f[a] * OFF : v);
      // A foot stands on something. What hangs wholly under its place, as carving does under a
      // ceiling, has open room below: asked .05 higher, thin work was asked inside the ceiling.
      // Its upper side lies against that ceiling: asked .06 higher it read the day on the roof,
      // and its shares made a bead in a dim hall shine like a lamp (notes 182, 183).
      const hangs = lo[2] + hi[2] < 0 && hi[2] < .02;
      if (f[2] < 0 && !hangs) q[2] = Math.max(lo[2] + .05, mid[2] * .4);
      if (f[2] > 0 && hangs) q[2] = hi[2] - .01;
      if (axis >= 0) q[axis] = along;
      return q;
    };
    const axis = longAxis(lo, hi);
    for (const f of FACES) points.push({w, i, f, q: before(f, 0, -1), e: turned(i, f)});
    if (axis < 0) return;
    const l = {w, i, axis, lo: lo[axis], hi: hi[axis], near: [], far: []};
    FACES.forEach((f, j) => {
      if (f[axis]) return;
      const a = points[w * 6 + j], b = {...a, q: before(f, hi[axis], axis)}; a.q = before(f, lo[axis], axis);
      l.near.push(a); l.far.push(b); more.push(b);
    });
    long.push(l);
  });
  // Joints: ends of other pieces of the same part, close by and facing alike.
  const pairs = [], cell = v => Math.floor(v / TOUCH), boxes = new Map(), at = p => [0, 1, 2].map(a => p.i.p[a] + turned(p.i, p.q)[a]);
  const facing = p => p.e.map(v => Math.round(v * 127)).join();
  for (const l of long) for (const end of [l.near, l.far]) for (const p of end) {
    const m = at(p); let best = null, least = TOUCH;
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const o of boxes.get([cell(m[0]) + x, cell(m[1]) + y, cell(m[2]) + z].join()) ?? []) {
      const far = Math.hypot(...m.map((v, a) => v - o.m[a]));
      if (far < least && o.p.w !== p.w && o.p.i.part === p.i.part && facing(o.p) === facing(p)) { least = far; best = o; }
    }
    if (best) { p.m = best.m; p.joint = best.p.joint = true; pairs.push([best.p, p]); }
    else { p.m = m; const k = m.map(cell).join(), o = {m, p}; boxes.has(k) ? boxes.get(k).push(o) : boxes.set(k, [o]); }
  }
  // A free end may stand against a wall: there the point goes a little way in.
  for (const l of long) {
    const size = l.hi - l.lo, back = Math.min(.05, size * .15), free = end => !end.some(p => p.joint);
    for (const [end, to] of [[l.near, l.lo + back], [l.far, l.hi - back]]) if (free(end)) for (const p of end) { p.q[l.axis] = to; p.m = at(p); }
    l.from = free(l.near) ? l.lo + back : l.lo; l.to = free(l.far) ? l.hi - back : l.hi;
  }
  const all = [...points, ...more], number = new Map(all.map((p, n) => [p, n]));
  return {points: all.map(p => [p.m ?? at(p), p.e]), long, pairs: pairs.map(v => v.map(p => number.get(p))), joints: long.reduce((n, l) => n + [l.near, l.far].filter(e => e.some(p => p.joint)).length, 0)};
}

/**
 * Which way each kind of thing looks that is a door: thin, and hung leaves fill
 * most of its width. A cupboard has leaves too, but is no door. {kind: 0 or 1}
 */
export function doorsOf(kinds, boxOf) {
  const wide = {}, out = {};
  for (const l of kinds?.leaves ?? []) { const k = kinds.parts[l.part].kind, a = Math.abs(l.b[0] - l.a[0]) >= Math.abs(l.b[1] - l.a[1]) ? 0 : 1; (wide[k] ??= [0, 0])[a] += Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]); }
  for (const [k, w] of Object.entries(wide)) {
    const {lo, hi} = boxOf(k), a = w[0] >= w[1] ? 0 : 1;
    if (hi[1 - a] - lo[1 - a] < .4 && w[a] > .55 * (hi[a] - lo[a])) out[k] = 1 - a;
  }
  for (const p of kinds?.parts ?? []) if (p.opens) { // with a lock and works of its own
    const {lo, hi} = boxOf(p.kind), d = [hi[0] - lo[0], hi[1] - lo[1]], a = d[0] < d[1] ? 0 : 1;
    if (d[a] < .4 && d[1 - a] > .5 && hi[2] - lo[2] > 1.5) out[p.kind] = a;
  }
  return out;
}

/** The same layout, from a finished package: its ship.json and spots.bin. */
export function layOutPack(ship, spots) {
  const list = ship.kinds.list, kind = [];
  for (const r of ship.stands) for (let w = r.first; w < r.first + r.count; w++) kind[w] = r.kind;
  const placed = kind.map((k, w) => { const f = n => spots.readFloatLE(w * 80 + n * 4); return {kind: k, p: [f(0), f(1), f(2)], turn: f(3), scale: [f(4), f(5), f(6)], part: partOf(spots.readUInt32LE(w * 80 + 28))}; });
  return {placed, ...layOut(placed, k => list[k])};
}

// Light is kept as rgb with a shared exponent, day first and then lamps.
export const read = (b, o) => { const k = 2 ** (b[o + 3] - 136); return [b[o] * k, b[o + 1] * k, b[o + 2] * k]; };
export const write = (b, o, c) => { const m = Math.max(...c); if (m < 1e-8) { b.fill(0, o, o + 4); return; } const e = Math.floor(Math.log2(m)) + 1, k = 2 ** (8 - e); for (let q = 0; q < 3; q++) b[o + q] = Math.max(0, Math.min(255, Math.floor(c[q] * k))); b[o + 3] = e + 128; };
const sum = c => c[0] + c[1] + c[2], meanOf = c => [0, 1, 2].map(q => c.reduce((s, v) => s + v[q], 0) / c.length);

/**
 * The side of a thing that stands against a wall reads nothing. What shows of
 * it takes a share of the light on its other sides; at an end of a long piece
 * from the sides at that same end. Where two pieces meet that do not have all
 * four sides in common, round a corner, their shares may differ: both then take
 * the brighter one, for the light at a joint is one.
 * `light`: the baked light of `points`, changed in place. `pairs`: from layOut.
 * `door(w)`: which way a door looks, 0 or 1, else -1. Its two faces are in two
 * rooms and never share: a cabin's daylight lay blue on the leaf in a dark
 * passage. Its edges stand in the wall and read what is there; they take the
 * light of the darker face: every moulding on the leaf has sides that look that
 * way, and in the dim room they would stand out like wires.
 */
export function mend(light, count, long, pairs, door = () => -1) {
  const edges = (all, axis, sides) => { // `all`: where the light of `sides` is kept
    const faces = all.filter((_, n) => sides[n] >> 1 === axis).map(o => read(light, o));
    all.forEach((o, n) => { if (sides[n] >> 1 !== axis) write(light, o, faces.reduce((a, b) => sum(b) < sum(a) ? b : a)); });
  };
  const byThing = new Map(long.map((l, k) => [l.w, {l, k}]));
  const fill = (at, all) => { const top = all.reduce((a, b) => sum(b) > sum(a) ? b : a), mean = meanOf(all); for (const o of at) { const v = read(light, o); if (sum(v) < sum(mean) * .5) write(light, o, [0, 1, 2].map(q => Math.max(v[q], mean[q] * .4 + top[q] * .08))); } };
  for (let w = 0; w < count; w++) for (const part of [0, 4]) {
    const six = [0, 1, 2, 3, 4, 5].map(j => (w * 6 + j) * 8 + part), own = byThing.get(w), looks = door(w);
    if (looks >= 0 && own?.l.axis !== looks) {
      edges(six, looks, [0, 1, 2, 3, 4, 5]);
      if (own) edges([0, 1, 2, 3].map(j => (count * 6 + own.k * 4 + j) * 8 + part), looks, [0, 1, 2, 3, 4, 5].filter(j => j >> 1 !== own.l.axis));
      continue;
    }
    if (!own) { fill(six, six.map(o => read(light, o))); continue; }
    const cap = six.filter((_, j) => j >> 1 === own.l.axis), near = six.filter((_, j) => j >> 1 !== own.l.axis), far = [0, 1, 2, 3].map(j => (count * 6 + own.k * 4 + j) * 8 + part);
    fill(near, near.map(o => read(light, o))); fill(far, far.map(o => read(light, o)));
    fill(cap, [...cap.map(o => read(light, o)), ...near.map((o, j) => meanOf([read(light, o), read(light, far[j])]))]);
  }
  for (const part of [0, 4]) { // the first of a pair is the same for all that meet there
    for (const [a, b] of pairs) if (sum(read(light, b * 8 + part)) > sum(read(light, a * 8 + part))) light.copyWithin(a * 8 + part, b * 8 + part, b * 8 + part + 4);
    for (const [a, b] of pairs) light.copyWithin(b * 8 + part, a * 8 + part, a * 8 + part + 4);
  }
}

/** ends.bin: from the light of all points, after `mend`. */
export function endsOf(light, count, long) {
  const b = Buffer.alloc(count * FAR), d = new DataView(b.buffer, b.byteOffset, b.length);
  long.forEach((l, k) => {
    const o = l.w * FAR, one = 1 / (l.to - l.from);
    light.copy(b, o, (count * 6 + k * 4) * 8, (count * 6 + k * 4 + 4) * 8);
    d.setFloat16(o + 32 + l.axis * 2, one, true); d.setFloat16(o + 38, -l.from * one, true);
  });
  return b;
}
