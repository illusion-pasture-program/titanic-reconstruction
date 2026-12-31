// The men at work in the boiler room: each plays his recorded job (jobs.py in PromenadeLab), 77 joints, fingers among them, three rows a
// joint. After "somebody at work" in walk_pose.glsl there. Written the way people-pose.wgsl writes it, so that
// people.wgsl draws them; and once more as a few round bars, which crew-light.wgsl asks who stands in whose light.
struct Person { at: vec4f, foot: array<vec4f, 2>, walk: vec4f, who: vec4f, now: vec4f /* first row, picture, pictures, 1 or -1: left-handed, a mirror's man */, was: vec4f /* moment of his clothes, first row of his coal */, more: vec4f };
struct Common { up: vec4f, count: vec4u };
struct Bar { a: vec4f /* one end, how thick */, b: vec4f };
@group(0) @binding(0) var<uniform> C: Common;
@group(0) @binding(1) var<storage, read> men: array<Person>;
@group(0) @binding(2) var<storage, read> work: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> poses: array<mat4x4f>;
@group(0) @binding(4) var<storage, read_write> bars: array<Bar>;
const JOINTS = 77u; const BARS = 14u; const H = 1.76754;

var<private> J: array<mat4x4f, 77>;
fn at(k: u32, x: f32, y: f32, z: f32) -> vec3f { return (J[k] * vec4f(x, y, z, 1.0)).xyz; }

@compute @workgroup_size(16) fn main(@builtin(global_invocation_id) gid: vec3u) {
  let id = gid.x; if (id >= C.count.x) { return; } let P = men[id];
  // The ship lies x forward, y to port, z up; he looks along z with y up.
  let c = cos(P.at.w); let s = sin(P.at.w); var course = mat3x3f(vec3f(0.0, 1.0, 0.0), vec3f(0.0, 0.0, 1.0), vec3f(1.0, 0.0, 0.0)) * mat3x3f(vec3f(c, 0.0, -s), vec3f(0.0, 1.0, 0.0), vec3f(s, 0.0, c));
  if (P.now.w < 0.0) { course[0] = -course[0]; }
  let n = u32(P.now.z); let i = u32(P.now.y) % n; let f = fract(P.now.y); let first = u32(P.now.x);
  for (var k = 0u; k < JOINTS; k++) {
    let p = first + 3u * (i * JOINTS + k); let q = first + 3u * ((i + 1u) % n * JOINTS + k);
    let x = mix(work[p], work[q], f); let y = mix(work[p + 1u], work[q + 1u], f); let z = mix(work[p + 2u], work[q + 2u], f);
    J[k] = mat4x4f(vec4f(course * vec3f(x.x, y.x, z.x), 0.0), vec4f(course * vec3f(x.y, y.y, z.y), 0.0), vec4f(course * vec3f(x.z, y.z, z.z), 0.0), vec4f(P.at.xyz + course * vec3f(x.w, y.w, z.w), 1.0));
  }
  let b = id * BARS; let hip = 0.535 * H; let knee = 0.293 * H; let ankle = 0.055 * H;
  // All of him first, as one ball: a lamp that passes that by need not ask further.
  bars[b] = Bar(vec4f(0.5 * (at(0u, 0.0, hip, 0.0) + at(1u, 0.0, 1.30, 0.0)) - vec3f(0.0, 0.0, 0.15), 1.25), vec4f(0.0));
  bars[b + 1u] = Bar(vec4f(at(0u, 0.0, hip - 0.02, -0.01), 0.135), vec4f(at(1u, 0.0, 1.16, -0.01), 0.0)); bars[b + 2u] = Bar(vec4f(at(1u, 0.0, 1.14, -0.02), 0.145), vec4f(at(1u, 0.0, 1.36, -0.03), 0.0)); bars[b + 3u] = Bar(vec4f(at(2u, 0.0, H - 0.20, 0.0), 0.085), vec4f(at(2u, 0.0, H - 0.09, 0.0), 0.0));
  for (var j = 0u; j < 2u; j++) {
    let x = select(1.0, -1.0, j == 0u); let t = 9u + 3u * j; let r = b + 4u + 4u * j;
    bars[r] = Bar(vec4f(at(t, x * 0.093, hip - 0.04, 0.0), 0.080), vec4f(at(t, x * 0.093, knee, 0.0), 0.0));
    bars[r + 1u] = Bar(vec4f(at(t + 1u, x * 0.093, knee, 0.0), 0.058), vec4f(at(t + 1u, x * 0.093, ankle + 0.02, 0.0), 0.0));
    bars[r + 2u] = Bar(vec4f(at(5u + j, x * 0.182, H - 0.355, -0.04), 0.052), vec4f(at(5u + j, x * 0.205, H - 0.665, -0.012), 0.0));
    bars[r + 3u] = Bar(vec4f(at(7u + j, x * 0.205, H - 0.665, -0.012), 0.042), vec4f(at(21u + j, x * 0.215, H - 1.02, 0.03), 0.0));
  }
  // The two soles, from heel to toe.
  bars[b + 12u] = Bar(vec4f(at(11u, -0.093, 0.045, -0.05), 0.045), vec4f(at(11u, -0.093, 0.040, 0.14), 0.0)); bars[b + 13u] = Bar(vec4f(at(14u, 0.093, 0.045, -0.05), 0.045), vec4f(at(14u, 0.093, 0.040, 0.14), 0.0));
  // `lay` in people.wgsl: joint 5 says how plumb leans (not at all: they brace themselves), joint 38 what moment of the work it is.
  let e = 5u; J[e][0].w = 0.0; J[e][1].w = 0.0; J[e][2].w = P.at.z; J[38][0].w = P.was.x; J[38][1].w = P.now.y; J[38][2].w = P.was.y; J[38][3].w = P.now.z;
  for (var k = 0u; k < JOINTS; k++) { poses[id * JOINTS + k] = J[k]; }
}
