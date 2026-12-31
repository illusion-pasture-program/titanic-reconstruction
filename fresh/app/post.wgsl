// Contact shade, glow, exposure and tone.
struct P {
  invProj: mat4x4f,
  size: vec4f,    // render width, height, output width, height
  look: vec4f,    // exposure, contact shade, glow, grey plate
  near: vec4f,    // near distance, focal length in render pixels, how far wide bright patches are held back, contrast
  spare: vec4f,   // clock, hot places below, which way is up on the screen
  // From here on the look of the film, from moods.ts. Unused when grade.x is 0.
  grade: vec4f,   // how much, seed of the grain, fall towards the edges, grain
  curve: vec4f,   // slope, pivot, white, black
  dark: vec4f, mid: vec4f, light: vec4f, // green to red, blue to yellow, share of colour kept
  lens: vec4f,    // glow, red ring round lamps, turn of strong colours, how far blue darks keep the tint of their light
  air: vec4f,     // colour of the air, how much to a metre
  eye: vec4f,     // w = number of lamps below
  right: vec4f, up: vec4f, back: vec4f, // back.w: light of the sun in the air
  sun: vec4f, sunColor: vec4f, sunNear: mat4x4f, // lamps: place; light, and which lamp; sunColor.w: how uneven it is
  lamps: array<array<vec4f, 2>, 16>,
  hot: array<vec4f, 6>, // heat.ts: sill of an open fire door seen from the eye, right, up and away in metres; how hot
};
@group(0) @binding(0) var<uniform> U: P;
@group(0) @binding(1) var hdr: texture_2d<f32>;
@group(0) @binding(2) var depth: texture_depth_multisampled_2d;
@group(0) @binding(3) var ao: texture_2d<f32>;
@group(0) @binding(4) var bloom: texture_2d<f32>;
@group(0) @binding(5) var smp: sampler;
@group(0) @binding(6) var shadow: texture_depth_2d;

struct Full { @builtin(position) clip: vec4f, @location(0) uv: vec2f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> Full {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return Full(vec4f(p * 2.0 - 1.0, 0.0, 1.0), vec2f(p.x, 1.0 - p.y));
}
// Depth runs from 1 at the eye to 0 far away.
fn dist(px: vec2i) -> f32 {
  let q = clamp(px, vec2i(0), vec2i(U.size.xy) - 1);
  return U.near.x / max(textureLoad(depth, q, 0), 1e-7);
}
fn point(px: vec2i, z: f32) -> vec3f {
  let c = (vec2f(px) + 0.5 - U.size.xy * 0.5) / U.near.y;
  return vec3f(c.x, -c.y, -1.0) * z;
}
@fragment fn fsAo(f: Full) -> @location(0) f32 {
  let px = vec2i(f.clip.xy); let z = dist(px);
  if (z > 600.0) { return 1.0; }
  let p = point(px, z);
  let r1 = point(px + vec2i(1, 0), dist(px + vec2i(1, 0))) - p; let l1 = p - point(px - vec2i(1, 0), dist(px - vec2i(1, 0)));
  let u1 = p - point(px + vec2i(0, 1), dist(px + vec2i(0, 1))); let d1 = point(px - vec2i(0, 1), dist(px - vec2i(0, 1))) - p;
  let n = normalize(cross(select(l1, r1, abs(r1.z) < abs(l1.z)), select(d1, u1, abs(u1.z) < abs(d1.z))));
  let reach = 0.42; let rpx = clamp(reach * U.near.y / z, 3.0, 110.0);
  let a = fract(52.9829189 * fract(dot(vec2f(px), vec2f(0.06711056, 0.00583715))));
  var occ = 0.0;
  for (var i = 0; i < 7; i++) {
    let w = (f32(i) + a) * 0.897598; let d = vec2f(cos(w), sin(w));
    var h = 0.0;
    for (var j = 0; j < 5; j++) {
      let q = px + vec2i(round(d * rpx * pow((f32(j) + 0.3 + 0.7 * fract(a * 7.0 + f32(i) * 0.618)) / 5.3, 1.6)));
      let s = point(q, dist(q)) - p; let l = length(s);
      h = max(h, (dot(s, n) / max(l, 1e-4) - 0.06 - 0.0025 * z / max(l, 0.02)) * clamp(1.0 - l / reach, 0.0, 1.0));
    }
    occ += h;
  }
  return clamp(1.0 - occ / 7.0 * 1.7, 0.0, 1.0);
}
@fragment fn fsDown(f: Full) -> @location(0) vec4f {
  let t = 1.0 / vec2f(textureDimensions(hdr));
  var c = vec3f(0.0);
  for (var i = 0; i < 4; i++) {
    let o = vec2f(f32(i & 1) * 2.0 - 1.0, f32(i >> 1) * 2.0 - 1.0);
    let s = min(textureSampleLevel(hdr, smp, f.uv + o * t, 0.0).rgb, vec3f(24.0));
    c += s * 0.25;
  }
  return vec4f(c, textureSampleLevel(hdr, smp, f.uv, 0.0).a);
}
// How much of what is seen here is a lit surface: glass takes from the alpha of the picture as much
// as it covers (renderer.ts), and beyond 60 m, seen from a room, there is sky and sea.
fn solidAt(px: vec2i) -> f32 { return clamp(textureLoad(hdr, px, 0).a, 0.0, 1.0) * (1.0 - smoothstep(45.0, 75.0, dist(px))); }
// The first step down also puts the light of the surfaces alone into the alpha of the glow.
@fragment fn fsDownFirst(f: Full) -> @location(0) vec4f {
  var c = vec4f(0.0); let end = vec2i(textureDimensions(hdr)) - 1; let at = vec2i(f.clip.xy) * 2;
  for (var j = -1; j < 3; j++) { for (var i = -1; i < 3; i++) {
    let q = clamp(at + vec2i(i, j), vec2i(0), end); let s = min(textureLoad(hdr, q, 0).rgb, vec3f(24.0));
    c += vec4f(s, dot(s, vec3f(0.24, 0.66, 0.10)) * solidAt(q)) / 16.0;
  } }
  return c;
}
@fragment fn fsUp(f: Full) -> @location(0) vec4f {
  let t = 1.0 / vec2f(textureDimensions(hdr));
  var c = vec4f(0.0); var w = 0.0;
  for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) {
    let k = f32((2 - abs(x)) * (2 - abs(y)));
    c += textureSampleLevel(hdr, smp, f.uv + vec2f(f32(x), f32(y)) * t, 0.0) * k; w += k;
  } }
  return c / w; // laid over the finer one by .62, the constant of the pass
}
// AgX, after Troy Sobotka, in the short form by Benjamin Wrensch.
fn agx(c: vec3f) -> vec3f {
  let a = mat3x3f(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104);
  var v = clamp((log2(max(a * c, vec3f(1e-10))) + 12.47393) / 16.5, vec3f(0.0), vec3f(1.0));
  let x2 = v * v; let x4 = x2 * x2;
  v = 15.5 * x4 * x2 - 40.14 * x4 * v + 31.96 * x4 - 6.868 * x2 * v + 0.4298 * x2 + 0.1191 * v - 0.00232;
  let l = dot(v, vec3f(0.2126, 0.7152, 0.0722));
  v = l + (pow(max(v, vec3f(0.0)), vec3f(1.12)) - l) * 1.28;
  let b = mat3x3f(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116);
  return clamp(b * v, vec3f(0.0), vec3f(1.0));
}
fn hash(p: vec2f) -> f32 { let q = fract(p * vec2f(0.1031, 0.1030)); let r = q + dot(q, q.yx + 33.33); return fract((r.x + r.y) * r.x); }

// The curve bends red, green and blue each by itself, and contrast takes as much from each:
// in the dark both multiply whatever tint the light had. Her black side, lit by blue 1.7 times
// red, should print as 1.27; it came out as 2.4, navy blue. `o` is the print, `s` the light it
// was made from. A dark tone that leans to blue keeps its lightness and takes the proportions of
// its light. Warm darks, wood and leather, stay as they were judged. Above `top`
// nothing moves: .24 in the film's print, where white paint in shade and the sea begin at .23 and
// .27 (stern, bow-port), and .36 in the plain one, where they begin at .5.
fn trueDark(o: vec3f, s: vec3f, much: f32, top: f32) -> vec3f {
  let w = vec3f(0.2126, 0.7152, 0.0722); let y = dot(o, w);
  // Sky on black paint has blue 1.2 to 2.5 times red. What has far more is blue itself: the ensign.
  let lean = s.b / max(s.r, 1e-6);
  let k = much * (1.0 - smoothstep(0.55 * top, top, y)) * smoothstep(1.02, 1.2, lean) * (1.0 - smoothstep(2.6, 4.0, lean));
  if (k <= 0.0) { return o; }
  let q = pow(max(s, vec3f(0.0)), vec3f(1.0 / 2.2)); return mix(o, q * y / max(dot(q, w), 1e-6), k);
}

// --- the look of the film ------------------------------------------------------
fn bent(x: vec3f) -> vec3f {
  let p = U.curve.y; let s = U.curve.x;
  let low = p * pow(max(x, vec3f(0.0)) / p, vec3f(s)); let high = 1.0 - (1.0 - p) * pow(max(1.0 - x, vec3f(0.0)) / (1.0 - p), vec3f(s));
  return U.curve.w + select(high, low, x < vec3f(p)) * (U.curve.z - U.curve.w);
}
// OKLab by Björn Ottosson.
fn toLab(c: vec3f) -> vec3f {
  let l = pow(max(vec3f(dot(c, vec3f(0.4122214708, 0.5363325363, 0.0514459929)), dot(c, vec3f(0.2119034982, 0.6806995451, 0.1073969566)), dot(c, vec3f(0.0883024619, 0.2817188376, 0.6299787005))), vec3f(0.0)), vec3f(1.0 / 3.0));
  return vec3f(dot(l, vec3f(0.2104542553, 0.7936177850, -0.0040720468)), dot(l, vec3f(1.9779984951, -2.4285922050, 0.4505937099)), dot(l, vec3f(0.0259040371, 0.7827717662, -0.8086757660)));
}
fn fromLab(c: vec3f) -> vec3f {
  let l = vec3f(c.x + 0.3963377774 * c.y + 0.2158037573 * c.z, c.x - 0.1055613458 * c.y - 0.0638541728 * c.z, c.x - 0.0894841775 * c.y - 1.2914855480 * c.z); let q = l * l * l;
  return vec3f(dot(q, vec3f(4.0767416621, -3.3077115913, 0.2309699292)), dot(q, vec3f(-1.2684380046, 2.6097574011, -0.3413193965)), dot(q, vec3f(-0.0041960863, -0.7034186147, 1.7076147010)));
}
// Curve, colour of dark, middle and light tones apart, and grain.
fn printed(from0: vec3f, px: vec2f) -> vec3f {
  // Out of doors by day the curve is so steep that, drawn on each colour by
  // itself, it drives brown wood to red (#2038). There warm tones keep their
  // proportions. No other mood is as steep, so none is touched.
  let y0 = max(dot(from0, vec3f(0.2126, 0.7152, 0.0722)), 1e-4);
  let warm = 0.75 * smoothstep(1.3, 2.0, from0.r / max(from0.b, 1e-4)) * smoothstep(2.2, 2.35, U.curve.x);
  let c = mix(bent(from0), clamp(from0 * (bent(vec3f(y0)).x / y0), vec3f(0.0), vec3f(1.0)), warm); var lab = toLab(pow(c, vec3f(2.2)));
  let hi = smoothstep(0.48, 0.80, lab.x); let lo = 1.0 - smoothstep(0.16, 0.42, lab.x); let t = U.dark * lo + U.light * hi + U.mid * (1.0 - lo - hi);
  // Strong colours turn a little, oak from red to honey; whites and greys do not.
  // Nor does a signal's red: stronger than any wood, and further from yellow.
  let pure = smoothstep(0.13, 0.19, length(lab.yz)) * (1.0 - smoothstep(0.62, 0.95, lab.z / max(lab.y, 1e-4))) * step(0.0, lab.y);
  let w = U.lens.z * smoothstep(0.03, 0.09, length(lab.yz)) * (1.0 - pure); lab = vec3f(lab.x, lab.y * cos(w) - lab.z * sin(w), lab.y * sin(w) + lab.z * cos(w));
  // Lit mahogany (#2146). Bent colour by colour it came out orange-red, twice as
  // strong as any wood of the film. There, wood in lamplight grows no stronger
  // than about .1 and turns from red to honey as it brightens (crew/look/wood.py).
  // So what a reddish tone has beyond that is held back, turns a little and is
  // printed darker. Rooms only: with `turn` under 3.2 degrees (fire, engines, open
  // decks) nothing moves, nor does a signal's red, told by its colour before the curve.
  let strong = length(lab.yz) * t.z;
  let over = max(strong - 0.08, 0.0) * smoothstep(0.0558, 0.0681, U.lens.z) * step(1e-5, lab.y) * max(1.0 - smoothstep(0.85, 1.3, lab.z / max(lab.y, 1e-4)), smoothstep(1.85, 2.0, from0.r / max(from0.g, 1e-3))) * (1.0 - smoothstep(3.2, 4.4, from0.r / max(from0.g, 1e-3)));
  let less = (over - 0.02 * (1.0 - exp(-over / 0.02))) / max(strong, 1e-5); let much = smoothstep(0.0, 0.3, less); let h = 0.22 * much;
  lab = vec3f(lab.x * (1.0 - 0.16 * much), vec2f(lab.y * cos(h) - lab.z * sin(h), lab.y * sin(h) + lab.z * cos(h)) * (1.0 - less));
  // Black stays black: what is added fades with the last of the light.
  lab = vec3f(lab.x, lab.yz * t.z + t.xy / 300.0 * smoothstep(0.0, 0.22, lab.x));
  let o = pow(clamp(fromLab(lab), vec3f(0.0), vec3f(1.0)), vec3f(1.0 / 2.2));
  // Grain a little wider than a pixel, strongest in the middle tones.
  let s = px + U.grade.y; let y = dot(o, vec3f(0.24, 0.66, 0.10));
  let g = (hash(s) + hash(s + vec2f(1.0, 0.0)) + hash(s + vec2f(0.0, 1.0)) + hash(s + vec2f(1.0, 1.0)) - 2.0) * 0.75;
  let tint = vec3f(hash(s + 31.7), hash(s + 57.3), hash(s + 83.9)) - 0.5;
  return o + (g + tint * 0.35) * U.grade.w * (0.45 + 2.2 * y * (1.0 - y)) + (hash(px) - 0.5) / 255.0;
}
// How much dust hangs at a place, 0 to 1, one half on the whole. It drifts slowly.
fn lump(p: vec3f) -> f32 {
  let i = floor(p); let f = p - i; let u = f * f * (3.0 - 2.0 * f); var s = 0.0;
  for (var k = 0; k < 8; k++) { let o = vec3f(f32(k & 1), f32((k >> 1) & 1), f32(k >> 2)); let w = mix(1.0 - u, u, o); let q = i + o; s += w.x * w.y * w.z * hash(q.xy + q.z * vec2f(37.0, 17.0) + 0.5); }
  return s;
}
fn drift(p: vec3f) -> f32 { let q = p + vec3f(0.12, 0.05, -0.16) * U.spare.x; return smoothstep(0.18, 0.82, 0.65 * lump(q * vec3f(0.55, 0.55, 0.42)) + 0.35 * lump(q * 1.7)); }
// Does lamp k light the air at a place v away from it, 0 to 1? As sees() in scene.wgsl, from the
// same maps, but softer: air has no skin that must not shade itself. The maps reach 10 m.
@group(0) @binding(7) var sight: texture_2d<f32>;
fn lights(k: u32, v: vec3f) -> f32 {
  let size = textureDimensions(sight); if (size.x < 240u) { return 1.0; }
  let tile = f32(size.x / 240u); let q = v / (abs(v.x) + abs(v.y) + abs(v.z) + 1e-6); var o = q.xy;
  if (q.z < 0.0) { o = (1.0 - abs(q.yx)) * select(vec2f(-1.0), vec2f(1.0), q.xy >= vec2f(0.0)); }
  let at = (o * 0.5 + 0.5) * (tile - 2.0) + 1.0 + vec2f(f32(k % 240u), f32(k / 240u)) * tile; let l = length(v);
  let far = textureGather(0, sight, smp, at / vec2f(size)); let w = fract(at - 0.5);
  let open = max(1.0 - smoothstep(vec4f(-0.1), vec4f(0.1 + 0.08 * l), l - far * 10.0), step(vec4f(0.999), far));
  return mix(mix(open.w, open.z, w.x), mix(open.x, open.y, w.x), w.y) * (1.0 - smoothstep(7.0, 10.0, l));
}
// Air that catches light, at half the size: what lies between the eye and
// things, the lamps in sight, and the sun where it falls in.
fn airAt(px: vec2f) -> vec2i { return clamp(vec2i(px) * 2, vec2i(0), vec2i(U.size.xy) - 1); }
@fragment fn fsAir(f: Full) -> @location(0) vec4f {
  let q = airAt(f.clip.xy); let v = vec3f((vec2f(q) + 0.5 - U.size.xy * 0.5) / U.near.y * vec2f(1.0, -1.0), -1.0); let long = length(v);
  let far = min(dist(q) * long, 45.0); let d = (U.right.xyz * v.x + U.up.xyz * v.y + U.back.xyz * v.z) / long;
  var veil = 1.0 - exp(-U.air.w * far); let a0 = fract(52.9829189 * fract(dot(f.clip.xy, vec2f(0.06711056, 0.00583715))));
  if (U.sunColor.w > 0.0) {
    // Dust and steam hang in drifts: three looks along the way.
    var thick = 0.0; for (var i = 0; i < 3; i++) { thick += drift(U.eye.xyz + d * far * (f32(i) + 0.3 + 0.5 * a0) / 3.0); }
    veil = clamp(veil * mix(1.0, thick / 1.5, U.sunColor.w), 0.0, 0.95);
  }
  var c = U.air.rgb * veil;
  for (var i = 0; i < i32(U.eye.w); i++) {
    let L = U.lamps[i]; let to = L[0].xyz - U.eye.xyz; let b = dot(to, d); let h = sqrt(max(dot(to, to) - b * b, 0.0) + 0.03);
    // Six looks along the way, closer together near the lamp: does it light the air there?
    let from0 = -atan(b / h); let to0 = atan((far - b) / h); var open = 0.0;
    for (var j = 0; j < 6; j++) { open += lights(u32(L[1].w), U.eye.xyz + d * (b + h * tan(mix(from0, to0, (f32(j) + a0) / 6.0))) - L[0].xyz); }
    var got = (to0 - from0) / h * open / 6.0;
    // Shafts were once read from the depth of the picture: a cord that crossed the mouth of a
    // furnace on the screen put out its glow for two pictures. Nothing here may hang on the screen.
    if (U.sunColor.w > 0.0) { got *= mix(1.0, 2.0 * drift(U.eye.xyz + d * clamp(b, 0.0, far)), U.sunColor.w); }
    c += L[1].rgb * got;
  }
  if (U.back.w > 0.0) {
    let reach = min(far, 20.0); let a = fract(52.9829189 * fract(dot(f.clip.xy, vec2f(0.06711056, 0.00583715)))); let n = f32(textureDimensions(shadow).x); var lit = 0.0;
    for (var i = 0; i < 12; i++) {
      let s = U.sunNear * vec4f(U.eye.xyz + d * reach * (f32(i) + a) / 12.0, 1.0); let uv = vec2f(s.x * 0.5 + 0.5, 0.5 - s.y * 0.5);
      if (all(uv > vec2f(0.0)) && all(uv < vec2f(1.0))) { lit += f32(textureLoad(shadow, vec2i(uv * n), 0) > s.z); }
    }
    let k = dot(d, U.sun.xyz); c += U.sunColor.rgb * lit / 12.0 * reach * U.back.w * (0.35 + 0.65 * pow(max(0.5 + 0.5 * k, 0.0), 3.0));
  }
  return vec4f(c, veil);
}
@fragment fn fsAirOn(f: Full) -> @location(0) vec4f {
  let z = dist(vec2i(f.clip.xy)); let at = vec2i(f.clip.xy) / 2; let end = vec2i(textureDimensions(hdr)) - 1; var s = vec4f(0.0); var w = 0.0;
  for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) {
    let q = clamp(at + vec2i(i, j), vec2i(0), end); let k = 1.0 / (0.03 + abs(dist(q * 2) - z) / z); s += textureLoad(hdr, q, 0) * k; w += k;
  } }
  return s / w;
}

// Hot air before an open fire door (heat.ts): what lies behind it is seen a little aside, in points of
// the picture. The hole is .34 m wide and .30 high; the air leaves it, goes up past the door and has
// mixed with the rest a metre and a quarter higher. It rises about 1.2 m a second in eddies of 5 to
// 12 cm. How far it bends the sight, 6 mm as a rule and 15 at the most, is set by eye: no measure of it is known.
fn aside(px: vec2f, z: f32) -> vec2f {
  var o = vec2f(0.0);
  for (var i = 0; i < i32(U.spare.y); i++) {
    let H = U.hot[i]; let c = (px - U.size.xy * 0.5) / U.near.y * vec2f(1.0, -1.0) * H.z - H.xy;
    let s = U.spare.zw; let s2 = max(dot(s, s), 0.09); let h = dot(c, s) / s2; let w = (c.x * s.y - c.y * s.x) / sqrt(s2);
    if (h < -0.06 || h > 1.3 || abs(w) > 0.5) { continue; }
    // What stands half a metre before the front does not swim: neither the raised door nor the man at it.
    let wide = 0.24 + 0.17 * h; let much = H.w * (1.0 - smoothstep(0.5, 1.0, abs(w) / wide)) * smoothstep(-0.06, 0.08, h) * (1.0 - smoothstep(0.5, 1.3, h)) * smoothstep(H.z - 0.7, H.z - 0.45, z);
    if (much <= 0.0) { continue; }
    let t = U.spare.x; let q = vec3f(w * 11.0, h * 8.0 - t * 9.6, f32(i) * 7.0 + t * 1.3); let r = vec3f(w * 23.0 + 5.0, h * 17.0 - t * 22.0, f32(i) * 7.0 + t * 2.1);
    let n = vec2f(lump(q) + 0.5 * lump(r), lump(q + 19.0) + 0.5 * lump(r + 19.0)) - 0.75;
    o += n * vec2f(1.0, 0.6) * much * 0.026 * U.near.y / H.z;
  }
  return o;
}
@fragment fn fsTone(f: Full) -> @location(0) vec4f {
  let k = max(1, i32(round(U.size.x / U.size.z)));
  let base = vec2i(f.clip.xy) * k;
  var sum = vec3f(0.0); var light = vec3f(0.0); let off = (f.uv - 0.5) * 1.4142;
  // An eye takes a hall in lamplight and the daylight at the end of its passage each by itself; a
  // picture has one exposure. By day a side light gives the passage behind it 500 to 2,000 lux, the
  // lamps of the hall 3 (notes 178 to 180). So where a wide patch of wall or floor is far brighter than
  // the exposure it is held back. What shines by itself is not: sky, panes, the dome and fires keep
  // all their light and their bloom, and count for nothing in the patch (its light is in bloom.a). A
  // lamp is a surface here, but too small to make a patch. near.z: none on deck, all by lamplight.
  let mean = textureSampleLevel(bloom, smp, f.uv, 0.0); let far = mean.a * U.look.x / 1.2;
  let eased = pow(1.0 + far * far * far * far, -0.235 * U.near.z);
  let glow = mean.rgb * (1.0 - min(mean.a / max(dot(mean.rgb, vec3f(0.24, 0.66, 0.10)), 1e-9), 1.0) * (1.0 - eased));
  for (var y = 0; y < k; y++) { for (var x = 0; x < k; x++) {
    let px = clamp(base + vec2i(x, y), vec2i(0), vec2i(U.size.xy) - 1);
    var o = 0.0; var w = 0.0; let z = dist(px);
    for (var j = -2; j < 2; j++) { for (var i = -2; i < 2; i++) {
      let q = clamp(px + vec2i(i, j), vec2i(0), vec2i(U.size.xy) - 1);
      let s = 1.0 / (0.02 + abs(dist(q) - z) / z);
      o += textureLoad(ao, q, 0).r * s; w += s;
    } }
    var c = textureLoad(hdr, px, 0).rgb;
    if (U.spare.y > 0.0) {
      let o = aside(vec2f(px) + 0.5, z);
      // Not across the edge of what stands nearer: a shovel before the fire does not swim.
      if (any(o != vec2f(0.0)) && dist(vec2i(vec2f(px) + 0.5 + o)) > z - 0.35) { c = textureSampleLevel(hdr, smp, (vec2f(px) + 0.5 + o) / U.size.xy, 0.0).rgb; }
    }
    // Bright things are lit from in front, and hide their contact shade.
    c *= mix(1.0, o / w, U.look.y) * mix(1.0, eased, solidAt(px));
    if (U.grade.x > 0.0) {
      // Light spread by the lens, and thrown back red by the base of the film.
      let over = max(glow - c, vec3f(0.0));
      c = mix(c, glow, U.lens.x) + over * U.lens.y * vec3f(1.0, 0.34, 0.12);
      c *= 1.0 - U.grade.z * dot(off, off) * (0.6 + 0.4 * dot(off, off));
    } else { c = mix(c, glow, U.look.z); }
    light += c;
    sum += agx(c * U.look.x);
  } }
  var c = sum / f32(k * k);
  if (U.grade.x > 0.0) { return vec4f(trueDark(printed(c, f.clip.xy), light, U.lens.w, 0.24), 1.0); }
  c = clamp((c - 0.5) * U.near.w + 0.5, vec3f(0.0), vec3f(1.0));
  c = trueDark(c, light, 1.0, 0.36);
  if (U.look.w > 0.5) { c = vec3f(dot(c, vec3f(0.24, 0.66, 0.10))); }
  c += (hash(f.clip.xy) - 0.5) / 255.0;
  return vec4f(c, 1.0);
}
