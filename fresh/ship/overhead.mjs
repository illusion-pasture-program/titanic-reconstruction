// What a room sees over its head, taken from the steel that is there.
//
// The rooms of the ship that are done up are wood and plaster built on the bare ship. So a
// beam in a ceiling is a beam of the ship with a case round it, a girder is a girder with a
// case, and the plaster between them hangs from both. No room chooses a height, a spacing or
// a line of its own: it asks here, and here asks steel.mjs (crew/runs/hull.json).
//
//   over(d, a, b)            the steel over deck d from a to b: {beams, girders}, all heights in the ship
//   footOver(d, x)           under side of the beam over deck d at x, over the floor there
//   flat(d, x), flatOf(id)   height of a lining fixed under the beams; of a room, the least of it
//   casedDepth(d, x, up)     how far the case of a beam hangs under a plaster that lies `up`
//                            below the walking surface of the deck above
//   lineOf(d, y, a, b)       the girder that a drawn line at y cases: its own y
//   falsely(what, reason)    a member that is no steel: it must say what it is and why it is drawn
//
// What cannot be is an error, with place and numbers, and not a drawing.
import {deckZ, above, UNDER, roomOf} from './plan.mjs';
import {pieces, girdersUnder, sectionUnder} from './steel.mjs';

// Ground and lining under the feet of the beams; board of a case round one beam. Both are
// inferred (crew/briefs/ceilings.md). That the grounds were fixed along the flanges is seen
// in The Shipbuilder 1911, Fig. 31, Olympic's saloon in the yard.
export const GROUND = .036, CASE = .02;
const deckOf = r => r.id.split('/')[2];

const known = new Map();
function under(deck) {
  if (!known.has(deck)) known.set(deck, pieces('beam').filter(r => deckOf(r) === deck).map(r => ({id: r.id, x: r.path[0][0], y0: r.path[0][1], y1: r.path.at(-1)[1], foot: r.path[0][2] - r.size[1] / 2, deep: r.size[1]})).sort((p, q) => p.x - q.x));
  return known.get(deck);
}
// Three rooms on A rise through the boat deck and have a roof of their own: hull-upper.mjs.
const HIGH = ['a-lounge', 'a-reading', 'a-smoke'];
export const deckOver = id => HIGH.includes(id) ? 'roof' : above(roomOf(id).d);
export const over = (d, a, b) => steel(above(d), a, b);
function steel(deck, a = -Infinity, b = Infinity) {
  return {deck, beams: under(deck).filter(m => m.x > a && m.x < b), girders: girdersUnder(deck, a, b).map(g => ({id: g.id, y: g.y, from: g.from, to: g.to, wide: g.size[0], foot: x => g.path[0][2] + (g.path.at(-1)[2] - g.path[0][2]) * (g.to > g.from ? (x - g.from) / (g.to - g.from) : 0) - g.size[1] / 2}))};
}
// Between two decks the same everywhere: covering and plate, then the beam.
export const footOver = (d, x) => deckZ(above(d), x) - deckZ(d, x) - UNDER - sectionUnder(above(d), x).deep;
export const flat = (d, x) => footOver(d, x) - GROUND;
// A room has one ceiling: it hangs under the lowest of its beams. A room without a beam over
// it asks for the wrong thing.
export function flatOf(id) {
  const r = roomOf(id), B = steel(deckOver(id), r.box[0], r.box[2]).beams.filter(m => m.y1 > r.box[1] && m.y0 < r.box[3]);
  if (!B.length) throw new Error(`${id}: no beam of the ${above(r.d)} deck lies over it, so nothing carries a ceiling`);
  return Math.min(...B.map(m => m.foot - r.floor(m.x))) - GROUND;
}
export function casedDepth(d, x, up) {
  const t = UNDER + sectionUnder(above(d), x).deep + CASE - up;
  if (t < CASE) throw new Error(`deck ${d}, x ${x.toFixed(2)}: the plaster lies ${up.toFixed(3)} under the deck above and the beam ends at ${(t + up - CASE).toFixed(3)}: there is no beam left to case. A flat lining goes to flat()`);
  return t;
}
// The same for a room whose plaster lies `h` over its floor: how far the cases of its beams hang
// under it, and the case of its girder at y. One room has one depth, the greatest it needs.
export function caseIn(id, h) {
  const r = roomOf(id), B = steel(deckOver(id), r.box[0], r.box[2]).beams.filter(m => m.y1 > r.box[1] && m.y0 < r.box[3]);
  if (!B.length) throw new Error(`${id}: no beam of the ${above(r.d)} deck lies over it, so there is none to case`);
  const t = Math.max(...B.map(m => h + r.floor(m.x) - m.foot)) + CASE;
  if (t < CASE) throw new Error(`${id}: its plaster, ${h.toFixed(3)} over the floor, lies below its beams. There is none to case`);
  return t;
}
export function girderIn(id, y, h) {
  const r = roomOf(id), [a, , b] = r.box, line = lineOf(r.d, y, a, b, .02), G = over(r.d, a, b).girders.filter(g => g.y === line);
  return Math.max(...G.flatMap(g => [Math.max(a, Math.min(g.from, g.to)), Math.min(b, Math.max(g.from, g.to))].map(x => h + r.floor(x) - g.foot(x)))) + CASE;
}
// `slack`: how far a line read from a plan or a print may miss the girder it means.
export function lineOf(d, y, a, b, slack = .35) {
  const G = over(d, a, b).girders, g = G.reduce((m, q) => !m || Math.abs(q.y - y) < Math.abs(m.y - y) ? q : m, null);
  if (!g || Math.abs(g.y - y) > slack) throw new Error(`deck ${d}, x ${a} to ${b}: no girder of the ${above(d)} deck within ${slack} of y ${y}${g ? `, the nearest lies at ${g.y}` : ''}. Name it false, with its reason, or mend the list`);
  return g.y;
}
export const FALSE = [];
export function falsely(what, reason, at) {
  if (!reason || reason.length < 20) throw new Error(`${what}: a false member needs its reason`);
  FALSE.push({what, reason, at}); return at;
}
