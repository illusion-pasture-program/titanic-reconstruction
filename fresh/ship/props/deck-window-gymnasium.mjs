// Window of the gymnasium, its weather side: a dark round-headed frame, three lights wide,
// three rows under the spring, and in the head a small arch from which two bars rake out.
// st0400 (Titanic) by its solved camera: .755 broad, .763 to 2.449 over the deck, bars at
// 1.23, 1.64 and 2.05, a foot rail about .08 high. H1730 shows the same three rows from
// within. The bars are deep: at the raking view of st0400 the uprights hide the glass behind
// them. How deep they and the frame are follows a teak sash that survives from Olympic
// (titanic-references/found/survivors/hw_28, hw_92: astragals 1 1/2 in).
//
// x 0 is the face of the plate and +x the open air, z 0 the foot of the frame. The glass and
// the white bars toward the room belong to rooms/baths-gym.mjs.
const WOOD = 'store/teak', range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
export const SIZE = {w: .755, foot: .763, h: 1.686, rows: [1.23, 1.64, 2.05]};
const R = SIZE.w / 2, SP = SIZE.h - R, F = .048, RAIL = .078, IN = -.040;

export default {
  name: 'deck-window-gymnasium', label: 'Window of the gymnasium, outside', evidence: 'st0400 (Titanic) for size and bars; H1730 for the rows; surviving sashes of Olympic for the depth of the bars', status: 'photograph',
  note: 'Dark in the photograph; that it is teak follows Olympic’s specification and is inferred.', mount: 'wall', up: .8, budget: 1500, wear: 1, material: WOOD, look: [0, 0, .85],
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 14, budget: 700}},
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 12 : 28, c = .05, r = R - F;
    const outer = d => [...range(0, Math.PI, n).map(t => [(R - d) * Math.cos(t), SP + (R - d) * Math.sin(t)]), ...range(0, Math.PI / 2, 4).map(t => [-R + c - (c - d) * Math.cos(t), c - (c - d) * Math.sin(t)]), ...range(0, Math.PI / 2, 4).map(t => [R - c + (c - d) * Math.sin(t), c - (c - d) * Math.cos(t)])];
    const inner = d => [...range(0, Math.PI, n).map(t => [(r + d) * Math.cos(t), SP + (r + d) * Math.sin(t)]), ...range(0, 1, 4).map(() => [-r - d, RAIL - d]), ...range(0, 1, 4).map(() => [r + d, RAIL - d])], at = (x, q) => q.map(([y, z]) => [x, y, z]);
    g.mat(WOOD); g.loft([at(0, outer(0)), at(.020, outer(0)), at(.024, outer(.004)), at(.024, inner(.012)), at(.016, inner(0)), at(IN, inner(0))], {closeU: true, creaseRow: [1, 2, 3, 4]});
    // A bar stands on its narrow edge: broad at the glass, a fillet at the front.
    const bar = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], N = [-e[1], e[0]], pts = q => [[IN, .013], [-.010, .013], [.010, .006], [.010, -.006], [-.010, -.013], [IN, -.013]].map(([x, s]) => [x, q[0] + N[0] * s, q[1] + N[1] * s]); g.loft([pts(a), pts(b)], {closeU: true, creaseCol: [0, 1, 2, 3, 4, 5], flip: true}); };
    const span = z => z > SP ? Math.sqrt(r * r - (z - SP) ** 2) : r, small = r / 3 + .012, q = Math.PI / 3, spring = SIZE.rows[2] - SIZE.foot;
    for (const k of [-1, 1]) { bar([k * small, RAIL - .004], [k * small, spring]); bar([k * small * Math.cos(q), spring + small * Math.sin(q)], [k * (r + .004) * Math.cos(q), SP + (r + .004) * Math.sin(q)]); }
    for (const z of SIZE.rows.map(z => z - SIZE.foot)) bar([-span(z) - .004, z], [span(z) + .004, z]);
    const m = far ? 6 : 14, arc = range(0, Math.PI, m); g.loft([[IN, .013], [-.010, .013], [.010, .006], [.010, -.006], [-.010, -.013], [IN, -.013]].map(([x, s]) => arc.map(t => [x, (small + s) * Math.cos(t), spring + (small + s) * Math.sin(t)])), {both: true, creaseRow: [1, 2, 3, 4]});
  },
};
