// The cut face of the flood water, when the ship is drawn cut open (Camera.open).
// Follows flood.wgsl. The plane of the cut is the near plane, so all that is drawn
// lies beyond this face, and it covers the picture wherever a wet cell is cut.
@group(2) @binding(11) var<storage, read> faces: array<u32>; // the cells the cut runs through
struct Cut { @builtin(position) clip: vec4f, @location(0) p: vec3f, @location(1) at: vec2f, @location(2) @interpolate(flat) walls: vec4u, @location(3) @interpolate(flat) level: f32, @location(4) @interpolate(flat) roof: f32, @location(5) @interpolate(flat) foot: f32, @location(6) @interpolate(flat) slope: f32 };
const STEM = 245.06; // the collision bulkhead: only the forepeak lies before it
@vertex fn vsCut(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> Cut {
  var o: Cut; let c = faces[k]; let s = state[c]; let sky = abs(bitcast<f32>(cells[c][1]) - 35.5) < 0.6; // open to the sky (the grid ends at 36): over the decks it is the sea, and as dark
  if (s.y < 0.02 || sky) { o.clip = vec4f(0.0, 0.0, -1.0, 1.0); return o; }
  // The plane may lean against the ship, as she does against the horizon: at every
  // height it crosses the column of the cell along another line.
  let f = S.ahead.xyz; let far = S.near + 0.001; let m = middle(c); let flat = max(dot(f.xy, f.xy), 1e-6); let lo = floorOf(c); let hi = bitcast<f32>(cells[c][1]);
  // The stem cuts up through the forepeak: there the foot of the water runs from column to column, not in steps.
  o.slope = 0.0; o.foot = lo; if (m.x > STEM && lo < 14.0) { let fore = sides[c][1]; let aft = sides[c][0]; var a = 9.0; var b = 9.0; if (aft < NONE) { a = lo - floorOf(aft); } if (fore < NONE) { b = floorOf(fore) - lo; }
    let g = select(b, a, abs(a) < abs(b)); if (abs(g) < 1.5 && (max(abs(a), abs(b)) > 8.0 || a * b > 0.0)) { o.slope = g / P.dx; } }
  let z = select(lo - 0.5 * P.dx * abs(o.slope), min(hi, s.x + 0.1 + 2.0 * S.near / S.focal), i > 1u); let off = far - dot(f, vec3f(m, z) - F.eye.xyz);
  o.at = f.xy * off / flat + vec2f(-f.y, f.x) / sqrt(flat) * P.dx * 1.42 * select(-1.0, 1.0, (i & 1u) == 1u); o.p = vec3f(m + o.at, z); o.level = s.x; o.roof = hi;
  for (var w = 0u; w < 4u; w++) { o.walls[w] = (cells[c][4u + w] & 0xffffu) | select(0u, 0x80000000u, passes(c, w) || m.x > STEM); }
  o.clip = F.viewProj * vec4f(F.eye.xyz + (o.p - F.eye.xyz) * 1.0005, 1.0); return o;
}
@fragment fn fsCut(f: Cut) -> @location(0) vec4f {
  // A cell ends halfway to the next one. Where a wall stands between them it goes on to that wall, which may
  // lie in the column of the neighbour: that strip belonged to nobody, and a plane that grazed a wall showed it dry.
  let h = 0.5 * P.dx; var ends = vec4f(h); for (var z = 0u; z < 4u; z++) { let w = f.walls[z]; if (w >> 31u == 0u && ((w >> 8u) & 255u) < 255u) { ends[z] = P.dx; } }
  if (any(f.at < -ends.xz) || any(f.at >= ends.yw) || f.p.z < f.foot + f.slope * f.at.x || outside(f.at, f.walls)) { discard; }
  // The surface lies level with the horizon, whichever way she leans.
  let px = f.clip.xy; let one = S.near / S.focal; let brim = f.level > f.roof - 0.015; let under = select((f.level + dot(f.at, P.pose.yz) - f.p.z) / one, 1e3, brim); if (under < -1.0) { discard; }
  // right.w is what comes out as white, so that the water reads the same in any light.
  let white = S.right.w; let path = clamp(ahead(px) - S.near, 0.0, 9.0); let c = textureSampleLevel(behind, roomSmp, px / S.size, 0.0).rgb;
  // A drowned furnace is out: what still glows red behind the water has no fire left.
  let burns = clamp((0.45 - c.g / max(c.r, 1e-6)) * 5.0, 0.0, 1.0) * smoothstep(0.02, 0.10, c.r / max(white, 1e-6));
  let left = exp(-TAKES * (2.2 + 0.16 * path)); let wet = mix(c, vec3f(min(c.r, 0.02 * white)), burns) * left + vec3f(0.010, 0.080, 0.098) * white * (0.75 + 0.25 * (1.0 - exp(-path * 0.4)));
  // The line: two dots of the picture, or 4 cm close by; none where the water stands against a ceiling.
  let thick = max(2.0, 0.04 / one); let line = select(clamp(under + 1.0, 0.0, 1.0) * clamp(thick - under, 0.0, 1.0), 0.0, brim);
  return vec4f(mix(mix(c, wet, clamp(under + 0.5, 0.0, 1.0)), vec3f(0.55, 1.0, 1.05) * white, 0.92 * line), 1.0);
}
