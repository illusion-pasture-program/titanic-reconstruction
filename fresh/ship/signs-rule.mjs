// Which sign hangs where. The rules are written out, with what they rest on, in
// crew/briefs/signs.md, section 3; the numbers here are those numbers. Each sign says the
// rule it comes from, or the photograph it was seen in, and a rule never replaces a proved sign.
//
// Every place comes from the plan: a sign over a door is found from that door, so it goes
// where the door goes. The words come from the name of the room (signs.mjs).
// crew/tools/signs-fit.mjs then looks in the built ship where the wall, the frame and the
// beams really are, and what is in the way, and keeps that in crew/runs/signs.json.
import {plan, rooms, roomOf, roomAt, deckZ} from './plan.mjs';
import {PROVED, wordsOf} from './signs.mjs';
import {BOX, PLATE, sizeOf} from './props/ship-sign.mjs';

export const RULES = {
  1: 'Each landing of the two grand stairs has the name of its deck in loose brass letters, from A down',
  2: 'Second- and third-class landings have a brass plate with the letter of the deck',
  3: 'At a door from the open deck a lit box: nTH CLASS ENTRANCE. Third class has a plate',
  4: 'A plate with the name of the room over every door from the deck, of a public room and of a working room',
  5: 'By each passenger lift, on every deck: [B] DECK ELEVATOR',
  6: 'A public room out of sight of the landing has its name at the turn: a lit box in first and second class, a plate in third',
  7: 'LADIES and GENTLEMEN on a lit box in first and second class, on a plate elsewhere; BATH and W.C. on a plate',
  8: 'Where a passage with more than four cabins leaves a landing, a framed board gives its numbers',
  9: 'A small dark board at a class limit, only where a bar or gate stands',
  10: 'Crew sleeping rooms: CERTIFIED TO ACCOMMODATE n SEAMEN painted over the door, as the Act has it',
  11: 'Framed notices: papers the law wanted hung',
  12: 'Plate W.T.D. in the deck at watertight doors worked from the deck',
};
// How sure the finds make a rule, for the status of a sign: only what a photograph shows in
// that very form and use is `sister`; places by rule are always inferred.
export const EVIDENCE = {
  1: 'Titanic, letters C DEC[K] raised from the wreck; Olympic, marks of PROM DECK on a panel of the after stair', 2: 'Similar: RMG 20667; form of the plate after H1528, Olympic',
  3: 'Olympic: Rau, boat deck 1911; H1580. Titanic: st0400, st0402, boxes there, words not readable', 4: 'Olympic: H1528, RMG 20508, H1580, H1541, Rau, fore deck 1911', 5: 'Olympic: RMG 20500', 6: 'Olympic: RMG 20500',
  7: 'Olympic, sale of 1935, lots 372, 591, 1047, 2614; similar: RMG 20654, 20686', 8: 'Olympic, sale of 1935, lots 355, 2608, 2611, 3207', 9: 'Olympic: Rau, boat deck 1911, board on the bar; words unknown', 10: 'Merchant Shipping Act 1894, Sixth Schedule (4)',
  11: 'Merchant Shipping Act 1894, sections 281 and 361; United States Passenger Act 1882, section 7', 12: 'Titanic: Harder, American inquiry, day 13',
};

// Stairs of the second and third class without a lift: where one stands on arriving.
export const STAIRS = [['second-after', 41.2, 2.0, 'BCDEF'], ['third-after', 19.6, 1.6, 'CDEFG'], ['third-fore', 221.4, 1.6, 'CDEFG']];
const HEAD = 2.02, FRAME = .062, OFF = .05, r3 = v => Math.round(v * 1000) / 1000;
const passing = r => !r || /entrance|lobby|passage|corridor|circulation|promenade|access|stair/i.test(r.purpose + ' ' + r.name) || r.id === 'officers';

// The name of a deck hangs where one steps off the stair, not in a cabin beside it.
export const landing = r => !r || passing(r) || /hall|landing|reception/i.test(r.id + ' ' + r.name);

// The two sides of every door: [{d, l, n: normal out of the room, inner, outer}].
export function doors() {
  const out = [];
  for (const d of Object.keys(plan.houses)) for (const l of plan.houses[d].leaves ?? []) for (const k of [1, -1]) {
    const n = [-k * l.dy, k * l.dx], at = m => roomAt(d, l.cx + n[0] * m, l.cy + n[1] * m), inner = at(-.3), outer = at(.3);
    if (inner) out.push({d, l, n, inner, outer: outer ?? null});
  }
  return out;
}
const over = (o, high = PLATE.high) => { const {d, l, n} = o; return {p: [r3(l.cx + n[0] * OFF), r3(l.cy + n[1] * OFF), r3(deckZ(d, l.cx) + HEAD + FRAME + .018 + high / 2)], turn: r3(Math.atan2(n[1], n[0]))}; };

// All signs that come from doors, lifts, stairs and gates of the plan. Boards of cabin
// numbers (rule 8) and the turns (rule 6) need the ways through the ship, so the tool finds them.
export function byRule() {
  const out = [], count = new Map(), add = (id, s) => { const n = (count.get(id) ?? 0) + 1; count.set(id, n); out.push({id: n > 1 ? `${id}-${n}` : id, status: 'inferred', ...s}); };
  const done = new Set();
  for (const o of doors()) {
    const w = wordsOf(roomOf(o.inner.id)); if (!w) continue;
    // A door between two rooms with names tells the room that lies behind: seen from the
    // passage, or, between two rooms, from the larger one.
    if (w.rule === 3 && o.outer) continue; // an entrance is named to those who come from the deck
    if (o.outer && /cubicle|closet|bath|stateroom|stall|cupboard/i.test(roomOf(o.outer.id).purpose)) continue; // from a small room back into the large one
    if (!passing(o.outer)) { const W = wordsOf(o.outer); if (w.inside) continue; if (W && roomOf(o.outer.id).area < roomOf(o.inner.id).area) continue; }
    else if (o.outer && passing(o.inner)) continue;
    if (w.closet && o.outer && !w.within) continue;
    // A small room's own name once on each side it is come to from; double doors, once.
    const key = `${o.inner.id}/${o.outer?.id ?? ''}/${Math.round(o.n[0])}${Math.round(o.n[1])}`; if (w.once && done.has(key)) continue; done.add(key);
    const base = {d: o.d, room: o.inner.id, door: [r3(o.l.cx), r3(o.l.cy)], wide: o.l.width, rule: w.rule, evidence: EVIDENCE[w.rule],
      ...(o.outer?.id === 'c-3lobby' && /ROOM$/.test(w.text) && {drawn: 'third-entrance', seen: 'RMG 20508', status: 'sister', ship: 'Olympic', evidence: 'Olympic, RMG 20508: to starboard GENERAL ROOM read; to port the length of the plate'})};
    if (w.box) {
      // The box stands out from the wall beside the door, across the way, to be read from both sides.
      const S = sizeOf({kind: 'box', text: w.text}), z = deckZ(o.d, o.l.cx) + 2.05 + BOX.hall.high / 2, t = [-o.n[1], o.n[0]], side = o.l.width / 2 + .13, m = S.w / 2 + .07;
      add(`${o.d}/${o.inner.id}`, {...base, kind: 'box', text: w.text, p: [r3(o.l.cx + t[0] * side + o.n[0] * m), r3(o.l.cy + t[1] * side + o.n[1] * m), r3(z)], turn: r3(Math.atan2(t[1], t[0])), across: true, plate: over(o)});
    } else if (w.text) add(`${o.d}/${o.inner.id}`, {...base, kind: w.kind ?? 'plate', text: w.text, ...over(o)});
    if (w.seamen) add(`${o.d}/${o.inner.id}/certified`, {...base, rule: 10, evidence: EVIDENCE[10], kind: 'painted', text: `CERTIFIED TO ACCOMMODATE ${w.seamen} SEAMEN`, lines: ['CERTIFIED TO ACCOMMODATE', `${w.seamen} SEAMEN`], ...over(o, .068), above: w.text ? .075 : 0});
  }
  // Rule 5. The front of the lifts is a line of the plan, and `sign` points from it to where one
  // stands and waits. In second class the box hangs as on Olympic's B: .73 before the front, near
  // the middle of the door, across the way of who comes along the hall. In first, before the middle one of three.
  for (const L of plan.lifts) for (const {d} of L.cars[0].landings) { const one = L.cars.length === 1, x = L.front + L.sign * (one ? .73 : .42), y = one ? L.cars[0].y - .13 : L.cars[Math.floor(L.cars.length / 2)].y; add(`${d}/lift-${L.id}`, {d, rule: 5, evidence: EVIDENCE[5], kind: 'box', text: `${d === 'boat' ? 'BOAT' : d} DECK ELEVATOR`, p: [r3(x), y, r3(deckZ(d, x) + (one ? 2.23 : 2.10) + BOX.hall.high / 2)], turn: one ? r3(-Math.PI / 2) : L.sign > 0 ? 0 : r3(Math.PI), hung: true, lift: L.id}); }
  // Rule 1. On the panelled side of the block behind the stair, on both sides, where the way passes it.
  for (const [stair, x, decks] of [['grand', 166.75, 'ABCDE'], ['after', 93.1, 'ABC']]) for (const d of decks) for (const k of [-1, 1]) add(`${d}/landing-${stair}-${k > 0 ? 'p' : 's'}`, {d, rule: 1, evidence: EVIDENCE[1], kind: 'letters', text: d === 'A' ? 'PROM DECK' : `${d} DECK`, p: [x, k * (stair === 'after' ? 1.4 : 4.1), r3(deckZ(d, x) + 1.72)], turn: r3(k * Math.PI / 2), seek: stair === 'after' ? 4 : 2.2, stair, ...(stair === 'after' && {any: true}) /* its landing lies between the shops, y -3.2 to 3.2 */, ...(stair === 'after' && d === 'C' && {status: 'photograph', evidence: EVIDENCE[1] + '. The wreck piece is thought to be of this landing; its side of the stair is not known'})});
  // Rule 2. On the wall nearest to the stair; where a lift stands its box names the deck already.
  // Second class has it large in a moulded frame, as beside the panelled stair of RMG 20667; the bare
  // boarded walls of third class have the plain plate of its doors.
  for (const [stair, x, y, decks] of STAIRS) for (const d of decks) add(`${d}/landing-${stair}`, {d, rule: 2, evidence: EVIDENCE[2], kind: stair.startsWith('second') ? 'deck' : 'plate', text: `${d} DECK`, p: [x, y, r3(deckZ(d, x) + 1.75)], turn: 0, seek: 4, any: true, stair});
  // Rule 11. The law's papers: by the stairs of third class, and where the seamen come below. The certificate at the first-class entrance on D.
  for (const [d, x, y, what] of [['C', 19.6, -2, 'third class'], ['D', 16.5, 2, 'third class'], ['E', 19.6, -1.6, 'third class'], ['F', 19.6, -1.6, 'third class'], ['D', 221.4, -1.6, 'third class'], ['E', 221.4, -1.6, 'third class'], ['F', 221.4, -1.6, 'third class'], ['E', 201, 2, 'third class'], ['C', 228.4, 3.2, 'crew'], ['D', 164.6, -6, 'certificate']]) add(`${d}/notice-${what.replace(' ', '-')}`, {d, rule: 11, evidence: EVIDENCE[11], kind: 'notice', text: what === 'crew' ? 'AGREEMENT WITH THE CREW' : what === 'certificate' ? 'PASSENGER CERTIFICATE' : 'ABSTRACT OF THE ACT', p: [x, y, r3(deckZ(d, x) + 1.58)], turn: 0, seek: 4.5, any: true, note: 'The paper itself was not found: its words are put together by us from the law and the British inquiry, no surviving text (props/_papers.mjs).'});
  // Rule 9. The gates of the plan.
  for (const r of rooms.filter(r => r.purpose === 'class boundary')) { const R = roomOf(r.id), x = (R.box[0] + R.box[2]) / 2, y = (R.box[1] + R.box[3]) / 2; for (const k of [1, -1]) add(`C/${r.id}/${k > 0 ? 'fore' : 'aft'}`, {d: 'C', rule: 9, evidence: EVIDENCE[9], kind: 'bar', ...limit(r.id, k), p: [r3(x + k * .06), r3(y), r3(deckZ('C', x) + 2.32)], turn: k > 0 ? 0 : r3(Math.PI)}); } // over the door: at breast height it stood in the doorway (#3509)
  // Rule 12. In the deck beside the doors of E that are wound from the deck.
  for (const j of plan.houses.E.passages ?? []) { const b = plan.bulkheads.find(b => b.id === 'Bulkhead ' + j.ref && b.d === 'E'), x = j.x ?? b?.a[0]; if (!Number.isFinite(x)) continue; add(`E/wtd-${j.ref}-${Math.round(j.y)}`, {d: 'E', rule: 12, evidence: EVIDENCE[12], kind: 'plate', text: 'W.T.D.', flat: true, p: [r3(x - .55), r3(j.y), r3(deckZ('E', x - .55) + .006)], turn: r3(Math.PI)}); }
  return out;
}
// Which class may not go on, seen from this side. The words are ours.
function limit(id, k) { const n = /front/.test(id) ? k > 0 ? '2ND' : '1ST' : k > 0 ? '3RD' : '2ND', lines = [`${n} CLASS`, 'PASSENGERS', 'ONLY']; return {lines, text: lines.join(' ')}; }

// Two signs that belong together may stand closer than .30 m: the seamen's number under the name
// of their room, and the names of one turn.
export const together = (a, b) => a.room && a.room === b.room || a.rule === 6 && b.rule === 6;
// A rule never stands beside a proved sign of the same words within 2.5 m, nor a plate behind a box that says it.
export function all() { const seen = PROVED(); return [...seen, ...byRule().filter(s => !seen.some(q => q.p && q.d === s.d && q.text === s.text && (q.kind === s.kind || q.kind === 'box' && (s.kind === 'plate' || s.kind === 'deck')) && Math.hypot(q.p[0] - s.p[0], q.p[1] - s.p[1]) < 2.5))]; }
