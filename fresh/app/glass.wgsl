// Glass one looks into, and objects that change form by distance. Joined to
// scene.wgsl when it is compiled: it reads its Frame, materials and lamps and
// calls around(), shade() and hazed(). Solid surfaces never come here.
//
// Three kinds of material (see fresh/crew/PROPS.md, "Glass"):
//   cut    solid glass, of the shape drawn: prisms, stoppers, thick bowls
//   bead   a round bead. Two triangles hold it; its outline is worked out here
//   blown  a thin wall: tumblers, carafes. What stands behind shows through
//
// What a glass material's numbers mean: tint = colour left of the light after
// one thickness, size = thickness in metres (a bead brings its own shape),
// rough = polish, bump = rows of facets from end to end, 0 for smooth, coat =
// clouding by dirt and wear.

const INDEX = 1.54;

// A bright lamp close by, as one sees it from p looking along d. The picture of
// the room shows the lamps of the room, but it was taken from its middle, so it
// cannot show the lamp within a bowl to the beads around it. `soft` is how far
// the look spreads, as a slope.
fn lampSeen(p: vec3f, d: vec3f, soft: f32) -> vec3f {
  let near = lampsAt(p); var c = vec3f(0.0);
  let reach = select(0.5, 16.0, F.sea.w < 0.5); // no picture of the room: all that are near
  for (var i = 0u; i < near.y; i++) {
    let L = lamps[lampGrid[near.x + i] & 32767u]; let v = L.p.xyz - p; let d2 = dot(v, v); let along = dot(v, d);
    if (d2 > reach || along <= 0.0) { continue; }
    let bulb = 0.045; let r2 = bulb * bulb + soft * soft * along * along;
    c += L.color.rgb * exp(-max(d2 - along * along, 0.0) / r2) * (bulb * bulb / r2) * (1.0 - d2 / reach);
  }
  return c * F.lampTint.rgb * F.sun.w * 16.0;
}
// What is seen along d: the room, or a lamp close by.
fn seenAlong(p: vec3f, d: vec3f, rough: f32, indoors: bool, have: vec3f) -> vec3f {
  return around(p, d, rough, indoors, have) + lampSeen(p, d, rough * rough + 0.02);
}

// The facet of a cut ball that n belongs to: lozenges in rows from end to end
// of its z axis, each row between two of the last. Gives the facet's direction.
fn facet(n: vec3f, rows: f32) -> vec3f {
  let many = rows * 1.6; let v = acos(clamp(n.z, -1.0, 1.0)) / PI * rows; let u = atan2(n.y, n.x) / (2.0 * PI) * floor(many + 0.5);
  // A lattice of lozenges is a square one, turned by an eighth.
  let a = floor(u + v + 0.5); let b = floor(u - v + 0.5);
  let th = clamp((a - b) * 0.5, 0.25, rows - 0.25) / rows * PI; let w = (a + b) * 0.5 / floor(many + 0.5) * 2.0 * PI; let s = sin(th);
  return vec3f(s * cos(w), s * sin(w), cos(th));
}
fn schlick(c: f32) -> f32 { return 0.045 + 0.955 * pow(1.0 - clamp(c, 0.0, 1.0), 5.0); }

struct Solid { R: f32, rows: f32, cut: f32, rough: f32, bore: f32, indoors: bool, have: vec3f, tint: vec3f, thick: f32, axes: mat3x3f };
// Through a solid of glass. `n` is the skin where the look enters and `round`
// the ball that fits the solid there; the far side is found on that ball. A
// look that meets the far side too flat is thrown back and tried again. What
// meets the bore, where the string runs, sees its ground wall.
fn into(p: vec3f, d: vec3f, n: vec3f, round: vec3f, S: Solid) -> vec3f {
  let m = S.axes; var t = refract(d * m, n * m, 1.0 / INDEX); var at = round * m; var q = vec3f(0.0); var path = 0.0; var out = t; var left = 1.0; var ground = 0.0; var white = 0.0;
  for (var i = 0; i < 3; i++) {
    let go = max(-2.0 * dot(t, at), 0.05);
    if (S.bore > 0.0 && i == 0) {
      // Where the look passes the axis, and how close.
      let k = dot(t.xy, t.xy); let s = clamp(-dot(at.xy, t.xy) / max(k, 1e-4), 0.0, go); let c = at + t * s; let r = length(c.xy);
      ground = S.bore * smoothstep(0.17, 0.12, r) * smoothstep(1.0, 0.8, abs(c.z));
      white = 0.35 + 0.65 * vnoise(vec2f(c.z * 3.0 + S.R * 900.0, dot(c.xy, vec2f(-t.y, t.x)) * 46.0));
    }
    q += t * go; path += go; at = normalize(at + t * go);
    var far = at; if (S.cut > 0.0) { far = normalize(mix(at, facet(at, S.rows), S.cut)); }
    out = refract(t, -far, INDEX);
    if (dot(out, out) > 0.5) { left *= 1.0 - schlick(abs(dot(out, far))); break; }
    t = reflect(t, -far); out = t;
  }
  var c = seenAlong(p + m * q * S.R, m * normalize(out), S.rough, S.indoors, S.have) * left;
  if (ground > 0.0) { c = mix(c, (c + seenAlong(p, m * vec3f(-out.xy, out.z), 0.35, S.indoors, S.have)) * 0.75 * white, ground); }
  return c * pow(S.tint, vec3f(path * S.R / S.thick));
}

struct Kept { @location(0) c: vec4f, @builtin(sample_mask) mask: u32 };
// Which of the four samples of a pixel belong to a form that comes (keep > 0)
// or goes (keep < 0). The two halves of a change always make up the whole.
fn kept(px: vec2f, keep: f32) -> u32 {
  if (keep >= 1.0) { return 15u; }
  let a = fract(52.9829189 * fract(dot(floor(px), vec2f(0.06711056, 0.00583715)))); var m = 0u;
  for (var i = 0u; i < 4u; i++) { let t = fract(a + f32(i) * 0.25); let comes = (keep > 0.0) && (t < keep); let goes = (keep < 0.0) && (t >= -keep); if (comes || goes) { m |= 1u << i; } }
  return m;
}
// As VOut, and how much of it is there.
struct VPart {
  @builtin(position) clip: vec4f,
  @location(0) p: vec3f, @location(1) @interpolate(perspective, centroid) n: vec3f, @location(2) uv: vec2f,
  @location(3) @interpolate(flat) mat: u32, @location(4) @interpolate(perspective, centroid) day: vec3f, @location(5) @interpolate(perspective, centroid) lamp: vec3f, @location(6) @interpolate(flat) indoors: u32, @location(7) @interpolate(flat) keep: f32, @location(8) thin: f32,
};
fn share(part: u32) -> f32 { let k = f32((part >> 16u) & 255u) / 255.0; return select(select(k, -k, ((part >> 24u) & 1u) > 0u), 1.0, ((part >> 16u) & 511u) == 0u); }
// What the goes-half leaves of a thing that is laid over what is behind it.
fn left(keep: f32) -> f32 { return select(keep, 1.0 + keep, keep < 0.0); }
// The rows of what changes its form lie at the end of `swing`, one for each of the table `part`
// (renderer.ts, draw): so its doors and moving parts stand as they do before and after, and it has
// the same light. Until 25 December it was drawn at rest, and without the share of the fires (fired),
// so that a furnace front went dark for a quarter of a second.
const CHANGING = 1024u; // MOST in forms.ts
@vertex fn vsPart(v: VIn, s: Spot, @builtin(instance_index) which: u32) -> VPart {
  let o = standing(v, s, swing[arrayLength(&swing) - CHANGING + which]); return VPart(o.clip, o.p, o.n, o.uv, o.mat, o.day, o.lamp, o.indoors, share(s.part), o.thin);
}
fn whole(f: VPart) -> VOut { return VOut(f.clip, f.p, f.n, f.uv, f.mat, f.day, f.lamp, f.indoors, f.thin); }
@fragment fn fsPart(f: VPart, @builtin(front_facing) front: bool) -> Kept {
  let s = shade(whole(f), front); return Kept(vec4f(misted(s.rgb, f.p, shut(f.indoors, f.day)), 1.0), kept(f.clip.xy, f.keep));
}
@fragment fn fsGlassPart(f: VPart, @builtin(front_facing) front: bool) -> @location(0) vec4f {
  let s = shade(whole(f), front); return vec4f(s.rgb, s.a) * left(f.keep);
}

// --- a wire -----------------------------------------------------------------
// A stay of 36 mm is a sixth of a pixel wide at 200 m and broke into dashes. A
// tube thinner than a pixel is drawn wider about its axis, a little over one
// pixel, and lets through what is behind it by as much as it was widened: so
// it keeps its true strength and never breaks (#1546). Which triangles these
// are, and how thick, passes.mjs has found: the fourth number of the direction.
struct VWire {
  @builtin(position) clip: vec4f, @location(0) p: vec3f, @location(1) @interpolate(perspective, centroid) n: vec3f, @location(2) uv: vec2f,
  @location(3) @interpolate(flat) mat: u32, @location(4) day: vec3f, @location(5) lamp: vec3f, @location(6) @interpolate(flat) indoors: u32, @location(7) r: f32,
};
fn least(depth: f32) -> f32 { return 0.6 * depth * F.gridLo.w; } // gridLo.w: width of a pixel a metre away
fn wire(o: VOut, size: f32) -> VWire {
  let r = o.thin * o.thin * 0.03 * size; let n = normalize(o.n); let more = max(least(o.clip.w) - r, 0.0); let p = o.p + n * more;
  return VWire(F.viewProj * vec4f(p, 1.0), p, n, o.uv, o.mat, o.day, o.lamp, o.indoors, r);
}
@vertex fn vsWire(v: VIn) -> VWire {
  var o: VOut; o.p = v.p; o.n = v.n.xyz; o.thin = v.n.w; o.clip = F.viewProj * vec4f(v.p, 1.0); o.uv = v.uv; o.mat = v.mat; o.indoors = v.part >> 31u;
  o.day = rgbe(v.day) * F.dayTint.rgb; o.lamp = fired(rgbe(v.lamp)) * F.lampTint.rgb; return wire(o, 1.0);
}
@vertex fn vsWireMany(v: VIn, s: Spot, @builtin(instance_index) which: u32) -> VWire { return wire(standing(v, s, swing[u32(swing[0].y) + which]), s.size.x); }
@fragment fn fsWire(f: VWire, @builtin(front_facing) front: bool) -> @location(0) vec4f { return wireLit(f, front); }
fn wireLit(f: VWire, front: bool) -> vec4f { // plume-wire.wgsl calls it too
  let a = min(f.r / max(least(1.0 / f.clip.w), 1e-6), 1.0);
  let s = shade(VOut(f.clip, f.p, f.n, f.uv, f.mat, f.day, f.lamp, f.indoors, clamp(1.0 - f.r / 0.02, 0.0, 1.0)), front); return vec4f(misted(s.rgb, f.p, shut(f.indoors, f.day)) * a, a);
}

// --- a flame ----------------------------------------------------------------
// A sheet of fire, kind `flame`: it adds its light and hides nearly nothing.
// uv runs across it from 0 to 1 and up it from 0 at the coals to 1 where the
// last tongue ends. glow = how hot, bump = tongues side by side. Two or three
// sheets one behind the other make a body of flame; seen on edge a sheet fades.
fn flameAt(f: VOut) -> vec4f {
  let m = materials[f.mat]; let t = F.eye.w; let v = clamp(f.uv.y, 0.0, 1.0); let u = f.uv.x;
  let own = dot(f.p, vec3f(3.1, 1.7, 2.3)); // no two fires, and no two sheets, burn alike
  // Tongues tear loose and speed up as they rise, and lean about.
  let sway = (vnoise(vec2f(v * 1.6 - t * 1.1, own + t * 0.3)) - 0.5) * 0.5 * v; let x = (u + sway) * m.bump; let y = v * 2.2 - t * 2.1 + own;
  let n = 0.62 * vnoise(vec2f(x + own, y)) + 0.27 * vnoise(vec2f(x * 2.3 + 7.0, y * 1.9 - t * 0.9)) + 0.11 * vnoise(vec2f(x * 5.1, y * 3.7 - t * 1.7));
  let sides = smoothstep(0.0, 0.22, u) * smoothstep(1.0, 0.78, u); let d = n * 1.5 - 0.28 - v * 0.95 - (1.0 - sides) * 0.8;
  let a = smoothstep(0.0, 0.42, d) * smoothstep(0.0, 0.10, v);
  let edge = smoothstep(0.08, 0.45, abs(dot(normalize(f.n), normalize(F.eye.xyz - f.p))));
  // Hot in its body, red where it thins out. The colours are those of the coals.
  let h = m.glow * (0.62 + 0.30 * smoothstep(0.0, 0.7, d)); let c = vec3f(0.80 * pow(h, 3.4), 0.233 * pow(h, 4.0), 0.014 * pow(h, 7.0));
  return vec4f(c * F.sun.w * F.lampTint.w * 2.8, 0.12) * a * edge;
}
@fragment fn fsFlame(f: VOut) -> @location(0) vec4f { return flameAt(f); }
@fragment fn fsFlamePart(f: VPart) -> @location(0) vec4f { return flameAt(whole(f)) * left(f.keep); }

// --- a bead -----------------------------------------------------------------
// Drawn as a square about its middle, seen from outside: core.mjs, bead(). The
// direction of each corner leads from the middle to it; uv holds the radius
// and, over two, how far the outside looks up, both with the sign of the
// corner. That gives the middle and the way the string runs.
struct VBead {
  @builtin(position) clip: vec4f, @location(0) p: vec3f, @location(1) @interpolate(flat) mid: vec3f, @location(2) @interpolate(flat) R: f32, @location(3) @interpolate(flat) mat: u32,
  @location(4) day: vec3f, @location(5) lamp: vec3f, @location(6) @interpolate(flat) indoors: u32, @location(7) @interpolate(flat) keep: f32,
  @location(8) @interpolate(flat) x: vec3f, @location(9) @interpolate(flat) y: vec3f,
};
fn beadOf(v: VIn, size: vec3f, turn: f32, at: vec3f) -> VBead {
  var o: VBead; let own = abs(v.uv.x); let k = sign(v.uv); let q = normalize(v.n.xyz) * 1.41421356; let up = abs(v.uv.y) - 2.0;
  // q = k.x x + k.y y, with x level and y = out x x.
  let a = vec2f(k.x, k.y * up); let x = vec2f(q.x * a.x + q.y * a.y, q.y * a.x - q.x * a.y) / dot(a, a); let X = normalize(vec3f(x, 0.0)); let Y = normalize((q - k.x * X) * k.y);
  let m = (v.p - q * own) * size; o.R = own * size.x; o.mid = at + vec3f(turned(m.xy, turn), m.z);
  o.x = vec3f(turned(X.xy, turn), 0.0); o.y = vec3f(turned(Y.xy, turn), Y.z);
  // Turned to the eye, and a little larger than the bead.
  let to = o.mid - F.eye.xyz; let l = max(length(to), o.R * 1.05); let f = to / l;
  let r = normalize(cross(f, select(vec3f(0.0, 0.0, 1.0), vec3f(1.0, 0.0, 0.0), abs(f.z) > 0.95))); let u = cross(r, f);
  o.p = o.mid + (r * k.x + u * k.y) * (o.R * l / sqrt(l * l - o.R * o.R) * 1.01 + l * 0.0012); o.clip = F.viewProj * vec4f(o.p, 1.0); o.mat = v.mat; o.keep = 1.0;
  return o;
}
@vertex fn vsBead(v: VIn) -> VBead {
  var o = beadOf(v, vec3f(1.0), 0.0, vec3f(0.0)); o.day = rgbe(v.day) * F.dayTint.rgb; o.lamp = rgbe(v.lamp) * F.lampTint.rgb; o.indoors = v.part >> 31u; return o;
}
@vertex fn vsBeadMany(v: VIn, s: Spot) -> VBead {
  let q = standing(v, s, vec4f(0.0)); var o = beadOf(v, s.size, s.at.w, s.at.xyz); o.day = q.day; o.lamp = q.lamp; o.indoors = q.indoors; o.keep = share(s.part); return o;
}
struct Bead { c: vec3f, mask: u32 };
fn beadAt(f: VBead) -> Bead {
  let m = materials[f.mat]; let R = f.R; let d = normalize(f.p - F.eye.xyz); let to = f.mid - F.eye.xyz;
  // How far the look passes from the middle; where it is less than R, glass.
  let by = d * dot(to, d) - to; let bx = dpdx(by); let by2 = dpdy(by); var mask = 0u;
  let off = array<vec2f, 4>(vec2f(-0.125, -0.375), vec2f(0.375, -0.125), vec2f(-0.375, 0.125), vec2f(0.125, 0.375));
  for (var i = 0u; i < 4u; i++) { let b = by + bx * off[i].x + by2 * off[i].y; if (dot(b, b) < R * R) { mask |= 1u << i; } }
  mask &= kept(f.clip.xy, f.keep); if (mask == 0u) { return Bead(vec3f(0.0), 0u); }
  let h = min(dot(by, by), R * R * 0.995); let b = by * sqrt(h / max(dot(by, by), 1e-12));
  let n = (b - d * sqrt(R * R - h)) / R; let p = f.mid + n * R; let wide = R / max(length(bx), 1e-7); // radius in pixels
  let have = f.day * F.sunColor.w + f.lamp * F.sun.w; let indoors = shut(f.indoors, f.day) > 0u;
  // Seen small, the facets run together into one soft sparkle.
  let cut = select(0.0, 0.92 * smoothstep(1.0, 5.0, wide), m.bump > 0.5); let rough = mix(0.42, m.rough, smoothstep(1.5, 9.0, wide));
  let axes = mat3x3f(f.x, cross(f.y, f.x), f.y); // the bead's own: across, inward, along the string
  let skin = normalize(mix(n, axes * facet(n * axes, m.bump + 1e-3), cut)); let fr = schlick(-dot(d, skin));
  let S = Solid(R, max(m.bump, 1.0), cut, rough, smoothstep(3.0, 10.0, wide), indoors, have, m.tint, max(m.size, 1e-4), axes);
  var c = into(p, d, skin, n, S) * (1.0 - fr) + seenAlong(p, reflect(d, skin), rough, indoors, have) * fr;
  // Beads hang side by side, and light of a lamp within wanders among them.
  c += f.lamp * F.sun.w * m.tint * 0.13;
  c = mix(c, have * 0.55 * m.tint, m.coat);
  return Bead(misted(c, f.p, shut(f.indoors, f.day)), mask);
}
@fragment fn fsBead(f: VBead) -> Kept { let b = beadAt(f); if (b.mask == 0u) { discard; } return Kept(vec4f(b.c, 1.0), b.mask); }
// For the picture of a room: one sample to a pixel.
@fragment fn fsBeadOne(f: VBead) -> @location(0) vec4f { let b = beadAt(f); if (b.mask == 0u) { discard; } return vec4f(b.c, 1.0); }

// --- solid glass of any shape -------------------------------------------------
// The room's picture knows nothing of the cloth a glass stands on. So a share of
// what is drawn behind shows through unbent, more through smooth glass than
// through facets: without it a carafe on a table looks like polished steel.
fn cutGlass(f: VOut, front: bool) -> vec4f {
  let m = materials[f.mat]; let d = normalize(f.p - F.eye.xyz); let n = normalize(f.n) * select(-1.0, 1.0, front);
  let a = dpdx(n); let b = dpdy(n); let spread = min(0.18, 0.5 * (dot(a, a) + dot(b, b))); let rough = sqrt(m.rough * m.rough + spread);
  let indoors = shut(f.indoors, f.day) > 0u; let have = f.day * F.sunColor.w + f.lamp * F.sun.w; let fr = schlick(-dot(d, n));
  let S = Solid(m.size * 0.5, max(m.bump, 1.0), select(0.0, 0.92, m.bump > 0.5), rough, 0.0, indoors, have, m.tint, m.size, mat3x3f(1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0));
  let through = select(0.65, 0.35, m.bump > 0.5) * smoothstep(0.0, 0.6, -dot(d, n)) * (1.0 - m.coat);
  let c = into(f.p, d, n, n, S) * (1.0 - fr) * (1.0 - through) + seenAlong(f.p, reflect(d, n), rough, indoors, have) * fr;
  return vec4f(misted(mix(c, have * 0.55 * m.tint, m.coat), f.p, shut(f.indoors, f.day)), 1.0 - through * (1.0 - fr) * dot(m.tint, vec3f(0.3333)));
}
@fragment fn fsCut(f: VOut, @builtin(front_facing) front: bool) -> @location(0) vec4f { return cutGlass(f, front); }
@fragment fn fsCutPart(f: VPart, @builtin(front_facing) front: bool) -> Kept { return Kept(cutGlass(whole(f), front), kept(f.clip.xy, f.keep)); }

// --- thin walls ------------------------------------------------------------------
// The picture behind shows through as it is, less what the wall takes. Towards
// the rim one looks along the wall: there the glass bends the room into bright
// and dark lines, and takes more.
fn blownGlass(f: VOut, front: bool) -> vec4f {
  let m = materials[f.mat]; let d = normalize(f.p - F.eye.xyz); let n = normalize(f.n) * select(-1.0, 1.0, front); let nv = max(-dot(d, n), 0.0);
  let indoors = shut(f.indoors, f.day) > 0u; let have = f.day * F.sunColor.w + f.lamp * F.sun.w; let fr = schlick(nv);
  let a = dpdx(n); let b = dpdy(n); let rough = sqrt(m.rough * m.rough + min(0.18, 0.5 * (dot(a, a) + dot(b, b))));
  let rim = pow(1.0 - nv, 3.0); let left = pow(m.tint, vec3f(1.0 / max(nv, 0.10))); let through = dot(left, vec3f(0.3333));
  let bent = seenAlong(f.p, normalize(d - n * (1.6 * rim)), rough, indoors, have) * left;
  let mirror = seenAlong(f.p, reflect(d, n), rough, indoors, have);
  let dirt = m.coat * (0.4 + 0.6 * rim);
  let a2 = 1.0 - (1.0 - fr) * (1.0 - rim) * (1.0 - dirt) * through;
  return vec4f(misted((mirror * fr + bent * rim * (1.0 - fr)) * (1.0 - dirt) + have * 0.55 * dirt, f.p, shut(f.indoors, f.day)), a2);
}
@fragment fn fsBlown(f: VOut, @builtin(front_facing) front: bool) -> @location(0) vec4f { return blownGlass(f, front); }
@fragment fn fsBlownPart(f: VPart, @builtin(front_facing) front: bool) -> @location(0) vec4f { return blownGlass(whole(f), front) * left(f.keep); }
