// The private promenades of B: how high their floor lies, and the windows between them
// and the suites B-51 to B-56. One wall, one set of records, seen from both sides.
//
// THE FLOOR is a raised one of wood, 9 in over the deck of B. Nobody wrote it down; it is
// the one height that satisfies all that was read (board #2723, crew/runs/photo-promenade-b.json):
//   beams      H1731 has the foot of the cased beams 2.18 +-.04 over it. The steel of A ends
//              2.465 over the deck; ground and board of the case (overhead.mjs) leave 2.409.
//   doors      st0282, a camera of its own on the starboard side: the head of the pair
//              forward stands 1.79 over it, and the plan has these doors 2.02 over the deck.
//   step       the same picture has the planks outside the doors .13 lower: .10 of planking.
//   cabin sill 1.03 from here in H1731, 1.22 (-.04, +.07) from the carpet of B-51 in st0283.
//   ship's side  windows .33 lower over it than side.mjs has them over the deck. This is .10
//              more than the floor accounts for, and as much as that reading may be out.
export const RAISED = .2286;
// Middles from H1731 (camera of crew/photos/b-promenade.json): the white frames are .68 wide
// and .055 on the face. The window forward of the suite's door is behind that camera; B-51's own
// photograph (st0283, b51#12) has it from .33 to .99 from the forward wall: middle 154.86. The
// plan drew it .26 farther aft. Heights over the deck: glass 1.03 to 1.86 over the raised floor.
export const INNER = {y: 10.044, w: .57, sill: 1.03 + RAISED, height: .83, x: [141.765, 142.82, 148.34, 149.30, 151.18, 154.86], evidence: 'H&W H1731 (st0230)'};

// Puts them into the walls of the plan, in place, and the blank pieces beside them with them.
// To starboard the same, mirrored: st0282 shows the wall there under climbers, st0283 one window.
export function inner(walls) {
  const R = v => Math.round(v * 1e3) / 1e3, on = w => Math.abs(Math.abs(w.p[1]) - INNER.y) < .02 && w.p[1] === w.q[1] && Math.min(w.p[0], w.q[0]) > 140.5 && Math.max(w.p[0], w.q[0]) < 155.6;
  for (const side of [1, -1]) {
    const W = walls.filter(w => on(w) && Math.sign(w.p[1]) === side), ends = new Map(), key = v => Math.round(v * 1e3);
    for (const {opening: o} of W.filter(w => w.opening?.type === 'window')) {
      const c = (o.start + o.end) / 2, to = INNER.x.reduce((a, b) => Math.abs(b - c) < Math.abs(a - c) ? b : a), near = Math.abs(to - c) < .5, was = [o.start, o.end];
      Object.assign(o, {sill: R(INNER.sill), height: INNER.height, status: near && side > 0 ? 'photograph' : 'inferred', source: INNER.evidence});
      if (!near) continue;
      Object.assign(o, {start: R(to - INNER.w / 2), end: R(to + INNER.w / 2)}); ends.set(key(was[0]), o.start); ends.set(key(was[1]), o.end);
    }
    for (const w of W) for (const v of [w.p, w.q]) v[0] = ends.get(key(v[0])) ?? v[0];
  }
}
