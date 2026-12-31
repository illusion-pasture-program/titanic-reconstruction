// Everybody's clothes, or bare arms, as they lie over a solid body at this moment: arms.glsl of PromenadeLab, where sleeve_give.py,
// torso_give.py and skirt_give.py say how it was worked out (bone, muscle, skin, and cloth over them, for every way he bends).
// Six parts to a person, each 32 rows of 28 places: left arm, right arm, left leg, right leg, trunk, and a skirt or long coat.
// Trunks and skirts go first, in a pass of their own, for the sleeves are sewn to the trunk. people.wgsl hangs the patches on them.
struct Person { at: vec4f, foot: array<vec4f, 2>, walk: vec4f, who: vec4f, now: vec4f, was: vec4f, more: vec4f };
struct Common { up: vec4f, count: vec4u };
@group(0) @binding(0) var<uniform> C: Common;
@group(0) @binding(1) var<storage, read> people: array<Person>;
@group(0) @binding(2) var<storage, read> poses: array<mat4x4f>;
@group(0) @binding(3) var<storage, read> cut: array<vec4u>;
@group(0) @binding(4) var<storage, read_write> lies: array<vec4u>; // place, and the way it faces in two halves
override TRUNKS: bool = false;
const JOINTS = 77u; const ROUND = 28u; const ROWS = 32u; const N = 896u; const LIMBS = 6u; const HEADS = 24u;
var<workgroup> laid: array<vec3f, 896>; var<workgroup> seam: array<vec3f, 28>;
fn quat(m: mat4x4f) -> vec4f {
  let t = m[0].x + m[1].y + m[2].z;
  if (t > 0.0) { let s = 2.0 * sqrt(1.0 + t); return vec4f(m[1].z - m[2].y, m[2].x - m[0].z, m[0].y - m[1].x, 0.25 * s * s) / s; }
  if (m[0].x > m[1].y && m[0].x > m[2].z) { let s = 2.0 * sqrt(1.0 + m[0].x - m[1].y - m[2].z); return vec4f(0.25 * s * s, m[0].y + m[1].x, m[2].x + m[0].z, m[1].z - m[2].y) / s; }
  if (m[1].y > m[2].z) { let s = 2.0 * sqrt(1.0 + m[1].y - m[0].x - m[2].z); return vec4f(m[0].y + m[1].x, 0.25 * s * s, m[1].z + m[2].y, m[2].x - m[0].z) / s; }
  let s = 2.0 * sqrt(1.0 + m[2].z - m[0].x - m[1].y); return vec4f(m[2].x + m[0].z, m[1].z + m[2].y, 0.25 * s * s, m[0].y - m[1].x) / s;
}
fn mul(a: vec4f, b: vec4f) -> vec4f { return vec4f(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
fn turned(q: vec4f, v: vec3f) -> vec3f { let t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
fn conj(q: vec4f) -> vec4f { return vec4f(-q.xyz, q.w); }
fn real(i: u32) -> vec4f { return bitcast<vec4f>(cut[i]); }
fn signs(v: vec2f) -> vec2f { return select(vec2f(1.0), vec2f(-1.0), v < vec2f(0.0)); }
fn facing(m: vec3f) -> u32 { let n = m / (abs(m.x) + abs(m.y) + abs(m.z)); return pack2x16snorm(select((1.0 - abs(n.yx)) * signs(n.xy), n.xy, n.z >= 0.0)); }
fn facingOf(v: u32) -> vec3f { let o = unpack2x16snorm(v); let z = 1.0 - abs(o.x) - abs(o.y); return vec3f(o - max(-z, 0.0) * signs(o), z); }
// Where a place of the seam is on the trunk as that lies now. `spot`: how far round and down the trunk.
fn worn(block: u32, lie: u32, place: vec3f, spot: u32) -> vec3f {
  var u = f32(spot & 65535u) / 65536.0 * f32(ROUND); var v = f32(spot >> 16u) / 65535.0 * f32(ROWS - 1u); let c = u32(u) % ROUND; let d = (c + 1u) % ROUND; let row = min(u32(v), ROWS - 2u); u = fract(u); v -= f32(row);
  let i = array<u32, 4>(row * ROUND + c, row * ROUND + d, row * ROUND + ROUND + c, row * ROUND + ROUND + d); let w = array<f32, 4>((1.0 - u) * (1.0 - v), u * (1.0 - v), (1.0 - u) * v, u * v);
  var p: array<vec3f, 4>; var q: array<vec3f, 4>; var n = vec3f(0.0); var m = vec3f(0.0); var g = vec3f(0.0); var h = vec3f(0.0);
  for (var j = 0u; j < 4u; j++) { q[j] = real(block + 2u * i[j]).xyz; m += w[j] * real(block + 2u * i[j] + 1u).xyz; h += w[j] * q[j]; let l = lies[lie + i[j]]; p[j] = bitcast<vec3f>(l.xyz); n += w[j] * facingOf(l.w); g += w[j] * p[j]; }
  n = normalize(n); m = normalize(m); let t = mix(p[2] - p[0], p[3] - p[1], u); let f = mix(q[2] - q[0], q[3] - q[1], u); let a = normalize(t - n * dot(n, t)); let b = normalize(f - m * dot(m, f));
  return g + mat3x3f(a, cross(n, a), n) * (transpose(mat3x3f(b, cross(m, b), m)) * (place - h));
}

@compute @workgroup_size(128) fn main(@builtin(workgroup_id) g: vec3u, @builtin(local_invocation_index) lane: u32) {
  let id = g.x; let limb = g.y + select(0u, 4u, TRUNKS); let pair = select(limb / 2u, 3u, limb == 5u); let arm = select(limb & 1u, 0u, limb == 5u); let k = id * JOINTS; if (id >= C.count.x) { return; }
  let who = u32(people[id].who.x); let head = cut[who + HEADS * pair]; let trunk = cut[who + HEADS * 2u];
  if (head.y == 0u || (pair == 3u && poses[k + 4u][0].w >= 1.0)) { return; } // who only walks has a recorded skirt
  let sewn = pair == 0u && trunk.y > 0u;
  let K = min(head.y, 64u); let first = head.x + arm * (2u * N + 3u * K + K * N / 2u); let wide = bitcast<f32>(select(head.w, head.z, arm == 0u));
  // How shoulder, elbow and wrist are bent; or hip, knee and ankle; or the back, and either arm against the chest; of a skirt hips and thighs, against the deck.
  var by = vec4u(1u, 6u - arm, 8u - arm, 22u - arm); if (pair == 1u) { by = vec4u(0u, 12u - 3u * arm, 13u - 3u * arm, 20u - arm); } else if (pair == 2u) { by = vec4u(0u, 1u, 6u, 5u); } else if (pair == 3u) { by = vec4u(3u, 0u, 12u, 9u); }
  let chest = quat(poses[k + by.x]); let upper = quat(poses[k + by.y]); let fore = quat(poses[k + by.z]); let hand = quat(poses[k + by.w]);
  let a = mul(conj(chest), upper); var b = mul(conj(upper), fore); var c = mul(conj(fore), hand); if (pair == 2u) { c = mul(conj(upper), hand); } if (pair == 3u) { b = mul(conj(chest), fore); c = mul(conj(chest), hand); }
  var share: array<f32, 64>; var sum = 0.0;
  if (pair == 2u) { // what back, left arm and right arm do to a trunk adds up: a third of the ways of bending for each
    let m = K / 3u;
    for (var n = 0u; n < 3u; n++) {
      var all = 0.0; var q = a; if (n == 1u) { q = b; } else if (n == 2u) { q = c; } let reach = select(bitcast<f32>(head.w), wide, n == 0u);
      for (var i = n * m; i < n * m + m; i++) { var d = dot(q, real(first + 2u * N + 3u * i + n)); d = 1.0 - d * d; share[i] = exp(-d * d / reach) + 1e-12; all += share[i]; }
      for (var i = n * m; i < n * m + m; i++) { share[i] /= all; }
    }
    sum = 1.0;
  } else {
    for (var i = 0u; i < K; i++) {
      let o = first + 2u * N + 3u * i; let q = vec3f(dot(a, real(o)), dot(b, real(o + 1u)), dot(c, real(o + 2u))); let p = 1.0 - q * q;
      share[i] = exp(-select(p.x + p.y + p.z, dot(p, p), pair == 3u) / wide) + 1e-12; sum += share[i]; // each as it was fitted: skirts squared, arms and legs not
    }
  }
  for (var i = lane; i < N; i += 128u) {
    let rest = real(first + 2u * i); let two = cut[first + 2u * i + 1u].w; let edge = sewn && i < ROUND; let w = select(rest.w, f32(two >> 16u) / 65535.0, edge); let A = poses[k + (two & 255u)]; let B = poses[k + ((two >> 8u) & 255u)];
    let qa = quat(A); var qb = quat(B); if (dot(qa, qb) < 0.0) { qb = -qb; }
    let t = B[3].xyz - A[3].xyz; var r = mix(qa, qb, w); let n = 1.0 / length(r); var x: vec3f; let p = vec4f(rest.xyz, 1.0);
    if ((two & 255u) < 2u) { x = mix((A * p).xyz, (B * p).xyz, w); } // at the armhole as the coat it is sewn to
    else { let d = 0.5 * w * n * vec4f(qb.w * t + cross(t, qb.xyz), -dot(t, qb.xyz)); let q = r * n; x = turned(q, rest.xyz) + A[3].xyz + 2.0 * (q.w * d.xyz - d.w * q.xyz + cross(q.xyz, d.xyz)); }
    r *= n; var give = vec3f(0.0);
    for (var j = 0u; j < K; j++) { if (share[j] > sum * 0.0005) {
      let v = cut[first + 2u * N + 3u * K + (j * N + i) / 2u]; let h = select(v.zw, v.xy, (i & 1u) == 0u); give += share[j] * vec3f(unpack2x16float(h.x), unpack2x16float(h.y).x);
    } }
    laid[i] = x + turned(r, give / sum);
    if (edge) { seam[i] = worn(trunk.x, (id * LIMBS + 4u) * N, rest.xyz, cut[first + 2u * i].w) - laid[i]; }
  }
  workgroupBarrier();
  // The first row is where the coat is, to the hair; what that takes is given up again over a hand's breadth.
  if (sewn) { for (var i = lane; i < 6u * ROUND; i += 128u) { laid[i] += seam[i % ROUND] * (1.0 - smoothstep(0.0, 6.0, f32(i / ROUND))); } }
  workgroupBarrier();
  for (var i = lane; i < N; i += 128u) {
    let e = i % ROUND; let o = i - e; let above = select(i, i - ROUND, o > 0u); let below = select(i, i + ROUND, o + ROUND < N);
    let n = normalize(cross(laid[o + (e + 1u) % ROUND] - laid[o + (e + ROUND - 1u) % ROUND], laid[below] - laid[above]));
    lies[(id * LIMBS + limb) * N + i] = vec4u(bitcast<vec3u>(laid[i]), facing(n));
  }
}
