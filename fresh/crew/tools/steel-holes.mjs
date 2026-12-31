// Holes in single members of the ship's steel, each made for one run and for no other.
// hull-runs.mjs writes them on the piece (`through`), and steel-cross.mjs then lets that run
// through there, and nowhere else.
//
// A line stands here only when the way of the run is known from a drawing and cannot be read
// otherwise, so that the yard must have cut the member. No source shows these holes: each is
// `inferred`, and says what a yard would have put round it.
//
// steel: the piece without `steel/`; run; at: middle of the hole; d: as wide as the run with
// its lagging, or more; made: the fitting; evidence: why the run lies there.
const both = f => [f('port', 'p', 1), f('stbd', 's', -1)];
import {HOLES as TELEGRAPHS} from '../../ship/bridge/telegraph-lines.mjs';
export const HOLES = [
  ...TELEGRAPHS, // the arched webs of the bridge: the lines of the telegraphs, kept with those lines
  // Plate VIII puts the pump and its two valves on this frame, the outer valve outboard of the
  // foot of the web: the bed of the pump, which is its water way, goes .27 into the web's corner.
  ...both((n, k, s) => ({steel: `web/64A-${k}`, run: `salt/circ-bed-${n}-a`, at: [71.33, 10.35 * s, 2.2], d: .94, made: 'the inner corner of the web cut back over the bed of the pump, an angle bar round the edge', evidence: 'Shipbuilder 1911, Plate VIII: place of the pump and of its valves'})),
  // The lead of the three lamps on the front of the house of A goes from the wall to the lamp
  // under the plate, through the beam that stands before the wall.
  ...[['m', -.2], ['p', 5.06], ['s', -5.06]].map(([k, y]) => ({steel: 'beam/boat/77F', run: `el/decks/${k}/front-lamp/lead`, at: [199.35, y, 28.99], d: .032, made: 'a round hole with a bush', evidence: 'st0339, Titanic: the lead is seen between wall and lamp'})),
  // The two outer telegraphs of the bridge stand outboard of the arched webs, the shaft and the
  // casing that they work are inboard of them.
  ...[['p', 'main-port', 201.35, 1], ['s', 'main-starboard', 201.05, -1]].map(([k, n, x, s]) => ({steel: `arch/boat/${k}`, run: `signal/telegraph/${n}`, at: [x, 2.95 * s, 28.805], d: .07, made: 'a round hole with a brass bush', evidence: 'Boat deck plan in the National Archives: places of the telegraphs; arched webs of the front of A'})),
  // The feed lines of the stokehold run across the ship at the shoulders of the boilers, and
  // their ends lie against the webs of the side.
  ...both((n, k, s) => ({steel: `web/26F-${k}`, run: 'fresh/stoke-hot-4-aft', at: [152.74, 13.17 * s, 6.62], d: .2, made: 'the inner edge of the web cut out and ringed', evidence: 'Shipbuilder 1911, Fig. 44 and Plate VI: place of the feed lines'})),
  ...both((n, k, s) => ({steel: `web/26F-${k}`, run: 'fresh/stoke-cold-4-aft', at: [152.74, 13.18 * s, 6.36], d: .1, made: 'the inner edge of the web cut out and ringed', evidence: 'Shipbuilder 1911, Fig. 44 and Plate VI: place of the feed lines'})),
  // The feed checks of room 5 had three holes here, in web 56F and the upper stringers, at y 13.09.
  // Since 26 December checkWay() of machinery-passages.mjs leads them clear of both, at y 12.72.
];
