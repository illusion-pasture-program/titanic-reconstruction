// How everybody on deck holds himself at this moment: 77 joints each, in the ship's own metres.
// After walk_pose.glsl of PromenadeLab, which says where every number comes from. New here: a walk that
// starts, stops and turns on the spot (its prints come from crowd.ts), and going over between walking
// and the poses that were worked out on a skeleton (stances.py there), with the feet kept where they stand.
struct Person {
  at: vec4f,        // place, and which way he looks: 0 is forward, a quarter turn is to port
  foot: array<vec4f, 2>, // right, left: the print, the same
  walk: vec4f,      // moment of the stride, how much of a walk it is, how his way bends behind and ahead
  who: vec4f,       // model, way of walking, lifebelt, a number of his own
  now: vec4f,       // the way he stands: first row, picture, pictures, share
  was: vec4f,       // the one before
  more: vec4f,      // clock, deck, how far he looks aside into the bend, how firmly he holds on to the rail
};
struct Body { h: f32, lady: f32, hands: f32 /* so many rows further on in the table of hands are those of this one's kind: a woman's */, b: f32 };
struct Common { up: vec4f /* xy: how plumb leans in the ship, over one metre up */, count: vec4u, bodies: array<Body, 24> };
@group(0) @binding(0) var<uniform> C: Common;
@group(0) @binding(1) var<storage, read> people: array<Person>;
@group(0) @binding(2) var<storage, read> gait: array<vec4f>;
@group(0) @binding(3) var<storage, read> work: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> poses: array<mat4x4f>;

// Joints 43 and on are the bones of the fingers, 17 a hand, right then left (wear.py there). Their poses are the same for all
// sizes of people and lie once in `work`, from row C.count.w: first how each person's two hands lie in him and the way back,
// 12 rows each; then 80 pictures of hands while people walk; then those of every way of standing, which says in its joint 30 where.
const JOINTS = 77u; const KEPT = 40u; const FIRST = 43u; const EACH = 17u; const PACE = 80u; const STYLES = 4u; const SAMPLES = 128u; const ROWS = 7u;
const TALL = 1.745; const WIDE = 0.093; const BALL = 0.118;
const X = vec3f(1.0, 0.0, 0.0); const Y = vec3f(0.0, 1.0, 0.0); const Z = vec3f(0.0, 0.0, 1.0);
fn rx(a: f32) -> mat3x3f { let c = cos(a); let s = sin(a); return mat3x3f(X, vec3f(0.0, c, s), vec3f(0.0, -s, c)); }
fn ry(a: f32) -> mat3x3f { let c = cos(a); let s = sin(a); return mat3x3f(vec3f(c, 0.0, -s), Y, vec3f(s, 0.0, c)); }
fn rz(a: f32) -> mat3x3f { let c = cos(a); let s = sin(a); return mat3x3f(vec3f(c, s, 0.0), vec3f(-s, c, 0.0), Z); }

var<private> J: array<mat4x4f, 77>; // from the figure as it was made to his own place, he looking along z
var<private> style: u32; var<private> go: f32;
fn put(k: u32, Q: mat3x3f, rest: vec3f, to: vec3f) { let t = to - Q * rest; J[k] = mat4x4f(vec4f(Q[0], 0.0), vec4f(Q[1], 0.0), vec4f(Q[2], 0.0), vec4f(t, 1.0)); }
// A row of the stride. The less he walks, the nearer to the mean of it: how he holds himself between two steps.
fn row(r: u32, phase: f32) -> vec4f {
  let t = fract(phase) * f32(SAMPLES); let i = u32(t) % SAMPLES; let b = STYLES + style * SAMPLES * ROWS + r;
  let q = mix(gait[b + i * ROWS], gait[b + (i + 1u) % SAMPLES * ROWS], fract(t));
  return mix(gait[C.count.y + style * ROWS + r], q, go);
}
fn body(r: u32, phase: f32) -> mat3x3f { let q = row(r, phase); return ry(q.x) * rz(q.y) * rx(q.z); }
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
fn stance(which: vec4f, k: u32) -> mat4x4f {
  let n = u32(which.z); let i = u32(which.y) % n; let p = u32(which.x) + 3u * (i * KEPT + k); let q = u32(which.x) + 3u * ((i + 1u) % n * KEPT + k); let f = fract(which.y);
  let a = mix(work[p], work[q], f); let b = mix(work[p + 1u], work[q + 1u], f); let c = mix(work[p + 2u], work[q + 2u], f);
  return mat4x4f(vec4f(a.x, b.x, c.x, 0.0), vec4f(a.y, b.y, c.y, 0.0), vec4f(a.z, b.z, c.z, 0.0), vec4f(a.w, b.w, c.w, 1.0));
}
fn rows(r: u32) -> mat4x4f { return transpose(mat4x4f(work[r], work[r + 1u], work[r + 2u], vec4f(0.0, 0.0, 0.0, 1.0))); }
// One finger bone of one hand, in the hand's own frame, at a moment of a run of n pictures.
fn bone(first: u32, n: u32, t: f32, hand: u32, k: u32) -> mat4x4f {
  let i = u32(t) % n; let a = rows(first + 3u * (EACH * (2u * i + hand) + k)); let b = rows(first + 3u * (EACH * (2u * ((i + 1u) % n) + hand) + k)); let f = fract(t);
  return mat4x4f(mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f), mix(a[3], b[3], f));
}
// How an elbow or a knee turns when a limb goes from `A` to `B`: about its own joint, which goes the straight way.
fn between(A: mat4x4f, B: mat4x4f, rest: vec3f, w: f32, rigid: bool) -> mat4x4f {
  let at = mix((A * vec4f(rest, 1.0)).xyz, (B * vec4f(rest, 1.0)).xyz, w); var Q: mat3x3f;
  if (rigid) { let a = quat(three(A)); var b = quat(three(B)); if (dot(a, b) < 0.0) { b = -b; } Q = turnOf(normalize(mix(a, b, w))); }
  else { Q = mat3x3f(mix(A[0].xyz, B[0].xyz, w), mix(A[1].xyz, B[1].xyz, w), mix(A[2].xyz, B[2].xyz, w)); }
  let t = at - Q * rest; return mat4x4f(vec4f(Q[0], 0.0), vec4f(Q[1], 0.0), vec4f(Q[2], 0.0), vec4f(t, 1.0));
}
var<private> walked: array<mat4x4f, 9>; var<private> stood: array<mat4x4f, 9>; // chest and arms: as they were in the walk, and in the stance
// A bone going from one hold to another as turned against the one it hangs from (A0 to B0, now `on`); its joint goes the way `S` has it.
fn hung(A0: mat4x4f, A: mat4x4f, B0: mat4x4f, B: mat4x4f, on: mat4x4f, S: mat4x4f, rest: vec3f, w: f32) -> mat4x4f {
  let a = quat(transpose(three(A0)) * three(A)); var b = quat(transpose(three(B0)) * three(B)); if (dot(a, b) < 0.0) { b = -b; }
  let Q = three(on) * turnOf(normalize(mix(a, b, w))); let t = (S * vec4f(rest, 1.0)).xyz - Q * rest; return mat4x4f(vec4f(Q[0], 0.0), vec4f(Q[1], 0.0), vec4f(Q[2], 0.0), vec4f(t, 1.0));
}
fn along(v: vec3f) -> mat3x3f { return rz(atan2(v.x, -v.y)) * rx(atan2(-v.z, length(v.xy))); }
fn hemOf(bottom: mat3x3f, foot: mat3x3f) -> mat3x3f { var m = 0.5 * (bottom + foot); let z = normalize(m[2]); let x = normalize(cross(m[1], z)); return mat3x3f(x, cross(z, x), z); }

@compute @workgroup_size(16) fn main(@builtin(global_invocation_id) gid: vec3u) {
  let id = gid.x; if (id >= C.count.x) { return; }
  let P = people[id]; let B = C.bodies[u32(P.who.x)]; let h = B.h; let big = h / TALL; let lady = B.lady > 0.5; let own = P.who.w; let time = P.more.x;
  style = u32(P.who.y); go = P.walk.y; let phase = P.walk.x;
  // The ship lies x forward, y to port, z up; he looks along z with y up. The one is the other turned about.
  let course = mat3x3f(vec3f(0.0, 1.0, 0.0), vec3f(0.0, 0.0, 1.0), vec3f(1.0, 0.0, 0.0)) * ry(P.at.w); let back = transpose(course);
  let hip = 0.535 * h; let knee = 0.293 * h; let ankle = 0.055 * h; let upper = hip - knee; let lower = knee - ankle;
  let shift = row(0u, phase).xyz * big; let c = Y * hip; let base = c + shift;
  let pelvis = body(1u, phase); let spine = body(2u, phase) * rx(0.022); put(0u, pelvis, c, base); put(1u, spine, c, base);
  let neck = Y * (h - 0.24);
  // Now and then he looks about him, and into a bend before he takes it.
  let head = ry(0.13 * sin(time * 0.43 + 17.0 * own) * sin(time * 0.19 + 40.0 * own) + P.more.z) * body(3u, phase); put(2u, head, neck, base + spine * (neck - c));
  var tail = 0.0; var ankles: array<vec3f, 2>; var feet: array<mat3x3f, 2>;
  for (var j = 0u; j < 2u; j++) {
    let side = select(1.0, -1.0, j == 0u); let f = fract(phase + 0.5 * f32(j)); let tread = row(4u, f) * go; let more = row(5u, f); var arm = row(6u, f);
    if (P.who.z > 0.5) { arm.y += 0.05; arm.w += 0.075; } // over a lifebelt the arms hang wider
    let mark = P.foot[j]; let way = ry(mark.w - P.at.w); let foot = way * rx(tread.w); let toes = way * rx(more.x * go);
    let H = c + side * WIDE * X; let K = H - Y * upper; let A = K - Y * lower;
    let v = back * (mark.xyz - P.at.xyz) + way * vec3f(-side * (more.y * big + select(0.0, 0.022, lady)), ankle + tread.z * big, tread.y * big);
    let u = base + pelvis * (H - c); let dir = normalize(v - u); let reach = min(length(v - u), (upper + lower) * 0.9997);
    let down = (upper * upper - lower * lower + reach * reach) / (2.0 * reach); let fore = way * Z; let bend = normalize(fore - dot(dir, fore) * dir);
    let k = u + down * dir + bend * sqrt(max(0.0, upper * upper - down * down)); let end = u + dir * reach;
    let top = along(k - u); let bottom = along(end - k); let b = 9u + 3u * j; ankles[j] = v; feet[j] = foot;
    put(b, top, H, u); put(b + 1u, bottom, K, k); put(b + 2u, foot, A, end);
    let ball = vec3f(0.0, -ankle, BALL * big); put(23u + j, toes, A + ball, end + foot * ball);
    let shoulder = vec3f(side * 0.182, h - 0.355, -0.04); let with_ = ry(0.7 * row(2u, phase).x);
    let upperArm = rz(side * arm.y) * rx(-arm.x) * with_; let seat = base + spine * (shoulder - c + vec3f(0.0, more.w, more.z) * big); put(5u + j, upperArm, shoulder, seat);
    let less = select(0.0, 0.054, lady); let elbow = vec3f(side * 0.205, h - 0.665 + less, -0.012);
    let forearm = rz(side * arm.w) * rx(-arm.z) * with_; let bendAt = seat + upperArm * (elbow - shoulder); put(7u + j, forearm, elbow, bendAt);
    let thigh = k - u; let lean = atan2(thigh.z, -thigh.y); tail += 0.21 * 0.5 * (-lean + sqrt(lean * lean + 0.004));
    let lifted = transpose(pelvis) * top; let axis = lifted[1] / lifted[1].y; let I = mat3x3f(X, Y, Z);
    let lies = smoothstep(-0.12, 0.22, lean); let drape = I * (1.0 - lies) + mat3x3f((lifted[0] - axis * lifted[0].y) * 1.06, axis, (lifted[2] - axis * lifted[2].y) * 1.06) * lies;
    put(15u + j, pelvis * drape, H, u); put(19u + j, hemOf(bottom, foot), A, end);
    let wrist = vec3f(side * 0.215, h - 0.91 + less + select(0.0, 0.025, lady), select(0.022, 0.018, lady)); let late = row(6u, f - 0.06).z - arm.z;
    put(21u + j, forearm * rx(-0.05 - 0.6 * late), wrist, bendAt + forearm * (wrist - elbow));
  }
  let waist = vec3f(0.0, h - 0.66, 0.0); put(17u, pelvis * mat3x3f(X, vec3f(0.0, 1.0, tail), Z), waist, base + pelvis * (waist - c));
  let at = fract(phase) * f32(SAMPLES); let t0 = STYLES + STYLES * SAMPLES * ROWS + style * SAMPLES;
  let hang = mix(gait[t0 + u32(at) % SAMPLES], gait[t0 + (u32(at) + 1u) % SAMPLES], fract(at)) * go; let hinge = vec3f(0.0, h - 0.73, -0.115); let fold = hinge - 0.27 * Y;
  for (var j = 0u; j < 2u; j++) {
    let q = select(hang.zw, hang.xy, j == 0u); let from_ = base + pelvis * (hinge - c); put(25u + j, pelvis * rx(q.x), hinge, from_); put(27u + j, pelvis * rx(q.y), fold, from_ + pelvis * rx(q.x) * (fold - hinge));
  }

  // From there into the way he stands, joint by joint about its own place.
  let share = P.now.w + P.was.w;
  if (share > 0.0) {
    let less = select(0.0, 0.054, lady);
    for (var k = 0u; k < 29u; k++) {
      if (k == 3u || k == 4u || k == 18u) { continue; }
      var S: mat4x4f; var rest = c; var rigid = true; let j = select(1.0, -1.0, k == 5u || k == 7u || k == 9u || k == 10u || k == 11u || k == 15u || k == 19u || k == 21u || k == 23u || k == 25u || k == 27u);
      switch (k) {
        case 1u: { rest = c; } case 2u: { rest = neck; } case 5u, 6u: { rest = vec3f(j * 0.182, h - 0.355, -0.04); } case 7u, 8u: { rest = vec3f(j * 0.205, h - 0.665 + less, -0.012); }
        case 9u, 12u: { rest = c + j * WIDE * X; } case 10u, 13u: { rest = vec3f(j * WIDE, knee, 0.0); } case 11u, 14u: { rest = vec3f(j * WIDE, ankle, 0.0); }
        case 15u, 16u: { rest = c + j * WIDE * X; rigid = false; } case 17u: { rest = waist; rigid = false; } case 19u, 20u: { rest = vec3f(j * WIDE, ankle, 0.0); }
        case 21u, 22u: { rest = vec3f(j * 0.215, h - 0.91 + less + select(0.0, 0.025, lady), select(0.022, 0.018, lady)); } case 23u, 24u: { rest = vec3f(j * WIDE, 0.0, BALL * big); }
        case 25u, 26u: { rest = hinge; } case 27u, 28u: { rest = fold; } default: {}
      }
      // Arm on chest, forearm on upper arm, hand on forearm: each turns against what it hangs from. By itself a hand went the short
      // way round and its forearm the other, and the wrist was wrung by half a turn.
      let from_ = select(select(select(k, 1u, k == 5u || k == 6u), k - 2u, k == 7u || k == 8u), k - 14u, k == 21u || k == 22u); let mine = J[k]; if (k == 1u || (k > 4u && k < 9u)) { walked[k] = mine; }
      if (P.was.w <= 0.0) { S = stance(P.now, k); } else { S = between(stance(P.was, k), stance(P.now, k), rest, P.now.w / share, rigid); if (from_ != k) { S = hung(stance(P.was, from_), stance(P.was, k), stance(P.now, from_), stance(P.now, k), stood[from_], S, rest, P.now.w / share); } }
      if (k == 1u || (k > 4u && k < 9u)) { stood[k] = S; }
      if (share >= 0.9999) { J[k] = S; } else { J[k] = between(mine, S, rest, share, rigid); if (from_ != k) { J[k] = hung(walked[from_], mine, stood[from_], S, J[from_], J[k], rest, share); } }
    }
    // Shoulder, elbow and wrist hang together again: each joint was taken by itself.
    for (var j = 0u; j < 2u; j++) {
      let side = select(1.0, -1.0, j == 0u); let shoulder = vec3f(side * 0.182, h - 0.355, -0.04); let elbow = vec3f(side * 0.205, h - 0.665 + less, -0.012); let wrist = vec3f(side * 0.215, h - 0.91 + less + select(0.0, 0.025, lady), select(0.022, 0.018, lady));
      if (max(P.now.w, P.was.w) < 0.9999) {
        put(7u + j, three(J[7u + j]), elbow, (J[5u + j] * vec4f(elbow, 1.0)).xyz); put(21u + j, three(J[21u + j]), wrist, (J[7u + j] * vec4f(wrist, 1.0)).xyz);
        // His feet stay on their prints whatever the rest of him does, or go to the next with a step.
        let b = 9u + 3u * j; let H = c + side * WIDE * X; let K = H - Y * upper; let A = K - Y * lower; let hold = smoothstep(0.0, 0.06, 1.0 - max(P.now.w, P.was.w));
        let u = (J[0] * vec4f(H, 1.0)).xyz; let was = (J[b + 2u] * vec4f(A, 1.0)).xyz; let v = mix(was, ankles[j], hold);
        let guess = (J[b + 1u] * vec4f(K, 1.0)).xyz; let dir = normalize(v - u); let reach = min(length(v - u), (upper + lower) * 0.9997); let down = (upper * upper - lower * lower + reach * reach) / (2.0 * reach);
        var fore = guess - u; fore = fore - dot(fore, dir) * dir; let ahead = three(J[b + 2u]) * Z; fore += 0.004 * (ahead - dot(ahead, dir) * dir);
        let k = u + down * dir + normalize(fore) * sqrt(max(0.0, upper * upper - down * down)); let end = u + dir * reach;
        // Thigh and shin keep their twist and turn only as far as their new line asks.
        let T0 = three(J[b]); let T = turnTo(normalize(-T0[1]), normalize(k - u)) * T0; let S0 = three(J[b + 1u]); let S = turnTo(normalize(-S0[1]), normalize(end - k)) * S0;
        let q0 = quat(three(J[b + 2u])); var q1 = quat(feet[j]); if (dot(q0, q1) < 0.0) { q1 = -q1; } let foot = turnOf(normalize(mix(q0, q1, hold)));
        put(b, T, H, u); put(b + 1u, S, K, k); put(b + 2u, foot, A, end); put(19u + j, hemOf(S, foot), A, end);
        let ball = vec3f(0.0, -ankle, BALL * big); let toes = three(J[23u + j]); put(23u + j, mat3x3f(foot[0], mix(foot[1], toes[1], 1.0 - hold), mix(foot[2], toes[2], 1.0 - hold)), A + ball, end + foot * ball);
      }
    }
  }
  put(3u, mat3x3f(X, Y, Z), vec3f(0.0), vec3f(0.0)); put(4u, mat3x3f(X, Y, Z), vec3f(0.0), vec3f(0.0)); put(18u, mat3x3f(X, Y, Z), vec3f(0.0), vec3f(0.0)); for (var k = 29u; k < FIRST; k++) { put(k, mat3x3f(X, Y, Z), vec3f(0.0), vec3f(0.0)); }

  // Fingers: from how they hang while he walks to how they are in the way he stands.
  let table = C.count.w; let kind = table + u32(B.hands + 0.5); let strolls = kind + 12u * C.count.z; let nowAt = kind + u32(work[u32(P.now.x) + 90u].w + 0.5); let wasAt = kind + u32(work[u32(P.was.x) + 90u].w + 0.5);
  for (var j = 0u; j < 2u; j++) {
    let lies = table + 12u * u32(P.who.x) + 6u * j; let to = J[21u + j] * rows(lies); let from_ = rows(lies + 3u); let t = fract(time / 8.0 + own * 3.7 + 0.31 * f32(j)) * f32(PACE);
    for (var k = 0u; k < EACH; k++) {
      var F = mat4x4f(); if (share < 0.9999) { F = bone(strolls, PACE, t, j, k); }
      if (share > 0.0) {
        var S = bone(nowAt, u32(P.now.z), P.now.y, j, k); if (P.was.w > 0.0) { S = between(bone(wasAt, u32(P.was.z), P.was.y, j, k), S, vec3f(0.0), P.now.w / share, true); }
        if (share < 0.9999) { F = between(F, S, vec3f(0.0), share, true); } else { F = S; }
      }
      J[FIRST + EACH * j + k] = to * F * from_;
    }
  }

  // Into the ship. She may lie over: he stands plumb, so what is higher up leans against her.
  // `lay` does that at the very end, told by joint 5: between two joints only turns may be blended, and a slant is none (it tore the elbows).
  let S = course;
  for (var k = 0u; k < JOINTS; k++) { let m = J[k]; let Q = S * three(m); poses[id * JOINTS + k] = mat4x4f(vec4f(Q[0], 0.0), vec4f(Q[1], 0.0), vec4f(Q[2], 0.0), vec4f(P.at.xyz + S * m[3].xyz, 1.0)); }
  // Joint 3 also says how her skirt goes: moment of the stride, how her way bends behind and ahead, how much of a walk it is.
  let q = id * JOINTS + 3u; poses[q][0].w = fract(phase); poses[q][1].w = P.walk.z; poses[q][2].w = P.walk.w; poses[id * JOINTS + 4u][0].w = go * (1.0 - share); let e = id * JOINTS + 5u; poses[e][0].w = C.up.x * (1.0 - P.more.w); poses[e][1].w = C.up.y * (1.0 - P.more.w); poses[e][2].w = P.at.z;
}
// The least turn that brings a onto b.
fn turnTo(a: vec3f, b: vec3f) -> mat3x3f { let v = cross(a, b); let k = 1.0 / (1.0 + max(dot(a, b), -0.999)); let d = dot(a, b);
  return mat3x3f(vec3f(v.x * v.x * k + d, v.x * v.y * k + v.z, v.x * v.z * k - v.y), vec3f(v.x * v.y * k - v.z, v.y * v.y * k + d, v.y * v.z * k + v.x), vec3f(v.x * v.z * k + v.y, v.y * v.z * k - v.x, v.z * v.z * k + d)); }
