// The froth on the water inside her: single flecks, each with a life of its own. Laid behind flood-step.wgsl.
//
// It used to be one endless pattern of holes, laid over all water that ran hard and carried by
// the current. That ran the right way and was still seen, three times, to run backwards, and rightly: the
// pattern was whole in the middle of its life, so until then it drew itself together; where a
// stream slows down it shrank towards nothing; and there, where froth is made in truth, it ended. A film of
// foam played backwards looks just like that.
//
// Now a fleck is born, small, where a stream strikes slower water, falls in, or is torn at a post, a door or a
// step. It goes with the water from cell to cell, is drawn out behind along its own way, grows wider and thinner,
// and dies. Its length and breadth never grow less and its hinder end never goes up the stream
// (tests/fresh-foam.test.js). Nothing is remembered from picture to picture: birth and way follow from the clock.
struct Fleck { tail: vec4f, head: vec4f, more: vec4f }; // tail: place, half breadth; head: place, how much of it there is; more: age 0 to 1, its own number, length at birth, breadth at birth
@group(1) @binding(2) var<storage, read_write> flecks: array<Fleck>;
const EACH = 2u; // births a cell can have under way at once: more, and the pool before the staircase lay under one blanket
const HOP = 0.05; // seconds between two looks at the current
const SEEN = 34.0; const BELOW = 9.0; // metres from the eye, and under it
const DIRS = array<vec2f, 4>(vec2f(-1.0, 0.0), vec2f(1.0, 0.0), vec2f(0.0, -1.0), vec2f(0.0, 1.0));

fn chance(a: u32, b: u32, c: u32) -> f32 { var h = (a * 0x9e3779b1u) ^ (b * 0x85ebca77u + 0x27d4eb2fu) ^ (c * 0xc2b2ae3du + 0x165667b1u); h ^= h >> 15u; h *= 0x2c1b3c6du; h ^= h >> 12u; h *= 0x297a2d39u; h ^= h >> 15u; return f32(h >> 8u) / 16777216.0; }

// One hop with the water: to `p`, starting in cell `c`. `end`: 0 went on, 1 stands at a wall, 2 went over an edge.
struct Hop { c: u32, p: vec2f, end: u32 };
fn hop(c0: u32, p0: vec2f) -> Hop {
  var c = c0; var p = p0;
  for (var k = 0; k < 4; k++) {
    let d = (p - middle(c)) / P.dx; if (max(abs(d.x), abs(d.y)) <= 0.5001) { break; }
    // Through the side that lies farther out, and if that is shut along it through the other.
    let wide = abs(d.x) > abs(d.y); let zx = select(0u, 1u, d.x > 0.0); let zy = select(2u, 3u, d.y > 0.0); let first = select(zy, zx, wide); let g = by(c, first);
    if (g.n >= 0xfffffffeu || state[g.n].y < WET || max(state[g.n].x, state[c].x) < g.sill) {
      if (g.n < 0xfffffffeu && state[c].x > g.sill && state[g.n].x < state[c].x - STEP) { return Hop(c, p, 2u); }
      let m = middle(c); let q = m + clamp(d, vec2f(-0.5), vec2f(0.5)) * P.dx; if (wide) { p.x = q.x; } else { p.y = q.y; } if (g.n == 0xfffffffeu) { return Hop(c, p, 2u); } continue;
    }
    if (state[c].x - state[g.n].x > 0.45) { return Hop(c, p, 2u); } c = g.n;
  }
  return Hop(c, p, 0u);
}

// How much froth is made in this cell, 0 to 1.
fn born(c: u32) -> f32 {
  let s = state[c]; if (s.y < 0.012) { return 0.0; } let v = length(s.zw); var f = clamp((v - 2.6) * 0.05, 0.0, 0.12);
  for (var z = 0u; z < 4u; z++) {
    let n = sides[c][z]; let to = dot(s.zw, DIRS[z]);
    // Torn at a wall or a post: most where the stream runs against it, some where it runs along.
    if (n == 0xffffffffu) { f += clamp(max(to - 0.7, 0.0) * 0.5 + max(v - 1.6, 0.0) * 0.12, 0.0, 0.6); continue; }
    let o = beside(c, n); if (o.y < WET) { continue; } let sill = sillOf(c, z);
    // Falling in from beside.
    if (o.x > s.x + STEP && o.x > sill) { f += clamp((o.x - s.x - STEP) * 2.5 + 0.2, 0.0, 1.0) * clamp((o.x - max(sill, s.x)) * 14.0, 0.1, 1.0); }
    // Over a step.
    if (n < 0xfffffffeu) { let up = abs(bitcast<f32>(cells[n][0]) - bitcast<f32>(cells[c][0])); if (up > 0.08 && v > 0.9) { f += clamp((v - 0.9) * 0.22, 0.0, 0.35); } }
  }
  // Where a stream strikes the pool: up the stream it runs faster than its own waves, here it has lost speed.
  if (v > 0.05) { let r = s.zw / v; var o = c; var p = middle(c); for (var i = 0; i < 4; i++) { let h = hop(o, p - r * 0.24); if (h.end != 0u) { break; } o = h.c; p = h.p; }
    let u = state[o]; let was = dot(u.zw, r); let lost = was - v; f += clamp((lost - 0.25) * 0.75, 0.0, 1.0) * smoothstep(0.9, 1.4, was / sqrt(9.81 * max(u.y, 0.01))); }
  return clamp(f, 0.0, 1.0);
}
@compute @workgroup_size(64) fn fleck(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_id) l: vec3u) {
  let k = w.x + w.y * 32768u; if (k >= arrayLength(&chunk)) { return; } let h = chunk[k]; if (l.x >= h.y) { return; } let c = h.x + l.x; if (state[c].y < 0.012) { return; }
  // Only on a surface with air over it, and one the eye can look down on: the decks deep below filled the list, and those before the eye, last in it, went without.
  let top = state[c].x; if (top > bitcast<f32>(cells[c][1]) - 0.004 || top > P.eye.z + 1.0 || top < P.eye.z - BELOW) { return; }
  let far = distance(vec3f(middle(c), top), P.eye.xyz); if (far > SEEN) { return; } let much = born(c); if (much < 0.02) { return; }
  let mine = cells[c][2]; // its place names it, so that another cut of the ship gives the same froth
  for (var e = 0u; e < EACH; e++) {
    let life = mix(1.3, 2.5, chance(mine, e, 7u)); let turn = P.eye.w / life + chance(mine, e, 11u); let n = u32(floor(turn)); let age = fract(turn); let odds = chance(mine, e, n) * max(1.0, far / 12.0); // fewer far off
    let some = smoothstep(odds, odds + 0.03, much) * mix(0.75, 1.0, much); if (some <= 0.0) { continue; }
    let r1 = chance(mine, e + 16u, n); let r2 = chance(mine, e + 32u, n); let r3 = chance(mine, e + 48u, n); let r4 = chance(mine, e + 64u, n);
    var o = c; var p = middle(c) + (vec2f(r1, r2) - 0.5) * P.dx * 0.9; let start = p; let v0 = state[c].zw; var gone = 0.0; let old = age * life; var left = 1.0;
    // It spreads a little from its fellows as it goes.
    let stray = (vec2f(r3, r4) - 0.5) * 0.16;
    // Hinder end: the place on its own way that lies `long` behind.
    let long0 = 0.14 + 0.18 * r3; let broad0 = 0.08 + 0.12 * r4; var way = array<vec3f, 52>(); way[0] = vec3f(p, 0.0); var m = 0u;
    for (var i = 0; i < 51; i++) {
      let t = f32(i) * HOP; if (t >= old) { break; } let dt = min(HOP, old - t); let q = state[o].zw; let g = hop(o, p + (q + stray * min(1.0, length(q) * 2.0)) * dt);
      gone += distance(g.p, p); o = g.c; p = g.p; m += 1u; way[m] = vec3f(p, gone); if (g.end == 2u) { left = exp(-(old - t) * 14.0); break; }
    }
    let long = long0 + 0.42 * min(gone, 2.2); var tail = start - normalize(v0 + vec2f(1e-4, 0.0)) * (long - gone);
    if (gone >= long) { let at = gone - long; var j = m; while (j > 0u && way[j - 1u].z > at) { j--; } if (j > 0u) { let a = way[j - 1u]; let b = way[j]; tail = mix(a.xy, b.xy, clamp((at - a.z) / max(b.z - a.z, 1e-5), 0.0, 1.0)); } }
    // Round a bend the straight line between the two is shorter than the way: the fleck does not fold up for that.
    let back = tail - p; tail = p + back / max(length(back), 1e-4) * long;
    let much_ =some * left * smoothstep(0.0, 0.06, age); if (much_ < 0.01) { continue; }
    let i = atomicAdd(&args[3].n, 1u); if (i >= arrayLength(&flecks)) { atomicMin(&args[3].n, arrayLength(&flecks)); return; }
    flecks[i] = Fleck(vec4f(tail, state[c].x, broad0 * (1.0 + 1.3 * age)), vec4f(p, state[o].x, much_), vec4f(age, r1 * 37.0 + r2 * 91.0, long0, broad0));
  }
}
