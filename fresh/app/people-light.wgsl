// Follows scene.wgsl: what people.wgsl has added up is laid into the picture here, in the light of the ship.
// Nobody carries baked light, so he is told what he stands in: of sun and lamps by the ship's own maps of
// them, of the sky by people-map.mjs and of the ship round him by people-light.mjs, metre by metre and to six sides.
struct Plan { size: vec4f /* picture, near plane */, map: vec4f /* corner, squares to a metre */, dims: vec4u /* squares along and across, where the sides of A deck and of the boat deck begin */ };
@group(2) @binding(0) var pDepth: texture_depth_2d;
@group(2) @binding(1) var pColour: texture_2d<f32>;
@group(2) @binding(2) var pWay: texture_2d<f32>;
@group(2) @binding(3) var<uniform> plan: Plan;
@group(2) @binding(4) var<storage, read> seenSky: array<u32>; // first the height of the boat deck at each metre of her length (as f32), then two words a square: ahead, astern, port, starboard; up, down

struct PersonOut { @location(0) c: vec4f, @builtin(frag_depth) z: f32, @builtin(sample_mask) mask: u32 };
@vertex fn vsPeople(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0, 0.0, 1.0); }

// Whoever leans over the rail is past the last square of the deck: there the light of the nearest one holds. Without
// this his arms and half his face were cut off black in a straight line.
fn overDeck(p: vec3f) -> vec3f {
  var at = p; for (var turn = 0; turn < 3; turn++) {
    let i = floor((at.xy - plan.map.xy) * plan.map.z); let boat = bitcast<f32>(seenSky[u32(clamp(i.x, 0.0, f32(plan.dims.x) - 1.0))]) - 0.3; let side = plan.dims.x * plan.dims.y; let base = plan.dims.w + side * 2u + select(side * 12u, 0u, at.z > boat);
    for (var k = 0u; k < 4u; k++) { let c = i + vec2f(f32(k & 1u), f32(k >> 1u)); if (any(c < vec2f(0.0)) || c.x >= f32(plan.dims.x) || c.y >= f32(plan.dims.y)) { continue; } let o = base + (u32(c.y) * plan.dims.x + u32(c.x)) * 12u; if ((seenSky[o + 4u] | seenSky[o + 5u] | seenSky[o + 10u] | seenSky[o + 11u]) != 0u) { return at; } }
    at.y -= sign(at.y) / plan.map.z;
  }
  return p;
}
fn skyOf(at: vec3f) -> array<f32, 6> {
  let q =(at.xy - plan.map.xy) * plan.map.z; let i = floor(q); let t = q - i; let boat = bitcast<f32>(seenSky[u32(clamp(q.x, 0.0, f32(plan.dims.x) - 1.0))]) - 0.3; let base = select(plan.dims.z, plan.dims.w, at.z > boat);
  var sum = array<f32, 6>(); var all = 0.0;
  for (var k = 0u; k < 4u; k++) {
    let d = vec2f(f32(k & 1u), f32(k >> 1u)); let c = i + d; if (any(c < vec2f(0.0)) || c.x >= f32(plan.dims.x) || c.y >= f32(plan.dims.y)) { continue; }
    let o = base + (u32(c.y) * plan.dims.x + u32(c.x)) * 2u; let a = seenSky[o]; let b = seenSky[o + 1u]; if ((a | b) == 0u) { continue; }
    let w = abs(1.0 - d.x - t.x) * abs(1.0 - d.y - t.y) + 1e-3; all += w; let A = unpack4x8unorm(a); let B = unpack4x8unorm(b); sum[0] += w * A.x; sum[1] += w * A.y; sum[2] += w * A.z; sum[3] += w * A.w; sum[4] += w * B.x; sum[5] += w * B.y;
  }
  if (all <= 0.0) { return array<f32, 6>(0.5, 0.5, 0.5, 0.5, 0.6, 0.0); } for (var k = 0; k < 6; k++) { sum[k] /= all; } return sum;
}

// What the ship round him sends a face that looks along n: by day, and by her lamps. people-light.mjs measured it, in `rgbe`.
fn glowOf(at: vec3f, n: vec3f) -> mat2x3f {
  let q = (at.xy - plan.map.xy) * plan.map.z; let i = floor(q); let t = q - i; let side = plan.dims.x * plan.dims.y; let boat = bitcast<f32>(seenSky[u32(clamp(q.x, 0.0, f32(plan.dims.x) - 1.0))]) - 0.3; let base = plan.dims.w + side * 2u + select(side * 12u, 0u, at.z > boat);
  let to = vec3u(select(1u, 0u, n.x > 0.0), select(3u, 2u, n.y > 0.0), select(5u, 4u, n.z > 0.0)); let by = n * n; var day = vec3f(0.0); var lamp = vec3f(0.0); var all = 0.0;
  for (var k = 0u; k < 4u; k++) {
    let d = vec2f(f32(k & 1u), f32(k >> 1u)); let c = i + d; if (any(c < vec2f(0.0)) || c.x >= f32(plan.dims.x) || c.y >= f32(plan.dims.y)) { continue; }
    let o = base + (u32(c.y) * plan.dims.x + u32(c.x)) * 12u; if ((seenSky[o + 4u] | seenSky[o + 5u] | seenSky[o + 10u] | seenSky[o + 11u]) == 0u) { continue; }
    let w = abs(1.0 - d.x - t.x) * abs(1.0 - d.y - t.y) + 1e-3; all += w; for (var a = 0u; a < 3u; a++) { day += w * by[a] * side1(seenSky[o + to[a]]); lamp += w * by[a] * side1(seenSky[o + 6u + to[a]]); }
  }
  return mat2x3f(day / max(all, 1e-6), lamp / max(all, 1e-6));
}
fn side1(v: u32) -> vec3f { return rgbe(unpack4x8unorm(v)); }

// No cloth and no leather is as black as some of theirs was painted (.1 to .6 percent: an officer stood there like a hole).
// Black velvet gives back about 2 percent, other black cloth 2.5: swatches in Unity's guide "Dark Dielectric Materials".
fn worn(c: vec3f) -> vec3f { let l = max(dot(c, vec3f(0.3, 0.5, 0.2)), 1e-5); let to = sqrt(l * l + 0.025 * 0.025); return mix(vec3f(to), c * to / l, clamp(l / to, 0.35, 1.0)); }

// Whoever is in this point of the picture: also for crew-light.wgsl.
struct Found { albedo: vec3f, n: vec3f, grade: f32, p: vec3f, v: vec3f, own: f32, mask: u32 };
fn found(at: vec4f) -> Found {
  let xy = vec2i(at.xy); let top = vec2i(plan.size.xy) - 1; var has = array<f32, 9>(); var any_ = false;
  for (var k = 0; k < 9; k++) { let q = clamp(xy + vec2i(k % 3 - 1, k / 3 - 1), vec2i(0), top); has[k] = textureLoad(pDepth, q, 0); if (has[k] > 0.0) { any_ = true; } }
  if (!any_) { discard; }
  // The outline runs between the points: each of the four samples asks the four points round it.
  var mask = 0u; let place = array<vec2f, 4>(vec2f(-0.125, -0.375), vec2f(0.375, -0.125), vec2f(-0.375, 0.125), vec2f(0.125, 0.375));
  for (var s = 0u; s < 4u; s++) {
    let o = place[s]; let sx = select(-1, 1, o.x > 0.0); let sy = select(-1, 1, o.y > 0.0); let w = abs(o); let h = vec4f(has[4], has[4 + sx], has[4 + 3 * sy], has[4 + sx + 3 * sy]) ;
    if (dot(step(vec4f(1e-9), h), vec4f((1.0 - w.x) * (1.0 - w.y), w.x * (1.0 - w.y), (1.0 - w.x) * w.y, w.x * w.y)) >= 0.5) { mask |= 1u << s; }
  }
  if (mask == 0u) { discard; }
  var from_ = xy; var depth = has[4]; if (depth <= 0.0) { for (var k = 0; k < 9; k++) { if (has[k] > depth) { depth = has[k]; from_ = clamp(xy + vec2i(k % 3 - 1, k / 3 - 1), vec2i(0), top); } } }
  let c = textureLoad(pColour, from_, 0); let w = textureLoad(pWay, from_, 0); let albedo = worn(c.rgb / max(c.a, 1e-6)); let n = normalize(w.xyz + vec3f(0.0, 0.0, 1e-7)); let grade = clamp(w.w / max(c.a, 1e-6), 0.0, 1.0);
  let z = 0.05 / depth; let own = plan.size.z / z; let ndc = (vec2f(from_) + 0.5) / plan.size.xy * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0); let P = F.invProj * vec4f(ndc, own, 1.0); let p = P.xyz / P.w; let v = normalize(F.eye.xyz - p);
  return Found(albedo, n, grade, p, v, own, mask);
}

@fragment fn fsPeople(@builtin(position) at: vec4f) -> PersonOut {
  let who = found(at); let albedo = who.albedo; let n = who.n; let grade = who.grade; let p = who.p; let v = who.v; let own = who.own; let mask = who.mask;
  let on = overDeck(p); let S = skyOf(on); let q = n * n; let sunCol = F.sunColor.rgb * F.sunColor.w;
  let sideX = select(S[1], S[0], n.x > 0.0); let sideY = select(S[3], S[2], n.y > 0.0); let up = select(S[5], S[4], n.z > 0.0);
  let level = sky(normalize(vec3f(n.xy + vec2f(1e-4, 0.0), 0.35)), false); let over = sky(vec3f(0.0, 0.0, 1.0), false); let water = F.sea.rgb * F.sunColor.w;
  let sun0 = sunlit(p, n, at.xy, false) * smokeShade(p); let open = 0.25 * (S[0] + S[1] + S[2] + S[3]);
  // What the deck and the white house beside him give back, as measured there, and the sky and the sea past them.
  let given = glowOf(on, n); let wall = given[0] * F.dayTint.rgb * F.sunColor.w; let shine = fired(given[1]) * F.lampTint.rgb * F.sun.w;
  var day = q.x * mix(level, water, 0.18) * sideX + q.y * mix(level, water, 0.18) * sideY + q.z * select(water, over, n.z > 0.0) * up;
  // Under the chin, the arms and the brim less of it arrives; what lies that way is told by the direction alone.
  day *= F.dayTint.rgb / max(max(F.dayTint.r, max(F.dayTint.g, F.dayTint.b)), 1e-3); day = (day + wall) * (0.80 + 0.20 * n.z);
  let skin = smoothstep(1.25, 1.7, albedo.r / max(albedo.g, 1e-3)) * smoothstep(0.1, 0.25, albedo.r); let rough = mix(mix(0.92, 0.52, skin), 0.24, grade); let f0 = vec3f(mix(0.028, 0.045, max(grade, skin)));
  // Light goes a little way into cloth and farther into skin: there the edge of the shade is soft and warm.
  let soft = mix(vec3f(0.04), vec3f(0.24, 0.10, 0.07), skin); let bent = max((vec3f(dot(n, F.sun.xyz)) + soft) / (1.0 + soft), vec3f(0.0));
  var colour = albedo * (day + sunCol * bent * sun0) + ggx(n, v, F.sun.xyz, rough, f0) * PI * sunCol * sun0 * mix(0.35, 1.0, max(grade, skin));

  // The lamps: how much light they send is measured with the rest, for only those near enough to glint are in the list here.
  let near = lampsAt(p); let round = shine * 0.6; colour += albedo * shine;
  for (var i = 0u; i < near.y; i++) {
    let k = lampGrid[near.x + i]; let L = lamps[k & 32767u]; let d = L.p.xyz - p; let d2 = dot(d, d); let left = 1.0 - d2 * L.p.w; if (left <= 0.0) { continue; }
    let l = d * inverseSqrt(d2); var clear = 1.0; if (k < 32768u) { clear = sees(k, normalize(l) * 0.08 - d); } if (clear <= 0.0) { continue; }
    let lc = L.color.rgb * F.lampTint.rgb * F.sun.w * clear * left / max(d2, 0.09); colour += ggx(n, v, l, rough, f0) * lc * (1.0 + F.extra.w) * mix(0.35, 1.0, max(grade, skin));
  }
  let r = reflect(-v, n); let nv = max(dot(n, v), 0.02); let clearSky = mix(wall, sky(r, false), select(S[5], S[4], r.z > 0.0) * 0.5 + open * 0.5);
  colour += (clearSky + round) * envShare(f0, rough, max(nv, 0.25)) * mix(0.30, 1.0, max(grade, skin * 0.8)) + (day + round) * 0.035 * pow(1.0 - nv, 4.0) * (1.0 - skin); // and the nap of wool against the light
  return PersonOut(vec4f(misted(colour, p, 0u), 1.0), own, mask);
}
