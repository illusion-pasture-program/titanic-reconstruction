// The ice itself. Laid behind scene.wgsl and berg-sea.wgsl (without that one's bindings).
//
// There was no moon. What light there is comes from the stars, that is from sky(), and, as
// she passes, from her own ports and decks: her side is taken as a lamp as large as it is,
// out of the picture the renderer keeps of it for the sea (`sidePicture`). White ice is full
// of air and throws light back; clear ice lets it in and so looks black, but shines when wet.
@group(2) @binding(0) var<uniform> ICE: Ice;

// A corner of the net, and the place it has on the next coarser one.
struct Corner { @location(0) p: vec4f, @location(1) k: vec4f, @location(2) n: vec4f, @location(3) p2: vec4f, @location(4) k2: vec4f, @location(5) n2: vec4f };
// q: in the berg's own frame; n: which way it faces and how open it lies; kind: white 1 to clear 0, how freshly broken.
struct IceOut { @builtin(position) clip: vec4f, @location(0) p: vec3f, @location(1) q: vec3f, @location(2) n: vec4f, @location(3) kind: vec2f };
fn stood(q: vec3f) -> vec3f { return ICE.o.xyz + ICE.u.xyz * q.x + ICE.v.xyz * q.y + ICE.w.xyz * q.z; }
fn cornerOf(c: Corner) -> IceOut { let k = ICE.how.y; let q = mix(c.p.xyz, c.p2.xyz, k) * ICE.how.x; return IceOut(vec4f(0.0), stood(q), q, mix(c.n, c.n2, k), mix(c.k.zw, c.k2.zw, k)); }
@vertex fn vsIce(c: Corner) -> IceOut { var o = cornerOf(c); o.clip = F.viewProj * vec4f(o.p, 1.0); return o; }
@vertex fn vsFlip(c: Corner) -> IceOut { var o = cornerOf(c); o.clip = F.viewProj * vec4f(o.p.xy, 2.0 * seaAt(o.p.xy) - o.p.z, 1.0); return o; }

fn hash3(p: vec3f) -> f32 { let q = fract(p * vec3f(0.1031, 0.1030, 0.0973)); let r = q + dot(q, q.yzx + 33.33); return fract((r.x + r.y) * r.z); }
// Noise in the solid with its slope: xyz the slope, w the height.
fn lumps(p: vec3f) -> vec4f {
  let i = floor(p); let f = p - i; let u = f * f * (3.0 - 2.0 * f); let du = 6.0 * f * (1.0 - f);
  let a = hash3(i); let b = hash3(i + vec3f(1.0, 0.0, 0.0)); let c = hash3(i + vec3f(0.0, 1.0, 0.0)); let d = hash3(i + vec3f(1.0, 1.0, 0.0));
  let e = hash3(i + vec3f(0.0, 0.0, 1.0)); let g = hash3(i + vec3f(1.0, 0.0, 1.0)); let h = hash3(i + vec3f(0.0, 1.0, 1.0)); let k = hash3(i + vec3f(1.0));
  let x0 = mix(a, b, u.x); let x1 = mix(c, d, u.x); let x2 = mix(e, g, u.x); let x3 = mix(h, k, u.x); let y0 = mix(x0, x1, u.y); let y1 = mix(x2, x3, u.y);
  return vec4f(mix(mix(b - a, d - c, u.y), mix(g - e, k - h, u.y), u.z) * du.x, mix(x1 - x0, x3 - x2, u.z) * du.y, (y1 - y0) * du.z, mix(y0, y1, u.z));
}
// The light of her side on a place with the face `n`: fifteen pieces of it, larger the
// farther off, each a small lamp. xyz what falls on the face; `deep` what gets in at any slant.
struct Hers { on: vec3f, in_: vec3f };
// Light in the ice comes round an edge a little, and never through thirty metres of it.
fn round_(c: f32) -> f32 { let k = max((c + 0.45) / 1.45, 0.0); return k * k; }
fn herSide(p: vec3f, n: vec3f) -> Hers {
  var h = Hers(vec3f(0.0), vec3f(0.0)); if (F.more.w <= 0.0) { return h; }
  let port = p.y > 0.0; let out = select(-1.0, 1.0, port); let far = max(abs(p.y) - waterline(p.x, clamp(p.z, 11.0, 30.0)), 0.7); if (far > 260.0 || p.x > 330.0 || p.x < -110.0) { return h; }
  let s = far * 0.62 + 0.45; let level = log2(max(s / 0.0944, 1.0)) - 0.6; let mid = clamp(p.z, 13.0 + s * 0.4, max(27.0 - s * 0.4, 14.0 + s * 0.4));
  for (var j = -1; j <= 1; j++) { for (var i = -2; i <= 2; i++) {
    let q = vec3f(p.x + f32(i) * s, out * (abs(p.y) - far), mid + f32(j) * s); let v = q - p; let r2 = dot(v, v); let l = v / sqrt(r2);
    let c = textureSampleLevel(sidePicture, roomSmp, sideAt(q, port), select(0, 1, port), level).rgb; let share = abs(l.y) * s * s / (r2 + 0.3 * s * s);
    h.on += c * share * max(dot(n, l), 0.0); h.in_ += c * share * round_(dot(n, l));
  } }
  // The film lifts its night and not the glass of her ports: against the stars they stand some
  // hundred times too low. Six of that is given back here, where nothing else is lit by them.
  h.on *= F.more.w * 6.0; h.in_ *= F.more.w * 6.0; return h;
}
// Her running lights, which no list of lamps holds, for they throw no light on her: the white
// one on the fore mast over 20 points, the green one in its box on the starboard cab, from right
// ahead to 2 points abaft the beam. Lamps of 32 candles behind ribbed glass, which gathers their
// light into a flat sheet: some 200 candles in it, 32 over and under it; a sixth through the
// green. All inferred: crew/props/iceberg.md.
struct Run { on: vec3f, in_: vec3f, glint: vec3f };
fn running(p: vec3f, n: vec3f, d: vec3f, over: f32) -> Run {
  var h = Run(vec3f(0.0), vec3f(0.0), vec3f(0.0));
  for (var i = 0; i < 2; i++) {
    let v = select(vec3f(197.76, -14.24, 29.6), vec3f(220.3, 0.0, 54.39), i == 0) - p; let r2 = dot(v, v); let l = v / sqrt(r2); let round = normalize(-v.xy); // from the lamp to here
    let inArc = select(smoothstep(-0.42, -0.36, round.x) * smoothstep(0.03, -0.03, round.y), smoothstep(-0.42, -0.36, round.x), i == 0);
    let e = (32.0 + 165.0 * exp(-l.z * l.z / 0.032)) * inArc / max(r2, 9.0) * select(vec3f(0.02, 0.17, 0.10), vec3f(1.0, 0.80, 0.56), i == 0);
    h.on += e * max(dot(n, l), 0.0); h.in_ += e * round_(dot(n, l)); h.glint += e * min(ggx(n, -d, l, 0.24, vec3f(0.02)), vec3f(4.0));
  }
  // Weighed against the stars: they give .0008 lux (app/steam-places.ts), which here is the sky's
  // own light. So they stand to the night as they did, though the film lifts its night.
  let stars = PI * dot(F.zenith.rgb, vec3f(0.3, 0.6, 0.1)) * F.sunColor.w * min(F.sun.w * 1e4, 1.0) / 0.0008 * over; h.on *= stars; h.in_ *= stars; h.glint *= stars; return h;
}

fn iceLook(f: IceOut, plain: bool) -> vec3f {
  let a = f.n; let kind = f.kind; let v = f.p - F.eye.xyz; let far = length(v); let d = v / far; let px = far / ICE.when.y;
  var n = normalize(a.xyz); let white = kind.x; let clear = 1.0 - white; let up = f.p.z - seaAt(f.p.xy);
  // What is finer than its picture: chips, pits and the grain of the crystals, as far as it can be seen.
  var tone = 0.5;
  if (!plain) {
    let warp = f.q + 0.05 * sin(f.q.yzx * 5.3); var g = vec3f(0.0);
    for (var i = 0; i < 4; i++) { let s = array<f32, 4>(0.19, 0.083, 0.037, 0.016)[i]; let keep = 1.0 - smoothstep(0.25, 0.7, px / s); if (keep <= 0.0) { break; } let e = lumps(warp / s + f32(i) * 13.7); let sharp = select(1.0, 1.0 - 2.0 * step(0.5, e.w), i < 2); g += e.xyz * sharp * keep * array<f32, 4>(0.34, 0.26, 0.20, 0.16)[i]; tone += (e.w - 0.5) * keep * 0.22; }
    n = normalize(n - (g - n * dot(g, n)) * mix(0.55, 1.0, kind.y));
  }
  let N = normalize(ICE.u.xyz * n.x + ICE.v.xyz * n.y + ICE.w.xyz * n.z); let open = a.w;
  let wet = smoothstep(2.6, 0.3, up); let gloss = clamp(max(clear * 0.85, wet), 0.0, 1.0);
  // The dome of stars, and what the sea sends back of it.
  let dome = (sky(normalize(vec3f(N.xy * 0.7, 0.75)), false) * 0.55 + sky(normalize(vec3f(N.xy, 0.12)), false) * 0.45) * (0.5 + 0.5 * N.z) + F.horizon.rgb * F.sunColor.w * 0.05 * (0.5 - 0.5 * N.z);
  let sun = F.sunColor.rgb * F.sunColor.w * max(dot(N, F.sun.xyz), 0.0) * 0.30; 
  // What of her shines over its own crest: the slopes beyond it lie in its shadow, the more so the lower.
  let behind = f.q.y - 0.4 + 0.16 * (f.q.x + 14.0); let over = smoothstep(-7.0, 0.5, behind + max(f.q.z - 14.0, 0.0) * 1.2); let overHigh = smoothstep(-13.0, -3.0, behind + max(f.q.z - 8.0, 0.0));
  var lamp = herSide(f.p, N); lamp.on *= over; lamp.in_ *= over; let run = running(f.p, N, d, overHigh); lamp.on += run.on; lamp.in_ += run.in_;
  // To an eye used to the dark the light of her lamps on ice is whiter than its hue.
  lamp.on = mix(vec3f(dot(lamp.on, vec3f(0.25, 0.6, 0.15))), lamp.on, 0.62) * vec3f(0.94, 1.0, 1.08);
  let snow = vec3f(0.80, 0.84, 0.87) * (0.82 + 0.36 * (tone - 0.5)); let falls = (dome + sun) * open + lamp.on * 0.3183 * (0.4 + 0.6 * open);
  // Light that goes into the ice comes back blue: red is lost on the way.
  let inside = dome * 0.7 * open * mix(vec3f(0.012, 0.034, 0.050), vec3f(0.10, 0.15, 0.18), white) + lamp.in_ * 0.3183 * mix(vec3f(0.022, 0.085, 0.140), vec3f(0.10, 0.27, 0.40), white);
  var c = falls * snow * white * mix(1.0, 0.55, wet) + inside + falls * 0.022 * clear;
  // Wet and clear faces shine: the sky low over the sea, and every light she carries.
  let r = reflect(d, N); let nv = clamp(dot(N, -d), 0.02, 1.0); let fr = (0.018 + 0.982 * pow(1.0 - nv, 5.0) * mix(0.45, 0.9, gloss)) * gloss;
  var shine = sky(normalize(vec3f(r.xy, abs(r.z) + 0.02)), false) * open * select(0.45, 1.0, r.z > 0.0);
  if (!plain && far < 170.0 && gloss > 0.15 && r.y * f.p.y < 0.0) { let s = shipIn(f.p + N * 0.05, r, 0.05 + px * 2.0 + abs(f.p.y) * 0.05); shine = mix(shine, s.rgb, s.a); }
  c += shine * fr + run.glint * gloss * open;
  return hazed(c, f.p);
}
@fragment fn fsIce(f: IceOut) -> @location(0) vec4f { return vec4f(min(iceLook(f, false), vec3f(60000.0)), 1.0); }
@fragment fn fsFlip(f: IceOut) -> @location(0) vec4f { let c = iceLook(f, true); if (f.p.z < seaAt(f.p.xy) - 0.05) { discard; } return vec4f(min(c, vec3f(60000.0)), 1.0); }

// --- the blow ----------------------------------------------------------------------
// Water pressed out between her side and the ice, thrown up along the seam while she grinds
// past. It belongs to the sea, so it stays with the ice and she slides by. Every drop has its
// second of birth and flies its own arc from it: the clock alone says where it is. How high
// it went no one tells (inferred, crew/props/iceberg.md): a little over the height of a man, a few higher.
struct Fly { @builtin(position) clip: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) a: f32, @location(2) p: vec3f, @location(3) @interpolate(flat) mist: f32 };
fn dice(n: vec2f) -> vec4f { let q = fract(vec4f(n.xyxy) * vec4f(0.1031, 0.1030, 0.0973, 0.1099)); let r = q + dot(q, q.wzxy + 33.33); return fract((r.xxyz + r.yzzw) * r.zywx); }
@vertex fn vsSpray(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> Fly {
  let clot = i >= 900u && i % 7u == 0u; // sheet not yet torn, at the heart of a gout
  // Water leaves in gouts: a hundred drops from one spot at one moment, the fast ones ahead, tearing
  // apart as they rise. The first hundred gouts are the veil of fine spray that hangs behind.
  let mist = i < 900u; let id = f32(i); let s = dice(vec2f(id * 1.7 + 3.0, 19.0)); let j = dice(vec2f(id * 0.73 + 11.0, 41.0)); var r = dice(vec2f(select(floor(id / 100.0), id, mist), 7.0));
  r.x = select((floor(id / 100.0) - 9.0 + r.x) / 691.0, (id + r.x) / 900.0, mist); // in the order of their birth: berg.ts draws only those in the air
  if (!mist) { r.x += 0.018 * j.x; r.y += 0.012 * (j.y - 0.5) * (1.0 + 3.0 * j.w); r.w = clamp(r.w + 0.05 * (j.z - 0.5), 0.0, 1.0); }
  let born = -0.15 + 7.5 * r.x * mix(r.x, 1.0, 0.5); let force = smoothstep(-0.2, 0.5, born) * exp(-max(born - 2.5, 0.0) / 2.2) * (0.45 + 0.55 * vnoise(vec2f(born * 3.1, 5.0))); let age = ICE.when.x - born;
  // The foot of the ice on the side that is turned to her.
  let w = normalize(vec2f((r.y - 0.62) * 3.8, 1.0)); let l = normalize(vec2f(dot(w, ICE.u.xy), dot(w, ICE.v.xy))); let n = u32(fract(atan2(l.y, l.x) / 6.2831853) * 180.0) % 180u; let q = ICE.when.zw + l * (ICE.line[n / 4u][n % 4u] + 0.1);
  let foot = ICE.o.xy + ICE.u.xy * q.x + ICE.v.xy * q.y; let gap = max(-waterline(foot.x, 10.6) - foot.y, 0.0); let near = (1.0 - smoothstep(8.0, 15.0, gap)) * step(foot.x, 257.0) * step(60.0, foot.x);
  let up = select((3.4 + 6.4 * r.z * r.z) * (0.35 + 0.65 * sqrt(j.w)), 2.2 + 5.0 * r.z * r.z, mist) * force * (1.0 + 0.35 * exp(-abs(born - 0.6) * 2.0)); let along = vec3f((3.0 * fract(r.z * 7.3) - 1.0 + 1.6 * w.x + 0.9 * (s.x - 0.5)) * force, ((fract(r.z * 13.7) - 0.5) * 2.4 + 0.9 * (s.y - 0.5)) * force, up); // out at both ends of the seam
  let life = select(2.0 * up / 9.81 + 0.15, 1.3 + 1.2 * s.z, mist); let slow = select(age, (1.0 - exp(-2.2 * age)) / 2.2, mist); let fall = select(4.905 * age * age, 0.45 * age, mist);
  let p = vec3f(foot + w * min(gap, 8.0) * 0.85 * r.w, seaAt(foot) + 0.05) + along * slow - vec3f(0.0, 0.0, fall);
  let c = F.viewProj * vec4f(p, 1.0); let deep = max(c.w, 0.05); let px = deep / ICE.when.y; let go = select(along - vec3f(0.0, 0.0, 9.81 * age), along * exp(-2.2 * age), mist); let c2 = F.viewProj * vec4f(p + go * 0.0208, 1.0); // open for half a picture of the film at 24 a second
  var size = select(select((0.013 + 0.055 * pow(s.w, 5.0)) * (1.0 + 0.5 * exp(-age * 5.0)), 0.10 + 0.22 * s.w, clot), 0.18 + 0.35 * s.w + 0.6 * age, mist); let done = clamp(age / life, 0.0, 1.0);
  var a = near * smoothstep(0.02, 0.25, force) * select(select(0.95, 0.55 * exp(-age * 2.2), clot), 0.17 * smoothstep(0.0, 0.15, done) * (1.0 - done) * smoothstep(0.5, 2.0, deep), mist); let least = 0.6 * px; if (size < least) { a *= pow(size / least, 2.0); size = least; }
  let quad = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0))[v];
  let ratio = ICE.size.y / ICE.size.x; let way2 = (c2.xy / max(c2.w, 0.05) - c.xy / deep) / vec2f(ratio, 1.0); let len = select(length(way2), 0.0, mist); let dir = select(vec2f(1.0, 0.0), way2 / max(len, 1e-6), len > 1e-5);
  let r2 = size / px * 2.0 / ICE.size.y; let at = dir * quad.x * (r2 + len * 0.5) + vec2f(-dir.y, dir.x) * quad.y * r2; a *= r2 / (r2 + 0.35 * len);
  let alive = ICE.o.w > 0.0 && age > 0.0 && age < life && a > 0.002 && c.w > 0.06 && p.z > seaAt(p.xy) - select(0.05, 0.6, mist);
  return Fly(select(vec4f(0.0, 0.0, -1.0, 1.0), vec4f(c.xy + at * vec2f(ratio, 1.0) * c.w, c.zw), alive), quad, a, p, select(0.0, 1.0, mist));
}
@fragment fn fsSpray(f: Fly) -> @location(0) vec4f {
  let in_ = max(1.0 - dot(f.uv, f.uv), 0.0); var a = f.a * in_ * in_; if (f.mist < 0.5) { a *= 0.45 + 1.1 * vnoise(f.p.xy * 9.0 + f.p.z * 5.0 + f.uv * 2.2); } else { a *= 0.35 + 1.3 * vnoise(f.p.xy * 3.0 + f.uv * 2.6); a *= smoothstep(-0.1, 0.5, f.p.z + f.uv.y * 0.5 - seaAt(f.p.xy) + 0.4); } if (a < 0.002) { discard; }
  // By the stars, and by her ports close above it. As much as the froth on the water has: wake.wgsl.
  let port = f.p.y > 0.0; let side = select(vec3f(0.0), textureSampleLevel(sidePicture, roomSmp, sideAt(vec3f(f.p.x, 0.0, 17.0), port), select(0, 1, port), 5.0).rgb * F.more.w, F.more.w > 0.0);
  let dome = sky(vec3f(0.0, 0.0, 1.0), false) * 0.5 + F.horizon.rgb * F.sunColor.w * 0.4; let light = mix(dome, vec3f(dot(dome, vec3f(0.25, 0.6, 0.15))) * vec3f(0.94, 1.0, 1.06), 0.6) * 1.05 + mix(F.sunColor.rgb, vec3f(dot(F.sunColor.rgb, vec3f(0.25, 0.6, 0.15))), 0.35) * F.sunColor.w * (0.34 * max(F.sun.z, 0.0) + 0.14) + mix(vec3f(dot(side, vec3f(0.25, 0.6, 0.15))), side, 0.62) * 0.28; // lamp light on white looks whiter than its hue, as on the ice
  return vec4f(hazed(light, f.p) * a, a);
}
