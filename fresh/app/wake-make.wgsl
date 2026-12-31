// Makes the pictures wake.wgsl looks up. `unpack_` and `half_` run once, when the
// page loads: the map of bake-wake.py, sheet by sheet, with its smaller copies.
// `ripples` runs in every picture she is under way: the open sea on three tiles.
struct Job { at: u32, w: u32, h: u32, d: f32, layer: u32, scale: f32, time: f32, n: u32 };
@group(0) @binding(0) var<uniform> J: Job;
@group(0) @binding(1) var<storage, read> map: array<u32>;
@group(0) @binding(2) var wave: texture_storage_2d_array<rgba16float, write>;
@group(0) @binding(3) var white: texture_storage_2d_array<rgba8unorm, write>;
@group(0) @binding(4) var waveUp: texture_2d_array<f32>;
@group(0) @binding(5) var whiteUp: texture_2d_array<f32>;
@group(0) @binding(6) var<storage, read> waves: array<vec4f>;

fn high(x: i32, y: i32) -> f32 {
  let i = clamp(x, 0, i32(J.w) - 1); let j = clamp(abs(y), 0, i32(J.h) - 1); return f32(bitcast<i32>(map[J.at + u32(j) * J.w + u32(i)] << 16u) >> 16u) * J.scale;
}
@compute @workgroup_size(8, 8) fn unpack_(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= J.w || id.y >= J.h) { return; } let x = i32(id.x); let y = i32(id.y); let v = map[J.at + id.y * J.w + id.x];
  let g = vec2f(high(x + 1, y) - high(x - 1, y), high(x, y + 1) - high(x, y - 1)) / (2.0 * J.d);
  textureStore(wave, id.xy, 0, vec4f(high(x, y), g, 0.0)); textureStore(white, id.xy, 0, vec4f(f32((v >> 16u) & 255u), f32(v >> 24u), 0.0, 0.0) / 255.0);
}
// Four points become one. The slopes that cancel out are not lost: how rough the water is goes into the last number.
@compute @workgroup_size(8, 8) fn half_(@builtin(global_invocation_id) id: vec3u) {
  let size = vec2i(textureDimensions(wave)); if (any(vec2i(id.xy) >= size)) { return; } var s = vec4f(0.0); var q = 0.0; var f = vec4f(0.0); let top = vec2i(textureDimensions(waveUp)) - 1;
  for (var k = 0; k < 4; k++) { let at = min(vec2i(id.xy) * 2 + vec2i(k & 1, k >> 1), top); let v = textureLoad(waveUp, at, 0, 0); s += v * 0.25; q += dot(v.yz, v.yz) * 0.25; f += textureLoad(whiteUp, at, 0, 0) * 0.25; }
  textureStore(wave, id.xy, 0, vec4f(s.xyz, s.w + max(q - dot(s.yz, s.yz), 0.0))); textureStore(white, id.xy, 0, f);
}
// J.n points to a side. Waves shorter than a few of them fade out, into the last number.
@compute @workgroup_size(8, 8) fn ripples(@builtin(global_invocation_id) id: vec3u) {
  let uv = (vec2f(id.xy) + 0.5) / f32(J.n); var h = 0.0; var g = vec2f(0.0); var lost = 0.0;
  for (var i = id.z * J.w; i < (id.z + 1u) * J.w; i++) {
    let a = waves[i * 2u]; let b = waves[i * 2u + 1u]; let k = a.xy * b.y; let long = length(k); let turn = long * 6.2831853 / (b.y * f32(J.n)); let keep = exp(-turn * turn / 14.0);
    let w = fract(dot(a.xy, uv)) * 6.2831853 - a.z * J.time + b.x; let c = cos(w); let s = sin(w); let slope = a.w * keep;
    h += slope / long * s; g += k / long * slope * c; lost += 0.5 * a.w * a.w * (1.0 - keep * keep);
  }
  textureStore(wave, id.xy, id.z, vec4f(h, g, lost));
}
