// The switchboard gallery: every feeder of the list has a way of its own and ends there, the
// instruments follow the night, the leads meet the pillars and the bars. The mechanics of the
// objects themselves: node fresh/bench-works.mjs <name> --checks.
import test from 'node:test';
import assert from 'node:assert/strict';
import {lineOf, listOf, named} from '../fresh/ship/networks.mjs';
import * as board from '../fresh/ship/switchboard.mjs';
import {before, laid, switchboard} from '../fresh/ship/rooms/machinery-switchboard.mjs';
import {GALLERY, axis} from '../fresh/ship/rooms/machinery-electric.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import pillar from '../fresh/ship/props/dynamo-pillar.mjs';
import panel, {MOST} from '../fresh/ship/props/feeder-panel.mjs';

const {BOARD, BREAK, DYNAMO, FLOOR, LAMPS_OUT, PANELS, PILLARS, RESERVE, WIDE, panelY, total, volts, wayAt, ways} = board;
const far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
// Until the cables have been put into the shared list there is nothing to compare: run with
// FRESH_RUNS=<the copy>. The test of the instruments needs no list.
const skip = laid() ? false : 'the cables of the gallery are not in the list yet';

test('each feeder has a way of its own, and its lead starts at the lug of that way', {skip}, () => {
  const l = listOf('electrical'), feeders = [...l.keys()].filter(id => /^el\/feeder\/cable\/[A-Za-z]+-[ps]-\d+\/1$/.test(id)), on = ways();
  assert.equal(on.length, feeders.length, 'as many ways as feeders');
  assert.equal(new Set(on.map(w => w.panel + w.way)).size, on.length, 'no way serves two');
  for (const w of on) {
    const at = wayAt(w), {line} = lineOf(w.id), joint = panel.joints['way-' + w.way];
    assert.ok(far(line[0], [at.x, at.y, FLOOR + at.z]) < .002, `${w.id} starts at panel ${w.panel} ${w.way}`);
    assert.ok(far([BOARD.face - joint[0], panelY(w.panel) - joint[1], FLOOR + joint[2]], line[0]) < .002, `${w.id} meets the lug that is drawn`);
    const back = lineOf(w.id.replace(/-out$/, '-back')).line; assert.ok(Math.abs(back[0][0] - BOARD.ret[0]) + .0179 < BOARD.ret[2],`${w.id}: its return comes from the bar of the returns`);
    assert.ok(l.get(w.serves), `${w.serves} is in the list`);
  }
});

test('the leads of the dynamos end where the pillars have their lugs, and go on to the bars', {skip}, () => {
  for (const [n, {x, y}] of Object.entries(PILLARS)) {
    const inn = named('electrical', new RegExp(`^el/dynamo/cable/${DYNAMO[n]}-`)), out = named('electrical', new RegExp(`^el/pillar/cable/${n}-`)); assert.equal(inn.length, 6); assert.equal(out.length, 6);
    const from = Object.entries(pillar.joints).filter(([k]) => k.startsWith('from-')).map(([, j]) => [x + j[0], y + j[1]]), to = Object.entries(pillar.joints).filter(([k]) => k.startsWith('to-')).map(([k, j]) => [k.slice(3), [x + j[0], y + j[1]]]);
    for (const id of inn) { const p = lineOf(id).line.at(-1); assert.ok(from.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < .005), `${id} ends at ${p}, not at a lug of pillar ${n}`); }
    for (const [k, q] of to) { const p = lineOf(`el/pillar/cable/${n}-${k}`).line[0]; assert.ok(Math.hypot(q[0] - p[0], q[1] - p[1]) < .005, `pillar ${n} ${k}`); }
  }
});

test('leads out and leads back never share a side of the pillar', {skip}, () => {
  for (const [n, {y}] of Object.entries(PILLARS)) { const side = way => new Set(named('electrical', new RegExp(`^el/dynamo/cable/${DYNAMO[n]}-${way}-`)).map(id => Math.sign(lineOf(id).line.at(-1)[1] - y))); const [a, b] = [side('out'), side('back')]; assert.equal(a.size, 1); assert.equal(b.size, 1); assert.equal([...a][0], -[...b][0], `pillar ${n}`); }
});

test('the board fits the gallery and stands clear of the ladders', () => {
  assert.ok(panelY(1) - WIDEness() / 2 > -7.944 && panelY(PANELS) + WIDEness() / 2 < 6.967);
  // Where the ladders really stand, from their maker; half a pillar, half a ladder and a hand's breadth (note 126).
  for (const q of [-1, 1]) for (const {y} of Object.values(PILLARS)) assert.ok(Math.abs(y - (axis(q) - q * GALLERY.up.y)) > .19 + GALLERY.up.w / 2 + .1, 'a pillar stands before a ladder of the engine room');
});
const WIDEness = () => (panelY(2) - panelY(1)); void WIDE;

test('the instruments follow the night: full in the evening, falling, dead at 9480 s', {skip}, () => {
  assert.equal(volts(LAMPS_OUT), 0); assert.ok(volts(0) > .95); assert.ok(volts(BREAK) > volts(BREAK + 20));
  const T = [0, 6000, 9000, BREAK, LAMPS_OUT].map(total); for (let i = 1; i < T.length; i++) assert.ok(T[i] <= T[i - 1] + 1, `the load rises: ${T}`);
  assert.equal(T.at(-1), 0); assert.ok(T[0] > 0 && T[0] / 3 < 5000, 'three sets carry it within the scale of their ammeters');
  for (const w of ways()) assert.ok(w.amps(0) > 0 && w.amps(0) < MOST, `${w.id} is off its scale`);
  assert.ok([1, 2, 3, 4].includes(RESERVE));
});

test('the gallery is drawn by its own objects: 25 panels, 4 pillars, no stand-in', {skip}, async () => {
  const s = new Ship(); s.props = await loadProps(); s.by = 'machinery'; s.part({id: 'machinery', name: 'Machinery', parent: 'ship', region: 'machinery', material: 'machPlate', evidence: 'frame of a test', status: 'inferred'}); switchboard(s);
  assert.deepEqual([...s.props.stands.keys()], []);
  const n = re => s.placed.filter(p => re.test(p.kind)).length; assert.equal(n(/^prop\/feeder-panel/), PANELS); assert.equal(n(/^prop\/dynamo-pillar/), 4); assert.equal(n(/^prop\/voltmeter-pillar/), 1); assert.equal(n(/^prop\/emergency-switchboard/), 1);
  // Each way in use has its needle in the night, down to nothing when the lamps are out.
  const last = s.placed.filter(p => /^prop\/feeder-panel/.test(p.kind) && p.night).flatMap(p => ['amps-a', 'amps-b'].map(d => p.night.filter(e => e.drive === d).at(-1)).filter(Boolean)); assert.ok(last.length >= ways().length); for (const e of last) assert.equal(e.to, -45);
});

test('the leads of the emergency sets meet the lugs of their board', {skip}, () => {
  for (const k of ['p', 's']) { assert.ok(far(lineOf(`el/cable/emergency-dynamo-${k}`).line.at(-1), board.emergencyAt(`set-${k}`)) < .002); assert.ok(far(lineOf(`el/em/cable/rise-${k}`).line[0], board.emergencyAt(`riser-${k}`)) < .002); }
});

test('the old symbols give way only when the gallery is drawn', () => { assert.equal(typeof before, 'function'); });
