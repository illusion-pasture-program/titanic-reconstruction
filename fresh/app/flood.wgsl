// The water of the baked night. Follows scene.wgsl, whose lights it borrows.
struct Wet { time: f32, dx: f32, x0: f32, y0: f32, pose: vec4f, count: u32, chunks: u32, ago: vec2f };
struct See { size: vec2f, focal: f32, near: f32, right: vec4f, up: vec4f, ahead: vec4f }; // ahead.w: level over the eye, if it is under
@group(2) @binding(0) var<uniform> P: Wet;
@group(2) @binding(1) var<uniform> S: See;
@group(2) @binding(2) var<storage, read> cells: array<array<u32, 8>>;
@group(2) @binding(3) var<storage, read> sides: array<vec4u>;
@group(2) @binding(4) var<storage, read> state: array<vec4f>;
@group(2) @binding(5) var<storage, read> foam: array<f32>;
@group(2) @binding(6) var<storage, read> list: array<u32>;
@group(2) @binding(7) var behind: texture_2d<f32>;
@group(2) @binding(8) var solid: texture_depth_multisampled_2d;
@group(2) @binding(9) var soft: texture_2d<f32>;
@group(2) @binding(10) var<storage, read> drift: array<vec4f>;

const WET = 0.002; const STEP = 0.1; const NONE = 0xfffffffeu;
const DIR = array<vec2f, 4>(vec2f(-1.0, 0.0), vec2f(1.0, 0.0), vec2f(0.0, -1.0), vec2f(0.0, 1.0));
fn floorOf(c: u32) -> f32 { return bitcast<f32>(cells[c][0]); }
fn middle(c: u32) -> vec2f { let ij = cells[c][2]; return vec2f(P.x0, P.y0) + (vec2f(f32(ij & 0xffffu), f32(ij >> 16u)) + 0.5) * P.dx; }
fn sillOf(c: u32, z: u32) -> f32 { return floorOf(c) + f32((cells[c][4u + z] >> 16u) & 255u) * 0.02; }
// The cell on this side and the edge between. Where two stand there, one over the other (flood.ts), the one whose water is nearer in height.
struct By { n: u32, sill: f32 };
fn by(c: u32, z: u32) -> By {
  let n = sides[c][z]; let r = By(n, sillOf(c, z)); let m = sides[P.count + c][z]; if (m >= NONE || n == NONE || state[m].y < WET) { return r; }
  if (n < NONE && state[n].y > WET && abs(state[n].x - state[c].x) <= abs(state[m].x - state[c].x)) { return r; } return By(m, sillOf(m, z ^ 1u));
}
fn passes(c: u32, z: u32) -> bool {
  let w = by(c, z); let n = w.n; if (n == 0xffffffffu) { return false; } if (n == NONE) { return state[c].x > w.sill; }
  let o = state[n]; return max(state[c].x, select(-99.0, o.x, o.y > WET)) > w.sill + 0.002;
}
// The cell beside this one, if the two share a surface.
fn joined(c: u32, z: u32) -> u32 {
  let w = by(c, z); let n = w.n; if (n >= NONE || !passes(c, z)) { return NONE; }
  // One surface, however steep, as long as the lower side drowns the edge between.
  // Water up to a lower ceiling has no surface: this one ends at that ceiling's edge.
  let o = state[n]; let roof = bitcast<f32>(cells[n][1]); if (o.x > roof - select(0.004, 0.015, state[c].x > roof + STEP)) { return NONE; } let gap = abs(o.x - state[c].x); if (o.y < WET || (gap > STEP && (gap > 1.5 || min(o.x, state[c].x) < w.sill + 0.03))) { return NONE; } return n;
}

struct Top {
  @builtin(position) clip: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) flow: vec2f, @location(3) foam: f32,
  @location(4) at: vec2f, @location(5) @interpolate(flat) walls: vec4u, @location(6) @interpolate(flat) open: f32,
  @location(7) from0: vec4f, @location(8) from1: vec4f, // for each layer: how far off the water here was at its birth, and its speed there
};
// The pattern on the water rides along with it in two layers. Each lives LIFE seconds
// and fades in and out, one while the other is at its strongest.
const LIFE = 1.6666667;
fn phase(i: u32) -> f32 { return fract(F.eye.w / LIFE + f32(i) * 0.5); }
fn weight(i: u32) -> f32 { return 1.0 - abs(2.0 * phase(i) - 1.0); }
// Back along the stream, from cell to cell, to where the water at this corner was `tau`
// seconds ago. One long step with the speed found here is not enough: where the
// flow changes by more than 1 / tau over a metre, as on a stair, the pattern then ran against it.
fn carried(c0: u32, at: vec2f, v0: vec2f, i: u32) -> vec4f {
  // Whole at its birth, and from then on drawn out by the water. It used to be whole in the middle of its life: until then
  // it drew itself together, as water does in a film played backwards.
  let tau = phase(i) * LIFE; if (dot(v0, v0) < 0.0025) { return vec4f(-v0 * tau, v0); }
  let start = middle(c0) + at; var p = start; var c = c0; var v = v0;
  for (var s = 0; s < 20; s++) {
    p -= v * tau * 0.05;
    for (var k = 0; k < 4; k++) {
      let d = (p - middle(c)) / P.dx; let wide = abs(d.x) > abs(d.y); if (max(abs(d.x), abs(d.y)) <= 0.5001) { break; }
      let z = select(select(2u, 3u, d.y > 0.0), select(0u, 1u, d.x > 0.0), wide); let o = joined(c, z);
      if (o == NONE) { p = middle(c) + clamp(d, vec2f(-0.5), vec2f(0.5)) * P.dx; break; } c = o;
    }
    let w = drift[c]; v = select(w.zw, w.xy, i == 0u);
  }
  return vec4f(p - start, v);
}
@vertex fn vsTop(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> Top {
  var o: Top; let c = list[k]; let e = vec2f(f32(i & 1u), f32(i >> 1u)) * 2.0 - 1.0; let zx = u32(e.x > 0.0); let zy = 2u + u32(e.y > 0.0); let me = state[c];
  // The four cells round this corner, as far as they share a surface.
  var a = joined(c, zx); var b = joined(c, zy); var d = NONE; if (a != NONE) { d = joined(a, zy); } if (d == NONE && b != NONE) { d = joined(b, zx); }
  // Reached the long way round as well, or the four would not agree on the height here, and the surface would tear.
  if (d != NONE) { if (a == NONE) { a = joined(d, zy ^ 1u); } if (b == NONE) { b = joined(d, zx ^ 1u); } }
  var h = me.x; var v = me.zw; var f = foam[c]; var w = 1.0; var ha = me.x; var hb = me.x; var hd = me.x; var ride = drift[c];
  if (a != NONE) { let s = state[a]; h += s.x; v += s.zw; f += foam[a]; w += 1.0; ha = s.x; hd = s.x; ride += drift[a]; }
  if (b != NONE) { let s = state[b]; h += s.x; v += s.zw; f += foam[b]; w += 1.0; hb = s.x; hd = select(s.x, 0.5 * (s.x + ha), a != NONE); ride += drift[b]; }
  if (d != NONE) { let s = state[d]; h += s.x; v += s.zw; f += foam[d]; w += 1.0; hd = s.x; ride += drift[d]; }
  h /= w; let slope = vec2f((ha + hd - me.x - hb) * e.x, (hb + hd - me.x - ha) * e.y) * 0.5 / P.dx;
  var walls: vec4u; for (var z = 0u; z < 4u; z++) { walls[z] = (cells[c][4u + z] & 0xffffu) | select(0u, 0x80000000u, passes(c, z)); }
  let reach = vec2f(select(1.0, 0.5, walls[zx] >> 31u == 1u), select(1.0, 0.5, walls[zy] >> 31u == 1u)) * P.dx;
  o.at = e * reach; o.p = vec3f(middle(c) + o.at, h); o.n = normalize(vec3f(-slope, 1.0)); o.flow = v / w; o.foam = f / w; o.walls = walls; o.open = select(0.0, 1.0, bitcast<f32>(cells[c][1]) > 34.0);
  o.from0 = carried(c, e * 0.5 * P.dx, ride.xy / w, 0u); o.from1 = carried(c, e * 0.5 * P.dx, ride.zw / w, 1u);
  o.clip = F.viewProj * vec4f(o.p, 1.0); return o;
}
// Beyond the wall beside the cell? Each wall is a line, at whatever angle.
fn outside(at: vec2f, walls: vec4u) -> bool {
  for (var z = 0u; z < 4u; z++) { let w = walls[z]; let far = (w >> 8u) & 255u; if (w >> 31u == 1u || far == 255u) { continue; }
    let g = f32(w & 255u) * 0.02454369; if (dot(at - DIR[z] * f32(far) / 254.0 * P.dx, vec2f(cos(g), sin(g))) > 0.006) { return true; } }
  return false;
}

fn slopes(p: vec2f) -> vec2f { // of a smooth bumpy field
  let e = 0.08; let a = vnoise(p); return vec2f(vnoise(p + vec2f(e, 0.0)) - a, vnoise(p + vec2f(0.0, e)) - a) / e;
}
// Detail that runs farther than half its own size from one picture to the next seems to
// stand or to run back, like the spokes of a wheel. So it is spread over what it covers
// in SHUTTER seconds, a little over one picture of film: across the stream it stays sharp.
const SHUTTER = 0.067;
fn taps(run: vec2f, fine: f32, most: f32) -> i32 { return i32(clamp(ceil(length(run) * fine * 1.2), 1.0, most)); }
fn spread(q: vec2f, run: vec2f, fine: f32, own: vec2f) -> vec2f {
  let n = taps(run, fine, 6.0); var r = vec2f(0.0);
  for (var j = 0; j < n; j++) { r += slopes((q + run * ((f32(j) + 0.5) / f32(n) - 0.5)) * fine + own); }
  return r / f32(n);
}
// Where a layer's pattern is read: every life has a piece of its own.
fn piece(i: u32) -> vec2f { let n = floor(F.eye.w / LIFE + f32(i) * 0.5); return vec2f(17.3 * f32(i) + fract(n * 0.618) * 29.0, fract(n * 0.755) * 23.0); }
fn ripple(p: vec2f, from0: vec4f, from1: vec4f, t: f32, rough: f32, away: f32) -> vec2f {
  // Standing water works a little too. The layers do so to opposite sides: with one drift
  // for both, slow water seemed to run that way whichever way it ran. Water that runs has its own way.
  var r = vec2f(0.0); let small = 0.22 * clamp(6.0 / away, 0.0, 1.0);
  for (var i = 0u; i < 2u; i++) { let c = select(from1, from0, i == 0u); let q = p + c.xy + piece(i); let run = c.zw * SHUTTER; let own = (phase(i) - 0.5) * LIFE * select(-1.0, 1.0, i == 0u) * (1.0 - smoothstep(0.03, 0.2, length(c.zw)));
    r += weight(i) * (spread(q, run, 1.7, own * vec2f(0.11, 0.07)) * 0.5 + spread(q, run, 4.3, own * vec2f(-0.15, 0.21)) * 0.35 + spread(q, run, 11.0, own * vec2f(0.4)) * small); }
  return r * (0.018 + 0.10 * rough);
}
fn ahead(px: vec2f) -> f32 { let q = clamp(vec2i(px), vec2i(0), vec2i(S.size) - 1); return S.near / max(textureLoad(solid, q, 0), 1e-6); }
fn onScreen(d: vec3f) -> vec2f { return vec2f(dot(d, S.right.xyz), -dot(d, S.up.xyz)); }
fn ambient(px: vec2f) -> vec3f { return textureSampleLevel(soft, roomSmp, clamp(px / S.size, vec2f(0.02), vec2f(0.98)), 0.0).rgb; }

// What the surface mirrors: first what is on the screen, then the room.
// `dull`: how far waves too small to draw break the picture up.
fn mirror(p: vec3f, r: vec3f, amb: vec3f, open: f32, dull: f32) -> vec3f {
  let far = select(around(p, r, 0.06 + 0.4 * dull, true, amb * 1.5), sky(normalize(vec3f(r.xy, abs(r.z))), true), open > 0.5);
  var t = 0.05; var was = 0.0;
  for (var i = 0; i < 22; i++) {
    let q = F.viewProj * vec4f(p + r * t, 1.0); if (q.w < S.near) { break; }
    let uv = vec2f(q.x / q.w * 0.5 + 0.5, 0.5 - q.y / q.w * 0.5); if (any(uv < vec2f(0.0)) || any(uv > vec2f(1.0))) { break; }
    let z = ahead(uv * S.size); if (q.w > z && q.w < z + 0.25 + t * 0.25) {
      // Halve back to where it was met.
      var a = was; var b = t; for (var j = 0; j < 4; j++) { let m = (a + b) * 0.5; let c = F.viewProj * vec4f(p + r * m, 1.0); let u = vec2f(c.x / c.w * 0.5 + 0.5, 0.5 - c.y / c.w * 0.5); if (c.w > ahead(u * S.size)) { b = m; } else { a = m; } }
      let c = F.viewProj * vec4f(p + r * b, 1.0); let u = vec2f(c.x / c.w * 0.5 + 0.5, 0.5 - c.y / c.w * 0.5); let edge = min(min(u.x, 1.0 - u.x), min(u.y, 1.0 - u.y));
      return mix(far, mix(textureSampleLevel(behind, roomSmp, u, 0.0).rgb, textureSampleLevel(soft, roomSmp, u, 0.0).rgb, dull), smoothstep(0.0, 0.08, edge));
    }
    was = t; t = t * 1.27 + 0.03;
  }
  return far;
}
const TAKES = vec3f(0.95, 0.42, 0.38); const GIVES = vec3f(0.10, 0.17, 0.155);
fn share(px: vec2f, z: f32) -> f32 { var n = 0.0; let q = vec2i(px); for (var i = 0; i < 4; i++) { n += select(0.0, 0.25, textureLoad(solid, q, i) < z); } return n; }
fn lampsOn(p: vec3f, n: vec3f, v: vec3f, rough: f32) -> vec3f {
  var c = vec3f(0.0); let near = lampsAt(p);
  for (var i = 0u; i < near.y; i++) { let k = lampGrid[near.x + i]; let L = lamps[k & 32767u]; let d = L.p.xyz - p; let d2 = dot(d, d); let left = 1.0 - d2 * L.p.w; if (left <= 0.0 || d.z < 0.0) { continue; }
    c += ggx(n, v, d * inverseSqrt(d2), rough, vec3f(0.02)) * L.color.rgb * F.sun.w * sees(k & 32767u, -d) * left / max(d2, 0.05); }
  return c;
}
@fragment fn fsTop(f: Top, @builtin(front_facing) front: bool) -> @location(0) vec4f {
  if (outside(f.at, f.walls)) { discard; }
  let px = f.clip.xy; let part = share(px, f.clip.z); if (part == 0.0) { discard; }
  let to = f.p - F.eye.xyz; let away = length(to); let v = -to / away; let t = F.eye.w; let speed = length(f.flow); let under = v.z < 0.0;
  let rough = clamp(speed * 0.45 + f.foam * 0.9, 0.0, 1.6); let slope = ripple(f.p.xy, f.from0, f.from1, t, rough, away) / (1.0 + away * 0.03);
  var n = normalize(vec3f(f.n.xy - slope, f.n.z)); if (under) { n = -n; }
  let nv = max(dot(n, v), 0.02); let mine = S.near / f.clip.z;  // Bent view of what lies below, never of what stands in front.
  let deep = away * (ahead(px) / mine - 1.0); let bend = onScreen(vec3f(n.xy, 0.0)) * clamp(deep, 0.0, 0.7) * S.focal / mine * 0.33;
  var q = px + bend; var z = ahead(q); if (z < mine) { q = px; z = ahead(px); }
  let path = max(away * (z / mine - 1.0), 0.0); let amb = ambient(px); let murk = 1.0 + min(1.5 * f.foam, 0.8);
  var c = textureSampleLevel(behind, roomSmp, q / S.size, 0.0).rgb; let left = exp(-TAKES * murk * path);
  if (!under) { c = c * left + GIVES * 1.6 * amb * (1.0 - left); }
  let fresnel = select(0.02 + 0.98 * pow(1.0 - nv, 5.0), clamp(0.03 + pow(1.0 - nv, 2.2) * 1.6, 0.0, 1.0), under);
  // Water that runs hard mirrors dully. A sharp picture of a room that stands still, seen in waves that run, wobbles as much
  // against them as with them, and hid which way they go. Slow water stays a mirror.
  let r = reflect(-v, n); c = mix(c, mirror(f.p, r, amb, f.open, 0.85 * smoothstep(0.5, 1.6, speed)), min(fresnel, 0.92)); c += lampsOn(f.p, n, v, 0.13 + 0.12 * rough);
  // Beaten water is full of fine air and milky; that has no pattern. The froth on it is laid over it, fleck by fleck (fsFleck).
  c = mix(c, amb * 1.5 + 0.008, 0.2 * clamp(f.foam, 0.0, 1.0));
  // A film as thin as paper ends softly.
  return vec4f(hazed(c, f.p), part * smoothstep(0.0, 0.012, max(path, select(0.0, 1.0, under))));
}

// The froth: flecks that flood-foam.wgsl has carried along with the water. Each is laid on the surface it lies on, whatever
// its shape: the place of a dot of the picture on the water is found again from the depth of the water drawn there.
struct Fleck { tail: vec4f, head: vec4f, more: vec4f };
@group(2) @binding(12) var<storage, read> flecks: array<Fleck>;
@group(2) @binding(13) var top: texture_depth_2d;
struct Froth { @builtin(position) clip: vec4f, @location(0) @interpolate(flat) k: u32 };
@vertex fn vsFleck(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> Froth {
  var o: Froth; let f = flecks[k]; let d = f.head.xy - f.tail.xy; let r = d / max(length(d), 1e-4); let far = distance(f.head.xyz, F.eye.xyz); let rim = 0.10 + 0.01 * far; // wider by a hand, for the slope of the water
  let hind = (i & 1u) == 0u; let at = select(f.head.xyz + vec3f(r, 0.0) * rim, f.tail.xyz - vec3f(r, 0.0) * rim, hind); let side = (f32(i >> 1u) * 2.0 - 1.0) * (f.tail.w + rim);
  o.clip = F.viewProj * vec4f(at + vec3f(-r.y, r.x, 0.0) * side, 1.0); o.k = k; return o;
}
@fragment fn fsFleck(o: Froth) -> @location(0) vec4f {
  let px = o.clip.xy; let z = textureLoad(top, vec2i(px), 0); if (z <= 0.0) { discard; } let part = share(px, z); if (part == 0.0) { discard; }
  let q = F.invProj * vec4f(px.x / S.size.x * 2.0 - 1.0, 1.0 - px.y / S.size.y * 2.0, 0.5, 1.0); let ray = normalize(q.xyz / q.w - F.eye.xyz); let p = F.eye.xyz + ray * (S.near / z / max(dot(ray, S.ahead.xyz), 0.05));
  let f = flecks[o.k]; let d = f.head.xy - f.tail.xy; let long = max(length(d), 1e-4); let r = d / long; let w = p.xy - f.tail.xy; let u = dot(w, r) / long; let v = dot(w, vec2f(-r.y, r.x)) / f.tail.w;
  if (u < 0.0 || u > 1.0 || abs(v) > 1.0 || abs(p.z - mix(f.tail.z, f.head.z, u)) > 0.3) { discard; }
  // The net of bubbles belongs to the fleck: measured on it as it was at birth, so that it is drawn out with it. With age only its holes open.
  let g = vec2f(u * f.more.z, v * f.more.w); let age = f.more.x; let own = f.more.y; let net = mix(fbm(g * 21.0 + own), 1.0 - abs(2.0 * vnoise(g * 34.0 + own * 2.3) - 1.0), 0.45); let ragged = 0.35 * (vnoise(g * 17.0 + own * 1.7) - 0.5);
  let rim = smoothstep(0.0, 0.45, u + ragged * 0.5) * (1.0 - smoothstep(0.78, 1.0, u + ragged * 0.4)) * (1.0 - smoothstep(0.35, 0.95, abs(v) + ragged));
  let open = mix(0.38, 0.62, age); let cover = rim * smoothstep(open, open + 0.15, net) * f.head.w * mix(0.95, 0.0, smoothstep(0.25, 1.0, age)); if (cover < 0.004) { discard; }
  // The light is read off the picture behind, and before a panelled wall that is brown: froth is white, and takes only a little of it.
  let amb = ambient(px); let white = mix(vec3f(dot(amb, vec3f(0.3, 0.6, 0.1))) * vec3f(1.08, 1.0, 0.82), amb, 0.25);
  return vec4f(hazed((white * 1.7 + 0.01) * mix(0.72, 1.12, net * 1.4), p), cover * part);
}

struct Fall { @builtin(position) clip: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) q: vec3f, @location(3) @interpolate(flat) thick: f32, @location(4) @interpolate(flat) drop: f32, @location(5) side: f32 };
struct Lip { edge: vec3f, out: vec2f, along: vec2f, u: f32, drop: f32, over: f32, leak: f32 };
fn lip(k: u32) -> Lip {
  let w = list[k]; let z = w >> 30u; let c = w & 0x3fffffffu; let s = state[c]; let n = sides[c][z]; let dir = DIR[z]; let word = cells[c][4u + z]; let far = (word >> 8u) & 255u; var L: Lip;
  let sill = sillOf(c, z); var to: f32; let m = middle(c); if (n == NONE) { to = P.pose.x + P.pose.y * (m.x - P.pose.w) + P.pose.z * m.y; } else { to = max(state[n].x, floorOf(n)); }
  L.over = max(s.x - max(sill, to), 0.0); let out = max(dot(s.zw, dir), 0.0);
  // Water that stands high but hardly moves is held by something: a shut door
  // that leaks. It comes out low and thin, not as a sheet off the top.
  let held = 1.0 - smoothstep(0.06, 0.3, out / sqrt(9.81 * max(L.over, 0.01))); L.leak = held * smoothstep(0.03, 0.12, L.over); L.u =clamp(max(out, 0.75 * sqrt(9.81 * L.over)), 0.12, 6.0);
  var at = 0.5; var turn = 0.0; if (far < 255u) { at = f32(far) / 254.0; let g = f32(word & 255u) * 0.02454369; let nn = vec2f(cos(g), sin(g)); turn = clamp(-dot(nn, vec2f(-dir.y, dir.x)) / max(dot(nn, dir), 0.3), -1.0, 1.0); }
  L.along = vec2f(-dir.y, dir.x) + dir * turn; L.out = dir; L.edge = vec3f(m + dir * at * P.dx, mix(sill, s.x, 0.7)); if (s.x - sill > 0.3) { L.edge.z = s.x - 0.02; }
  if (L.leak > 0.5) { L.edge.z = max(sill, to) + min(0.12, L.over * 0.4); L.over = min(L.over, 0.012); L.u = min(L.u, 1.4); }
  L.drop = max(L.edge.z - to, 0.02); return L;
}
@vertex fn vsFall(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> Fall {
  var o: Fall; let L = lip(k); let side = f32(i & 1u) - 0.5; let s = f32(i >> 1u) / 5.0; let end = sqrt(2.0 * L.drop / 9.81); let t = s * end;
  let xy = L.edge.xy + L.along * side * P.dx * (1.04 + 0.5 * s) + L.out * (L.u * t); o.side = side * 2.0; o.p = vec3f(xy, L.edge.z - 4.905 * t * t);
  o.n = normalize(vec3f(L.out * 9.81 * max(t, 0.02), L.u)); o.q = vec3f(dot(o.p.xy, vec2f(-L.out.y, L.out.x)), t, s); o.thick = clamp(L.over * L.u / (L.u + 9.81 * end * 0.5), 0.002, 0.4); o.drop = L.drop;
  o.clip = F.viewProj * vec4f(o.p, 1.0); return o;
}
@fragment fn fsFall(f: Fall) -> @location(0) vec4f {
  let px = f.clip.xy; let part = share(px, f.clip.z); if (part == 0.0) { discard; }
  let to = f.p - F.eye.xyz; let away = length(to); let v = -to / away; let t = F.eye.w; let amb = ambient(px);
  // Streaks that fall with the water: fixed in the time since the lip.
  // Spread over the shutter like the ripples, or the finest seem to climb.
  var a = 0.0; var b = 0.0; for (var j = -1; j <= 1; j++) { let since = f.q.y - t + f32(j) * SHUTTER / 3.0; a += fbm(vec2f(f.q.x * 16.0, since * 7.0)) / 3.0; b += vnoise(vec2f(f.q.x * 55.0, since * 16.0)) / 3.0; }
  var n = f.n; if (dot(n, v) < 0.0) { n = -n; } let across = vec3f(-f.n.y, f.n.x, 0.0) ; n = normalize(n + across * (a - 0.48) * 1.1 + vec3f(0.0, 0.0, (b - 0.5) * 0.5));
  let nv = max(dot(n, v), 0.05); let broken = smoothstep(0.1, 1.2, f.drop * f.q.z) ; let white = clamp(smoothstep(0.42, 0.85, a * 0.65 + b * 0.5 + broken * 0.22) * (0.35 + broken * 0.6), 0.0, 0.95);
  let holes = smoothstep(0.15 + 0.35 * broken - f.thick * 6.0, 0.45, a * 0.6 + b * 0.4 + 0.12);
  let bend = onScreen(n) * S.focal / (S.near / f.clip.z) * 0.02; var c = textureSampleLevel(behind, roomSmp, (px + bend) / S.size, 0.0).rgb;
  let left = exp(-TAKES * f.thick * 3.0); c = c * left + GIVES * 1.6 * amb * (1.0 - left);
  c = mix(c, around(f.p, reflect(-v, n), 0.12, true, amb * 1.5), 0.02 + 0.98 * pow(1.0 - nv, 5.0)); c += lampsOn(f.p, n, v, 0.2); c = mix(c, amb * 1.9 + 0.01, white);
  return vec4f(hazed(c, f.p), part * holes * (1.0 - smoothstep(1.0 - 0.45 * f.q.z, 1.0, abs(f.side) + (a - 0.5) * 0.5 * f.q.z)) *smoothstep(0.0, 0.04, away * (ahead(px) / (S.near / f.clip.z) - 1.0) + 0.02));
}

// Drops thrown off the falling water and up from where it lands. Nothing is
// remembered from frame to frame: each drop's whole flight follows from the clock.
struct Drop { @builtin(position) clip: vec4f, @location(0) uv: vec2f, @location(1) p: vec3f, @location(2) @interpolate(flat) a: f32 };
@vertex fn vsDrop(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> Drop {
  var o: Drop; let L = lip(k / 12u); let id = vec2f(f32(k % 12u) * 7.13 + L.edge.x * 3.1, L.edge.y * 5.7 + L.edge.z); let r1 = hash2(id); let r2 = hash2(id + 31.7); let mist = k % 12u >= 10u;
  let end = sqrt(2.0 * L.drop / 9.81); let hit = sqrt(L.u * L.u + 19.62 * L.drop); let rise = hit * (0.12 + 0.22 * r2); let life = end * 0.6 + rise / 4.9; let turn = F.eye.w / max(life, 0.15) + r1; let n = floor(turn); let t = fract(turn) * life;
  let j = vec2f(hash2(id + n), hash2(id - n * 1.7)); let side = (j.x - 0.5) * P.dx; let e = vec2f(f32(i & 1u), f32(i >> 1u)) * 2.0 - 1.0; var p = L.edge + vec3f(L.along * side, 0.0); let first = end * 0.6;
  if (t < first) { let s = end * 0.4 + t; p += vec3f(L.out * L.u * s * (0.9 + 0.3 * j.y), -4.905 * s * s); }
  else { let s = t - first; let g = j * 6.2831853; p += vec3f(L.out * L.u * end + vec2f(cos(g.x), sin(g.x)) * hit * 0.16 * (0.4 + j.y) * s, -L.drop + rise * s - 4.905 * s * s); }
  let strong = clamp((L.drop - 0.22) * 2.5, 0.0, 1.0) * clamp(L.over * 25.0, 0.0, 1.0); var size = mix(0.006, 0.02, j.y * j.y); o.a = 0.75 * strong;
  if (mist) { let s = fract(turn * 0.4); p = L.edge + vec3f(L.along * side + L.out * (L.u * end), -L.drop + 0.1 + s * 0.35 * min(L.drop, 2.0)); size = (0.12 + 0.3 * s) * clamp(L.drop, 0.3, 1.5); o.a = 0.10 * strong * (1.0 - s) * min(s * 6.0, 1.0); }
  if (o.a < 0.004) { size = 0.0; }
  o.uv = e; o.p = p; let q = p + (S.right.xyz * e.x + S.up.xyz * e.y * select(1.0 + 2.0 * f32(t < first), 1.0, mist)) * size; o.clip = F.viewProj * vec4f(q, 1.0); return o;
}
@fragment fn fsDrop(f: Drop) -> @location(0) vec4f {
  let r = dot(f.uv, f.uv); if (r > 1.0) { discard; } let part = share(f.clip.xy, f.clip.z); let gap = distance(f.p, F.eye.xyz) * (ahead(f.clip.xy) / (S.near / f.clip.z) - 1.0);
  return vec4f(ambient(f.clip.xy) * 2.0 + 0.008, f.a * (1.0 - r) * part * clamp(gap * 12.0 + 0.3, 0.0, 1.0));
}

// With the eye under water everything is seen through it.
@fragment fn fsUnder(f: Full) -> @location(0) vec4f {
  let px = f.clip.xy; let q = F.invProj * vec4f(f.ndc, 0.5, 1.0); let d = normalize(q.xyz / q.w - F.eye.xyz); var far = ahead(px) / max(dot(d, S.ahead.xyz), 0.05);
  let up = vec3f(-P.pose.y, -P.pose.z, 1.0); let climb = dot(d, up); if (climb > 0.001) { far = min(far, (S.ahead.w - F.eye.z) / climb); }
  let bend = vec2f(vnoise(px / S.size.y * 7.0 + F.eye.w * 0.5), vnoise(px / S.size.y * 7.0 - F.eye.w * 0.4 + 5.0)) - 0.5; let amb = textureSampleLevel(soft, roomSmp, vec2f(0.5), 0.0).rgb * 0.5 + ambient(px) * 0.5;
  let c = textureSampleLevel(behind, roomSmp, clamp(px + bend * 9.0, vec2f(1.0), S.size - 1.0) / S.size, 0.0).rgb; let left = exp(-TAKES * max(far, 0.0) * 0.8);
  return vec4f(c * left + GIVES * 1.5 * amb * (1.0 - left), 1.0);
}
