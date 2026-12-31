// The proof that the main engines would run (fresh/ship/engine/check.mjs, in plain words in
// fresh/crew/briefs/engine-proof.md). What was once wrong stands here by name, so that it
// cannot slip back: the cranks followed each other in the order for going astern, and the
// eccentrics of HP and IP would have driven her the wrong way.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CYL, CHEST, GEAR, crankWorks, frame, hand} from '../fresh/ship/main-engines.mjs';
import {place} from '../fresh/ship/core.mjs';
import {along, through} from '../fresh/ship/works.mjs';
import {INSIDE, NEAR, balance, clearance, events, gearOf, meshes, mirrored, motion, near, pipes, pistons, power, runs, sequence, setting, slot, steam, strength, tooNear, turning} from '../fresh/ship/engine/check.mjs';

const holds = list => { assert.ok(list.length); assert.deepEqual(list.filter(r => !r.ok).map(r => `${r.what}: ${r.says}`), []); };

test('every rod, pin and spindle holds and runs straight through a whole turn, ahead, astern and in middle gear', () => holds(motion({step: 1})));

test('going ahead, the cranks follow each other in Halpern\'s order on both engines: HP, IP 106, forward LP 206, after LP 260', () => {
  holds(sequence());
  // Once more without the help of the module, from where the metal stands in the ship.
  for (const side of ['port', 'starboard']) {
    // The machine of the starboard side is drawn mirrored and only turned and set down (Ship.put), so no mirror here.
    const {o, X} = frame(hand(side)), F = place(...o, Math.atan2(X[1], X[0])), when = CYL.map((c, cyl) => { const w = crankWorks({side, cyl}), pin = w.links[0].pins[0]; let best = [-9, 0]; for (let d = 0; d < 360; d++) { const z = through(F, through(w.place(w.at(d / 360, {time: 0}), 'shaft'), pin))[2]; if (z > best[0]) best = [z, d]; } return best[1]; });
    const hp = when[CYL.findIndex(c => c.type === 'HP')], after = f => (when[CYL.findIndex(f)] - hp + 360) % 360;
    assert.deepEqual([after(c => c.type === 'IP'), after(c => c.type === 'LP' && c.u > 0), after(c => c.type === 'LP' && c.u < 0)], [106, 206, 260], side);
    // Looking forward the port shaft goes anticlockwise, its top to port; the starboard one the other way.
    const w = crankWorks({side, cyl: 2}), top = along(F, along(w.place(w.at(.01, {time: 0}), 'shaft'), [0, 0, 1])); assert.equal(Math.sign(top[1]), side === 'port' ? 1 : -1, `${side} turns outboard over the top`);
  }
});

test('ahead gear drives her ahead and astern gear astern, on both engines', () => {
  holds(steam()); assert.deepEqual(INSIDE, {HP: true, IP: true, LP: false});
  for (const side of ['port', 'starboard']) for (let chest = 0; chest < CHEST.length; chest++) {
    // The valve of this side as works.mjs moves it: at the top dead centre going ahead it must
    // stand open to the top by its lead, and wider ten degrees later than ten degrees before.
    const G = gearOf(chest, side), k = INSIDE[G.type] ? 1 : -1, y = (d, g, way) => { const w = G.W, v = w.at((way * d / 360 - G.turn / 2 / Math.PI + 2) % 1, {start: w.at(g, {drive: 'reverse'}), time: 0}); return k * through(w.pose(v).spindle, w.links[0].pins[1])[2]; }, opening = (g, way) => y(10, g, way) - y(-10, g, way);
    assert.ok(opening(0, 1) > .02, `${side} ${G.type}: ahead gear opens the top as the piston starts down going ahead`); assert.ok(opening(G.over, -1) > .02, `${side} ${G.type}: astern gear does so going astern`);
    assert.ok(opening(0, -1) < 0 && opening(G.over, 1) < 0, `${side} ${G.type}: neither drives the other way`);
  }
});

test('the proof would catch the faults that were there', () => {
  // The steam at the wrong place of the valve is the same as an eccentric half a turn wrong.
  for (let chest = 0; chest < CHEST.length; chest++) { const S = setting(chest); assert.ok(runs(events(chest, 0, 1, S.laps, S.mid))); assert.ok(!runs(events(chest, 0, 1, S.laps, S.mid, !INSIDE[CYL[CHEST[chest].of].type]))); }
  const was = [4.538, 1.85, 0, 3.595], after = i => (Math.round(-was[i] * 180 / Math.PI) + 360) % 360; assert.notDeepEqual([after(1), after(3), after(0)], [106, 206, 260]);
  assert.ok(Number.isFinite(GEAR.ecc));
});

test('steam enough for 15,000 to 16,000 horses an engine, without a dead place in the turn', () => holds(power()));
test('places and order of the cranks balance the engine', () => holds(balance()));
test('turning gear, reversing engine and the time they take', () => holds(turning()));

let made; const drawn = async () => made ??= await meshes(); // one drawing for all that measure it
test('all of it can be drawn', async () => assert.deepEqual((await drawn()).broken, []));
test('pins, rods, slippers and shaft carry their load', async () => holds(await strength(await drawn())));
test('the block has room in the link', async () => holds(await slot(await drawn())));
test('the starboard machines are the port ones in a mirror', async () => holds(await mirrored()));
test('the pistons clear both covers', async () => holds(await pistons(await drawn())));
// Thin pipes: whatever a maker draws as one is found by itself, so a new one counts at once.
test('the proof sees a pipe laid through a column, and one that ends in the air, and lets a sound one be', async () => {
  const {faults, all} = await pipes('port', 'plain', {more: g => {
    g.mat('store/copper-dull'); g.tube([[CYL[1].u, 1.2, 7.3], [CYL[1].u, 2.9, 7.3]], .012, 8);
    const [u, w, z] = [0, 0, 5.6]; g.tube([[u, w, z], [u, w, z + .15], [u + .05, w, z + .3]], .012, 8); g.mat('store/bronze-bearing'); for (const [x, h] of [[u, z], [u + .05, z + .3]]) g.at(place(x, w, h), () => g.turn([[.02, -.015], [.02, .015]], 8));
  }, extra: [{id: 'steam/laid', by: 'test', path: true, r: 0, sec: {d: .08}, line: [[CYL[1].u, 2.9, 6.9], [CYL[1].u, 1.2, 6.9]].map(p => through(frame(1), p))}, {id: 'steam/bare', by: 'test', path: true, r: 0, sec: {d: .08}, line: [[1.7, 4.3, 4.4], [1.7, 4.3, 2.7]].map(p => through(frame(1), p))}]}), mine =faults.filter(f => /laid across/.test(f.text)).map(f => f.text);
  assert.equal(all.filter(q => /laid across/.test(q.of.name)).length, 2, 'both were found without being named');
  assert.ok(mine.some(t => /mm deep in main-engine-column/.test(t)), mine.join('\n')); assert.ok(mine.some(t => /ends in the air/.test(t))); assert.ok(!mine.some(t => /u 0\.0/.test(t)), 'the sound one passes');
  assert.ok(faults.some(f => /run steam\/laid .*deep in main-engine-column/.test(f.text)), 'and so with a run of the ship');
  assert.ok(faults.some(f => /run steam\/bare .*without a collar/.test(f.text)), 'a run through the floor plates wants a collar');
});
const laid = new Map(), found = (side, form) => laid.get(side + form) ?? laid.set(side + form, pipes(side, form)).get(side + form), told = (r, runs) => r.faults.filter(f => /^run of/.test(f.maker) === runs).map(f => `${f.maker}: ${f.text}`);
for (const [side, form] of [['port', 'near'], ['port', 'plain'], ['port', 'far'], ['starboard', 'near']]) test(`${side}, ${form}: no thin pipe of the engine goes through metal, and none ends in the air`, async () => { const r = await found(side, form); if (form === 'near') assert.ok(r.all.filter(q => q.own).length > 100, 'the pipes were found'); assert.deepEqual(told(r, false), []); });
for (const side of ['port', 'starboard']) test(`${side}: no run of the ship's networks goes through the engine, nor through the floor plates without a collar`, async () => { const r = await found(side, 'near'); assert.ok(r.runs.length > 50, 'the runs were found'); assert.deepEqual(told(r, true), []); });
// The port engine as it is drawn for the close view; the starboard one is its mirror, but the room round it is not.
for (const [side, form] of [['port', 'near'], ['starboard', 'plain']]) test(`${side}: nothing that moves comes within ${NEAR * 1e3} mm of what it is not joined to`, async () => { const r = await clearance(side, {form}); assert.ok(r.pairs.length > 60, 'the sweep found its neighbours'); assert.deepEqual(tooNear(r).map(near), []); });
