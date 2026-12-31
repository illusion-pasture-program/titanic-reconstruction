// A head from its maps into patches, 32 bytes each: head_jit.glsl of PromenadeLab. The maps: how far the skin is from the
// line through the head, its colours, and what is skin, eye, hair or mouth. folk.ts makes a level of it when somebody is close.
struct Patch { x: f32, y: f32, z: f32, rgba: u32, a: u32, b: u32, r: u32, joints: u32 };
struct Way { extent: vec2u, start: u32, emphasis: u32, scale: f32, wide: f32, least: f32, most: f32 };
@group(0) @binding(0) var<uniform> W: Way;
@group(0) @binding(1) var<storage, read> radii: array<f32>;
@group(0) @binding(2) var<storage, read> labels: array<u32>;
@group(0) @binding(3) var pigment: texture_2d<f32>;
@group(0) @binding(4) var smp: sampler;
@group(0) @binding(5) var<storage, read_write> out: array<Patch>;
const PI = 3.14159265359; override GW: u32 = 192; override GH: u32 = 144; override LW: u32 = 576; override LH: u32 = 384;
fn texel(x: i32, y: i32) -> f32 { let w = i32(GW); return radii[u32(clamp(y, 0, i32(GH) - 1) * w + (x % w + w) % w)]; }
fn straight(uv: vec2f) -> f32 { let p = uv * vec2f(f32(GW), f32(GH)) - 0.5; let i = vec2i(floor(p)); let f = p - floor(p); return mix(mix(texel(i.x, i.y), texel(i.x + 1, i.y), f.x), mix(texel(i.x, i.y + 1), texel(i.x + 1, i.y + 1), f.x), f.y); }
fn smooth_(uv: vec2f) -> f32 {
  let p = uv * vec2f(f32(GW), f32(GH)) - 0.5; let i = vec2i(floor(p)); let f = p - floor(p); let g = 1.0 - f; var sum = 0.0;
  let w = array<vec2f, 4>(g * g * g / 6.0, (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, (4.0 - 6.0 * g * g + 3.0 * g * g * g) / 6.0, f * f * f / 6.0);
  for (var y = 0; y < 4; y++) { for (var x = 0; x < 4; x++) { sum += w[x].x * w[y].y * texel(i.x + x - 1, i.y + y - 1); } } return sum;
}
fn unwarp(at: vec2f) -> vec2f {
  let st = vec2f(fract(at.x), clamp(at.y, 0.0, 1.0)); var uv = st; if (W.emphasis > 0u) { let k = vec2f(2.0 * PI, PI); let s = vec2f(-0.54 / (2.0 * PI), 0.13); for (var i = 0; i < 5; i++) { uv -= (uv + s * sin(k * uv) - st) / (1.0 + s * k * cos(k * uv)); } } return clamp(uv, vec2f(0.0), vec2f(1.0));
}
fn surface(st: vec2f) -> vec3f {
  let uv = unwarp(st); let goal = (uv.x * 2.0 - 1.0) * PI; var a = goal; for (var i = 0; i < 6; i++) { a -= (a + 0.65 * sin(a) - goal) / (1.0 + 0.65 * cos(a)); }
  let phi = uv.y * (1.88 + PI * 0.5) - 1.88; let r = mix(straight(uv), smooth_(uv), smoothstep(0.75, 1.18, abs(a))) * 1000.0; let rho = r * cos(max(phi, 0.0));
  return vec3f(rho * sin(a), 37.0 + 100.0 * min(phi, 0.0) + r * sin(max(phi, 0.0)), rho * cos(a) - 28.0);
}
@compute @workgroup_size(16, 16) fn main(@builtin(global_invocation_id) g: vec3u) {
  if (any(g.xy >= W.extent)) { return; } let step_ = 1.0 / vec2f(W.extent); let st = (vec2f(g.xy) + 0.5) * step_; let mm = surface(st);
  let dx = 0.5 * (surface(st + vec2f(step_.x, 0.0)) - surface(st - vec2f(step_.x, 0.0))); let dy = 0.5 * (surface(st + vec2f(0.0, step_.y)) - surface(st - vec2f(0.0, step_.y)));
  var n = cross(dx, dy); let l = length(n); n = select(normalize(mm + vec3f(0.0, 0.0, 1e-4)), n / max(l, 1e-9), l > 1e-6); let p = mm * 0.001 * W.scale;
  // The colour of the whole of the patch and not of its middle alone.
  var c = vec3f(0.0); for (var y = 0; y < 4; y++) { for (var x = 0; x < 4; x++) { c += textureSampleLevel(pigment, smp, st + (vec2f(f32(x), f32(y)) - 1.5) * 0.25 * step_, 0.0).rgb; } }
  let uv = unwarp(st); let q = min(vec2u(uv * vec2f(f32(LW), f32(LH))), vec2u(LW - 1u, LH - 1u)); let at = q.y * LW + q.x; let kind = 16u + min((labels[at / 4u] >> (8u * (at % 4u))) & 255u, 3u);
  let w = clamp(max(length(dx), length(dy)) * 0.001 * W.scale * W.wide, W.least * W.scale, W.most * W.scale);
  let blend = max(smoothstep(0.0, 1.0, (p.y + 0.148) / 0.050), smoothstep(0.0, 1.0, (p.z - 0.026) / 0.018)); let all = blend >= 1.0;
  out[W.start + g.y * W.extent.x + g.x] = Patch(p.x, p.y, p.z, pack4x8unorm(vec4f(c / 16.0, 0.0)), pack2x16float(n.xy), pack2x16float(vec2f(n.z, 0.0)) & 65535u, (pack2x16float(vec2f(w)) & 65535u) | (kind << 16u), select(1u, 2u, all) | (2u << 8u) | (select(u32(round(blend * 65535.0)), 0u, all) << 16u));
}
