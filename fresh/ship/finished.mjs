// Where nobody in the ship should see a bare cable: rooms and halls with a lined or cased ceiling, the panelled
// passages of the first class, and the halls round the stairs of the first and second class.
//
//   finishedAt(d, x, y)   true there; false in working, crew and third-class places and in plain passages
//
// Known: cased beams in the first-class cabins and flat ceilings in the halls (crew/runs/ceilings.json with its
// sources), bare steel in the second-class cabins (RMG G10779, G10780). Inferred: that a panelled place had its
// wires cased; the boxed casing under the ceiling, close to the wall, is seen in the working passage of Olympic (H1598).
import {plan} from './plan.mjs';
import {OTHERS, placeOver, showsAt} from './bare-steel.mjs';

// Round an opening of the stairs, where the plan has no room: so far along and across.
const ROUND = [3, 1.5], STAIRS = /^(grand|second|aftGrand|aftSecond)$/;
const HALLS = plan.cuts.filter(c => STAIRS.test(c.id ?? c.name ?? '') && ['A', 'B', 'C', 'D'].includes(c.deck)).map(c => ({d: c.deck, x0: c.a - ROUND[0], x1: c.b + ROUND[0], y0: c.lo - ROUND[1], y1: c.hi + ROUND[1]}));
export function finishedAt(d, x, y) {
  if (d === 'boat') return false; // the open deck and the houses of the officers
  if (OTHERS.some(o => o.d === d && x > o.x0 && x < o.x1 && y > o.y0 && y < o.y1)) return false; // the working passage of E
  const R = placeOver(d, x, y); return showsAt(d, R, x, y) !== 'bare' || !R && HALLS.some(h => h.d === d && x > h.x0 && x < h.x1 && y > h.y0 && y < h.y1);
}
