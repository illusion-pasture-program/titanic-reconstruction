// How everybody who keeps to one place holds himself now: 77 joints, from recorded pictures (stances.py of PromenadeLab,
// fresh/folk/poses.py), put where he is in the ship. For folk.ts; the clothes over them are people-arms.wgsl's.
struct Person { at: vec4f, foot: array<vec4f, 2>, walk: vec4f, who: vec4f, now: vec4f /* first row, picture, pictures, 1 lying */, was: vec4f, more: vec4f };
struct Common { up: vec4f, count: vec4u };
@group(0) @binding(0) var<uniform> C: Common;
@group(0) @binding(1) var<storage, read> people: array<Person>;
@group(0) @binding(2) var<storage, read> work: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> poses: array<mat4x4f>;
const JOINTS = 77u;
@compute @workgroup_size(77) fn main(@builtin(workgroup_id) g: vec3u, @builtin(local_invocation_index) k: u32) {
  let id = g.x; if (id >= C.count.x) { return; } let P = people[id]; let n = u32(P.now.z); let i = u32(P.now.y) % n; let f = fract(P.now.y); let p = u32(P.now.x) + 3u * (i * JOINTS + k); let q = u32(P.now.x) + 3u * ((i + 1u) % n * JOINTS + k);
  let a = mix(work[p], work[q], f); let b = mix(work[p + 1u], work[q + 1u], f); let c = mix(work[p + 2u], work[q + 2u], f);
  var M = mat3x3f(vec3f(a.x, b.x, c.x), vec3f(a.y, b.y, c.y), vec3f(a.z, b.z, c.z)); var t = vec3f(a.w, b.w, c.w);
  if (k == 4u) { M = mat3x3f(vec3f(1.0, 0.0, 0.0), vec3f(0.0, 1.0, 0.0), vec3f(0.0, 0.0, 1.0)); t = vec3f(0.0); } // his place: `lay` makes him taller or shorter about it
  // The ship lies x forward, y to port, z up; he looks along z with y up.
  let s = sin(P.at.w); let o = cos(P.at.w); let S = mat3x3f(vec3f(-s, o, 0.0), vec3f(0.0, 0.0, 1.0), vec3f(o, s, 0.0)); let Q = S * M; let at = P.at.xyz + S * t;
  // Joint 3: how much he walks, none of it. Joint 5: how plumb leans in her, for whoever stands on his feet.
  var w = vec3f(0.0); if (k == 5u && P.now.w < 0.5) { w = vec3f(C.up.xy, P.at.z); } if (k == 5u && P.now.w >= 0.5) { w.z = P.at.z; }
  if (k == 4u) { w.y = P.more.x; w.z = P.more.y; } // under bedclothes nothing of him is drawn beyond this line, metres toward his feet; then how far off the boards are, 1 + 100 left + right in cm, 0 if he has none
  poses[id * JOINTS + k] = mat4x4f(vec4f(Q[0], w.x), vec4f(Q[1], w.y), vec4f(Q[2], w.z), vec4f(at, 1.0));
}
