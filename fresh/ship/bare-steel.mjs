// The steel of a deck as the plain rooms and passages under it see it: which piece of which beam
// and girder lies over whom, and what each place shows of it. No line is made here: every one is
// a line of the one list (steel.mjs, crew/runs/hull.json), cut where the list cuts it and where
// the walls of the plan stand.
//
//   placeOver(d, x, y)       the smallest room there, or null: a passage
//   showsAt(d, R, x, y)      'bare', 'cased' or 'flat': ceilings.json for a room, its rule for a passage
//   dropAt(d, R, x, y)       how far the ceiling of that place hangs under the deck: 0 where it is bare
//   beamsOver(d)             every beam over deck d cut into stretches [{x, k, y0, y1, R, shows, ...}]
//   girdersOver(d)           the same for the girders, cut along the ship
//   panels(d)                the ceilings between cased beams, the flat ones, and the plating between bare
//                            beams, as four-cornered fields
//   hang(d, R, x, y, free)   where a lamp meant for x, y hangs clear of beams and girders
//
// What stands here about form is read in: RMG G10780 (E 90) and G10779 (E 89), Olympic, for bare
// steel; The Shipbuilder 1911, Figs 107, 110 and 111, Olympic, for cased.
import {readFileSync} from 'node:fs';
import {plan, rooms, roomOf, inside, stripsAt, deckHalf, deckZ, headAt, above, UNDER} from './plan.mjs';
import {cutAtLining, everyWay, linedAt} from './passage-lining.mjs';
import {over, CASE} from './overhead.mjs';
import {facing, middle} from './steel.mjs';
import {exposed, classAt} from './air.mjs';
import {claimed, takenBy} from './claims.mjs';

// The panel between cased beams: .17 under the walking surface above (crew/briefs/ceilings.md).
export const PANEL = .17 - UNDER, FACE = .05, HALF = .13;
const LIST = new Map(JSON.parse(readFileSync(new URL('../crew/runs/ceilings.json', import.meta.url), 'utf8')).rooms.map(r => [r.id, r]));
export const said = id => LIST.get(id);

const S = 4, hash = new Map(), key = (d, x, y) => d + '/' + Math.floor(x / S) + '/' + Math.floor(y / S);
for (const r of rooms) { if (r.id === 'officers') continue; const R = roomOf(r.id), [a, b, c, e] = R.box;
  for (let i = Math.floor(a / S); i <= Math.floor(c / S); i++) for (let j = Math.floor(b / S); j <= Math.floor(e / S); j++) { const k = r.d + '/' + i + '/' + j; if (!hash.has(k)) hash.set(k, []); hash.get(k).push(R); } }
for (const l of hash.values()) l.sort((a, b) => a.area - b.area);
export const placeOver = (d, x, y) => (hash.get(key(d, x, y)) ?? []).find(R => inside(R.ring, x, y)) ?? null;

// Is that a passage, where no room of the plan lies? Not a casing or a stair's well, for there the
// deck itself is open; not the strip between the last wall and plating that falls out over it.
const cutsByDeck = new Map();
for (const c of plan.cuts) { if (!cutsByDeck.has(c.deck)) cutsByDeck.set(c.deck, []); cutsByDeck.get(c.deck).push(c); }
const inCut = (d, x, y) => {
  const L = cutsByDeck.get(d); if (!L) return false;
  for (let i = 0; i < L.length; i++) { const c = L[i]; if (x > c.a && x < c.b && y > c.lo && y < c.hi && inside(c.outline, x, y)) return true; }
  return false;
};
// Right aft the counter leans out, so the steering compartment on C goes on under B for 2 m beyond
// the end of its own floor.
const LEANS = (d, x) => d === 'C' && x < 0 ? 'B' : d;
export const passable = (d, x, y) => !exposed(d, x, y) && stripsAt(LEANS(d, x), x).length > 0 && Math.abs(y) < deckHalf(LEANS(d, x), x) - .1 && !inCut(d, x, y);

// The port working passage of E, x 156.6 to 204.8, draws its own beams: trades/passage.mjs.
export const OTHERS = [{d: 'E', x0: 156.6, x1: 204.83, y0: 2.9, y1: 5.75, by: 'passage'}];
// Does trades/ceilings.mjs draw what hangs there? A room that another maker has is his up to the
// plate. Ask after every `before` has run: only then is it known who has what.
// Rooms with walls of their own module but the bare steel of the ship overhead: the great galley,
// its pantries and that of the restaurant (rooms/second-galley.mjs; BL24990/038).
const BARED = new Set(['d-galley', 'd-pantry1-port', 'd-pantry1-starboard', 'd-pantry2', 'b-restaurant-galley', 'd-pantry-door-1', 'd-pantry-door--1']);
export const ours = (d, R, x, y) => R ? (!claimed.has(R.id) || BARED.has(R.id)) &&!takenBy(`cabins/${d}/${R.id}#wall`) : passable(d, x, y) && !OTHERS.some(o => o.d === d && x > o.x0 && x < o.x1 && y > o.y0 && y < o.y1);

// Where `same` ends between a, where it holds, and b, where it does not.
const edge = (a, b, same) => { for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (same(m)) a = m; else b = m; } return a; };
// Stretches of one place along a line from p to q: [{R, a, b}].
function along(p, q, at, step = .12) {
  const n = Math.max(1, Math.ceil((q - p) / step)), out = []; let R = at(p), a = p, u = p;
  for (let i = 1; i <= n; i++) { const v = p + (q - p) * i / n, T = at(v); if (T !== R) { const m = edge(u, v, t => at(t) === R); out.push({R, a, b: m}); a = m; R = T; } u = v; }
  out.push({R, a, b: q}); return out;
}

// --- what a passage shows ----------------------------------------------------
// First-class passages on A, B and C are cased (film), on D and E where they lie along
// first-class rooms (inferred). Everything else is bare.
const ways = new Map();
function waysOf(d) {
  if (ways.has(d)) return ways.get(d);
  const L = [];
  for (const b of over(d, -20, 290).beams) for (const s of along(b.y0, b.y1, y => placeOver(d, b.x, y))) if (!s.R && s.b - s.a > .3) {
    const first = classAt(d, b.x) === 'first', near = [placeOver(d, b.x, s.a - .1), placeOver(d, b.x, s.b + .1)].map(R => LIST.get(R?.id)?.type);
    L.push({x: b.x, a: s.a, b: s.b, vote: ['A', 'B', 'C'].includes(d) ? first : near.some(t => t && t !== 'bare')});
  }
  L.sort((p, q) => p.x - q.x);
  // Two-pointer window for |q.x - s.x| < 5 (O(N * W) instead of O(N^2))
  for (let i = 0, lo = 0; i < L.length; i++) {
    const s = L[i];
    while (lo < i && s.x - L[lo].x >= 5) lo++;
    let n = 0, t = 0;
    for (let j = lo; j < L.length && L[j].x - s.x < 5; j++) { const q = L[j]; if (q.a < s.b && q.b > s.a) { n++; t += q.vote; } }
    s.cased = t > n / 2;
  }
  ways.set(d, L);
  return L;
}
export function showsAt(d, R, x, y) {
  if (R) return LIST.get(R.id)?.type ?? 'bare';
  const lined = linedAt(d, x, y) !== null; if (lined && !everyWay(d)) return 'flat';
  const L = waysOf(d);
  // Binary search nearest x in sorted L, then expand outward only while |s.x - x| < far
  let lo = 0, hi = L.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (L[mid].x < x) lo = mid + 1; else hi = mid; }
  let best = null, far = Infinity;
  for (let i = lo; i < L.length && L[i].x - x < far; i++) { const s = L[i]; if (y > s.a - .06 && y < s.b + .06) { far = s.x - x; best = s; break; } }
  for (let i = lo - 1; i >= 0 && x - L[i].x < far; i--) { const s = L[i]; if (y > s.a - .06 && y < s.b + .06) { far = x - s.x; best = s; break; } }
  return !best?.cased ? 'bare' : lined && narrow(d, x, y) ? 'flat' : 'cased';
}
// A passage and no hall: rooms on both hands, one way or the other, not more than BROAD apart.
const BROAD = 2.7 /* it stood at 2.6, but the breadth was counted up to .10 short: see below */, slim = new Map();
function narrow(d, x, y) {
  // Asked at the middle of its cell, for the answer is kept for the whole of it. With the point of whoever came first it hung on the order
  // of the modules: at B 173.66 the ceiling was drawn as a hall's to starboard and as a passage's to port, with a slot at the joint.
  // Cells of .01, for with .05 the middle lies up to .025 off and the edge of a lining moved by so much. And measured to the edge itself:
  // in whole steps of .05 a place 2.67 broad came out as 2.55 or 2.60, by turns every few centimetres.
  const i0 = Math.round(x * 100), j0 = Math.round(y * 100), k = `${d} ${i0} ${j0}`; if (slim.has(k)) return slim.get(k); x = i0 / 100; y = j0 / 100;
  const free = (i, j) => !placeOver(d, x + i, y + j) && passable(d, x + i, y + j);
  const wide = (i, j) => [-1, 1].reduce((n, s) => { let t = 0; while (t < BROAD && free(s * i * (t + .05), s * j * (t + .05))) t += .05; return n + (t < BROAD ? edge(t, t + .05, v => free(s * i * v, s * j * v)) : t); }, 0);
  const is = wide(0, 1) < BROAD || wide(1, 0) < BROAD; slim.set(k, is); return is;
}
export function dropAt(d, R, x, y) {
  if (d === 'boat' || !ours(d, R, x, y)) return 0;
  const t = showsAt(d, R, x, y); if (!R && t === 'flat') return headAt(d, x) - deckZ(d, x) - linedAt(d, x, y);
  return t === 'cased' ? PANEL : t === 'flat' ? (LIST.get(R.id).below ?? .39) - UNDER : 0;
}

// --- beams -------------------------------------------------------------------
const kept = new Map(), once = (name, make) => { if (!kept.has(name)) kept.set(name, make()); return kept.get(name); };
export const rimOf = (d, x, s) => !s.R && (s.b - s.a < .8 || Math.abs((s.a + s.b) / 2) > deckHalf(LEANS(d, x), x) - .1);
// `k`: the way the flanges look. The place under a beam is the one under the middle of its flange.
export const beamsOver = d => once('b' + d, () => over(d, -20, 290).beams.flatMap(b => {
  const k = facing(b.x, above(d)), x = b.x + k * .045, L = along(b.y0, b.y1, y => placeOver(d, x, y)), out = [];
  // Beyond the ring of a room at the side lies the strip up to the plating, which is no passage. Forward the side
  // falls out so far between two decks that it is over .8 broad: taken for a passage and then for none, it lost its
  // beams, and those of the room ended in the air short of their knees (walk-2, 160).
  const rim = s => rimOf(d, x, s);
  for (const [i, s] of L.entries()) {
    if ((i === 0 || i === L.length - 1) && L.length > 1 && rim(s)) continue;
    const first = i === 0 || i === 1 && rim(L[0]), last = i === L.length - 1 || i === L.length - 2 && rim(L.at(-1)), m = (s.a + s.b) / 2, shows = showsAt(d, s.R, x, m);
    const free = shows === 'bare', y0 = first ? free ? b.y0 : s.a : s.a + FACE, y1 = last ? free ? b.y1 : s.b : s.b - FACE; if (y1 - y0 < .12) continue;
    // A wall may stand in the breadth of the beam: [lo, hi] is what of it this place can see.
    const lim = way => { const e = way * .13; return placeOver(d, x + e, m) === s.R ? Infinity : Math.abs(edge(0, e, t => placeOver(d, x + t, m) === s.R)); };
    const lo = x - lim(-1), hi = x + lim(1); if (!s.R && (hi - lo < .25 || !passable(d, x, m))) continue; // the second is the thickness of a bulkhead
    out.push({id: b.id, x: b.x, k, y0, y1, R: s.R, shows, foot: b.foot, deep: b.deep, top: b.foot + b.deep, lo, hi, ends: [first, last]});
  }
  return out;
}));

// --- girders -----------------------------------------------------------------
export const girdersOver = d => once('g' + d, () => over(d, -20, 290).girders.flatMap(g => {
  const [from, to] = [Math.min(g.from, g.to), Math.max(g.from, g.to)];
  return along(from, to, x => placeOver(d, x, g.y)).flatMap(s => {
    const m = (s.a + s.b) / 2, x0 = s.a + (s.a > from ? FACE : 0), x1 = s.b - (s.b < to ? FACE : 0); if (x1 - x0 < .12) return [];
    const lim = way => { const e = way * (HALF + CASE + .02); return placeOver(d, m, g.y + e) === s.R ? Infinity : Math.abs(edge(0, e, t => placeOver(d, m, g.y + t) === s.R)); };
    if (!s.R && !passable(d, m, g.y)) return [];
    return [{id: g.id, y: g.y, x0, x1, R: s.R, shows: showsAt(d, s.R, m, g.y), foot: g.foot, half: g.wide / 2, lo: g.y - lim(-1), hi: g.y + lim(1)}];
  });
}));

// --- ceilings between the beams ------------------------------------------------
const cutsOverMap = new Map();
const cutsOver = d => {
  let L = cutsOverMap.get(d);
  if (!L) {
    L = (cutsByDeck.get(above(d)) ?? []).map(c => ({c, round: isRound(c)}));
    cutsOverMap.set(d, L);
  }
  return L;
};
// A round opening is left out by its whole rectangle: looked at only at both ends of a bay, its
// edge was a chord, and the plating stood up to .23 m into the well of the galleys' round stair.
const isRound = c => c.outline.length > 15 && c.outline.every(p => Math.abs(Math.hypot((p[0] - (c.a + c.b) / 2) / (c.b - c.a), (p[1] - (c.lo + c.hi) / 2) / (c.hi - c.lo)) - .5) < .02);
const holed = (d, x, y) => {
  const L = cutsOver(d);
  for (let i = 0; i < L.length; i++) { const {c, round} = L[i]; if (x > c.a && x < c.b && y > c.lo && y < c.hi && (round || inside(c.outline, x, y))) return true; }
  return false;
};
// Between two neighbouring corners of the plan nothing begins or ends along the ship, so a field
// is found by one look across the ship at each end of it. Fields that go on are joined, but
// never across a beam: there the case divides them.
export const panels = d => once('p' + d, () => {
  if (d === 'boat' || !stripsAt(above(d) ?? '', 130).length) return [];
  const mine = rooms.filter(r => r.d === d && r.id !== 'officers').map(r => roomOf(r.id)), B = over(d, -20, 290).beams.map(b => b.x + facing(b.x, above(d)) * .045);
  const X = [...new Set([...mine.flatMap(R => R.ring.map(p => p[0])), ...cutsOver(d).flatMap(({c}) => [c.a, c.b]), ...B].map(v => Math.round(v * 1000) / 1000))].sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > .004), beam = new Set(B.map(v => Math.round(v * 1000)));
  const strip = (x, u, v) => { const D = [...over(d, x - 1.2, x + 1.2).beams]; if (!D.length) return []; const lo = Math.min(...D.map(b => b.y0)), hi = Math.max(...D.map(b => b.y1)); const L = along(lo, hi, y => holed(d, x, y) ? undefined : placeOver(d, x, y), .15);
    // The plating of a bare room goes on over that strip too, or the deckhead changes shade along the line of the plan.
    if (L.length > 1 && L[0].R === null && rimOf(d, x, L[0]) && L[1].R && showsAt(d, L[1].R, x, L[1].a + .01) === 'bare') { L[1].a = L[0].a; L.shift(); }
    const [p, q] = L.slice(-2); if (q && q.R === null && rimOf(d, x, q) && p.R && showsAt(d, p.R, x, p.b - .01) === 'bare') { p.b = q.b; L.pop(); }
    return L.filter(s => s.R !== undefined && s.b - s.a > .08).flatMap(s => cutAtLining(d, x, s)); };
  // Where a passage opens into a hall one stretch of deck reaches over both, and what is in its middle was drawn over all of it: the
  // passage kept the open panels of the hall, with its casings and ducts in sight behind the edge of its trunk (note 180, C at x 164).
  // Cut where the lining begins, at the corner of the wall there; one look in the middle of each bay. A strip narrower than .5 is the
  // reach of a door or a step in the wall, and no passage.
  const corners = [...new Set(mine.flatMap(R => R.ring.map(p => p[1])))];
  const mouths = x => !everyWay(d) ? [] : strip(x).filter(s => s.R === null).flatMap(s => {
    const L = along(s.a, s.b, y => showsAt(d, null, x, Math.min(s.b - .03, Math.max(s.a + .03, y))) === 'flat').map(q => ({a: q.a, b: q.b, k: q.R})), out = [];
    for (let i; L.length > 1 && (i = L.findIndex(q => q.b - q.a < .5)) >= 0;) { const n = i ? i - 1 : 1; L[n].a = Math.min(L[n].a, L[i].a); L[n].b = Math.max(L[n].b, L[i].b); L.splice(i, 1); }
    for (let i = 1; i < L.length; i++) if (L[i].k !== L[i - 1].k) { const v = L[i].a, c = corners.reduce((p, q) => Math.abs(q - v) < Math.abs(p - v) ? q : p, Infinity); out.push(Math.abs(c - v) < .12 ? c : v); }
    return out; });
  const cutIn = (S, Y) => S.flatMap(s => { const I = s.R === null ? Y.filter(y => y > s.a + .3 && y < s.b - .3) : []; if (!I.length) return [s]; const E = [s.a, ...I, s.b]; return E.slice(1).map((b, i) => ({R: null, a: E[i], b, cut: true})); });
  const shared = (p, q) => Math.min(p.b, q.b) - Math.max(p.a, q.a);
  const done = []; let live = [];
  for (let i = 1; i < X.length; i++) {
    const a = X[i - 1], b = X[i], e = Math.min(.002, (b - a) / 4), Y = mouths((a + b) / 2), P = cutIn(strip(a + e), Y), Q = cutIn(strip(b - e), Y), next = [];
    for (const p of P) { let q = Q.find(q => q.R === p.R && q.a < p.b && q.b > p.a); if (q && p.cut) q = Q.filter(q => q.R === null).reduce((m, q) => shared(p, q) > shared(p, m) ? q : m, q); if (!q) continue; const m = (a + b) / 2, y = (p.a + p.b + q.a + q.b) / 4; if (!p.R && !passable(d, m, y)) continue;
      const shows = showsAt(d, p.R, m, y);
      const was = shows !== 'flat' && beam.has(Math.round(a * 1000)) ? null : live.find(f => f.R === p.R && f.shows === shows && Math.abs(f.at[1][0] - p.a) < .012 && Math.abs(f.at[1][1] - p.b) < .012 && Math.abs((q.a - f.at[0][0]) * (f.b - f.a) - (f.at[1][0] - f.at[0][0]) * (b - f.a)) < .02);
      if (was) { was.b = b; was.at[1] = [q.a, q.b]; next.push(was); } else { const f = {a, b, R: p.R, shows, at: [[p.a, p.b], [q.a, q.b]]}; done.push(f); next.push(f); } }
    live = next;
  }
  // `open`: the same room goes on beyond this end, with no wall across. The outline of the plan only
  // steps there, so nothing hides the edge: a field that stopped short of it for a cornice left a slot
  // .17 m broad, through which one saw the deck (hall of C at x 158.90 and 159.69).
  const wall = (x, lo, hi) => plan.houses[d].walls.some(w => Math.abs(w.p[0] - x) < .1 && Math.abs(w.q[0] - x) < .1 && Math.min(hi, Math.max(w.p[1], w.q[1])) - Math.max(lo, Math.min(w.p[1], w.q[1])) > .2);
  const open = (f, i) => done.some(o => { if (o === f || o.R !== f.R || o.shows !== f.shows || Math.abs((i ? o.a : o.b) - (i ? f.b : f.a)) > .003) return false; const lo = Math.max(f.at[i][0], o.at[1 - i][0]), hi = Math.min(f.at[i][1], o.at[1 - i][1]); return hi - lo > .3 && !wall(i ? f.b : f.a, lo, hi); });
  // The lining of a passage has free edges: at its ends, and where a cross passage opens into it.
  // `free`: [end a, end b, side 0, side 1], where the passage goes on with no wall and no lining.
  const free = f => f.R || f.shows !== 'flat' ? null : [0, 1].map(i => !open(f, i) && !wall(i ? f.b : f.a, ...f.at[i])).concat([0, 1].map(s => { const m = (f.a + f.b) / 2, y = (f.at[0][s] + f.at[1][s]) / 2 + (s ? .15 : -.15); return placeOver(d, m, y) === null && passable(d, m, y) && showsAt(d, null, m, y) !== 'flat' && done.some(o => o !== f && !o.R && m > o.a && m < o.b && y > o.at[0][0] && y < o.at[0][1]); }));
  const isBeam = x => beam.has(Math.round(x * 1000)); return done.filter(f => f.b - f.a > .02).map(f => ({...f, beams: [isBeam(f.a), isBeam(f.b)], open: [open(f, 0), open(f, 1)], free: free(f), drop: dropAt(d, f.R, (f.a + f.b) / 2, (f.at[0][0] + f.at[0][1]) / 2)}));
});

// --- lamps -------------------------------------------------------------------
// On the plating midway between two beams, or on the panel there. Bare: E 90, where a bulb hangs
// in the bay. `free(x, y)` may shut out more. The place asked for stands if there is none better.
export function hang(d, R, x, y, free = () => true) {
  if (d === 'boat' || !stripsAt(d, x).length || !ours(d, R, x, y)) return {x, y, drop: 0};
  const {beams, girders} = over(d, x - 1.6, x + 1.6), deck = above(d), clear = (u, v) => beams.every(b => { const k = facing(b.x, deck); return v < b.y0 - .1 || v > b.y1 + .1 || u < b.x + Math.min(-.075, k * .089) - .11 || u > b.x + Math.max(k * .089, .075) + .11; }) && girders.every(g => u < Math.min(g.from, g.to) - .1 || u > Math.max(g.from, g.to) + .1 || Math.abs(v - g.y) > HALF + CASE + .11);
  const same = (u, v) => [[.14, 0], [-.14, 0], [0, .14], [0, -.14]].every(([a, b]) => placeOver(d, u + a, v + b) === R);
  let best = null; for (const dy of [0, .15, -.15, .3, -.3, .45, -.45]) for (let i = -24; i <= 24; i++) {
    const u = x + i * .02, v = y + dy, cost = Math.abs(u - middle(u)) + Math.abs(dy) * .6 + Math.abs(i) * .002; if (best && cost >= best.cost || !clear(u, v) || !same(u, v) || !free(u, v)) continue; best = {x: u, y: v, cost};
  }
  const p = best ?? {x, y}; return {x: p.x, y: p.y, moved: best ? Math.hypot(p.x - x, p.y - y) : 0, stuck: !best && beams.length > 0, drop: dropAt(d, R, p.x, p.y)};
}
