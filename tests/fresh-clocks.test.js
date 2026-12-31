// Every clock in the ship shows the time of the second that is shown. The hands are read back from the
// triangles that are drawn, turned as the page turns them, and compared as angles with the time.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps, worksOf} from '../fresh/ship/props.mjs';
import {WORKS, through} from '../fresh/ship/works.mjs';
import * as masters from '../fresh/ship/bridge/clocks.mjs';
import {STOPPED, STRUCK, BLOW, CHARGING, CLOCKS, NEW_YORK, hands, shipsTime, turnsOf} from '../fresh/ship/ships-time.mjs';

SETTINGS.mesh = true; const names = Object.keys(CLOCKS), found = await loadProps({only: [...names, 'marconi-charging-panel']});
const apart = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
const WITH = {'marconi-clock': [{hour: 4.87}, {hour: 10.05}], 'clock-hands': [{r: .1}]};

// Farthest point of each hand from its axis, as an angle from XII, clockwise for who faces it.
function drawn(name, options) {
  const ship = new Ship(), e = found.found.get(name), made = found.make(ship, name, {with: options}); assert.ok(!made.error, `${name}: ${made.error?.stack}`);
  const W = worksOf(e.def, options), rec = ship.kinds.byId.get('kind/' + made.kind), K = ship.kinds, tips = {};
  assert.equal(rec.kind, made.kind); for (let v = 0; v < K.pos.length / 3; v++) {
    const j = K.vleaf[v] - WORKS; if (!(j >= 0) || !W.names[j]) continue; const n = W.names[j], at = W.parts[n].at, p = [K.pos[v * 3], K.pos[v * 3 + 1], K.pos[v * 3 + 2]], r = Math.hypot(p[1] - at[1], p[2] - at[2]);
    if (!tips[n] || r > tips[n].r) tips[n] = {r, p};
  }
  return {W, tips};
}
const angle = (W, tips, n, state) => { const q = through(W.pose(state)[n], tips[n].p), at = W.parts[n].at; return Math.atan2(q[1] - at[1], q[2] - at[2]) * 180 / Math.PI; };

test('the hands of every clock stand at the time shown, by day, in the evening and through the night', () => {
  const when = [[null, 1], [null, .12], [null, .004], ...[0, 37, 1200, 1234, 3600, 6000, 9000, STOPPED - 1].map(t => [t, .004])]; let read = 0;
  for (const name of names) for (const options of WITH[name] ?? [{}]) {
    const {W, tips} = drawn(name, options), C = CLOCKS[name];
    for (const [night, day] of when) {
      const s = shipsTime(night, day), turns = turnsOf(C, s, options), state = W.at(turns), want = hands((s + (C.zone?.(options) ?? 0)) / 3600 % 12);
      for (const n of ['hour', 'minute', 'second']) if (tips[n]) { const off = apart(angle(W, tips, n, state), want[n]), may = n === 'second' ? 6.01 : (C.step / 3600) * (n === 'minute' ? 360 : 30) + .8; assert.ok(off <= may, `${name} ${JSON.stringify(options)} at ${night ?? 'day ' + day}: ${n} hand is ${off.toFixed(2)} degrees off`); read++; }
    }
  }
  assert.ok(read > 200, `${read} hands read`);
});
test('Magneta dials jump each half minute and stand with their masters; a spring goes on until it is wet', () => {
  const g = CLOCKS['clock-honour-glory'], w = CLOCKS['marconi-clock'], at = (c, t, wet) => turnsOf(c, BLOW + t, {}, wet);
  assert.equal(at(g, 60), at(g, 89)); assert.ok(Math.abs(at(g, 90) - at(g, 60) - 30 / 3600) < 1e-9);
  assert.equal(at(g, STOPPED), at(g, 9420)); assert.equal(at(g, 5000, 4000), at(g, 9000, 4000)); assert.ok(at(w, 9400) > at(w, STOPPED)); assert.equal(at(w, 9400, 9000), at(w, 9000));
});
test('the page can read the time: no imports, and the two numbers of the master clocks agree', () => {
  assert.ok(!/^\s*import\b/m.test(readFileSync(new URL('../fresh/ship/ships-time.mjs', import.meta.url), 'utf8')), 'ships-time.mjs is read by the browser');
  assert.deepEqual([STOPPED, STRUCK], [masters.STOPPED, masters.STRUCK]);
});
test('New York is 2 h 2 min behind the ship', () => { assert.equal(NEW_YORK, -(2 * 3600 + 2 * 60)); });
test('the lamp of the charging panel: burning in Browne’s day view, dark in the evening and the night', () => {
  assert.ok(CHARGING(null, 1)); assert.ok(!CHARGING(null, .004)); assert.ok(!CHARGING(0)); assert.ok(!CHARGING(6000));
  const {W} = drawn('marconi-charging-panel', {}); assert.deepEqual(W.names, ['switch', 'glow']);
});
test('no room draws a clock hand that cannot move', () => {
  const dir = new URL('../fresh/ship/rooms/', import.meta.url), put = [];
  for (const f of ['baths-pool.mjs', 'lounge-reading.mjs', 'lounge-saloon.mjs']) put.push(/prop\/clock-hands/.test(readFileSync(new URL(f, dir), 'utf8')));
  put.push(/clock-hands/.test(readFileSync(new URL('../trades/purser.mjs', dir), 'utf8'))); assert.ok(put.every(Boolean), put.join());
  // A new object with `clock` in its name must be in the table, or say here why not.
  const NOT = ['clock-surround']; for (const f of readdirSync(new URL('../props/', dir))) { const n = f.replace(/\.mjs$/, ''); if (/\.mjs$/.test(f) && /clock/.test(n) && !n.startsWith('_') && !NOT.includes(n)) assert.ok(CLOCKS[n], `${n} is in no table of ship/ships-time.mjs`); }
});
