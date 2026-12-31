// Which rooms are second-class cabins, how many sleep in each, what each gets, and where it
// stands. No list of rooms: all of it follows from the plan by the rule below.
//
// What a cabin has comes from Olympic: two photographs (E 89, E 90) and the sale list of 1935,
// lots 3017 to 3067, cabin by cabin. How many sleep in it is the number on Plate IV.
//   always      one pair of berths; a folding washstand
//   nearly so   a hanging wardrobe at the foot of the berths, 1 ft 6 to 3 ft wide
//   most        a sofa berth; where it does not fit, a seat that folds to the wall
//
// Trying all ways takes about a second a room, so the answers are kept in
// crew/runs/cabins-second.json. After a change here or in the plan:
//   node fresh/crew/tools/cabins-second.mjs
// An answer that no longer belongs to its question is not used, but worked out anew.
import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import {itemsIn, roomOf, rooms} from '../plan.mjs';
import {shape} from './lower-kit.mjs';
import {SECOND_ROOMS} from './lower-second.mjs';
import {fit, lives, meet, pack, places, room, unpack, walk} from './cabin-fit.mjs';

export const LONG = 1.9, DEEP = .70, JOINT = .008, NARROW = .61;

// --- which rooms -----------------------------------------------------------------
// Plate IV writes 3RD CLASS PERMANENT along the port side of E from the stern to forward of
// bulkhead N, SECOND CLASS along the starboard side only; the British report counts 19
// second-class rooms there, all off the starboard passage. The plan data call the small rooms
// to port second class as well. They keep iron berths.
export const permanentThird = r => r.d === 'E' && /second-class stateroom/.test(r.purpose) && roomOf(r.id).mid[1] > 0;
export const kindOf = r => /convertible/.test(r.purpose) ? 'convertible' : /second-class stateroom/.test(r.purpose) ? permanentThird(r) ? 'third' : 'second' : null;
export const CABINS = rooms.filter(r => ['second', 'convertible'].includes(kindOf(r)) && !SECOND_ROOMS[r.id]).map(r => r.id);
// How many sleep there: the pairs of berths of the plan data repeat the numeral of the plate. A
// convertible room has one pair and, where the plan has it, a sofa berth.
export const sleeps = id => { const n = itemsIn(id).reduce((s, i) => s + (/^(bunk|cot)$/.test(i.kind) ? 2 : i.kind === 'sofaBerth' ? 1 : 0), 0); return Math.max(2, n); };

// --- pieces -----------------------------------------------------------------------
// l along the wall, d out of it, top: metres, the size of the object with a finger's room.
const TOP = {berths: 1.82, wash: 1.90, sofa: 1.29, wardrobe: 2.05}, WIDE = [.838, .762, .686, .610, .533, .457];
const berths = (wide = 0, deep = DEEP) => ({name: 'berths', l: LONG + .012 + (wide ? wide + JOINT : 0), d: deep, top: wide ? TOP.wardrobe : TOP.berths, hands: [1, -1], wide, over: ['port']});
const pair2 = {...berths(0), name: 'berths2'};
const sofa = {name: 'sofa', l: 1.872, d: .87, top: TOP.sofa};
const wash = {name: 'wash', l: 1.05, d: .60, top: TOP.wash, step: .1}, shut = {...wash, d: .32, shut: true};
const alone = {name: 'wardrobe', l: .47, d: .52, top: TOP.wardrobe, wide: .457, deep: .50, step: .1};
const seat = {name: 'seat', l: .50, d: .33, top: .75, step: .1, reach: .3}, folded = {name: 'seat', l: .50, d: .06, top: .82, foot: .36, step: .1, up: true, aside: true};
const chair = {name: 'chair', l: .48, d: .53, top: .92, step: .1, aside: true}, ladder = {name: 'ladder', l: .36, d: .26, top: 1.16, step: .1, aside: true};

// What makes a place good: E 89 and E 90 show the washstand on the wall at the head of the
// berths and the sofa across from them; that the other rooms were alike is inferred.
const along = (a, b) => Math.abs(a.n[0] * b.n[0] + a.n[1] * b.n[1]);
export const middle = c => [0, 1].map(k => c.poly.reduce((s, p) => s + p[k], 0) / 4);
export const pillow = c => c.hand > 0 ? c.s1 - .3 : c.s0 + .3;
const likes = {
  berths(c, set, R) {
    const D = room(R).doors[0], m = middle(c), far = D ? Math.hypot(...D.b.at((D.h.a + D.h.b) / 2, 0, 0).slice(0, 2).map((v, k) => v - m[k])) : 1;
    return Math.min(1.5, far * .4) - (c.over.length ? 2.2 : 0) - (c.b.l - c.piece.l > .05 && c.s0 > .02 && c.b.l - c.s1 > .02 ? .4 : 0) + (D && D.b === c.b ? -.3 : 0);
  },
  berths2: (c, set, R) => likes.berths(c, set, R) + (along(c, set[0]) > .9 ? .3 : 0),
  sofa(c, set, R) { const b = set[0], across = c.n[0] * b.n[0] + c.n[1] * b.n[1] < -.9; return (across ? 1.6 : 0) + (room(R).ports.some(p => p.b === c.b) ? .5 : 0) + (c.s0 < .1 || c.b.l - c.s1 < .1 ? .2 : 0); },
  wash(c, set) { const b = set[0], [x, y] = b.b.at(pillow(b), 0, DEEP / 2), mine = middle(c); return (along(c, b) < .3 ? 1 : 0) + Math.max(0, 1.2 - .5 * Math.hypot(x - mine[0], y - mine[1])); },
  wardrobe: c => c.s0 < .05 || c.b.l - c.s1 < .05 ? .6 : 0,
  seat: (c, set) => along(c, set.find(o => o.name === 'wash')) < .3 ? .3 : 0,
  // The ladder stays by the berths it is for.
  ladder: (c, set) => { const [x, y] = middle(set[0]), m = middle(c); return -2 * Math.hypot(x - m[0], y - m[1]); },
  chair: () => 0,
};
const score = (c, set, R) => likes[c.name](c, set, R);

// The sets a room is tried with, best first. The washstand stands open, as photographed, or
// shut where the room is too small for that. Four berths: the pair, and the sofa with a second
// bed over it or in its place a second pair; how the fourth slept beside a sofa is unresolved.
function* wanted(n, kind) {
  const four = n > 3 && kind === 'second', open = [wash, shut];
  for (const v of open) { for (const w of WIDE.filter(w => w <= .762)) yield [berths(w), sofa, v]; yield [berths(0), sofa, v, alone]; }
  if (four) for (const v of open) { yield [berths(.457), pair2, v]; yield [berths(0), pair2, v, alone]; }
  if (four || kind === 'convertible') for (const v of open) yield [berths(0), sofa, v];
  if (four) for (const v of open) yield [berths(0), pair2, v];
  for (const v of open) { for (const w of WIDE) yield [berths(w), v]; yield [berths(0), v, alone]; }
  for (const v of open) yield [berths(0), v];
  // 2 ft wide, as the berths of the third class, where nothing else goes in.
  for (const v of open) { yield [berths(.457, NARROW), v]; yield [berths(0, NARROW), v]; }
}
export function solve(id) {
  const R = shape(id), kind = kindOf(roomOf(id)), n = sleeps(id); let best = null;
  // A wardrobe that stands by itself joins what stands already: all four at once would take minutes.
  for (const set of wanted(n, kind)) { const own = set.at(-1) === alone ? set.slice(0, -1) : set; best = fit(R, own, score); if (best && own !== set) best = fit(R, [alone], score, {with: best.set}); if (best) break; }
  if (!best) throw Error(`${id}: no place for a pair of berths and a washstand`);
  let {set} = best;
  const more = piece => { let one = null; for (const c of places(R, piece)) { if (set.some(o => o.foot < c.top && c.foot < o.top && meet(c.poly, o.poly))) continue; const w = lives(R, [...set, c]); if (!w) continue; const v = score(c, set, R) + w.area; if (!one || v > one.v) one = {c, v}; } if (one) set = [...set, one.c]; return !!one; };
  // Somebody has to sit down to his boots: a seat where there is no sofa. In a room that was
  // sold as first class too, a chair, as the White Star plan has one to every room.
  // Where only one of the two goes in, the seat comes before a wardrobe that stands by itself: hooks do for that.
  const sit = () => kind === 'convertible' && more(chair) || more(seat) || more(folded);
  if (!set.some(c => c.name === 'sofa') && !sit()) { const had = set; set = set.filter(c => c.name !== 'wardrobe'); if (!sit()) set = had; }
  if (n > 3) more(ladder);
  return set;
}

// --- the answers kept --------------------------------------------------------------
import {RUNS_AT} from '../networks.mjs'; // here and not above: the text over this part belongs to the question
import {SECOND_READ, hungIn} from '../first-doors.mjs';
const FILE = new URL(`cabins-second${SECOND_READ ? '-read' : ''}.json`, RUNS_AT); // with the doors read on Plates IV and V: first-doors.mjs
// The rule as text, but for the parts that move no furniture: what hangs on walls, and this one.
const rule = () => [['./cabin-fit.mjs', '// --- things on the walls'], ['./cabin-second-rule.mjs', '// --- the answers kept']].map(([f, end]) => readFileSync(new URL(f, import.meta.url), 'utf8').replace(/\r/g, '').split(end)[0]).join();
let text = null, file = null;
export const question = id => { const R = shape(id), r = v => v.toFixed(3); text ??= rule(); return createHash('sha1').update(text + sleeps(id) + kindOf(roomOf(id)) + R.edges.map(b => [...b.p, ...b.q, ...b.holes.flatMap(h => [h.a, h.b, h.lo, h.hi])].map(r).join()).join(';') + hungIn(R)).digest('hex').slice(0, 12); };
export const answers = () => file ??= existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')).rooms : {};
export {FILE, pack};
const kept = new Map();
// The furniture of a room: {id, R, kind, n, set, walk}. `set` has places of cabin-fit.mjs, the berths first.
export function plan(id) {
  if (kept.has(id)) return kept.get(id);
  const R = shape(id), a = answers()[id], set = a?.of === question(id) ? unpack(R, a.set) : solve(id), out = {id, R, kind: kindOf(roomOf(id)), n: sleeps(id), set, walk: walk(R, set)};
  kept.set(id, out); return out;
}
