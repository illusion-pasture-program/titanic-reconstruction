// Things that occur in more than one place: windows, doors, rails, lamps.
// Each is drawn in its own small frame, x along the wall, y inward, z up.
import {place, mix} from './core.mjs';
import {freeEdge} from './free-edge.mjs';

// Frame for something set in a wall that runs from p towards q, with the
// weather on the right of travel. `s` is the distance along, `z` its foot.
export function onWall(p, q, s, z) {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / d, (q[1] - p[1]) / d];
  return place(p[0] + e[0] * s, p[1] + e[1] * s, z, Math.atan2(e[1], e[0]));
}

// The pieces round an opening x0..x1, z0..z1 as a joiner puts them together: one section,
// mitred in every corner (owner's note 93: they met end to end). `wide` outward from the
// opening, or inward if negative; y0 to y1 thick, its arrises taken off by `b`. `foot`: no
// piece below, the sides stand on z0. For every frame, sash and architrave of flat stuff.
// `mid`: where in its thickness a shut leaf stands, one place or its two faces. There the sides have points of
// their own. With none, the day of the one side ran past the leaf to the other: a white bar over the shut door of
// an officer's cabin (walk-2, 83). A point between the faces takes light through the slot; at the faces each sees its own room (74).
export function mitred(g, x0, z0, x1, z1, wide, y0, y1, {b = .006, foot = false, mid = null} = {}) {
  const [o0, o1] = [Math.min(-wide, 0), Math.max(-wide, 0)], e = Math.min(b, (o1 - o0) / 3, (y1 - y0) / 3), at = mid === null ? [] : [mid].flat(), on = (o, l) => l.map(y => [o, y]), sec = e > 0 ? [[o0 + e, y0], [o1 - e, y0], [o1, y0 + e], ...on(o1, at), [o1, y1 - e], [o1 - e, y1], [o0 + e, y1], [o0, y1 - e], ...on(o0, at.toReversed()), [o0, y0 + e], [o0 + e, y0]] : [[o0, y0], [o1, y0], [o1, y1], [o0, y1], [o0, y0]];
  const path = foot ? [[x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [x0, 0, z0]] : [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]];
  g.mould(sec, path, {closed: !foot, up: [0, 1, 0]});
}

// Wood or metal sash with glass. Origin at the middle of the sill.
export function sash(g, w, h, {frame = .055, depth = .05, set = .03, transom = 0, mullions = 0, wood = 'teakTrim', glass = 'glass', architrave = 0} = {}) {
  const b = .006, x0 = -w / 2, x1 = w / 2;
  g.mat(wood);
  mitred(g, x0, 0, x1, h, -frame, set, set + depth, {b});
  if (transom) g.box([x0 + frame, set + .004, transom - frame * .35], [x1 - frame, set + depth - .004, transom + frame * .35], {bevel: b});
  for (let i = 1; i <= mullions; i++) {
    const x = mix(x0, x1, i / (mullions + 1));
    g.box([x - frame * .3, set + .004, frame], [x + frame * .3, set + depth - .004, h - frame], {bevel: b});
  }
  if (architrave) {
    const a = architrave, t = .022;
    // Sides and head in a mitre; the sides stand on the sill, which runs on past them.
    mitred(g, x0, 0, x1, h, a, -t, 0, {b, foot: true});
    g.box([x0 - a - .012, -t * 1.6, -a], [x1 + a + .012, 0, 0], {bevel: b});
    // Wood on the reveal between architrave and sash. The corners of the bare reveal touch both, so no light came there and it was black.
    if (set > .004) { const e = .006; g.box([x0, 0, 0], [x0 + e, set, h], {skip: '-x-y+y-z+z', step: 9}); g.box([x1 - e, 0, 0], [x1, set, h], {skip: '+x-y+y-z+z', step: 9}); g.box([x0 + e, 0, h - e], [x1 - e, set, h], {skip: '-x+x-y+y+z', step: 9}); g.box([x0 + e, 0, 0], [x1 - e, set, e], {skip: '-x+x-y+y-z', step: 9}); }
  }
  if (glass) pane(g, x0 + frame * .8, x1 - frame * .8, frame * .8, h - frame * .8, set + depth * .5, glass);
}

// A window of the glazed promenade of A, from the middle of its sill, outside at y 0. The frame lies flush in
// the plate: .03 back, as it stood, it threw a line of shade round every window that no print has. Of a sash
// that is wound down (WOUND_DOWN in side.mjs) the head rail shows over the sill: inferred, as is what holds it.
export function promenadeWindow(g, w, h, down, f = .035) {
  sash(g, w, h, {frame: f, wood: 'white', depth: .040, set: .003, glass: down ? '' : 'glass'});
  if (down) { g.mat('white'); g.box([-w / 2 + f + .002, .012, f - .004], [w / 2 - f - .002, .032, f + .018], {bevel: .003}); }
}

// Glass faces outward; figured glass takes its picture from 0..1 across it.
export function pane(g, x0, x1, z0, z1, y, glass) {
  g.mat(glass);
  g.quad([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], {step: .3, uv: (s, t) => [s / (x1 - x0), t / (z1 - z0)]});
}

export function door(g, w, h, {wood = 'teakTrim', light = false, leaves = 1} = {}) {
  const b = .006;
  g.mat(wood);
  mitred(g, -w / 2, 0, w / 2, h, .05, -.02, .06, {b, foot: true, mid: [.012, .05]});
  // A leaf shuts over a sill. The lit floor of the next room stood in the 10 mm under it, a white line along the
  // foot of every such door (walk-2, 74 and 179); round its edges 4 mm were open, now 2. The sill is inferred.
  g.box([-w / 2, -.018, -.02], [w / 2, .058, .0088], {bevel: .003, skip: '-z'});
  // A thin strip on it closes the last 1.2 mm under the leaf (184, inferred).
  g.box([-w / 2, .026, .0086], [w / 2, .036, .0115], {skip: '-z'});
  for (let k = 0; k < leaves; k++) {
    // The frame is rebated: shut, the leaf lies LET deep in it at both sides and at the head, as a joiner fits it. A slot
    // of 2 mm beside it and of 5 over it went straight through, and the next room shone in it (walk-2, 184).
    const a = mix(-w / 2, w / 2, k / leaves) + .002, c = mix(-w / 2, w / 2, (k + 1) / leaves) - .002, s = .1, LET = .003, a0 = k ? a : -w / 2 - LET, c1 = k < leaves - 1 ? c : w / 2 + LET, top = h + LET;
    g.leaf([a, .03], [c, .03], leaves > 1 ? 'ab'[k] : '', () => {
    // A tongue on the first of two leaves fills the 4 mm between them, and ends in the other (inferred).
    if (!k && leaves > 1) g.box([c - .004, .025, .01], [c + .007, .037, h - .006], {});
    g.box([a0, .012, .01], [a + s, .05, top], {bevel: b});
    g.box([c - s, .012, .01], [c1, .05, top], {bevel: b});
    for (const [u, v] of [[.01, .24], [h * .44, h * .44 + .12], [h - .115, top]]) g.box([a + s, .012, u], [c - s, .05, v], {bevel: b});
    // In the room the panel comes up to the bevel of its frame. It stood 4 mm lower, and the narrow edge
    // that showed there took the day from outside, twenty times too much: a bright line round every panel.
    const face = .05 - b; g.box([a + s, .026, .24], [c - s, face, h * .44], {});
    if (light) { pane(g, a + s, c - s, h * .44 + .12, h - .115, .03, typeof light === 'string' ? light : 'glass'); g.mat(wood); }
    else g.box([a + s, .026, h * .44 + .12], [c - s, face, h - .115], {});
    // On its other side the panel lies back, and there the same edge shone (walk-2, 83). A small bead stands before it,
    // so far out that its bevel ends within that of the stile: at .0175 a hair of the edge still shone (74).
    for (const [lo, hi] of [[.24, h * .44], ...(light ? [] : [[h * .44 + .12, h - .115]])]) {
      // It ends .2 mm before the panel, and has no bevel at its back: that lay .2 mm behind the panel's face, took the
      // day of the cabin there and carried it out as a pink line along the bead (184). At its outer side it goes 2 mm into the stile.
      const y = [.0145, .0258], n = .011, e = .002; for (const [x0, x1] of [[a + s - e, a + s + n], [c - s - n, c - s + e]]) g.box([x0, y[0], lo - e], [x1, y[1], hi + e], {skip: '+y', bevel: 0});
      for (const [z0, z1] of [[lo - e, lo + n], [hi - n, hi + e]]) g.box([a + s + n, y[0], z0], [c - s - n, y[1], z1], {skip: '+y', bevel: 0});
    }
    g.mat('brass');
    const x = (leaves > 1 ? k : freeEdge(g, a, c, .03) === a) ? a + .05 : c - .05;
    g.at(place(x, .012, h * .47), () => g.tube([[0, 0, 0], [0, -.035, 0], [0, -.05, 0]], t => t < .4 ? .008 : .022, 8, {caps: true}));
    g.mat(wood);
    });
  }
}

// Open rail of stanchions and rods along a path of [x, y, z].
export function railing(g, path, {height = 1.05, rods = 3, every = 1.5, mat = 'white', cap, r = .017} = {}) {
  g.mat(mat);
  for (let k = 1; k <= rods + (cap ? 0 : 1); k++) {
    const z = height * k / (rods + 1);
    g.tube(path.map(p => [p[0], p[1], p[2] + z]), k === rods + 1 ? r * 1.15 : r * .75, 6);
  }
  if (cap) { g.mat(cap); g.mould([[.045, height - .03], [.045, height + .01], [.02, height + .025], [-.02, height + .025], [-.045, height + .01], [-.045, height - .03], [.045, height - .03]], path); g.mat(mat); }
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(l / every));
    for (let j = i === 1 ? 0 : 1; j <= n; j++) {
      const t = j / n, p = [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
      g.tube([p, [p[0], p[1], p[2] + height]], r, 6);
      g.at(place(...p), () => g.turn([[0, 0], [.05, 0], [.05, .015], [.02, .03]], 8));
    }
  }
}

// Capped edge along the head of a bulwark.
export const cap = (g, path, {w = .09, t = .035, mat = 'brownTrim'} = {}) => {
  g.mat(mat);
  g.mould([[-w / 2, 0], [w / 2, 0], [w / 2 + .008, t * .5], [w / 2 - .006, t], [-w / 2 + .006, t], [-w / 2 - .008, t * .5], [-w / 2, 0]].reverse(), path);
};

export function porthole(g, r, {rim = 'white', h = r} = {}) {
  // Origin at the centre, face towards -y. `h` makes it oval.
  const N = 20, ring = (k, y) => Array.from({length: N}, (_, j) => { const t = -j / N * 2 * Math.PI; return [(r + k) * Math.cos(t), y, (h + k) * Math.sin(t)]; });
  g.mat(rim);
  g.loft([ring(.045, .004), ring(.04, -.022), ring(.008, -.024), ring(-.002, .0)], {closeU: true, creaseRow: [1, 2]});
  g.mat('glass');
  const c = g.vertex([0, -.004, 0], [0, -1, 0], [.5, .5]), v = ring(0, -.004).map(p => g.vertex(p, [0, -1, 0], [p[0], p[2]]));
  v.forEach((a, j) => g.tri(c, v[(j + 1) % N], a));
  g.mat('dark');
  const d = g.vertex([0, -.001, 0], [0, -1, 0], [.5, .5]), w = ring(0, -.001).map(p => g.vertex(p, [0, -1, 0], [p[0], p[2]]));
  w.forEach((a, j) => g.tri(d, w[(j + 1) % N], a));
}

export const line = (g, a, b, r = .014, mat = 'wire', sag = 0) => {
  g.mat(mat);
  const n = sag ? 10 : Math.max(2, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 4));
  g.tube(Array.from({length: n + 1}, (_, i) => { const t = i / n; return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t) - 4 * sag * t * (1 - t)]; }), r, 5);
};
