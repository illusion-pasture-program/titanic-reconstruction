// The fires as the watch has them on Sunday evening, 14 April, at one moment.
//
// Known:
// - Kilroy's indicators call the furnaces one after another, "so that the
//   minimum number of furnace doors will be open at the same time, and no
//   opposite doors in a double-ended boiler open together" (The Shipbuilder
//   1911, p. 64). They show the numbers in rotation; the interval is the time
//   between two firings of the same furnace (maker's description, copied by
//   L. O. Fredriksen, Kilroy's stoking indicator; found/boiler-room-telegraph).
// - The five boilers of room 1 were not lit, the other 24 were (Barrett,
//   American inquiry, day 18; British inquiry 2217 to 2227).
// Inferred: that Titanic's furnaces were called as below, that a call comes before
// the last firing is done, how many fires were
// being cleaned, and at which furnace. That fires were cleaned by turns, some in
// each watch, is told of the Royal Navy (the same work, p. 38).
import {plan} from '../plan.mjs';
import {FURNACES} from './machinery-boilers.mjs';

const P = plan.machinery.plant;
export const LIT = [2, 3, 4, 5, 6];
// Where the ash lies that was raked out of the fire cleaned last, for each
// stokehold of a room: after one first. machinery-stokehold.mjs draws it there.
export const ASH = {6: [7.1, -6.9]}, ashAt = (room, i) => (ASH[room] ?? [6.4, -6.4])[i % 2];

// Furnaces of the room: {front, no, hold, boiler, y, fire, open, damper, why}.
// front: place in the list of its firing ends; no: 1 to 3, as FURNACES has them;
// hold: 0 for the after stokehold; boiler: 0 for the one furthest to starboard.
export function watch(room, a, e) {
  const F = P.fronts.filter(f => f.x > a && f.x < e), ys = [...new Set(F.map(f => f.y))].sort((p, q) => p - q), n = ys.length, two = new Set(F.map(f => f.x)).size > 1;
  const all = F.flatMap((f, front) => FURNACES.map(([y], k) => ({front, no: k + 1, hold: two && Math.cos(f.angle) > 0 ? 1 : 0, boiler: ys.indexOf(f.y), y: f.y + Math.cos(f.angle) * y, fire: 'bright', open: false, damper: false, why: 'steaming'})));
  if (!LIT.includes(room)) { for (const f of all) Object.assign(f, {fire: 'drawn', damper: true, why: 'not lit'}); return {all, calls: [null, null]}; }
  // One fire in each stokehold is low: one is being cleaned with its door open,
  // the other was cleaned last and burns up again. Rooms take turns.
  const low = [0, 1].map(h => all.filter(f => f.hold === h).reduce((p, f) => Math.abs(f.y - ashAt(room, h)) < Math.abs(p.y - ashAt(room, h)) ? f : p)), rake = low[room % 2];
  low.forEach(f => Object.assign(f, {fire: 'banked', why: f === rake ? 'being cleaned' : 'cleaned last'})); rake.open = true;
  // The call goes along the boilers with No 1, then with No 2, then No 3. The
  // stokehold at the other end is half a round ahead, so it is never at the same
  // boiler. The moment is the first, from a start of each room's own, at which
  // the call is not at the boiler that is being cleaned.
  const round = n * FURNACES.length, called = (h, m) => { const s = (m + h * Math.floor(round / 2)) % round; return all.find(f => f.hold === h && f.boiler === s % n && f.no === Math.floor(s / n) + 1); };
  let m = room * 5; while ([0, 1].some(h => { const f = called(h, m); return f.boiler === rake.boiler || low.includes(f); })) m++;
  const calls = [0, 1].map(h => called(h, m)); for (const f of calls) Object.assign(f, {open: true, why: 'being fired'});
  // The one called before it is still open: fifteen furnaces in ten minutes make
  // a call each 40 seconds, and a firing is some ten shovelfuls (the same work,
  // example of 1,600 lb an hour to a boiler), which takes longer. Left shut where
  // a door of the same boiler stands open.
  if (two) for (const h of [0, 1]) { const f = called(h, m - 1 + round); if (!all.some(o => o.open && o.boiler === f.boiler) && !low.includes(f)) Object.assign(f, {open: true, why: 'nearly fired'}); }
  return {all, calls};
}
