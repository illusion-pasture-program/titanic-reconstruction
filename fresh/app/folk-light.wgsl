// Follows scene.wgsl and people-light.wgsl: everybody aboard, on deck and in her rooms, in the light of the place where he is.
// Each has a row of `seenSky` (folk.ts): the light that reaches him there from six sides, by day and by lamps, as
// fresh/folk/light.mjs measured it; how much of the sky he sees; where his feet are.
@group(2) @binding(5) var pWho: texture_2d<u32>;
const EACH = 20u;
fn cube(o: u32, n: vec3f) -> vec3f { let q = n * n; let to = vec3u(select(1u, 0u, n.x > 0.0), select(3u, 2u, n.y > 0.0), select(5u, 4u, n.z > 0.0)); return q.x * side1(seenSky[o + to.x]) + q.y * side1(seenSky[o + to.y]) + q.z * side1(seenSky[o + to.z]); }

@fragment fn fsFolk(@builtin(position) at: vec4f) -> PersonOut {
  let who = found(at); let albedo = who.albedo; let n = who.n; let grade = who.grade; let p = who.p; let v = who.v;
  // `found` may have taken a neighbour's point of the picture: so does this.
  let xy = vec2i(at.xy); let top = vec2i(plan.size.xy) - 1; var id = textureLoad(pWho, xy, 0).r; if (id == 0u) { var best = 0.0; for (var k = 0; k < 9; k++) { let q = clamp(xy + vec2i(k % 3 - 1, k / 3 - 1), vec2i(0), top); let d = textureLoad(pDepth, q, 0); if (d > best) { best = d; id = textureLoad(pWho, q, 0).r; } } }
  if (id == 0u) { discard; } let o = (id - 1u) * EACH; let s0 = unpack4x8unorm(seenSky[o + 12u]); let s1 = unpack4x8unorm(seenSky[o + 13u]); let within_ = seenSky[o + 14u] & 1u; let floor_ = bitcast<f32>(seenSky[o + 18u]);
  let q = n * n; let sunCol = F.sunColor.rgb * F.sunColor.w; let sideX = select(s0.y, s0.x, n.x > 0.0); let sideY = select(s0.w, s0.z, n.y > 0.0); let up = select(s1.y, s1.x, n.z > 0.0); let open = 0.25 * (s0.x + s0.y + s0.z + s0.w);
  let level = sky(normalize(vec3f(n.xy + vec2f(1e-4, 0.0), 0.35)), false); let over = sky(vec3f(0.0, 0.0, 1.0), false); let water = F.sea.rgb * F.sunColor.w;
  let sun0 = sunlit(p, n, at.xy, within_ > 0u) * smokeShade(p); let wall = cube(o, n) * F.dayTint.rgb * F.sunColor.w; let shine = fired(cube(o + 6u, n)) * F.lampTint.rgb * F.sun.w;
  var day = q.x * mix(level, water, 0.18) * sideX + q.y * mix(level, water, 0.18) * sideY + q.z * select(water, over, n.z > 0.0) * up;
  day *= F.dayTint.rgb / max(max(F.dayTint.r, max(F.dayTint.g, F.dayTint.b)), 1e-3); day = (day + wall) * (0.80 + 0.20 * n.z);
  let near_ = 0.72 + 0.28 * smoothstep(0.0, 0.55, p.z - floor_); // his own feet and hem shade each other and the floor
  let skin = smoothstep(1.25, 1.7, albedo.r / max(albedo.g, 1e-3)) * smoothstep(0.1, 0.25, albedo.r); let rough = mix(mix(0.92, 0.52, skin), 0.24, grade); let f0 = vec3f(mix(0.028, 0.045, max(grade, skin)));
  let soft = mix(vec3f(0.04), vec3f(0.24, 0.10, 0.07), skin); let bent = max((vec3f(dot(n, F.sun.xyz)) + soft) / (1.0 + soft), vec3f(0.0));
  var colour = albedo * (day * near_ + sunCol * bent * sun0) + ggx(n, v, F.sun.xyz, rough, f0) * PI * sunCol * sun0 * mix(0.35, 1.0, max(grade, skin));
  let near = lampsAt(p); let round = shine * 0.6; colour += albedo * shine * near_ * (0.86 + 0.14 * n.z);
  for (var i = 0u; i < near.y; i++) {
    let k = lampGrid[near.x + i]; let L = lamps[k & 32767u]; let d = L.p.xyz - p; let d2 = dot(d, d); let left = 1.0 - d2 * L.p.w; if (left <= 0.0) { continue; }
    let l = d * inverseSqrt(d2); var clear = 1.0; if (k < 32768u) { clear = sees(k, normalize(l) * 0.08 - d); } if (clear <= 0.0) { continue; }
    let lc = L.color.rgb * F.lampTint.rgb * F.sun.w * clear * left / max(d2, 0.09); colour += ggx(n, v, l, rough, f0) * lc * (1.0 + F.extra.w) * mix(0.35, 1.0, max(grade, skin));
  }
  let r = reflect(-v, n); let nv = max(dot(n, v), 0.02); let clearSky = mix(wall, sky(r, false), select(s1.y, s1.x, r.z > 0.0) * 0.5 + open * 0.5);
  colour += (clearSky + round) * envShare(f0, rough, max(nv, 0.25)) * mix(0.30, 1.0, max(grade, skin * 0.8)) + (day + round) * 0.035 * pow(1.0 - nv, 4.0) * (1.0 - skin);
  return PersonOut(vec4f(misted(colour, p, within_), 1.0), who.own, who.mask);
}

// The shade under whoever stands or sits: a soft round patch on the floor, laid over the ship's picture before he is.
struct Under { @builtin(position) at: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) dark: f32 };
@vertex fn vsUnder(@builtin(vertex_index) i: u32, @builtin(instance_index) id: u32) -> Under {
  let o = id * EACH; let c = vec3f(bitcast<f32>(seenSky[o + 16u]), bitcast<f32>(seenSky[o + 17u]), bitcast<f32>(seenSky[o + 18u])); let r = bitcast<f32>(seenSky[o + 19u]); let q = array<vec2f, 6>(vec2f(-1.0), vec2f(1.0, -1.0), vec2f(1.0), vec2f(-1.0), vec2f(1.0), vec2f(-1.0, 1.0))[i];
  return Under(F.viewProj * vec4f(c + vec3f(q * r, 0.012), 1.0), q, select(0.0, 0.62, r > 0.0));
}
@fragment fn fsUnder(u: Under) -> @location(0) vec4f { let d = dot(u.q, u.q); if (d > 1.0) { discard; } let k = 1.0 - d; return vec4f(vec3f(1.0 - u.dark * k * k), 1.0); }
