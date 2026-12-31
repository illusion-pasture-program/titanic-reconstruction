// people: our own human at work, for bodies.ts. `main` bends his skin after his bones, once a picture; `vsBody` and `fsBody`
// (put after scene.wgsl, people-light.wgsl and crew-light.wgsl) draw him, his tool and his coal in the light of the boiler room.
struct Skin { p: vec3f, n: vec3f };
//CUT
struct Row { a: vec4f, b: vec4f, c: vec4f /* his own x, y, z in the ship */, at: vec4f /* his place; how far on to the next picture */, now: vec4u /* first row of this picture and of the next, points, his number */ };
@group(0) @binding(0) var<uniform> R: Row;
@group(0) @binding(1) var<storage, read> rest: array<f32>;   // place and way of every point, six each
@group(0) @binding(2) var<storage, read> held: array<vec4u>; // eight bones, a byte each; eight weights
@group(0) @binding(3) var<storage, read> bones: array<vec4f>; // dual quaternions, two rows a bone
@group(0) @binding(4) var<storage, read_write> out: array<u32>; // place, way (two halves a word), colour: six words a point

@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3u) {
  let k = id.x; if (k >= R.now.z) { return; } let h = held[k]; let f = R.at.w; var a = vec4f(0.0); var b = vec4f(0.0); var main_ = vec4f(0.0); var most = 0.0;
  // As `blend` of human_move.py: each bone's turn on the same side as that of the bone he has most of here.
  for (var turn = 0; turn < 2; turn++) {
    for (var j = 0u; j < 8u; j++) {
      let w = f32((h[2u + (j >> 2u)] >> (8u * (j & 3u))) & 255u) / 255.0; if (w <= 0.0) { continue; } let o = 2u * ((h[j >> 2u] >> (8u * (j & 3u))) & 255u);
      let q0 = bones[R.now.x + o]; let q1 = bones[R.now.y + o]; let s = select(1.0, -1.0, dot(q0, q1) < 0.0); let q = mix(q0, q1 * s, f); // over the end of the loop as well
      if (turn == 0) { if (w > most) { most = w; main_ = q; } continue; }
      let g = select(w, -w, dot(q, main_) < 0.0); a += g * q; b += g * mix(bones[R.now.x + o + 1u], bones[R.now.y + o + 1u] * s, f);
    }
  }
  let l = length(a); a /= l; b /= l; let v = a.xyz; let p = vec3f(rest[k * 6u], rest[k * 6u + 1u], rest[k * 6u + 2u]); let n = vec3f(rest[k * 6u + 3u], rest[k * 6u + 4u], rest[k * 6u + 5u]);
  let y = p + 2.0 * cross(v, cross(v, p) + a.w * p) + 2.0 * (a.w * b.xyz - b.w * v + cross(v, b.xyz)); let m = n + 2.0 * cross(v, cross(v, n) + a.w * n);
  let to = mat3x3f(R.a.xyz, R.b.xyz, R.c.xyz); let e = to * y + R.at.xyz; let c = normalize(to * m); let o = 6u * (R.now.w * R.now.z + k);
  out[o] = bitcast<u32>(e.x); out[o + 1u] = bitcast<u32>(e.y); out[o + 2u] = bitcast<u32>(e.z); out[o + 3u] = pack2x16snorm(c.xy); out[o + 4u] = pack2x16snorm(vec2f(c.z, 0.0)); out[o + 5u] = 0xa88f9297u; // plain clay: rough, and not very bright
}
//CUT
struct BodyOut { @builtin(position) clip: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) c: vec4f, @location(3) metal: f32 };
@vertex fn vsBody(@location(0) p: vec3f, @location(1) n: vec4f, @location(2) c: vec4f) -> BodyOut { return BodyOut(F.viewProj * vec4f(p, 1.0), p, n.xyz, c, 0.0); }
// What he holds and throws: the same few shapes, each where its row says.
@vertex fn vsHeld(@location(0) p: vec3f, @location(1) n: vec4f, @location(2) c: vec4f, @location(3) x: vec4f, @location(4) y: vec4f, @location(5) z: vec4f) -> BodyOut {
  let q = vec4f(p, 1.0); let e = vec3f(dot(x, q), dot(y, q), dot(z, q)); return BodyOut(F.viewProj * vec4f(e, 1.0), e, normalize(vec3f(dot(x.xyz, n.xyz), dot(y.xyz, n.xyz), dot(z.xyz, n.xyz))), c, n.w);
}
@fragment fn fsBody(f: BodyOut) -> @location(0) vec4f {
  let v = normalize(F.eye.xyz - f.p); var n = normalize(f.n); if (dot(n, v) < 0.0) { n = normalize(n - 1.02 * dot(n, v) * v); }
  return vec4f(misted(lightOn(f.p, n, v, pow(f.c.rgb, vec3f(2.2)), max(f.c.a, 0.3), f.metal, 0.10 * (1.0 - f.metal), 0.0, true), f.p, 1u), 1.0);
}
