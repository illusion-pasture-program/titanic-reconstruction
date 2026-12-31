// Where a pipe, duct or cable lies among bare steel. No drawing: it takes the steel of a
// place from the one list (structure/list.mjs) and a rough course, and gives back a course
// that fits, what holds it, and what it passes. crew/briefs/how-she-was-routed.md has the
// pictures behind each rule and says which hold elsewhere.
//
//   steelUnder(deck)                      beams and girders under a deck, as numbers
//   overPlate(beam, next)                 the plate that stands over a girder between two beams
//   athwart({deck, d, x, from, to})       from side to side: between two beams, over the girders
//   foreAndAft({deck, d, girder, out, from, to})   under the beams, beside the web of a girder
//   riser({side, d, x, z0, z1})           up the ship's side, in the bay between two frames
//   faults(run, deck)                     what a course, whoever laid it, does against the steel
//
// A course is {path, size, holds, over, fall}: the first two and `fall` are those of
// crew/RULES.md, section 5. `drop` lowers all heights: for a room whose ceiling does not
// lie at the heads of the listed beams. Since #2497 they agree within .005 but for a few.
import {items, toe} from './structure/list.mjs';
import {FILL, overPlate} from './structure/joints.mjs';

// RULE: what may be changed by evidence only. Measured on RMG 20506 and H1550, Olympic.
export const RULE = {
  over: .004,      // least air between the under side of a pipe and the table it crosses
  under: .004,     // air between a pipe and the beams it hangs under
  deck: .03,       // least air to the deck plate: the strap goes round there
  steel: .01,      // least air to a beam or a frame
  hanger: 2.7,     // farthest from one strap to the next: -5.37 and -8.04 in 20506
  fall: .005,      // a metre, outboard: 20506, not more than .009
  beside: .40,     // from the web of the girder to a pipe that goes along it: 20506, +-.10
  hole: .05,       // what goes through the holes of the plate over a girder
  plate: FILL,     // how much of a bay that plate fills; the rest is open to pipes
  stand: .03,      // from the plating to a riser
};
const span = m => { const S = m.section, lo = k => Math.min(...S.map(r => r[k])), hi = k => Math.max(...S.map(r => r[k])); return {u0: lo(0), v0: lo(1), u1: hi(2), v1: hi(3)}; };
const along = (P, k, v) => { const Q = P[0][k] <= P.at(-1)[k] ? P : [...P].reverse(); let i = Q.findIndex(p => p[k] >= v); i = Math.min(Q.length - 1, Math.max(1, i < 0 ? Q.length - 1 : i)); const [a, b] = [Q[i - 1], Q[i]], t = Math.min(1, Math.max(0, (v - a[k]) / (b[k] - a[k] || 1))); return a.map((n, j) => n + (b[j] - n) * t); };

const decks = new Map();
export function steelUnder(deck) {
  if (decks.has(deck)) return decks.get(deck);
  const beams = [], girders = [];
  for (const m of items()) if (m.deck === deck && m.path && (m.what === 'beam' || m.what === 'girder')) {
    const s = span(m), Y = m.path.map(p => p[1]), X = m.path.map(p => p[0]);
    if (m.what === 'beam') beams.push({id: m.id, x: m.x, aft: m.x + s.u0, fore: m.x + s.u1, foot: m.path[0][2] + s.v0, head: m.path[0][2] + s.v1, y0: Math.min(...Y), y1: Math.max(...Y)});
    if (m.what === 'girder') girders.push({id: m.id, y: m.path[0][1], half: s.u1, a: Math.min(...X), b: Math.max(...X), top: x => along(m.path, 0, x)[2] + s.v1, foot: x => along(m.path, 0, x)[2] + s.v0});
  }
  beams.sort((p, q) => p.x - q.x); const out = {deck, beams, girders}; decks.set(deck, out); return out;
}
export {overPlate};

const crosses = (g, x, y0, y1) => x > g.a - .01 && x < g.b + .01 && g.y > Math.min(y0, y1) && g.y < Math.max(y0, y1);
// The bay about x at y: the beams on both sides of it.
function bayAt(S, x, y) {
  const B = S.beams.filter(b => y > b.y0 - .1 && y < b.y1 + .1), i = B.findIndex(b => b.x > x);
  return i < 1 ? null : [B[i - 1], B[i]];
}
const spread = (a, b, most) => { const l = Math.abs(b - a), n = Math.max(1, Math.ceil((l - most * .5) / most)); return Array.from({length: n}, (_, i) => a + (b - a) * (i + .5) / n); };

export function athwart({deck, d, x, from, to, fall = RULE.fall, drop = 0}) {
  const S = steelUnder(deck), bay = bayAt(S, x, (from + to) / 2), why = []; if (!bay) return {faults: [`no bay of deck ${deck} at x ${x}`]};
  const [p, q] = bay, G = S.girders.filter(g => crosses(g, x, from, to)), small = d < RULE.hole, r = d / 2;
  // Clear of both beams, and past the free end of the plate unless it fits its holes.
  const lo = Math.max(p.fore, G.length && !small ? overPlate(p, q).b : 0) + r + RULE.steel, hi = q.aft - r - RULE.steel;
  if (lo > hi) why.push(`${d.toFixed(3)} across does not fit between ${p.id} and ${q.id}`);
  const X = Math.min(hi, Math.max(lo, x)), foot = Math.max(p.foot, q.foot), way = Math.sign(to - from), far = G.map(g => ({g, s: (g.y - from) * way})).sort((a, b) => a.s - b.s);
  // Lowest where it leaves: over the last girder it still clears the table.
  const need = (g, s) => g.top(X) + r + RULE.over + fall * (s + g.half), z0 = far.length ? Math.max(...far.map(({g, s}) => need(g, s))) : foot + r + fall * Math.abs(to - from) / 2, deckZ = Math.min(p.head, q.head);
  if (z0 + r > deckZ - RULE.deck) why.push(`${d.toFixed(3)} across with this fall does not fit between table and deck: ${(z0 + r - deckZ + RULE.deck).toFixed(3)} too high`);
  const z = y => z0 - fall * Math.abs(y - from) - drop;
  return {path: [[X, from, z(from)], [X, to, z(to)]], size: d, fall, bay: [p.id, q.id], over: far.map(({g}) => ({id: g.id, at: [X, g.y, z(g.y)], air: z(g.y) + drop - r - g.top(X), by: small ? 'hole' : 'free end'})),
    holds: spread(from, to, RULE.hanger).map(y => ({by: 'strap', to: 'deck', at: [X, y, z(y)], dir: [0, 0, 1], reach: deckZ - drop - z(y)})), faults: why};
}

// `out` is 1 for outboard of the girder, -1 for inboard of it.
export function foreAndAft({deck, d, girder, out = 1, from, to, beside = RULE.beside, drop = 0}) {
  const S = steelUnder(deck), y = girder + Math.sign(girder) * out * beside, r = d / 2, [a, b] = [from, to].sort((m, n) => m - n), B = S.beams.filter(m => m.x > a - .01 && m.x < b + .01 && y > m.y0 && y < m.y1), z = m => m.foot - r - RULE.under - drop, why = B.length ? [] : [`no beam of deck ${deck} between ${a} and ${b}`];
  for (const g of S.girders) if (g.b > a && g.a < b && Math.abs(g.y - y) < r + RULE.steel + .006) why.push(`runs into the web of ${g.id}`);
  const P = B.length ? [[a, y, z(B[0])], ...B.filter(m => m.x > a + .05 && m.x < b - .05).map(m => [m.x, y, z(m)]), [b, y, z(B.at(-1))]] : [];
  return {path: from < to ? P : P.reverse(), size: d, fall: null, over: [], faults: why, holds: B.filter((_, i) => i % 2 === 0).map(m => ({by: 'clip', to: m.id, at: [m.x, y, z(m)], dir: [0, 0, 1], reach: r + RULE.under + .01}))};
}

// Up or down the ship's side. In the bay about x, tucked in behind the inner edge of the frames.
let ribs; const frames = side => (ribs ??= items().filter(m => m.what === 'frame').map(m => { const s = span(m), Z = m.path.map(p => p[2]); return {id: m.id, x: m.x, port: m.port, aft: m.x + s.u0, fore: m.x + s.u1, deep: s.v1, z0: Math.min(...Z), z1: Math.max(...Z)}; }).sort((a, b) => a.x - b.x)).filter(f => f.port === side);
export function riser({side, d, x, z0, z1, every = 1.4, drop = 0}) {
  const m = (z0 + z1) / 2, F = frames(side).filter(f => f.z0 < m && f.z1 > m), i = F.findIndex(f => f.x > x), why = []; if (i < 1) return {faults: [`no frames at x ${x}`]};
  const [p, q] = [F[i - 1], F[i]], r = d / 2, lo = p.fore + r + RULE.steel, hi = q.aft - r - RULE.steel, X = Math.min(hi, Math.max(lo, x)); if (lo > hi) why.push(`${d.toFixed(3)} across does not fit between ${p.id} and ${q.id}`);
  const deep = Math.min(p.deep, q.deep), off = RULE.stand + r; if (off + r > deep) why.push(`stands ${(off + r - deep).toFixed(3)} in front of the frames`);
  const n = Math.max(1, Math.round((z1 - z0) / .5)), at = z => [X, side * (toe(X, z) - off), z - drop], L = Array.from({length: n + 1}, (_, k) => at(z0 + (z1 - z0) * k / n));
  return {path: L, size: d, fall: null, bay: [p.id, q.id], over: [], holds: spread(z0, z1, every).map(z => ({by: 'riser clip', to: 'the plating', at: at(z), dir: [0, side, 0], reach: off})), faults: why};
}

// Any course against the steel under one deck: beams, tables, webs, hangers.
export function faults({path, size}, deck, {drop = 0} = {}) {
  const S = steelUnder(deck), d = typeof size === 'number' ? size : size.d ?? size[1], r = d / 2, out = [], near = x => { let a = 0, b = S.beams.length; while (a < b) { const m = a + b >> 1; if (S.beams[m].x < x - .6) a = m + 1; else b = m; } const B = []; for (; a < S.beams.length && S.beams[a].x < x + .6; a++) B.push(S.beams[a]); return B; };
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], n = Math.max(1, Math.ceil(Math.hypot(...a.map((v, k) => b[k] - v)) / .02));
    for (let k = 0; k <= n; k++) {
      const [x, y, z0] = a.map((v, j) => v + (b[j] - v) * k / n), z = z0 + drop, B = near(x); if (!B.some(m => z - r < m.head && z + r > m.foot - .2)) continue;
      for (const m of B) if (x + r > m.aft && x - r < m.fore && y > m.y0 && y < m.y1 && z + r > m.foot + .002 && z - r < m.head) out.push({what: 'beam', id: m.id, at: [x, y, z0], by: Math.min(z + r - m.foot, r * 2)});
      for (const g of S.girders) if (x > g.a && x < g.b && Math.abs(y - g.y) < g.half + r) { const t = g.top(x), f = g.foot(x); const table = z + r > t - .013 && z - r < t - .002, web = Math.abs(y - g.y) < r + .006 && z + r > f && z - r < t; if (table || web) out.push({what: 'girder', id: g.id, at: [x, y, z0], by: t - (z - r)}); }
    }
  }
  const worst = new Map(); for (const f of out) if (!worst.has(f.id) || worst.get(f.id).by < f.by) worst.set(f.id, f); return [...worst.values()];
}
