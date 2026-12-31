// No. 1 hatch on the forecastle, the only one with a cover of steel, and the bitts.
// Rau's photograph of Olympic (LOC, 1911) read through the camera fitted to the plan:
//   lip of the cover .85 over the deck at both ends (the plan's profile gives 1.14 for this hatch: not
//   used), a smooth plate with a lip turned down, after corners rounded by about .35, forward corner
//   to port sharp, swing bolts under the lip .74 apart. No ribs on top and no tarpaulin.
// From the plan of Titanic: the outline, two stays on either side and the plate that slopes down
// forward. The forward edge is hidden in Rau.
import {place, PI, hex, NUT} from '../steering/shapes.mjs';

export const LIP = .85, BOLT = {step: .74, port: [234.41, 235.15, 235.89], aft: [1.69, .95, .21]};
const CORNER = .35;

export function steelHatch(g, h, floor) {
  const z = x => floor(x), {a, b, lo, hi} = h, out = (o, n = 5) => {
    const arc = (y, from) => Array.from({length: n + 1}, (_, i) => { const t = from + i / n * PI / 2, r = CORNER + o; return [a + CORNER + r * Math.cos(t), y + r * Math.sin(t)]; });
    return [...arc(hi - CORNER, PI / 2), ...arc(lo + CORNER, PI), [b + o, lo - o], [b + o, hi + o]]; // from above against the clock
  };
  const wall = out(0), side = (pts, z0, z1, flip) => g.loft([z0, z1].map(f => pts.map(p => [...p, f(p[0])])), {closeU: true, creaseCol: [pts.length - 2, pts.length - 1], flip});
  const top = x => z(x) + LIP;
  g.mat('white');
  for (const s of [1, -1]) { // the hole in the planks is square: a plate on the deck closes it outside the round corner
    const y = s > 0 ? hi : lo, c = [a + CORNER, y - s * CORNER], P = [[a - .03, y + s * .03], ...Array.from({length: 7}, (_, i) => { const t = i / 6 * PI / 2; return [c[0] - CORNER * Math.sin(t), c[1] + s * CORNER * Math.cos(t)]; })];
    P.splice(1, 0, [a + CORNER, y + s * .03]); P.push([a - .03, y - s * CORNER]); g.fill(P, ([x, w]) => [x, w, z(x) + .012], {step: 2, flip: s > 0});
  }
  side(wall, x => z(x) - .1, x => top(x) - .02, false);
  // Cover: plate with a lip that hangs .07 over the coaming.
  const edge = out(.045); side(edge, x => top(x) - .07, x => top(x) - .008, false);
  const crown = out(.037); g.loft([edge.map(p => [...p, top(p[0]) - .008]), crown.map(p => [...p, top(p[0])])], {closeU: true});
  g.fill(crown, ([x, y]) => [x, y, top(x)], {step: .9});
  g.loft([edge, wall].map(ring => ring.map(p => [...p, top(p[0]) - .07])), {closeU: true, flip: true}); // under the lip
  // Stays, and the plate that slopes to the deck.
  for (const e of h.additions ?? []) {
    const m = (e.a + e.b) / 2;
    if (e.b - e.a < .2) { const s = Math.sign(e.lo + e.hi), w = s > 0 ? hi : lo, f = s > 0 ? e.hi : e.lo, tri = [[w, z(m) + LIP - .16], [w, z(m) - .02], [f, z(m) - .02], [f, z(m) + .05]]; for (const k of [-1, 1]) g.fill(tri, ([y, h_]) => [m + k * .007, y, h_], {step: 2, flip: k * s < 0}); g.box([m - .007, Math.min(w, f), z(m) - .005], [m + .007, Math.max(w, f), z(m) + .012], {step: 2}); }
    else {
      const p = [[b, e.lo], [b, e.hi]], up = top(b) - .08; g.quad([e.b, e.lo, z(e.b) - .01], [0, e.hi - e.lo, 0], [b - e.b, 0, up - z(e.b) + .01], {step: .8});
      p.forEach(([x, y], k) => g.fill([[x, z(x) - .02], [e.b, z(e.b) - .02], [x, up]], ([u, w]) => [u, y, w], {step: 2, flip: k > 0}));
    }
  }
  // Swing bolts: a lug under the lip, the bolt hanging from its pin, the nut on it.
  const bolt = (x, y, nx, ny) => g.at(place(x, y, top(x) - .11, Math.atan2(ny, nx)), () => {
    g.mat('white'); for (const s of [-1, 1]) g.box([-.002, s * .022 - .006, -.03], [.055, s * .022 + .006, .035], {step: 1});
    g.mat(NUT); g.tube([[.034, -.032, 0], [.034, .032, 0]], .009, 6, {caps: true});    g.tube([[.034, 0, .012], [.034, 0, -.19]], .011, 6, {caps: true}); hex(g, [.034, 0, -.17], [0, 0, -1], .021, .022);
  });
  for (const x of BOLT.port) { bolt(x, hi, 0, 1); bolt(x, lo, 0, -1); }
  for (const y of BOLT.aft) for (const s of [1, -1]) bolt(a, s * y, -1, 0);
}

// Fairlead with two rollers at the edge of the deck, for the warps from the capstans. Rau: a casting
// about .2 high with soft edges, rollers .54 across at the rim and .25 tall, about .8 apart, pale worn tops.
// Along local x the edge of the deck, +y inboard.
export function fairlead(g, {iron = 'store/black-paint-cast', worn = 'store/steel-turned~1'} = {}) {
  g.mat(iron); g.box([-.95, -.36, -.02], [.95, .36, .20], {bevel: .06});
  for (const x of [-.41, .41]) g.at(place(x, 0, .195), () => {
    g.mat(iron); g.turn([[.27, 0], [.265, .018], [.225, .03], [.205, .06], [.20, .15], [.215, .195], [.265, .222], [.27, .235]], 24);
    g.mat(worn); g.turn([[.27, .235], [.262, .247], [.05, .256], [0, .256]], 24);
  });
}

// Bitts of the forecastle: posts .54 across, .94 high with a flat cap .67 across, on it a neck with a round
// knob. Rau, four posts; .02 either way.
export function bitts(g) {
  g.box([-.96, -.32, 0], [.96, .32, .17], {bevel: .02});
  for (const x of [-.555, .555]) g.at(place(x, 0, .165), () => g.turn([[.315, 0], [.29, .03], [.275, .09], [.27, .16], [.27, .70], [.325, .715], [.337, .735], [.33, .76], [.31, .772], [.225, .782], [.215, .795], [.115, .80], [.105, .81], [.105, .845], [.148, .862], [.155, .885], [.135, .915], [.08, .935], [0, .94]], 24));
}
