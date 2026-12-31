// First-class cabins set piece by piece after their drawing or photograph, and not by the search of
// cabin-first-rule.mjs. Each piece takes, of all places where it goes in, the one nearest its mark; the
// next smaller of its sizes only where that brings it nearer by more than SMALLER. The marks are those of crew/runs/cabins-first-plan.json
// (White Star, December 1911) unless `marks` says otherwise. In force with and without the
// connecting doors.
import {lives, meet, places} from './cabin-fit.mjs';

const SMALLER = .15;
const bed = (wide, d) => ({name: 'bed', l: 1.985, d, top: 1.20, hands: [1, -1], wide, over: ['port'], step: .02}), BROAD = bed(.864, .87), SLIM = bed(.762, .768);
const wardrobe = w => ({name: 'wardrobe', prop: 'wardrobe-first', l: +(.74 * w + .012).toFixed(3), d: .51, top: 2.14, scale: w, step: .02});
export const KIT = {
  12: [BROAD, SLIM], 1: [BROAD, SLIM], 3: [SLIM],                              // 2 ft 6 for the bed by itself: sale list
  T: [{name: 'dressing', prop: 'dressing-table-first', l: .85, d: .475, top: 1.96, scale: 1, reach: .55, step: .02}],
  W: [1, .86, .74, .66].map(wardrobe),
  B: [.32, .60].map(d => ({name: 'wash', prop: 'washstand-second', l: 1.022, d, top: 1.90, step: .01, ...(d < .5 && {shut: true})})),   // 3 ft 4, folded where the drawing has it shallow
};
// `chair`: middle of the seat and the way it faces, from its four seat corners in Fig. 111. If that leaves
// no way of .60 m to every piece and door, it takes the nearest place that does.
export const OWN = {
  'cabin-c-15': {order: ['12', '3', 'W', 'T', 'B'], marks: {T: [null, -11.027]}, sizes: {12: [SLIM], 3: [{...SLIM, hands: [-1]}]}, // the end of bed 3 by the wardrobe is as high as the head of the other: most likely the head (board #3400)
    chair: {at: [195.955, -11.447], turn: 140.9 * Math.PI / 180},
    bare: ['3'],                                // no pillow at that end in the picture: the bed is not made up, or its head is the other end
    bed: 'bed-lattice', grade: 'fine',
    // Both beds 2 ft 6 with lattice ends, measured in Fig. 111 (crew/props/bed-lattice.md); the dark inlaid set is that of the same picture.
    evidence: 'White Star plan, December 1911, for all pieces; The Shipbuilder 1911, Fig. 111 (Olympic) for the dressing table, .863 m inboard of the edge of the door to C-9', status: 'photograph', ship: 'Olympic'},
};

const mid = c => [0, 1].map(k => c.poly.reduce((s, p) => s + p[k], 0) / c.poly.length), clash = (a, b) => a.foot < b.top && b.foot < a.top && meet(a.poly, b.poly);
// `wanted`: the pieces of the plan with their marks; `chairs(w, set)`: the places of a chair, best first.
export function setAfter(id, R, wanted, chairs) {
  const {order, marks = {}, sizes = {}} = OWN[id], set = [], left = [], rest = [...wanted];
  for (const code of order) {
    const i = rest.findIndex(w => w.berth === code); if (i < 0) throw Error(`${id}: the plan has no ${code}`);
    const [w] = rest.splice(i, 1), n = w.t.n ?? [0, 0], p = w.t.p.map((v, k) => marks[code]?.[k] ?? v); let best = null;
    (sizes[code] ?? KIT[code]).forEach((piece, v) => { for (const c of places(R, piece)) {
      if (w.t.n && c.n[0] * n[0] + c.n[1] * n[1] < .9 || set.some(o => clash(o, c))) continue;
      const m = mid(c), off = Math.hypot(m[0] - p[0] - n[0] * c.d / 2, m[1] - p[1] - n[1] * c.d / 2), cost = off + v * SMALLER; if (!best || cost < best.cost) best = {cost, c: {...c, off, upper: w.upper, berth: w.berth, for: w.berth, at: w.at}};
    } });
    if (best) set.push(best.c); else left.push(code);
  }
  for (const w of rest) {
    const o = w.code === 'c' && chairs(w, set).find(o => !set.some(c => c.name !== o.c.under && clash(c, o.c)) && lives(R, [...set, o.c]));
    if (o) set.push({...o.c, for: w.berth, at: w.at}); else left.push(w.berth);
  }
  return {set, left};
}
