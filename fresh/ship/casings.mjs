// Where the walls of casings and trunks stand on a deck.
//
// The plan gives the opening in each deck, not the walls between two decks. The
// openings differ: over the engines the one in F is 16 m wide, in E 13.8, in D 6.2.
// A wall can stand only on plates. So on deck d it follows the edge of the opening
// in d itself, and the edge of the one above where that lies outside it. Until now it
// followed the one above everywhere, and hung as a blank sheet over the engines (#2255).
import {plan, rooms, roomOf, inside, deckZ, headAt, DECKS, stripsAt} from './plan.mjs';
import {LIFTS} from './ways-plan.mjs';
import {claimed} from './claims.mjs';
import {exposed} from './air.mjs';
import {doorsIn, WIDE, HIGH} from './fidley-doors.mjs';

const KINDS = ['well', 'cargo', 'shaft'], NEAR = .05, OUT = .15, SHY = .06, LAP = .008; // SHY: half a wall; nearer than that they touch. LAP: a return laps both sheets it joins
// Openings that go through several decks with no plating between them. The two spiral stairs of the firemen: the
// profile and the plates draw them open in the quarters from G to D, and a white tube without a door stood round
// each (walk-2, 152); their guard is in ways-rails.mjs. No. 1 hatch on C: the profile has its coaming and cover
// there under the open forecastle, and five men looked down through it from that deck (Symons q11359 to 11387;
// Lee q2734; Clench, Evans and Jones to the Senate); see hatches.mjs.
export const OPEN_WELLS = [{name: /^engineer bow stairs/}, {name: /^No\. 1 hatch$/, on: 'C'}];
const dist = ([x, y], p, q) => { const u = [q[0] - p[0], q[1] - p[1]], l = u[0] ** 2 + u[1] ** 2, t = l ? Math.max(0, Math.min(1, ((x - p[0]) * u[0] + (y - p[1]) * u[1]) / l)) : 0; return Math.hypot(x - p[0] - u[0] * t, y - p[1] - u[1] * t); };
export const toEdge = (ring, p) => Math.min(...ring.map((a, i) => dist(p, a, ring[(i + 1) % ring.length])));
const area = ring => ring.reduce((s, a, i) => { const b = ring[(i + 1) % ring.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const ccw = ring => area(ring) < 0 ? [...ring].reverse() : ring;
export const cutsIn = d => plan.cuts.filter(c => c.deck === d && c.kind !== 'pool');

// Pieces of wall on deck d, each {p, q, name, x}, the opening on the left of p to q
// and x the after end of the opening it belongs to.
// `bare`: also where a wall of the plan or a room with a maker of its own stands.
export function casingWalls(d, {bare = false} = {}) {
  const above = DECKS[DECKS.indexOf(d) + 1]; if (!above || d === 'boat') return [];
  const here = cutsIn(d), over = cutsIn(above), out = [], turns = [], runs = c => KINDS.includes(c.kind);
  const names = [...new Set(over.filter(c => runs(c) && !OPEN_WELLS.some(o => o.name.test(c.name) && (!o.on || o.on === d)) && here.some(h => h.name === c.name && h.kind === c.kind) && stripsAt(d, (c.a + c.b) / 2).length).map(c => c.name))];
  const mine = bare ? [] : rooms.filter(r => r.d === d && claimed.has(r.id)).map(r => roomOf(r.id));
  for (const name of names) {
    const own = here.filter(c => c.name === name && runs(c)), up = over.filter(c => c.name === name && runs(c));
    for (const c of [...own, ...up]) {
      const ring = ccw(c.outline), low = own.includes(c), others = (low ? up : own).map(t => t.outline);
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < .03) return;
        const e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], at = t => [p[0] + e[0] * t, p[1] + e[1] * t], along = v => (v[0] - p[0]) * e[0] + (v[1] - p[1]) * e[1], off = v => (v[0] - p[0]) * e[1] - (v[1] - p[1]) * e[0];
        // A wall of the plan beside it, however short, takes just its own length.
        const walls = bare ? [] : plan.houses[d].walls.filter(w => Math.max(Math.abs(off(w.p)), Math.abs(off(w.q))) < .3 && Math.abs(along(w.p) - along(w.q)) > .02).map(w => [along(w.p), along(w.q)].sort((a, b) => a - b));
        const cross = r => r.flatMap((a, k) => { const b = r[(k + 1) % r.length], u = off(a), v = off(b); return [along(a), ...(u * v < 0 ? [along(a) + (along(b) - along(a)) * u / (u - v)] : [])]; });
        const marks = [0, l, ...walls.flat(), ...[...here.map(h => h.outline), ...others, ...mine.map(r => r.ring)].flatMap(cross)].filter(t => t > -1e-6 && t < l + 1e-6).sort((a, b) => a - b);
        // Where such a wall ends and the casing's own goes on, the two do not lie in one line: a return joins them.
        // Without it one looks past the end of the wall into the opening (F, No. 3 hatch, .24 wide).
        const turn = (t, first) => {
          if (bare || t < 1e-3 || t > l - 1e-3) return;
          const o = plan.houses[d].walls.flatMap(w => { const u = [off(w.p), off(w.q)], s = [along(w.p), along(w.q)], k = Math.abs(s[0] - t) < 1e-3 ? 0 : Math.abs(s[1] - t) < 1e-3 ? 1 : -1; return k < 0 || Math.max(...u.map(Math.abs)) >= .3 || Math.abs(s[0] - s[1]) <= .02 || (first ? s[1 - k] > t : s[1 - k] < t) ? [] : [u[k]]; }).sort((a, b) => Math.abs(a) - Math.abs(b))[0];
          if (o === undefined || Math.abs(o) <= SHY) return; const n = [e[1] * Math.sign(o), -e[0] * Math.sign(o)], c = at(t), out = Math.abs(o) + LAP, u = [c[0] - n[0] * LAP, c[1] - n[1] * LAP], v = [c[0] + n[0] * out, c[1] + n[1] * out]; turns.push({...first ? {p: v, q: u} : {p: u, q: v}, name, x: c0, turn: true});
        };
        const c0 = c.a, from = out.length;
        let last = null;
        for (let k = 1; k < marks.length; k++) {
          const [a, b] = [marks[k - 1], marks[k]]; if (b - a < 1e-4) continue;
          const m = at((a + b) / 2), side = [m[0] + e[1] * OUT, m[1] - e[0] * OUT];
          const stands = !others.some(r => inside(r, ...m) && toEdge(r, m) > NEAR) && !(!low && others.some(r => inside(r, ...m) || toEdge(r, m) <= NEAR)) && !here.some(h => inside(h.outline, ...side) && toEdge(h.outline, side) > .02);
          const free = !walls.some(([u, v]) => (a + b) / 2 > u && (a + b) / 2 < v) && !mine.some(r => inside(r.ring, ...side)) && (bare || !exposed(d, ...side));
          if (stands && free) { if (last && a - last.b < 1e-3) last.b = b; else out.push(last = {a, b, at, name, x: c.a}); }
        }
        for (const w of out.slice(from)) if (w.b - w.a > .02) { turn(w.a, true); turn(w.b, false); }
      });
    }
  }
  // Round shafts have many short sides, none of them left out for its length alone.
  return out.filter(w => w.b - w.a > .02).map(w => ({p: w.at(w.a), q: w.at(w.b), name: w.name, x: w.x})).concat(turns);
}

// The doors and hatches in such a piece: [{a, b, lo, hi}] from p.
export function openingsIn(d, {p, q}) {
  // The two doors to the engineers' stair (plan.engineStair; the leaves hang in trades/ways.mjs).
  const doors = plan.engineStair.gates.filter(t => t.d === d && Math.abs(p[1] - q[1]) < .01 && Math.abs(p[1] - t.y) < .02 && t.x > Math.min(p[0], q[0]) && t.x < Math.max(p[0], q[0])).map(t => ({a: Math.min(Math.abs(t.a - p[0]), Math.abs(t.b - p[0])), b: Math.max(Math.abs(t.a - p[0]), Math.abs(t.b - p[0])), lo: .10, hi: 2.06}));
  // And the hatch of a goods lift that goes up within the casing (ways-plan.mjs).
  for (const l of LIFTS) if (l.inside && l.stops[d] === '-y' && Math.abs(p[1] - q[1]) < .01 && p[1] < l.box[1] && p[1] > l.box[1] - .25) { const c = (l.box[0] + l.box[2]) / 2, at = Math.abs(c - p[0]); if (c > Math.min(p[0], q[0]) && c < Math.max(p[0], q[0])) doors.push({a: at - l.gate / 2, b: at + l.gate / 2, lo: l.sill + .02, hi: l.sill + l.high + .02}); }
  // The iron doors to the ladders of the boiler rooms, on E (fidley-doors.mjs).
  for (const t of doorsIn(d, p, q)) { const at = Math.abs(t.x - p[0]), half = WIDE / 2 + .032; doors.push({a: at - half, b: at + half, lo: 0, hi: HIGH + .052}); }
  return doors;
}

// The plating of such a piece, from the plates of d to those of the deck above.
export function drawCasing(g, d, {p, q, turn}) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l * .004, (p[0] - q[0]) / l * .004], z = deckZ(d, p[0]), m = (p[0] + q[0]) / 2, h = headAt(d, m) - deckZ(d, m);
  // .004 inside the opening, or its head flickers with the edge of the deck above.
  // A return stays on its line: moved, it left a crack beside the sheet it meets.
  const off = v => turn ? v : [v[0] - n[0], v[1] - n[1]];
  g.mat('steelWhite'); g.panel(off(p), off(q), z - .02, z + h + .03, {openings: openingsIn(d, {p, q}), step: 1, thickness: .012, inside: 'steelWhite', rows: [.2, 1.25, h - .2], ground: t => deckZ(d, p[0] + (q[0] - p[0]) * t / l) - z});
}
