// What stands under the edge of deck A, outside the side of B: the ends of A's beams, which run on
// out to the edge plate, and between them a flat channel on the head of B's plating.
//
// The Shipbuilder 1911, Fig. 14, the maker's section for both ships: .233 across and .088 high,
// its foot level with the feet of the beams, its outer face .277 inside the edge of A. st0406 and
// Stuart, Titanic, have it as one thin pale line between the black under side of A and the shaded
// plate of B, .18 to .27 under the deck; H1502, Olympic, dark bays between pale beam ends, one at
// every frame. None shows a pipe there: a wash deck main, white and .114 thick, was drawn .155
// inside the edge from a plan known by quotation only, and the sun lay on it (board #2775).
//
//   BAR            its section and place
//   edgeBars()     its lengths from beam to beam, for the steel list
//   edgeOfA(g, x0, x1)   beam ends and bar, starboard
import {deckZ} from '../plan.mjs';
import {aHalf} from '../sheets.mjs';
import {FRAMES, UNDER_A, facing, between, beamAt} from '../steel.mjs';
import {DECK} from '../section.mjs';
import {faceB} from './white-side.mjs';

export const BAR = {wide: .233, high: .088, thick: .0127, in: .277, x: [61.9, 194.93], status: 'maker', evidence: 'The Shipbuilder 1911, Fig. 14; st0406 and Stuart, Titanic. How far it runs along the ship: inferred, as far as B is plated under A'};
const foot = x => deckZ('A', x) - DECK - UNDER_A.deep, outer = x => aHalf(x) - BAR.in;
// From the back of one beam to the toes of the next, clear of both.
const lengths = () => { const F = between(...BAR.x); return F.slice(1).map((f, i) => { const [a, b] = [F[i], f], reach = (x, way) => facing(x, 'A') === way ? UNDER_A.flange : .002; return {a: a.x + reach(a.x, 1) + .003, b: b.x - reach(b.x, -1) - .003, beams: [a.x, b.x], name: a.name}; }); };
export function edgeBars() {
  const {wide: w, high: h, thick: t} = BAR, out = [];
  for (const s of [-1, 1]) for (const {a, b, name, beams} of lengths()) out.push({id: `edge-bar/A/${name}-${s > 0 ? 'p' : 's'}`, what: 'edge bar', deck: 'A', x: (a + b) / 2, beams, path: [a, b].map(x => [x, s * (outer(x) - w / 2), foot(x) + h / 2]), side: [0, 1, 0], section: [[-w / 2, -h / 2, w / 2, -h / 2 + t], [-w / 2, -h / 2 + t, -w / 2 + t, h / 2], [w / 2 - t, -h / 2 + t, w / 2, h / 2]], rolled: 'channel on its back, 9 x 3 1/2 in', status: BAR.status, evidence: BAR.evidence});
  return out;
}
export function edgeOfA(g, x0 = -99, x1 = 999) {
  const inside = x => x >= x0 && x < x1; g.mat('white');
  for (const {x} of FRAMES) if (inside(x) && x > BAR.x[0] && x < BAR.x[1]) beamAt(g, x, [-(aHalf(x) - .025), -(faceB(x) - .03)], deckZ('A', x) - DECK, UNDER_A);
  for (const {a, b} of lengths()) if (inside(a)) { const y = outer((a + b) / 2), z = foot((a + b) / 2); g.box([a, -y, z], [b, -(y - BAR.wide), z + BAR.high], {step: 2}); }
}
