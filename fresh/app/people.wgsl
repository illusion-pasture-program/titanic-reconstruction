// Draws everybody on deck. Each is a skin of small round patches (PromenadeLab), 32 bytes apiece. `lay` carries
// them along with his joints and finds the ellipse each makes in the picture; `front` draws those as depth; `mix`
// adds up the colours and directions of all that lie at the front, softly, so that no patch shows; `light` lays the
// result into the ship's picture, in the ship's own light. That one stands in people-light.wgsl, after scene.wgsl.
struct Patch { x: f32, y: f32, z: f32, rgba: u32, a: u32, b: u32, r: u32, joints: u32 };
struct Splat { x: f32, y: f32, z: f32, l: u32, m: u32, slope: u32, n: u32, c: u32 }; // place in the picture and depth; its shape; thickness; depth across it; direction; colour
struct Eye {
  view: mat4x4f, lens: vec4f /* of the projection: x, y, and its middle */, size: vec4f /* picture; focal length in points; 1 for the sun, whose rays are level */,
  room: vec4u /* splats there is room for, 1 to dye their clothes, first job, jobs */, push: vec4f /* for the sun: scale and place of its depth, how much farther from it, points to a metre */,
};
struct Args { n: atomic<u32>, one: u32, first: u32, base: u32 };
@group(0) @binding(0) var<uniform> E: Eye;
@group(0) @binding(1) var<storage, read> jobs: array<vec4u>; // person and model, first patch, one after the last, first of this level
@group(0) @binding(2) var<storage, read> patches: array<Patch>;
@group(0) @binding(3) var<storage, read> poses: array<mat4x4f>;
@group(0) @binding(4) var<storage, read_write> splats: array<Splat>;
@group(0) @binding(5) var<storage, read_write> args: Args;
@group(0) @binding(6) var moved: texture_3d<f32>; // skirts and long coats, one stride of real cloth: by place round, place down, moment
@group(0) @binding(7) var turnedBy: texture_3d<f32>;
@group(0) @binding(8) var smp: sampler;
@group(0) @binding(9) var<storage, read> coal: array<vec4f>; // for men at work (crew.ts): lump by lump, picture by picture, its place and whether it is there, and how it is turned
@group(0) @binding(10) var<storage, read> cut: array<vec4u>; // how each one's clothes are cut, and where they lie now: people-arms.wgsl
@group(0) @binding(11) var<storage, read> lies: array<vec4u>;
const JOINTS = 77u; const SLEEVE = 77u; // the first number that no joint has: 77 an arm, 78 a trouser leg, 79 the trunk
const LUMPS = 42u; const BARE = vec2u(888u, 1779u); // lumps in a row; rows of the recorded clothes that are bare arms: bare_rows in walk.py
// Men at work say so with joint 38, which also has the moment of their clothes, of their coal, and how long the work is.
fn works(k: u32) -> bool { return poses[k + 38u][3].w > 1.5; }

fn quat(m: mat3x3f) -> vec4f {
  let t = m[0].x + m[1].y + m[2].z;
  if (t > 0.0) { let s = 2.0 * sqrt(1.0 + t); return vec4f(m[1].z - m[2].y, m[2].x - m[0].z, m[0].y - m[1].x, 0.25 * s * s) / s; }
  if (m[0].x > m[1].y && m[0].x > m[2].z) { let s = 2.0 * sqrt(1.0 + m[0].x - m[1].y - m[2].z); return vec4f(0.25 * s * s, m[0].y + m[1].x, m[2].x + m[0].z, m[1].z - m[2].y) / s; }
  if (m[1].y > m[2].z) { let s = 2.0 * sqrt(1.0 + m[1].y - m[0].x - m[2].z); return vec4f(m[0].y + m[1].x, 0.25 * s * s, m[1].z + m[2].y, m[2].x - m[0].z) / s; }
  let s = 2.0 * sqrt(1.0 + m[2].z - m[0].x - m[1].y); return vec4f(m[2].x + m[0].z, m[1].z + m[2].y, 0.25 * s * s, m[0].y - m[1].x) / s;
}
fn three(m: mat4x4f) -> mat3x3f { return mat3x3f(m[0].xyz, m[1].xyz, m[2].xyz); }
fn turnOf(q: vec4f) -> mat3x3f {
  let v = q.xyz * 2.0; let x = v * q.x; let y = v * q.w; let yy = v.y * q.y; let yz = v.y * q.z; let zz = v.z * q.z;
  return mat3x3f(vec3f(1.0 - yy - zz, x.y + y.z, x.z - y.y), vec3f(x.y - y.z, 1.0 - x.x - zz, yz + y.x), vec3f(x.z + y.y, yz - y.x, 1.0 - x.x - yy));
}
fn whole(m: mat3x3f, t: vec3f) -> mat4x4f { return mat4x4f(vec4f(m[0], 0.0), vec4f(m[1], 0.0), vec4f(m[2], 0.0), vec4f(t, 1.0)); }
// Between two joints as dual quaternions (Kavan and others, 2007), so that a bent limb keeps its thickness.
fn round_(A: mat4x4f, B: mat4x4f, w: f32) -> mat4x4f {
  let a = quat(three(A)); var b = quat(three(B)); let s = A[3].xyz; let t = B[3].xyz - s; var d = 0.5 * vec4f(b.w * t + cross(t, b.xyz), -dot(t, b.xyz));
  if (dot(a, b) < 0.0) { b = -b; d = -d; }
  var q = mix(a, b, w); d *= w; let n = 1.0 / length(q); q *= n; d *= n; return whole(turnOf(q), s + 2.0 * (q.w * d.xyz - d.w * q.xyz + cross(q.xyz, d.xyz)));
}
fn limb(x: u32, y: u32) -> bool {
  return ((x == 9u || x == 10u || x == 12u || x == 13u || x == 5u || x == 6u) && (y == x + 1u || (x < 7u && y == x + 2u))) || (x == 0u && (y == 9u || y == 12u)) || ((x == 11u || x == 14u) && (y == 23u || y == 24u));
}
fn plain(A: mat4x4f, B: mat4x4f, w: f32) -> mat4x4f { return mat4x4f(mix(A[0], B[0], w), mix(A[1], B[1], w), mix(A[2], B[2], w), mix(A[3], B[3], w)); }
fn real(i: u32) -> vec3f { return bitcast<vec3f>(cut[i].xyz); }
var<private> facing_: mat3x3f; // how the cloth is turned where the last patch lay
var<private> onCloth: bool; // and whether it was asked for
fn facingOf(v: u32) -> vec3f { let o = unpack2x16snorm(v); let z = 1.0 - abs(o.x) - abs(o.y); return vec3f(o - max(-z, 0.0) * select(vec2f(1.0), vec2f(-1.0), o < vec2f(0.0)), z); }
// A patch of what is worn over a solid body: `armed` in dance.glsl. pair: 0 his arms, 1 trouser legs, 2 the trunk, 3 a skirt or long coat; rows: how many rows the place down is told over, less one.
fn armed(e: Patch, at: vec3f, id: u32, model: u32, pair: u32, rows: f32) -> mat4x4f {
  onCloth = true; let head = cut[model + 24u * pair]; var u = f32((e.joints >> 8u) & 4095u) / 4096.0 * 28.0; var v = f32(e.joints >> 20u) / 4095.0 * rows; var row = min(u32(v), u32(rows) - 1u); if (row == 31u) { row = select(32u, 30u, v < 31.5); }
  let arm = row / 32u; let c = u32(u) % 28u; let d = (c + 1u) % 28u; row -= 32u * arm; u = fract(u); v = clamp(v - f32(32u * arm + row), 0.0, 1.0);
  let i = array<u32, 4>(row * 28u + c, row * 28u + d, row * 28u + 28u + c, row * 28u + 28u + d); let block = head.x + arm * (1792u + 3u * head.y + head.y * 448u); let lie = (id * 6u + select(2u * pair + arm, 5u, pair == 3u)) * 896u;
  let w = array<f32, 4>((1.0 - u) * (1.0 - v), u * (1.0 - v), (1.0 - u) * v, u * v); var p: array<vec3f, 4>; var q: array<vec3f, 4>; var n = vec3f(0.0); var m = vec3f(0.0); var g = vec3f(0.0); var h = vec3f(0.0);
  for (var k = 0u; k < 4u; k++) { q[k] = real(block + 2u * i[k]); let l = lies[lie + i[k]]; p[k] = bitcast<vec3f>(l.xyz); m += w[k] * real(block + 2u * i[k] + 1u); n += w[k] * facingOf(l.w); g += w[k] * p[k]; h += w[k] * q[k]; }
  n = normalize(n); m = normalize(m); let t0 = mix(p[1] - p[0], p[3] - p[2], v); let t1 = mix(p[2] - p[0], p[3] - p[1], u); let f0 = mix(q[1] - q[0], q[3] - q[2], v); let f1 = mix(q[2] - q[0], q[3] - q[1], u);
  // Across itself the cloth keeps its thickness: by the way this cell lies, not the smoothed one, or what leans is drawn to a needle.
  let t2 = normalize(cross(t0, t1) + 1e-9 * n); let f2 = normalize(cross(f0, f1) + 1e-9 * m); let det = dot(cross(f0, f1), f2);
  var F = mat3x3f(t0, t1, t2) * transpose(mat3x3f(cross(f1, f2) / det, cross(f2, f0) / det, cross(f0, f1) / det)); let most = max(length(F[0]), max(length(F[1]), length(F[2]))); if (most > 3.0) { F = F * (3.0 / most); }
  let a = normalize(t1 - n * dot(n, t1)); let b = normalize(f1 - m * dot(m, f1)); facing_ = mat3x3f(a, cross(n, a), n) * transpose(mat3x3f(b, cross(m, b), m));
  return whole(F, g + facing_ * (at - h) - F * at); // what lies off the grid, a seam's inside, turns with the cloth but is not drawn away from it
}
fn skin(e: Patch, p: vec3f, k: u32, model: u32) -> mat4x4f {
  let info = e.joints; let one = info & 255u; let coat = one == 42u; onCloth = false; if (one >= SLEEVE) { return armed(e, p, k / JOINTS, model, one - SLEEVE, 63.0); }
  if (coat || one == 3u) {
    // As it hangs: over solid legs (skirt_give.py), or else her hips carry it, the less the lower down. As she walks: the recorded cloth. Between the two by how much of a walk it is.
    var deck = poses[k + 3u]; let phase = deck[0].w; let behind = deck[1].w; let ahead = deck[2].w; deck[0].w = 0.0; deck[1].w = 0.0; deck[2].w = 0.0; let go = poses[k + 4u][0].w;
    let low = clamp(1.0 - p.y / 0.89, 0.0, 1.0); var hang = plain(poses[k], deck, low); if (go < 1.0 && cut[model + 72u].y > 0u) { hang = armed(e, p, k / JOINTS, model, 3u, 31.0); } if (go <= 0.0) { return hang; }
    let size = vec3f(textureDimensions(moved)); let half_ = 0.5 * size.y;
    let at = vec3f(f32((info >> 8u) & 4095u) / 4096.0 * size.x + 0.5, f32(info >> 20u) / 4095.0 * (half_ - 1.0) + 0.5 + select(0.0, half_, coat), phase * size.z + 0.5) / size;
    var place = p + textureSampleLevel(moved, smp, at, 0.0).xyz; place.x += select(ahead, behind, place.z < 0.0) * place.z * place.z * low;
    let turn = turnOf(normalize(textureSampleLevel(turnedBy, smp, at, 0.0))); let walk = deck * whole(turn, place - turn * p); if (go >= 1.0) { return walk; }
    if (onCloth) { let W = three(walk); facing_ = mat3x3f(mix(facing_[0], W[0], go), mix(facing_[1], W[1], go), mix(facing_[2], W[2], go)); } return plain(hang, walk, go);
  }
  let busy = works(k); let c = vec2u((info >> 8u) & 4095u, info >> 20u);
  if (busy && one == 40u) { // shirt, sleeves, bare arms, trousers: recorded for the whole of the work (sleeve_cloth.py)
    let size = vec3f(textureDimensions(moved)); let at = vec3f(f32(c.x) / 4096.0 * size.x + 0.5, f32(c.y) / 4095.0 * (size.y - 1.0) + 0.5, poses[k + 38u][0].w + 0.5) / size;
    let turn = turnOf(normalize(textureSampleLevel(turnedBy, smp, at, 0.0))); return poses[k + 1u] * whole(turn, p + textureSampleLevel(moved, smp, at, 0.0).xyz - turn * p);
  }
  if (busy && one == 41u) { // a lump on his shovel or on its way into the fire (coal.py), in his own place and not his chest's
    var deck = poses[k + 38u]; let t = deck[1].w; let first = deck[2].w; let frames = deck[3].w; deck[0].w = 0.0; deck[1].w = 0.0; deck[2].w = 0.0; deck[3].w = 1.0;
    let i = c.y * LUMPS + c.x; let rest = vec3f((f32(i % 14u) - 6.5) * 0.1, (f32(i / 14u) + 3.5) * 0.1, 0.55); let row = 4u * LUMPS;
    if (first < 0.0) { return whole(mat3x3f(), vec3f(0.0, 0.0, -900.0)); }
    let f = 2u * ((u32(first) + u32(t)) * row + i); let g = 2u * ((u32(first) + (u32(t) + 1u) % u32(frames)) * row + i); let a = coal[f]; let b = coal[g]; var u = fract(t); if (a.w < 0.5) { u = 1.0; } else if (b.w < 0.5) { u = 0.0; }
    if (mix(a.w, b.w, u) < 0.5) { return whole(mat3x3f(), vec3f(0.0, 0.0, -900.0)); }
    let q = coal[f + 1u]; var r = coal[g + 1u]; if (dot(q, r) < 0.0) { r = -r; } let turn = turnOf(normalize(mix(q, r, u))); return deck * whole(turn, mix(a.xyz, b.xyz, u) - turn * rest);
  }
  let A = poses[k + min(one, JOINTS - 1u)]; if (info < 65536u) { return A; }
  let two = (info >> 8u) & 255u; let w = f32(info >> 16u) / 65535.0; let B = poses[k + min(two, JOINTS - 1u)]; if (w < 0.999 && !busy && limb(one, two)) { return round_(A, B, w); } return plain(A, B, w);
}
// The same cut in another dye, so that two of a kind are not twins: `dyed` in dance.glsl.
fn dyed(c: vec3f, id: u32, model: u32, bone: u32, at: vec3f) -> vec3f {
  var x = (id + 1u) * 2654435761u; x ^= x >> 15u; x *= 2246822519u; x ^= x >> 13u;
  if (bone == 2u) {
    if (model == 2u || model == 3u || model > 7u) { return c; }
    let woman = model == 1u || model > 5u; let eye = select(1.645, 1.549, woman); let l = dot(c, vec3f(0.3, 0.5, 0.2));
    let on = (1.0 - smoothstep(0.075, 0.15, l)) * max(smoothstep(0.024, 0.034, at.y - eye), (1.0 - smoothstep(0.015, 0.035, at.z - select(0.012, 0.040, woman))) * (1.0 - smoothstep(0.05, 0.085, l)));
    let k = (x >> 17u) % 6u; var to = c;
    if (model == 4u) { if (k > 1u) { to = c * select(select(2.8, 0.55, k == 4u), 1.7, k < 4u); } }
    else if (k == 2u) { to = c * vec3f(2.1, 1.8, 1.5); } else if (k == 3u) { to = c * vec3f(4.0, 3.25, 2.3); } else if (k == 4u) { to = c * vec3f(2.4, 1.38, 0.9); }
    else if (k == 5u) { to = select(c * vec3f(0.55, 0.52, 0.52), vec3f(l) * vec3f(2.7, 2.7, 2.75), model == 7u); }
    return mix(c, to, on);
  }
  if (model == 0u || model == 3u || model == 4u || model == 5u || model == 10u) { return c; }
  let k = x % 5u; let shade = 0.84 + 0.32 * f32((x >> 8u) & 255u) / 255.0; let high = max(c.r, max(c.g, c.b)) + 0.002; let low = min(c.r, min(c.g, c.b)); let l = dot(c, vec3f(0.3, 0.5, 0.2)); var on = 0.0; var to = c;
  if (model == 1u || model == 6u) {
    on = smoothstep(1.10, 1.45, (c.b + 0.002) / (c.g + 0.002));
    if (k == 1u) { to = mix(vec3f(l), c.grb, 0.72) * vec3f(0.9, 0.85, 0.9); } else if (k == 2u) { to = select(mix(vec3f(l), c.brg, 0.75) * vec3f(1.0, 0.8, 1.0), l * vec3f(3.0, 2.35, 0.75), model == 6u); } else if (k == 3u) { to = mix(vec3f(l), c.gbr, 0.5) * vec3f(1.0, 0.9, 0.8); } else if (k == 4u) { to = mix(vec3f(l), c.bgr, 0.6); }
  } else {
    var by = array<vec3f, 5>(vec3f(1.0), vec3f(1.35, 0.98, 0.70), vec3f(0.55, 0.72, 1.25), vec3f(0.50, 0.50, 0.52), vec3f(0.92, 0.98, 0.74));
    on = (1.0 - smoothstep(0.25, 0.45, (high - low) / high)) * (1.0 - smoothstep(0.16, 0.30, high));
    if (model == 7u) { on = smoothstep(0.78, 0.92, (c.b + 0.002) / (c.g + 0.002)) * smoothstep(1.12, 1.35, (c.r + 0.002) / (c.g + 0.002)); by = array<vec3f, 5>(vec3f(1.0), vec3f(0.60, 1.18, 1.65), vec3f(1.10, 1.62, 1.25), vec3f(0.62, 1.35, 1.02), vec3f(0.80, 0.95, 1.50)); }
    if (model == 8u) { on = 1.0 - smoothstep(0.22, 0.42, (high - low) / high); by = array<vec3f, 5>(vec3f(1.0), vec3f(1.05, 0.88, 0.66), vec3f(0.46, 0.56, 0.80), vec3f(0.58, 0.46, 0.42), vec3f(0.34, 0.36, 0.42)); }
    if (model == 9u) { on = smoothstep(1.15, 1.5, (c.g + 0.002) / (c.b + 0.002)) * smoothstep(0.74, 0.86, (c.g + 0.002) / (c.r + 0.002)); by = array<vec3f, 5>(vec3f(1.0), vec3f(1.40, 0.92, 0.95), vec3f(0.95, 0.97, 2.0), vec3f(0.27, 0.35, 1.15), vec3f(0.52, 0.50, 1.05)); }
    to = c * by[k];
  }
  return mix(c, to * shade, on);
}

@compute @workgroup_size(128) fn lay(@builtin(workgroup_id) g: vec3u, @builtin(local_invocation_index) i: u32) {
  let block = g.x + g.y * 16384u; if (block >= E.room.w) { return; }
  let job = jobs[E.room.z + block]; let index = job.y + i; if (index >= job.z) { return; }
  let e = patches[index]; let p0 = vec3f(e.x, e.y, e.z); let id = job.x & 0xffffu; let model = job.x >> 16u; let k = id * JOINTS; let joint = skin(e, p0, k, model); let sun = E.size.w > 0.5;
  let n0 = vec3f(unpack2x16float(e.a), unpack2x16float(e.b & 0xffffu).x); let u0 = normalize(cross(n0, select(vec3f(1.0, 0.0, 0.0), vec3f(0.0, 1.0, 0.0), abs(n0.y) < 0.9))); let v0 = cross(n0, u0);
  // At shoulder and elbow the cloth is drawn out between two joints, and its patches with it: `drawn` in dance.glsl.
  var M = three(joint); let stretched = (e.b >> 16u) != 0u; var N0 = M * n0; let r0 = unpack2x16float(e.r); var longest = r0.x;
  if (stretched) {
    let t = unpack4x8snorm(e.b).zw * 16.0; let w = f32(e.joints >> 16u) / 65535.0; let one = e.joints & 255u; let A = poses[k + min(one, JOINTS - 1u)]; let B = poses[k + min((e.joints >> 8u) & 255u, JOINTS - 1u)]; let at = vec4f(p0, 1.0); var way: vec3f;
    if (one == 1u || works(k)) { way = (B * at - A * at).xyz; } else { let d = select(0.02, -0.02, w > 0.5); way = ((round_(A, B, w + d) * at) - joint * at).xyz / d; }
    let slope = t.x * u0 + t.y * v0; M = mat3x3f(M[0] + way * slope.x, M[1] + way * slope.y, M[2] + way * slope.z); N0 = cross(M * u0, M * v0) * select(1.0, -1.0, determinant(three(joint)) < 0.0) /* a left-handed man is a mirror's */; longest *= sqrt(max(1.0, dot(M[0], M[0]) + dot(M[1], M[1]) + dot(M[2], M[2]) - 1.0));
  }
  if (onCloth) { N0 = facing_ * n0; longest *= sqrt(max(1.0, dot(M[0], M[0]) + dot(M[1], M[1]) + dot(M[2], M[2]) - 1.0)); }
  let plumb = poses[k + 5u]; let tilt = vec2f(plumb[0].w, plumb[1].w); var world = (joint * vec4f(p0, 1.0)).xyz; world += vec3f(tilt * (world.z - plumb[2].w), 0.0);
  M[0] += vec3f(tilt * M[0].z, 0.0); M[1] += vec3f(tilt * M[1].z, 0.0); M[2] += vec3f(tilt * M[2].z, 0.0); N0.z -= dot(tilt, N0.xy);
  let V = three(E.view); let p = (E.view * vec4f(world, 1.0)).xyz; var z = -p.z; let f = E.size.z; let size = E.size.xy;
  if (!sun && z < 0.08) { return; }
  var N = normalize(V * N0); var at: vec2f; var U = V * (M * u0); var W = V * (M * v0); var slope = vec2f(0.0);
  if (sun) {
    let c = vec2f(p.x * E.lens.x + E.lens.z, p.y * E.lens.y + E.lens.w); at = (vec2f(c.x, -c.y) * 0.5 + 0.5) * size;
    let R = max(r0.x * 1.15 * E.push.w, 0.75); if (any(at < vec2f(-R)) || any(at > size + R)) { return; }
    let i0 = atomicAdd(&args.n, 3u) / 3u; if (i0 >= E.room.x) { return; }
    splats[i0] = Splat(at.x, at.y, z * E.push.x + E.push.y + E.push.z, pack2x16float(vec2f(R, 0.0)), pack2x16float(vec2f(R, 0.0)), 0u, 0u, 0u); return;
  }
  if (dot(N, -p) < 0.0) { N = -N; } // open cloth is seen from both sides
  let facing = dot(N, -p); let c = vec2f(p.x * E.lens.x / z - E.lens.z, p.y * E.lens.y / z - E.lens.w); at = (vec2f(c.x, -c.y) * 0.5 + 0.5) * size;
  let r = r0 * mix(1.10, 0.85, smoothstep(1.5, 2.4, z)); longest *= 1.1; let limit = longest * 1.13 * (f / z) * sqrt(1.0 + p.xy * p.xy / (z * z)) + 0.58;
  // Beside the lens a patch is drawn out without end: what lies well outside the picture is none of it.
  if (any(abs(at - 0.5 * size) > 0.5 * size + min(limit, vec2f(0.06 * size.x)))) { return; }
  U *= r.x; W *= r.y; var a = (U.xy + p.xy * U.z / z) * f / z; var b = (W.xy + p.xy * W.z / z) * f / z; a.y = -a.y; b.y = -b.y;
  let d = a * a + b * b + 0.32; let xy = a.x * a.y + b.x * b.y; let l1 = sqrt(d.x); let l2 = xy / l1; let l3 = sqrt(max(d.y - l2 * l2, 1e-4));
  slope = clamp(N.xy * (z * z / (max(facing, 0.16 * z) * f)), vec2f(-0.03), vec2f(0.03)); slope.y = -slope.y;
  let layer = (e.rgba >> 24u) & 31u; z = max(0.05, z - f32(layer) * 0.001);
  var colour = pow(unpack4x8unorm(e.rgba).rgb, vec3f(2.2)); if (E.room.y > 0u && layer != 14u) { colour = dyed(colour, id, model, e.joints & 255u, p0); }
  var S = normalize(N0); let toEye = normalize(transpose(V) * -p); let look = dot(S, toEye); // on the outline a surface leans only a little past edge-on
  if (look < 0.0) { S = select(normalize(S - look * toEye), -S, look < -0.35); }
  // For men at work this says what it is, not how it shines: cloth 0, leather .3, skin .6, steel and coal 1. crew-light.wgsl reads it.
  var kind = f32(e.rgba >> 29u) / 7.0; if (works(k)) { let j = e.joints & 255u; let y = e.joints >> 20u; kind = select(select(select(0.0, 0.3, j == 11u || j == 14u || j == 23u || j == 24u), 0.6, j == 2u || j == 21u || j == 22u || j >= 43u || (j == 40u && y >= BARE.x && y < BARE.y)), 1.0, j == 25u || j == 41u); }
  let i0 = atomicAdd(&args.n, 3u) / 3u; if (i0 >= E.room.x) { return; }
  let o = S.xy / (abs(S.x) + abs(S.y) + abs(S.z)); let oct = select(o, (1.0 - abs(o.yx)) * select(vec2f(-1.0), vec2f(1.0), o >= vec2f(0.0)), S.z < 0.0);
  splats[i0] = Splat(at.x, at.y, z, pack2x16float(vec2f(l1, l2)), pack2x16float(vec2f(l3, clamp(r.x * 1.25, 0.002, 0.012))), pack2x16float(slope), pack2x16snorm(oct), pack4x8unorm(vec4f(pow(min(colour, vec3f(1.0)), vec3f(1.0 / 2.2)), kind)));
}
// More than there is room for is left away.
@compute @workgroup_size(1) fn close() { args.one = 1u; if (atomicLoad(&args.n) > E.room.x * 3u) { atomicStore(&args.n, E.room.x * 3u); } }

@group(1) @binding(0) var<uniform> D: Eye;
@group(1) @binding(1) var<storage, read> laid: array<Splat>;
@group(1) @binding(2) var before: texture_depth_2d;
struct Out { @builtin(position) clip: vec4f, @location(0) q: vec2f, @location(1) z: f32, @location(2) @interpolate(flat) thick: f32, @location(3) @interpolate(flat) n: vec3f, @location(4) @interpolate(flat) c: vec4f };
const CORNER = array<vec2f, 3>(vec2f(0.0, 2.0), vec2f(-1.7320508, -1.0), vec2f(1.7320508, -1.0));
fn corner(i: u32, near: f32) -> Out {
  let s = laid[i / 3u]; let q = CORNER[i % 3u]; let l = unpack2x16float(s.l); let m = unpack2x16float(s.m); let d = vec2f(l.x * q.x, l.y * q.x + m.x * q.y); let c = (vec2f(s.x, s.y) + d) / D.size.xy * 2.0 - 1.0; var o: Out; o.q = q;
  o.z = max(s.z + clamp(dot(unpack2x16float(s.slope), d), -8.0 * m.y, 8.0 * m.y), 0.05); o.clip = vec4f(c.x, -c.y, 0.05 / max(o.z - near * m.y, 0.05), 1.0); o.thick = m.y; return o;
}
@vertex fn frontAt(@builtin(vertex_index) i: u32) -> Out { return corner(i, 0.0); }
@fragment fn front(f: Out) { if (dot(f.q, f.q) > 1.0) { discard; } }
@vertex fn mixAt(@builtin(vertex_index) i: u32) -> Out {
  var o = corner(i, 1.5); let s = laid[i / 3u]; let e = unpack2x16snorm(s.n); var n = vec3f(e, 1.0 - abs(e.x) - abs(e.y)); if (n.z < 0.0) { n = vec3f((1.0 - abs(n.yx)) * select(vec2f(-1.0), vec2f(1.0), n.xy >= vec2f(0.0)), n.z); }
  o.n = normalize(n); let c = unpack4x8unorm(s.c); o.c = vec4f(pow(c.rgb, vec3f(2.2)), c.a); return o;
}
struct Sum { @location(0) colour: vec4f, @location(1) way: vec4f };
@fragment fn mixed(f: Out) -> Sum {
  let d = dot(f.q, f.q); if (d > 1.0) { discard; } let z = 0.05 / max(textureLoad(before, vec2i(f.clip.xy), 0), 1e-6); let k = (f.z - z) / f.thick; if (k > 1.5) { discard; }
  let w = exp(-4.25 * d - 2.4 * k * k) * (1.0 - smoothstep(0.75, 1.0, d)) + 0.0005; return Sum(vec4f(f.c.rgb * w, w), vec4f(f.n * w, f.c.a * w));
}
@vertex fn sunAt(@builtin(vertex_index) i: u32) -> Out { let s = laid[i / 3u]; let q = CORNER[i % 3u]; let r = unpack2x16float(s.l).x; let c = (vec2f(s.x, s.y) + r * q) / D.size.xy * 2.0 - 1.0; var o: Out; o.q = q; o.clip = vec4f(c.x, -c.y, s.z, 1.0); return o; }
