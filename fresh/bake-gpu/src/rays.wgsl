// The rays of the light baker, on the graphics card. What each step does and why
// is told in fresh/bake/src (gather.rs, windows.rs, points.rs, plain.rs); the
// names here are the same. Two things differ, because rays cost little here:
//   - no light is kept on patches. Where a ray lands, lamps, sun and windows
//     are asked on the spot, so nothing is smeared over a patch;
//   - a ray that is followed further reads what the first round found as soon
//     as it may, also after its second landing.
// Glass and solid things are two groups in the tree: 1 solid, 2 glass.
enable wgpu_ray_query;

struct Mat { albedo: vec4f, pass_: vec4f }
struct Lamp { p: vec3f, radius: f32, color: vec3f, group: u32 }
struct Port { p: vec3f, radius: f32, n: vec3f, pad: f32, color: vec3f, pad2: f32 }
// flags: 1 sky, 2 daylight on the side of n, 4 on the other.
struct Window { p: vec3f, area: f32, n: vec3f, wide: f32, first: u32, count: u32, flags: u32, pad: u32 }
struct Group { p: vec3f, power: f32, first: u32, count: u32, pad: vec2u }
struct Glow { p: vec3f, size: f32, n: vec3f, pad: f32, out: vec3f, pad2: f32 }
struct Set {
  seen_lo: vec4f, seen_dim: vec4u, group_lo: vec4f, group_dim: vec4u,
  sun: vec4f, sun_color: vec4f, zenith: vec4f, horizon: vec4f, sea: vec4f,
  solid: u32, points: u32, deck: u32, panes: u32,
  ask: u32, share: f32, next: f32, box_side: f32,
  box_lo: vec2i, box_dim: vec2u,
  direct: u32, glass: u32, frost: u32, once: u32, // panes in all; whether any of them is frosted; by_port()
}

@group(0) @binding(0) var tree: acceleration_structure;
@group(0) @binding(1) var<uniform> given: Set;
@group(0) @binding(2) var<storage, read> pos: array<f32>;
@group(0) @binding(3) var<storage, read> tris: array<vec4u>;
@group(0) @binding(4) var<storage, read> pane: array<u32>;
@group(0) @binding(5) var<storage, read> mats: array<Mat>;
@group(0) @binding(6) var<storage, read> lamps: array<Lamp>;
@group(0) @binding(7) var<storage, read> ports: array<Port>;
@group(0) @binding(8) var<storage, read> windows: array<Window>;
@group(0) @binding(9) var<storage, read> parts: array<vec2u>;
@group(0) @binding(10) var<storage, read> seen_at: array<u32>;
@group(0) @binding(11) var<storage, read> seen: array<u32>;
@group(0) @binding(12) var<storage, read> groups: array<Group>;
@group(0) @binding(13) var<storage, read> group_at: array<u32>;
@group(0) @binding(14) var<storage, read> group_list: array<u32>;
@group(0) @binding(15) var<storage, read> glows: array<Glow>;
@group(0) @binding(16) var<storage, read> stand: array<vec4f>;   // from where a point looks; half
@group(0) @binding(17) var<storage, read> slope: array<vec4f>;   // its normal; step
@group(0) @binding(18) var<storage, read> known: array<vec2u>;
@group(0) @binding(19) var<storage, read> column: array<u32>;
@group(0) @binding(20) var<storage, read> box_z: array<i32>;
@group(0) @binding(21) var<storage, read> box_point: array<u32>;
@group(0) @binding(22) var<storage, read> some: array<vec4f>;    // soft day, buried; soft lamp, reach
// Beside `seen`, for windows: what they could give their box, summed up along
// the list. Below nothing: a window is close, and rays all round help.
@group(0) @binding(23) var<storage, read> gives: array<f32>;
@group(1) @binding(0) var<storage, read> work: array<u32>;
@group(1) @binding(1) var<storage, read_write> done: array<f32>;
@group(1) @binding(2) var<uniform> job: vec4u;                     // how many items

const PI = 3.14159265358979;
const NONE = 0xffffffffu;
const CLOSE = 0.4;
const NARROW = 0.12;
const BESIDE = 1.3;
const TINY = 0.12;
const FAR = 600.0;

// ---- chance
var<private> luck_: u32;
fn mix32(v: u32) -> u32 { let s = v * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
fn luck(a: u32, salt: u32) { luck_ = mix32(a ^ mix32(salt + 0x9E3779B9u)); }
fn rnd() -> f32 { luck_ = luck_ * 747796405u + 2891336453u; let w = ((luck_ >> ((luck_ >> 28u) + 4u)) ^ luck_) * 277803737u; return f32(((w >> 22u) ^ w) >> 8u) / 16777216.0; }

// ---- shapes
fn at(i: u32) -> vec3f { return vec3f(pos[i * 3u], pos[i * 3u + 1u], pos[i * 3u + 2u]); }
fn whole(c: vec3f) -> f32 { return c.x + c.y + c.z; }
fn across(n: vec3f) -> mat2x3f {
  let s = select(1.0, -1.0, n.z < 0.0); let a = -1.0 / (s + n.z); let b = n.x * n.y * a;
  return mat2x3f(vec3f(1.0 + s * n.x * n.x * a, s * b, -s * n.x), vec3f(b, s + n.y * n.y * a, -n.y));
}
fn lobe_uv(n: vec3f, u: f32, v: f32) -> vec3f {
  let r = sqrt(u); let f = 2.0 * PI * v; let m = across(n);
  return normalize(m[0] * (r * cos(f)) + m[1] * (r * sin(f)) + n * sqrt(max(0.0, 1.0 - u)));
}
fn lobe(n: vec3f) -> vec3f { let u = rnd(); let v = rnd(); return lobe_uv(n, u, v); }
fn lobe_row(n: vec3f, i: u32, total: u32, spin: vec2f) -> vec3f {
  // i * .618034 with its whole turns taken off by whole numbers: f32 alone is too coarse.
  return lobe_uv(n, fract((f32(i) + 0.5) / f32(total) + spin.x), fract(f32(i * 2654435769u) / 4294967296.0 + spin.y));
}

// ---- rays
struct Hit { t: f32, tri: u32, u: f32, v: f32 }
fn solid(o: vec3f, d: vec3f, far: f32) -> Hit {
  var q: ray_query;
  rayQueryInitialize(&q, tree, RayDesc(RAY_FLAG_FORCE_OPAQUE, 1u, 0.0, far, o, d));
  while (rayQueryProceed(&q)) {}
  let h = rayQueryGetCommittedIntersection(&q);
  if (h.kind == RAY_QUERY_INTERSECTION_NONE) { return Hit(far, NONE, 0.0, 0.0); }
  return Hit(h.t, h.primitive_index, h.barycentrics.x, h.barycentrics.y);
}
fn shut(o: vec3f, d: vec3f, far: f32) -> bool {
  var q: ray_query;
  rayQueryInitialize(&q, tree, RayDesc(RAY_FLAG_FORCE_OPAQUE | RAY_FLAG_TERMINATE_ON_FIRST_HIT, 1u, 0.0, far, o, d));
  while (rayQueryProceed(&q)) {}
  return rayQueryGetCommittedIntersection(&q).kind != RAY_QUERY_INTERSECTION_NONE;
}

// Frosted glass (`spread` of a stuff, pass_.w) is no hole one looks through: what
// falls on its far side comes out on the near one evenly to all sides. So a ray
// ends there. `stop`: how far off the first such pane is, FAR if there is none;
// `day`, `lamp`: what it sends this way. Panes behind it are not on the way.
struct Glass { left: vec3f, sky: bool, aim: bool, chance: f32, stop: f32, day: vec3f, lamp: vec3f }
// Where in a list, which is sorted, or NONE.
fn in_list(k: u32, list: vec2u) -> u32 {
  var a = list.x; var b = list.y; while (a < b) { let m = (a + b) / 2u; if (seen[m] < k) { a = m + 1u; } else { b = m; } }
  return select(NONE, a, a < list.y && seen[a] == k);
}
// All panes on the way, each face told once by the tree. `kind`: 0 only their
// colour; 1 the chance of windows aimed at (kind 2 of the lists); 2 that of
// panes with daylight behind them (kind 3 of the lists); 3 as 1, but by what the
// windows give the whole box (`gives`). `sky`, `aim`: whether one of either
// list was crossed.
fn panes(o: vec3f, d: vec3f, far: f32, n: vec3f, cell: u32, kind: u32) -> Glass {
  var at = far; var g = panes_to(o, d, far, n, cell, kind, &at);
  if (at >= far) { g.stop = FAR; return g; }
  // Met in no order, so what lay behind the frosted one has to be left out.
  var same = at * 1.00001 + 1e-4; let stop = at; g = panes_to(o, d, min(same, far), n, cell, kind, &same); g.stop = stop; return g;
}
fn unpack(v: u32) -> vec3f { return vec3f(f32(v & 255u), f32((v >> 8u) & 255u), f32((v >> 16u) & 255u)) * exp2(f32(v >> 24u) - 136.0); }
fn panes_to(o: vec3f, d: vec3f, far: f32, n: vec3f, cell: u32, kind: u32, stop: ptr<function, f32>) -> Glass {
  var g = Glass(vec3f(1.0), false, false, 0.0, FAR, vec3f(0.0), vec3f(0.0));
  var met: array<f32, 12>; var many = 0u;
  var q: ray_query;
  rayQueryInitialize(&q, tree, RayDesc(RAY_FLAG_FORCE_NO_OPAQUE, 2u, 0.0, far, o, d));
  while (rayQueryProceed(&q)) {
    let h = rayQueryGetCandidateIntersection(&q);
    let i = given.solid + h.primitive_index;
    // A pane drawn from both sides is one pane.
    var again = false; for (var k = 0u; k < min(many, 12u); k++) { if (abs(met[k] - h.t) < 1e-3) { again = true; } }
    let stuff = mats[tris[i].w].pass_;
    if (stuff.w > 0.5) {
      if (h.t < *stop) {
        *stop = h.t; let a = at(tris[i].x); let m = cross(at(tris[i].y) - a, at(tris[i].z) - a);
        let k = given.glass + h.primitive_index * 4u + select(2u, 0u, dot(m, d) > 0.0); g.day = unpack(pane[k]); g.lamp = unpack(pane[k + 1u]);
      }
    } else if (!again) { g.left *= stuff.rgb; met[many % 12u] = h.t; many++; }
    if (cell == NONE) { continue; }
    let w = pane[h.primitive_index]; if (w == NONE) { continue; }
    let range = vec3u(seen_at[cell * 4u + 2u], seen_at[cell * 4u + 3u], seen_at[cell * 4u + 4u]);
    let sky = in_list(w, range.xy); var aim = false; if (kind == 2u) { aim = in_list(w, range.yz) != NONE; }
    g.sky |= sky != NONE; g.aim |= aim;
    if ((kind == 1u && sky != NONE) || (kind == 2u && aim) || (kind == 3u && sky != NONE)) {
      let a = at(tris[i].x); let m = normalize(cross(at(tris[i].y) - a, at(tris[i].z) - a));
      var give: f32; if (kind == 1u) { give = window_gives(w, o, n); } else if (kind == 2u) { give = aim_gives(w, o, n); } else { give = abs(gives[sky]); if (sky > range.x) { give -= abs(gives[sky - 1u]); } }
      g.chance += give * h.t * h.t / (windows[w].area * max(abs(dot(m, d)), 1e-4));
    }
  }
  return g;
}
fn clear(o: vec3f, d: vec3f, far: f32) -> vec3f {
  if (shut(o, d, far)) { return vec3f(0.0); }
  let g = panes(o, d, far, vec3f(0.0), NONE, 0u); return select(g.left, vec3f(0.0), g.stop < FAR);
}
// Whether a pane `t` away can be seen and has the sky behind it, or is frosted.
fn way_open(o: vec3f, d: vec3f, t: f32) -> bool {
  if (given.frost > 0u) { let g = panes(o, d, FAR, vec3f(0.0), NONE, 0u); if (g.stop < FAR) { return t <= g.stop + 0.003 && whole(g.left) > 0.0 && !shut(o, d, g.stop - 0.001); } }
  return whole(clear(o, d, FAR)) > 0.0;
}

fn cell_of(p: vec3f) -> u32 {
  let c = vec3i(floor((p - given.seen_lo.xyz) / given.seen_lo.w));
  if (any(c < vec3i(0)) || any(c >= vec3i(given.seen_dim.xyz))) { return NONE; }
  return (u32(c.z) * given.seen_dim.y + u32(c.y)) * given.seen_dim.x + u32(c.x);
}

// ---- lights
fn sky(d: vec3f) -> vec3f { if (d.z < 0.0) { return given.sea.rgb; } let k = 1.0 - pow(d.z, 0.45); return given.zenith.rgb * (1.0 - k) + given.horizon.rgb * k; }
fn sunlight(p: vec3f, n: vec3f) -> vec3f {
  let c = dot(n, given.sun.xyz); if (c <= 0.0 || whole(given.sun_color.rgb) <= 0.0) { return vec3f(0.0); }
  let j = vec3f(rnd(), rnd(), rnd()) - 0.5;
  return given.sun_color.rgb * clear(p, normalize(given.sun.xyz + j * 0.012), 500.0) * c;
}
fn one_lamp(k: u32, p: vec3f, n: vec3f) -> vec3f {
  let j = vec3f(rnd(), rnd(), rnd()) - 0.5; let l = lamps[k];
  let d = l.p + j * 2.0 * l.radius - p; let d2 = dot(d, d); if (d2 > 900.0) { return vec3f(0.0); }
  let far = sqrt(d2); let w = d / far; let c = dot(n, w); if (c <= 0.0) { return vec3f(0.0); }
  return l.color * clear(p, w, max(far - 0.02, 0.0)) * (c / max(d2, 0.04));
}
// Whether a look goes out through the disc of a side light (g.port). one_port() asks for the sky there already,
// so without this every such light gives its sky twice, and as bright high up as at the horizon. Found by the sum
// of the light in the passage of C at x 164: 12,260 lumen, and 9,290 with it. Off unless BAKE_PORTS_ONCE=1, for it
// takes two fifths of the daylight from B-58, whose look the owner praised. fresh/bake does not have it.
fn by_port(o: vec3f, d: vec3f, cell: u32) -> bool {
  if (given.once == 0u || cell == NONE) { return false; }
  for (var j = seen_at[cell * 4u + 1u]; j < seen_at[cell * 4u + 2u]; j++) {
    let l = ports[seen[j]]; let e = dot(l.n, d); if (e >= 0.0) { continue; }
    let t = dot(l.p - o, l.n) / e; let q = o + d * t - l.p; if (t > 0.0 && dot(q, q) <= l.radius * l.radius) { return true; }
  }
  return false;
}
fn one_port(k: u32, p: vec3f, n: vec3f) -> vec3f {
  let l = ports[k]; let a = rnd() * 2.0 * PI; let r = l.radius * sqrt(rnd());
  let t = normalize(vec3f(-l.n.y, l.n.x, 0.0)); let up = cross(l.n, t);
  let d = l.p + t * (r * cos(a)) + up * (r * sin(a)) - p; let d2 = dot(d, d); let far = sqrt(d2); let w = d / far; let c = dot(n, w); let e = -dot(l.n, w);
  if (c <= 0.0 || e <= 0.0) { return vec3f(0.0); }
  var from_sky = select((given.horizon.rgb + given.sea.rgb) * 0.5, given.horizon.rgb, w.z >= 0.0); if (given.once > 0u) { from_sky = sky(w); }
  return l.color * from_sky * clear(p, w, max(far - 0.03, 0.0)) * (c * e * l.radius * l.radius / max(d2, 0.03));
}

// A place on a window, x of the way through its area.
struct Place { p: vec3f, n: vec3f }
fn on_window(k: u32, x: f32, u0: f32, v0: f32) -> Place {
  let w = windows[k]; let want = x * w.area; var a = 0u; var b = w.count - 1u;
  while (a < b) { let m = (a + b) / 2u; if (bitcast<f32>(parts[w.first + m].x) < want) { a = m + 1u; } else { b = m; } }
  let t = tris[parts[w.first + a].y]; let p = at(t.x); let e = at(t.y) - p; let f = at(t.z) - p;
  var u = u0; var v = v0; if (u + v > 1.0) { u = 1.0 - u; v = 1.0 - v; }
  return Place(p + e * u + f * v, normalize(cross(e, f)));
}
fn off_window(k: u32, side: f32) -> Place {
  let x = rnd(); let u = rnd(); let v = rnd(); let q = on_window(k, x, u, v);
  let n = q.n * select(side, -side, dot(q.n, windows[k].n) < 0.0); return Place(q.p + n * 0.003, n);
}
fn window_gives(k: u32, p: vec3f, n: vec3f) -> f32 {
  let w = windows[k]; let d = w.p - p; let d2 = dot(d, d); let far = max(sqrt(d2), 1e-3); let up = dot(d, n) + w.wide; if (up <= 0.0) { return 0.0; }
  return w.area * clamp(up / far, 0.0, 1.0) * min(abs(dot(d, w.n)) / far + 0.1, 1.0) / (d2 + w.area);
}
fn aim_gives(k: u32, p: vec3f, n: vec3f) -> f32 {
  let w = windows[k]; let off = dot(w.p - p, w.n);
  if (!(((w.flags & 2u) != 0u && off > -0.02) || ((w.flags & 4u) != 0u && off < 0.02))) { return 0.0; }
  return window_gives(k, p, n);
}

struct Through { sum: vec3f, hidden: u32, sent: u32 }
// `aim`: how far off the place aimed at is, 0 for a ray sent round at random. One
// aimed at a pane behind a frosted one gives nothing: `chance` leaves it out too.
fn look(p: vec3f, n: vec3f, d: vec3f, aim: f32, cell: u32, most: f32, total: f32, round: f32, r: ptr<function, Through>) {
  let c = dot(n, d); if (c <= 0.0) { return; }
  let closed = shut(p, d, FAR); if (closed && given.frost == 0u) { (*r).hidden++; return; }
  let g = panes(p, d, FAR, n, cell, 1u); var light = sky(d);
  if (g.stop < FAR) { if (closed && shut(p, d, g.stop - 0.001)) { (*r).hidden++; return; } if (aim > g.stop + 0.003) { return; } light = g.day; }
  else if (closed) { (*r).hidden++; return; }
  if (g.chance <= 0.0) { return; }
  (*r).sum += light * g.left * (c / PI / (most * g.chance / total + round * c / PI));
}
fn through_windows(p: vec3f, n: vec3f, most: u32) -> Through {
  var r = Through(vec3f(0.0), 0u, 0u); let cell = cell_of(p); if (cell == NONE) { return r; }
  let a = seen_at[cell * 4u + 2u]; let b = seen_at[cell * 4u + 3u]; if (a == b) { return r; }
  var total = 0.0; var near = false;
  for (var i = a; i < b; i++) { let k = seen[i]; let g = window_gives(k, p, n); total += g; if (g > 0.0) { let d = windows[k].p - p; if (dot(d, d) < 4.0 * windows[k].wide * windows[k].wide) { near = true; } } }
  if (total <= 0.0) { return r; }
  let round = select(0u, max(most / 3u, 1u), near);
  let turn = vec2f(rnd(), rnd()); let step = total / f32(most); var next = rnd() * step; var before = 0.0;
  for (var i = a; i < b; i++) {
    let k = seen[i]; let g = window_gives(k, p, n);
    while (next < before + g && g > 0.0 && r.sent < most) {
      let x = clamp((next - before) / g, 0.0, 1.0); next += step; r.sent++;
      let q = on_window(k, x, fract(turn.x + f32(r.sent) * 0.754878), fract(turn.y + f32(r.sent) * 0.56984));
      look(p, n, normalize(q.p - p), length(q.p - p), cell, f32(most), total, f32(round), &r);
    }
    before += g;
  }
  let hidden = r.hidden; let spin = vec2f(rnd(), rnd());
  for (var i = 0u; i < round; i++) { look(p, n, lobe_row(n, i, round, spin), 0.0, cell, f32(most), total, f32(round), &r); }
  r.hidden = hidden; return r;
}

// The same by one ray, for places where a ray landed. Windows are chosen by what
// they could give the whole box: under a dome of a thousand panes it takes ten
// steps to choose one, not a thousand.
fn through_one(p: vec3f, n: vec3f, cell: u32) -> vec3f {
  let a = seen_at[cell * 4u + 2u]; let b = seen_at[cell * 4u + 3u]; if (a == b) { return vec3f(0.0); }
  let total = abs(gives[b - 1u]); let round = select(0.0, 1.0, gives[b - 1u] < 0.0); let want = rnd() * total;
  var lo = a; var hi = b - 1u; while (lo < hi) { let m = (lo + hi) / 2u; if (abs(gives[m]) <= want) { lo = m + 1u; } else { hi = m; } }
  let x = rnd(); let u = rnd(); let v = rnd(); let q = on_window(seen[lo], x, u, v); var sum = one_look(p, n, normalize(q.p - p), length(q.p - p), cell, total, round);
  if (round > 0.0) { sum += one_look(p, n, lobe(n), 0.0, cell, total, round); }
  return sum;
}
fn one_look(p: vec3f, n: vec3f, d: vec3f, aim: f32, cell: u32, total: f32, round: f32) -> vec3f {
  let c = dot(n, d); if (c <= 0.0) { return vec3f(0.0); } let closed = shut(p, d, FAR); if (closed && given.frost == 0u) { return vec3f(0.0); }
  let g = panes(p, d, FAR, n, cell, 3u); if (g.chance <= 0.0) { return vec3f(0.0); } var light = sky(d);
  if (g.stop < FAR) { if (aim > g.stop + 0.003 || (closed && shut(p, d, g.stop - 0.001))) { return vec3f(0.0); } light = g.day; } else if (closed) { return vec3f(0.0); }
  return light * g.left * (c / PI / (g.chance / total + round * c / PI));
}

fn lamp_gives(k: u32, p: vec3f, n: vec3f) -> f32 {
  let l = lamps[k]; let q = l.p - p; let w = (l.color.x + l.color.y) / max(dot(q, q), 0.3); return select(w, 0.0, w < 1e-5 || dot(q, n) <= -l.radius);
}
struct Two { day: vec3f, lamp: vec3f }
// Straight light at one place, by one ray to a lamp chosen by what it could
// give. Lamps of group `skip` have been asked for already.
fn direct_at(p: vec3f, n: vec3f, skip: u32) -> Two {
  var g = Two(sunlight(p, n), vec3f(0.0));
  let cell = cell_of(p); if (cell == NONE) { return g; } g.day += through_one(p, n, cell);
  let a = seen_at[cell * 4u]; let b = seen_at[cell * 4u + 1u]; let c = seen_at[cell * 4u + 2u];
  if (c > b) { let k = min(u32(rnd() * f32(c - b)), c - b - 1u); g.day += one_port(seen[b + k], p, n) * f32(c - b); }
  var total = 0.0; var chosen = NONE; var weight = 0.0;
  for (var i = a; i < b; i++) {
    let k = seen[i]; if (skip != NONE && lamps[k].group == skip) { continue; }
    let w = lamp_gives(k, p, n); if (w <= 0.0) { continue; }
    total += w; if (rnd() * total < w) { chosen = k; weight = w; }
  }
  if (chosen != NONE) { g.lamp = one_lamp(chosen, p, n) * (total / weight); }
  return g;
}

// ---- groups of lamps and the bright places beside them
fn group_range(p: vec3f) -> vec2u {
  let c = vec3i(floor((p - given.group_lo.xyz) / given.group_lo.w)); if (any(c < vec3i(0)) || any(c >= vec3i(given.group_dim.xyz))) { return vec2u(0u); }
  let i = (u32(c.z) * given.group_dim.y + u32(c.y)) * given.group_dim.x + u32(c.x); return vec2u(group_at[i], group_at[i + 1u]);
}
fn group_near(p: vec3f) -> u32 {
  let r = group_range(p); var best = BESIDE * BESIDE; var g = NONE;
  for (var i = r.x; i < r.y; i++) { let k = group_list[i]; let d = groups[k].p - p; let d2 = dot(d, d); if (d2 < best) { best = d2; g = k; } }
  return g;
}
struct Asked { g: array<u32, 6>, many: u32 }
fn asked_from(p: vec3f, n: vec3f) -> Asked {
  var a: Asked; if (given.ask == 0u) { return a; }
  var w: array<f32, 6>; let r = group_range(p);
  for (var i = r.x; i < r.y; i++) {
    let k = group_list[i]; let g = groups[k]; let d = g.p - p; if (dot(d, n) < -BESIDE || g.count == 0u) { continue; }
    let v = g.power / max(dot(d, d), 0.3); if (v <= w[5]) { continue; }
    var j = 5u; while (j > 0u && w[j - 1u] < v) { w[j] = w[j - 1u]; a.g[j] = a.g[j - 1u]; j--; }
    w[j] = v; a.g[j] = k;
  }
  while (a.many < 6u && w[a.many] > w[0] * 0.02) { a.many++; }
  return a;
}
fn was_asked(a: ptr<function, Asked>, g: u32) -> bool { for (var i = 0u; i < (*a).many; i++) { if ((*a).g[i] == g) { return true; } } return false; }
fn glow_gives(k: u32, p: vec3f, n: vec3f) -> f32 {
  let g = glows[k]; let d = g.p - p; let d2 = dot(d, d); let a = dot(d, n); let b = -dot(d, g.n);
  if (a <= 0.0 || b <= 0.0 || d2 < CLOSE * CLOSE) { return 0.0; } return a * b / (d2 * (d2 + g.size));
}
fn ask_glows(p: vec3f, n: vec3f, most: u32) -> vec3f {
  var asked = asked_from(p, n); var total = 0.0; var sum = vec3f(0.0);
  for (var i = 0u; i < asked.many; i++) { let g = groups[asked.g[i]]; for (var k = g.first; k < g.first + g.count; k++) { total += glow_gives(k, p, n) * (glows[k].out.x + glows[k].out.y); } }
  if (total <= 0.0) { return sum; }
  let step = total / f32(most); var next = rnd() * step; var before = 0.0;
  for (var i = 0u; i < asked.many; i++) { let g = groups[asked.g[i]]; for (var k = g.first; k < g.first + g.count; k++) {
    let v = glow_gives(k, p, n); let w = v * (glows[k].out.x + glows[k].out.y); before += w; var times = 0.0;
    if (w <= 0.0) { continue; } while (next < before) { times += 1.0; next += step; }
    if (times == 0.0) { continue; }
    let d = glows[k].p - p; let far = length(d); sum += glows[k].out * clear(p, d / far, far - 0.002) * (v * step / w * times);
  } }
  return sum;
}

// ---- soft light
struct Land { p: vec3f, kind: u32, n: vec3f, t: f32, left: vec3f, front: bool, u: f32, v: f32, tri: u32, aim: bool, chance: f32, lamp: vec3f, frost: bool }
// kind: 0 sky or frosted glass (its light in `left` and `lamp`), 1 something
// solid, 2 lost (or sky that the place asks for itself)
fn shoot(o: vec3f, d: vec3f, far: f32, n: vec3f, cell: u32, aimed: u32) -> Land {
  let h = solid(o, d, far); let g = panes(o, d, h.t, n, cell, aimed);
  var l: Land; l.t = h.t; l.left = g.left; l.aim = g.aim; l.chance = g.chance;
  if (g.stop < FAR) { l.t = g.stop; l.frost = true; l.lamp = g.left * g.lamp; l.left = select(g.left * g.day, vec3f(0.0), g.sky || by_port(o, d, cell)); return l; }
  if (h.tri == NONE) { if (far < 500.0 || g.sky || by_port(o, d, cell)) { l.kind = 2u; } else { l.kind = 0u; l.left *= sky(d); } return l; }
  let t = tris[h.tri]; let a = at(t.x); let m = normalize(cross(at(t.y) - a, at(t.z) - a));
  l.kind = 1u; l.front = dot(m, d) < 0.0; l.n = select(-m, m, l.front); l.p = o + d * h.t + l.n * 0.004;
  l.left *= mats[t.w].albedo.rgb; l.u = h.u; l.v = h.v; l.tri = h.tri;
  return l;
}
struct Known { ok: bool, l: Two }
fn round_at(h: ptr<function, Land>) -> Known {
  var k: Known; let x = rnd(); if (!(*h).front) { return k; }
  let t = tris[(*h).tri]; var i = t.x; if (x < (*h).u) { i = t.y; } else if (x < (*h).u + (*h).v) { i = t.z; }
  if (i >= given.points) { return k; } let v = known[i]; if (v.x == 0u) { return k; }
  let a = at(t.x); let e = at(t.y) - a; let f = at(t.z) - a; let g = f - e;
  if (max(dot(e, e), max(dot(f, f), dot(g, g))) > TINY * TINY) { let d = stand[i].xyz - (*h).p; let far = length(d); if (far > 0.02 && shut((*h).p, d / far, far)) { return k; } }
  k.ok = true; k.l = Two(unpack(v.x), unpack(v.y)); return k;
}
fn landed(h: ptr<function, Land>, asked: ptr<function, Asked>) -> Two {
  var skip = NONE;
  if ((*h).t >= CLOSE && (*asked).many > 0u) { let g = group_near((*h).p); if (g != NONE && was_asked(asked, g)) { skip = g; } }
  return direct_at((*h).p, (*h).n, skip);
}
fn further(h0: ptr<function, Land>, turns: u32, again: bool) -> Two {
  var s = Two(vec3f(0.0), vec3f(0.0)); var left = vec3f(1.0); var p = (*h0).p; var n = (*h0).n; var nobody: Asked;
  for (var turn = 1u; turn <= turns; turn++) {
    var h = shoot(p, lobe(n), FAR, n, cell_of(p), 0u);
    if (h.kind == 0u) { s.day += left * h.left; s.lamp += left * h.lamp; break; } if (h.kind == 2u) { break; }
    left *= h.left; let g = landed(&h, &nobody); s.day += left * g.day; s.lamp += left * g.lamp;
    if (turn == turns) { break; }
    if (again && h.t > CLOSE) { let k = round_at(&h); if (k.ok) { s.day += left * k.l.day; s.lamp += left * k.l.lamp; break; } }
    let keep = min(max(left.x, max(left.y, left.z)), 0.95); if (rnd() > keep) { break; }
    left /= keep; p = h.p; n = h.n;
  }
  return s;
}
fn whole_of(h: ptr<function, Land>, asked: ptr<function, Asked>, again: bool) -> Two {
  var g = landed(h, asked);
  if (again && (*h).t > CLOSE) { let k = round_at(h); if (k.ok) { return Two((*h).left * (g.day + k.l.day), (*h).left * (g.lamp + k.l.lamp)); } }
  // The end comes by lot in further(), which loses nothing. 40 only keeps a ray
  // from going on for ever: with 4 and 5 a white room lost a fifth of its light.
  let f = further(h, 40u, again); return Two((*h).left * (g.day + f.day), (*h).left * (g.lamp + f.lamp));
}
fn aim_total(p: vec3f, n: vec3f, cell: u32) -> f32 {
  if (cell == NONE || given.deck == 0u) { return 0.0; } var sum = 0.0;
  for (var i = seen_at[cell * 4u + 3u]; i < seen_at[cell * 4u + 4u]; i++) { sum += aim_gives(seen[i], p, n); } return sum;
}
fn aim_rays(rays: u32) -> u32 { return max(rays * given.deck / 100u, 1u); }

// Work: point, first ray, how many, how many in all (and the round in the top
// bit). Out: day, lamp, their squares, buried, shut, tight, close.
@compute @workgroup_size(64) fn soft(@builtin(global_invocation_id) id: vec3u) {
  let w = id.x + id.y * job.y; if (w >= job.x) { return; }
  let i = work[w * 4u]; let first = work[w * 4u + 1u]; let many = work[w * 4u + 2u]; let rays = work[w * 4u + 3u] & 0x7fffffffu; let again = work[w * 4u + 3u] >> 31u == 1u;
  let p = stand[i].xyz; let half = stand[i].w; let n = slope[i].xyz; let cell = cell_of(p);
  luck(i, select(5u, 0u, again)); let spin = vec2f(rnd(), rnd()); luck(i, 100u + first + select(5000000u, 0u, again));
  var asked = asked_from(p, n); let give = aim_total(p, n, cell); let to_panes = f32(aim_rays(rays)); let even = f32(rays) / PI;
  var day = vec3f(0.0); var lamp = vec3f(0.0); var square = vec2f(0.0); var buried = 0.0; var inside = 0.0; var tight = 0.0; var close = 0.0;
  for (var r = first; r < first + many; r++) {
    let d = lobe_row(n, r, rays, spin); var h = shoot(p, d, FAR, n, cell, select(0u, 2u, give > 0.0)); if (h.kind == 2u) { continue; }
    var f = 1.0; if (give > 0.0 && h.aim) { let own = even * max(dot(n, d), 1e-4); f = own / (own + to_panes * h.chance / give); }
    var c = Two(h.left, h.lamp);
    if (h.kind == 1u) {
      if (!h.front && h.t < 0.25) { buried += 1.0; } if (h.t < half) { inside += 1.0; } if (h.t < NARROW) { tight += 1.0; }
      close += 1.0 / max(h.t, 0.005); c = whole_of(&h, &asked, again);
    }
    c.day *= f; c.lamp *= f; day += c.day; lamp += c.lamp; let s = vec2f(whole(c.day), whole(c.lamp)); square += s * s;
  }
  let o = w * 12u; let k = 1.0 / f32(rays);
  done[o] = day.x * k; done[o + 1u] = day.y * k; done[o + 2u] = day.z * k; done[o + 3u] = lamp.x * k; done[o + 4u] = lamp.y * k; done[o + 5u] = lamp.z * k;
  done[o + 6u] = square.x * k * k; done[o + 7u] = square.y * k * k; done[o + 8u] = buried * k; done[o + 9u] = inside * k; done[o + 10u] = tight * k; done[o + 11u] = close * k;
}

// Rays aimed at panes with daylight behind them. The same work, `first` and
// `many` counted along the aimed rays. Out: day, lamp, squares.
@compute @workgroup_size(64) fn aim(@builtin(global_invocation_id) id: vec3u) {
  let w = id.x + id.y * job.y; if (w >= job.x) { return; }
  let i = work[w * 4u]; let first = work[w * 4u + 1u]; let many = work[w * 4u + 2u]; let rays = work[w * 4u + 3u] & 0x7fffffffu; let again = work[w * 4u + 3u] >> 31u == 1u;
  let p = stand[i].xyz; let n = slope[i].xyz; let cell = cell_of(p); let give = aim_total(p, n, cell);
  var day = vec3f(0.0); var lamp = vec3f(0.0); var square = vec2f(0.0);
  if (give > 0.0) {
    let all = aim_rays(rays); let even = f32(rays) / PI; luck(i, select(7u, 8u, again)); let turn = vec3f(rnd(), rnd(), rnd()); luck(i, 900000u + first + select(5000000u, 0u, again));
    var asked = asked_from(p, n); let step = give / f32(all); var r = first; var before = 0.0;
    for (var j = seen_at[cell * 4u + 3u]; j < seen_at[cell * 4u + 4u] && r < first + many; j++) {
      let k = seen[j]; let g = aim_gives(k, p, n); if (g <= 0.0) { continue; }
      while (r < first + many && (f32(r) + turn.z) * step < before + g) {
        let x = clamp(((f32(r) + turn.z) * step - before) / g, 0.0, 1.0); r++;
        let to = on_window(k, x, fract(turn.x + f32(r) * 0.754878), fract(turn.y + f32(r) * 0.56984)).p - p; let d = normalize(to);
        let c = dot(n, d); if (c <= 0.0) { continue; }
        var h = shoot(p, d, FAR, n, cell, 2u); if (h.kind == 2u || !h.aim || h.chance <= 0.0 || (h.frost && length(to) > h.t + 0.003)) { continue; }
        let f = c / PI / (f32(all) * h.chance / give + even * c);
        var l = Two(h.left, h.lamp); if (h.kind == 1u) { l = whole_of(&h, &asked, again); }
        l.day *= f; l.lamp *= f; day += l.day; lamp += l.lamp; let s = vec2f(whole(l.day), whole(l.lamp)); square += s * s;
      }
      before += g;
    }
  }
  let o = w * 8u; done[o] = day.x; done[o + 1u] = day.y; done[o + 2u] = day.z; done[o + 3u] = lamp.x; done[o + 4u] = lamp.y; done[o + 5u] = lamp.z; done[o + 6u] = square.x; done[o + 7u] = square.y;
}

// Work: point, rays, whether straight light is asked for too. Out: straight
// day, straight lamp, lamp light off the bright places.
@compute @workgroup_size(64) fn straight(@builtin(global_invocation_id) id: vec3u) {
  let w = id.x + id.y * job.y; if (w >= job.x) { return; }
  let i = work[w * 4u]; let p = stand[i].xyz; let n = slope[i].xyz; luck(i, 77u + work[w * 4u + 2u]);
  var day = vec3f(0.0); var lamp = vec3f(0.0); let cell = cell_of(p);
  if (work[w * 4u + 2u] == 1u && cell != NONE) {
    let a = seen_at[cell * 4u]; let b = seen_at[cell * 4u + 1u]; let c = seen_at[cell * 4u + 2u];
    var most = 0.0; var near = 0u;
    for (var j = a; j < b; j++) { let l = lamps[seen[j]]; let d = l.p - p; let d2 = dot(d, d); if (d2 < 256.0 && dot(d, n) > -0.2) { most = max(most, (l.color.x + l.color.y) / max(d2, 0.2)); } }
    for (var j = a; j < b; j++) { let l = lamps[seen[j]]; let d = l.p - p; let d2 = dot(d, d); if (d2 < 256.0 && dot(d, n) > -0.2 && (l.color.x + l.color.y) / max(d2, 0.2) > most * 0.012) { near++; } }
    let many = max(given.direct, select(select(24u, 16u, near > 5u), 12u, near > 12u));
    for (var j = a; j < b; j++) {
      let k = seen[j]; let l = lamps[k]; let d = l.p - p; let d2 = dot(d, d);
      if (!(d2 < 256.0 && dot(d, n) > -0.2 && (l.color.x + l.color.y) / max(d2, 0.2) > most * 0.012)) { continue; }
      var sum = vec3f(0.0); var lo = 1e30; var hi = 0.0; var asked = 0u;
      while (asked < many || (asked < many * 4u && lo < hi * 0.75)) { let v = one_lamp(k, p, n); let s = whole(v); sum += v; lo = min(lo, s); hi = max(hi, s); asked++; }
      lamp += sum / f32(asked);
    }
    let few = given.panes; let one = through_windows(p, n, few);
    if (one.sent > 0u) { let more = select(few, few * 3u, one.hidden > 0u && one.hidden < one.sent); let two = through_windows(p, n, more); day = (one.sum * f32(few) + two.sum * f32(more)) / f32(few + more); }
    for (var j = b; j < c; j++) {
      let h = ports[seen[j]]; let d = h.p - p; if (dot(d, d) > 144.0 || dot(d, n) < -0.3 || dot(d, h.n) > 0.0) { continue; }
      for (var q = 0u; q < 12u; q++) { day += one_port(seen[j], p, n) / 12.0; }
    }
  }
  let glow = ask_glows(p, n, min(given.ask, work[w * 4u + 1u]));
  let o = w * 9u; done[o] = day.x; done[o + 1u] = day.y; done[o + 2u] = day.z; done[o + 3u] = lamp.x; done[o + 4u] = lamp.y; done[o + 5u] = lamp.z; done[o + 6u] = glow.x; done[o + 7u] = glow.y; done[o + 8u] = glow.z;
}

// ---- before the rounds
// Work: where up, way in (4 and 4 numbers: up, least; flat, size), normal. Out: from.
fn wf(i: u32) -> f32 { return bitcast<f32>(work[i]); }
fn inside(o: vec3f, n: vec3f) -> bool {
  var backs = 0u;
  for (var i = 0u; i < 16u; i++) {
    let d = lobe_uv(n, fract((f32(i) + 0.5) / 16.0 + 0.31), fract(f32(i) * 0.618034 + 0.17)); let h = solid(o, d, 0.25); if (h.tri == NONE) { continue; }
    let t = tris[h.tri]; let a = at(t.x); if (dot(cross(at(t.y) - a, at(t.z) - a), d) > 0.0) { backs++; }
  }
  return backs > 8u;
}
// Whether most rays from here go further than a hand's breadth.
fn roomy(o: vec3f, n: vec3f) -> bool {
  var shut = 0u;
  for (var i = 0u; i < 16u; i++) { if (solid(o, lobe_uv(n, fract((f32(i) + 0.5) / 16.0 + 0.31), fract(f32(i) * 0.618034 + 0.17)), 0.08).tri != NONE) { shut++; } }
  return shut <= 8u;
}
@compute @workgroup_size(64) fn stands(@builtin(global_invocation_id) id: vec3u) {
  let w = id.x + id.y * job.y; if (w >= job.x) { return; } let k = w * 12u;
  let up = vec3f(wf(k), wf(k + 1u), wf(k + 2u)); let size = wf(k + 3u); let way = vec3f(wf(k + 4u), wf(k + 5u), wf(k + 6u)); let n = vec3f(wf(k + 8u), wf(k + 9u), wf(k + 10u));
  let least = min(size * 0.25, 0.01); var o = up + way * least;
  if (inside(o, n)) { for (var j = 0u; j < 3u; j++) { let q = up + way * min(0.02 * f32(1u << j), size * 0.6); if (!inside(q, n)) { o = q; break; } }
    // Covered all along its own half: the edge of a door's stile that comes a few
    // millimetres out of the moulding is seen only there, so it looks from there. Not
    // from a gap within the wall or behind the moulding, where all is dark; and not on
    // a wide sheet: from the covered end of a wall it looked out of the room.
    if (size < 0.036 && all(o == up + way * least)) { let q = up - way * 0.006; if (!inside(q, n) && roomy(q, n)) { o = q; } }
  }
  done[w * 3u] = o.x; done[w * 3u + 1u] = o.y; done[w * 3u + 2u] = o.z;
}
// Work: window, side (0, 1). Out: how many of 64 rays find the sky; and once
// the lists of the sky's windows are there, how much daylight lies behind.
@compute @workgroup_size(64) fn finds_sky(@builtin(global_invocation_id) id: vec3u) {
  let w = id.x + id.y * job.y; if (w >= job.x) { return; } let k = work[w * 4u]; let side = 1.0 - 2.0 * f32(work[w * 4u + 1u]); luck(w, 21u);
  var open = 0.0; for (var i = 0u; i < 64u; i++) { let q = off_window(k, side); if (whole(clear(q.p, lobe(q.n), FAR)) > 0.0) { open += 1.0; } }
  done[w] = open;
}
@compute @workgroup_size(64) fn daylight_behind(@builtin(global_invocation_id) id: vec3u) {
  let w = id.x + id.y * job.y; if (w >= job.x) { return; } let k = work[w * 4u]; let side = 1.0 - 2.0 * f32(work[w * 4u + 1u]); luck(w, 22u);
  var sum = 0.0;
  for (var i = 0u; i < 64u; i++) {
    let q = off_window(k, side); let h = shoot(q.p, lobe(q.n), FAR, q.n, NONE, 0u);
    if (h.kind == 0u) { sum += whole(h.left); } else if (h.kind == 1u) { let cell = cell_of(h.p); if (cell != NONE) { sum += whole(h.left * (sunlight(h.p, h.n) + through_one(h.p, h.n, cell))); } }
  }
  done[w] = sum / 192.0;
}
// Work: cell, kind, which, tries. Out: 1 if it can be seen from there.
@compute @workgroup_size(64) fn sees(@builtin(global_invocation_id) id: vec3u) {
  let w = id.x + id.y * job.y; if (w >= job.x) { return; } let c = work[w * 4u]; let kind = work[w * 4u + 1u]; let k = work[w * 4u + 2u]; let tries = work[w * 4u + 3u];
  luck(c, 31u + kind * 131071u + k * 4u); let size = given.seen_lo.w;
  let a = given.seen_lo.xyz + vec3f(vec3u(c % given.seen_dim.x, (c / given.seen_dim.x) % given.seen_dim.y, c / (given.seen_dim.x * given.seen_dim.y))) * size;
  var ok = false;
  for (var i = 0u; i < tries && !ok; i++) {
    let o = a - 0.08 + (size + 0.16) * vec3f(rnd(), rnd(), rnd()); var q: vec3f; var less = 0.0;
    if (kind == 0u) { q = lamps[k].p + (vec3f(rnd(), rnd(), rnd()) - 0.5) * 2.0 * lamps[k].radius; less = 0.02; }
    else if (kind == 1u) { q = ports[k].p; less = 0.03; if (dot(q - o, ports[k].n) >= 0.0) { continue; } }
    else { let u = rnd(); let v = rnd(); q = on_window(k, (f32(i) + 0.5) / f32(tries), u, v).p; less = 0.003; }
    let d = q - o; let t = max(length(d), 1e-3);
    if (kind == 2u) { ok = way_open(o, d / t, t); continue; }
    if (kind == 3u) { let off = dot(d, windows[k].n); if (!(((windows[k].flags & 2u) != 0u && off > 0.0) || ((windows[k].flags & 4u) != 0u && off < 0.0))) { continue; } }
    ok = whole(clear(o, d / t, max(t - less, 0.0))) > 0.0;
  }
  done[w] = select(0.0, 1.0, ok);
}
// What falls on one side of a frosted pane: sun, sky, lamps and all that other
// surfaces send there, as on any surface. Work: pane, side (0: that of its slope),
// turn, rays. Out: day, lamp.
@compute @workgroup_size(64) fn frosted(@builtin(global_invocation_id) id: vec3u) {
  let w = id.x + id.y * job.y; if (w >= job.x) { return; } let i = given.solid + work[w * 4u]; let side = 1.0 - 2.0 * f32(work[w * 4u + 1u]); let rays = work[w * 4u + 3u];
  luck(work[w * 4u], 51u + work[w * 4u + 1u] + 2u * work[w * 4u + 2u]); let spin = vec2f(rnd(), rnd()); var nobody: Asked;
  let a = at(tris[i].x); let e = at(tris[i].y) - a; let f = at(tris[i].z) - a; let n = normalize(cross(e, f)) * side; var day = vec3f(0.0); var lamp = vec3f(0.0);
  for (var r = 0u; r < rays; r++) {
    var u = rnd(); var v = rnd(); if (u + v > 1.0) { u = 1.0 - u; v = 1.0 - v; } let p = a + e * u + f * v + n * 0.004;
    let g = direct_at(p, n, NONE); day += g.day; lamp += g.lamp;
    var h = shoot(p, lobe_row(n, r, rays, spin), FAR, n, cell_of(p), 0u);
    if (h.kind == 0u) { day += h.left; lamp += h.lamp; } else if (h.kind == 1u) { let c = whole_of(&h, &nobody, false); day += c.day; lamp += c.lamp; }
  }
  day /= f32(rays); lamp /= f32(rays); let o = w * 6u; done[o] = day.x; done[o + 1u] = day.y; done[o + 2u] = day.z; done[o + 3u] = lamp.x; done[o + 4u] = lamp.y; done[o + 5u] = lamp.z;
}
// Work: lamp, ray, how many, group. Out: a bright place (p, size, n, -, out, -); size 0: none.
@compute @workgroup_size(64) fn glow(@builtin(global_invocation_id) id: vec3u) {
  let w = id.x + id.y * job.y; if (w >= job.x) { return; } let k = work[w * 4u]; let i = work[w * 4u + 1u]; let each = f32(work[w * 4u + 2u]); let g = work[w * 4u + 3u]; let o = w * 12u;
  for (var j = 0u; j < 12u; j++) { done[o + j] = 0.0; }
  luck(k, 41u); let spin = rnd(); luck(w, 42u); let l = lamps[k];
  let z = 1.0 - 2.0 * ((f32(i) + 0.5) / each); let f = 2.0 * PI * fract(f32(i) * 0.618034 + spin); let q = sqrt(max(0.0, 1.0 - z * z)); let d = vec3f(q * cos(f), q * sin(f), z);
  let h = shoot(l.p + (vec3f(rnd(), rnd(), rnd()) - 0.5) * 2.0 * l.radius + d * 0.02, d, 2.0 * BESIDE, d, NONE, 0u);
  if (h.kind != 1u || group_near(h.p) != g) { return; }
  let share = 4.0 * PI / each; let t2 = (h.t + 0.02) * (h.t + 0.02); let out = l.color * h.left * (share * t2 / max(t2, 0.04) / PI); let size = share * t2 / max(-dot(d, h.n), 0.2) / PI;
  done[o] = h.p.x; done[o + 1u] = h.p.y; done[o + 2u] = h.p.z; done[o + 3u] = size; done[o + 4u] = h.n.x; done[o + 5u] = h.n.y; done[o + 6u] = h.n.z; done[o + 8u] = out.x; done[o + 9u] = out.y; done[o + 10u] = out.z;
}

// ---- soft light shared between neighbours on one plane (points.rs, share)
fn wide(reach: f32, step: f32) -> f32 { return clamp(max(reach * given.share, step * given.next), 0.02, 0.7); }
struct Near { w: f32, x: f32, y: f32, i: u32 }
fn slope_of(near: ptr<function, array<Near, 25>>, many: u32, reach: f32, most: f32, lamp: u32) -> vec3f {
  let own = whole(some[(*near)[0].i * 2u + lamp].rgb); var ws: array<f32, 25>; var sum = 0.0; var mx = 0.0; var my = 0.0;
  for (var k = 0u; k < many; k++) {
    let b = whole(some[(*near)[k].i * 2u + lamp].rgb); let off = abs(b - own) / max(b + own, 1e-9) / most;
    if (off < 1.0) { ws[k] = (*near)[k].w * (1.0 - off * off); } sum += ws[k]; mx += ws[k] * (*near)[k].x; my += ws[k] * (*near)[k].y;
  }
  mx /= sum; my /= sum; let held = 0.02 * reach * reach; var xx = held; var yy = held; var xy = 0.0;
  for (var k = 0u; k < many; k++) { let x = (*near)[k].x - mx; let y = (*near)[k].y - my; let w = ws[k] / sum; xx += w * x * x; yy += w * y * y; xy += w * x * y; }
  let all = xx * yy - xy * xy; let a = (yy * mx - xy * my) / all; let b = (xx * my - xy * mx) / all;
  var light = vec3f(0.0); var lo = vec3f(1e30); var hi = vec3f(0.0);
  for (var k = 0u; k < many; k++) { if (ws[k] <= 0.0) { continue; } let c = some[(*near)[k].i * 2u + lamp].rgb; light += c * (ws[k] / sum * (1.0 - ((*near)[k].x - mx) * a - ((*near)[k].y - my) * b)); lo = min(lo, c); hi = max(hi, c); }
  return clamp(light, lo, hi);
}
// Work: point. Out: soft day, soft lamp.
@compute @workgroup_size(64) fn share(@builtin(global_invocation_id) id: vec3u) {
  let w = id.x + id.y * job.y; if (w >= job.x) { return; } let i = work[w * 4u]; let o = w * 6u;
  let me = array<vec4f, 2>(some[i * 2u], some[i * 2u + 1u]); var day = me[0].rgb; var lamp = me[1].rgb;
  if (me[0].w <= 0.5 && given.share > 0.0) {
    let p = at(i); let n = slope[i].xyz; let reach = wide(me[1].w, slope[i].w);
    var ds: array<f32, 24>; var js: array<u32, 24>; var many = 0u;
    let lo = vec3i(floor((p - reach) / given.box_side)); let hi = vec3i(floor((p + reach) / given.box_side));
    for (var x = max(lo.x, given.box_lo.x); x <= min(hi.x, given.box_lo.x + i32(given.box_dim.x) - 1); x++) { for (var y = max(lo.y, given.box_lo.y); y <= min(hi.y, given.box_lo.y + i32(given.box_dim.y) - 1); y++) {
      let c = u32(x - given.box_lo.x) * given.box_dim.y + u32(y - given.box_lo.y); var a = column[c]; let end = column[c + 1u]; var b = end;
      while (a < b) { let m = (a + b) / 2u; if (box_z[m] < lo.z) { a = m + 1u; } else { b = m; } }
      for (; a < end && box_z[a] <= hi.z; a++) {
        let j = box_point[a]; if (j == i) { continue; } let e = at(j) - p; let d2 = dot(e, e);
        if (d2 >= reach * reach || some[j * 2u].w > 0.3 || dot(slope[j].xyz, n) < 0.96 || abs(dot(e, n)) > 0.02 + 0.1 * sqrt(d2)) { continue; }
        // The nearest few, sorted; the number breaks ties.
        if (many == 24u && (d2 > ds[23] || (d2 == ds[23] && j > js[23]))) { continue; }
        var k = min(many, 23u); while (k > 0u && (ds[k - 1u] > d2 || (ds[k - 1u] == d2 && js[k - 1u] > j))) { ds[k] = ds[k - 1u]; js[k] = js[k - 1u]; k--; }
        ds[k] = d2; js[k] = j; many = min(many + 1u, 24u);
      }
    } }
    let start = stand[i].xyz + n * 0.014; let m = across(n); var near: array<Near, 25>; near[0] = Near(1.0, 0.0, 0.0, i); var got = 1u;
    for (var k = 0u; k < many; k++) {
      let j = js[k]; let far = sqrt(ds[k]); let v = 1.0 - far / min(reach, wide(some[j * 2u + 1u].w, slope[j].w)); if (v <= 0.0) { continue; }
      let e = stand[j].xyz + slope[j].xyz * 0.014 - start; let l = length(e); if (l > 0.01 && shut(start, e / l, l)) { continue; }
      let q = at(j) - p; near[got] = Near(v, dot(q, m[0]), dot(q, m[1]), j); got++;
    }
    day = slope_of(&near, got, reach, 0.6, 0u); lamp = slope_of(&near, got, reach, 0.3, 1u);
  }
  done[o] = day.x; done[o + 1u] = day.y; done[o + 2u] = day.z; done[o + 3u] = lamp.x; done[o + 4u] = lamp.y; done[o + 5u] = lamp.z;
}
