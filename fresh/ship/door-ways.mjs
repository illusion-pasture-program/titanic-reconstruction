// Which way each hinged door of the plan opens: one way only, as hung.
//
// The page had every leaf open away from the walker, so the same door opened into the cabin for
// whoever came in and into the passage for whoever went out. The drawings show one swing each:
//   read       the leaf as drawn, where a list in crew/runs has it (first-doors.mjs)
//   into       between a room and a passage: into the room. Nearly every leaf that was read does so,
//              all those of second class and most of first: inferred for the rest
//   smaller    between two rooms: into the smaller one. Inferred
//   shallow    a closet less deep than its door is broad: out of it. Inferred
//   plate      baggage, mail and specie on the orlop: into the trunk of hatch 3, over its boards, as The
//              Shipbuilder's Plate V draws all five leaves (Olympic)
//   head room  to the only side where no beam is in its way (crew/tools/door-steel.mjs). Inferred
//   drawn      the leaf as a drawing has it, read for this one door: DRAWN below
//   thing      away from a mast, a fan or a pan close behind it: MET below
//   casing     an iron door of a boiler or engine casing: out of it, for behind it are a narrow landing and
//              a ladder. Inferred; NARA has the iron doors of the houses on the boat deck opening outward
//   shaft      the door of a goods lift: out of the shaft. Inferred
// A door to the open deck is left out: no drawing was asked, and the page opens it as before. So are
// the doors that other modules hang in walls of their own.
//
// build.mjs writes the list into ship.json as `ways`; app/doors.ts finds each leaf's by its place.
import {plan, rooms, roomOf, deckZ} from './plan.mjs';
import {exposed} from './air.mjs';
import {doorAt} from './first-doors.mjs';
import {FIDLEY_DOORS} from './fidley-doors.mjs';
import {LIFTS} from './ways-plan.mjs';

const DRAWN = [{d: 'C', x: 123.40, y: 10.77, to: [1, 0], from: 'The Shipbuilder 1911 and NARA 5722336: C-76, into the lobby before it'},
  // Within, the newel of the stairs stops them at 32 degrees.
  ...[1, -1].map(s => ({d: 'B', x: 39.97, y: 3.04 * s, to: [0, s], from: 'The Shipbuilder 1911 and NARA 5722336: second-class after entrance, both leaves out over the deck'}))];
// Doors with a fixed thing close behind them that the edge of the leaf would strike at 26 to 39 degrees: they open to the
// other side. Found when app/leaf.ts began to count the last .06 of a leaf (owner's notes 84 and 98). Inferred.
const MET = [{d: 'B', x: 43.74, y: 0, to: [1, 0], from: 'the mainmast'}, {d: 'E', x: 46.65, y: -.92, to: [-1, 0], from: 'the pan of the closet'}, {d: 'F', x: 169.12, y: -1.68, to: [-1, 0], from: 'the stokehold fan'}];
const CASING = /^(uptake-\d|turbine-top)$/, within = (b, x, y) => x > b[0] && x < b[2] && y > b[1] && y < b[3];
const WAY = /corridor|passage|cabin access|circulation|companion|landing/i, DECKS = ['boat', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'orlop'];
const inside = (ring, x, y) => { let on = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) on = !on; } return on; };
const area = ring => Math.abs(ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;

// [{d, at: [x, y, z], to: [nx, ny] towards the side it opens to, why}]
export function doorWays() {
  const out = [], seen = new Set();
  for (const d of DECKS) {
    const here = rooms.filter(r => r.d === d).map(r => ({r, q: roomOf(r.id)})), find = (x, y) => here.find(({q}) => x > q.box[0] && x < q.box[2] && y > q.box[1] && y < q.box[3] && inside(q.ring, x, y));
    for (const w of plan.houses[d]?.walls ?? []) {
      if (w.opening?.type !== 'door' && w.opening?.type !== 'loading') continue;
      const [p, q] = [w.p, w.q], l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (l < .3) continue;
      const n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l], z = deckZ(d, m[0]), key = m.map(v => v.toFixed(1)).join(), shaft = [1, -1].find(k => LIFTS.some(L => L.decks.includes(d) && within(L.box, m[0] + n[0] * .2 * k, m[1] + n[1] * .2 * k)));
      if (w.opening.type === 'loading' && !shaft || seen.has(d + key)) continue; seen.add(d + key);
      const put = (k, why) => out.push({d, at: [...m, z].map(v => +v.toFixed(2)), to: n.map(v => +(v * k).toFixed(3)), why}), side = k => find(m[0] + n[0] * .2 * k, m[1] + n[1] * .2 * k), S = [side(1), side(-1)];
      if (shaft) { put(-shaft, 'shaft'); continue; }
      const drawn = DRAWN.find(e => e.d === d && Math.hypot(e.x - m[0], e.y - m[1]) < .1); if (drawn) { put(n[0] * drawn.to[0] + n[1] * drawn.to[1] > 0 ? 1 : -1, 'drawn'); continue; }
      const met = MET.find(e => e.d === d && Math.hypot(e.x - m[0], e.y - m[1]) < .1); if (met) { put(n[0] * met.to[0] + n[1] * met.to[1] > 0 ? 1 : -1, 'thing'); continue; }
      const casing = S.map(s => !!s && CASING.test(s.r.id)); if (casing[0] !== casing[1]) { put(casing[0] ? -1 : 1, 'casing'); continue; }
      const read = doorAt(...m, z)?.d, mine = read?.way && S.findIndex(s => s?.r.id === read.rooms[0]); let k = null, why = '';
      if (read?.way && mine >= 0) { k = (mine ? -1 : 1) * (read.way === 'in' ? 1 : -1); why = 'read'; }
      else {
        const room = S.map(s => s && !WAY.test(s.r.purpose ?? '') ? s : null);
        if (S.some((s, i) => !s && exposed(d, m[0] + n[0] * .3 * (i ? -1 : 1), m[1] + n[1] * .3 * (i ? -1 : 1)))) continue;
        if (room[0] && room[1]) { k = area(room[0].q.ring) <= area(room[1].q.ring) ? 1 : -1; why = 'smaller'; } else if (room[0] || room[1]) { k = room[0] ? 1 : -1; why = 'into'; } else continue;
        const deep = k => { let t = .1; while (t < 1.2 && (s => s?.r === S[k > 0 ? 0 : 1]?.r)(find(m[0] + n[0] * t * k, m[1] + n[1] * t * k))) t += .05; return t; };
        if (deep(k) < l + .05 && deep(-k) > deep(k)) { k = -k; why = 'shallow'; }
        // The floor of the racquet court lies .23 over the deck: outside it the head of its door would meet the beams of F.
        const trunk = S.findIndex(s => s && /hatch access/.test(s.r.purpose ?? '')); if (trunk >= 0) { k = trunk ? -1 : 1; why = 'plate'; }
        const court = S.findIndex(s => s && /athletic court/.test(s.r.purpose ?? '')); if (court >= 0) { k = court ? -1 : 1; why = 'head room'; }
      }
      put(k, why);
    }
  }
  // Those from the working passage on E, which the plan data has with the ladders and not with the walls.
  for (const t of FIDLEY_DOORS) out.push({d: 'E', at: [t.x, t.y, t.z].map(v => +v.toFixed(2)), to: [0, Math.sign(t.y)], why: 'casing'});
  return out;
}
