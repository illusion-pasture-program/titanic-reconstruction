// Follows scene.wgsl and people-light.wgsl: the light in the boiler room where the crew works. After room_light.glsl and
// ship_stage.glsl of PromenadeLab. Three things are drawn with it: the room once more, over itself, to lay their shadows
// on it and the light of the fires they have opened (`fsRoom`); their box and loose coal (`fsStage`); the men (`fsCrew`).
struct Bar { a: vec4f, b: vec4f };
@group(2) @binding(5) var<uniform> bars: array<Bar, 112>; // crew-pose.wgsl: fourteen a man, the first a ball about all of him. A uniform, for eight storage buffers are all a card must allow
@group(2) @binding(6) var<storage, read> place: array<vec4f>; // numbers of lamps and men; the box of the thrown-back light, its points; two rows a lamp; that light
const BARS = 14u;
fn flicker(i: u32) -> f32 { let o = f32(i) * 2.7; let t = F.eye.w; return 1.0 + 0.085 * sin(11.3 * t + o) + 0.055 * sin(17.9 * t + 1.0 + o) + 0.04 * sin(29.0 * t + 2.0 * o) + 0.05 * sin(3.1 * t + o); }

// How near the line from p to q comes to a bar: that distance, and how far along the line.
fn passes(p: vec3f, q: vec3f, a: vec3f, b: vec3f) -> vec2f {
  let u = q - p; let v = b - a; let w = p - a; let A = dot(u, u); let B = dot(u, v); let C = max(dot(v, v), 1e-6); let D = dot(u, w); let E = dot(v, w); let d = A * C - B * B;
  var s = clamp(select(0.0, (B * E - C * D) / d, d > 1e-6), 0.0, 1.0); let t = clamp((B * s + E) / C, 0.0, 1.0); s = clamp((B * t - D) / A, 0.0, 1.0); return vec2f(length(w + s * u - t * v), s);
}
// How much of a lamp the men leave to a place. `wide`: how large the lamp is; the edge of a shadow is as soft as that makes it.
// `own`: the place is on one of them, and what it lies on does not shade it: which way it looks says that.
fn left_(p: vec3f, q: vec3f, wide: f32, own: bool) -> f32 {
  var free = 1.0; let len = distance(p, q);
  for (var m = 0u; m < u32(place[0].y); m++) {
    let ball = bars[m * BARS]; if (passes(p, q, ball.a.xyz, ball.a.xyz).x > ball.a.w) { continue; }
    for (var k = 1u; k < BARS; k++) {
      let b = bars[m * BARS + k]; let r = b.a.w; if (own && passes(p, p + vec3f(0.0, 0.0, 1e-3), b.a.xyz, b.b.xyz).x < r + 0.055) { continue; }
      let h = passes(p, q, b.a.xyz, b.b.xyz); let edge = 0.012 + wide * h.y + 0.02 * h.y * len; free *= smoothstep(r - edge, r + edge, h.x) * 0.97 + 0.03; if (free < 0.02) { return 0.0; }
    }
  }
  return free;
}
// And of the light that comes from everywhere.
fn stoodBy(p: vec3f, n: vec3f, own: bool) -> f32 {
  var free = 1.0;
  for (var m = 0u; m < u32(place[0].y); m++) {
    let ball = bars[m * BARS]; if (distance(ball.a.xyz, p) > 2.0) { continue; }
    for (var k = 1u; k < BARS; k++) {
      let b = bars[m * BARS + k]; let v = b.b.xyz - b.a.xyz; let to = b.a.xyz + v * clamp(dot(p - b.a.xyz, v) / max(dot(v, v), 1e-6), 0.0, 1.0) - p; let l2 = max(dot(to, to), 1e-4); let r2 = b.a.w * b.a.w; let l = sqrt(l2);
      if (own && l < b.a.w + 0.055) { continue; } free *= 1.0 - select(0.85, 0.6, own) * clamp((dot(n, to) / l + 0.12) * min(1.0, r2 / l2 * (1.0 + 0.5 * length(v) / max(l, 0.1))), 0.0, 1.0);
    }
  }
  return free;
}
fn point_(at: vec3i, n: vec3f) -> vec3f {
  let dim = vec3i(i32(place[1].w), i32(place[2].w), i32(place[0].z)); let q = clamp(at, vec3i(0), dim - 1); let o = 3u + 2u * u32(place[0].x) + 3u * u32((q.z * dim.y + q.y) * dim.x + q.x);
  let r = place[o]; let g = place[o + 1u]; let b = place[o + 2u]; let flat_ = vec3f(r.w, g.w, b.w); return max(flat_ * 0.15, flat_ + 0.6667 * vec3f(dot(r.xyz, n), dot(g.xyz, n), dot(b.xyz, n)));
}
// What walls, plates and coal throw back towards n.
fn bounced(p: vec3f, n: vec3f) -> vec3f {
  let dim = vec3f(place[1].w, place[2].w, place[0].z); let q = clamp((p + n * 0.22 - place[1].xyz) / (place[2].xyz - place[1].xyz), vec3f(0.0), vec3f(1.0)) * (dim - 1.0); let i = vec3i(floor(q)); let t = fract(q); var sum = vec3f(0.0);
  for (var k = 0; k < 8; k++) { let d = vec3i(k & 1, (k >> 1u) & 1, k >> 2u); let w = mix(1.0 - t, t, vec3f(d)); sum += w.x * w.y * w.z * point_(i + d, n); } return sum;
}
struct Shine { c: vec3f, l: vec3f, wide: f32, fire: bool, given: bool, q: vec3f };
fn from_(i: u32, p: vec3f) -> Shine {
  let a = place[3u + 2u * i]; let b = place[4u + 2u * i]; let d = a.xyz - p; let r2 = dot(d, d); let l = d * inverseSqrt(r2); let fire = fract(a.w) > 0.25; let k = u32(a.w);
  var c = b.rgb / (r2 + 0.03); if (fire) { c *= flicker(i) * smoothstep(-0.10, 0.55, l.x) * (0.35 + 0.65 * max(0.0, l.x)); } // an open door shines aft, out of the boiler
  else if (k > 0u) { c *= sees(k - 1u, -d); } // the ship's own map of how far this lamp sees
  return Shine(c * F.lampTint.rgb * F.sun.w, l, select(0.03, 0.17, fire), fire, b.w > 0.5, a.xyz);
}
// Coals behind an open door also light the plates and the bunker wall before it, and those the men.
fn hearths(p: vec3f, n: vec3f) -> vec3f { var sum = vec3f(0.0); for (var i = 0u; i < u32(place[0].x); i++) { let a = place[3u + 2u * i]; if (fract(a.w) < 0.25) { continue; } let d = a.xyz - vec3f(1.0, 0.0, 0.9) - p; sum += place[4u + 2u * i].rgb * 0.022 / (dot(d, d) + 0.6) * (0.7 + 0.3 * dot(n, normalize(d))); } return sum; }

// All the light on somebody or something that stands here. `wrap`: how far it goes round the edge.
fn lightOn(p: vec3f, n: vec3f, v: vec3f, albedo: vec3f, rough: f32, metal: f32, wrap: f32, nap: f32, own: bool) -> vec3f {
  let open = stoodBy(p, n, own); let f0 = mix(vec3f(0.04), albedo, metal); let body = albedo * (1.0 - metal); let nv = max(0.02, dot(n, v)); let whole = F.lampTint.rgb * F.sun.w;
  var c = body * (bounced(p, n) + hearths(p, n)) * open * whole + envShare(f0, rough, nv) * bounced(p, reflect(-v, n)) * mix(1.0, 0.55, rough) * open * whole;
  for (var i = 0u; i < u32(place[0].x); i++) {
    let s = from_(i, p); let d = dot(n, s.l); if (d <= -wrap || max(s.c.r, s.c.g) < 1e-4) { continue; } let free = left_(p + n * 0.012, s.q, s.wide, own); if (free <= 0.0) { continue; }
    c += s.c * free * body * max(0.0, (d + wrap) / (1.0 + wrap)) * (1.0 + nap * 0.25 * pow(1.0 - nv, 3.0)) + ggx(n, v, s.l, rough, f0) * s.c * free * PI * 0.55;
  }
  return c;
}

@fragment fn fsCrew(@builtin(position) at: vec4f) -> PersonOut {
  let w = found(at); let k = w.grade; var albedo = w.albedo; let leather = smoothstep(0.10, 0.28, k) * (1.0 - smoothstep(0.32, 0.55, k)); let skin = smoothstep(0.36, 0.56, k) * (1.0 - smoothstep(0.66, 0.92, k)); let hard = smoothstep(0.72, 0.95, k);
  // Hair is dark where skin is ruddy. Lamplight on skin is red enough by itself.
  let ruddy = skin * smoothstep(1.35, 1.9, albedo.r / max(albedo.b, 0.004)) * smoothstep(0.012, 0.05, albedo.r); albedo = mix(albedo, mix(vec3f(dot(albedo, vec3f(0.35, 0.5, 0.15))) * vec3f(1.03, 0.99, 0.94), albedo, 0.66), skin);
  // Coal dust dulls it all: skin at .40 and boots at .55, as the lab had them, shone like varnish by so many lamps (the owner, 27 December).
  let rough = mix(mix(mix(0.92, 0.72, leather), mix(0.86, 0.62, ruddy), skin), 0.46, hard); let metal = 0.45 * hard * smoothstep(0.03, 0.08, dot(albedo, vec3f(0.333)));
  return PersonOut(vec4f(misted(lightOn(w.p, w.n, w.v, albedo, rough, metal, mix(0.10, 0.22, skin), 0.5 * (1.0 - max(skin, hard)), true), w.p, 1u), 1.0), w.own, w.mask);
}

struct StageOut { @builtin(position) clip: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) c: vec4f };
@vertex fn vsStage(@location(0) p: vec3f, @location(1) n: vec4f, @location(2) c: vec4f) -> StageOut { return StageOut(F.viewProj * vec4f(p, 1.0), p, n.xyz, c); }
@fragment fn fsStage(f: StageOut) -> @location(0) vec4f {
  let v = normalize(F.eye.xyz - f.p); var n = normalize(f.n); if (dot(n, v) < 0.0) { n = -n; } return vec4f(misted(lightOn(f.p, n, v, pow(f.c.rgb, vec3f(2.2)), max(f.c.a, 0.3), 0.0, 0.0, 0.0, false), f.p, 1u), 1.0);
}

// The room over itself: what is there is multiplied by the share the men leave of its light, and the new fires are added.
@fragment fn fsRoom(f: VOut, @builtin(front_facing) front: bool) -> @location(0) vec4f {
  var n = normalize(f.n); let v = normalize(F.eye.xyz - f.p); if (dot(n, v) < 0.0) { n = -n; } let m = materials[f.mat]; let uv = vec2f(f.uv.x, -f.uv.y) / m.size; let ux = dpdx(uv); let uy = dpdy(uv);
  var tex = textureSampleGrad(colours, smp, uv, min(i32(m.layer), 255), ux, uy).rgb; if (m.layer > 999.5) { tex = textureSampleGrad(bigColours, smp, uv, i32(m.layer) - 1000, ux, uy).rgb; } let albedo = m.tint * tex * (1.0 - 0.5 * m.metal);
  let base = (bounced(f.p, n) + vec3f(0.004)) * F.lampTint.rgb * F.sun.w; var all = dot(base, vec3f(0.4, 0.5, 0.1)); var has = all * stoodBy(f.p, n, false); var new_ = hearths(f.p, n) * F.lampTint.rgb * F.sun.w * 0.6;
  for (var i = 0u; i < u32(place[0].x); i++) {
    let s = from_(i, f.p); let d = dot(n, s.l); if (d <= 0.0 || max(s.c.r, s.c.g) < 2e-4) { continue; } let free = left_(f.p + n * 0.012, s.q, s.wide, false); let c = s.c * d;
    if (s.given) { let e = dot(c, vec3f(0.4, 0.5, 0.1)); all += e; has += e * free; } else { new_ += c * free + ggx(n, v, s.l, max(m.rough, 0.35), vec3f(0.04)) * s.c * free / max(dot(albedo, vec3f(0.333)), 0.05); }
  }
  return vec4f(min(albedo * new_, vec3f(100.0)), has / all);
}
