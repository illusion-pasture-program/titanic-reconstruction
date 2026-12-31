// Stays, shrouds, halyards and the aerial where smoke or steam is. A wire is thinner than a
// picture point and lies over what is behind it by a share; painted before the smoke it stood in
// the depth as if it filled its points, the smoke was cut off there, and what is behind the wire
// showed clear of smoke: black and white dashes. So in the squares of the picture that hold smoke
// (`tiles`) wires are left out at first (fsWireOut), and drawn when the smoke is there
// (fsWireIn), each dimmed by the smoke between it and the eye. Everywhere else nothing changes.
// After scene.wgsl, glass.wgsl, plume.wgsl and plume-draw.wgsl.
fn smoky(clip: vec4f) -> bool {
  let at = vec2u(clip.xy) / 16u; let tile = at.y * u32(C.size.z) + min(at.x, u32(C.size.z) - 1u);
  for (var s = 0u; s < u32(C.size.w); s++) { let v = tiles[tile * 8u + s]; if (v.y > 0.0 || v.w > 0.0) { return true; } }
  return false;
}
@fragment fn fsWireOut(f: VWire, @builtin(front_facing) front: bool) -> @location(0) vec4f {
  if (smoky(f.clip)) { discard; } return wireLit(f, front);
}
@fragment fn fsWireIn(f: VWire, @builtin(front_facing) front: bool) -> @location(0) vec4f {
  if (!smoky(f.clip)) { discard; } let c = wireLit(f, front); let s = overAt(f.clip.xy, 1.0 / f.clip.w); // as far as the wire and no farther
  return vec4f(c.rgb * (1.0 - s.a) + s.rgb * c.a, c.a);
}
@fragment fn fsWireOn(f: Full) -> @location(0) vec4f { return textureLoad(part, vec2i(f.clip.xy), 0); }
