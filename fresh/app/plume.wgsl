// The gas itself: how thick smoke and steam are at a place. smoke.ts gives the line
// each lies along; here it gets its billows. Shared by plume-draw.wgsl and plume-work.wgsl.
struct Cam {
  inv: mat4x4f,
  eye: vec4f,    // w = near distance
  pose: vec4f,   // of the sea, as F.pose
  size: vec4f,   // of the half picture, tiles across, number of sources
  sun: vec4f,    // w = share of its light that is left
  more: vec4f,   // half the angle a tile spans; 1 with a sea to mirror in; strength of the shade
  turns: array<vec4f, 8>, // how far each size of billow has come: `now / 2^k`, k from -14
};
// a: place, radius. b: way it goes, share hidden to a metre. c: age, dryness, size of
// billows, share of it that is drops yet. d: light of lamps there.
struct Knot { a: vec4f, b: vec4f, c: vec4f, d: vec4f };
// h0: colour, 1 for steam. h1: aside, seed. h2: seconds between two of `past`, age of the first of them, life.
struct Source { h0: vec4f, h1: vec4f, h2: vec4f, h3: vec4f, k: array<Knot, 40>, past: array<vec4f, 64> };
@group(2) @binding(0) var<uniform> C: Cam;
@group(2) @binding(1) var<storage, read> gas: array<Source, 8>;
@group(2) @binding(2) var billows: texture_3d<f32>;
@group(2) @binding(3) var again: sampler;

const LAST = 39u;
struct Spot3 { i: u32, f: f32, R: f32, away: f32, q: vec2f, side: vec3f, up: vec3f, to: vec3f, age: f32 };
// Where a place lies in the plume: by the planes across its line, which are in order.
fn spotIn(s: u32, p: vec3f) -> Spot3 {
  var lo = 0u; var hi = LAST;
  for (var n = 0; n < 6; n++) { if (hi - lo <= 1u) { break; } let m = (lo + hi) / 2u; if (dot(p - gas[s].k[m].a.xyz, gas[s].k[m].b.xyz) > 0.0) { lo = m; } else { hi = m; } }
  let a = gas[s].k[lo]; let b = gas[s].k[hi]; let x = dot(p - a.a.xyz, a.b.xyz); let y = dot(b.a.xyz - p, b.b.xyz);
  let f = clamp(x / max(x + y, 1e-6), 0.0, 1.0); let R = mix(a.a.w, b.a.w, f); let to = normalize(mix(a.b.xyz, b.b.xyz, f));
  let v = p - mix(a.a.xyz, b.a.xyz, f); let up = normalize(cross(to, gas[s].h1.xyz)); let side = cross(up, to); let q = vec2f(dot(v, side), dot(v, up)) / R;
  // Before the mouth and past the end there is nothing.
  let out = select(0.0, 9.0, (lo == 0u && x < 0.0) || (hi == LAST && y < 0.0));
  return Spot3(lo, f, R, length(q) + out, q, side, up, to, mix(a.c.x, b.c.x, f));
}
fn puffAt(s: u32, age: f32) -> f32 {
  let x = clamp((age + gas[s].h2.y) / gas[s].h2.x, 0.0, 254.9); let i = u32(x); let a = gas[s].past[i / 4u][i % 4u]; let j = i + 1u; let b = gas[s].past[j / 4u][j % 4u];
  // Older than is written down: all puffs have long run into one another.
  return mix(mix(a, b, fract(x)), gas[s].h2.w, smoothstep(170.0, 240.0, x));
}
// One size of billow. It is born small beside the plume, grows with it and is
// gone when it has turned over: `grown` runs from 0 to 2 in that time.
fn billow(s: u32, k: i32, t: Spot3, grown: f32) -> vec4f {
  let n = clamp(k + 14, 0, 31); let seed = gas[s].h1.w + f32(k) * 0.379;
  let turn = C.turns[n / 4][n % 4] - t.age * exp2(-f32(k));
  // The middle runs ahead and the rim hangs back, as in every jet: so a billow rolls outward.
  let r2 = dot(t.q, t.q); let roll = grown * 0.26 * r2;
  let q = vec3f((turn + roll) * 0.40, t.q * (0.44 - 0.05 * grown)) + vec3f(0.0, seed * 0.7131, seed);
  let w = textureSampleLevel(billows, again, q * 0.5 + 0.31, 0.0).ba - 0.5;
  return textureSampleLevel(billows, again, q + vec3f(w.y, w.x, -w.y) * 0.16 * grown, 0.0);
}
struct Gas { thick: f32, mean: f32, puff: f32, lamp: vec3f }; // mean: without billows
fn gasAt(s: u32, t: Spot3, fine: f32) -> Gas {
  if (t.away > 1.45) { return Gas(0.0, 0.0, 0.0, vec3f(0.0)); }
  let a = gas[s].k[t.i]; let b = gas[s].k[t.i + 1u]; let c = mix(a.c, b.c, t.f); let steam = gas[s].h0.w;
  let level = c.z; let k = floor(level); let f = level - k; let w = f * f * (3.0 - 2.0 * f);
  let A = billow(s, i32(k), t, 1.0 + f); let B = billow(s, i32(k) + 1, t, f);
  var n = (A.r - 0.5) * (1.0 - w) + (B.r - 0.5) * w; n = n / sqrt(w * w + (1.0 - w) * (1.0 - w));
  let g = mix(A.g, B.g, w);
  // Within the pipe it is even. Outside the rim is all heads and hollows.
  let born = smoothstep(0.0, 1.2, t.age * exp2(-level)); let rough = mix(0.25, 1.0, born);
  let rim = 0.98 + (n * 1.15 + (g - 0.5) * 0.38 * fine) * rough; let deep = 1.0 - t.away / max(rim, 0.12);
  // Far aft the air's own eddies have taken its rim apart: it thins out from the middle.
  // By night steam is lit from one side and stars stand behind it: there its rim thins out as a jet's does.
  let old = smoothstep(12.0, 90.0, t.age) * (1.0 - steam); let night = select(0.0, 1.0, gas[s].h3.w > 0.0); let firm = smoothstep(0.0, mix(0.62, 0.34 + 0.46 * night, steam) + 0.38 * old, deep); let body = mix(firm, firm * firm * 1.5, max(old, night * 0.6));
  let rel = body * max(1.0 + (n * 1.7 + (g - 0.5) * 0.7 * fine) * rough, 0.06);
  // A billow mixes what left within its own time, so puffs run into each other as they rise.
  let long = exp2(level) * 0.55; let puff = puffAt(s, t.age) * 0.4 + (puffAt(s, t.age - long) + puffAt(s, t.age + long)) * 0.3; let end = 1.0 - smoothstep(0.62, 1.0, t.age / gas[s].h2.z);
  // Steam is seen where more of it hangs in the air than the air can hold; then it is gone.
  let left = max(rel * puff - c.y * (0.55 + 0.45 * steam) * steam, 0.0) * c.w * end;
  // Seven half widths deep nothing shows through: denser would only make the skin too thin to draw.
  let thick = min(mix(a.b.w, b.b.w, t.f), mix(7.0, 4.5, night) / t.R);
  return Gas(thick * left, thick * max(puff - c.y, 0.0) * c.w * end, puff, mix(a.d.rgb, b.d.rgb, t.f));
}
// The way from a place to the rim, looking along l, in metres.
fn wayOut(t: Spot3, l: vec3f, rim: f32) -> f32 {
  let d = vec2f(dot(l, t.side), dot(l, t.up)); let a = max(dot(d, d), 0.04); let b = dot(t.q, d); let c = dot(t.q, t.q) - rim * rim;
  return max(-b + sqrt(max(b * b - a * c, 0.0)), 0.0) / a * t.R;
}
