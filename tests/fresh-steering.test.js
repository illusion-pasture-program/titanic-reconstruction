// The steering gear on C deck: trains, clearances, the pipes to it, and the helm of that night.
// Numbers: fresh/ship/steering/numbers.mjs; page: fresh/crew/props/steering-gear.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import {load, single, together, pipes} from '../fresh/ship/steering/check.mjs';
import {B, CRANK, HALF_W, OUT, Q, R, S, SHAFT_U, STOCK, TURNS, ZC, controlWorks, gearWorks, headWorks, quadrantWorks} from '../fresh/ship/steering/numbers.mjs';
import {HARD_OVER, HELM, MIDSHIPS, PORT, RATE, SECS, follow, orderAt, rudderAt} from '../fresh/ship/helm-log.mjs';
import {HELM as SEEN} from '../fresh/ship/berg-way.mjs';
import {helm} from '../fresh/ship/props/_turning.mjs';
import {entryOf, lineOf} from '../fresh/ship/networks.mjs';
import {plan, deckZ} from '../fresh/ship/plan.mjs';
import {shut} from '../fresh/app/forms.ts';
import {beamsOver} from '../fresh/ship/bare-steel.mjs';

test('the gear is drawn for an eye in the room, at its door or over a skylight, and from nowhere else', () => {
  const engine = {lo: [-.64, -5.27, 20.57], hi: [9.9, 5.27, 23.4], out: false}, cowl = {...engine, out: true};
  for (const e of [[7, .9, 22.3], [-3.6, 3.2, 22.6], [10, 1.7, 22.4], [4.6, 5, 25]]) assert.equal(shut(engine, e), false, `${e}`);
  for (const e of [[18, 0, 22.4], [40, 3, 22.4], [-40, 20, 10], [4, 40, 12], [30, 0, 27], [4, 2, 14]]) assert.equal(shut(engine, e), true, `${e}`);
  assert.equal(shut(cowl, [40, 3, 22.4]), false); assert.equal(shut({lo: [10, -2, 21], hi: [12, 2, 23], out: false}, [40, 3, 22.4]), false);
});

test('B lies on a beam at every frame over the whole of the room, to the end of the counter', () => {
  const X = [...new Set(beamsOver('C').filter(b => b.x < 7.6).map(b => b.x))].sort((a, b) => a - b); assert.ok(X[0] < -8.8); for (let i = 1; i < X.length; i++) assert.ok(X[i] - X[i - 1] < .69, `${X[i - 1]} to ${X[i]}`);
});

const holds = l => { assert.ok(l.length); assert.deepEqual(l.filter(f => !f.ok).map(f => `${f.what}: ${f.says}`), []); };
const turned = (W, v, n) => { const m = W.place(v, n); return Math.atan2(m.X[1], m.X[0]) * 180 / Math.PI; };
const turnOf = (W, r) => { const m = W.place(W.at(r), 'crank'); return Math.atan2(m.X[2], m.X[0]) * 180 / Math.PI; };

test('teeth and turns are those The Shipbuilder prints, and the wheels fit between the shafts', () => {
  assert.deepEqual([S.teeth, B.teeth, Q.teeth], [[87, 18], [55, 19], [171, 14]]); const IN = .0254;
  for (const [r, d] of [[R.spurWheel, 69.75], [R.spurPinion, 14.25], [R.bevelWheel, 70.5], [R.bevelPinion, 24.5]]) assert.ok(Math.abs(2 * r / IN - d) < .25, `${(2 * r / IN).toFixed(2)} in, printed ${d}`);
  assert.ok(Math.abs(Math.hypot(SHAFT_U - STOCK, HALF_W) - R.quadrant - R.pinion) < 1e-9);
  assert.ok(Math.abs(TURNS.crank - 80 / 360 * 171 / 14 * 55 / 19 * 87 / 18) < 1e-9);
});

test('the port engine and all that hangs on it run through the whole travel, touching only where they are joined; no pipe goes through iron', async () => { const l = await load('port'); holds(single(l)); holds(together([...l, ...pipes()])); });
test('the engine that stands by is clear of the quadrant going past it', async () => { const l = await load('starboard', {idle: true}); holds(single(l)); holds(together([...l, ...pipes()])); assert.ok(OUT > 2 * Q.module, 'the teeth are out of each other'); });

test('the rudder outside, the quadrant, the engine and its screw read one log', () => {
  const G = gearWorks({side: 'port'}), H = headWorks({}), D = quadrantWorks({}), O = helm();
  for (const t of [-60, -30, -20, -5, 0, 10, 25, 40, 60, 300]) {
    const r = rudderAt(t); for (const [name, W] of [['stock', H], ['quadrant', D], ['blade', O]]) { const is = turned(W, W.turned(0, t), 'rudder'); assert.ok(Math.abs(is - r) < .02, `${name} at ${t}: ${is} and ${r}`); }
  }
  assert.deepEqual(G.drives.main.log, O.drives.main.log);
  // The crank by its own way round: 170.9 turns of it to one of the rudder.
  const spin = (a, b) => { let s = 0; for (let i = 1; i <= 40; i++) { const p = turnOf(G, a + (b - a) * (i - 1) / 40), q = turnOf(G, a + (b - a) * i / 40); s += ((q - p + 540) % 360 + 360) % 360 - 180; } return Math.abs(s); };
  assert.ok(Math.abs(spin(0, 10) / 10 - 171 / 14 * 55 / 19 * 87 / 18) < .5, `${spin(0, 10) / 10}`);
});

test('that night: hard a-starboard is 40 degrees with the blade to port, reached before the blow; after the last order all stands still', () => {
  assert.equal(HELM, SEEN); assert.equal(rudderAt(HELM), 0); assert.ok(rudderAt(0) < -HARD_OVER + 1.5, `${rudderAt(0)}`); assert.ok(rudderAt(PORT + 20) > 0); assert.ok(Math.abs(rudderAt(MIDSHIPS + 45)) < .5);
  for (const t of [91, 600, 9000]) assert.equal(rudderAt(t), 0);
  const C = controlWorks({side: 'port'}); assert.ok(C.drives.order.log.at(-1)[0] < 120); assert.equal(C.drives.order.log.at(-1)[1], 0);
});

test('the rudder comes to the order and stops of itself, in the time taken', () => {
  const {rudder} = follow([[0, -HARD_OVER], [1, -HARD_OVER], [6, HARD_OVER], [80, HARD_OVER]]), t0 = rudder.find(([, r]) => r > -HARD_OVER + .5)[0], t1 = rudder.find(([, r]) => r > HARD_OVER - 4)[0];
  assert.ok(t1 - t0 > SECS * .85 && t1 - t0 < SECS * 1.15, `${t1 - t0} s`); assert.ok(rudder.every(([, r]) => r <= HARD_OVER + 1e-6)); for (let i = 1; i < rudder.length; i++) assert.ok(Math.abs(rudder[i][1] - rudder[i - 1][1]) <= RATE * (rudder[i][0] - rudder[i - 1][0]) + 1e-3);
  assert.ok(Math.abs(orderAt(-2) + HARD_OVER) < 1);
});

test('steam, exhaust, telemotor and cables end on the joints of the machine', () => {
  const near = (p, q, w) => assert.ok(Math.hypot(...p.map((v, k) => v - q[k])) < .002, w), end = (id, i) => lineOf(id).line.at(i);
  for (const n of ['port', 'starboard']) { const J = entryOf('steam/steering-engine/' + n).joints; near(end('steam/steering-branch/' + n, -1), J.steam, 'steam ' + n); near(end('steam/steering-exhaust-branch/' + n, 0), J.exhaust, 'exhaust ' + n); }
  for (const [id, pre] of [['signal/telemotor-cylinder', 'pipe'], ['signal/telemotor-cylinder/starboard', 'branch']]) for (const k of ['a', 'b']) near(end(`signal/telemotor-${pre}/${k}`, -1), entryOf(id).joints[k], id + k);
  const M = entryOf('signal/helm-transmitter').joints; near(end('signal/helm-indicator', -1), M.out, 'indicator'); near(end('el/fixed/cable/helm-transmitter', -1), M.in, 'supply');
});

test('a man can walk to every part: before, between and outboard of the engines nothing hangs lower than 1.98', () => {
  const low = (x, y) => { let z = 99; for (const {mesh} of pipes()) for (let i = 0; i < mesh.pos.length; i += 3) if (Math.abs(mesh.pos[i] + CRANK.x - x) < .3 && Math.abs(mesh.pos[i + 1] - y) < .3 && mesh.pos[i + 2] + ZC > deckZ('C', x) + .3) z = Math.min(z, mesh.pos[i + 2] + ZC - deckZ('C', x)); return z; };
  for (const [x, y] of [[6.75, -4], [6.75, -2], [6.75, -.9], [6.75, 2], [6.75, 3.6], [6.75, 5.4], [4.6, 5.9], [4.6, -5.9], [2.5, 5.9]]) assert.ok(low(x, y) > 1.98, `${low(x, y).toFixed(2)} at ${x}, ${y}`);
  assert.equal(plan.cuts.filter(c => /^steering engine/.test(c.name)).length, 2);
});
