// What is worked out before the picture: the billows once, and for every picture which
// tiles of it hold gas, and how much sun the smoke keeps from the ship. After plume.wgsl.
@group(2) @binding(4) var<storage, read_write> tiles: array<vec4f>; // for each tile and source: from, to; the same in the sea
@group(2) @binding(5) var shadeOut: texture_storage_2d<rgba8unorm, write>;

fn past(e: vec3f, d: vec3f, s: u32, wide: f32) -> vec2f {
  var far = vec2f(1e9, -1.0);
  for (var i = 0u; i < LAST; i++) {
    let a = gas[s].k[i].a; let b = gas[s].k[i + 1u].a; let ab = b.xyz - a.xyz; let l = max(length(ab), 1e-4); let u = ab / l; let v = e - a.xyz;
    // A tile sees a cone, so the pipe is taken wider by what the cone is there.
    let near = max(dot(a.xyz + ab * 0.5 - e, d), 0.0) + l * 0.5; let R = max(a.w, b.w) * 1.42 + wide * near;
    let du = dot(d, u); let vu = dot(v, u); let D = d - u * du; let V = v - u * vu; let A = dot(D, D); let B = dot(D, V); let G = dot(V, V) - R * R;
    var t0 = -1e9; var t1 = 1e9;
    if (A > 1e-7) { let h = B * B - A * G; if (h < 0.0) { continue; } let q = sqrt(h); t0 = (-B - q) / A; t1 = (-B + q) / A; } else if (G > 0.0) { continue; }
    let lo = -R; let hi = l + R;
    if (abs(du) > 1e-6) { let x = (lo - vu) / du; let y = (hi - vu) / du; t0 = max(t0, min(x, y)); t1 = min(t1, max(x, y)); } else if (vu < lo || vu > hi) { continue; }
    if (t1 > max(t0, 0.0)) { far = vec2f(min(far.x, max(t0, 0.0)), max(far.y, t1)); }
  }
  return far;
}
@compute @workgroup_size(8, 8) fn inTiles(@builtin(global_invocation_id) id: vec3u) {
  let across = u32(C.size.z); let down = (u32(C.size.y) + 7u) / 8u; if (id.x >= across || id.y >= down) { return; }
  let px = (vec2f(id.xy) + 0.5) * 8.0; let q = C.inv * vec4f(px.x / C.size.x * 2.0 - 1.0, 1.0 - px.y / C.size.y * 2.0, 0.5, 1.0); let e = C.eye.xyz; let d = normalize(q.xyz / q.w - e);
  let up = normalize(vec3f(-C.pose.y, -C.pose.z, 1.0)); let over = (e.z - (C.pose.x + C.pose.y * (e.x - C.pose.w) + C.pose.z * e.y)) * up.z;
  let em = e - up * 2.0 * over; let dm = d - up * 2.0 * dot(d, up); let sea = C.more.y > 0.5 && over > 0.0 && dot(d, up) < C.more.x * 1.5;
  for (var s = 0u; s < 8u; s++) {
    let o = (id.y * across + id.x) * 8u + s; if (s >= u32(C.size.w)) { tiles[o] = vec4f(1e9, -1.0, 1e9, -1.0); continue; }
    var m = vec2f(1e9, -1.0); if (sea) { m = past(em, dm, s, C.more.x + 0.05); }
    tiles[o] = vec4f(past(e, d, s, C.more.x), m);
  }
}
// The shade: a map of the plane 30 m over the keel, looked at along the sun.
@compute @workgroup_size(8, 8) fn shadeMap(@builtin(global_invocation_id) id: vec3u) {
  let size = vec2f(textureDimensions(shadeOut)); let uv = (vec2f(id.xy) + 0.5) / size; let at = vec3f(uv.x * 300.0 - 20.0, uv.y * 144.0 - 72.0, 30.0); let l = C.sun.xyz; var tau = 0.0;
  for (var s = 0u; s < u32(C.size.w); s++) {
    let r = past(at, l, s, 0.0); if (r.y < 0.0) { continue; }
    let to = min(r.y, r.x + 400.0); let step = (to - r.x) / 24.0;
    for (var i = 0; i < 24; i++) { let t = spotIn(s, at + l * (r.x + (f32(i) + 0.5) * step)); if (t.away < 1.4) { tau += gasAt(s, t, 0.0).thick * step; } }
  }
  textureStore(shadeOut, id.xy, vec4f(exp(-tau * C.more.z)));
}

// --- the billows --------------------------------------------------------------------
@group(2) @binding(6) var billowsOut: texture_storage_3d<rgba8unorm, write>;
fn rand3(p: vec3i, n: i32, seed: u32) -> vec3f {
  let q = vec3u(((p % n) + n) % n); var h = q * vec3u(1597334673u, 3812015801u, 2798796415u); var x = (h.x ^ h.y ^ h.z ^ (seed * 747796405u)) * 1597334673u;
  x ^= x >> 15u; x *= 2246822519u; let a = x ^ (x >> 13u); let b = a * 3266489917u; let c = (b ^ (b >> 16u)) * 668265263u; return vec3f(vec3u(a, b, c) >> vec3u(8u)) / 16777216.0;
}
fn cells(p: vec3f, n: i32, seed: u32) -> f32 { // 1 in the middle of a ball, 0 between them
  let q = p * f32(n); let i = vec3i(floor(q)); var m = 9.0;
  for (var x = -1; x <= 1; x++) { for (var y = -1; y <= 1; y++) { for (var z = -1; z <= 1; z++) { let c = i + vec3i(x, y, z); let v = vec3f(c) + rand3(c, n, seed) - q; m = min(m, dot(v, v)); } } }
  return clamp(1.0 - sqrt(m), 0.0, 1.0);
}
fn waves(p: vec3f, n: i32, seed: u32) -> f32 {
  let q = p * f32(n); let i = vec3i(floor(q)); let f = q - floor(q); let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); var s = 0.0;
  for (var c = 0; c < 8; c++) { let o = vec3i(c & 1, (c >> 1) & 1, c >> 2); let g = rand3(i + o, n, seed) * 2.0 - 1.0; let w = mix(1.0 - u, u, vec3f(o)); s += dot(g, f - vec3f(o)) * w.x * w.y * w.z; }
  return s;
}
@compute @workgroup_size(4, 4, 4) fn makeBillows(@builtin(global_invocation_id) id: vec3u) {
  let p = (vec3f(id) + 0.5) / vec3f(textureDimensions(billowsOut));
  let heads = cells(p, 4, 1u) * 0.62 + cells(p, 9, 2u) * 0.26 + cells(p, 19, 3u) * 0.12; let soft = waves(p, 3, 4u) + 0.5 * waves(p, 6, 5u);
  let r = clamp((heads - 0.5) * 1.35 + soft * 0.55 + 0.5, 0.0, 1.0);
  let g = clamp((cells(p, 11, 6u) * 0.6 + cells(p, 23, 7u) * 0.4 - 0.5) * 1.6 + 0.5, 0.0, 1.0);
  textureStore(billowsOut, id, vec4f(r, g, clamp(waves(p, 3, 8u) * 0.9 + 0.5 * waves(p, 7, 9u) + 0.5, 0.0, 1.0), clamp(waves(p, 3, 10u) * 0.9 + 0.5 * waves(p, 7, 11u) + 0.5, 0.0, 1.0)));
}
