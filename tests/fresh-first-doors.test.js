// The doors of the first-class rooms against the drawings: fresh/crew/runs/first-doors.json holds
// what was read for each door, fresh/ship/first-doors.mjs brings it into the plan.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {RUNS_AT} from '../fresh/ship/networks.mjs';
import {DOORS_REFUSED, plan, rooms, roomOf, deckZ} from '../fresh/ship/plan.mjs';
import {CONNECTING, doorAt, hingeAt} from '../fresh/ship/first-doors.mjs';
import {CABINS} from '../fresh/ship/trades/cabin-first-rule.mjs';
import {survey} from '../fresh/ship/cabins.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {FIRST_PANELS, firstPanels, fit} from '../fresh/ship/panels.mjs';

const {doors} = (() => { const j = JSON.parse(readFileSync(new URL('first-doors.json', RUNS_AT), 'utf8')); return {doors: Array.isArray(j) ? j : j.doors}; })();
const count = f => doors.filter(f).length, where = d => `${d.rooms} at ${d.at}`;
const holes = Object.fromEntries(['boat', 'A', 'B', 'C', 'D', 'E'].map(d => [d, survey(d).holes.filter(h => h.o.type === 'door')]));
const mid = h => [(h.p[0] + h.q[0]) / 2, (h.p[1] + h.q[1]) / 2];
// The middle of the door of an entry on the plan, and the hole there.
const spot = d => { const {k, at} = d.new && d.turned || d, [a, b] = d.new ?? d.old; return k ? [at, (a + b) / 2] : [(a + b) / 2, at]; };
const holeOf = d => { const p = spot(d); return holes[d.deck]?.find(h => { const m = mid(h); return Math.hypot(m[0] - p[0], m[1] - p[1]) < .06; }); };
// Rooms with a style and a module of their own: their doors are that module's.
const OWN = /^cabin-(a-3[67]|b-(5[3-9]|60|63|64)|c-(57|64|76|98))$/;

// Doors the drawings have and the plan data have not: they stand only with FRESH_CONNECTING_DOORS=drawn.
const more = JSON.parse(readFileSync(new URL('../fresh/crew/runs/first-doors-connecting.json', import.meta.url), 'utf8'));

test('plan and drawings hold the same doors, looked at from both sides', () => {
  const S = new Set(CABINS), all = [...doors, ...more.doors], unread = [];
  // From the plan: each door of a cabin was looked for on the drawings.
  for (const d of Object.keys(holes)) for (const w of plan.houses[d].walls) {
    const of = [...new Set([w.room, ...(w.shared ?? [])])]; if (w.opening?.type !== 'door' || !of.some(r => S.has(r))) continue;
    const m = mid(w); if (!all.some(f => f.deck === d && Math.hypot(spot(f)[0] - m[0], spot(f)[1] - m[1]) < .3)) unread.push(`${of} at ${m}`);
  }
  assert.deepEqual(unread, [], 'doors of the plan that no reading of the drawings names');
  // From the drawings: each door read there stands, or waits behind the switch. None stands by half.
  const there = more.doors.filter(holeOf).length; assert.equal(there, CONNECTING ? more.doors.length : 0, `${there} of the doors behind the switch stand`);
  const likely = more.doors.filter(d => d.likely); assert.equal(more.doors.length - likely.length, 52);
  assert.ok(more.doors.every(d => d.likely || d.added.length >= 2), 'a door is added on two drawings or more');
  // D, E and C-11/9: the sheet of the ship herself alone, by the coordinator's word, and said so on each.
  assert.equal(likely.length, 24); assert.ok(likely.every(d => /^[CDE]$/.test(d.deck) && !d.hinge && !d.way && /White Star/.test(d.added[0])));
  // What else a single drawing has is a question, not a door.
  assert.ok(more.open.pairs.length <= 0);
  const joined = (a, b) => plan.houses[a.split('-')[1].toUpperCase()].walls.filter(w => w.shared?.includes(a) && w.shared.includes(b));
  assert.deepEqual(more.open.pairs.filter(([a, b]) => !joined(a, b).length).map(String), [], 'rooms without a wall between them');
  assert.deepEqual(more.open.pairs.filter(([a, b]) => joined(a, b).some(w => w.opening)).map(String), [], 'an open question already built');
});

test('every ordinary first-class cabin has a door in the table', () => {
  const known = new Set(doors.flatMap(d => [d.rooms].flat())), missing = rooms.filter(r => /first-class stateroom/.test(r.purpose ?? '') && !known.has(r.id) && !OWN.test(r.id)).map(r => r.id);
  assert.deepEqual(missing, []);
});

test('all doors that were to move have moved, and none on a doubtful reading', () => {
  assert.deepEqual(DOORS_REFUSED, []);
  assert.deepEqual(doors.filter(d => d.new && Math.abs((d.new[0] + d.new[1] - d.old[0] - d.old[1]) / 2) > .01 && /doubt|unreadable|place unread/.test(d.verdict)).map(where), []);
  assert.deepEqual(doors.filter(d => d.deck !== 'boat' && (d.new ?? d.old)[1] - (d.new ?? d.old)[0] > .67).map(where), [], 'broader than Fig. 111 and the drawings have them');
  const lost = doors.filter(d => d.new && !holeOf(d));
  assert.deepEqual(lost.map(where), [], 'the plan has no door where the table puts one');
});

test('a door hangs from the side that was read', () => {
  const wrong = []; let seen = 0;
  for (const d of doors) {
    if (!d.hinge) continue; const p = spot(d), h = holeOf(d); if (!h) continue; seen++;
    const z = deckZ(d.deck, p[0]), along = Math.abs(h.p[0] - h.q[0]) > Math.abs(h.p[1] - h.q[1]) ? 0 : 1, low = h.p[along] < h.q[along] ? 0 : 1;
    if (hingeAt(h.p, h.q, z) !== (d.hinge === 'lo' ? low : 1 - low) || hingeAt(h.q, h.p, z) === hingeAt(h.p, h.q, z)) wrong.push(where(d));
    if (!doorAt(...p, z)) wrong.push(where(d) + ' not found');
  }
  assert.deepEqual(wrong, []); assert.ok(seen > 390, `${seen} doors looked at`);
});

test('what could not be read may only become less', () => {
  const n = v => count(d => d.verdict.startsWith(v));
  assert.ok(n('doubt') <= 7, `doubtful ${n('doubt')}`);
  // 50 until each hinge was looked at again on 25 December 2026: 22 had been read off a letter, off
  // the mark of another door or off two drawings that contradict each other.
  assert.ok(count(d => /unread/.test(d.verdict)) <= 67, `unread ${count(d => /unread/.test(d.verdict))}`);
  assert.ok(n('unreadable') <= 13, `unreadable ${n('unreadable')}`);
  assert.ok(n('held') <= 3, `held by a wall ${n('held')}`);
});

test('a hinge names the drawing that shows it, and no drawing is named where none does', () => {
  assert.deepEqual(doors.filter(d => d.hinge ? !/^(NARA|Shipbuilder)$/.test(d.hand) : d.hand || d.way).map(where), []);
  for (const [room, at] of [['cabin-c-75', 110.55], ['cabin-c-67', 125.97]]) assert.ok(doors.some(d => d.rooms.includes(room) && d.at === at && !d.hinge), `${room}: The Shipbuilder draws no leaf there`);
});

test('the plan says of every cabin door whether its hinge was read, second and third class included', async () => {
  const {plan} = await import('../fresh/ship/plan.mjs'), n = {};
  for (const h of Object.values(plan.houses)) for (const w of h.walls) if (w.opening?.type === 'door') { const k = w.opening.hinge ?? 'no cabin'; n[k] = (n[k] ?? 0) + 1; }
  assert.deepEqual(Object.keys(n).sort(), ['NARA', 'Shipbuilder', 'no cabin', 'unchecked', 'unread']);
  assert.ok(n.unchecked <= 452, `unchecked ${n.unchecked}`); assert.equal(n.NARA + n.Shipbuilder + n.unread, doors.length + (CONNECTING ? more.doors.length : 0), JSON.stringify(n));
});

test('no door stands across a partition', () => {
  const bad = [];
  for (const d of doors) if (d.new) {
    const h = holeOf(d); if (!h) continue;
    // Both edges of the opening look into the same room, on either side of the wall.
    const l = Math.hypot(h.q[0] - h.p[0], h.q[1] - h.p[1]), e = [(h.q[0] - h.p[0]) / l, (h.q[1] - h.p[1]) / l];
    for (const k of [-1, 1]) { const at = s => rooms.find(r => r.d === d.deck && inside(roomOf(r.id).ring, h.p[0] + e[0] * s - e[1] * k * .15, h.p[1] + e[1] * s + e[0] * k * .15))?.id ?? ''; if (at(.06) !== at(l - .06)) bad.push(`${where(d)}: ${at(.06)} | ${at(l - .06)}`); }
  }
  assert.deepEqual(bad, []);
});
const inside = (ring, x, y) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [u, v] = ring[j]; if (b > y !== v > y && x < (u - a) * (y - b) / (v - b) + a) c = !c; } return c; };

// The width itself, with skirtings, casings and handles: fresh-clear-ways.test.js.
test('the walls of a narrow passage are thinner, both alike, and its lines stay', () => {
  const thin = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].flatMap(d => survey(d).faces.filter(f => f.face !== undefined).map(f => ({d, f, off: (f.base[0] * f.right[0] + f.base[1] * f.right[1]) * f.k})));
  assert.ok(thin.some(t => t.d === 'E' && t.f.room?.id === 'e-forward-musicians-quarters'), 'the way to the musicians (Plate IV: .56 between the lines)');
  for (const {d, f, off} of thin) {
    assert.ok(f.face >= .01 && f.face < .048, `${d}: ${f.face}`);
    assert.ok(!/first.class|third.class|bath|lavator/i.test(f.room?.purpose ?? ''), `${d}: ${f.room?.id}`);
    // The slanting wall round a bend only follows its neighbour. Of the others the opposite face: the same way between, the other direction.
    if (Math.max(...f.e.map(Math.abs)) < .9999) continue;
    assert.ok(thin.some(t => { const way = -t.off - off - f.face - t.f.face; return t.d === d && t.f.k * t.f.right[0] === -f.k * f.right[0] && Math.abs(t.f.face - f.face) < .001 && way > .53 && way < .55; }), `${d}: ${f.room?.id ?? 'way'} at ${f.base}`);
  }
});

test('the points of a wall stand where they are asked for, across as well as up', () => {
  const across = more => { const s = new Ship(); s.part({id: 'w', name: 'w', parent: 'ship', material: 'white', evidence: '-', status: 'inferred'}, g => g.panel([0, 0], [3, 0], 0, 2, {step: 1, map: v => v, ...more})); return new Set(s.pos.filter((_, i) => i % 3 === 0).map(v => v.toFixed(3))); };
  const at = across({cols: [.09, 2.91]}); assert.ok(at.has('0.090') && at.has('2.910'), 'clear of the corners: with none there the dark of a corner ran into the wall');
  assert.ok(!across({}).has('0.090'), 'and nobody else gets them');
});

test('the panels of the cabins stay as they were measured, deck by deck', () => {
  assert.notDeepEqual(FIRST_PANELS.B, FIRST_PANELS.C);
  for (const d of ['boat', 'A', 'B', 'C', 'D', 'E']) {
    const s = firstPanels(d);
    for (const l of [1.2, 2, 2.6, 3.4, 4.7]) for (const [a, b] of fit(l, [], s)) assert.ok(b - a > s.wide * .75 && b - a < s.wide * 1.35, `${d}: a panel ${(b - a).toFixed(2)} wide on a wall of ${l}`);
  }
  void plan;
});
