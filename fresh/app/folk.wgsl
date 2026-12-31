// What makes one of the 2,207 their own: added by folk.ts to people.wgsl, which draws everybody on deck. A person here is
// put together from parts, a body in its clothes, a head and a hat, and `looks` says which, in what colours and how tall.
// After parts.glsl and lids.glsl of PromenadeLab. In `looks` lie first the colours each garment was made in, 32 to a body
// and 32 to a hat, then the eyes, 5 rows to a head, then the records, 8 rows each (MADE, EYES, LOOKS: put in by folk.ts).
var<private> kind_: u32; var<private> place_: u32; var<private> tall_: f32; var<private> face_: vec3f; var<private> lidded: f32;
const JAW = vec3f(0.0, 0.125, 0.017);
const HATLESS = 0x80000000u; // with the number of his look: his hat is off
fn dressed(e: ptr<function, Patch>, part: u32, model: u32, said: u32) -> bool { let look = said & 0x0fffffffu;
  kind_ = (*e).r >> 16u; (*e).r = ((*e).r & 65535u) * 65537u; place_ = part; lidded = 0.0; let b = LOOKS + 8u * look; tall_ = looks[b + 2u].w; if (part == 0u || part == 3u) { return true; }
  let who = bitcast<vec4u>(looks[b]); let fit = looks[b + 1u]; let over = looks[b + 3u]; var p = vec3f((*e).x, (*e).y, (*e).z); face_ = p * 1000.0;
  if (part == 1u) {
    if (who.y > 0u && look == said) { // under a hat, or under a scarf, there is no hair
      if ((who.z & 2u) != 0u) { if (kind_ == 18u && (p.z < over.x + over.y * p.y || p.y < 0.02)) { return false; } }
      else if (kind_ != 17u && p.y > over.x + over.y * p.z) { return false; }
    }
    if ((who.z & 1u) != 0u) { let neck = 1.0 - smoothstep(-0.147, -0.088, p.y); p.x *= 1.0 - 0.37 * neck; p.z = p.z * (1.0 - 0.28 * neck) - 0.009 * neck; }
  } else { p = vec3f(p.x * fit.x, p.y + fit.w, p.z * fit.y + fit.z); }
  // Whoever is drawn smaller as a whole has a head that is not that much smaller; its neck stays as wide as the collar.
  let big = bitcast<f32>(who.w);
  if (big > 0.0) { let k = select(mix(1.0, big, smoothstep(-0.150, -0.085, p.y)), big, part == 2u); p = vec3f(p.x * k, (p.y + JAW.y) * big - JAW.y, (p.z + JAW.z) * k - JAW.z); (*e).r = pack2x16float(unpack2x16float((*e).r) * big); }
  (*e).x = p.x; (*e).y = p.y + looks[model * 32u].w; (*e).z = p.z; return true;
}
fn once(a: u32) -> f32 { var x = (a ^ (a >> 15u)) * 2246822519u; x = (x ^ (x >> 13u)) * 3266489917u; return f32((x ^ (x >> 16u)) >> 8u) / 16777216.0; }
fn shut(id: u32) -> f32 {
  let t = E.push.x + f32(id) * 5.37; let slot = floor(t / 3.5); var d = t - slot * 3.5 - 0.2 - 2.6 * once(u32(slot) * 977u + id * 17u + 1u); var a = smoothstep(0.0, 0.08, d) * (1.0 - smoothstep(0.11, 0.31, d));
  if (once(u32(slot) * 977u + id * 17u + 500009u) > 0.82) { d -= 0.42; a = max(a, smoothstep(0.0, 0.08, d) * (1.0 - smoothstep(0.11, 0.31, d))); } return a;
}
fn lids(c: vec3f, look: u32, head: u32, asleep: bool) -> vec3f {
  var a = 1.0; if (!asleep) { a = shut(look); } let q = face_; if (a <= 0.0 || q.z < 40.0) { return c; } let first = EYES + 5u * head; var out = c;
  for (var k = 0u; k < 2u; k++) {
    let e = looks[first + 2u * k]; let f = looks[first + 2u * k + 1u]; var u = (q.x - e.x) / e.y; if (abs(u) > 1.12) { continue; } u = clamp(u, -1.0, 1.0);
    let top = e.z + u * (e.w + u * f.x); let low = f.y + u * (f.z + u * f.w); let edge = mix(top, low - 0.5, a); let px = 0.5;
    let on = smoothstep(edge - px, edge + px, q.y) * (1.0 - mix(1.0, 0.45, a) * smoothstep(top - 0.1, top + 0.9, q.y)) * (1.0 - smoothstep(top + 1.2, top + 2.6, q.y)) * (1.0 - smoothstep(1.02, 1.12, abs(q.x - e.x) / e.y));
    let v = clamp((q.y - edge) / max(0.5, top - edge), 0.0, 1.0); var skin = looks[first + 4u].rgb * (0.80 + 0.26 * sin(0.35 + 2.3 * v)) * (1.0 - 0.16 * u * u); let lash = (q.y - edge - 0.6) / 0.95; skin *= 1.0 - 0.88 * exp(-lash * lash) * (1.0 - 0.35 * u * u);
    out = mix(out, skin, on); lidded = max(lidded, on);
  }
  return out;
}
fn dyedAs(c: vec3f, model: u32, look: u32, asleep: bool) -> vec3f {
  if (place_ == 3u) { return min(c * BEDDING[4u * (look >> 28u) + (kind_ & 3u)], vec3f(0.93)); } // bedclothes: 12 to 15, of his class
  let b = LOOKS + 8u * look; let who = bitcast<vec4u>(looks[b]); if (place_ == 1u) { return lids(c, look, who.x, asleep); }
  let k = kind_ & 15u; let d = bitcast<vec4u>(looks[b + 4u + k / 4u])[k % 4u]; if (d >> 24u == 0u) { return c; }
  let to = pow(unpack4x8unorm(d).rgb, vec3f(2.2)); let r = c / max(looks[select(model, 63u + who.y, place_ == 2u) * 32u + (kind_ & 31u)].rgb, vec3f(0.003));
  return clamp(to * mix(vec3f(dot(r, vec3f(0.333))), r, 0.55), vec3f(0.0), vec3f(0.93)); // its weave and folds stay, whatever the dye
}
// The slope of a splat and whose it is, in one number.
fn leaned(s: vec2f, id: u32) -> u32 { let q = vec2u(round(clamp(s / 0.03, vec2f(-1.0), vec2f(1.0)) * 511.0) + 512.0); return q.x | (q.y << 10u) | (id << 20u); }
fn leaning(v: u32) -> vec2f { return (vec2f(f32(v & 1023u), f32((v >> 10u) & 1023u)) - 512.0) / 511.0 * 0.03; }
@fragment fn frontOf(f: Out) -> @location(0) u32 { if (dot(f.q, f.q) > 1.0) { discard; } return f.who + 1u; }
