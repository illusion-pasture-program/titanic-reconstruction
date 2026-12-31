// The small instruments of the bridge: each follows the one record of the night that the ship follows,
// its parts go by their law, its cables end where the bridge has them, and it draws near and far.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RUDDER} from '../fresh/ship/helm-log.mjs';
import {RING} from '../fresh/ship/bridge/level-log.mjs';
import {STOPPED, STRUCK} from '../fresh/ship/bridge/clocks.mjs';
import {EAR, RAISED} from '../fresh/ship/bridge/instruments.mjs';
import * as places from '../fresh/ship/bridge/places.mjs';
import {NIGHT} from '../fresh/ship/trades/openings.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps, worksOf} from '../fresh/ship/props.mjs';
import helm from '../fresh/ship/props/bridge-helm-indicator.mjs';
import doors, {OFF, ON, WAY} from '../fresh/ship/props/bridge-door-switch.mjs';
import level from '../fresh/ship/props/bridge-clinometer.mjs';
import clock from '../fresh/ship/props/bridge-clock.mjs';
import master from '../fresh/ship/props/bridge-master-clock.mjs';
import sub from '../fresh/ship/props/bridge-submarine.mjs';
import whistle from '../fresh/ship/props/bridge-whistle.mjs';
import wall from '../fresh/ship/props/bridge-telephone-wall.mjs';

const near = (a, b, e, t) => assert.ok(Math.abs(a - b) <= e, `${t}: ${a}, wanted ${b}`);
const read = (log, t) => { let i = 1; while (i < log.length - 1 && log[i][0] < t) i++; const [a, b] = [log[i - 1], log[i]]; return t <= a[0] ? a[1] : t >= b[0] ? b[1] : a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); };
const drive = (def, k = 'main') => def.works.drives[k];

test('the switch goes over at the second at which the doors fall, after ten seconds of the bell', () => {
  const log = drive(doors).log; assert.equal(ON, NIGHT.find(n => n.drive === 'fall').t); near(read(log, ON), WAY, 1e-9, 'on at the blow'); near(read(log, ON - 1), 0, 1e-9, 'off before');
  const bell = drive(doors, 'bell').log, down = bell.filter(([, v]) => v > 0); near(down.at(-1)[0] - down[0][0], 10, .6, 'seconds of the bell'); assert.ok(down.at(-1)[0] < ON);
  assert.ok(OFF < 65 * 60, 'off when the greasers heave the doors up at a quarter to one'); near(read(log, OFF + 1), 0, 1e-9, 'off again');
});
test('the helm indicator follows the rudder: 5 to a box, 30 to 40 one box', () => {
  const log = drive(helm).log; assert.equal(log.length, RUDDER.length);
  for (const [i, [t, r]] of RUDDER.entries()) { const h = Math.min(40, Math.abs(r)), want = -Math.sign(r) * 4.76 * (h <= 30 ? h / 5 : 6 + (h - 30) / 10); near(log[i][1], want, .01, `needle at ${t}`); assert.equal(log[i][0], t); }
});
// The owner's second word on note 100: a pipe that goes past a bundle of cables goes before all of them, or behind all.
test('the pipe of each lamp passes on one side of every cable it meets, and touches none', () => {
  const tubes = [], o = [[0, 0, 0]], g = new Proxy({step: 1}, {get: (t, k) => k === 'at' ? (M, f) => { o.push(o.at(-1).map((v, i) => v + M.o[i])); f(); o.pop(); } : k === 'tube' ? (p, r) => { if (typeof r === 'number') tubes.push({r, p: p.map(q => q.map((v, i) => v + o.at(-1)[i]))}); } : k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; }});
  wall.draw(g, {with: {form: 'plain'}, move: (_, f) => f()});
  const pipes = tubes.filter(t => t.r === .0055), cables = tubes.filter(t => t.r === .0070); assert.equal(pipes.length, 4); assert.ok(cables.length >= 6, `${cables.length} cables`); let met = 0;
  const cross = (a, b, c, d) => { const D = (b[1] - a[1]) * (d[2] - c[2]) - (b[2] - a[2]) * (d[1] - c[1]); if (Math.abs(D) < 1e-12) return null; const s = ((c[1] - a[1]) * (d[2] - c[2]) - (c[2] - a[2]) * (d[1] - c[1])) / D, t = ((c[1] - a[1]) * (b[2] - a[2]) - (c[2] - a[2]) * (b[1] - a[1])) / D; return s < 0 || s > 1 || t < 0 || t > 1 ? null : a[0] + (b[0] - a[0]) * s - c[0] - (d[0] - c[0]) * t; };
  for (const P of pipes) { const gaps = cables.flatMap(C => P.p.slice(1).flatMap((b, i) => C.p.slice(1).map((d, j) => cross(P.p[i], b, C.p[j], d)).filter(v => v !== null))); met = Math.max(met, gaps.length); assert.ok(gaps.every(v => v > .0124) || gaps.every(v => v < -.0124), gaps.map(v => v.toFixed(4)).join()); }
  assert.ok(met >= 5, `${met} crossings looked at`);
});
test('the clinometer follows the record of how she lay, starboard first and port at the end', () => {
  assert.deepEqual(drive(level).log, RING); assert.ok(read(RING, 375) < -3, 'to starboard after the blow'); assert.ok(read(RING, 9000) > 0, 'to port at the end');
});
test('clocks: 23:40 at the blow, 02:15:30 when the masters drown, hour hand 12 to 1', () => {
  near(STRUCK, 11.6667, 1e-3, 'drawn at'); near((STRUCK - 12) * 60 + STOPPED / 60, 135.5, .01, 'minutes after midnight');
  for (const d of [clock, master]) { near(read(drive(d).log, 1e6), STOPPED / 3600, 1e-4, 'turns of the minute hand'); near(d.works.at(12, {drive: 'main'}).hour, 2 * Math.PI, 1e-6, 'radians of the hour hand in twelve turns'); }
});
test('the word in the window of the submarine receiver goes with its lever', () => {
  const law = sub.works.links.find(l => l.name === 'link inside the case').law; assert.deepEqual(law[0], [0, 0]); near(law.at(-1)[1], 72, 1e-9, 'STARBD stands in the window');
});
test('the finger of the fog timer is lifted for seven seconds of two minutes', () => {
  const law = whistle.works.links[0].law, top = Math.max(...law.map(([, v]) => v)), up = law.filter(([, v]) => v === top); near((up.at(-1)[0] - up[0][0]) / 360 * drive(whistle, 'fog').secs, 7, 1.1, 'seconds'); assert.equal(law[0][1], law.at(-1)[1]);
});
test('raised, the cups of a telephone come to the ears of who speaks into it', () => {
  const a = RAISED * Math.PI / 180, hang = -.1945 - EAR.z, x = EAR.x - hang * Math.sin(a), z = EAR.z + hang * Math.cos(a), mouth = [.085, .010]; near(mouth[0] - x, -.107, .02, 'cups before the face of the case by'); assert.ok(z > mouth[1] + .03, 'over the mouth'); near(2 * (.1255 - .0475), .156, .002, 'between the cups');
});
test('cables of the telephone wall end where the bridge brings them up', () => {
  for (const [n, y] of Object.entries(places.PHONES)) { const j = wall.joints[n === 'engine-room' ? 'engine-room' : n]; assert.ok(j, n); near(j[1] - .12, y, .001, `${n}, athwart`); near(j[2], places.PHONE_FOOT, .003, `${n}, height`); }
  const [x, y, z] = places.JUNCTION, c = wall.joints.current; near(c[0], x - places.AFTER, .001, 'current, off the wall'); near(c[1] - .12, y, .001, 'current, athwart'); assert.ok(c[2] < 1 && z > 0);
});
test('all fourteen draw, near and far, within their budgets, and name a joint for every cable', async () => {
  SETTINGS.mesh = true; const names = ['telephone', 'telephone-wall', 'telephone-pillar', 'helm-indicator', 'submarine', 'door-switch', 'whistle', 'master-clock', 'clock', 'clinometer', 'barometer', 'morse-key', 'lights-board', 'course-board'].map(n => 'bridge-' + n), props = await loadProps({only: names});
  for (const n of names) {
    const e = props.found.get(n); assert.ok(e && !e.error, `${n}: ${e?.error?.stack}`); if (e.def.works) assert.ok(worksOf(e.def, {}), n);
    for (const [form, most] of [['plain', e.def.budget], ['far', e.def.forms.far.budget]]) { const m = props.make(new Ship(), n, {with: {form}}); assert.ok(!m.error, `${n} ${form}: ${m.error?.stack}`); const tris = m.tris; assert.ok(tris > 50 && tris <= most, `${n} ${form}: ${tris} of ${most}`); }
    if (!['bridge-clinometer', 'bridge-barometer'].includes(n)) assert.ok(Object.keys(e.def.joints ?? {}).length, `${n} has no joint`);
  }
});
