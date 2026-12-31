// Things made flat and set along a line that turns and climbs: one bay of a
// balustrade on the curve of a stair, a length of carved band on a round beam.
//
// For the maker. Draw it flat, as if on a table: x out of the front, y to the
// left of whoever faces the front, z up, the origin at the middle of its
// breadth, on its foot (`foot: true`, a bay) or in the middle of its height (a
// band). Give it an option `width`, and draw it for any width you are given;
// a band has one width only and is repeated. Keep faces shorter than .10 along
// the breadth, or a curve shows corners. Nothing else is asked of you.
//
// For the room. `path` runs along the foot (or the middle) of the thing, in
// [x, y, z]; its front looks to the left of travel. What lies `s` along the
// flat piece comes to lie `s` along the line, measured on the floor. What is
// upright stays upright: on a slope the piece is sheared, as a smith makes a
// raking panel, not turned. On a level straight line it is the flat piece
// itself, so all those are one form; every other form is drawn once and set
// down as often as it occurs. Where a post stands at an end of `path`, `ends`
// takes off what lies inside it: a bay and a band end at the face of the post.
import {mix, clamp, unit} from '../core.mjs';

const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const through = (m, p) => [...[0, 1, 2].map(i => m.o[i] + m.X[i] * p[0] + m.Y[i] * p[1] + m.Z[i] * p[2]), p[3] ?? 1];

// A line as distance along the floor -> place, heading and climb. Heading and
// climb change evenly from one point to the next, so that light does not break.
// A fourth number of a point says how many times as tall the piece is there.
export function lineOf(path) {
  const at = [0], dir = []; for (let i = 1; i < path.length; i++) { const l = dist(path[i - 1], path[i]); at.push(at[i - 1] + l); dir.push([(path[i][0] - path[i - 1][0]) / l, (path[i][1] - path[i - 1][1]) / l, (path[i][2] - path[i - 1][2]) / l]); }
  const total = at.at(-1), n = path.length, mean = path.map((_, i) => { const a = dir[Math.max(0, i - 1)], b = dir[Math.min(n - 2, i)], h = unit([a[0] + b[0], a[1] + b[1], 0]); return [h[0], h[1], (a[2] + b[2]) / 2]; });
  const find = s => { let i = 1; while (i < n - 1 && at[i] < s) i++; return [i, clamp((s - at[i - 1]) / (at[i] - at[i - 1] || 1))]; };
  return {total, P: s => { const [i, t] = find(s); return [...[0, 1, 2].map(k => mix(path[i - 1][k], path[i][k], t)), mix(path[i - 1][3] ?? 1, path[i][3] ?? 1, t)]; }, D: s => { const [i, t] = find(s), h = unit([mix(mean[i - 1][0], mean[i][0], t), mix(mean[i - 1][1], mean[i][1], t), 0]); return [h[0], h[1], mix(mean[i - 1][2], mean[i][2], t)]; }};
}

// One place of the flat piece on the line. `f` is {W, L, kz}: breadth of the
// flat piece, length of the line, and how much taller it is to be. p and n are
// a point and a normal of the flat piece.
export function bent(line, {W, L = line.total, kz = 1, lean = 0}, p, n) {
  const c = Math.cos(lean), s = Math.sin(lean), turn = ([x, y, z]) => [x * c + z * s, y, z * c - x * s];
  kz *= line.P(clamp((W / 2 - p[1]) * L / W, 0, L))[3];
  const [x, y, z] = turn([p[0], p[1], p[2] * kz]), k = L / W, u = (W / 2 - y) * k, o = line.P(clamp(u, 0, L)), [tx, ty, m] = line.D(clamp(u, 0, L));
  // Past the ends, as a leaf may reach, it goes on straight.
  const e = u - clamp(u, 0, L), [nx, ny, nz] = turn(unit([n[0], n[1], n[2] / kz])), a = -ny / k - m * nz;
  return {p: [o[0] + tx * e - ty * x, o[1] + ty * e + tx * x, o[2] + m * e + z], n: unit([tx * a - ty * nx, ty * a + tx * nx, nz])};
}

// The outline of a line about its own beginning, to know the same form again.
const shape = (path, line) => {
  const [c, s] = line.D(0), o = path[0];
  return path.map(p => { const x = p[0] - o[0], y = p[1] - o[1]; return [x * c + y * s, y * c - x * s, p[2] - o[2], p[3] ?? 1]; });
};
const hash = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); };

// The line without what the posts at its two ends take of it, so that a piece
// stops at the face of a post and does not run on inside it. Both lengths are
// measured on the floor, in the order of travel.
export function between(path, [first = 0, last = 0] = []) {
  if (!(first > 0) && !(last > 0)) return path;
  const line = lineOf(path), a = Math.max(0, first), b = line.total - Math.max(0, last); if (b - a < .02) throw Error(`nothing is left of ${line.total.toFixed(3)} m between the posts`);
  const at = [0]; for (let i = 1; i < path.length; i++) at.push(at[i - 1] + dist(path[i - 1], path[i]));
  return [line.P(a), ...path.filter((_, i) => at[i] > a + .004 && at[i] < b - .004), line.P(b)];
}

// Sets one piece along the whole of `path`.
//   ends    [first, last] lengths of the path that posts take: see between()
//   name    of the object, without prop/
//   size    [breadth, height] of the flat piece as drawn. Without a breadth it
//           is asked for in the breadth that fits, in steps of 5 mm.
//   height  it is to have here
//   even    where that is not the height as drawn, the breadth asked for is as
//           much larger or smaller, so that what is round stays round
//   foot    the origin is on its foot, not in the middle
//   lean    turns the head of the piece outward, in radians
//   stand   (width) => name of a flat kind that stands in for it
export function along(g, name, path, {size: [breadth, tall], height = tall, lean = 0, foot = false, even: whole = false, ends, stand, options = {}}) {
  path = between(path, ends);
  // The ship's own axes, for a mirrored frame would bend it the wrong way.
  const flip = g.stack.reduce((f, m) => f !== m.flip, false), stack = g.stack;
  let way = path.map(p => { for (let i = stack.length - 1; i >= 0; i--) p = through(stack[i], p); return p; });
  if (flip) way = way.reverse();
  way = way.filter((p, i) => !i || dist(p, way[i - 1]) > 1e-5);
  const line = lineOf(way), L = line.total, kz = height / tall, W = breadth ?? Math.round(L / (whole ? kz : 1) * 200) / 200;
  // What stays round and upright on a slope the maker draws leaning the other
  // way, if his piece has the option `rake`: rise over run, in steps of .05.
  const rake = Math.round((way.at(-1)[2] - way[0][2]) / L * 20) / 20;
  if (rake && 'rake' in (g.props?.found?.get(name)?.def?.options ?? {})) options = {...options, rake};
  const more = (!breadth || Object.keys(options).length) ? {with: {...options, ...(!breadth && {width: W})}} : {};
  // The stand-in is drawn only where it is wanted.
  if (!g.props?.make(g, name, more).kind) more.stand = stand?.(W);
  const local = shape(way, line), even = local.every(([, y, z, t]) => Math.abs(y) < .003 && Math.abs(z) < .003 && Math.abs(t - 1) < .003);
  g.stack = [];
  try {
    if (even && !lean) { const m = line.P(L / 2), [c, s] = line.D(L / 2); return g.put(g.props ? 'prop/' + name : more.stand, ...m.slice(0, 3), Math.atan2(c, -s), {...more, scale: [1, L / W, kz]}); }
    const got = g.props?.of(g, 'prop/' + name, more), flat = got?.kind ?? more.stand;
    // Not a name that begins with prop/: put() would look for an object so called,
    // find none and set down a stand-in.
    const [c, s] = line.D(0), mark = hash(local.map(p => p.map(v => Math.round(v * 500)).join()).join(' ') + `|${W}|${kz.toFixed(3)}|${lean.toFixed(3)}`);
    const bend = flat => {
      const key = `bent/${flat}^${mark}`; if (g.kinds?.byId.has('kind/' + key)) return key;
      const from = g.kinds?.byId.get('kind/' + flat); if (!from) throw Error(`${flat} has not been drawn, so it cannot be bent`);
      const own = lineOf(local), t = g.kinds, {name: label, evidence, status, ship, note} = from, list = [from.from, from.to];
      g.kind(key, {label, evidence, status, ship, note, material: from.material}, k => {
        const at = new Map(), mine = k.material;
        for (let i = list[0]; i < list[1]; i++) {
          const v = t.idx[i];
          if (!at.has(v)) { const q = bent(own, {W, kz, lean}, t.pos.slice(v * 3, v * 3 + 3), t.nrm.slice(v * 3, v * 3 + 3)); k.material = t.vmat[v]; at.set(v, k.vertex(q.p, q.n, t.uv.slice(v * 2, v * 2 + 2))); }
          k.idx.push(at.get(v));
        }
        k.material = mine;
      });
      const made = g.kinds.byId.get('kind/' + key); if (got?.name && !got.stand) made.prop = got.name;
      // Its near and far forms are bent with it.
      if (from.forms) made.forms = Object.fromEntries(Object.entries(from.forms).map(([k, f]) => [k, {...f, kind: bend(f.kind)}]));
      return key;
    };
    const set = g.put(bend(flat), ...way[0].slice(0, 3), Math.atan2(s, c));
    if (got) g.props.settle(g, set, got);
    return set;
  } finally { g.stack = stack; }
}

// Repeats a band of one breadth along `path`, stretched a little so that a
// whole number fits. `pitch` is the length one repeat has here, if not as drawn.
export function repeat(g, name, path, {size, pitch = size[0], closed = false, ends, ...more}) {
  if (!closed) path = between(path, ends);
  // It is cut at every sharp corner, where the joiner cuts it too.
  const turnAt = i => { const [a, b, c] = [path[i - 1], path[i], path[i + 1]]; return Math.abs(Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]))); };
  if (!closed) for (let i = 1; i < path.length - 1; i++) if (turnAt(i) > .6) { repeat(g, name, path.slice(0, i + 1), {size, pitch, ...more}); repeat(g, name, path.slice(i), {size, pitch, ...more}); return; }
  const p = closed ? [...path, path[0]] : path, line = lineOf(p), n = Math.max(1, Math.round(p.slice(1).reduce((s, q, i) => s + Math.hypot(...[0, 1, 2].map(k => q[k] - p[i][k])), 0) / pitch)) /* counted along the slope (#1728) */, marks = [0]; for (let i = 1; i < p.length; i++) marks.push(marks[i - 1] + dist(p[i - 1], p[i]));
  for (let i = 0; i < n; i++) {
    const a = line.total * i / n, b = line.total * (i + 1) / n;
    along(g, name, [line.P(a), ...p.filter((_, k) => marks[k] > a + .004 && marks[k] < b - .004), line.P(b)], {size, ...more});
  }
}
