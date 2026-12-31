// The casings, uptakes, hatches, light shafts, lifts and stairs of the plan, closed to every cable that does not
// serve them. el/feeder/cable/lifts-first once ran 20 m through the cylinders of the port engine, and eight feeders
// of the heaters across the casings on D: what stands in there is in no list of runs, so no clash was seen.
//
//   CLOSED               the openings, each with the storey over its deck
//   closedAt(p, serves)  the one in which p lies, or null; `serves`: kinds of opening that may be entered
//   inClosed(w, serves)  where a laid run (systems.mjs work) goes through one: [{id, at, to, long}]
//   close(W)             shuts the casings, hatches and light shafts for the router electrical-route.mjs
//
// The shapes and the rule are those of tests/fresh-casings.test.js: inside the outline of plan.cuts; within .75 of the
// head of the storey only where the next deck is open there too. A casing of the machinery is closed up to its head.
import {DECKS, deckZ, inside, plan, stripsAt} from '../../ship/plan.mjs';
import {toEdge} from '../../ship/casings.mjs';

const KINDS = ['well', 'cargo', 'shaft', 'light', 'lift', 'stairs'], IN = .1; // in the partition on the line of the opening, or on the face of its plating, is not inside
const nameOf = c => c.name ?? c.id ?? c.kind, upOf = (d, x) => DECKS.slice(DECKS.indexOf(d) + 1).find(u => stripsAt(u, x).length);
export const CLOSED = plan.cuts.filter(c => KINDS.includes(c.kind) && c.outline).map(c => ({id: `${nameOf(c)}, ${c.deck}`, kind: c.kind, deck: c.deck, ring: c.outline, x0: c.a, x1: c.b, y0: c.lo, y1: c.hi, machine: /^(Turbine|engine casing|Uptake \d)$/.test(nameOf(c)),
  bottom: x => c.deck === 'G' && c.kind === 'well' ? 0 : deckZ(c.deck, x), top: x => { const u = upOf(c.deck, x); return u ? deckZ(u, x) : deckZ(c.deck, x) + 2.3; }}));
const by = new Map(); for (const c of CLOSED) by.set(c.deck, [...by.get(c.deck) ?? [], c]);
const within = (c, x, y) => x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1 && inside(c.ring, x, y) && toEdge(c.ring, [x, y]) > IN;
export function closedAt([x, y, z], serves = []) {
  return CLOSED.find(c => !serves.includes(c.kind) && within(c, x, y) && z > c.bottom(x) && z < c.top(x) && (c.machine || z < c.top(x) - .75 || (by.get(upOf(c.deck, x)) ?? []).some(h => within(h, x, y)))) ?? null;
}
export function inClosed(w, serves = [], step = .05) {
  const out = []; let on = null;
  for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], v = w.line[i].map((q, k) => q - a[k]), L = Math.hypot(...v), n = Math.max(1, Math.ceil(L / step));
    for (let k = 0; k < n; k++) { const p = a.map((q, j) => q + v[j] * k / n), c = closedAt(p, serves); if (!c) { on = null; continue; } if (on?.id !== c.id) out.push(on = {id: c.id, at: p.map(q => +q.toFixed(2)), long: 0}); on.long += L / n; on.to = p.map(q => +q.toFixed(2)); } }
  return out;
}
// Their outlines are rectangles but for the round lights; the router has stairs and lifts already.
export function close(W) {
  for (const c of CLOSED) if (['well', 'cargo', 'shaft', 'light'].includes(c.kind)) for (let x = c.x0 + IN; x < c.x1 - IN; x += 2) { const b = Math.min(c.x1 - IN, x + 2), z = [c.bottom(x), c.bottom(b), c.top(x), c.top(b)]; W.layBox([x, c.y0 + IN, Math.min(z[0], z[1])], [b, c.y1 - IN, Math.max(z[2], z[3])], {id: c.id, by: 'casing'}); }
}
