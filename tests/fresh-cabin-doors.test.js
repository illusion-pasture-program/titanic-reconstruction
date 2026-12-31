// The numbers on the cabin doors, and lock and handle by class: ship/trades/cabin-doors.mjs,
// ship/trades/door-gear.mjs, ship/door-numbers.json. Page: fresh/crew/props/door-number.md.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {rooms, roomOf, inside} from '../fresh/ship/plan.mjs';
import {classOf, pictured} from '../fresh/crew/owed.mjs';
import {READ, numberOf} from '../fresh/ship/door-numbers.mjs';
import {wanted} from '../fresh/ship/trades/cabin-doors.mjs';
import {handed} from '../fresh/ship/trades/door-gear.mjs';

// These two lists may only grow shorter. Strike what has been solved; never add.
const NOT_READ = ['f-aft-room-098', 'f-third-forward-no2-starboard-two-berth-by-stair', 'f-third-racquet-perimeter-starboard-tandem', 'g-aft-room-014',
  'g-forward-CB-11', 'g-forward-CB-12', 'g-forward-CB-25', 'g-forward-DC-4', 'g-forward-DC-5', 'g-forward-DC-6', 'g-forward-DC-7'];
// Their door is not drawn by cabins.mjs: C-98 has the door of its photograph,
// which shows no number.
const NO_DOOR = ['cabin-c-98'];
const CABIN = ['first', 'convertible', 'second', 'third', 'uncertain'], cabins = rooms.filter(r => CABIN.includes(classOf(r.purpose)));

const s = new Ship(); await assemble(s, {only: ['hull', 'cabins', 'first', 'lower', 'passage', 'cabin-doors'], mesh: false});
const plates = s.placed.filter(p => /^prop\/door-number/.test(p.kind)).map(p => ({...p, room: s.parts[p.part].id.split('/')[2], text: /text=(\w+)/.exec(p.kind)[1], long: +/long=([\d.]+)/.exec(p.kind)[1]}));
const doors = s.placed.filter(p => /^cabins\/door-/.test(p.kind));
const under = (d, p) => Math.hypot(d.p[0] - p.p[0], d.p[1] - p.p[1]) < .03 && p.p[2] > d.p[2] && p.p[2] < d.p[2] + 2.3; // the door of the same deck
const edges = (p, long) => [-1, 1].map(k => [p[0] + k * long / 2 * p.e[0], p[1] + k * long / 2 * p.e[1]]);

test('a number that could not be read is on the list, and the list only grows shorter', () => {
  const left = Object.keys(READ.notRead); assert.deepEqual(left.filter(id => !NOT_READ.includes(id)), []);
  for (const id of left) { assert.ok(!READ.rooms[id], id); assert.ok(READ.notRead[id].length > 10, `${id} does not say why`); }
  const known = new Set(rooms.map(r => r.id)); for (const id of [...Object.keys(READ.rooms), ...left]) assert.ok(known.has(id), `${id} is no room`);
  // Every cabin has a number, or is on the list, or is one of the six without a number on the boat deck.
  assert.deepEqual(cabins.filter(r => !numberOf(r) && !READ.notRead[r.id] && r.d !== 'boat').map(r => r.id), []);
});

test('no number twice on a deck', () => {
  const seen = new Map(); for (const r of cabins) { const q = numberOf(r); if (!q) continue; const k = r.d + '/' + q.text; assert.ok(!seen.has(k), `${k}: ${seen.get(k)} and ${r.id}`); seen.set(k, r.id); if (/^\D/.test(q.text)) assert.equal(q.text[0], r.d); }
});

test('every cabin with a number that was read has it once, and nobody else has one', () => {
  const by = new Map(); for (const p of plates) by.set(p.room, [...by.get(p.room) ?? [], p]);
  for (const r of rooms) { const l = by.get(r.id) ?? [], due = wanted(r) && !NO_DOOR.includes(r.id); assert.equal(l.length, +due, r.id); if (due) assert.equal(l[0].text, numberOf(r).text); }
  for (const p of plates) assert.ok(CABIN.includes(classOf(rooms.find(r => r.id === p.room).purpose)), p.room);
  assert.deepEqual(plates.filter(p => pictured(rooms.find(r => r.id === p.room))).map(p => p.room), []);
});

test('it is on the leaf of a cabin door, on the side away from the cabin, and reads the right way', () => {
  for (const p of plates) {
    const R = roomOf(p.room), out = [Math.cos(p.turn), Math.sin(p.turn)], [x, y, z] = p.p;
    assert.ok(inside(R.ring, x - out[0] * .3, y - out[1] * .3) && !inside(R.ring, x + out[0] * .3, y + out[1] * .3), `${p.room} faces its own cabin`);
    const near = doors.filter(d => under(d, p)); assert.equal(near.length, 1, p.room); const [d] = near;
    // Not on a store's door, and on the top rail: between 1.89 and 1.998 of a door 2.02 high.
    assert.match(d.kind, /^cabins\/door-(panel|second|board|oak)$/); const up = (z - d.p[2]) / d.scale[2]; assert.ok(up - .0225 > 1.89 && up + .0225 < 1.998, `${p.room} at ${up}`);
    // The page swings both about the same edge.
    const a = edges({...d.p, e: [Math.cos(d.turn), Math.sin(d.turn)]}, .714 * d.scale[0]), b = edges({...[x - .02 * out[0], y - .02 * out[1]], e: [-out[1], out[0]]}, p.long), hinge = ([m, n]) => handed(m, n, d.p[2]) ? n : m, h = hinge(a), k = hinge(b);
    assert.ok(Math.hypot(h[0] - k[0], h[1] - k[1]) < .002, `${p.room}: ${h} and ${k}`);
    assert.deepEqual(p.scale, [1, 1, 1]);
  }
});

test('the knob is at the free edge', () => {
  // Drawn towards +x of the door, so its hinge must be at the other end: first-doors.mjs.
  const wrong = doors.filter(d => /door-(panel|second|board|oak|steel)$/.test(d.kind)).filter(d => { const [a, b] = edges({...d.p, e: [Math.cos(d.turn), Math.sin(d.turn)]}, .714 * d.scale[0]); return handed(a, b, d.p[2]); });
  assert.equal(wrong.length, 0, wrong.slice(0, 5).map(d => s.parts[d.part].id).join());
});

test('lock and handle are those of the class', () => {
  for (const p of plates) {
    const r = rooms.find(q => q.id === p.room), d = doors.find(d => under(d, p)); if (/oak/.test(d.kind)) continue;
    const c = classOf(r.purpose), want = /^\d/.test(p.text) ? 'board' : c === 'second' || r.d > 'E' ? 'second|board' : 'panel|second'; assert.match(d.kind, new RegExp(`door-(${want})$`), `${r.id}, ${c}`);
  }
});

test('one plate is under 60 triangles from the passage', () => { for (const p of plates) { const k = s.props.made.get(p.kind); assert.ok(k.tris < 60, `${p.kind}: ${k.tris}`); } });
