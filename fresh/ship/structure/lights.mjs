// Holes in the shell for side lights, and which pattern of light stands in each.
//
//   lightOf(p)    p of plan.ports: {pattern, d} round, or {pattern, w, h, r}; `status`
//   ringOf(p, n)  that hole as a ring of [x, z] in side view, for plates.mjs
//
// Titanic's own plate (the "Big Piece", C deck, starboard, in the exhibition in Las
// Vegas) has PLAIN ROUND HOLES: no ring and no eyebrow outside; the frame is screwed
// on from within. So it is in H1501, H1502, H1559, H1569 and st0406. The straight-sided
// oval of the plans is the glass inside. Sizes, sources: crew/runs/side-lights.json.
// No imports: the plates and the objects both read this.
//
// Patterns: `pivot` glass turning on two pins, Utley; `three` and `two` hinged, by the
// number of their bolts; `fixed`; `iron` third class and crew, one bolt; `vent` with the
// air valves of Utley's patent; `window` of the second-class promenade; `flush` a plate
// door without glass.
export const PLATE = .0254;
export function lightOf(p) {
  const {d, x, row} = p, box = p.kind === 'box', S = (pattern, d, status) => ({pattern, d, status});
  if (d === 'C') {
    if (box) return {pattern: 'window', w: .76, h: .88, r: .04, status: 'photograph'};
    if (p.kind === 'oval') return S('pivot', .711, 'photograph');
    if (x < 23) return S('two', .381, 'photograph');
    if (x > 221) return S('two', .343, 'photograph');
    if (x > 198.5) return S('three', .470, 'photograph');
    return row === 'second-class promenade' ? S('two', .343, 'inferred') : S('two', .318, 'photograph');
  }
  if (d === 'D') {
    if (p.kind === 'oval') return S('pivot', .711, 'photograph');
    if (row === 'D lower' || p.w > .45) return S('fixed', .483, 'sister');
    if (row === 'D upper' || p.w > .40) return S('three', .432, 'sister');
    if (row === 'D forward') return S('two', .381, 'photograph');
    if (x > 44.5 && x < 68) return S('pivot', .711, x < 60 ? 'photograph' : 'inferred');
    return S('two', .343, 'photograph');
  }
  // Forward of the bulkhead at 207 as small as at the bow: st0061, Titanic, 208 to 221, 38 dots high
  // under 47 of D's .381 (.31); st0043, Olympic, 12 under 16 (.29). The one at 205.3 is in neither.
  if (d === 'E') return x > 28 && x < 207 ? S('three', .444, 'photograph') : S('iron', .343, 'photograph');
  if (d === 'F') {
    if (box) return {pattern: 'flush', w: .56, h: .74, r: .10, status: 'sister'};
    if (x > 153 && x < 180) return S('three', .444, 'photograph');
    return x > 28 && x < 60 ? S('vent', .381, 'sister') : S('iron', .330, 'photograph');
  }
  return S('iron', .305, 'inferred');
}
export function ringOf(p, n) {
  const L = lightOf(p);
  if (L.d) { n ??= L.d > .5 ? 32 : 24; return Array.from({length: n}, (_, i) => { const t = i / n * 2 * Math.PI; return [p.x + L.d / 2 * Math.cos(t), p.z + L.d / 2 * Math.sin(t)]; }); }
  const {w, h, r} = L, a = w / 2 - r, b = h / 2 - r;
  return [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([i, j, q]) => [0, 1, 2, 3].map(k => { const t = (q + k / 3) * Math.PI / 2; return [p.x + i * a + r * Math.cos(t), p.z + j * b + r * Math.sin(t)]; }));
}
