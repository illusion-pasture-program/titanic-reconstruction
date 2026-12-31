// Ice on her decks, laid behind scene.wgsl and the noise of berg.wgsl. Every piece is one of
// twenty shapes, stood where the clock has it (deck-ice.ts), with the wet it makes on the planks.
struct Lump { @location(0) c: vec4f, @location(1) n: vec4f, @location(2) at: vec4f, @location(3) q: vec4f, @location(4) k: vec4f, @location(5) day: vec4f, @location(6) lamp: vec4f }; // corner, its face; middle and half length; turned; white, tone, height of the planks under it, how wet they are
struct LumpOut { @builtin(position) clip: vec4f, @location(0) p: vec3f, @location(1) q: vec3f, @location(2) n: vec3f, @location(3) @interpolate(flat) k: vec4f, @location(4) @interpolate(flat) turn: vec4f, @location(5) @interpolate(flat) size: f32, @location(6) @interpolate(flat) day: vec3f, @location(7) @interpolate(flat) lamp: vec3f };
fn spun(q: vec4f, v: vec3f) -> vec3f { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
@vertex fn vsLump(v: Lump) -> LumpOut { let p = v.at.xyz + spun(v.q, v.c.xyz) * v.at.w; return LumpOut(F.viewProj * vec4f(p, 1.0), p, v.c.xyz * v.at.w, v.n.xyz, v.k, v.q, v.at.w, v.day.rgb * F.dayTint.rgb * F.sunColor.w, fired(v.lamp.rgb) * F.lampTint.rgb * F.sun.w); }

fn through(c: f32) -> f32 { let k = max((c + 0.6) / 1.6, 0.0); return k * k; } // a lump is small: light comes out on its far side too
// What a wet face mirrors of the bridge front, which stands lit over this deck: the open end of
// A deck, white paint under its lamps, 199.8 m forward and 26.3 to 28.6 up, with the posts between.
fn front(p: vec3f, r: vec3f) -> vec3f {
  if (r.x > -0.05 || p.x < 200.5) { return vec3f(0.0); } let q = p + r * ((199.8 - p.x) / r.x); if (abs(q.y) > 12.0) { return vec3f(0.0); }
  // Measured in a picture of the wall itself: bright close under its three lamps, a twelfth of that between them.
  let y = vec3f(q.y) - vec3f(-4.7, -0.3, 4.9); let h = (q.z - 28.4) / 0.8; let by = dot(exp(-y * y / 1.2 - h * h), vec3f(1.0));
  return vec3f(1.0, 0.80, 0.52) * F.lampTint.rgb * F.sun.w * (0.40 + 4.8 * by) * smoothstep(26.0, 26.6, q.z) * smoothstep(28.9, 28.3, q.z);
}
fn lumpLook(f: LumpOut) -> vec3f {
  let px = length(fwidth(f.p));  let v = F.eye.xyz - f.p; let far = length(v); let d = v / far; var n = normalize(f.n); var tone = 0.5; var veil = 0.5; let seed = f.k.y * 91.7;
  // Broken faces: shells, chips, and the grain of the crystals, as far as the picture can hold them.
  var g = vec3f(0.0);
  for (var i = 0; i < 4; i++) {
    let s = min(f.size * 0.9, 0.12) * array<f32, 4>(1.0, 0.42, 0.17, 0.07)[i]; let keep = 1.0 - smoothstep(0.25, 0.8, px / s); if (keep <= 0.0) { break; }
    let e = lumps((f.q + 0.3 * s * sin(f.q.yzx * 4.0 / s)) / s + seed + f32(i) * 13.7); g += e.xyz * select(1.0, 1.0 - 2.0 * step(0.5, e.w), i < 2) * keep * array<f32, 4>(0.42, 0.34, 0.24, 0.18)[i];
    if (i == 0) { veil = e.w; } if (i == 2) { tone = mix(0.5, e.w, keep); }
  }
  let skinN = normalize(n - (g - n * dot(g, n)) * 0.42); n = normalize(n - (g - n * dot(g, n)) * 0.85); // a wet skin lies smoother than the ice under it
  let N = spun(f.turn, n); let G = spun(f.turn, normalize(f.n)); let W = spun(f.turn, skinN);
  // How far one looks through it, as through a ball of its size; and what stands inside: the grain
  // of the crystals and healed cracks, seen as white threads and sheets (crew/props/iceberg.md, the beach at Jokulsarlon).
  let dl = spun(vec4f(-f.turn.xyz, f.turn.w), d); let chord = clamp(2.0 * dot(f.q, dl), 0.0, f.size * 1.5); let thin = exp(-chord / 0.05);
  let s1 = clamp(f.size * 0.42, 0.012, 0.045); let keep1 = 1.0 - smoothstep(0.3, 0.9, px / s1); var veins = 0.30;
  if (keep1 > 0.0) { let a = lumps((f.q - dl * min(chord * 0.3, 0.03)) / s1 + seed); let b = lumps((f.q - dl * min(chord * 0.6, 0.07)) / (s1 * 0.55) + seed + 31.0); let ra = 1.0 - abs(2.0 * a.w - 1.0); let rb = 1.0 - abs(2.0 * b.w - 1.0); veins = mix(0.30, clamp(pow(ra, 6.0) * 0.9 + pow(rb, 5.0) * 0.6, 0.0, 1.0), keep1); }
  // Full of air and white, or clear, often both in one lump, with veils of bubbles between.
  let white = smoothstep(0.20, 0.95, f.k.x * 0.95 + (veil - 0.5) * 1.6); let up = f.p.z - f.k.z; let low = smoothstep(0.0, 0.09, up); // near the planks less of the sky is seen
  let open = mix(0.6, 1.0, low) * (0.72 + 0.28 * N.z) + 0.06; // its sides see the sky low down, and the planks give some back
  let air = mix(1.0, 0.12,smoothstep(0.6, 3.0, up)); // high over the deck it has the light the berg has, not the deck's
  // The light of sky and lamps as it is baked on the planks there; what comes straight from a lamp falls from where it is.
  var straight = vec3f(0.0); var on = vec3f(0.0); var into = vec3f(0.0); var glint = vec3f(0.0); var behind = vec3f(0.0); let near = lampsAt(f.p); // behind: light that shines through it at the eye
  for (var i = 0u; i < near.y; i++) {
    let k = lampGrid[near.x + i]; let L = lamps[k & 32767u]; let a = L.p.xyz - f.p; let d2 = dot(a, a); let left = 1.0 - d2 * L.p.w; if (left <= 0.0 || L.p.z < max(f.k.z, 21.2)) { continue; } // none from the rooms under the planks
    var seen = 1.0; if (k < 32768u) { seen = sees(k, vec3f(0.0, 0.0, 0.08) - a); if (seen <= 0.0) { continue; } }
    let l = a * inverseSqrt(d2); let e = L.color.rgb * F.lampTint.rgb * F.sun.w * seen * left / max(d2, 0.05) * (0.15 + 0.85 * air);
    straight +=e * max(l.z, 0.0); on += e * max(dot(N, l), 0.0); into += e * through(dot(G, l)); behind += e * pow(max(-dot(d, l), 0.0), 3.0); glint += e * min(ggx(W, d, l, 0.15, vec3f(0.02)), vec3f(12.0));
  }
  // The bridge front as a lamp as large as it is: 46 square metres of white wall.
  if (f.p.x > 201.0) {
    let a = vec3f(199.8, clamp(f.p.y * 0.6, -8.0, 8.0), 27.6) - f.p; let d2 = dot(a, a); let l = a * inverseSqrt(d2); let e = vec3f(1.0, 0.80, 0.52) * F.lampTint.rgb * F.sun.w * 1.6 * 46.0 / PI * -l.x / (d2 + 15.0) * (0.15 + 0.85 * air);
    on += e * max(dot(N, l), 0.0); into += e * through(dot(G, l)); behind += e * pow(max(-dot(d, l), 0.0), 3.0);
  }
  // The film's night has one faint light from a side, nearly as strong on the planks as the sky's own; the stays throw its shadow there.
  let sun = F.sunColor.rgb * F.sunColor.w * sunlit(f.p + vec3f(0.0, 0.0, 0.03), G, f.clip.xy, false) * air;
  let planks = (f.day + f.lamp + sun * max(F.sun.z, 0.0)) * vec3f(0.36, 0.29, 0.21); // the deck as it is lit, seen through clear ice
  on += sun * max(dot(N, F.sun.xyz), 0.0); into += sun * through(dot(G, F.sun.xyz)) * 0.6; behind += sun * pow(max(-dot(d, F.sun.xyz), 0.0), 3.0); glint += sun * min(ggx(W, d, F.sun.xyz, 0.25, vec3f(0.02)), vec3f(4.0)) * 2.0;
  // To an eye used to the dark ice is pale, not blue: as in berg.wgsl.
  let soft = (f.day + max(f.lamp - straight, vec3f(0.0))) * air; let dome = mix(vec3f(dot(soft, vec3f(0.25, 0.6, 0.15))), soft, 0.45) * 1.6;
  let skin = vec3f(0.90, 0.92, 0.93) * (0.90 + 0.35 * (tone - 0.5)); let inside = dome * open * 0.8 + into * 0.7; let nv = clamp(dot(W, d), 0.02, 1.0);
  // White ice throws all of it back. Clear ice shows the planks through it, its threads and cracks white, and a pale rim where it is thin or its far side throws the light back.
  let milk = (dome * open + on * mix(0.6, 1.0, low)) * skin + into * 0.16; let rim = pow(1.0 - nv, 2.0);
  let clear = planks * air * mix(vec3f(0.72, 0.86, 0.90), vec3f(1.0), thin) * (1.0 - veins) + inside * vec3f(0.80, 0.90, 0.93) * (veins * 0.85 + rim * 0.45);
  var c = mix(clear, milk, white) + behind * vec3f(0.70, 0.86, 0.90) * (thin * 0.45 + 0.05) * mix(1.0, 0.7, white);
  let r = reflect(-d, W); let fr = 0.018 + 0.982 * pow(1.0 - nv, 5.0) * 0.7;
  c += (f.day * 1.6 * air * select(0.3, 1.0, r.z > 0.0) + front(f.p, r)) * fr * mix(0.3, 1.0, low) + glint;
  // Cracks and crystal faces inside throw all the light back that strikes them aslant: single bright points of the bridge lamps and of the sky.
  let grain = max(0.007, px * 1.6); let cell = floor(f.q / grain); let tilt = vec3f(hash3(cell + seed), hash3(cell + seed + 7.3), hash3(cell + seed + 19.1)) - 0.5;
  let R = reflect(-d, normalize(N + spun(f.turn, tilt) * 1.5)); c += (front(f.p, R) * 0.9 * (0.15 + 0.85 * air) + f.day * air * step(0.55, R.z) * 1.6) * (1.0 - 0.65 * white) * step(0.62, hash3(cell + seed + 41.0)) * mix(0.4, 1.0, low);
  return hazed(c, f.p);
}
@fragment fn fsLump(f: LumpOut) -> @location(0) vec4f { return vec4f(min(lumpLook(f), vec3f(60000.0)), 1.0); }

// The wet round each: sea water that came with it and what little melts. What it gives is
// light over the planks; what it keeps of them stands in alpha.
struct Wet { @builtin(position) clip: vec4f, @location(0) p: vec3f, @location(1) uv: vec2f, @location(2) @interpolate(flat) k: vec4f, @location(3) @interpolate(flat) n: vec3f, @location(4) @interpolate(flat) half: f32, @location(5) @interpolate(flat) light: vec3f };
// White splinters and crushed ice thrown round each piece, finer than those that have a body: sizes of 3, 1.6 and .8 cm.
fn splinters(p: vec2f, r: f32, px: f32) -> vec2f { // how much of them, how light
  var o = vec2f(0.0, 0.8);
  for (var i = 0; i < 3; i++) {
    let s = array<f32, 3>(0.075, 0.040, 0.021)[i]; let many = array<f32, 3>(0.32, 0.60, 0.85)[i] * exp(-r * r * 0.40); let cell = floor(p / s); let h = hash3(vec3f(cell, 3.0 + f32(i))); if (h > many) { continue; }
    let h2 = hash3(vec3f(cell, 17.0 + f32(i))); let h3 = hash3(vec3f(cell, 29.0 + f32(i))); let turn = h2 * 6.283; let q = (p / s - cell - 0.5) - (vec2f(h3, h / max(many, 0.001)) - 0.5) * 0.45; let e = vec2f(q.x * cos(turn) + q.y * sin(turn), (q.y * cos(turn) - q.x * sin(turn)) * (1.2 + 1.8 * h3));
    let big = 0.12 + 0.20 * h2; let soft = max(px / s, 0.03); let c = (1.0 - smoothstep(big - soft * 0.5, big + soft, abs(e.x) * 0.6 + length(e) * 0.6)) * min(1.0, big / soft);
    if (c > o.x) { o = vec2f(c, 0.65 + 0.35 * h3); }
  }
  return o;
}
@vertex fn vsWet(@builtin(vertex_index) i: u32, @location(2) at: vec4f, @location(3) lie: vec4f, @location(4) k: vec4f, @location(5) day: vec4f, @location(6) lamp: vec4f) -> Wet {
  let uv = vec2f(f32((i << 1u) & 2u), f32(i & 2u)) - 0.0; let c = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0))[i] + uv * 0.0;
  let reach = at.w * 2.4 * step(0.001, k.w); let p = vec3f(at.xy + c * reach, k.z + 0.002 + dot(c * reach, lie.xy)); return Wet(F.viewProj * vec4f(p, 1.0), p, c * 2.4, k, normalize(vec3f(-lie.xy, 1.0)), at.w, day.rgb * F.dayTint.rgb * F.sunColor.w + fired(lamp.rgb) * F.lampTint.rgb * F.sun.w);
}
@fragment fn fsWet(f: Wet) -> @location(0) vec4f {
  let r = length(f.uv); let e = lumps(vec3f(f.p.xy * 9.0, f.k.y * 40.0)); let e2 = lumps(vec3f(f.p.xy * 31.0, 3.0)); let edge = mix(0.9, 1.75, f.k.w) + (e.w - 0.5) * 1.5 + (e2.w - 0.5) * 0.4;
  let px = length(fwidth(f.p.xy)); let shade = sunlit(f.p + vec3f(0.0, 0.0, 0.03), f.n, f.clip.xy, false); let bits = splinters(f.p.xy, r, px);
  let pool = 1.0 - smoothstep(edge - 0.12, edge + 0.06, r); let under = 1.0 - smoothstep(0.35, 1.15, r); if (pool + under + bits.x <= 0.004) { discard; }
  let v = F.eye.xyz - f.p; let d = normalize(v); let e3 = lumps(vec3f(f.p.x * 7.0, f.p.y * 26.0, 11.0)); let stands = 0.10 + 0.90 * smoothstep(0.52, 0.80, e3.w) * (1.0 - smoothstep(edge - 0.6, edge, r)); // water stands in the hollows along the planks; the rest is only damp
  let n = normalize(f.n + vec3f(e2.xy * 0.012 + e.xy * 0.02, 0.0)); let nv = clamp(dot(n, d), 0.02, 1.0); let fr = 0.02 + 0.98 * pow(1.0 - nv, 5.0);
  let q = reflect(-d, n); var c = (vec3f(0.24, 0.29, 0.37) * F.dayTint.rgb * F.sunColor.w + front(f.p, q) * 0.15 /* thin water on open grain scatters most of so small and far a mirror */) * fr * stands; let near = lampsAt(f.p + vec3f(0.0, 0.0, 0.05));
  for (var i = 0u; i < near.y; i++) {
    let k = lampGrid[near.x + i]; let L = lamps[k & 32767u]; let a = L.p.xyz - f.p; let d2 = dot(a, a); let left = 1.0 - d2 * L.p.w; if (left <= 0.0 || L.p.z < f.p.z) { continue; }
    var seen = 1.0; if (k < 32768u) { seen = sees(k, vec3f(0.0, 0.0, 0.08) - a); if (seen <= 0.0) { continue; } }
    c += L.color.rgb * F.lampTint.rgb * F.sun.w * seen * left / max(d2, 0.05) * min(ggx(n, d, a * inverseSqrt(d2), 0.15, vec3f(0.02)), vec3f(12.0));
  }
  let sunny = F.sunColor.rgb * F.sunColor.w * shade * max(F.sun.z, 0.0); let lit = f.light + sunny; let snow = mix(vec3f(dot(lit, vec3f(0.25, 0.6, 0.15))), lit, 0.6) * 0.95 * bits.y * (1.0 - 0.6 * under);
  return vec4f(min(mix(c * pool * (1.0 - under * 0.8), snow, bits.x), vec3f(60000.0)), (1.0 - 0.50 * pool * (1.0 - fr)) * (1.0 - 0.62 * under) * (1.0 - bits.x));
}
