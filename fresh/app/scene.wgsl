// Solid surfaces, glass, sky and sea of the fresh build.
struct Frame {
  viewProj: mat4x4f,
  sunProj: mat4x4f,
  invProj: mat4x4f,
  eye: vec4f,        // w = time
  sun: vec4f,        // w = lamp level
  sunColor: vec4f,   // w = daylight level
  zenith: vec4f,     // w = haze per metre
  horizon: vec4f,    // w = number of lamps
  sea: vec4f,        // w = room probe in use
  boxLo: vec4f,
  boxHi: vec4f,
  probe: vec4f,      // w = highest blur level of the probe
  sunNear: mat4x4f,  // fine shadow map round the eye
  gridLo: vec4f,     // boxes of lamps, 4 x 4 x 3 m
  gridDim: vec4f,
  pose: vec4f,       // sea level amidships, trim, list, midships
  // The film's light, from moods.ts. All ones, and no stars, without the grade.
  lampTint: vec4f,   // w = how bright the glass of a lamp stands
  dayTint: vec4f,    // w = share of cloud
  skyTint: vec4f,    // w = stars
  extra: vec4f,      // light of the ports mirrored in the sea, fires over lamps, calm of the sea, glint of lamps
  low: vec4f,        // band of evening light over the horizon; w = how much
  more: vec4f,       // x = share of the film's light, y = unit of this frame over that of the last (renderer.unit), z = 1 while her side is taken, w = unit of this frame over that of her sides, 0 without them
  bow: vec4f, port: vec4f, top: vec4f, // the ship's own directions among the stars
  // What polish mirrors, from mirror.ts.
  lastProj: mat4x4f, // camera of the last frame
  last: vec4f,       // its size, 1 if there is one, open doorways below
  rooms: array<Pictured, 4>, doorways: array<Doorway, 8>,
  // The water along her side, from wash.ts.
  wash: vec4f,       // where the pattern that floats in it stands, clock, share of her full speed, metres it washes up
  kept: vec4f,       // how many of `leans` count, calm of that sea, how far her bow has swung to port of her course (motion.ts)
  leans: array<vec4f, 6>, // the sea at earlier times: level, trim, list, seconds ago
  beside: array<vec4f, 136>, // metre by metre from x = -6, starboard, then port: how high the water stands on the plating
  hands: array<Hand, 2>, // lamps that somebody has switched on: their light is not baked
};
struct Hand { lo: vec4f, hi: vec4f }; // the room it lights; lo.w = its number and one, 0 for none; hi.w = what the walls give back
struct Pictured { lo: vec4f, hi: vec4f, probe: vec4f }; // lo.w = layer of `room`, -1 for none; hi.w = unit of this frame over its own
struct Doorway { a: vec4f, b: vec4f };                  // the leaf's edges on the floor; b.z = its top; w = the rooms on both sides
// The ship stays where it is drawn and the sea leans. Which way is up, and a
// direction as someone standing upright would name it.
fn upward() -> vec3f { return normalize(vec3f(-F.pose.y, -F.pose.z, 1.0)); }
fn upright(d: vec3f) -> vec3f { let u = upward(); let x = normalize(vec3f(1.0, 0.0, -u.x / u.z)); let q = vec3f(dot(d, x), dot(d, cross(u, x)), dot(d, u)); return vec3f(q.x - F.kept.z * q.y, q.y + F.kept.z * q.x, q.z); }
fn seaAt(p: vec2f) -> f32 { return F.pose.x + F.pose.y * (p.x - F.pose.w) + F.pose.z * p.y; }
struct Material {
  tint: vec3f, layer: f32,
  size: f32, rough: f32, metal: f32, bump: f32,
  coat: f32, kind: f32, glow: f32,
  maps: f32, // 1: blue of the normal picture is occlusion and its alpha metal; + 2: silk; + 4: heads of rivets, which shade the plate; + 8: dull through and through (sacking, sawn deal, cloth, rope)
};
struct Lamp { p: vec4f, color: vec4f };

@group(0) @binding(0) var<uniform> F: Frame;
@group(0) @binding(1) var<storage, read> materials: array<Material>;
@group(0) @binding(2) var<storage, read> lamps: array<Lamp>;
@group(0) @binding(3) var colours: texture_2d_array<f32>;
@group(0) @binding(4) var normals: texture_2d_array<f32>;
@group(0) @binding(5) var smp: sampler;
@group(1) @binding(0) var shadowMap: texture_depth_2d;
@group(1) @binding(1) var shadowSmp: sampler_comparison;
@group(1) @binding(2) var room: texture_cube_array<f32>;
@group(1) @binding(3) var roomSmp: sampler;
@group(1) @binding(4) var shadowNear: texture_depth_2d;
@group(1) @binding(5) var lastPicture: texture_2d<f32>;
@group(1) @binding(6) var lastDepth: texture_2d<f32>; // half its size
@group(1) @binding(7) var sidePicture: texture_2d_array<f32>; // starboard, port
@group(1) @binding(8) var sideDepth: texture_depth_2d_array;
@group(1) @binding(9) var smokeMap: texture_2d<f32>; // plume: sun her smoke lets through, on the plane 30 m up, seen along the sun; one white point without smoke
fn smokeShade(p: vec3f) -> f32 {
  let q = p + F.sun.xyz * (30.0 - p.z) / max(F.sun.z, 0.06); let uv = vec2f((q.x + 20.0) / 300.0, (q.y + 72.0) / 144.0);
  if (textureDimensions(smokeMap).x < 2u || any(uv < vec2f(0.0)) || any(uv > vec2f(1.0))) { return 1.0; }
  let rim = min(uv, 1.0 - uv); return mix(1.0, textureSampleLevel(smokeMap, roomSmp, uv, 0.0).r, smoothstep(0.0, 0.05, min(rim.x, rim.y)));
}
@group(0) @binding(6) var<storage, read> lampGrid: array<u32>;
@group(0) @binding(7) var<storage, read> hullLine: array<f32>;
// Sheets of 2,048. A material's layer of 1000 and more means one of these.
@group(0) @binding(9) var bigColours: texture_2d_array<f32>;
@group(0) @binding(10) var bigNormals: texture_2d_array<f32>;
// The stars of that night, by cells of the sky: see stars.ts.
@group(0) @binding(11) var<storage, read> starMap: array<f32>;
// How far every lamp sees, in tiles: see lamps.ts.
@group(0) @binding(12) var sight: texture_2d<f32>;

const PI = 3.14159265;
const HEAD = 0.022; // height of a rivet's head, metres: textures/shell.py
const CAP = 0.02636; // radius of the ball a head is a cap of: DOME.ball in structure/rivets.mjs

struct VIn {
  @location(0) p: vec3f, @location(1) n: vec4f, @location(2) uv: vec2f,
  @location(3) mat: u32, @location(4) part: u32, @location(5) day: vec4f, @location(6) lamp: vec4f,
};
// Direction and light are taken where the surface covers the pixel (centroid).
// At the middle of a pixel that a thin moulding only touches they were carried
// on beyond its edge: polished edges broke up into white dashes.
struct VOut {
  @builtin(position) clip: vec4f,
  @location(0) p: vec3f, @location(1) @interpolate(perspective, centroid) n: vec3f, @location(2) uv: vec2f,
  @location(3) @interpolate(flat) mat: u32, @location(4) @interpolate(perspective, centroid) day: vec3f, @location(5) @interpolate(perspective, centroid) lamp: vec3f, @location(6) @interpolate(flat) indoors: u32,
  @location(8) thin: f32, // 0: 20 mm wide or more, 1: a line. From build.mjs, narrow()
};
fn rgbe(v: vec4f) -> vec3f { return v.rgb * 255.0 * exp2(v.a * 255.0 - 136.0); }
// The baked light of lamps is a sum; where it is far redder than a lamp, it
// comes from the open doors of furnaces, and a mood may let these count more.
fn fired(c: vec3f) -> vec3f { return c * (1.0 + F.extra.y * clamp((0.70 - c.g / max(c.r, 1e-6)) * 2.4, 0.0, 1.0)); }
// Doors: see doors.ts for the rows of the table.
@group(0) @binding(8) var<storage, read> swing: array<vec4f>;
fn turned(p: vec2f, a: f32) -> vec2f { let c = cos(a); let s = sin(a); return vec2f(p.x * c - p.y * s, p.x * s + p.y * c); }

// Where a corner of a thing falls on the screen. What faces away lies a hair further back, so of
// two sheets in one place the one that faces the eye is seen (board #3679).
fn laid(p: vec3f, n: vec3f) -> vec4f { let c = F.viewProj * vec4f(p, 1.0); return vec4f(c.xy, c.z * select(1.0, 0.99999, dot(n, F.eye.xyz - p) < 0.0), c.w); }
@vertex fn vs(v: VIn) -> VOut {
  var o: VOut;
  o.p = v.p; o.n = v.n.xyz; o.thin = v.n.w;
  let leaf = (v.part >> 13u) & 0x23fffu; // bits.ts
  if (leaf > 0u) { let d = swing[leaf]; o.p = vec3f(d.xy + turned(v.p.xy - d.xy, d.z), v.p.z); o.n = vec3f(turned(v.n.xy, d.z), v.n.z); }
  // The head of a rivet, a cap of a ball (structure/rivets.mjs marks its uv so): the middle of
  // the ball follows from any point of it and the way it faces, so all its points agree how
  // large it is on the screen. Under some two pixels across it sinks into the plate, where
  // the sheet has the same head drawn: caps smaller than a pixel would sparkle.
  if (v.uv.x > 2048.0) {
    let mid = v.p - normalize(v.n.xyz) * CAP; let px = 2.0 * CAP / max(distance(mid, F.eye.xyz) * F.gridLo.w, 1e-6);
    o.p = mix(mid, v.p, smoothstep(1.3, 2.6, px)); o.thin = 0.0;
  }
  o.clip = F.viewProj * vec4f(o.p, 1.0); o.uv = v.uv; o.mat = v.mat;
  var day = rgbe(v.day); var lamp = rgbe(v.lamp); o.indoors = v.part >> 31u;
  // Turned, a leaf stands in the light of the side it opened to, with both its faces: doors.ts, lit().
  if (leaf > 0u && leaf < 0x20000u) {
    let d = swing[leaf];
    if (d.w > 0.0 && d.z != 0.0) { let r = u32(d.w) + select(2u, 0u, d.z > 0.0); let k = intoRoom(d.z); day = mix(day, swing[r].rgb, k); lamp = mix(lamp, swing[r + 1u].rgb, k); if (k > 0.5) { o.indoors = u32(swing[r].w); } }
  }
  o.day = day * F.dayTint.rgb; o.lamp = fired(lamp) * F.lampTint.rgb;
  return o;
}
// How much of a leaf's light is that of the room it opens to: all from some 35 degrees on.
fn intoRoom(a: f32) -> f32 { return smoothstep(0.0, 0.6, abs(a)); }
// Something the ship has many of. Its own folds shade it, and the light where
// it stands was read on six sides: front, back, left, right, top, foot.
struct Spot {
  @location(7) at: vec4f, @location(8) size: vec3f, @location(9) part: u32,
  @location(10) x: vec4u, @location(11) y: vec4u, @location(12) z: vec4u,
  // A long piece: its long sides at the other end, and the way there (ends.mjs).
  @location(13) farA: vec4u, @location(14) farB: vec4u, @location(15) way: vec4f,
};
fn side(v: u32) -> vec3f { return rgbe(unpack4x8unorm(v)); }
fn sixSides(x: vec4u, y: vec4u, z: vec4u, n: vec3f) -> mat2x3f { // by day, by lamps
  let w = n * n; let a = select(x.zw, x.xy, n.x > 0.0); let b = select(y.zw, y.xy, n.y > 0.0); let c = select(z.zw, z.xy, n.z > 0.0);
  return mat2x3f(w.x * side(a.x) + w.y * side(b.x) + w.z * side(c.x), w.x * side(a.y) + w.y * side(b.y) + w.z * side(c.y));
}
// The light a thing stands in, for a corner at `p` of its own that faces `n`.
fn stoodIn(s: Spot, p: vec3f, n: vec3f) -> mat2x3f {
  let near = sixSides(s.x, s.y, s.z, n); if (all(s.way.xyz == vec3f(0.0))) { return near; }
  let far = sixSides(select(s.farA, s.x, s.way.x != 0.0), select(select(s.farB, s.farA, s.way.x != 0.0), s.y, s.way.y != 0.0), select(s.farB, s.z, s.way.z != 0.0), n);
  let t = clamp(dot(p, s.way.xyz) + s.way.w, 0.0, 1.0); return near * (1.0 - t) + far * t;
}
@vertex fn vsMany(v: VIn, s: Spot, @builtin(instance_index) which: u32) -> VOut { return standing(v, s, swing[u32(swing[0].y) + which]); }
// `mine`: how the doors of this thing stand, and where the rows of its moving parts begin (doors.ts).
fn standing(v: VIn, s: Spot, mine: vec4f) -> VOut {
  var o: VOut;
  var q = v.p * s.size; let c = cos(s.at.w); let k = sin(s.at.w); var into = vec3f(0.0); var open = 0.0;
  var n = normalize(v.n.xyz / s.size);
  let leaf = (v.part >> 13u) & 0x23fffu;
  if (leaf >= 0x20000u) { // a part of a machine: works.ts has its three rows, if it has left its place
    let r = u32(mine.w) + (leaf - 0x20000u) * 3u;
    if (mine.w > 0.0) {
      let p = vec4f(v.p, 1.0); let X = swing[r]; let Y = swing[r + 1u]; let Z = swing[r + 2u];
      q = vec3f(dot(X, p), dot(Y, p), dot(Z, p)) * s.size; n = normalize(vec3f(dot(X.xyz, v.n.xyz), dot(Y.xyz, v.n.xyz), dot(Z.xyz, v.n.xyz)) / s.size);
    }
  } else if (leaf > 0u) {
    let at = u32(swing[0].x) + (leaf - 1u) * 2u; let edge = swing[at]; let how = swing[at + 1u];
    let a = select(mine.x, mine.y, how.x > 0.5);
    var h = select(edge.xy, edge.zw, how.y > 1.5 || (how.y < 0.5 && mine.z > 0.5));
    if (how.y > 2.5) { h = (edge.xy + edge.zw) * 0.5; }
    // Open, it looked along its wall, and had the light within the wall: as in vs() it takes that of the side it opened to.
    else if (a != 0.0) { let e = normalize((edge.xy + edge.zw - 2.0 * h) * s.size.xy) * sign(a); into = vec3f(-e.y, e.x, 0.0); open = intoRoom(a); }
    h *= s.size.xy; q = vec3f(h + turned(q.xy - h, a), q.z); n = vec3f(turned(n.xy, a), n.z);
  }
  o.p = s.at.xyz + vec3f(q.x * c - q.y * k, q.x * k + q.y * c, q.z);
  o.n = vec3f(n.x * c - n.y * k, n.x * k + n.y * c, n.z);
  o.clip = laid(o.p, o.n); o.uv = v.uv; o.mat = v.mat; o.indoors = s.part >> 31u;
  if (F.more.z > 0.5 && leaf >= 0x20000u && abs(o.p.y) > 19.0) { o.clip = vec4f(0.0, 0.0, -1.0, 1.0); } // a boat that has left her is not in the picture of her side
  let own = rgbe(v.day); o.thin = v.n.w;
  var L = stoodIn(s, v.p * s.size, n); if (open > 0.0) { L = L * (1.0 - open) + stoodIn(s, v.p * s.size, into) * open; }
  o.day = own * L[0] * F.dayTint.rgb; o.lamp = fired(own * L[1]) * F.lampTint.rgb;
  return o;
}

fn hash2(p: vec2f) -> f32 { let q = fract(p * vec2f(123.34, 456.21)); let r = q + dot(q, q + 45.32); return fract(r.x * r.y); }
fn vnoise(p: vec2f) -> f32 {
  let i = floor(p); let f = fract(p); let u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2f(1, 0)), u.x), mix(hash2(i + vec2f(0, 1)), hash2(i + vec2f(1, 1)), u.x), u.y);
}
fn fbm(p0: vec2f) -> f32 { var p = p0; var a = 0.5; var s = 0.0; for (var i = 0; i < 5; i++) { s += a * vnoise(p); p = mat2x2f(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }

// Evening: gold along the horizon, deepest where the sun goes down, over the
// slate of the rest. `d` upright.
fn dusk(c: vec3f, d: vec3f) -> vec3f {
  if (F.low.w <= 0.0) { return c; }
  let near = 0.5 + 0.5 * dot(normalize(d.xy + vec2f(1e-5, 0.0)), normalize(F.sun.xy)); let up = max(d.z, 0.0);
  let band = exp(-up / (0.05 + 0.09 * near * near)); let core = exp(-up / 0.035) * near * near;
  // Between gold and slate the sky is pale, a little green.
  let pale = F.low.r * vec3f(0.68, 0.64, 0.45) * (0.62 + 0.38 * near); let high = exp(-pow(up / (0.24 + 0.20 * near), 1.5));
  return mix(mix(c, pale, high * 0.9 * F.low.w), F.low.rgb * (0.42 + 0.58 * near * near) + F.low.rgb * vec3f(1.0, 0.72, 0.4) * core * 0.6, clamp(band * F.low.w, 0.0, 1.0));
}
// What far things fade into, looking that way.
fn farOff(d: vec3f) -> vec3f { if (F.low.w <= 0.0) { return F.horizon.rgb; } return dusk(F.horizon.rgb, vec3f(d.xy, 0.02)); }
// The same sky the light baker used, with thin cloud for the eye.
fn sky(inShip: vec3f, clouds: bool) -> vec3f {
  let d = upright(inShip);
  let k = 1.0 - pow(max(d.z, 0.0), 0.45);
  var c = dusk(mix(F.zenith.rgb, F.horizon.rgb, k), d);
  if (clouds && d.z > 0.01) {
    let q = d.xy / (d.z + 0.12);
    let m = smoothstep(0.42, 0.78, fbm(q * 1.3 + vec2f(3.1, 7.7))) * smoothstep(0.0, 0.16, d.z);
    c = mix(c, vec3f(0.86, 0.87, 0.88) * F.skyTint.rgb, m * 0.55 * F.dayTint.w);
    let s = max(dot(d, F.sun.xyz), 0.0);
    c += F.sunColor.rgb * F.dayTint.w * (pow(s, 24.0) * 0.22 + pow(s, 420.0) * 2.0);
    // At evening the sun itself, a red-gold disc in its glow.
    if (F.low.w > 0.0) { c += F.low.rgb * F.low.w * (pow(s, 90.0) * 0.5 + pow(s, 1500.0) * 1.2 + smoothstep(0.99996, 0.99999, s) * 14.0); }
  }
  if (d.z < 0.0) { c = mix(farOff(d) * 0.8, F.sea.rgb, smoothstep(0.0, 0.10, -d.z)); }
  return c * F.sunColor.w;
}

fn sunlit(p: vec3f, n: vec3f, px: vec2f, indoors: bool) -> f32 {
  let t = 1.0 / f32(textureDimensions(shadowMap).x);
  let a = fract(52.9829189 * fract(dot(px, vec2f(0.06711056, 0.00583715)))) * 6.2831853;
  let c = F.sunNear * vec4f(p + n * 0.03, 1.0);
  // The fine map holds what stands within 60 m of its middle (sunMap in renderer.ts), so out of doors it
  // is believed 45 m up and down the ray and no farther: beyond, it is empty and would call all lit.
  let edge = max(max(abs(c.x), abs(c.y)), select(abs(c.z * 210.0 - 100.0) / 45.0, 0.0, indoors));
  var near = 0.0; var far = 0.0;
  if (edge < 0.99 && c.z < 1.0) {
    let uv = vec2f(c.x * 0.5 + 0.5, 0.5 - c.y * 0.5);
    for (var i = 0; i < 12; i++) {
      let r = sqrt((f32(i) + 0.5) / 12.0) * 2.4; let w = a + f32(i) * 2.399963;
      near += textureSampleCompareLevel(shadowNear, shadowSmp, uv + vec2f(cos(w), sin(w)) * r * t, c.z - 0.00008);
    }
    near /= 12.0;
    if (edge < 0.88) { return near; }
  }
  // Farther off, indoors, the coarse map does not know the walls.
  if (!indoors) {
    let q = F.sunProj * vec4f(p + n * 0.12, 1.0); let uv = vec2f(q.x * 0.5 + 0.5, 0.5 - q.y * 0.5);
    if (any(uv < vec2f(0.002)) || any(uv > vec2f(0.998)) || q.z > 1.0) { far = 1.0; }
    else {
      for (var i = 0; i < 8; i++) {
        let r = sqrt((f32(i) + 0.5) / 8.0) * 1.6; let w = a + f32(i) * 2.399963;
        far += textureSampleCompareLevel(shadowMap, shadowSmp, uv + vec2f(cos(w), sin(w)) * r * t, q.z - 0.00022);
      }
      far /= 8.0;
    }
  }
  return mix(near, far, smoothstep(0.88, 0.99, edge));
}

// The lamps that can reach p: where their list begins in lampGrid, and how many.
// L.p.w of a lamp is one over its reach squared: there it has faded to nothing.
fn lampsAt(p: vec3f) -> vec2u {
  let cell = vec3i(floor((p - F.gridLo.xyz) / (F.gridDim.w * vec3f(1.0, 1.0, 0.75)))); let dim = vec3i(F.gridDim.xyz);
  if (F.horizon.w < 0.5 || any(cell < vec3i(0)) || any(cell >= dim)) { return vec2u(0u); }
  let g = lampGrid[(cell.z * dim.y + cell.y) * dim.x + cell.x]; return vec2u(g >> 8u, g & 255u);
}
// How much of lamp k is seen from a place v away from it, 0 to 1. Its map says how
// far it sees in each direction; what lies a little behind that is still lit, so
// that a wall does not shade itself. Each of the four texels is compared alone and
// only then mixed: mixed first, a doorway would light the wall beside it. The
// same in lamps.mjs, `seen`: who changes one changes both.
fn sees(k: u32, v: vec3f) -> f32 {
  let size = textureDimensions(sight); if (size.x < 240u) { return 1.0; } // a package without the maps
  let tile = f32(size.x / 240u); let q = v / (abs(v.x) + abs(v.y) + abs(v.z) + 1e-6); var o = q.xy;
  if (q.z < 0.0) { o = (1.0 - abs(q.yx)) * select(vec2f(-1.0), vec2f(1.0), q.xy >= vec2f(0.0)); }
  let at = (o * 0.5 + 0.5) * (tile - 2.0) + 1.0 + vec2f(f32(k % 240u), f32(k / 240u)) * tile;
  let far = textureGather(0, sight, roomSmp, at / vec2f(size)); let w = fract(at - 0.5);
  // Close to the lamp a hand's breadth decides: a deck is no thicker (#2117).
  let l = length(v); let open = max(1.0 - smoothstep(vec4f(0.0), vec4f(min(0.35, 0.05 + 0.1 * l)), l * 0.94 - 0.03 - far * 10.0), step(vec4f(0.999), far));
  return mix(mix(open.w, open.z, w.x), mix(open.x, open.y, w.x), w.y);
}
// Light of the lamps switched on by hand, in the measure of the baked light: straight from
// the lamp, past what stands in its way, and in its own room what the walls give back.
fn byHand(p: vec3f, n: vec3f) -> vec3f {
  var c = vec3f(0.0);
  for (var i = 0u; i < 2u; i++) {
    let H = F.hands[i]; if (H.lo.w < 0.5) { continue; }
    let k = u32(H.lo.w) - 1u; let d = lamps[k].p.xyz - p; let d2 = dot(d, d); let face = max(dot(n, d), 0.0) * inverseSqrt(d2 + 1e-6);
    var e = 0.0; if (face > 0.0 && d2 < 900.0) { e = face * sees(k, n * 0.08 - d) / max(d2, 0.02); }
    if (d2 < 0.0256) { e = 25.0; } // the bulbs themselves, which shine on all sides
    if (all(p > H.lo.xyz) && all(p < H.hi.xyz)) { e += H.hi.w; }
    c += lamps[k].color.rgb * e;
  }
  return c * F.lampTint.rgb * F.sun.w;
}
fn ggx(n: vec3f, v: vec3f, l: vec3f, rough: f32, f0: vec3f) -> vec3f {
  let h = normalize(v + l); let nl = max(dot(n, l), 0.0); let nv = max(dot(n, v), 0.001);
  let nh = max(dot(n, h), 0.0); let a = rough * rough; let a2 = a * a;
  let d = nh * nh * (a2 - 1.0) + 1.0;
  let D = a2 / (PI * d * d);
  let V = 0.5 / (nl * sqrt(nv * nv * (1.0 - a2) + a2) + nv * sqrt(nl * nl * (1.0 - a2) + a2) + 1e-5);
  let fr = f0 + (1.0 - f0) * pow(1.0 - clamp(dot(v, h), 0.0, 1.0), 5.0);
  return D * V * fr * nl;
}
// Share of mirrored surroundings, after Karis.
fn envShare(f0: vec3f, rough: f32, nv: f32) -> vec3f {
  let r = rough * vec4f(-1.0, -0.0275, -0.572, 0.022) + vec4f(1.0, 0.0425, 1.04, -0.04);
  let a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
  let ab = vec2f(-1.04, 1.04) * a + r.zw;
  return f0 * ab.x + ab.y;
}
// How dull the stuff is as a whole, without the grain of its picture: were the two
// steps for dull things below to follow the grain, leather would come out blotched.
// 0 for glass, sea and varnish.
var<private> dull: f32 = 0.0;
// Which way the surface looks that asks. Nothing for glass: its light is not baked on it.
var<private> facing: vec3f = vec3f(0.0);
// What the picture of room `at` sends to a surface that looks along `facing`: the half sphere in
// six cones of 60 degrees, each by the cosine of its slope (.25, five times .15). It was one
// look straight ahead. The leaf band under the dome looks level into a dim hall, so the dome
// stood in what it mirrored and not in this sum, and oak shone 8 times as bright as its light,
// blue as the sky (red over blue .93, oak 8). Each colour for itself: where the sky is hidden and
// lamps are not, what is mirrored is warm too. Kept, for up to six looks ask the same.
var<private> gathered: vec4f = vec4f(0.0);
fn comesFrom(at: i32) -> vec3f {
  if (gathered.w == f32(at) + 1.0) { return gathered.rgb; }
  let R = F.rooms[at]; let side = normalize(cross(facing, select(vec3f(0.0, 0.0, 1.0), vec3f(1.0, 0.0, 0.0), abs(facing.z) > 0.9))); let over = cross(facing, side);
  var sum = 0.25 * textureSampleLevel(room, roomSmp, facing, i32(R.lo.w), 7.0).rgb;
  for (var i = 0; i < 5; i++) { let a = 1.2566371 * f32(i); sum += 0.15 * textureSampleLevel(room, roomSmp, 0.5 * facing + 0.8660254 * (cos(a) * over + sin(a) * side), i32(R.lo.w), 7.0).rgb; }
  gathered = vec4f(sum * R.hi.w, f32(at) + 1.0); return gathered.rgb;
}
fn around(p: vec3f, r: vec3f, rough: f32, indoors: bool, have: vec3f) -> vec3f {
  var at = -1; // the room this surface stands in
  // What lies a little behind the edge of its box belongs to the room too, as
  // the ground of a carving let into a wall.
  var least = 0.12;
  for (var i = 0; i < 4; i++) {
    let R = F.rooms[i]; if (R.lo.w < -0.5) { continue; }
    let o = max(R.lo.xyz - p, p - R.hi.xyz); let e = max(o.x, max(o.y, o.z));
    // Outer plating lies in the box of a room that reaches the ship's side, but looks out
    // of it: beside the swimming bath a square of her side mirrored the bath, near black.
    // The side narrows, the box does not: up to 1.5 m within its wall. Not so fore and
    // aft, nor up and down, where sills and linings of the room's own windows look.
    let out = max(facing.xy * step(p.xy - R.lo.xy, vec2f(0.3, 1.5)) * -1.0, facing.xy * step(R.hi.xy - p.xy, vec2f(0.3, 1.5)));
    if (!indoors && max(out.x, out.y) > 0.7) { continue; }
    // A floor beyond the wall of a room, or on top of it, is not in that room: the first .12 of
    // the next passage mirrored the promenade, a light strip along the bulkhead (#3794, note 161).
    if (abs(facing.z) > 0.7 && max(o.x, o.y) > 0.0) { continue; }
    if (facing.z > 0.7 && R.hi.z - p.z < 0.4) { continue; }
    if (e < 0.0) { at = i; break; } if (e < least) { least = e; at = i; }
  }
  let stands = at;
  if (at >= 0) {
    // A ray that leaves by an open doorway shows the room behind it.
    for (var i = 0; i < i32(F.last.w); i++) {
      let w = F.doorways[i]; let here = vec2f(w.a.w, w.b.w) == vec2f(f32(at)); if (!any(here)) { continue; }
      let e = w.b.xy - w.a.xy; let o = w.a.xy - p.xy; let den = r.x * e.y - r.y * e.x; if (abs(den) < 1e-5) { continue; }
      let t = (o.x * e.y - o.y * e.x) / den; let s = (o.x * r.y - o.y * r.x) / den; let z = p.z + r.z * t;
      if (t > 0.0 && s > 0.0 && s < 1.0 && z > w.a.z && z < w.b.z) { at = i32(select(w.a.w, w.b.w, here.x)); break; }
    }
    // Aim the probe at the wall the ray would meet. What hangs on a wall sends one
    // ray into that wall a hand away and the next across the room: dull things
    // look from up to a metre out, so that this turns slowly (#1567).
    let R = F.rooms[at]; let off = min(vec3f(mix(0.01, 1.0, smoothstep(0.2, 0.45, dull))), (R.hi.xyz - R.lo.xyz) * 0.3);
    let s = clamp(p, R.lo.xyz + off, R.hi.xyz - off); let t = max((R.lo.xyz - s) / r, (R.hi.xyz - s) / r);
    // For a dull thing far from where the picture was taken that aim squeezes the angles and
    // undoes the blur: hard dark spots on the bronze boy of the stairs (#2786). It asks by direction.
    let far = min(t.x, min(t.y, t.z)); let aim = s + r * far - R.probe.xyz; let q = mix(aim, r * length(aim), smoothstep(0.2, 0.45, dull));
    // Varnish of .12 is nearly a mirror: a softness that fits dull wood hid what stood in it.
    var blur = 7.0 * mix(rough * (1.7 - 0.7 * rough), sqrt(rough), smoothstep(0.12, 0.36, rough));
    // A dull thing blurs by how far the mirrored wall is from itself, not from
    // where the picture was taken: close to that place it was far too sharp.
    // And a dull one gathers some 45 degrees: level 7 of a picture of 512.
    blur += 2.4 * smoothstep(0.24, 0.45, dull) + clamp(log2(far / max(length(q), 0.05)), 0.0, 3.0) * smoothstep(0.02, 0.2, rough);
    if (at != stands) { blur += 2.0 * smoothstep(0.06, 0.16, rough); } // through a doorway what is mirrored stands farther off
    let seen = textureSampleLevel(room, roomSmp, q, i32(R.lo.w), blur).rgb * R.hi.w;
    // The room behind an open door counts too. Light is baked with doors shut, so none of a bright room falls into the
    // dark one beside it; mirrored in full it stood on the leaf as a white sheet and on every moulding as white dots (98).
    if (all(facing == vec3f(0.0))) { return seen; }
    // The picture was taken from the middle of the room. Under a table, among chair legs
    // or beneath a gallery less of it is to be seen, and at a flat angle every edge of a
    // dark chair showed the lit wall that the seat beside it hides: pale rims. How much
    // is hidden the baked light tells: it is what comes to this spot from that side of
    // the room, over what the picture has of that side.
    // A looking-glass shows one ray, and what that ray meets is no matter of the sum.
    return seen * mix(vec3f(1.0), clamp(have / max(comesFrom(at), vec3f(1e-6)), vec3f(0.03), vec3f(1.0)), smoothstep(0.06, 0.16, rough));
  }
  // A room with no picture of its own: pale walls as bright as this spot,
  // darker towards the floor.
  if (indoors) { return have * mix(0.55 + 0.25 * r.z, 0.6, rough); }
  // The horizon lies within a tenth of slope between pale sky and dark sea. Dull paint
  // gathers from both sides of it, .28 of slope to either side at the .45 of her black:
  // mirrored sharply it ran in long smears over her bow, wherever the plating was a
  // hair more or less upright (#2565).
  let wide = 3.1 * rough * rough; var seen = sky(r, false);
  if (abs(r.z) < wide && wide > 0.1) { seen = mix(sky(normalize(vec3f(r.xy, min(r.z, -0.5 * wide))), false), sky(normalize(vec3f(r.xy, max(r.z, 0.5 * wide))), false), smoothstep(-wide, wide, r.z)); }
  return mix(seen,(F.zenith.rgb * 0.35 + F.horizon.rgb * 0.4 + F.sea.rgb * 0.25) * F.sunColor.w, rough * rough);
}

// What stood on the last frame along a mirrored ray: colour, and how far it can
// be trusted. The picture of a room is taken from its middle; this has a lamp
// where it stands on the table, and the bed through the door.
fn lastSeen(p: vec3f, r: vec3f, v: vec3f, rough: f32) -> vec4f {
  // A ray that comes back to the eye would show the backs of things.
  let back = 1.0 - smoothstep(0.25, 0.6, dot(r, v));
  if (F.last.z < 0.5 || back <= 0.0) { return vec4f(0.0); }
  // Along the screen the depth of a ray runs straight, and so does 1 / distance.
  let a = F.lastProj * vec4f(p + r * 0.03, 1.0); var b = F.lastProj * vec4f(p + r * 6.0, 1.0);
  if (a.w < 0.06) { return vec4f(0.0); }
  if (b.w < 0.06) { b = mix(a, b, (a.w - 0.06) / (a.w - b.w)); }
  let s0 = a.xyz / a.w; var run = b.xyz / b.w - s0;
  // No farther than the edge of the picture.
  let edge = max((vec2f(-1.0) - s0.xy) / run.xy, (vec2f(1.0) - s0.xy) / run.xy); run *= clamp(min(edge.x, edge.y), 0.0, 1.0);
  let size = F.last.xy; let px = vec2f(0.25, -0.25) * size; let mid = 0.25 * size;
  // What stood behind something then is mostly hidden now as well: no search.
  if (a.w > 0.05 / textureLoad(lastDepth, vec2i(s0.xy * px + mid), 0).r * 1.02 + 0.06) { return vec4f(0.0); }
  let steps = clamp(ceil(length(run.xy * px) / 8.0), 3.0, 12.0);
  var before = 0.0;
  for (var i = 1.0; i <= steps; i += 1.0) {
    // Short steps near the surface, longer ones away from it.
    let k = i / steps; let at = k * mix(k, 1.0, 0.35); let s = s0 + run * at; let z = textureLoad(lastDepth, vec2i(s.xy * px + mid), 0).r;
    if (s.z < z) {
      // Behind something: is it just behind it?
      var lo = before; var hi = at;
      for (var j = 0; j < 5; j++) { let m = 0.5 * (lo + hi); let q = s0 + run * m; if (q.z < textureLoad(lastDepth, vec2i(q.xy * px + mid), 0).r) { hi = m; } else { lo = m; } }
      let h = s0 + run * hi; let uv = h.xy * vec2f(0.5, -0.5) + 0.5; let deep = 0.05 / h.z - 0.05 / textureLoad(lastDepth, vec2i(h.xy * px + mid), 0).r;
      if (deep < 0.04 + 0.02 * (0.05 / h.z)) {
        let rim = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
        // The farther the thing, the softer: four looks round the place.
        let wide = rough * rough * 0.7 * distance(vec2f(0.0), (h.xy - s0.xy) * vec2f(0.5));
        let o = vec2f(wide * size.y / size.x, wide); var c = vec3f(0.0);
        for (var j = 0; j < 4; j++) { c += textureSampleLevel(lastPicture, roomSmp, uv + o * (vec2f(f32(j & 1), f32(j >> 1)) - 0.5) * 2.0, 0.0).rgb; }
        return vec4f(c * 0.25 * F.more.y, back * smoothstep(0.0, 0.06, rim) * (1.0 - smoothstep(0.02, 0.04 + 0.02 * (0.05 / h.z), deep)));
      }
    }
    before = at;
  }
  return vec4f(0.0);
}

// Woven silk. A thread is a bright rod: it mirrors sharply along itself and
// widely across. So a figure whose threads cross those of the ground has the
// same dye, yet is darker than the ground from here and lighter from there.
// Four looks across each of both directions, weighed by how the threads run. With
// two of them the windows of B-58 lay on one panel as a patch half a metre wide,
// and the arch beside it had no figure at all (#2148).
// It has a pipeline of its own: built into every surface it cost .3 ms a frame
// in rooms without a thread of silk.
override SILK: bool = false;
fn silkSeen(p: vec3f, v: vec3f, n: vec3f, up: vec3f, over: vec3f, thread: f32, indoors: bool, have: vec3f) -> vec3f {
  var c = vec3f(0.0);
  for (var j = 0; j < 8; j++) {
    let w = select(1.0 - thread, thread, j > 3); if (w < 0.02) { continue; }
    c += w * around(p, reflect(-v, normalize(n + select(over, up, j > 3) * (f32(j & 3) - 1.5) * 0.6)), 0.45, indoors, have);
  }
  return c * 0.25;
}
fn silkGlint(v: vec3f, n: vec3f, t: vec3f, l: vec3f) -> f32 {
  let h = normalize(v + l); let q = vec3f(dot(t, h) / 0.3, dot(cross(t, n), h) / 0.6, dot(n, h)); let d = dot(q, q);
  let nl = max(dot(n, l), 0.0); return nl * 0.25 / (max(nl, dot(n, v)) + 0.1) / (PI * 0.18 * d * d);
}

// A bed of coal lives: the draught comes up through it here and there, and the
// glow of a hand's breadth waxes and wanes in a second or two, with a quicker
// shimmer in the cracks. Gives a factor on the heat, 1 on the whole; since light
// goes with a high power of heat, a twelfth more is a third brighter. In a
// pipeline of its own (`coal` in passes.mjs), so that no other surface pays.
override COAL: bool = false;
fn stir(p: vec3f) -> f32 {
  if (!COAL) { return 1.0; }
  let t = F.eye.w; let q = p * 7.0;
  return 0.895 + 0.15 * vnoise(vec2f(q.x + 0.7 * q.z - t * 0.31, q.y + t * 0.45)) + 0.06 * vnoise(vec2f(q.y * 4.1 - t * 1.9, (q.x - q.z) * 3.7 + t * 1.3));
}

struct Shade { rgb: vec3f, a: f32 };

// What stands in no daylight does not see the sky: it neither mirrors it nor
// hangs in its haze. Decks run on from the open air into lobbies and passages
// that the plan does not name as rooms; by day, when a lamp is worth a
// ten-thousandth of the sky, floor and ceiling before the lifts on A were pale blue.
const UNLIT = 0.0005;
// --- where the sea meets steel ------------------------------------------------------
// The surface of the sea ends on the plating in a clean cut. What makes it a shore is
// told by the plate itself, wherever it stands and whatever its shape, laps, rudder and
// boats alike: how high this spot lies over the water just here. Small waves wash up it,
// a film runs down after them with a ragged seam of froth, and higher up it is wet.
fn drifted(x: f32) -> f32 { return fract(x / 223.0 + F.wash.x); } // of the water, which goes aft; 223 m and it repeats
fn standsAt(x: f32, port: bool) -> f32 { // over the still sea, on her plating
  let v = clamp(x + 6.0, 0.0, 270.99) + select(0.0, 272.0, port); let i = u32(v); let a = F.beside[i / 4u][i % 4u]; let j = i + 1u; return mix(a, F.beside[j / 4u][j % 4u], v - f32(i));
}
fn grain(u: f32, many: f32, v: f32) -> f32 { // noise with `many` cells to the 223 m
  let q = vec2f(u * many, v); let i = floor(q); let f = q - i; let k = f * f * (3.0 - 2.0 * f); let n = (i.x + 1.0) % many;
  return mix(mix(hash2(vec2f(i.x, i.y)), hash2(vec2f(n, i.y)), k.x), mix(hash2(vec2f(i.x, i.y + 1.0)), hash2(vec2f(n, i.y + 1.0)), k.x), k.y);
}
// Froth, `v` metres across the run of the water, at three sizes: rafts of a hand's length,
// threads, single bubbles. What is smaller than a pixel melts into the mean. Which spot is
// white first (0 to 1), how bright its bubbles are, how far to trust it.
fn froth(u: f32, v: f32, px: f32) -> vec3f {
  let ka = 1.0 - smoothstep(0.08, 0.30, px); let kb = 1.0 - smoothstep(0.025, 0.09, px); let kc = 1.0 - smoothstep(0.010, 0.035, px);
  let a = grain(u, 892.0, v * 4.0); let w = v + (a - 0.5) * 0.12; let b = grain(u, 2788.0, w * 12.5); var c = 0.5; if (kc > 0.0) { c = grain(u, 7434.0, w * 33.0); }
  let net = 1.0 - abs(2.0 * b - 1.0); return vec3f(0.5 + (a - 0.5) * 0.7 * ka + ((net - 0.55) * 0.16 + (b - 0.5) * 0.34) * kb + (c - 0.5) * 0.50 * kc, 0.5 + (b - 0.5) * 0.4 * kb + (c - 0.5) * 0.8 * kc, ka);
}
fn covered(d: f32, f: vec3f) -> f32 { let soft = mix(0.5, 0.23, f.z); let e = 1.0 - d * 1.1; return mix(d, smoothstep(e - soft, e + soft, f.x + 0.05), f.z) * smoothstep(0.0, 0.06, d); }
// Runs of water on the plate, thin and thick, long and short: one to a cell at the most.
// They break off and start anew a little aside where a lap or a row of rivets turns them.
fn runOf(x: f32, h: f32, top: f32, cell: f32, slope: f32, row: f32) -> f32 {
  let s = x - h * slope; let i = floor(s / cell); let r = vec2f(hash2(vec2f(i, row)), hash2(vec2f(i, row + 7.0))); let q = hash2(vec2f(i, row + 13.0));
  let turn = floor(h / (0.5 + 0.7 * q) + r.x); let mid = 0.3 + 0.4 * r.x + (hash2(vec2f(i, row + turn * 3.0)) - 0.5) * 0.06 + (vnoise(vec2f(h * 5.0, i)) - 0.5) * 0.08;
  let wide = (0.012 + 0.045 * r.y * r.y) * (0.6 + 0.8 * vnoise(vec2f(h * 3.0, i + 50.0))); let end = top * (0.5 + 0.9 * q * q); let d = abs(s / cell - i - mid) * cell;
  return (1.0 - smoothstep(0.0, wide * 1.6, d)) * (1.0 - smoothstep(0.6 * end, end, h)) * step(0.35, fract(r.x * 7.0 + r.y));
}
// How far the small waves stand up the side at a time. Under way the short ones pass too fast to be seen singly.
fn runsUp(u: f32, hand: f32, t: f32) -> f32 {
  let a = u * 6.2831853; let s = F.wash.z; let w = 0.46 * sin(a * 23.0 + t * 2.51 + hand) + 0.32 * (1.0 - 0.5 * s) * sin(a * 61.0 - t * 4.1 + 2.0) + 0.22 * (1.0 - s) * sin(a * 149.0 + t * 6.4 + hand * 2.0);
  return F.wash.w * (0.45 + 0.6 * w) * (0.5 + grain(u, 83.0, hand * 7.0 + 9.0));
}
struct Damp { wet: f32, water: f32, foam: f32, runs: f32, slope: vec2f, white: f32 }; // wet plate; metres of water over it now; froth; ribs of the film as it drains, and how they lean along her and up; white water before it, to mirror
const DRY = Damp(0.0, 0.0, 0.0, 0.0, vec2f(0.0), 0.0);
fn damp(p: vec3f, px: f32) -> Damp {
  if (F.more.z > 0.5) { return DRY; } // the picture of her side, which is not taken every time
  let still = p.z - seaAt(p.xy); var gone = 1e4;
  // Since when it is out of the water, on the night she sank.
  if (F.kept.x > 0.5 && still > 0.0) {
    var was = still; for (var i = 1; i < 6; i++) { let L = F.leans[i]; let h = p.z - (L.x + L.y * (p.x - F.pose.w) + L.z * p.y); if (h <= 0.0) { gone = mix(F.leans[i - 1].w, L.w, was / max(was - h, 1e-4)); break; } was = h; }
  }
  if (still > 9.0 && gone > 9e3) { return DRY; }
  // At her own side her waves count; a boat has only a small wash.
  let hers = 1.0 - smoothstep(0.8, 1.6, abs(p.y) - waterline(p.x, p.z)); let size = mix(0.6, 1.0, hers);
  let h = still - standsAt(p.x, p.y > 0.0) * hers; let share = F.wash.z; let u = drifted(p.x); let hand = select(0.0, 1.0, p.y > 0.0); let t = F.wash.y;
  let fore = smoothstep(205.0, 252.0, p.x) * hers; let aft = smoothstep(45.0, 5.0, p.x) * hers;
  // Water runs straight down a plate at rest and is drawn aft under way.
  let line = p.x - h * 0.12 * share; let fine = 1.0 - smoothstep(0.04, 0.16, px); let streak = mix(0.5, vnoise(vec2f(line * 7.0, p.z * 0.45 + hand * 31.0)) * 0.6 + vnoise(vec2f(line * 19.0, p.z * 0.9)) * 0.4, fine);
  let wide = vnoise(vec2f(p.x * 0.35, hand * 9.0 + 3.0)) * 0.6 + vnoise(vec2f(p.x * 1.3, hand * 5.0)) * 0.4;
  let band = (0.28 + 0.75 * share) * size + 1.6 * share * fore + 0.35 * share * aft; let top = max(F.wash.w * 0.9 * size + band * (0.35 + 0.8 * wide), 0.02);
  // Wet through below; above it dries from the thin places first, and single runs stay longest.
  let up = h / top; var wet = 1.0 - smoothstep(0.35, 1.05, up + 0.22 * (0.5 - streak)); let old = (1.0 - smoothstep(90.0, 700.0, gone * (0.5 + streak))) * step(gone, 9e3);
  // Cut open, one sees her under water too: down there is neither wash nor froth, only her paint.
  if (h < -1.6 || (up > 2.2 && old <= 0.0)) { return DRY; }
  let sunk = smoothstep(-1.6, -0.8, h);
  if (fine > 0.0 && up > 0.2) { wet = max(wet, fine * 0.5 * max(runOf(p.x + hand * 71.0, h, top, 0.31, 0.0, 3.0), max(runOf(p.x + hand * 37.0, h, top * 1.15, 0.53, 0.10 * share, 5.0), runOf(p.x, h, top * 0.9, 0.83, 0.34 * share, 9.0)))); }
  wet = max(wet, old);
  // The film is not flat: it stands in ribs and beads, so that light breaks on it.
  let e = 0.015; let k = 0.4 * (1.0 - smoothstep(0.006, 0.02, px)); let q0 = vec2f(line, p.z); let q1 = vec2f(line + e, p.z); let q2 = vec2f(line, p.z + e); const M1 = mat2x2f(9.0, 0.7, 1.1, 2.0); const M2 = mat2x2f(21.0, -6.0, 4.0, 8.0);
  let a0 = vnoise(M1 * q0) + k * vnoise(M2 * q0); let a1 = vnoise(M1 * q1) + k * vnoise(M2 * q1); let a2 = vnoise(M1 * q2) + k * vnoise(M2 * q2);
  let lean = vec2f(a1 - a0, a2 - a0) / e * 0.014 * (1.0 - smoothstep(0.02, 0.07, px)); let white = share * hers * (0.35 + 0.65 * grain(u, 61.0, hand * 3.0 + 60.0));
  if (h > 1.5) { return Damp(wet, 0.0, 0.0, streak * smoothstep(240.0, 30.0, gone), lean, white); }
  // The wash now, and the film the last ones left, which drains at some 35 cm a second.
  let now = runsUp(u, hand, t) * size; var film = now; for (var i = 1; i <= 3; i++) { let ago = f32(i) * 0.4; film = max(film, runsUp(u, hand, t - ago) * size - ago * (0.10 + 0.25 * streak)); }
  let soft = max(px, 0.012); let water = 1.0 - smoothstep(-soft, soft, h - now); let thin = 1.0 - smoothstep(-soft, soft * 2.0, h - film);
  // Froth hangs along the upper edge in pieces, and in threads down the film.
  let bits = grain(u, 131.0, hand * 3.0 + 40.0) * 0.6 + grain(u, 449.0, hand * 3.0 + 44.0) * 0.4;
  let much = mix(0.10 - 0.06 * F.kept.y, 0.62 + 0.25 * max(fore, aft), sqrt(share)) * smoothstep(0.30 - 0.25 * share, 0.75, bits); let deep = 0.03 + 0.10 * share;
  let lip = exp(-pow((h - now) / (deep + soft), 2.0)); let hung = thin * 0.45 * exp(-max(h - now, 0.0) / (0.05 + 0.3 * share)); let under = water * 0.45 * exp(min(h - now, 0.0) / (0.06 + 0.35 * share));
  // At the bow the breaking crest itself lies there, and it is the sea's. Where the whole wash is but
  // a pixel or two high the edge of the sea is drawn well enough by the sea.
  let ours = (1.0 - smoothstep(222.0, 238.0, p.x) * smoothstep(0.1, 0.4, share) * hers) * (1.0 - smoothstep(0.03, 0.12, px));
  var d = clamp(much * max(lip, max(hung, under)) * 1.35, 0.0, 1.0) * ours;
  // What the breaking crest throws up the plating: tufts over the edge of its lumps (`tumbling` in wake.wgsl).
  let crest = smoothstep(228.0, 243.0, p.x) * smoothstep(0.25, 0.5, share) * hers;
  if (crest > 0.0) {
    let s = sign(p.y); let up2 = h - 0.7 * (0.5 + 0.5 * share) * ((grain(u, 223.0, s * 40.0 - t * 1.5) - 0.5) * 0.50 + (grain(u, 637.0, s * 90.0 - t * 3.4) - 0.5) * 0.34);
    d = max(d, crest * 0.95 * (1.0 - smoothstep(-0.05, 0.10 + 0.22 * grain(u, 341.0, t * 2.0 + s * 9.0), up2)));
  }
  let f = froth(u, p.z + hand * 50.0, px * (1.0 + share));
  // Water as deep as it stands over the plate: a film at its edge, a hand or two at its foot.
  let depth = clamp(now - h, 0.0, 1.0) * water * 0.8 + 0.004 * thin;
  return Damp(max(wet, thin) * sunk, depth * ours * sunk, clamp(covered(d, f) * (0.45 + 0.7 * f.y) * mix(0.6, 1.0, smoothstep(0.0, 0.3, share)), 0.0, 1.0) * sunk, streak * thin * sunk, lean * sunk, white * sunk);
}
// The same shore from the side of the sea: its last metre and a half. Slope across,
// how much light is left it, and froth.
fn shore(p: vec3f, px: f32) -> vec3f {
  let off = abs(p.y) - waterline(p.x, p.z); if (off > 1.6 || p.x < -5.0 || p.x > STEM_ || off < -0.3) { return vec3f(0.0, 1.0, 0.0); }
  let u = drifted(p.x); let hand = select(0.0, 1.0, p.y > 0.0); let t = F.wash.y; let end = 1.0 - smoothstep(0.9, 1.6, off); let o = max(off, 0.0);
  let push = grain(u, 97.0, hand * 5.0 + 20.0) * 9.0; let fine = 1.0 - smoothstep(0.08, 0.3, px); let k = min(F.wash.w, 0.12) * 1.3;
  let slope = k * (sin(o * 11.0 - t * 5.2 + push) + 0.6 * sin(o * 23.0 - t * 8.0 + push * 2.3)) * exp(-o / 0.55) * end * fine;
  let bits = grain(u, 131.0, hand * 3.0 + 40.0) * 0.6 + grain(u, 449.0, hand * 3.0 + 44.0) * 0.4; let much = (0.10 - 0.06 * F.kept.y) * smoothstep(0.30, 0.75, bits) * (1.0 - smoothstep(0.0, 0.1, F.wash.z));
  let d = clamp(much * 1.5 * exp(-o / 0.10), 0.0, 1.0); var foam = 0.0; if (d > 0.0) { let f = froth(u, o + hand * 50.0, px); foam = covered(d, f) * (0.72 + 0.4 * f.y); }
  return vec3f(slope * select(-1.0, 1.0, p.y > 0.0), 1.0 - 0.5 * exp(-o / 0.22) * end, clamp(foam, 0.0, 1.0));
}
const STEM_ = 258.5;

fn shut(indoors: u32, baked: vec3f) -> u32 { return select(indoors, 1u, dot(baked, vec3f(0.333)) < UNLIT); }

fn shade(f: VOut, front: bool) -> Shade {
  let m = materials[f.mat];
  let v = normalize(F.eye.xyz - f.p);
  let gn = normalize(f.n) * select(-1.0, 1.0, front);
  let uv = vec2f(f.uv.x, -f.uv.y) / m.size;
  var tex = textureSample(colours, smp, uv, i32(m.layer));
  var nt = textureSample(normals, smp, uv, i32(m.layer));
  let ux = dpdx(uv); let uy = dpdy(uv);
  if (m.layer > 999.5) {
    tex = textureSampleGrad(bigColours, smp, uv, i32(m.layer) - 1000, ux, uy);
    nt = textureSampleGrad(bigNormals, smp, uv, i32(m.layer) - 1000, ux, uy);
  }
  let minLod = floor(m.maps / 256.0);
  if (minLod > 0.5) {
    if (m.layer > 999.5) {
      tex = textureSampleLevel(bigColours, smp, uv, i32(m.layer) - 1000, minLod);
      nt = textureSampleLevel(bigNormals, smp, uv, i32(m.layer) - 1000, minLod);
    } else {
      tex = textureSampleLevel(colours, smp, uv, i32(m.layer), minLod);
      nt = textureSampleLevel(normals, smp, uv, i32(m.layer), minLod);
    }
  }
  // 1: drawn sheet, 2: silk, 3: both. No silk is metal: there the number for
  // metal says how the threads run, 0 up the cloth, 1 across it.
  let maps = fract(m.maps * 0.5) > 0.25; let silk = SILK && fract(m.maps * 0.25) > 0.4; let thread = select(m.metal, nt.a, maps);
  let metal = select(thread, 0.0, silk); let hollow = select(1.0, nt.b, maps);
  // Direction frame from how position and mapping change across the screen.
  let dp1 = dpdx(f.p); let dp2 = dpdy(f.p); let du1 = dpdx(f.uv); let du2 = dpdy(f.uv);
  // dpdy runs down the screen here: the other way round, all relief is sunk (#1443).
  let c1 = cross(gn, dp2); let c2 = cross(dp1, gn);
  let T = c1 * du1.x + c2 * du2.x; let B = c1 * du1.y + c2 * du2.y;
  let k = inverseSqrt(max(max(dot(T, T), dot(B, B)), 1e-20));
  // A drawn sheet holds true slopes, so a door mapped 0 to 1 both ways keeps
  // the same relief across and up.
  let kt = select(k, inverseSqrt(max(dot(T, T), 1e-20)), maps); let kb = select(k, inverseSqrt(max(dot(B, B), 1e-20)), maps);
  var ts = nt.xyz * 2.0 - 1.0;
  if (maps) { ts.z = sqrt(max(1.0 - dot(ts.xy, ts.xy), 0.0)); }
  ts = vec3f(ts.xy * m.bump, ts.z);
  var n = normalize(T * kt * ts.x + B * kb * ts.y + gn * max(ts.z, 0.05));
  if (m.kind > 0.5 || m.bump < 0.01) { n = gn; }

  // Wear, on plain stuffs of the store: `glow` says how much, layer 0 holds the
  // shared masks, each with mean one half: smears of hands, fine scratches,
  // specks, stain. So wear moves about and changes nothing on the whole.
  var worn = vec4f(0.0); var coat = m.coat;
  if (m.kind < 0.5 && m.glow > 0.0) {
    let wu = vec2f(f.uv.x, -f.uv.y); let wx = ux * m.size; let wy = uy * m.size;
    let near = textureSampleGrad(colours, smp, wu / 0.8, 0, wx / 0.8, wy / 0.8) - 0.5;
    let wide = textureSampleGrad(colours, smp, wu.yx / 3.7 + 0.31, 0, wx.yx / 3.7, wy.yx / 3.7).a; // where it is worn, where not
    worn = near * m.glow * (0.5 + wide);
    tex = vec4f(tex.rgb * max(vec3f(0.1), 1.0 + (0.45 * worn.a + 0.30 * worn.g) * mix(1.0, 1.5, metal) * vec3f(0.92, 1.0, 1.12) - 0.7 * worn.b), tex.a * (1.0 + 0.55 * worn.r + 0.5 * worn.g + 0.4 * worn.b));
    coat *= clamp(1.0 - 1.1 * worn.r - 0.8 * worn.b, 0.0, 1.3);
  }

  var albedo = m.tint * tex.rgb;
  let dndx = dpdx(n); let dndy = dpdy(n);
  let spread = min(0.18, 0.5 * (dot(dndx, dndx) + dot(dndy, dndy)));
  var rough = clamp(sqrt(pow(m.rough * tex.a * 2.0, 2.0) + spread), 0.05, 1.0);
  // Wet: water fills the skin of the paint, which grows darker and as smooth as glass.
  var D = DRY;
  if (f.indoors == 0u && m.kind < 0.5) {
    D = damp(f.p, max(length(dp1), length(dp2)));
    if (D.wet > 0.0) {
      n = normalize(mix(n, gn, 0.45 * D.wet) - vec3f(D.slope.x, 0.0, D.slope.y) * D.wet);
      albedo *= mix(1.0, 0.60, D.wet * (1.0 - metal)); rough = mix(rough, clamp(sqrt(0.0144 + spread), 0.05, 1.0), D.wet);
    }
  }
  let nv = max(dot(n, v), 0.02);
  // A strip narrower than a pixel or two, seen edge on, would mirror the bright
  // room like a pane: white dashes along every moulding. What it truly mirrors
  // is the wood beside it, and its edges are round: no gain at flat angles.
  var hair = 0.0;
  if (f.thin > 0.0) { hair = f.thin * (1.0 - smoothstep(1.0, 3.0, (1.0 - f.thin) * 0.02 * nv / max(min(length(dp1), length(dp2)), 1e-5))); }
  // Pile, cloth and lime have no skin to mirror with. At flat angles one looks at
  // the ends of the threads, not along a surface, and no speck of it is smooth:
  // carpets lay wet before every porthole.
  let nap = smoothstep(0.86, 0.92, m.rough) * (1.0 - metal) * (1.0 - min(coat, 1.0));
  let ev = mix(nv, max(nv, 0.6), max(hair, nap)); let soft = max(0.5 * hair, 0.9 * nap); rough = max(rough, soft);
  var day = f.day * F.sunColor.w; var lit = f.lamp * F.sun.w;
  // At the rim of a strip thinner than a pixel light is carried on beyond the
  // last vertex and may fall under nothing: black dashes beside bright edges.
  day = max(day, vec3f(0.0)); lit = max(lit, vec3f(0.0));
  if (F.hands[0].lo.w > 0.5) { lit += byHand(f.p, n); }
  // No lamp shines on the outside of her bottom. The bake lets some through to the draught figures and the
  // screws, which then shine by night where she is cut open. (Decks that have gone under keep their lamps.)
  // Nor does she mirror the sky down there while the sea stands over it.
  var deepUnder = 0.0; if (f.p.z < 10.4 && f.indoors == 0u && abs(f.p.y) > waterline(f.p.x, f.p.z) - 0.15) { lit *= smoothstep(10.2, 10.4, f.p.z); deepUnder = smoothstep(0.8, 1.6, seaAt(f.p.xy) - f.p.z); }
  let f0 = mix(vec3f(0.04), albedo, metal);
  // How much of its surroundings a hollow still mirrors, after Lagarde.
  let deep = select(1.0, clamp(pow(nv + hollow, exp2(-16.0 * rough - 1.0)) - 1.0 + hollow, 0.0, 1.0), maps);

  let indoors = shut(f.indoors, f.day) > 0u;

  if (m.kind > 4.5) { // side light from within: the sea and sky beyond it
    let d = -v;
    if (!front) { return Shade(vec3f(0.01), 1.0); }
    var c = sky(d, true);
    if (d.z < 0.0) {
      let t = clamp((f.p.z - seaAt(f.p.xy)) / max(-d.z, 1e-3), 0.0, 900.0); let q = f.p.xy + d.xy * t;
      let nv2 = max(-d.z, 0.02); let fr = 0.02 + 0.98 * pow(1.0 - nv2, 5.0);
      c = mix(F.sea.rgb, F.horizon.rgb * 0.8, clamp(fr + 0.10 * fbm(q * 1.2), 0.0, 0.9)) * F.sunColor.w;
    }
    if (f.p.z < seaAt(f.p.xy) + 0.1) { c = F.sea.rgb * F.sunColor.w * 0.5 + vec3f(0.004, 0.009, 0.008) * F.sun.w; }
    return Shade(c * m.tint, 1.0);
  }
  if (m.kind > 3.5) { // side light from the sea: dark glass, lit from within by night
    // Both faces of a pane mirror, 8 % looked at straight, so it mirrors sky and sea as a
    // window does: the lights in the black of Stuart's print are a little paler than the
    // plate, not darker (#2488 was read from hulls without glass). But it is no light by
    // itself: of the day that falls on it the room gives back `tint`, .02 (a port of .07
    // m2 in a cabin of 40 m2 gives its walls .003 of what stands outside), and it lies
    // in a hole, whose wall hides from it a part of what it would mirror.
    let r = reflect(-v, n); let face = 0.0426 + 0.9574 * pow(1.0 - nv, 5.0); let share = 2.0 * face / (1.0 + face);
    let glow = vec3f(1.0, 0.70, 0.38) * F.sun.w * 0.22 * (0.4 + 0.6 * nv) * (1.0 - 0.88 * clamp(F.sunColor.w, 0.0, 1.0));
    let own = m.tint * day * 0.3 + glow * (0.5 + 4.0 * F.extra.x); let sees = sky(r, false) * share; // never the picture of the room behind it
    if (m.coat == 0.0) { return Shade(own + sees, 1.0); }
    // `coat` is how deep the glass lies in its hole. Above 0 the plating is not cut and the
    // glass lies on the skin: from the side the near edge of the hole hides part of it, a
    // black crescent (st0406, Titanic). Below 0 it lies there truly, and only the
    // mirrored look has still to be cut by the hole on its way out.
    let span = 2.0 * sqrt(abs(du1.x * du2.y - du2.x * du1.y) / max(length(cross(dp1, dp2)), 1e-12)); // rings of the hole to the metre
    let aside = vec2f(dot(v, T) * k, dot(v, B) * k) / max(dot(gn, v), 0.1) * abs(m.coat) * span;
    let q = (f.uv - 0.5) * 2.0 - select(vec2f(0.0), aside, m.coat > 0.0); let soften = max(0.5 * span * max(length(dp1), length(dp2)), 0.02);
    // What the hole hides of sky and sea it shows of its own wall instead, white in white plating: `glow`.
    // `jamb`: that wall in the light of the sky, and of the sun where it faces it.
    let cut = smoothstep(1.0 - soften, 1.0 + soften, length(q - aside)); var jamb = m.glow * day;
    if (m.glow > 0.0 && cut > 0.0) {
      let on = dot(normalize(dot(r, gn) * gn - r + gn * 1e-4), F.sun.xyz);
      if (on > 0.0) { jamb += m.glow * F.sunColor.rgb * F.sunColor.w * on * sunlit(f.p + gn * 0.07, gn, f.clip.xy, false); }
    }
    let pane = own + mix(sees, jamb * share, cut);
    return Shade(mix(pane, vec3f(0.0) + day * 0.02, smoothstep(1.0 - soften, 1.0 + soften, length(q)) * step(0.0, m.coat)), 1.0);
  }
  if (m.kind > 2.5) { // lamp
    if (m.glow < 0.0) {
      // Burning coal (#1462), kind `coal`: the alpha of its drawn normals is heat,
      // times -glow. 1 is white, .75 bright, .5 red, .25 dull: the four fires of
      // the store. The lamp at a furnace door stands for this fire, so its light
      // on the crust would count twice: a quarter is left.
      let bed = normalize(T * kt * ts.x + B * kb * ts.y + gn * max(ts.z, 0.05)); let h = nt.a * min(1.0, -m.glow) * stir(f.p) * select(1.0, 0.0, F.bow.w > 0.0 && f.p.x > F.bow.w); // bow.w: renderer.drowned
      return Shade(albedo * hollow * (0.4 + 0.6 * dot(bed, gn)) * (day + lit) * 0.25 + vec3f(0.80 * pow(h, 3.4), 0.233 * pow(h, 4.6), 0.014 * pow(h, 9.2)) * F.sun.w * F.lampTint.w * 4.5, 1.0);
    }
    if (m.glow > 0.0 && maps) {
      // A shade of drawn cloth (#2073): plain cloth by day, lit through by night. The
      // alpha of its drawn normals is how much comes through, high beside the bulb.
      let cloth = m.tint * tex.rgb;
      return Shade(cloth * (day + lit) * hollow + cloth * vec3f(1.0, 0.80, 0.54) * nt.a * 5.4 * F.sun.w * F.lampTint.w, 1.0);
    }
    // By day a silk or pleated shade is white cloth, whatever the hue of its light:
    // H1728 has it far above the wall about it (#2088). Daylight comes through as well.
    if (m.glow > 0.0) { day *= vec3f(0.86, 0.84, 0.78) * 1.15 / (0.5 * m.tint); }
    if (m.glow > 0.0 && F.more.x > 0.0) {
      // Silk or pleats: the cloth is lit through. Where one looks straight at
      // it the bulb stands behind and it pales, at the sides it keeps its hue.
      let own = m.tint / max(m.tint.r, 1e-3); let core = pow(nv, 5.0);
      let c = own * own * (1.0 - core) + mix(own, vec3f(1.0, 0.86, 0.6), 0.45) * core * 3.2;
      return Shade(mix(m.tint * (0.35 * (day + lit) + F.sun.w * F.lampTint.w * (2.2 + 3.2 * nv * nv)), m.tint.r * (c * F.sun.w * F.lampTint.w * 0.75 + own * 0.5 * (day + lit)), m.glow * F.more.x), 1.0);
    }
    return Shade(m.tint * (0.35 * (day + lit) + F.sun.w * F.lampTint.w * (2.2 + 3.2 * nv * nv)), 1.0);
  }
  if (m.kind > 1.5) { // figured glass
    let r = reflect(-v, n); let share = envShare(vec3f(0.04), 0.12, nv);
    // Its daylight was worked out for its weather side, its lamps for the room's.
    let behind = select(day * 1.15 + lit * 0.24, day * 0.30 + lit * 0.2, front);
    let glow = m.glow * vec3f(1.0, 0.86, 0.62) * (1.5 * F.sun.w * F.lampTint.w + 0.06 * min(F.sunColor.w, 3.0 * dot(day, vec3f(0.333))) /* no more than falls on it: a lamp glass in an inner room has none */);
    return Shade(tex.rgb * (behind * (1.0 - m.glow) + glow) + around(f.p, r, 0.15, indoors, day + lit) * share * 0.6, 1.0);
  }
  if (m.kind > 0.5) { // clear glass
    let r = reflect(-v, n);
    let share = clamp(envShare(vec3f(0.045), 0.04, nv).g * 1.6, 0.0, 1.0);
    // A pane mirrors the sky on its weather side whichever part it belongs to.
    // A tumbler in an inner room does not: there no daylight falls on it, and an
    // eighth of the sky shone like a lamp to an eye used to the dark.
    let falls = dot(day, vec3f(0.333)) / max(0.30 * F.sunColor.w, 1e-3); let within = indoors && falls < 0.06;
    let open = select(clamp(falls, 0.12, 1.0), 1.0, within);
    return Shade(around(f.p, r, 0.04, within, day + lit) * share * open, share + 0.05);
  }

  var sunNow = 0.0;
  if (dot(gn, F.sun.xyz) > 0.0 && f.day.x > -0.5) { sunNow = sunlit(f.p, gn, f.clip.xy, indoors) * smoothstep(0.3 * UNLIT, UNLIT, dot(f.day, vec3f(0.333))) * smokeShade(f.p) * (1.0 - deepUnder * smoothstep(0.5, 1.0, F.extra.z)); } // starlight does not reach her screws
  // What sun a rivet head catches the plate behind it lacks. Without that shade a
  // strip of rivets had up to a sixth more light than its plate (crew/look/strips.mjs).
  // Alpha of the sheet is the height of the heads; no further than to half the next.
  if (fract(m.maps * 0.125) > 0.49 && sunNow > 0.0) {
    let up3 = dot(F.sun.xyz, gn); let along = vec2f(dot(F.sun.xyz, T * kt), dot(F.sun.xyz, B * kb)); let flat2 = max(length(along), 1e-3);
    let way = vec2f(along.x, -along.y) / (flat2 * m.size); var hid = 0.0;
    for (var i = 1; i <= 6; i++) {
      let s = 0.01 * f32(i); // metres over the plate
      hid = max(hid, HEAD * (textureSampleGrad(normals, smp, uv + way * s, i32(m.layer), ux, uy).a - nt.a) - s * up3 / flat2);
    }
    sunNow *= 1.0 - smoothstep(0.0, 0.003, hid);
  }
  let sunCol = F.sunColor.rgb * F.sunColor.w;
  // Hollows lose soft light only, not the sun. On drawn sheets the light of
  // lamps waits until the lamps are gone through, below.
  var satin = vec3f(0.0); var up = vec3f(0.0); var over = vec3f(0.0); // share of the light the threads mirror, and both their directions
  if (silk) {
    let lie = clamp(1.2 - m.rough * tex.a * 2.0, 0.0, 0.8); satin = (albedo + 0.03) * lie; albedo *= 1.0 - lie;
    up = normalize(B * kb - n * dot(B * kb, n) + 1e-6); over = normalize(T * kt - n * dot(T * kt, n) + 1e-6);
  }
  var c = albedo * (1.0 - metal) * (select(day + lit, day, maps) * hollow + sunCol * max(dot(n, F.sun.xyz), 0.0) * sunNow);
  // Bumps catch the soft light too, or relief dies in the shade.
  let lift = 1.0 + 0.55 * clamp(dot(n - gn, normalize(vec3f(0.25, -0.2, 0.9))), -0.8, 0.8);
  c *= lift;
  // What has no skin does not glint in the sun either: `under`, below, says it of the sky. The
  // black gap under the edge of a plate stood as a brown line, 3 parts in 5 of it this glint.
  c += ggx(n, v, F.sun.xyz, max(rough, 0.12), f0) * PI * sunCol * sunNow * (1.0 - 0.85 * nap);

  // Surroundings mirrored, dimmed where little light arrives.
  let have = dot(day + lit, vec3f(0.333));
  let r = reflect(-v, n);
  let mirrored = indoors || (F.sea.w > 0.5 && all(f.p > F.boxLo.xyz) && all(f.p < F.boxHi.xyz));
  let least = 0.03 * smoothstep(UNLIT, 10.0 * UNLIT, dot(f.day, vec3f(0.333))); // runs out before `shut` takes over: no edge
  let open = select(clamp(have / (0.36 * F.sunColor.w + 1e-3), least, 1.0), 1.0, mirrored);
  // Under a polish the wood has hardly a surface of its own: varnish bends light
  // nearly as wood does. Both in full made dark woods milky (crew/look/shine.mjs).
  // What the threads of a pile throw back is in its colour already.
  let under = (1.0 - min(coat, 1.0) * (1.0 - metal)) * (1.0 - 0.85 * nap); // in every picture, by the lead's word (#1343)
  // Where a carving turns far within a pixel, one ray meets the window and the
  // next the wall beside it: white flakes on dull wood, which no blur of the
  // room's picture softens (#1567). A dull thing gathers a wide cone: four looks.
  // Goods in a hold are marked dull: what they mirror is a hundredth of their light, and it
  // cost half as much as the wall of a room. They take one look, and of the lamps
  // only the baked light, below: to ask each lamp anew took as long again (.5 ms in the mail room).
  let plain = (m.maps - floor(m.maps / 256.0) * 256.0) > 7.5;
  var about = vec3f(0.0); let turns = select(max(smoothstep(0.002, 0.02, spread), select(0.0, smoothstep(0.05, 0.2, distance(n, gn)), maps)) * smoothstep(0.2, 0.35, rough) * under, 0.0, plain);
  dull = m.rough; facing = gn;
  if (turns < 0.99) { about = around(f.p, r, rough, indoors, day + lit); }
  if (turns > 0.01) {
    let a = normalize(cross(r, select(vec3f(0.0, 0.0, 1.0), vec3f(1.0, 0.0, 0.0), abs(r.z) > 0.9))) * min(2.6 * rough * rough, 0.65); let b = cross(r, a);
    var s = vec3f(0.0); for (var j = 0; j < 4; j++) { let i = vec2f(f32(j & 1), f32(j >> 1)) * 2.0 - 1.0; s += around(f.p, normalize(r + a * i.x + b * i.y), max(rough, 0.7), indoors, day + lit); }
    about = mix(about, s * 0.25, turns);
  }
  // Seen from above, a wet plate mirrors the water at its foot: dark sea, and the white that runs along her.
  if (D.wet > 0.0 && r.z < 0.0) {
    let far = min(max(f.p.z - seaAt(f.p.xy), 0.0) / max(-r.z, 0.05), 40.0); let q = f.p.xy + r.xy * far; let raft = smoothstep(0.35, 0.7, grain(drifted(q.x), 223.0, q.y) * 0.6 + grain(drifted(q.x), 892.0, q.y * 4.0) * 0.4);
    // At a flat angle that sea is itself a mirror of the sky.
    let foot = mix(mix(F.sea.rgb * F.sunColor.w, sky(vec3f(r.xy, -r.z), false), clamp(0.02 + 0.98 * pow(1.0 + r.z, 5.0), 0.0, 0.8)), 0.75 * (day + lit + sunCol * max(F.sun.z, 0.0) * sunNow), D.white * raft * exp(-far * abs(r.y) / 7.0)); about = mix(about, foot, D.wet * smoothstep(0.0, 0.12, -r.z));
  }
  // What comes to a spot is the sum of all it sees, each by the cosine of its slope. So a wide
  // cone of it cannot be brighter on the mean than all that comes, over the part the cone has in
  // that sum: sine squared of its half angle by the cosine; lying on the surface, half a cone,
  // .21 of the angle. The picture of a room, taken at another place, does not know that. This is
  // the most that can be, and only a stop: comesFrom(), above, finds what is likely.
  // What is smooth has a narrow cone and stays as it was.
  if (mirrored) {
    let wide = min(2.6 * rough * rough, 0.65); let part = wide * wide / (1.0 + wide * wide) * max(dot(r, gn), 0.21 * wide);
    about *= min(1.0, have / max(part * dot(about, vec3f(0.333)), 1e-9));
  }
  if (deepUnder > 0.0) { about = mix(about, F.sea.rgb * F.sunColor.w, deepUnder); }
  c += about * envShare(f0, rough, ev) * open * deep * mix(1.0, 0.75, rough) * under;
  if (silk) {
    c += satin * hollow * open * silkSeen(f.p, v, normalize(n + gn), up, over, thread, indoors, day + lit);
  }
  if (m.coat > 0.01) {
    // French polish fills the grain and lies nearly flat over it.
    let cn = normalize(mix(n, gn, 0.9)); let cv = mix(max(dot(cn, v), 0.02), max(dot(cn, v), 0.6), hair);
    // A glaze or a full French polish (a coat of .6) fills what it lies on and is nearly a
    // mirror. A thin one, brushed varnish on open oak or the gloss of paint, sinks into the
    // pores: its face keeps a part of what is below. In the photographs oak shows a window
    // as a soft patch with two or three blurred bars that can just be counted (H1578), one
    // broad light without any shape in the next (H1579, RMG 20500); ours showed every bar.
    // Varnish on wood follows its grain and the brush, however full: half the roughness of the wood
    // (.19 for mahogany). At .12 an open door showed the telegraph of the wheelhouse like a pane (note 98).
    let film = mix(mix(0.6 * m.rough, max(0.12, 0.5 * m.rough), smoothstep(0.42, 0.62, m.coat)), 0.12, D.wet);
    let cr = max(clamp(sqrt(max(film * film, 0.0144) + spread), 0.12, 1.0), soft);
    dull = 0.0; let cd = reflect(-v, cn); var seen = around(f.p, cd, cr, indoors, day + lit);
    let share = envShare(vec3f(0.04), cr, cv) * coat * open * deep;
    // Only where it shows: varnish mirrors little to one who looks straight at
    // it, and on white paint what it mirrors drowns in the white.
    let least = 0.03 + 0.09 * dot(albedo, vec3f(0.3, 0.6, 0.1));
    // Nor on thin varnish: four looks at the last frame do not blur as wide as it does, and
    // the steps of the great stair lay as white lines in the panel under the clock.
    let worth = smoothstep(least, least * 1.6, share.g) * (1.0 - smoothstep(5.0, 7.0, distance(f.p, F.eye.xyz))) * (1.0 - smoothstep(0.17, 0.25, cr));
    if (worth > 0.0) { let l = lastSeen(f.p + gn * 0.01, cd, v, cr); seen = mix(seen, l.rgb, l.a * worth); }
    c += seen * share;
    c += ggx(cn, v, F.sun.xyz, cr, vec3f(0.04)) * PI * sunCol * sunNow * coat;
  }
  // Highlights from the lamps themselves.
  let near = lampsAt(f.p); var level = vec3f(0.0); var bent = vec3f(0.0); // plain light of these lamps on the wall, and on its relief
  for (var i = 0u; i < select(near.y, 0u, plain); i++) {
    let k = lampGrid[near.x + i]; let L = lamps[k & 32767u]; let d = L.p.xyz - f.p; let d2 = dot(d, d); let left = 1.0 - d2 * L.p.w;
    if (left <= 0.0 || (!silk && max(dot(n, d), dot(gn, d)) <= 0.0)) { continue; }
    var open = 1.0; if (k < 32768u) { open = sees(k, gn * 0.08 - d); if (open <= 0.0) { continue; } }
    let l = d * inverseSqrt(d2); let fall = open * left / max(d2, 0.05);
    let lc = L.color.rgb * F.lampTint.rgb * F.sun.w * fall * clamp(have * 6.0, 0.0, 1.0);
    c += ggx(n, v, l, max(rough, 0.16), f0) * lc * (1.0 + F.extra.w) * under;
    if (m.coat > 0.01) { c += ggx(normalize(mix(n, gn, 0.7)), v, l, max(0.17, soft), vec3f(0.04)) * lc * coat; }
    if (silk) { c += satin * lc * mix(silkGlint(v, n, up, l), silkGlint(v, n, over, l), thread); }
    if (maps) {
      let g = dot(gn, l); let w = L.color.rgb * F.lampTint.rgb * F.sun.w * fall * smoothstep(0.0, 0.12, g);
      level += w * max(g, 0.0); bent += w * max(dot(n, l), 0.0);
    }
  }
  if (maps) {
    // The baked light of lamps holds what comes straight from them and what
    // comes back from the room. The straight part, never more than was baked,
    // falls on the relief from where the lamps are; the rest is soft.
    let straight = min(level, lit);
    c += albedo * (1.0 - metal) * ((lit - straight) * hollow * lift + bent * straight / max(level, vec3f(1e-5)));
  }
  if (D.water > 0.0 || D.foam > 0.0) {
    let falls = day + lit + sunCol * max(dot(n, F.sun.xyz), 0.0) * sunNow; // stirred water is full of air and pale green, as in wake.wgsl
    // One looks through it at the wet paint: water takes red first, and gives back its own colour as it grows deeper.
    let through = exp(-D.water / max(nv, 0.3) * vec3f(5.0, 3.0, 2.8) * (0.35 + 0.65 * F.wash.z));
    c = c * through + mix(F.sea.rgb * F.sunColor.w, falls * vec3f(0.135, 0.245, 0.255), 0.25 * sqrt(F.wash.z)) * (1.0 - through);
    c = mix(c, 0.75 * falls * mix(1.0, 0.5, smoothstep(0.5, 1.0, F.extra.z)), D.foam); // by starlight as faint as the foam of the sea
  }
  return Shade(c, 1.0);
}

// Haze takes blue first: pure air scatters by the fourth power of the wave (1.16e-5 to
// the metre in green light at sea level, .47 and 2.24 times that in our red and blue),
// salt and smoke nearly alike. How much there is: HAZE in ship/daylight.mjs.
fn hazed(c: vec3f, p: vec3f) -> vec3f {
  let pure = min(F.zenith.w, 1.16e-5);
  let k = 1.0 - exp(-distance(p, F.eye.xyz) * (pure * vec3f(0.47, 1.0, 2.24) + (F.zenith.w - pure) * vec3f(0.93, 1.0, 1.10)));
  return mix(c, farOff(p - F.eye.xyz) * F.sunColor.w, k);
}
// Mist is lit by the sky and hangs out of doors. Half floats end at 65504: by day
// a glint seen from an inner room would pass that and spread as a black square.
fn misted(c: vec3f, p: vec3f, indoors: u32) -> vec3f { return min(select(hazed(c, p), c, indoors > 0u), vec3f(60000.0)); }
// The plates of her side are one sheet, with one light: that of the sea and the sky. Whoever saw
// them from within, through a slit in a floor or under the sill of a watertight door, saw a strip
// of noon in the dark. Their back has no light at all. Up to z 21.5, as far as the table of her
// breadths goes; above that she flares, and there are bulwarks, which do stand in the light.
fn shellHolds(p: vec3f) -> bool { return p.z > 0.0 && p.z < 21.5 && abs(p.y) < waterline(p.x, p.z) + 0.05; }
// The edge of a plate, where one laps over the next, looks up or down: a step along it leads nowhere, and 18 mm of
// noon stood along every landing. And at the stem she is less than .2 broad: a step inward came out on
// the other side, and the plates at the very tip of the bow stayed lit from behind (note 173). So what lies on the
// skin itself, within .07 of the table, has no light at its back either, unless it looks inward.
fn onSkin(p: vec3f, n: vec3f) -> bool { return p.z > 0.0 && abs(abs(p.y) - waterline(p.x, p.z) - 0.05) < 0.07 && n.y * sign(p.y) > -0.5; }
fn backOfShell(g: VOut, front: bool) -> VOut {
  var f = g; if (front || f.indoors > 0u) { return f; }
  let n = 0.2 * normalize(f.n); if (((shellHolds(f.p - n) && !shellHolds(f.p + 3.0 * n)) /* .6 out: at her flat bottom .2 is still within the coarse table */ || onSkin(f.p, 5.0 * n)) && f.p.z < 21.3) { f.indoors = 1u; f.day = vec3f(-1.0); f.lamp = vec3f(0.0); } return f;
}
@fragment fn fs(g: VOut, @builtin(front_facing) front: bool) -> @location(0) vec4f {
  let f = backOfShell(g, front); let s = shade(f, front);
  return vec4f(misted(s.rgb, f.p, shut(f.indoors, f.day)), 1.0);
}
@fragment fn fsGlass(f: VOut, @builtin(front_facing) front: bool) -> @location(0) vec4f {
  let s = shade(f, front);
  return vec4f(min(s.rgb, vec3f(60000.0)), s.a);
}

struct Full { @builtin(position) clip: vec4f, @location(0) ndc: vec2f };
@vertex fn vsFull(@builtin(vertex_index) i: u32) -> Full {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0;
  return Full(vec4f(p, 1.0, 1.0), p);
}
fn gerst(p: vec2f, t: f32) -> vec2f {
  var g = vec2f(0.0);
  for (var i = 0; i < 7; i++) {
    let a = f32(i) * 2.4 + 0.6; let d = vec2f(cos(a), sin(a)); let k = 0.35 * pow(1.55, f32(i));
    g += d * cos(dot(p, d) * k + t * sqrt(9.8 * k)) * 0.052;
  }
  return g;
}
struct SkyOut { @location(0) c: vec4f, @builtin(frag_depth) z: f32 };
// Half the width of the hull at the waterline: the sea stops at the plating.
// A table from 10 m aft: every metre along, every half metre up to 34 m.
fn waterline(x: f32, z: f32) -> f32 {
  let v = x + 10.0; let n = i32(arrayLength(&hullLine)) / 69 - 1; if (v < 0.0 || v >= f32(n)) { return 0.0; }
  let k = clamp(z * 2.0, 0.0, 67.99); let i = i32(v); let j = i32(k); let a = j * (n + 1) + i; let b = a + n + 1;
  let low = mix(hullLine[a], hullLine[a + 1], v - f32(i)); let high = mix(hullLine[b], hullLine[b + 1], v - f32(i)); return mix(low, high, k - f32(j)) - 0.05;
}
// How far along a look the sea is met; less than nothing if it is not.
fn toSea(d: vec3f) -> f32 {
  let up = vec3f(-F.pose.y, -F.pose.z, 1.0); let over = F.eye.z - seaAt(F.eye.xy); let down = dot(d, up);
  if (over <= 0.0 || down > -0.0004) { return -1.0; } return -over / down;
}
@fragment fn fsSky(f: Full) -> SkyOut {
  if (F.more.z > 0.5) { return SkyOut(vec4f(0.0), 0.0); } // a picture of her side: ship, and else nothing
  let q = F.invProj * vec4f(f.ndc, 0.5, 1.0);
  let d = normalize(q.xyz / q.w - F.eye.xyz); let t = toSea(d);
  var z = 0.0;
  if (t > 0.0) {
    let p = F.eye.xyz + d * t;
    if (abs(p.y) > waterline(p.x, p.z)) { let c = F.viewProj * vec4f(p, 1.0); z = select(clamp(c.z / c.w, 0.0, 1.0), 0.0, c.z > c.w); }
  }
  return SkyOut(min(skySea(f), vec4f(60000.0)), z);
}
// Stars on a clear night. `wide` is the width of a pixel in the same measure.
fn stars(d: vec3f, wide: f32) -> vec3f {
  // The real ones, where they stood: only the four cells nearest are looked through.
  let e = F.bow.xyz * d.x + F.port.xyz * d.y + F.top.xyz * d.z; var c = vec3f(0.0); if (e.z < -0.8 || d.z < -0.02) { return c; } // the sea's edge lies a little under the level, and hides the rest itself
  let cells = i32(starMap[0]); let q = (e.xy / (1.0 + e.z) / starMap[1] * 0.5 + 0.5) * starMap[0] - 0.5; let k = vec2i(floor(q)); let w = max(wide * 0.62, 0.00045);
  for (var i = 0; i < 4; i++) {
    let at = k + vec2i(i & 1, i >> 1); if (any(at < vec2i(0)) || any(at >= vec2i(cells))) { continue; }
    let n = 2 + at.y * cells + at.x; let end = i32(starMap[n + 1]);
    for (var s = i32(starMap[n]); s < end; s += 6) {
      let bright = starMap[s + 3]; let far = distance(e, vec3f(starMap[s], starMap[s + 1], starMap[s + 2])) / (w * (1.0 + 0.55 * min(bright, 1.6)));
      if (far < 3.0) { c += mix(vec3f(0.74, 0.86, 1.0), vec3f(1.0, 0.78, 0.52), starMap[s + 4]) * exp(-far * far) * bright; }
    }
  }
  // They were seen to shine down to the sea and be cut in two by it, so clear was the air
  // (Beesley, Lightoller). Low down one looks through more of it: 38 times as much at the
  // horizon (Kasten and Young 1989), each taking .11 of a magnitude, as pure dry air at the
  // sea's level does. Drawn nearer together than the stars are in stars.ts, by .2 and not .29:
  // the film's choice, for witnesses speak of the lowest as bright.
  let s = clamp(d.z, -0.004, 1.0); let air = 1.0 / (s + 0.50572 * pow(asin(s) * 57.29578 + 6.07995, -1.6364));
  return c * exp(-0.0507 * (air - 1.0));
}
// The ship herself stands mirrored in the sea: her real side, with every light
// that burns in it. The renderer keeps a picture of each side from far off
// (sides.ts); what is not ship is empty in it. The depth kept with it says how far
// out from the middle line her surface stands there, and so where a mirrored look
// meets her. A rule of widths did that before: it took the funnels for as wide as
// the hull, and they lay 9 m too far along in the sea.
fn sideAt(q: vec3f, port: bool) -> vec2f {
  let at = vec2f((q.x + 10.0) / 290.0, 1.0 - (q.z + 1.5) / 78.91927); return vec2f(select(at.x, 1.0 - at.x, port), at.y);
}
// Whether a place is in her. She is taken to reach as far to the other side.
fn inHer(q: vec3f, port: bool) -> bool {
  let size = vec2f(3072.0, 836.0); let d = textureLoad(sideDepth, vec2i(clamp(sideAt(q, port) * size, vec2f(0.0), size - 1.0)), select(0, 1, port), 0);
  if (d <= 0.0) { return false; }
  let out = 3000.0 - 0.05 / d; let w = select(-q.y, q.y, port); return w <= out && w >= -abs(out) - 0.5;
}
fn shipIn(p: vec3f, r: vec3f, foot: f32) -> vec4f {
  if (F.more.w <= 0.0) { return vec4f(0.0); }
  let s = 1.0 / select(r.xy, vec2f(1e-4), abs(r.xy) < vec2f(1e-4)); let a = (vec2f(-6.0, -14.6) - p.xy) * s; let b = (vec2f(276.0, 14.6) - p.xy) * s;
  let t0 = max(max(min(a.x, b.x), min(a.y, b.y)), 0.0); let t1 = min(min(max(a.x, b.x), max(a.y, b.y)), (77.0 - p.z) / max(r.z, 1e-4));
  if (t1 <= t0) { return vec4f(0.0); }
  let port = r.y < 0.0; var near = t0; var far = -1.0;
  // No `break` here: with one, drawing the near sea (wake.wgsl) hung a GeForce 4070 Ti in some views (fresh/film/hang.mjs).
  for (var i = 0; i <= 32; i++) { let t = mix(t0, t1, f32(i) / 32.0); if (far < 0.0) { if (inHer(p + r * t, port)) { far = t; } else { near = t; } } }
  if (far < 0.0) { return vec4f(0.0); }
  for (var i = 0; i < 6; i++) { let t = (near + far) * 0.5; if (inHer(p + r * t, port)) { far = t; } else { near = t; } }
  let at = sideAt(p + r * far, port);
  // Ripples too small to draw smear a light upright, the more the farther it is.
  let long = far * mix(0.05, 0.02, F.extra.z) + foot; let level = log2(max(max(long * 0.35, foot) / 0.0944, 1.0));
  var c = vec4f(0.0); for (var i = -2; i <= 2; i++) { let k = f32(i); c += textureSampleLevel(sidePicture, roomSmp, at + vec2f(0.0, k * long * 0.5 / 78.91927), select(0, 1, port), level) * (3.0 - abs(k)) / 9.0; }
  return vec4f(c.rgb * F.more.w, clamp(c.a, 0.0, 1.0));
}
// A boat on the sea is mirrored as a plain white hull: the lower half of an egg as
// long, wide and high as she is. works.ts says where they float: row 0 of `swing`,
// z the first of their rows and w how many boats, two rows each.
fn boatIn(p: vec3f, r: vec3f, foot: f32) -> vec4f {
  let first = u32(swing[0].z); let up = upward(); var near = 1e9; var c = vec4f(0.0);
  for (var i = 0u; i < u32(swing[0].w); i++) {
    let a = swing[first + i * 2u]; let b = swing[first + i * 2u + 1u]; let q = p - a.xyz; let aside = vec2f(-b.y, b.x); let size = vec3f(a.w, b.z, b.w * 1.15);
    let o = (vec3f(dot(q.xy, b.xy), dot(q.xy, aside), dot(q, up)) - vec3f(0.0, 0.0, b.w)) / size; let d = vec3f(dot(r.xy, b.xy), dot(r.xy, aside), dot(r, up)) / size;
    let k = dot(d, d); let m = dot(o, d); let free = dot(o, o) - m * m / k; if (m >= 0.0 || free >= 1.0) { continue; }
    let t = (-m - sqrt((1.0 - free) * k)) / k; let h = o + d * t; if (t >= near || h.z > 0.35 * h.x * h.x) { continue; }
    near = t; let n = normalize(h / size); let way = b.xy * n.x + aside * n.y;
    let light = sky(normalize(vec3f(way, 0.3)), false) * 0.36 + F.sunColor.rgb * F.sunColor.w * 0.5 * max(dot(vec3f(way, n.z), F.sun.xyz), 0.0);
    c = vec4f(light, clamp((1.0 - free) * b.z / max(foot * 2.0, 0.03), 0.0, 1.0));
  }
  return c;
}
fn skySea(f: Full) -> vec4f {
  let q = F.invProj * vec4f(f.ndc, 0.5, 1.0);
  let d = normalize(q.xyz / q.w - F.eye.xyz); let wide = length(fwidth(d));
  let t = toSea(d);
  if (t > 0.0) {
    // Cut open (Camera.open), the sea is cut with her: below its face one looks into the deep.
    let face = F.viewProj * vec4f(F.eye.xyz + d * t, 1.0);
    if (face.z > face.w) { let at = F.eye.xyz + d * t * face.z / face.w; let down = max(seaAt(at.xy) - at.z, 0.0); return vec4f(F.sea.rgb * F.sunColor.w * 0.55 * exp(-down * 0.05), 1.0); }
    let p = F.eye.xy + d.xy * t;
    let g = (gerst(p, F.eye.w) + (vec2f(fbm(p * 1.3 + F.eye.w * .2), fbm(p * 1.3 + 40.0)) - 0.5) * 0.12) / (1.0 + t * 0.004) * (1.0 - F.extra.z);
    let edge = shore(vec3f(p, F.eye.z + d.z * t), wide * t);
    let n = normalize(upward() + vec3f(-g - vec2f(0.0, edge.x), 0.0)); let nv = max(dot(n, -d), 0.02);
    let r = reflect(d, n); let fr = 0.02 + 0.98 * pow(1.0 - nv, 5.0);
    let hers = shipIn(vec3f(p, F.eye.z + d.z * t), normalize(vec3f(r.xy, abs(r.z))), wide * t); let boat = boatIn(vec3f(p, F.eye.z + d.z * t), normalize(vec3f(r.xy, abs(r.z))), wide * t); let free = (1.0 - hers.a) * (1.0 - boat.a);
    var c = mix(F.sea.rgb * F.sunColor.w, sky(vec3f(r.xy, abs(r.z)), true) * free + hers.rgb * (1.0 - boat.a) + boat.rgb * boat.a, clamp(fr, 0.0, 0.9));
    // On a sea like glass the stars stand in it too, drawn out by the last of the swell.
    if (F.extra.z > 0.5 && F.skyTint.w > 0.0) { c += stars(upright(normalize(vec3f(r.xy, abs(r.z)))), max(wide * 2.2, 0.0022)) * F.skyTint.w * fr * 0.5 * free; }
    if (edge.y < 1.0 || edge.z > 0.0) { c = mix(c * edge.y, ((F.zenith.rgb + F.horizon.rgb) * 0.4 + F.sunColor.rgb * 0.25) * F.sunColor.w, edge.z); }
    let far = 1.0 - exp(-t * max(F.zenith.w, 0.0006));
    return vec4f(mix(c, farOff(d) * 0.95 * F.sunColor.w, far), 1.0);
  }
  // toSea leaves out the last .0004 above the sea's edge, and sky() is a fifth darker under the level: a dark line, cured as in fsSkyWay.
  let below = dot(d, upward()); if (below < 0.0 && below > -0.002 && F.eye.z > seaAt(F.eye.xy)) { return vec4f(farOff(d) * 0.95 * F.sunColor.w, 1.0); }
  if (F.skyTint.w > 0.0) { return vec4f(sky(d, true) + stars(upright(d), wide) * F.skyTint.w, 1.0); }
  return vec4f(sky(d, true), 1.0);
}
// The ship's lanterns from afar, as spots of a dot and a half: lanterns.ts.
struct LanternOut { @builtin(position) clip: vec4f, @location(0) at: vec2f, @location(1) light: vec3f };
@vertex fn vsLantern(@builtin(vertex_index) i: u32, @location(0) p: vec4f, @location(1) light: vec4f) -> LanternOut {
  let q = vec2f(f32(((i + 1u) / 3u) & 1u), f32((i / 2u) & 1u)) * 2.0 - 1.0; var c = F.viewProj * vec4f(p.xyz, 1.0);
  c = vec4f(c.xy + q * vec2f(p.w, light.w) * c.w, c.zw);
  return LanternOut(c, q * 2.4, light.rgb * F.lampTint.rgb * F.sun.w);
}
@fragment fn fsLantern(f: LanternOut) -> @location(0) vec4f { return vec4f(min(f.light, vec3f(60000.0)) * exp(-dot(f.at, f.at)), 0.0); }
