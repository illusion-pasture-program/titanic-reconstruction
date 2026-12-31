// Reads the baked night at one moment. First every cell's level and speed from
// its line through time, then the pieces in view that have to be drawn.
struct U { time: f32, dx: f32, x0: f32, y0: f32, pose: vec4f, count: u32, chunks: u32, ago: vec2f, eye: vec4f }; // ago: from now to the middle of the life of each layer of ripples, seconds of the night; eye.w: the clock
struct Args { v: u32, n: atomic<u32>, a: u32, b: u32 };
@group(0) @binding(0) var<uniform> P: U;
@group(0) @binding(1) var<storage, read> cells: array<array<u32, 8>>;
@group(0) @binding(2) var<storage, read> knots: array<vec2u>;
@group(0) @binding(3) var<storage, read_write> state: array<vec4f>; // level, depth, speed forward, speed to port
@group(0) @binding(4) var<storage, read> sides: array<vec4u>;
@group(0) @binding(5) var<storage, read> chunk: array<vec2u>;
@group(0) @binding(6) var<storage, read_write> tops: array<u32>;
@group(0) @binding(7) var<storage, read_write> args: array<Args, 4>; // surface, falls, drops, flecks of froth
@group(0) @binding(8) var<storage, read_write> drift: array<vec4f>; // the flow that carries each layer of ripples
@group(1) @binding(0) var<storage, read_write> falls: array<u32>;
@group(1) @binding(1) var<storage, read_write> foam: array<f32>;

fn when(k: vec2u) -> f32 { return f32(k.x & 0xffffu) * 0.25; }
fn what(k: vec2u) -> vec3f { return vec3f(f32(k.x >> 16u) * 0.001, unpack4x8snorm(k.y).xy * 7.9375); }

fn between(a: u32, T: f32) -> vec3f {
  let p = knots[a]; let q = knots[a + 1u]; return mix(what(p), what(q), clamp((T - when(p)) / max(when(q) - when(p), 0.25), 0.0, 1.0));
}
// The speed at another moment, near the one whose stretch begins at knot `a`.
fn speedAt(first: u32, last: u32, near: u32, T: f32) -> vec2f {
  var a = near; while (a > first && when(knots[a]) > T) { a--; } while (a + 1u < last && when(knots[a + 1u]) <= T) { a++; }
  return between(a, T).yz;
}

@compute @workgroup_size(256) fn levels(@builtin(global_invocation_id) g: vec3u) {
  let c = g.x; if (c >= P.count) { return; }
  let first = cells[c][3]; let last = cells[c + 1u][3] - 1u; var a = first; var b = last; let lo = bitcast<f32>(cells[c][0]);
  if (P.time <= when(knots[a])) { state[c] = vec4f(lo, 0.0, 0.0, 0.0); drift[c] = vec4f(0.0); return; }
  while (b - a > 1u) { let m = (a + b) / 2u; if (when(knots[m]) <= P.time) { a = m; } else { b = m; } }
  let v = between(a, P.time); state[c] = vec4f(lo + v.x, v);
  if (all(P.ago == vec2f(0.0))) { drift[c] = v.yzyz; return; }
  drift[c] = vec4f(speedAt(first, last, a, P.time + P.ago.x), speedAt(first, last, a, P.time + P.ago.y));
}

const WET = 0.002; const STEP = 0.1;
fn middle(c: u32) -> vec2f { let ij = cells[c][2]; return vec2f(P.x0, P.y0) + (vec2f(f32(ij & 0xffffu), f32(ij >> 16u)) + 0.5) * P.dx; }
fn sillOf(c: u32, z: u32) -> f32 { return bitcast<f32>(cells[c][0]) + f32((cells[c][4u + z] >> 16u) & 255u) * 0.02; }
// As in flood.wgsl.
struct By { n: u32, sill: f32 };
fn by(c: u32, z: u32) -> By {
  let n = sides[c][z]; let r = By(n, sillOf(c, z)); let m = sides[P.count + c][z]; if (m >= 0xfffffffeu || n == 0xfffffffeu || state[m].y < WET) { return r; }
  if (n < 0xfffffffeu && state[n].y > WET && abs(state[n].x - state[c].x) <= abs(state[m].x - state[c].x)) { return r; } return By(m, sillOf(m, z ^ 1u));
}
// Level and depth beside a cell: of its neighbour `n`, or of the sea.
fn beside(c: u32, n: u32) -> vec2f { if (n != 0xfffffffeu) { return state[n].xy; } let m = middle(c); return vec2f(P.pose.x + P.pose.y * (m.x - P.pose.w) + P.pose.z * m.y, 9.0); }
@compute @workgroup_size(64) fn pick(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_id) l: vec3u) {
  let k = w.x + w.y * 32768u; if (k >= P.chunks) { return; }
  let h = chunk[k]; if (l.x >= h.y) { return; }
  let c = h.x + l.x; let s = state[c]; if (s.y < WET) { return; }
  let lo = bitcast<f32>(cells[c][0]); let hi = bitcast<f32>(cells[c][1]);
  if (s.x < hi - 0.004) { tops[atomicAdd(&args[0].n, 1u)] = c; }
  for (var z = 0u; z < 4u; z++) {
    let n = sides[c][z]; if (n == 0xffffffffu) { continue; }
    let sill = sillOf(c, z); let o = beside(c, n); let other = o.x; let there = o.y;
    // Beside a lower ceiling the water stands against it, brim-full: there is no surface to fall to.
    // The night is baked to about a centimetre, so full is not to be taken more strictly.
    if (n != 0xfffffffeu) { let roof = bitcast<f32>(cells[n][1]); if (there > WET && other > roof - 0.015 && roof > sill + 0.03) { continue; } }
    // A fall only where the lower water leaves the edge bare; see `joined`.
    if (s.x - other > STEP && s.x > sill + 0.003 && (s.x - other > 1.5 || there < WET || other < sill + 0.03)) {
      let at = atomicAdd(&args[1].n, 1u); if (at < arrayLength(&falls)) { falls[at] = c | (z << 30u); } atomicAdd(&args[2].n, 12u); }
  }
}

// Froth is made where water falls in or runs hard, rides away with the current and dies with age. It used to be
// painted only where it is made: it ran a metre and a half and ended at a border that stood still, and what
// the eye followed there ran nowhere, or back. Nothing is remembered from picture to picture: from each cell the
// way of the water is followed back up the stream, to the strongest place it came from and how long ago that was.
const FROTH = 1.2; // seconds until a third is left
const TORN = 0.55; // the same in water that is shallow and fast, which tears the bubbles
fn torn(c: u32) -> f32 { let s = state[c]; return smoothstep(1.3, 2.3, length(s.zw)) * (1.0 - smoothstep(0.5, 1.0, s.y)); }
fn lasts(c: u32) -> f32 { return mix(FROTH, TORN, torn(c)); }
fn stir(c: u32) -> f32 {
  // Where it rushes down a stair, shallow and fast, speed alone and the step from tread to tread whip up less: counted in full
  // they made the froth anew on every tread, and one white sheet of the whole stair.
  let s = state[c]; if (s.y < WET) { return 0.0; } let thin = torn(c); let v = length(s.zw); var f = mix(clamp(v * 0.35 - 0.45, 0.0, 0.5), clamp(v * 0.2 - 0.18, 0.0, 0.34), thin);
  for (var z = 0u; z < 4u; z++) {
    let n = sides[c][z]; if (n == 0xffffffffu) { continue; } let sill = sillOf(c, z); let o = beside(c, n);
    // Water pouring in from beside whips this cell up.
    if (o.x > s.x + STEP && o.y > WET && o.x > sill) { f += clamp(mix((o.x - s.x) * 1.4, (o.x - s.x - STEP) * 1.6, thin), 0.0, 1.0) * clamp((o.x - max(sill, s.x)) * 14.0, 0.15, 1.0); }
  }
  return clamp(f, 0.0, 1.0);
}
@compute @workgroup_size(64) fn froth(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_id) l: vec3u) {
  let k = w.x + w.y * 32768u; if (k >= P.chunks) { return; } let h = chunk[k]; if (l.x >= h.y) { return; }
  let c = h.x + l.x; if (state[c].y < WET) { foam[c] = 0.0; return; }
  var most = stir(c); var o = c; var p = middle(c); var age = 0.0; // in lives, each as long as froth lasts where it was
  for (var i = 0; i < 28 && age < 2.5; i++) {
    let v = state[o].zw; let speed = length(v); if (speed < 0.1) { break; } let dt = min(0.12, 0.24 / speed); p -= v * dt; age += dt / lasts(o); var end = false;
    for (var j = 0; j < 3; j++) { // as in `carried`, flood.wgsl
      let d = (p - middle(o)) / P.dx; let wide = abs(d.x) > abs(d.y); if (max(abs(d.x), abs(d.y)) <= 0.5001) { break; }
      let z = select(select(2u, 3u, d.y > 0.0), select(0u, 1u, d.x > 0.0), wide); let g = by(o, z); let n = g.n; if (n >= 0xfffffffeu) { end = true; break; }
      let q = state[n]; if (q.y < WET || max(q.x, state[o].x) < g.sill || abs(q.x - state[o].x) > 1.5) { end = true; break; } o = n;
    }
    if (end) { break; } most = max(most, stir(o) * exp(-age));
  }
  foam[c] = most;
}
