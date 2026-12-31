// What the sea knows of the iceberg: it mirrors it, and froths where it washes about its
// foot. wake.ts lays this between scene.wgsl and wake.wgsl; berg.ts fills both bindings.
// With no berg in the picture `ICE.o.w` is 0 and all of this gives nothing at all.
struct Ice {
  o: vec4f,                        // where its middle stands on the sea; w = 1 while it is there
  u: vec4f, v: vec4f, w: vec4f,    // its own three directions
  how: vec4f,                      // its net: metres of a full unit, how far gone over to the next size
  when: vec4f,                     // seconds of the night, focal length in pixels, middle of `line` in its own metres
  size: vec4f,                     // of the picture
  spare: vec4f,
  line: array<vec4f, 45>,          // how far from that middle the water meets the ice, every two degrees
};
@group(1) @binding(10) var iceMirror: texture_2d<f32>;
@group(1) @binding(11) var<uniform> ICE: Ice;

// A place of the sea as the ice sees it: metres out from its foot, and which way (0 to 1 round about).
fn offIce(p: vec2f) -> vec2f {
  let c = p - ICE.o.xy; let k = 1.0 / dot(ICE.u.xy, ICE.u.xy); let q = vec2f(dot(c, ICE.u.xy) * k, dot(c, ICE.v.xy)) - ICE.when.zw;
  let a = fract(atan2(q.y, q.x) / 6.2831853); let i = a * 180.0; let n = u32(i) % 180u; let m = (n + 1u) % 180u;
  return vec2f(length(q) - mix(ICE.line[n / 4u][n % 4u], ICE.line[m / 4u][m % 4u], fract(i)), a);
}
// White water about its foot: x thick, y thin. The swell runs up it and falls back.
fn iceFroth(p: vec2f) -> vec2f {
  if (ICE.o.w <= 0.0) { return vec2f(0.0); }
  let c = p - ICE.o.xy; if (dot(c, c) > 3600.0) { return vec2f(0.0); }
  let at = offIce(p); let t = ICE.when.x; let swell = 0.5 + 0.5 * sin(6.2831853 * (t / 7.1 + at.y * 3.0)); let patch_ = vnoise(vec2f(at.y * 60.0, 3.0)) * 0.6 + vnoise(vec2f(at.y * 170.0, 9.0)) * 0.4;
  let wide = 0.25 + 0.9 * swell * patch_; let hit = smoothstep(-0.4, 1.5, t) * exp(-max(t - 5.0, 0.0) / 16.0);
  let thick = (1.0 - smoothstep(0.0, wide, at.x)) * (0.25 + 0.5 * patch_ * swell); let thin = exp(-max(at.x, 0.0) / (0.8 + 1.6 * patch_ + 5.0 * hit)) * (0.16 + 0.34 * patch_ + 0.5 * hit);
  // On the side that is turned to her it boils while she grinds past, and the beaten water stays with the ice when she is gone.
  let to = smoothstep(-0.35, 0.65, c.y / max(length(c), 0.1)); let lane = smoothstep(-0.1, 0.6, t) * exp(-max(t - 6.0, 0.0) / 22.0) * to; let q = vec2f(at.y * 95.0, at.x);
  let churn = vnoise(q * 0.55 + vec2f(3.0, -t * 0.7)) * 0.55 + vnoise(q * 1.7 + vec2f(t * 0.5, 11.0)) * 0.45; let out = max(at.x, 0.0);
  let boil = lane * smoothstep(0.30, 0.75, churn + 0.35 * exp(-out / 1.5)) * exp(-out / 3.2) * mix(0.45, 1.0, exp(-max(t - 3.0, 0.0) / 5.0)); let milk = lane * exp(-out / 8.0) * (0.35 + 0.75 * churn);
  return vec2f(max(thick + hit * 0.5 * exp(-out / 2.0), boil), max(thin, milk)) * smoothstep(-1.5, -0.3, at.x);
}
// The berg in the mirror of the sea at `p`, looking up along `r`. It was drawn upside down
// with the eye's own lens, so the mirrored look has only to be followed to where the ice stands.
fn iceIn(p: vec3f, r: vec3f, foot: f32) -> vec4f {
  if (ICE.o.w <= 0.0) { return vec4f(0.0); }
  let flat_ = max(length(r.xy), 1e-3); let h = r.xy / flat_; let c = ICE.o.xy - p.xy; let along = dot(c, h); let aside2 = dot(c, c) - along * along;
  if (aside2 > 1600.0 || along < -36.0) { return vec4f(0.0); }
  let go = max(along - sqrt(max(560.0 - aside2, 0.0)) * 0.72, 0.4); let long = go * mix(0.05, 0.016, F.extra.z) + foot; var sum = vec4f(0.0);
  for (var i = -2; i <= 2; i++) {
    var q = p + vec3f(h, r.z / flat_) * go; q.z += f32(i) * long * 0.5; let s = seaAt(q.xy); q.z = min(2.0 * s - q.z, s);
    let k = F.viewProj * vec4f(q, 1.0); let uv = vec2f(0.5 + 0.5 * k.x / k.w, 0.5 - 0.5 * k.y / k.w); sum += textureSampleLevel(iceMirror, roomSmp, uv, 0.0) * (3.0 - abs(f32(i))) / 9.0;
  }
  return sum;
}
