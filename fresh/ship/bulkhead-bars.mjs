// Stiffeners of the watertight bulkheads: where each stands, on which face, and what carries it
// where a shaft, a pipe or a door goes through. One rule for what is drawn (hull.mjs), for the
// notches in the floors (machinery-floors.mjs) and for the list of her steel (structure/flats.mjs).
//
// The owner, on note 130: "then the beam is randomly cut for a pipe! the beams are structural!"
//
// Which face. The gear of a drop door hangs on a plain face: The Shipbuilder 1911, Fig. 21, where
// upright rows of rivets show the stiffeners behind it, and H1471 and H1487, Olympic. Plate VI draws
// bulkhead K with its webs in boiler room 1, before it; the gear of door K is on the after side here.
// So: away from the gear. The side of the gear at each door is inferred (bulkhead-sides.mjs), and with it
// this. The doors of J to E hang on the far end of a passage through the bunker, not on the bulkhead. E has
// its stiffeners on the after face: the swimming bath, st0279 and H1550. J to F, P and A follow E: inferred.
// Where. On multiples of 29 7/8 in (Wilding q20640 to 20642) from the middle line, as both ships show at E.
// Among boilers and engines every second one is drawn.
// How an opening is framed: no drawing of it is known. Inferred: an upright close by on either hand, from
// deck to deck, and between them a level header of the same bar over and under the opening, on which the
// stiffeners that the opening cuts are landed. Mauretania has level plates tied between her stiffeners
// (The Shipbuilder 1907, Fig. 7: "9/20 flanged", 3 by 3 angles).
import {plan, half, deckZ, stripsAt, DECKS, PIERCED, PASSAGE} from './plan.mjs';
import {headAt} from './hold-heads.mjs';
import {HAND} from './bulkhead-sides.mjs';

export const PITCH_OF = .7588, LEG = .089, ROOM = .045, SHORT = .25;
const near = (a, b, e = .02) => Math.abs(a - b) < e;
export const gatesAt = x => plan.machinery.doors.filter(w => near(w.x, x));
// 1: they stand on the fore face, -1: on the after face. At B the trunk of the stairs lies behind it.
export const faceOf = (x, y = 9) => { const w = gatesAt(x)[0]; return w ? -HAND(w) : near(x, PASSAGE.shaft.b, .05) && Math.abs(y) < PASSAGE.shaft.half + .15 ? 1 : -1; };
// The ring that closes the opening round a shaft: its radius, and where it is cut straight because the guides of a
// door pass, .20 beyond the doorway. From the width of the door, so a door of another width moves it.
export const ringOf = h => h.r + (Math.abs(h.y) < .1 ? .075 : .30);
export const straightOf = h => { if (Math.abs(h.y) > .1) return null; const at = Math.max(-9, ...gatesAt(h.x).filter(w => w.y < h.y).map(w => w.y + w.width / 2 + .20)); return at > h.y - ringOf(h) ? at : null; };
// Walls that meet a bulkhead on the face k: a header may end on them.
const wallsAt = (x, k) => near(x, 28.346) && k > 0 ? [-1.706, 1.706] : near(x, 44.806) && k < 0 ? [-3.64, 3.64] : [];
// Every wall that meets a bulkhead, on either face: tunnels, vestibule, passage and trunk of the stairs. No butt of
// its plates comes to lie behind one, and the light is kept close by on both sides of it (notes 136, 138).
export const meets = x => near(x, 28.346) ? [-1.706, 1.706] : near(x, 44.806) ? [-3.64, 3.64] : near(x, 197.4, .05) ? [-2.475, 2.475] : near(x, 200.25, .03) ? [-2.475, -PASSAGE.half, PASSAGE.half, 2.475] : near(x, 215.8, .03) ? [-PASSAGE.half, PASSAGE.half] : near(x, PASSAGE.shaft.b, .05) ? [-PASSAGE.shaft.half, PASSAGE.shaft.half] : [];
// The firemen's passage meets D and C: its roof carries what stands over it (HOOD.head and HEAD in machinery-passage.mjs).
const roofAt = x => near(x, 200.25, .03) ? 4.65 : near(x, 215.8, .03) ? PASSAGE.head + .03 : null;

// A bulkhead is drawn in pieces round its doors. A stiffener belongs to all of it: the pieces of one deck in
// one plane that touch each other. {id, d, x, lo, hi, z0, h0, pieces}
export function lines() {
  const out = [], P = plan.bulkheads.filter(b => near(b.a[0], b.b[0], .01) && !/^Doorway/.test(b.id) && Math.abs(b.b[1] - b.a[1]) > .02).map(b => ({b, lo: Math.min(b.a[1], b.b[1]), hi: Math.max(b.a[1], b.b[1])})).sort((p, q) => p.lo - q.lo);
  for (const {b, lo, hi} of P) {
    const l = out.find(o => near(o.x, b.a[0], .01) && o.d === b.d && lo < o.hi + .02);
    if (l) { l.hi = Math.max(l.hi, hi); l.z0 = Math.min(l.z0, b.z0); l.h0 = Math.max(l.h0, b.h0); l.pieces.push(b); } else out.push({id: b.id, d: b.d, x: b.a[0], lo, hi, z0: b.z0, h0: b.h0, pieces: [b]});
  }
  return out;
}
// What goes through between two heights: {lo, hi, z0, z1}, with the room its flange or frame needs.
export function openings(l, top) {
  const {x, z0} = l, out = [];
  for (const h of PIERCED) if (near(h.x, x) && h.y > l.lo && h.y < l.hi) {
    const box = h.closes === 'stuffing box', R = box ? ringOf(h) : h.r + .12;
    out.push({what: h.what, lo: box && straightOf(h) !== null ? straightOf(h) - .01 : h.y - R - .02, hi: h.y + R + .02, z0: h.z - R - (box ? .03 : .09) /* the steam pipes fall towards the engines */, z1: h.z + R + .03, pipe: !box});
  }
  // A doorway is where the pieces leave a gap over one another.
  const cols = [...new Set(l.pieces.flatMap(b => [b.a[1], b.b[1]]))].sort((a, b) => a - b), holes = [];
  for (let i = 1; i < cols.length; i++) {
    const a = cols[i - 1], b = cols[i], m = (a + b) / 2; if (b - a < .02) continue; let z = z0;
    for (const p of l.pieces.filter(p => (p.a[1] - m) * (p.b[1] - m) < 0).sort((p, q) => p.z0 - q.z0)) {
      if (p.z0 > z + .05) { const last = holes.at(-1); if (last && near(last.hi, a) && near(last.z1, p.z0)) last.hi = b; else holes.push({lo: a, hi: b, z0: z, z1: p.z0}); }
      z = Math.max(z, p.h0);
    }
  }
  // Under a sill lower than 1 m there is a floor and no room for a bar.
  const roof = roofAt(x);
  for (const h of holes) out.push({what: roof ? 'passage' : 'doorway', roof, lo: h.lo - (roof ? .03 : .06), hi: h.hi + (roof ? .03 : .06), z0: h.z0 - z0 < 1 ? z0 : h.z0 - .06, z1: roof ?? h.z1 + (l.d === 'E' && near(x, 28.346) ? .37 /* three pipes pass close by the jamb of the door on E: under its header too */ : l.d !== 'tankTop' ? .06 : near(x, 149.047) ? .18 : near(x, 166.421) ? .35 : .06) /* at G and F the cables of the doors come in under the header */});
  return out.filter(o => o.z1 > z0 + .15 && o.z0 < top - .02).sort((a, b) => a.lo - b.lo);
}
// Stiffeners set a little aside, so that a pipe, duct or cable goes between two of them, as Plate VI draws it at K.
// By `x/deck`: {where the rule puts it: where it stands}; null: its neighbour does its work. Read against the runs of
// today with crew/tools/steel-cross.mjs; tests/fresh-steel-cross.test.js says when one no longer fits.
const ASIDE = {
  '28.3/F': {'6.83': 6.439}, '28.3/E': {'-3.79': -3.754, '3.96': null, '4.55': 4.493}, '44.8/E': {'-7.59': -7.598, '4.43': 4.496}, '64.0/E': {'-6.97': -6.958, '4.90': 5.004}, '65.0/tankTop': {'-5.31': -5.392},
  '81.4/E': {'-8.18': -8.084, '-6.97': -6.961, '7.40': 7.455}, '102.4/F': {'9.86': 9.844}, '102.4/E': {'-7.59': -7.548, '-5.31': -4.902, '3.79': 3.764, '6.83': 6.759, '7.31': 7.336}, '113.4/tankTop': {'3.79': 3.725},
  // Between the steam pipe and the passage one upright serves both; the feed main and a suction pass on either hand.
  '131.7/tankTop': {'-4.99': -5.24, '-3.94': -3.79}, '149.0/tankTop': {'-4.95': -5.24, '-3.98': -3.79, '-1.90': -1.838}, '166.4/tankTop': {'-4.91': -5.24, '-4.02': -3.79, '-1.90': -1.738}, '183.8/tankTop': {'-4.85': -4.83, '-4.08': null, '-3.83': -3.79},
  '231.3/tankTop': {'-0.76': -.709},
};
// From which floor to which deck the bars of a line stand on its face q. The plans part a bulkhead at one height, but
// at O, B and E the decks lie at different heights before and behind it: at O the orlop is at 5.97 abaft and at 6.67
// before. The bars on the fore face ended at 5.97, in mid air, and the feet of those over them hung there apart, on
// another pitch (notes 130 and 131). So the deck on the side of the bars counts, and what is really overhead there
// (hold-heads.mjs). Null: that face has no such deck, and the bars of the length below go on past it. `cut`: other
// heights than the plate itself has. `floor`, `deck`: the decks; `top`: where the bar ends, under the plating.
const reachOf = (l, q, full) => {
  const at = l.x + q * .2, D = DECKS.filter(d => d === 'tankTop' || stripsAt(d, at).length).map(d => [d, d === 'tankTop' ? l.d === 'tankTop' ? l.z0 : 1.6 : deckZ(d, at)]), own = D.find(p => p[0] === l.d);
  if (!own && D.some(p => p[1] < l.z0 - .3 && lines().some(m => m.d === p[0] && near(m.x, l.x, .01) && m.lo < l.lo + .5 && m.hi > l.hi - .5))) return null;
  const same = (a, b) => a === undefined || near(a, b, .05) ? b : a, floor = same(own?.[1], l.z0), deck = same(D.find(p => p[1] > floor + 1)?.[1], l.h0), cap = deckZ(l.x > 60 && l.x < 200 ? 'F' : 'G', at) - .1, over = l.d === 'tankTop' ? headAt(at) : null;
  return {z0: floor, floor, deck, top: full ? deck : Math.min(over ?? deck - .098, cap + .002), cut: floor !== l.z0 || deck !== l.h0};
};
// The stiffeners of one line: {k, bars: [{y, k, from, to, on: [below, above]}], headers: [{z, up, y0, y1, on: [left, right]}]}.
// `y` is the line of the web; its foot lies from there LEG towards k. `on` names what holds an end: 'floor',
// 'deck', 'header', 'roof', 'side' (of the ship); of a header: 'bar', 'wall', 'side'. `full`: to the deck, and every one.
export function stiffening(l, {full = false} = {}) {
  const {x, lo, hi} = l, k = faceOf(x), S = Object.fromEntries([1, -1].map(q => [q, reachOf(l, q, full)])), own = S[k] ?? S[-k], none = {k: 0, z0: l.z0, top: l.h0, bars: [], headers: [], openings: []}; if (!own) return none;
  const {z0, top} = own; if (top < z0 + .3 || hi - lo < 1) return {...none, z0, top};
  // A doorway of the length over or under this one lies before these bars where the deck on their side does.
  const O = [...openings(l, top), ...own.cut ? lines().filter(m => m.d !== l.d && near(m.x, x, .01) && m.lo < hi && m.hi > lo).flatMap(m => openings(m, m.h0)).filter(o => o.what === 'doorway') : []].filter(o => o.z1 > z0 + .15 && o.z0 < top - .02), walls = wallsAt(x, k), hold = x < 64 || x > 201;
  // Room on the ship's side. `low(y)`: from which height a bar at y stands within her.
  const reach = z => Math.min(half(x, Math.max(.6, z)), half(x + k * .2, Math.max(.6, z))) - .13, out = y => Math.max(Math.abs(y), Math.abs(y + k * LEG));
  const at = y => S[faceOf(x, y)], low = y => { const s = at(y); let z = s.z0; while (z < s.top && out(y) > reach(z)) z += .05; return z; }, stands = y => y > lo + .1 && y < hi - .1 && at(y) && at(y).top - low(y) > 1;
  const clear = y => walls.every(w => Math.abs(y - w) > .11 && Math.abs(y + k * LEG - w) > .11), moved = new Set(), /* one set aside may stand closer to the lagging of a pipe */ room = (o, y) => !moved.has(y) ? .001 : o.pipe ? .115 : .02, cutBy = y => O.filter(o => Math.max(y, y + k * LEG) > o.lo + room(o, y) && Math.min(y, y + k * LEG) < o.hi - room(o, y));
  const posts = []; for (let n = Math.ceil(lo / PITCH_OF); n * PITCH_OF < hi; n++) { const y = n * PITCH_OF; if ((full || hold || n % 2 === 0) && stands(y) && clear(y)) posts.push(y); }
  // Uprights beside each opening. Where two openings lie close together they share one.
  const frame = [];
  for (const o of O) for (const q of [-1, 1]) {
    const edge = q < 0 ? o.lo : o.hi, y = [ROOM, .02, .005].map(d => edge + q * (d + (q === k ? 0 : LEG))).find(y => stands(y) && clear(y) && !cutBy(y).length);
    if (y !== undefined && !frame.some(f => Math.abs(f - y) < .2)) frame.push(y);
  }
  const aside = ASIDE[`${x.toFixed(1)}/${l.d}`] ?? {}, all = [...frame, ...posts.filter(y => frame.every(f => Math.abs(f - y) > .30))].flatMap(y => { const to = aside[y.toFixed(2)]; if (to === undefined) return [y]; if (to === null) return []; moved.add(to); return [to]; }).sort((a, b) => a - b), TOL = .15, bars = [], levels = [];
  for (const o of O) { if (o.z0 > z0 + TOL) levels.push({o, z: o.z0 - .02, up: -1}); if (!o.roof && o.z1 < top - TOL) levels.push({o, z: o.z1 + .02, up: 1}); }
  for (const y of all) {
    const foot = low(y), {z0, top, floor, deck} = at(y); let runs = [[foot, top, foot > z0 + .01 ? 'side' : 'floor', 'deck']];
    for (const o of cutBy(y)) runs = runs.flatMap(([a, b, p, q]) => {
      const c = o.z0 > z0 + TOL ? o.z0 - .02 : z0, d = o.z1 < top - TOL ? o.z1 + (o.roof ? 0 : .02) : top;
      return [...c > a ? [[a, Math.min(b, c), p, b > c ? 'header' : q]] : [], ...d < b ? [[Math.max(a, d), b, a < d ? o.roof ? 'roof' : 'header' : p, q]] : []];
    });
    for (const [a, b, p, q] of runs) if (b - a > SHORT) bars.push({y, k: faceOf(x, y), from: a, to: b, on: [p, q], floor, deck});
  }
  const headers = levels.map(({o, z, up}) => {
    const holds = b => b.from < z - .1 && b.to > z + .1, L = [{y: Math.max(lo, -reach(z) - .1), on: 'side'}], R = [{y: Math.min(hi, reach(z) + .1), on: 'side'}];
    for (const b of bars) if (holds(b)) { if (Math.max(b.y, b.y + k * LEG) <= o.lo + room(o, b.y) + .001) L.push({y: b.y, on: 'bar'}); if (Math.min(b.y, b.y + k * LEG) >= o.hi - room(o, b.y) - .001) R.push({y: b.y, on: 'bar'}); }
    for (const v of walls) if (v < o.lo) L.push({y: v, on: 'wall'}); else if (v > o.hi) R.push({y: v, on: 'wall'});
    const a = L.reduce((m, q) => q.y > m.y ? q : m), b = R.reduce((m, q) => q.y < m.y ? q : m); return {z, up, k, y0: a.y, y1: b.y, on: [a.on, b.on], what: o.what};
  });
  return {k, z0, top, bars, headers, openings: O};
}
