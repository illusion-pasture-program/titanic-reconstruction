// The sea while she steams through it. Laid behind scene.wgsl; wake.ts draws with
// it only when she has way on, so at rest the sea of scene.wgsl stays untouched.
//
// Two kinds of thing, never mixed. Fixed to HER: the waves she makes and where
// foam is born and how thick it lies, read from the map that bake-wake.py worked
// out from her lines. Fixed to the WATER: ripples, the lace of the foam, the
// boiling of the wash. Those are looked up at x + run (`W.shift`), so all of them
// go aft together, by the metres run.
struct Way {
  speed: f32, share: f32, on: f32, reach: f32, // metres a second; of 22 1/4 knots; 0 to 1 over the first knots; metres at which a cell of a metre is small enough
  a: u32, b: u32, k: f32, worth: f32,          // speeds of the map, and how far between
  shift: vec4f, more: vec4f,                   // of each tile: ripples 0 to 2 and lace; wide lace, patches; clock, 1 while the near sea is drawn
  sheets: array<vec4f, 3>,                     // first x, first y, metres a point; w: width and height of the picture and its focal length, in pixels
  field: vec4f,                                // the near sea: x, y, long, wide
  ages: array<vec4f, 32>,
  swell: array<vec4f, 8>,                      // the long low waves she moves to (SWELL in motion.ts): along, to port, phase, half its height
};
@group(2) @binding(0) var<uniform> W: Way;
@group(2) @binding(1) var wave0: texture_2d_array<f32>; // height, slope along, slope across, slopes lost by making it small
@group(2) @binding(2) var wave1: texture_2d_array<f32>;
@group(2) @binding(3) var wave2: texture_2d_array<f32>;
@group(2) @binding(4) var white0: texture_2d_array<f32>; // thick foam, lace
@group(2) @binding(5) var white1: texture_2d_array<f32>;
@group(2) @binding(6) var white2: texture_2d_array<f32>;
@group(2) @binding(7) var ripple: texture_2d_array<f32>;
@group(2) @binding(8) var lace: texture_2d<f32>;
@group(2) @binding(9) var flat_: sampler;
@group(2) @binding(10) var tile: sampler;

const LONG = vec3f(223.0, 41.3, 7.7); const LACE = vec2f(19.0, 13.6); const WIDE = vec2f(112.0, 41.0); const PATCH = 131.0; // TILES in wake-lines.ts

// --- the map -------------------------------------------------------------------
fn inSheet(q: vec2f, i: u32, size: vec2f, rim: f32) -> f32 {
  let s = W.sheets[i]; let end = s.xy + size * s.z; let m = min(min(q.x - s.x, end.x - q.x), end.y - q.y); return smoothstep(0.0, rim, m);
}
fn onSheet(q: vec2f, i: u32, size: vec2f) -> vec2f { let s = W.sheets[i]; return ((q - s.xy) / s.z + 0.5) / size; }
fn liftOf(t: texture_2d_array<f32>, q: vec2f, i: u32, rim: f32, cell: f32) -> vec2f { // height, how far to believe it
  let size = vec2f(textureDimensions(t)); let w = inSheet(q, i, size, rim); if (w <= 0.0) { return vec2f(0.0); }
  let uv = onSheet(q, i, size); let level = log2(max(cell / W.sheets[i].z, 1.0));
  var h = textureSampleLevel(t, flat_, uv, W.a, level).x; if (W.k > 0.0) { h = mix(h, textureSampleLevel(t, flat_, uv, W.b, level).x, W.k); }
  return vec2f(h, w);
}
fn aged(s: f32) -> vec2f { // of the water that far aft: seconds since she stirred it, share of her speed then
  let v = sqrt(clamp(s, 0.0, 5999.0) / 6000.0) * 31.0; let i = u32(v); return mix(W.ages[i].xy, W.ages[min(i + 1u, 31u)].xy, v - f32(i));
}
// While she loses her way the older waves aft are still those of her speed then.
fn grown(x: f32) -> f32 { if (x > 0.0) { return W.worth; } let g = clamp(aged(-x).y / max(W.share, 0.05), 1.0, 3.0); return W.worth * g; }
// Small waves by the sum are as deep as they are high. In Stuart's photograph the crests
// stand as high as the sum says, but the hollows along her side no lower than the still
// sea (10.3 to 10.8 against 10.35): the first of them gets half its depth here. Those
// farther aft get .6 of it: against the white line on the Mauretania's side "at full speed
// on the measured mile" (about 26 knots) the water runs 2.1 m from its first hollow, 66 m
// abaft the stem, to the next crest. By the square of the speed that is some 1.5 m at
// 22 1/4; the sum alone gives 2.3 with its hollow at 64 m, so scaled it is 1.6. And
// ahead of so fine a stem the water lies all but still.
fn real(p: vec2f, h: f32) -> f32 {
  let out = max(abs(p.y) - 14.0, 0.0) / 25.0; let by = exp(-out * out) * smoothstep(4.0, 24.0, p.x) * (0.4 + 0.1 * smoothstep(226.0, 240.0, p.x));
  return (1.0 - by * smoothstep(0.0, 0.5, -h)) * exp(-max(p.x - 258.4, 0.0) / 2.5);
}
fn herLift(p: vec2f, cell: f32) -> f32 {
  let q = vec2f(p.x, abs(p.y)); let near = liftOf(wave0, q, 0u, 8.0, cell); var h = near.x;
  if (near.y < 1.0) { let mid = liftOf(wave1, q, 1u, 40.0, cell); var m = mid.x; if (mid.y < 1.0) { let far = liftOf(wave2, q, 2u, 300.0, cell); m = mix(far.x * far.y, mid.x, mid.y); } h = mix(m, near.x, near.y); }
  h *= grown(p.x); return h * real(p, h);
}
fn tiltOf(t: texture_2d_array<f32>, q: vec2f, i: u32, rim: f32, gx: vec2f, gy: vec2f, had: vec4f) -> vec4f {
  let size = vec2f(textureDimensions(t)); let w = inSheet(q, i, size, rim); if (w <= 0.0) { return had; }
  let uv = onSheet(q, i, size); let k = 1.0 / (size * W.sheets[i].z);
  var v = textureSampleGrad(t, flat_, uv, W.a, gx * k, gy * k); if (W.k > 0.0) { v = mix(v, textureSampleGrad(t, flat_, uv, W.b, gx * k, gy * k), W.k); }
  return mix(had, v, w);
}
fn covers(t: texture_2d_array<f32>, q: vec2f, i: u32, rim: f32) -> bool { return inSheet(q, i, vec2f(textureDimensions(t)), rim) >= 1.0; } // then the wider sheets need not be asked
fn herTilt(p: vec2f, gx: vec2f, gy: vec2f) -> vec4f {
  let q = vec2f(p.x, abs(p.y)); var v = vec4f(0.0);
  if (!covers(wave0, q, 0u, 8.0)) { if (!covers(wave1, q, 1u, 40.0)) { v = tiltOf(wave2, q, 2u, 300.0, gx, gy, v); } v = tiltOf(wave1, q, 1u, 40.0, gx, gy, v); }
  v = tiltOf(wave0, q, 0u, 8.0, gx, gy, v);
  var g = grown(p.x); g *= real(p, v.x * g); return vec4f(v.x * g, v.y * g, v.z * g * select(1.0, -1.0, p.y < 0.0), v.w * g * g);
}
fn whiteOf(p: vec2f, gx: vec2f, gy: vec2f) -> vec2f {
  if (p.x < -1100.0 || abs(p.y) > 420.0 || p.x > 270.0) { return vec2f(0.0); } // none lies there
  let q = vec2f(p.x, abs(p.y)); var v = vec4f(0.0); if (!covers(white0, q, 0u, 8.0)) { v = tiltOf(white2, q, 2u, 300.0, gx, gy, v); v = tiltOf(white1, q, 1u, 40.0, gx, gy, v); }
  v = tiltOf(white0, q, 0u, 8.0, gx, gy, v);
  var w = v.xy * min(W.worth, 1.0);
  // Aft of her the crests of her waves hold together: only the last of them break.
  if (p.x < 0.0) { let a = aged(-p.x); w *= exp(p.x / 75.0) * clamp(a.y / max(W.share, 0.05), 0.0, 3.0) * exp(-max(a.x + p.x / max(W.speed, 0.05), 0.0) / 26.0); }
  return w;
}

// --- the wash of the three screws ------------------------------------------------
// They throw up a road of beaten water. It widens about as the cube root of the
// way (a wake behind a driven body), its foam dies in a minute or two, and the
// ripples stay away from it far longer: smooth, with a rim of foam on both sides.
struct Wash { on: f32, thick: f32, thin: f32, pale: f32, smooth_: f32, boil: f32 };
fn washAt(p: vec2f, patch_: f32) -> Wash {
  let s = 6.0 - p.x; if (s <= 0.0) { return Wash(0.0, 0.0, 0.0, 0.0, 0.0, 0.0); }
  let a = aged(s); let push = smoothstep(0.06, 0.5, a.y); let half = (9.0 + 3.0 * smoothstep(0.0, 30.0, s)) * pow(1.0 + s / 80.0, 0.36) * (0.86 + 0.28 * patch_);
  let e = abs(p.y) / half; let on = (1.0 - smoothstep(0.78, 1.06, e)) * smoothstep(0.0, 14.0, s) * push;
  let rim = exp(-pow((e - 0.92) / 0.13, 2.0)) * smoothstep(10.0, 60.0, s) * push;
  // Three streams at first, 7.4 m out and in the middle: they meet after a ship's breadth or two.
  let one = exp(-pow((abs(p.y) - 7.2) / 3.6, 2.0)) + 0.8 * exp(-pow(p.y / 3.2, 2.0)); let streams = mix(min(one, 1.0), 1.0, smoothstep(10.0, 90.0, s));
  return Wash(on, on * streams * exp(-a.x / 5.0) * 0.95, max(on * (0.70 * exp(-a.x / 34.0) + 0.16 * exp(-a.x / 130.0)), rim * (0.42 * exp(-a.x / 60.0) + 0.16 * exp(-a.x / 190.0))), on * (0.8 * exp(-a.x / 40.0) + 0.35 * exp(-a.x / 170.0)), on * (0.35 + 0.55 * smoothstep(8.0, 60.0, a.x)) * exp(-a.x / 420.0), on * exp(-a.x / 26.0));
}

// --- the near sea, a mesh ---------------------------------------------------------
fn inField(p: vec2f) -> bool { return W.more.w > 0.5 && all(p > W.field.xy) && all(p < W.field.xy + W.field.zw); }
fn laceAt(p: vec2f, level: f32) -> vec4f { return textureSampleLevel(lace, tile, vec2f(p.x / LACE.x + W.shift.w, p.y / LACE.y), level); }
// The plough of the bow. Linear waves begin at nothing on the stem; in truth the water
// is stopped there, driven up and thrown off to both sides. How high it stands on the
// plating comes with W.ages[].z (`bowTop` in wake-lines.ts: Stuart's photograph). From
// the plating to the lip it stands as high; there it breaks off over a hollow face.
const STEM = 258.55; const TAKES = vec2f(8.0, 20.0);
fn lipAt(come: f32) -> f32 { return 0.34 + 0.13 * max(come, 0.0) / (1.0 + 0.02 * max(come, 0.0)); } // metres off the plating: a narrow angle
fn plough(p: vec2f, h: f32) -> f32 {
  let come = STEM - p.x; if (come < -2.0 || come > 30.0 || abs(p.y) > 40.0 || W.on <= 0.0) { return h; }
  let long_ = W.ages[0].w; let i = clamp(come, 0.0, 30.0); let k = u32(i); let top = mix(W.ages[k].z, W.ages[k + 1u].z, i - f32(k)) * W.on;
  let hers = smoothstep(TAKES.x, TAKES.y, come / long_); let off = max(abs(p.y) - max(waterline(p.x, seaAt(p) + top * 0.8), 0.0), 0.0);
  let lip = lipAt(come); let steep = 0.32 + 0.05 * max(come, 0.0); let s = max(off - lip, 0.0) / steep; let f = exp(-s * s / (0.5 + s)); // round at the top, then falling away ever more gently
  let base = h * mix(0.45, 1.0, smoothstep(3.0, 14.0, off)); let hollow = 0.16 * top * exp(-pow((off - lip) / steep - 3.0, 2.0) / 2.5) * smoothstep(0.5, 3.0, come);
  // Just before the stem the two sheets meet and shoot up between them: the spike of the photograph. It leaps and sinks.
  let leaps = 0.12 * top * (0.55 + 0.75 * vnoise(vec2f(W.more.z * 1.7, 5.0))); let spike = leaps * exp(-pow((come + 0.22) / 0.34, 2.0) - pow(p.y / 0.42, 2.0));
  let made = base + max(top - base, 0.0) * f - hollow + spike; let ahead = max(-come - 0.4, 0.0) / 0.45; return mix(h, made, (1.0 - hers) * exp(-ahead * ahead) * (1.0 - smoothstep(25.0, 40.0, abs(p.y))));
}
fn ploughTilt(p: vec2f) -> vec2f {
  let e = 0.12; let a = vec2f(p.x + e, p.y); let b = vec2f(p.x - e, p.y); let c = vec2f(p.x, p.y + e); let d = vec2f(p.x, p.y - e);
  return vec2f(plough(a, herLift(a, 0.25)) - plough(b, herLift(b, 0.25)), plough(c, herLift(c, 0.25)) - plough(d, herLift(d, 0.25))) / (2.0 * e);
}
// The breaking crest of the bow: x how much of it there is, y how far out it lies, z how
// ragged it is just there. It goes aft with the water in pieces of a few metres.
fn breaks(p: vec2f) -> vec3f {
  let come = STEM - p.x; if (come < -1.4 || come > 60.0) { return vec3f(0.0); }
  let u = p.x / LACE.x + W.shift.w; let a = textureSampleLevel(lace, tile, vec2f(u, 0.37), 6.0).r; let b = textureSampleLevel(lace, tile, vec2f(u * 2.0, 0.81), 5.0).g;
  let piece = smoothstep(0.26, 0.62, mix(a, b, 0.4)); // 0: a gap
  let on = smoothstep(-1.35, -0.6, come) * (1.0 - smoothstep(16.0, 31.0, come)) * mix(1.0, piece, smoothstep(11.0, 20.0, come));
  return vec3f(on * W.on, lipAt(come), piece);
}
// The lumps of the breaking crest, `o` metres out from the plating: they go aft with the
// water and roll outward, the small ones faster.
fn tumbling(u: f32, o: f32, hand: f32) -> vec2f { return vec2f(grain(u, 223.0, o * 1.1 - W.more.z * 1.5 + hand * 40.0), grain(u, 637.0, o * 2.9 - W.more.z * 3.4 + hand * 90.0)); }
// How far one has come from the plating along the face, not across the map: on so steep a
// fall the lumps would otherwise hang in folds like cloth.
fn alongFace(p: vec3f, o: f32) -> f32 {
  let i = clamp(STEM - p.x, 0.0, 30.0); let k = u32(i); return o + 0.8 * max(seaAt(p.xy) + mix(W.ages[k].z, W.ages[k + 1u].z, i - f32(k)) * W.on - 0.2 - p.z, 0.0);
}
// The swell: x its height, yz its slope. Where a pixel spans much of a wave it fades.
fn swellAt(p: vec2f, foot: f32) -> vec3f {
  var o = vec3f(0.0); for (var i = 0; i < 8; i++) { let q = W.swell[i]; if (q.w > 0.0) { let v = dot(q.xy, p) + q.z; let k = q.xy * foot; let a = q.w * exp(-dot(k, k) * 0.25); o += a * vec3f(sin(v), q.xy * cos(v)); } }
  return o;
}
fn lift(p: vec2f, cell: f32) -> f32 {
  let m = min(min(p.x - W.field.x, W.field.x + W.field.z - p.x), min(p.y - W.field.y, W.field.y + W.field.w - p.y));
  var h = plough(p, herLift(p, cell)); let breeze = W.on * (1.0 - F.extra.z);
  if (breeze > 0.0) { for (var i = 0; i < 2; i++) {
    let L = LONG[i]; h += textureSampleLevel(ripple, tile, vec2f(p.x / L + W.shift[i], p.y / L), i, log2(max(cell * 2.0 / (L / 256.0), 1.0))).x * breeze; } }
  h += swellAt(p, cell).x;
  // White water has body: it stands up in lumps, which go aft with it.
  let q = vec2f(p.x, abs(p.y)); let size = vec2f(textureDimensions(white0)); let w = inSheet(q, 0u, size, 8.0); var thick = 0.0;
  if (w > 0.0) { thick = textureSampleLevel(white0, flat_, onSheet(q, 0u, size), W.a, log2(max(cell / 0.25, 1.0))).x * w * W.worth; }
  let s = 6.0 - p.x; if (s > 0.0 && s < 260.0 && abs(p.y) < 40.0) { thick = max(thick, washAt(p, 0.5).thick * 1.3); }
  // At the bow `vsNear` tears the lip instead.
  if (thick > 0.01) { h += thick * (laceAt(p, log2(max(cell / 0.0186, 1.0))).g - 0.45) * mix(0.9, 0.0, smoothstep(228.0, 242.0, p.x)) * W.share; }
  return h * smoothstep(0.0, 90.0, m);
}
const BOW = vec4f(224.0, -16.0, 272.0, 16.0); // FIELD.bow in wake-lines.ts
struct Near { @builtin(position) clip: vec4f, @location(0) p: vec3f };
@vertex fn vsNear(@builtin(vertex_index) i: u32, @location(0) at: vec3f) -> Near {
  let ij = vec2f(f32(i % 33u), f32(i / 33u)); var p = at.xy + ij * at.z; let up = F.eye.z - seaAt(F.eye.xy);
  let far = length(vec3f(p - F.eye.xy, up)); let m = clamp((far / (at.z * W.reach) - 0.68) / 0.3, 0.0, 1.0);
  // At the bow alone (FIELD.bow) there is one size finer; at the edge of that field it has gone over into the next.
  let rim = max(max(BOW.x - p.x, p.x - BOW.z), max(BOW.y - p.y, p.y - BOW.w)); let fine = at.z < 0.2;
  p -= fract(ij * 0.5) * 2.0 * at.z * select(m, max(m, smoothstep(-2.0, -0.5, rim)), fine); // the odd ones slide onto the even: the next size
  let cell = clamp(length(vec3f(p - F.eye.xy, up)) / W.reach, mix(0.125, 0.25, smoothstep(-3.0, -0.5, rim)), 16.0); var q = vec3f(p, seaAt(p) + lift(p, cell));
  // The lip: the crest leans outward over the face below it, by as much as it breaks.
  if (p.x > 205.0 && p.x < 259.0 && abs(p.y) < 20.0) {
    let b = breaks(p); let off = (abs(p.y) - max(waterline(p.x, q.z), 0.0) - b.y) / 0.4; q.y += sign(p.y) * 0.4 * W.share * b.x * (0.4 + 0.6 * b.z) * exp(-off * off) * smoothstep(0.5, 0.2, cell) * smoothstep(0.5, 3.0, STEM - p.x);
    // It is broken water: lumps of a metre and of a hand's length that roll outward and fall.
    let o = max(abs(p.y) - max(waterline(p.x, q.z), 0.0), 0.0); let l = tumbling(drifted(p.x), alongFace(q, o), sign(p.y)); let e = b.x * exp(-max(o - b.y, 0.0) / 0.9) * (1.0 - smoothstep(0.2, 0.6, cell)) * (0.5 + 0.5 * W.share) * smoothstep(0.0, 0.25, abs(p.y));
    q.z += e * ((l.x - 0.5) * 0.40 + (l.y - 0.5) * 0.34); q.y += sign(p.y) * e * smoothstep(0.1, 0.4, o) * (l.y - 0.5) * 0.30;
  }
  return Near(F.viewProj * vec4f(q, 1.0), q);
}

// --- how it looks -----------------------------------------------------------------
fn cover(rank: f32, D: f32, w: f32) -> f32 { return clamp((rank - (1.0 - D) * (1.0 + w) + w) / w, 0.0, 1.0); }
// `p` a place of the sea, `d` the look, `t` how far. gx, gy: metres of sea to a pixel.
fn wakeSea(p: vec3f, d: vec3f, t: f32, wide: f32, gx: vec2f, gy: vec2f, px: vec2f) -> vec3f {
  let calm = F.extra.z; let breeze = W.on * (1.0 - calm); let her = herTilt(p.xy, gx, gy); let foot = max(length(gx), length(gy));
  let patch_ = textureSampleGrad(lace, tile, vec2f(p.x / PATCH + W.more.y, p.y / PATCH), gx / PATCH, gy / PATCH).g;
  let wash = washAt(p.xy, patch_); let white = whiteOf(p.xy, gx, gy);
  // Slopes: her waves, the ripples (flattened in the wash), and the boiling of beaten water.
  var g = her.yz; var lost = her.w; if (p.x > STEM - 30.0 && p.x < STEM + 2.0 && abs(p.y) < 40.0) { g = ploughTilt(p.xy); } let stirred = clamp(max(wash.boil, white.y * 0.6 + white.x), 0.0, 1.0);
  var rip = vec2f(0.0); var riplost = 0.0; var boil = vec4f(0.0);
  for (var i = 0; i < 3; i++) {
    let L = LONG[i]; let v = textureSampleGrad(ripple, tile, vec2f(p.x / L + W.shift[i], p.y / L), i, gx / L, gy / L);
    let keep = select(1.0 - wash.smooth_, 1.0, i == 0); rip += v.yz * keep; riplost += v.w * keep * keep; if (i > 0) { boil += v; }
  }
  // The finest, a hand long: the smallest tile once more, a quarter as large and turned.
  let L = LONG.z / 4.0; let q = textureSampleGrad(ripple, tile, vec2f(p.y / L, -p.x / L - W.shift.z * 4.0), 2, vec2f(gx.y, -gx.x) / L, vec2f(gy.y, -gy.x) / L); let fine = 0.7 * (1.0 - wash.smooth_);
  rip += vec2f(-q.z, q.y) * fine; riplost += q.w * fine * fine;
  // The face of the bow wave is drawn out and torn: rougher than the sea around it.
  let face = 1.0 + 1.5 * smoothstep(228.0, 244.0, p.x) * smoothstep(262.0, 257.0, p.x) * exp(-pow(max(abs(p.y) - waterline(p.x, p.z), 0.0) / 9.0, 2.0)) * W.share;
  g += rip * breeze * face + swellAt(p.xy, foot).yz; lost += riplost * breeze * breeze * face * face;
  if (W.on < 1.0) { g += (gerst(p.xy, F.eye.w) + (vec2f(fbm(p.xy * 1.3 + F.eye.w * .2), fbm(p.xy * 1.3 + 40.0)) - 0.5) * 0.12) / (1.0 + t * 0.004) * (1.0 - calm) * (1.0 - W.on); }
  g += boil.yz * stirred * 0.9 * W.on; lost += boil.w * stirred * stirred * 0.8 * W.on;

  // Foam. How much lies here is hers; which threads of it stand belongs to the water.
  // Where the plating cuts the water a white seam runs along it; at the stem the sheet that climbs it breaks at once.
  let from_ = abs(p.y) - waterline(p.x, p.z); let stem = smoothstep(198.0, 236.0, p.x); let bow = breaks(p.xy); var crest = 0.0; var tuft = vec2f(0.0); var hollow_ = 1.0; var gloom = 0.0; var glow = 0.0;
  if (bow.x > 0.0) {
    // Broken water from the plating to the lip, at three sizes: lumps, tufts, single drops and
    // bubbles. Lower down it thins to lace, with dark holes, and ends. At the stem all is white
    // down to the sea; two metres aft the dark face opens under it.
    let off = max(from_, 0.0); let hand = sign(p.y); let aft = max(STEM - p.x, 0.0); let u = drifted(p.x); let un = fract(u + 1.0 - min(abs(p.y), 2.2) * smoothstep(252.5, 258.8, p.x) / 223.0); // round the stem the face looks ahead: there the pattern runs athwart her
    let grainy = max(wide * t, 0.0025 * W.speed); let run_ = alongFace(p, off); let l = tumbling(u, run_, hand); // of what is thrown up there only a part runs aft at her full speed: a shorter smear than on the sea
    // Measured down the face, not across the map: on so steep a fall the pattern would hang in folds like cloth.
    let down = off + 20.0 - p.z - W.more.z * 0.8 + hand * 30.0; let f = froth(un, down, grainy); let far_ = 1.0 - smoothstep(0.35, 1.0, grainy);
    let wide_ = (bow.y + (0.45 + 0.05 * aft) * (0.6 + 0.8 * bow.z)) * (1.0 + 0.7 * (l.x - 0.5) * far_);
    let body_ = 0.96 * (1.0 - smoothstep(0.45, 1.25, off / wide_)); let foot_ = 0.96 * exp(-aft * aft / 1.5) * (1.0 - smoothstep(0.7, 2.2, off)); let last = 0.30 * exp(-max(off - wide_, 0.0) / (0.25 + 0.03 * aft)) * l.x;
    let much = max(max(body_, foot_), last) * bow.x; crest = covered(much, vec3f(f.x + ((l.x - 0.5) * 0.3 + (l.y - 0.5) * 0.35) * far_, f.y, f.z));
    // How it stands up: the slopes of all sizes together, and the shade between the tufts.
    let e = 0.012; let hx = froth(un + e / 223.0, down, grainy); let hy = froth(un, down + e, grainy); let lx = tumbling(u + 0.08 / 223.0, run_, hand); let ly = tumbling(u, run_ + 0.08, hand);
    let big = vec2f(dot(lx - l, vec2f(0.50, 0.34)), dot(ly - l, vec2f(0.50, 0.34))) / 0.08; let small = vec2f(hx.x + hx.y * 0.5 - f.x - f.y * 0.5, hy.x + hy.y * 0.5 - f.x - f.y * 0.5) / e * 0.035;
    tuft = (big * 0.9 + clamp(small, vec2f(-1.2), vec2f(1.2))) * vec2f(1.0, clamp(p.y / 0.5, -1.0, 1.0)) * crest; hollow_ = mix(1.0, 0.50 * clamp(0.80 + 1.4 * (f.x - 0.5) + 1.3 * (f.y - 0.5) + 1.1 * (l.y - 0.5) + 0.9 * (l.x - 0.5), 0.40, 1.5), crest);
  }
  // Under the whole white band the face of the wave lies dark: it leans towards her and mirrors
  // her black side, not the sky (Stuart's photograph: from the stem to beyond the end of the white).
  // Ripples break the mirror, it fades into the open water, and where the crest is thin light comes through.
  if (p.x > 190.0 && p.x < STEM + 1.0) {
    let aft = STEM - p.x; let off = max(from_, 0.0); let from2 = lipAt(aft) + 0.3 + 0.03 * aft; let to2 = from2 + 1.5 + 0.10 * aft;
    let torn_ = (grain(drifted(p.x), 97.0, off * 1.6) - 0.5) * 1.3 + (grain(drifted(p.x), 341.0, off * 4.5) - 0.5) * 0.7;
    let broken = grain(drifted(p.x), 159.0, off * 3.0 - W.more.z * 0.5) * 0.6 + grain(drifted(p.x), 446.0, off * 9.0 - W.more.z) * 0.4;
    glow = (0.12 + 0.55 * smoothstep(0.42, 0.80, 0.6 * grain(fract(drifted(p.x) + 1.0 - off * 0.7 / 223.0), 131.0, off * 1.1 + 60.0) + 0.4 * broken)) * exp(-max(off - from2, 0.0) / 1.2);
    gloom = 0.85 * (0.70 + 0.30 * smoothstep(0.65, 0.40, broken)) * smoothstep(from2 - 0.6, from2 + 0.2, off) * (1.0 - smoothstep(to2 - 1.0, to2 + 2.4, off + torn_ + 1.2 * (broken - 0.5))) * smoothstep(0.3, 1.8, aft) * (1.0 - smoothstep(30.0, 62.0, aft)) * smoothstep(0.2, 0.55, W.share);
  }
  // The water she drags along grows about a hundredth as thick as the way it has come, and carries air down with it.
  let come = max(258.5 - p.x, 0.0);
  let seam = W.share * step(0.0, p.x) * step(p.x, 260.6) * max((1.0 - smoothstep(228.0, 242.0, p.x)) * exp(-max(from_, 0.0) / (0.5 + 0.011 * come)) * (0.34 + 0.0016 * come) * (0.6 + 0.8 * patch_), (1.0 - smoothstep(228.0, 242.0, p.x)) * stem * sqrt(1.0 / max(W.share, 0.4)) * exp(-pow(max(from_, 0.0) / (1.4 + 0.10 * min(come, 20.0)), 2.0)) * 0.95);
  let ours_ = smoothstep(228.0, 242.0, p.x); let face_ = ours_ * (1.0 - smoothstep(3.0, 6.0, from_)); // here `breaks` says where it is white, not the map
  var thin = clamp(max(white.y * (1.0 - max(0.6 * ours_, face_)), wash.thin) * (0.45 + 1.1 * patch_), 0.0, 1.0); var thick = clamp(max(max(white.x * (1.0 - max(0.9 * ours_, face_)), wash.thick) * (0.8 + 0.4 * patch_), seam), 0.0, 1.0);
  let froth_ = iceFroth(p.xy); if (froth_.y > 0.0) { thick = max(thick, min(froth_.x, 1.0)); thin = max(thin, min(froth_.y, 1.0)); } // about the foot of the iceberg
  let blur = clamp(foot / 0.9, 0.0, 1.0);
  var foam = 0.0; var l1 = vec4f(0.5); let any_ = max(max(thin, thick), crest) > 0.002;
  if (any_) {
    let u1 = vec2f(p.x / LACE.x + W.shift.w, p.y / LACE.y); let u2 = vec2f(p.x / WIDE.x + W.more.x, p.y / WIDE.y); let u3 = vec2f(u1.y * 3.0, -u1.x * 5.0);
    l1 = textureSampleGrad(lace, tile, u1, gx / LACE, gy / LACE); let l2 = textureSampleGrad(lace, tile, u2, gx / WIDE, gy / WIDE);
    let l3 = textureSampleGrad(lace, tile, u3, vec2f(gx.y, -gx.x) * vec2f(3.0, 5.0) / LACE.yx, vec2f(gy.y, -gy.x) * vec2f(3.0, 5.0) / LACE.yx); // small bubbles inside the threads
    let rank = smoothstep(0.02, 0.98, mix(mix(l2.r, l1.r, smoothstep(0.12, 0.45, thin)), l3.r, 0.24)); // as it ages the holes run together and the net grows wide
    let net = mix(cover(rank, thin, max(mix(0.30, 0.95, smoothstep(0.3, 0.75, thin)), blur)), thin, smoothstep(0.4, 1.0, blur)); let body = mix(cover(0.25 * l1.g + 0.40 * l1.r + 0.35 * l3.r, thick, max(0.65, blur)), thick, smoothstep(0.4, 1.0, blur));
    foam = clamp(1.0 - (1.0 - net * (0.42 + 0.45 * smoothstep(0.1, 0.6, thin)) * (0.75 + 0.5 * l3.g * (1.0 - blur)) * smoothstep(0.0, 0.10, thin)) * (1.0 - max(body * 0.97, thick * thick * 0.55)), 0.0, 1.0); // beaten water is milky in its holes too
    foam = max(foam, crest * 0.97);
  }

  let edge = shore(p, foot); g += vec2f(0.0, edge.x); // ripples thrown back from the plating
  let n = normalize(upward() + vec3f(-g, 0.0)); let nv = max(dot(n, -d), 0.02); let sigma = sqrt(clamp(lost, 0.0, 0.2));
  // Ripples too small to see lean every way; one sees more of those that lean towards the eye (after Bruneton).
  let back = normalize(-d.xy + vec2f(1e-5, 0.0)); let m = normalize(n + vec3f(back, 0.0) * sigma * 0.9 * (1.0 - nv) * (1.0 - nv));
  let r = reflect(d, m); let up = normalize(vec3f(r.xy, abs(r.z))); let fr = 0.02 + 0.98 * pow(1.0 - max(dot(m, -d), 0.02), 5.0 * exp(-2.69 * sigma)) / (1.0 + 22.7 * pow(sigma, 1.5));
  let smear = wide * t + sigma * 4.0; let berg = iceIn(p, up, smear); var hers = shipIn(p, up, smear); if (p.y < 0.0) { hers *= 1.0 - berg.a; } let boat = boatIn(p, up, wide * t); /* from her starboard side the berg stands before her */ let free = (1.0 - hers.a) * (1.0 - boat.a) * (1.0 - berg.a);

  // What falls on white water: sun, sky, and by night the light of her own side.
  let off = max(abs(p.y) - waterline(p.x, p.z), 0.0); let sees = 0.5 * (1.0 - off / sqrt(off * off + 330.0)) * smoothstep(-30.0, 20.0, p.x) * smoothstep(285.0, 240.0, p.x) * step(0.001, F.more.w);
  var side = vec3f(0.0); if (sees > 0.002) { let port = p.y > 0.0; side = textureSampleLevel(sidePicture, roomSmp, sideAt(vec3f(p.x, 0.0, 17.0), port), select(0, 1, port), 6.0).rgb * F.more.w; }
  let pale = clamp(max(wash.pale, (white.y * 0.5 + white.x * 0.4) * (1.0 - 0.7 * ours_)), 0.0, 1.0); let h = normalize(F.sun.xyz - d); let sunCol = F.sunColor.rgb * F.sunColor.w;
  var lit = 1.0; if (sunCol.g > 0.02 && abs(p.y) < 170.0 && p.x > -170.0 && p.x < 440.0) { lit = sunlit(p + vec3f(0.0, 0.0, 0.05), vec3f(0.0, 0.0, 1.0), px, false); }
  if (sunCol.g > 0.02) { lit *= smokeShade(p); }
  var whiteness = vec3f(0.0); var deep = F.sea.rgb * F.sunColor.w;
  if (any_ || pale > 0.002) {
    let ruff = (l1.ba - 0.5) * vec2f(8.0, 11.0) * (0.10 + 0.30 * thick) * (1.0 - 0.7 * blur) * (1.0 - crest) + tuft; let fn_ = normalize(n + vec3f(-ruff, 0.0)); let blue = sky(normalize(vec3f(fn_.xy * 0.6, 0.55)), false) * 0.6 + F.horizon.rgb * F.sunColor.w * 0.4;
    // Light goes round many times inside foam and comes from the whole dome with its clouds: it is paler than the blue overhead.
    let dome = mix(blue, vec3f(dot(blue, vec3f(0.25, 0.6, 0.15))) * vec3f(0.94, 1.0, 1.06), 0.6) * (1.0 - sees) + side * sees;
    let falls = dome * 1.05 + sunCol * lit * 0.62 * max(dot(fn_, F.sun.xyz), 0.0) + sunCol * lit * 0.10;
    whiteness = falls * 0.80 * mix(0.72 + 0.28 * l1.g, 0.95, crest) * hollow_ * mix(1.0, 0.5, smoothstep(0.5, 1.0, calm)); // by starlight foam is guessed at more than seen
    // Water full of small bubbles is pale green: they send back the light that has gone a little way through it.
    deep = mix(deep, falls * vec3f(0.135, 0.245, 0.255), pale * 0.75);
  }
  var c = mix(deep, sky(up, true) * free + hers.rgb * (1.0 - boat.a) + boat.rgb * boat.a + berg.rgb * (1.0 - hers.a) * (1.0 - boat.a), clamp(fr, 0.0, 0.9));
  // The road of the sun on ripples too small to draw.
  if (lost > 0.0005 && sunCol.g > 0.02 && h.z > 0.05) {
    let v = max(lost, 0.0015); let z = -h.xy / h.z - g; let share = exp(-dot(z, z) / v) / (PI * v); let f = 0.02 + 0.98 * pow(1.0 - max(dot(h, -d), 0.0), 5.0);
    c += F.sunColor.rgb * F.sunColor.w * F.dayTint.w * lit * free * (1.0 - 0.95 * face_) * min(f * share / (4.0 * max(-d.z, 0.06) * pow(h.z, 4.0)) * 0.9, 6.0) * smoothstep(0.0005, 0.006, lost);
  }
  if (calm > 0.5 && F.skyTint.w > 0.0) { c += stars(upright(up), max(wide * 2.2, 0.0022) + 0.03 * stirred) * F.skyTint.w * fr * 0.5 * free * (1.0 - stirred); }
  let face2 = F.sea.rgb * F.sunColor.w * 0.6 + (F.horizon.rgb * F.sunColor.w + sunCol * 0.15) * vec3f(0.030, 0.085, 0.085) * glow;
  return mix(mix(c, min(c, face2 + c * 0.12), gloom) * edge.y, whiteness, foam);
}
fn farSea(c: vec3f, d: vec3f, t: f32) -> vec3f { // the haze of skySea, thinner while she is under way: her wake is seen to go to the horizon
  let far = 1.0 - exp(-t * max(F.zenith.w, mix(0.0006, 0.00022, W.on))); return mix(c, farOff(d) * 0.95 * F.sunColor.w, far);
}

// The water runs past while the shutter is open, here for a hundredth of a second:
// what is shorter than that way is smeared along it, or it would dance between pictures.
fn smeared(g: vec2f, other: vec2f, first: bool) -> vec2f {
  let more = abs(g.x) > abs(other.x) || (first && abs(g.x) == abs(other.x)); return g + vec2f(select(0.0, select(-1.0, 1.0, g.x >= 0.0) * W.speed * 0.010, more), 0.0);
}
struct NearOut { @location(0) c: vec4f };
@fragment fn fsNear(f: Near) -> NearOut {
  let v = f.p - F.eye.xyz; let t = length(v); let d = v / t; let gx = dpdx(f.p.xy); let gy = dpdy(f.p.xy); let wide = length(fwidth(d));
  if (abs(f.p.y) < waterline(f.p.x, f.p.z)) { discard; }
  return NearOut(vec4f(min(farSea(wakeSea(f.p, d, t, wide, smeared(gx, gy, true), smeared(gy, gx, false), f.clip.xy), d, t), vec3f(60000.0)), 1.0));
}
// The sky, and the sea beyond the mesh.
@fragment fn fsSkyWay(f: Full) -> SkyOut {
  let q = F.invProj * vec4f(f.ndc, 0.5, 1.0); let d = normalize(q.xyz / q.w - F.eye.xyz); let t = toSea(d); let p = F.eye.xyz + d * max(t, 0.0);
  let gx = dpdx(p.xy); let gy = dpdy(p.xy); let wide = length(fwidth(d));
  // toSea leaves out the last .0004 above the sea's edge, and sky() is a fifth darker under the level: that drew a dark line along the horizon.
  let below = dot(d, upward()); if (t <= 0.0 && below < 0.0 && below > -0.002 && F.eye.z > seaAt(F.eye.xy)) { return SkyOut(vec4f(farOff(d) * 0.95 * F.sunColor.w, 1.0), 0.0); }
  if (t <= 0.0) { if (F.skyTint.w > 0.0) { return SkyOut(vec4f(min(sky(d, true) + stars(upright(d), wide) * F.skyTint.w, vec3f(60000.0)), 1.0), 0.0); } return SkyOut(vec4f(min(sky(d, true), vec3f(60000.0)), 1.0), 0.0); }
  let c = F.viewProj * vec4f(p, 1.0);
  if (c.z > c.w) { let at = F.eye.xyz + d * t * c.z / c.w; let down = max(seaAt(at.xy) - at.z, 0.0); return SkyOut(vec4f(F.sea.rgb * F.sunColor.w * 0.55 * exp(-down * 0.05), 1.0), 0.0); } // cut open: below its face one looks into the deep, as in skySea
  let edge = 1.0 + 2.0 * max(length(gx), length(gy)); // both lie level at the rim: let them overlap, or a line of nothing shows
  if (inField(p.xy - edge) && inField(p.xy + edge)) { return SkyOut(vec4f(mix(F.sea.rgb, F.horizon.rgb, 0.3) * F.sunColor.w, 1.0), 0.0); } // the mesh lies here, over it or under
  let z = select(clamp(c.z / c.w, 0.0, 1.0), 0.0, abs(p.y) < waterline(p.x, p.z));
  return SkyOut(vec4f(min(farSea(wakeSea(p, d, t, wide, smeared(gx, gy, true), smeared(gy, gx, false), f.clip.xy), d, t), vec3f(60000.0)), 1.0), z);
}

// --- spray ------------------------------------------------------------------------
// Drops torn off the sheet that climbs her stem. Each flies its own arc and falls
// back; it is thrown anew somewhere else, in gusts, as she meets the ripples.
struct Drop { @builtin(position) clip: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) a: f32, @location(2) p: vec3f };
fn chance(n: vec2f) -> vec4f { let q = fract(vec4f(n.xyxy) * vec4f(0.1031, 0.1030, 0.0973, 0.1099)); let r = q + dot(q, q.wzxy + 33.33); return fract((r.xxyz + r.yzzw) * r.zywx); }
@vertex fn vsDrop(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> Drop {
  let id = f32(i); let one = chance(vec2f(id, 7.0)); let life = 0.55 + 0.75 * one.x; let clock = W.more.z / life + one.y; let turn_ = floor(clock); let age = (clock - turn_) * life;
  let r = chance(vec2f(id * 1.7 + 3.0, turn_ % 4096.0)); let s = chance(vec2f(turn_ % 4096.0, id * 0.9 + 11.0)); let hand = select(-1.0, 1.0, (i & 1u) == 0u);
  let born = (W.more.z - age); let gust = 0.35 + 0.65 * smoothstep(0.35, 0.8, vnoise(vec2f(born * 1.3, 3.0 * hand))); let force = W.share * W.share * gust;
  // One in two belongs to the burst at the stem that the Mauretania shows; the others are drops the tumbling crest throws off, low and close to it.
  let burst = (i >> 1u) % 2u == 0u; let back = select(24.0 * r.x, 5.0 * r.x * r.x * r.x, burst); let x = 259.0 - back; let foot = max(waterline(x, 12.0), 0.0) + select(lipAt(back) * (0.3 + 1.2 * r.y), 0.1 + 0.4 * r.y, burst); let h = plough(vec2f(x, foot), herLift(vec2f(x, foot), 0.25));
  let up = select(0.7 + 2.0 * r.z * r.z, 2.0 + 4.4 * r.z * r.z, burst) * force; let out = (1.0 + 3.6 * r.w) * force; let aft = -W.speed * (0.25 + 0.5 * s.x);
  let start = vec3f(x, hand * foot, seaAt(vec2f(x, 0.0)) + h + 0.15); let p = start + vec3f(aft * age, hand * out * age, up * age - 4.9 * age * age);
  let c = F.viewProj * vec4f(p, 1.0); let speed = vec3f(aft, hand * out, up - 9.8 * age); let c2 = F.viewProj * vec4f(p + speed * 0.011, 1.0);
  var size = 0.003 + 0.014 * pow(s.y, 6.0); let near = max(c.w, 0.05); let px = near / W.sheets[2].w; // metres to a pixel here
  var a = (1.0 - age / life) * 0.9 * mix(0.6 * smoothstep(0.3, 0.6, W.share), mix(0.5 * smoothstep(0.3, 0.6, W.share), 1.0, smoothstep(0.6, 0.9, W.share)), select(0.0, 1.0, burst)); /* at the 13 knots of Stuart's photograph the burst is but a small spike */ let least = 0.6 * px; if (size < least) { a *= pow(size / least, 2.0); size = least; }
  let quad = array<vec2f, 6>(vec2f(-1, -1), vec2f(1, -1), vec2f(1, 1), vec2f(-1, -1), vec2f(1, 1), vec2f(-1, 1))[v];
  // Drawn out along its way, as an open shutter does.
  let ratio = W.sheets[1].w / W.sheets[0].w; let way2 = (c2.xy / max(c2.w, 0.05) - c.xy / near) / vec2f(ratio, 1.0); let l = length(way2); let along = select(vec2f(1.0, 0.0), way2 / max(l, 1e-6), l > 1e-5);
  let r2 = size / px * 2.0 / W.sheets[1].w; let at = along * quad.x * (r2 + l) + vec2f(-along.y, along.x) * quad.y * r2; a *= r2 / (r2 + 0.5 * l);
  let alive = p.z > seaAt(p.xy) + herLift(p.xy, 0.25) - 0.15 && c.w > 0.06 && W.share > 0.2;
  return Drop(select(vec4f(0.0, 0.0, -1.0, 1.0), vec4f(c.xy + at * vec2f(ratio, 1.0) * c.w, c.zw), alive), quad, a, p);
}
@fragment fn fsDrop(f: Drop) -> @location(0) vec4f {
  let in_ = max(1.0 - dot(f.uv, f.uv), 0.0); let a = f.a * in_ * in_; if (a < 0.003) { discard; }
  let sunCol = F.sunColor.rgb * F.sunColor.w; var lit = 0.0; if (sunCol.g > 0.02) { lit = sunlit(f.p, vec3f(0.0, 0.0, 1.0), f.clip.xy, false); }
  let port = f.p.y > 0.0; let side = select(vec3f(0.0), textureSampleLevel(sidePicture, roomSmp, sideAt(vec3f(f.p.x - 8.0, 0.0, 17.0), port), select(0, 1, port), 6.0).rgb * F.more.w * 0.4, F.more.w > 0.0);
  let light = (sky(vec3f(0.0, 0.0, 1.0), false) * 0.5 + F.horizon.rgb * F.sunColor.w * 0.4) * 0.9 + sunCol * lit * 0.55 + side; return vec4f(light * a, a);
}
