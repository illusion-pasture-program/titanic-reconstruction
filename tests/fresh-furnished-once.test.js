// No room is furnished twice. Each maker of furniture has a list of its rooms; no room may stand in
// two of them, and none in one of them that a module draws whole by itself (then its part under
// cabins/ does not exist, and the build stops there: board 3221, cabin-b-56).
import test from 'node:test';
import assert from 'node:assert/strict';
import {roomOf} from '../fresh/ship/plan.mjs';
import {MODULES} from '../fresh/ship/modules.mjs';
import {SUITE_ROOMS} from '../fresh/ship/rooms/restaurant-suites.mjs';
import * as first from '../fresh/ship/trades/cabin-first-rule.mjs';
import * as second from '../fresh/ship/trades/cabin-second-rule.mjs';
import * as third from '../fresh/ship/trades/cabin-third-rule.mjs';
import {SECOND_ROOMS} from '../fresh/ship/trades/lower-second.mjs';
import {THIRD_ROOMS} from '../fresh/ship/trades/lower-third.mjs';
import {CREW_ROOMS} from '../fresh/ship/trades/lower-crew.mjs';
import {A36, A37} from '../fresh/ship/trades/cabin-a37.mjs';
import {B58} from '../fresh/ship/trades/first-b58.mjs';
import {PLAIN} from '../fresh/ship/trades/first-plain.mjs';
import {ROOMS} from '../fresh/ship/trades/suite-rooms.mjs';

const ids = v => Array.isArray(v) ? v : Object.keys(v);
const MAKERS = {'cabin-first': first.CABINS, 'cabin-second': second.CABINS, 'cabin-third': third.CABINS, 'lower-second': SECOND_ROOMS, 'lower-third': THIRD_ROOMS, 'lower-crew': CREW_ROOMS,
  'parlour suites': SUITE_ROOMS, 'suite-rooms': ROOMS, 'first-b58': [B58], 'cabin-a37': [A36, A37], 'first-plain': PLAIN};

test('no room stands in the lists of two makers of furniture', () => {
  const by = new Map(), twice = [];
  for (const [who, list] of Object.entries(MAKERS)) { assert.ok(ids(list).length, who); for (const id of ids(list)) { roomOf(id); if (by.has(id)) twice.push(`${id}: ${by.get(id)} and ${who}`); by.set(id, who); } }
  assert.deepEqual(twice, []);
});
test('no cabin is furnished that a module draws whole by itself', async () => {
  const whole = new Map(); for (const [name, load] of Object.entries(MODULES)) for (const id of (await load()).rooms ?? []) whole.set(id, name);
  const both = ['cabin-first', 'cabin-second', 'cabin-third'].flatMap(who => MAKERS[who].filter(id => whole.has(id)).map(id => `${id}: ${who} and ${whole.get(id)}`));
  assert.deepEqual(both, []); assert.ok(whole.has('cabin-b-56') && first.OTHERS.includes('cabin-b-56'));
});
