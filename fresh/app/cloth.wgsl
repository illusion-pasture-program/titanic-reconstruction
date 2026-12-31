// Lays the fields of the flags on the cloth, both sides, and says what light of the sky each
// point gets: cloth.ts. Its output has the form of the ship's own vertices, so all that draws
// the ship draws the flags as well.
struct Is { sun: vec4f, through: vec4f, nu: u32, nv: u32, points: u32, spare: u32 };
struct Net { p: vec4f, n: vec4f }; // w: the open sky before one side and the other
// u, v in cells of the fine net; `how`: flag, 16 for the back, the fine net's cells per point of the cloth from bit 8
struct Field { uv: vec2f, at: vec2f, cell: vec2f, how: u32, mat: u32, part: u32, fine: f32 };

// First the form of each flag that is wanted, from the table of fresh/bake-cloth.py: the same steps
// as pose() and mend() in cloth-form.ts, in the same order, which are held to them.
struct Job { head: vec4f /* w: scale */, size: vec4f /* a thread along, a thread down; z: 1 to mend */, flag: u32, count: u32, nu: u32, nv: u32, moments: array<vec4u, 8> /* first point, share of places, share of open sky */ };
@group(0) @binding(5) var<storage, read> table: array<u32>;
@group(0) @binding(6) var<storage, read> jobs: array<Job>;
@group(0) @binding(7) var<storage, read_write> made: array<Net>;
override PLACE: u32 = 0u; override OPEN: u32 = 0u; override TURNS: u32 = 40u; // half words and bytes from the start of the table
const MOST = 561u;
var<workgroup> P: array<vec4f, MOST>; var<workgroup> S: array<vec2f, MOST>;
fn half(i: u32) -> f32 { let w = table[i >> 1u]; return f32(select(extractBits(bitcast<i32>(w), 0u, 16u), extractBits(bitcast<i32>(w), 16u, 16u), (i & 1u) == 1u)); }
fn byte(i: u32) -> f32 { return f32(extractBits(table[i >> 2u], (i & 3u) * 8u, 8u)); }
fn tie(a: u32, b: u32, l: f32, over: f32, short: f32, held: bool) {
  let d = P[b].xyz - P[a].xyz; let q = length(d) / l; let h = select(short, over, q > 1.0) * (1.0 - 1.0 / max(q, 0.5));
  if (!held) { P[a] += vec4f(d * h, 0.0); } P[b] -= vec4f(d * select(h, 2.0 * h, held), 0.0);
}
@compute @workgroup_size(64) fn hang(@builtin(workgroup_id) which: vec3u, @builtin(local_invocation_index) me: u32) {
  let nu = jobs[which.x].nu; let nv = jobs[which.x].nv; let n = nu * nv; let size = jobs[which.x].size; let head = jobs[which.x].head;
  for (var k = me; k < n; k += 64u) {
    var p = vec3f(0.0); var s = vec2f(0.0);
    for (var m = 0u; m < jobs[which.x].count; m++) { let q = jobs[which.x].moments[m]; let i = q.x + k; let w = bitcast<f32>(q.y); let o = bitcast<f32>(q.z);
      p += vec3f(half(PLACE + i * 3u), half(PLACE + i * 3u + 1u), half(PLACE + i * 3u + 2u)) * w / 8000.0; if (o > 0.0) { s += vec2f(byte(OPEN + i * 2u), byte(OPEN + i * 2u + 1u)) * o / 255.0; } }
    P[k] = vec4f(p, 0.0); S[k] = s;
  }
  workgroupBarrier();
  if (size.z > 0.0) {
    if (me < nv) { var was = P[me].xyz; for (var k = me + nv; k < n; k += nv) { let d = P[k].xyz - was; was = P[k].xyz; P[k] = vec4f(P[k - nv].xyz + d * size.x / (length(d) + 1e-9), 0.0); } }
    workgroupBarrier();
    let down = nv / 2u; let along = nu / 2u; // threads of one turn that touch no common point
    for (var turn = 0u; turn < TURNS; turn++) {
      for (var odd = 0u; odd < 2u; odd++) { for (var k = me; k < (nu - 1u) * down; k += 64u) { let i = k / down + 1u; let j = (k % down) * 2u + odd; if (j + 1u < nv) { tie(i * nv + j, i * nv + j + 1u, size.y, 0.65, 0.0, false); } } workgroupBarrier(); }
      for (var odd = 0u; odd < 2u; odd++) { for (var k = me; k < along * nv; k += 64u) { let i = (k / nv) * 2u + odd; let j = k % nv; if (i + 1u < nu) { tie(i * nv + j, (i + 1u) * nv + j, size.x, 0.5, 0.3, i == 0u); } } workgroupBarrier(); }
    }
  }
  for (var k = me; k < n; k += 64u) {
    let i = k / nv; let j = k % nv; let u = P[min(i + 1u, nu - 1u) * nv + j].xyz - P[(max(i, 1u) - 1u) * nv + j].xyz; let v = P[i * nv + min(j + 1u, nv - 1u)].xyz - P[i * nv + max(j, 1u) - 1u].xyz;
    let c = cross(u, v); made[jobs[which.x].flag * n + k] = Net(vec4f(P[k].xyz * head.w + head.xyz, S[k].x), vec4f(c / (length(c) + 1e-12), S[k].y));
  }
}

@group(0) @binding(0) var<uniform> I: Is;
@group(0) @binding(1) var<storage, read> net: array<Net>;
@group(0) @binding(2) var<storage, read> fields: array<Field>;
@group(0) @binding(3) var<storage, read_write> out: array<u32>;
@group(0) @binding(4) var<storage, read_write> light: array<u32>;

fn weights(x: f32) -> vec4f { let y = x * x; let z = y * x; return vec4f(-0.5 * x + y - 0.5 * z, 1.0 - 2.5 * y + 1.5 * z, 0.5 * x + 2.0 * y - 1.5 * z, 0.5 * (z - y)); }
fn one(flag: u32, i: i32, j: i32) -> Net { return net[(flag * I.nu + u32(i)) * I.nv + u32(j)]; }
// Beyond an edge the cloth is thought to run straight on.
fn held(flag: u32, i: i32, j: i32) -> Net {
  let a = clamp(i, 0, i32(I.nu) - 1); let b = clamp(j, 0, i32(I.nv) - 1); var k = one(flag, a, b); if (a == i && b == j) { return k; }
  let m = one(flag, 2 * a - i, 2 * b - j); k.p = 2.0 * k.p - m.p; return k;
}
fn at(flag: u32, q: vec2f) -> Net {
  let i = vec2i(min(floor(q), vec2f(f32(I.nu) - 2.0, f32(I.nv) - 2.0))); let x = weights(q.x - f32(i.x)); let y = weights(q.y - f32(i.y)); var r = Net(vec4f(0.0), vec4f(0.0));
  for (var a = 0; a < 4; a++) { for (var b = 0; b < 4; b++) { let k = held(flag, i.x + a - 1, i.y + b - 1); let w = x[a] * y[b]; r.p += k.p * w; r.n += k.n * w; } }
  return r;
}
fn rgbe(c: vec3f) -> u32 { let m = max(max(c.r, c.g), max(c.b, 1e-6)); let e = ceil(log2(m)); let k = 255.0 / exp2(e); return pack4x8unorm(vec4f(c * k / 255.0, (e + 128.0) / 255.0)); }

@compute @workgroup_size(64) fn lay(@builtin(global_invocation_id) id: vec3u) {
  let k = id.x; if (k >= I.points) { return; }
  let f = fields[k]; let flag = f.how & 15u; let back = (f.how & 16u) != 0u;
  // Straight between the corners of the fine net, so that fields that meet along a side meet everywhere.
  let c = f.cell; let x = f.at - c; let A = at(flag, c * f.fine).p.xyz; let B = at(flag, (c + vec2f(1.0, 0.0)) * f.fine).p.xyz; let C = at(flag, (c + vec2f(0.0, 1.0)) * f.fine).p.xyz; let D = at(flag, (c + 1.0) * f.fine).p.xyz;
  let h = at(flag, f.at * f.fine); let up = normalize(h.n.xyz); let n = select(up, -up, back); let p = mix(mix(A, B, x.x), mix(C, D, x.x), x.y) + n * 0.0012;
  let open = clamp(select(h.p.w, h.n.w, back), 0.05, 1.0);
  // The sky as the light baker gave it to flags that hung still, by which way a side faces; what is
  // hidden by folds gets a little from them. And the sun behind comes a little through thin wool.
  let sky = (vec3f(0.180, 0.235, 0.295) + n.z * vec3f(0.095, 0.118, 0.155)) * mix(open, 1.0, 0.12);
  let day = sky + I.through.rgb * max(-dot(n, I.sun.xyz), 0.0) * smoothstep(0.25, 0.8, clamp(select(h.n.w, h.p.w, back), 0.0, 1.0));
  let o = k * 8u; out[o] = bitcast<u32>(p.x); out[o + 1u] = bitcast<u32>(p.y); out[o + 2u] = bitcast<u32>(p.z); out[o + 3u] = pack4x8snorm(vec4f(n, 0.0));
  out[o + 4u] = bitcast<u32>(f.uv.x); out[o + 5u] = bitcast<u32>(f.uv.y); out[o + 6u] = f.mat; out[o + 7u] = f.part;
  light[k * 2u] = rgbe(day); light[k * 2u + 1u] = 0u;
}

// The shade maps of the sun without the flags are kept for the places where a flag may be; each
// time those places are put back and the flags drawn in anew.
@group(1) @binding(0) var source: texture_depth_2d;
struct Move { shift: vec2i, spare: vec2i };
@group(1) @binding(1) var<uniform> M: Move;
@vertex fn whole(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return vec4f(p * 2.0 - 1.0, 0.0, 1.0); }
@fragment fn copy(@builtin(position) p: vec4f) -> @builtin(frag_depth) f32 { return textureLoad(source, vec2i(p.xy) + M.shift, 0); }
