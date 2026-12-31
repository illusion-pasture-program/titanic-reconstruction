// Smoke and steam as the eye sees them: marched through at half the size of the picture,
// then laid over it. After scene.wgsl and plume.wgsl.
@group(2) @binding(4) var<storage, read> tiles: array<vec4f>;
@group(2) @binding(5) var deep: texture_depth_multisampled_2d;
@group(2) @binding(6) var part: texture_2d<f32>;
@group(2) @binding(7) var partAt: texture_2d<f32>;

fn hg(c: f32, g: f32) -> f32 { let k = 1.0 + g * g - 2.0 * g * c; return (1.0 - g * g) / (k * sqrt(k)); }
struct Seen { c: vec3f, a: f32, begin: f32, mid: f32, end: f32 }; // mid: the mean way to what is thick, not to what is seen
const NONE = Seen(vec3f(0.0), 0.0, 60000.0, 60000.0, 60000.0);
// Along a look from e, between the distances of `span`. `tile` and `sea` say where to find what it may meet.
fn along(e: vec3f, d: vec3f, tile: u32, sea: bool, back: f32, end: f32, px: vec2f, most: i32) -> Seen {
  var span: array<vec2f, 8>; var t = 1e9; var last = -1.0; let count = u32(C.size.w);
  for (var s = 0u; s < count; s++) { let v = tiles[tile * 8u + s]; var r = select(v.xy, v.zw, sea) - back; r = vec2f(max(r.x, 0.0), min(r.y, end)); span[s] = r; if (r.y > r.x) { t = min(t, r.x); last = max(last, r.y); } }
  var out = NONE; var thick = 0.0; var amid = 0.0; if (last <= t) { return out; }
  let out0 = 1.0 - gas[0].h3.x; let sunE = F.sunColor.rgb * F.sunColor.w * C.sun.w * out0; /* neither sun nor sky gets down to the engines */ let l = F.sun.xyz; let face = dot(d, l); let up = upward();
  // Drops throw light about until its colours are mixed; by night more, where the film's sky is deep blue and white paint not quite.
  let high = (F.zenith.rgb * 0.62 + F.horizon.rgb * 0.38) * F.sunColor.w * out0; let over = mix(high, vec3f(dot(high, vec3f(0.3, 0.6, 0.1))), mix(0.93, 0.3, smoothstep(0.0, 0.05, F.sunColor.w))); let low = (F.horizon.rgb * 0.55 + F.sea.rgb * 0.45) * F.sunColor.w * out0; let lampE = F.lampTint.rgb * F.sun.w;
  // The film's print turns the greys of the night to teal. The sky's light on steam is given as much the other way: it comes out grey.
  let grey = mix(vec3f(1.0), vec3f(1.40, 0.98, 0.82), clamp(F.skyTint.w, 0.0, 1.0)); // with the stars out: `sunColor` is then the soft light the film lends its night
  // There was no moon. Of the soft light the film lends the ship by night, steam gets a third, which the film's
  // curve shows as a fifth: barely lighter than the sky, known by the stars it hides. How much it hides hangs on `ext` alone.
  let moonless = mix(1.0, 0.34, clamp(F.skyTint.w, 0.0, 1.0));
  let jitter =fract(52.9829189 * fract(dot(px, vec2f(0.06711056, 0.00583715)))); var left = 1.0; var mean = 0.0; var first = true; var was = 0.0; var closer = 0;
  for (var n = 0; n < most; n++) {
    // The next step is as long as the nearest plume allows: a fifth of its half width within, straight to it from without.
    var step = 1e9; let p = e + d * t; var ext = 0.0; var light = vec3f(0.0); var within = false;
    for (var s = 0u; s < count; s++) {
      if (t >= span[s].y) { continue; } if (t < span[s].x) { step = min(step, span[s].x - t + 0.001); continue; }
      let q = spotIn(s, p); if (q.away > 1.45) { step = min(step, max((min(q.away, 3.0) - 1.4) * q.R * 0.8, 0.2 * q.R)); continue; }
      within = true; step = min(step, max(0.2 * q.R, t * 0.0015));
      let g = gasAt(s, q, 1.0); if (g.thick <= 1e-7) { continue; }
      let steam = gas[s].h0.w; let own = gas[s].h0.rgb;
      // Shade within itself: the mean of the way out to the sun, and close by what really stands there.
      // By night the lamps below are its sun: the same look towards the middle of those that shine on it.
      let lit = gas[s].h3.w > 0.0; var l = l; if (lit) { l = normalize(gas[s].h3.yzw - p); }
      let way = wayOut(q, l, 0.95); let hop = min(0.38 * q.R, way); let by = spotIn(s, p + l * hop); let near = gasAt(s, by, 0.0);
      let deepSun = near.thick * hop * 1.1 + g.mean * max(way - hop, 0.0) * 0.8; let deepUp = g.mean * wayOut(q, up, 0.95) * 0.7 + near.thick * hop * 0.25;
      let bent = mix(0.30, 0.55, steam);
      // Light thrown on many times: in steam nearly all of it comes out again, in smoke half is lost.
      let sun1 = exp(-deepSun) * 0.25 * mix(hg(face, bent), hg(face, -0.2), 0.3); let sun2 = exp(-deepSun * 0.32) * 0.20 * hg(face, bent * 0.5); let sun3 = exp(-deepSun * 0.09) * 0.17;
      let sunIn = sunE * (sun1 + (sun2 + sun3) * mix(0.35, 1.0, steam)); let open = 1.0 / (1.0 + deepUp * mix(0.55, 0.30, steam)); /* thrown on many times, light fades by its depth, not by its power */
      let skyIn = over * mix(0.22, 0.62, open) + low * 0.20 * mix(1.0, 0.8, open);
      // What gets in from the lamps: straight, thrown on a few times, thrown on many times.
      var lampIn = 1.0; if (lit) { lampIn = 0.50 * exp(-deepSun * 0.7) + 0.38 * exp(-deepSun * 0.22) + 0.24 * exp(-deepSun * 0.05); }
      ext += g.thick; light += own * ((sunIn * mix(vec3f(1.0), grey, steam) + skyIn * mix(vec3f(0.8), grey, steam)) * mix(1.0, moonless, steam) + g.lamp * lampE * lampIn * mix(0.35, 1.0, steam)) * g.thick;
    }
    // The steps left must reach the farthest, each longer than the last by the same share: a look
    // along the trail would else spend them all beside the near smoke, and the trail would end there.
    let left2 = f32(most - n); let at = max(t, 2.0); let need = min(at * (pow(max(last / at, 1.0), 1.0 / left2) - 1.0), (last - t) / left2);
    if (!within) { step = max(step, need); was = step; t += step; if (t >= last) { break; } continue; }
    // Stepped right into something dense: go back and find its skin, or its face is all dots.
    if (closer < 4 && left > 0.98 && ext * was > 0.35 && was > 0.0) { was *= 0.5; t -= was; closer++; continue; }
    // So that the farthest is reached with the steps that are left.
    // Where little light gets through short steps count: there the skin is all one sees.
    step = max(step, need); if (first) { step *= 0.5 + 0.5 * jitter; first = false; }
    step = min(min(step, mix(0.5, 0.7, clamp(F.skyTint.w, 0.0, 1.0)) / max(ext, 1e-6)), last - t + 0.001); was = step; // the night's skin is softer
    if (ext > 0.0) { thick += ext * step; amid += ext * step * (t + step * 0.5); out.end = t + step; let through = exp(-ext * step); let share = left * (1.0 - through); out.c += light / ext * share; mean += t * share; if (out.a == 0.0 && share > 0.0) { out.begin = t; out.a = 1.0; } left *= through; if (left < mix(0.01, 0.03, clamp(F.skyTint.w, 0.0, 1.0))) { out.c /= 1.0 - left * clamp(F.skyTint.w, 0.0, 1.0); left = 0.0; break; } }
    t += step; if (t >= last) { break; }
  }
  let a = 1.0 - left; if (a < 1e-5) { return NONE; } out.mid = amid / thick;
  if (gas[0].h3.x < 0.5) { out.c = hazed(out.c / a, e + d * (mean / a)) * a; } // out of doors
  out.a = a; return out;
}
fn sceneAt(px: vec2i) -> f32 { return C.eye.w / max(textureLoad(deep, clamp(px, vec2i(0), vec2i(textureDimensions(deep)) - 1), 0), 1.7e-6); }
struct Half { @location(0) c: vec4f, @location(1) at: vec4f }; // at: how far it looked; where the smoke begins, its middle, its end
@fragment fn fsPlume(f: Full) -> Half {
  let px = vec2i(f.clip.xy); let tile = u32(px.y / 8) * u32(C.size.z) + u32(px.x / 8); var any = false; var any2 = false;
  for (var s = 0u; s < u32(C.size.w); s++) { let v = tiles[tile * 8u + s]; any = any || v.y > 0.0; any2 = any2 || v.w > 0.0; }
  let z = sceneAt(px * 2); if (!any && !any2) { return Half(vec4f(0.0), vec4f(min(z, 60000.0), vec3f(60000.0))); }
  let q = F.invProj * vec4f(f.ndc, 0.5, 1.0); let v = q.xyz / q.w - F.eye.xyz; let d = normalize(v);
  let m = F.viewProj * vec4f(F.eye.xyz + d, 1.0); let long = z / m.w; // depth counts straight ahead, a look goes aslant
  var a = NONE; if (any) { a = along(F.eye.xyz, d, tile, false, 0.0, long, f.clip.xy, 64); }
  // The same in the sea, on the face of the water as skySea draws it. What the sky gave there makes room.
  if (any2 && a.a < 0.97) {
    let t = toSea(d);
    if (t > 0.0 && t < long * 1.02 + 0.5) {
      let p = F.eye.xyz + d * t; let g = gerst(p.xy, F.eye.w) / (1.0 + t * 0.004) * (1.0 - F.extra.z); let n = normalize(upward() + vec3f(-g * 0.6, 0.0)); var r = reflect(d, n); r = normalize(vec3f(r.xy, abs(r.z)));
      let k = clamp(0.02 + 0.98 * pow(1.0 - max(dot(n, -d), 0.02), 5.0), 0.0, 0.9) * exp(-t * max(F.zenith.w, 0.0006));
      if (k > 0.02) { let b = along(p, r, tile, true, t, 1e9, f.clip.xy, 26); a.c += (b.c - sky(r, false) * b.a) * k * (1.0 - a.a); if (a.a < 0.002 && b.a > 0.002) { a.begin = min(a.begin, t * 0.9); a.mid = a.begin; a.end = a.begin; } }
    }
  }
  return Half(vec4f(a.c, a.a), min(vec4f(z, vec3f(a.begin, a.mid, a.end) * m.w), vec4f(60000.0)));
}
// What of the smoke of one half stands before the depth z: half of its thickness lies this side of
// its middle. A mast that no half saw, being thinner than they are, so gets its share all the same.
fn before(c: vec4f, at: vec4f, z: f32) -> vec4f {
  if (z <= at.y * 0.999) { return vec4f(0.0); } if (z >= at.w || c.a <= 1e-5) { return c; }
  let k = select(0.5 + 0.5 * (z - at.z) / max(at.w - at.z, 1e-3), 0.5 * (z - at.y) / max(at.z - at.y, 1e-3), z < at.z);
  let a = 1.0 - pow(max(1.0 - c.a, 1e-3), clamp(k, 0.0, 1.0)); return vec4f(c.rgb * a / c.a, a);
}
var<private> nearest = 60000.0; // where the first smoke round this point begins
fn overAt(px: vec2f, z: f32) -> vec4f {
  let size = vec2i(textureDimensions(part)); let at = px * 0.5 - 0.5; let i = vec2i(floor(at)); let w = fract(at); var c = vec4f(0.0); var all = 0.0;
  // A tent two points wide on each side: it takes in one whole pattern of `jitter`, which so is not seen.
  for (var k = 0; k < 16; k++) {
    let o = vec2i(k & 3, k >> 2) - 1; let j = clamp(i + o, vec2i(0), size - 1); let b = textureLoad(partAt, j, 0); let u = max(2.0 - abs(vec2f(o) - w), vec2f(0.0));
    // One that looked as far, or farther and is cut here; hardly one that was stopped before.
    let same = 1.0 / (0.02 + abs(b.x - z) / max(min(b.x, z), 0.01)); let h = (u.x * u.y + 0.002) * same * same * select(1.0, 0.05, b.x < z * 0.98); all += h;
    if (b.y < 59000.0) { c += before(textureLoad(part, j, 0), b, z) * h; nearest = min(nearest, b.y); }
  }
  return c / all;
}
// Over the picture: of the four nearest halves the ones that looked as far as this point does.
@fragment fn fsOver(f: Full) -> @location(0) vec4f {
  let px = vec2i(f.clip.xy); var z = vec4f(0.0); for (var s = 0; s < 4; s++) { z[s] = min(C.eye.w / max(textureLoad(deep, px, s), 1.7e-6), 60000.0); }
  // Along an edge the four samples of a point see different things, and each has its own smoke before it.
  let lo = min(min(z.x, z.y), min(z.z, z.w)); let hi = max(max(z.x, z.y), max(z.z, z.w)); let c = overAt(f.clip.xy, hi);
  if (nearest > hi) { discard; } if (hi < lo * 1.02) { return c; }
  // Mostly there are two things, and the farther of them has its smoke by now.
  var sum = vec4f(0.0); var last = c; var was = hi; for (var s = 0; s < 4; s++) { if (abs(z[s] - was) > was * 0.005) { last = select(overAt(f.clip.xy, z[s]), c, z[s] > hi * 0.995); was = z[s]; } sum += last; } return sum * 0.25;
}
