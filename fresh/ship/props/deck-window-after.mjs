// Round-headed window in the after wall of A: a dark frame and one stout bar, so two lights,
// an oblong one and a half-round one over it. st0401 (Titanic) shows it from straight ahead;
// st0374 gives its place. .63 broad, 1.24 to 2.29 over the deck, frame about .055, bar about
// .06 at 1.93.
//
// x 0 is the face of the plate and +x the open air, z 0 the foot of the frame.
const WOOD = 'store/teak', GLASS = 'store/glass-clear', range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
export const SIZE = {w: .63, foot: 1.24, h: 1.05, bar: 1.93};

export default {
  name: 'deck-window-after', label: 'Arched window of the after end of A', evidence: 'st0401 (Titanic) for its form, st0374 for its place', status: 'photograph',
  note: 'Dark in both; the wood and the depth of its sections are inferred.', mount: 'wall', up: 1.24, budget: 900, wear: 1, material: WOOD, look: [0, 0, .5],
  // `h`: height of the whole; the one in the recess by cabin A-36 is taller (st0399).
  options: {form: 'plain', h: SIZE.h}, forms: {far: {with: {form: 'far'}, at: 12, budget: 450}},
  draw(g, p) {
    const n = p.with.form === 'far' ? 10 : 28, R = SIZE.w / 2, SP = p.with.h - R, c = .03, F = .055, at = (x, q) => q.map(([y, z]) => [x, y, z]), r = R - F;
    const outer = d => [...range(0, Math.PI, n).map(t => [(R - d) * Math.cos(t), SP + (R - d) * Math.sin(t)]), ...range(0, Math.PI / 2, 4).map(t => [-R + c - (c - d) * Math.cos(t), c - (c - d) * Math.sin(t)]), ...range(0, Math.PI / 2, 4).map(t => [R - c + (c - d) * Math.sin(t), c - (c - d) * Math.cos(t)])];
    const inner = d => [...range(0, Math.PI, n).map(t => [(r + d) * Math.cos(t), SP + (r + d) * Math.sin(t)]), ...range(0, 1, 4).map(() => [-r - d, F - d]), ...range(0, 1, 4).map(() => [r + d, F - d])];
    g.mat(WOOD); g.loft([at(0, outer(0)), at(.020, outer(0)), at(.024, outer(.004)), at(.024, inner(.010)), at(.014, inner(0)), at(-.045, inner(0))], {closeU: true, creaseRow: [1, 2, 3, 4]});
    const z = SIZE.bar - SIZE.foot + p.with.h - SIZE.h; g.box([-.040, -r - .004, z - .030], [.014, r + .004, z + .030], {bevel: .004});
    g.mat(GLASS); for (const flip of [false, true]) g.fill(inner(.004), ([y, v]) => [flip ? -.022 : -.016, y, v], {step: .5, uv: q => q, flip});
  },
};
