// The bridge as a whole: everything by which she was conned stands once, clear of the rest, and every
// cable and pipe ends at the joint of the instrument it serves. Places: fresh/ship/bridge/places.mjs;
// runs: fresh/crew/tools/runs-bridge-gear.mjs, applied here in memory to the lists as they are.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../fresh/ship/photo-places.mjs';
import * as P from '../fresh/ship/bridge/places.mjs';
import {bridgeGear} from '../fresh/crew/tools/runs-bridge-gear.mjs';
import {lining, STOP, shown, WIRES, PIPES, NEW} from '../fresh/ship/trades/bridge-gear.mjs';
import {A, B, PLACE, SHAFT, TURNS, WHEEL} from '../fresh/ship/bridge/steer.mjs';
import {bodies, gap, looked} from '../fresh/crew/tools/steel-cross.mjs';
import {deckZ, plan} from '../fresh/ship/plan.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import * as OPEN from '../fresh/ship/bridge/open.mjs';
import {STROKE} from '../fresh/ship/steering/numbers.mjs';

const lists = () => ['bridge', 'bridge-doors', 'electrical'].flatMap(n => { const j = JSON.parse(readFileSync(new URL(`../fresh/crew/runs/${n}.json`, import.meta.url), 'utf8')); return Array.isArray(j) ? j : j.entries; });
const net = lists(); bridgeGear(net); const by = new Map(net.map(e => [e.id, e])), far = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));
const defs = new Map(); for (const [n] of P.PLACES) if (!defs.has(n)) defs.set(n, (await import(`../fresh/ship/props/${n}.mjs`)).default);
const world = ([, o, t], [x, y, z]) => [o[0] + x * Math.cos(t) - y * Math.sin(t), o[1] + x * Math.sin(t) + y * Math.cos(t), o[2] + z];

// Which run ends at which joint; the last column picks one of several of a kind.
const ENDS = [
  ['bridge-telemotor', {a: 'signal/telemotor-pipe/a', b: 'signal/telemotor-pipe/b'}],
  ['bridge-telephone-wall', {forecastle: 'signal/phone/forecastle', nest: 'signal/phone/nest', poop: 'signal/phone/poop', 'engine-room': 'signal/phone/engine-room', current: 'signal/phone/battery'}],
  ['bridge-telephone-pillar', {cable: 'signal/phone/poop'}, w => w.says === 'POOP'], ['bridge-telephone-pillar', {cable: 'signal/phone/forecastle'}, w => w.says === 'FORECASTLE'], ['bridge-telephone', {hood: 'signal/phone/nest'}],
  ['bridge-helm-indicator', {cable: 'signal/helm-indicator'}], ['bridge-submarine', {port: 'signal/submarine/port', starboard: 'signal/submarine/starboard'}],
  ['bridge-door-switch', {cable: 'signal/doors/cable/switch'}], ['bridge-course-board', {cable: 'el/bridge/cable/course-board'}], ['bridge-clock', {cable: 'signal/clock/wheelhouse'}],
  ['bridge-whistle', {'whistle-1': 'signal/whistle/1', 'whistle-2': 'signal/whistle/2', supply: 'el/bridge/cable/whistle-switch'}], ['bridge-lights-board', {supply: 'el/bridge/cable/navigation-lights'}],
  ['bridge-binnacle', {cable: 'el/bridge/cable/binnacle-bridge'}, w => w.where === 'bridge'], ['bridge-binnacle', {cable: 'el/bridge/cable/binnacle-wheelhouse'}, w => w.where === 'wheelhouse'],
  ['bridge-master-clock', {cable: 'signal/clock/wheelhouse'}, (w, at) => at[1] === P.MASTERS[0]], ['bridge-master-clock', {cable: 'signal/clock/second-master'}, (w, at) => at[1] === P.MASTERS[1]],
  ['bridge-fuse-box', {in: 'el/feeder/cable/bridge', em: 'el/em/cable/bridge', doors: 'signal/doors/cable/bridge', switch: 'signal/doors/cable/switch', 'binnacle-wheelhouse': 'el/bridge/cable/binnacle-wheelhouse', 'binnacle-bridge': 'el/bridge/cable/binnacle-bridge', 'navigation-lights': 'el/bridge/cable/navigation-lights', 'bridge-phones': 'el/bridge/cable/bridge-phones', whistle: 'el/bridge/cable/whistle-switch', course: 'el/bridge/cable/course-board'}],
  ['bridge-phone-battery', {supply: 'el/bridge/cable/bridge-phones', phones: 'signal/phone/battery'}],
  ['bridge-morse-key', {cable: 'signal/morse-lead/port'}, (w, at) => at[1] > 0], ['bridge-morse-key', {cable: 'signal/morse-lead/starboard'}, (w, at) => at[1] < 0],
];
for (const [name, ends, pick = () => true] of ENDS) test(`${name}: ${Object.values(ends).join(', ')} end at its joints`, () => {
  const set = P.PLACES.filter(([n, at, , w]) => n === name && pick(w, at)); assert.equal(set.length, 1, `${set.length} of them`);
  const J = defs.get(name).joints, joints = typeof J === 'function' ? J(set[0][3]) : J;
  for (const [k, id] of Object.entries(ends)) {
    assert.ok(joints[k], `no joint ${k}, only ${Object.keys(joints)}`); assert.ok(by.has(id), `no run ${id}`);
    const j = world(set[0], joints[k]), path = by.get(id).path, off = Math.min(far(path[0], j), far(path.at(-1), j)); assert.ok(off < .035, `${id} ends ${(off * 1000).toFixed(0)} mm from ${k}: ${j.map(v => v.toFixed(3))}`);
  }
});
test('the five leads of the lights leave their board side by side, round its joint', () => {
  const b = P.PLACES.find(p => p[0] === 'bridge-lights-board'), j = world(b, defs.get('bridge-lights-board').joints.lights), tops = ['el/masthead-light', 'signal/morse/port', 'signal/morse/starboard', 'el/side-light/port', 'el/side-light/starboard'].map(id => by.get(id).path[0]);
  assert.ok(far([0, 1, 2].map(k => tops.reduce((s, p) => s + p[k] / 5, 0)), j) < .02); for (const [i, p] of tops.entries()) for (const q of tops.slice(i + 1)) assert.ok(far(p, q) > .025, 'two leads lie in each other');
});
test('the loop of the telephones leaves the side of the fuse box', () => {
  const at = (n, j) => world(P.PLACES.find(p => p[0] === n), defs.get(n).joints[j]); assert.ok(far(at('bridge-fuse-box', 'phones'), at('bridge-telephone-wall', 'switch-box')) < .003);
});
test('columns stand on their floor and keep clear of one another', () => {
  const floor = P.PLACES.filter(([n]) => /telegraph|binnacle|pillar|dock-wheel|telemotor/.test(n));
  for (const [i, a] of floor.entries()) for (const b of floor.slice(i + 1)) assert.ok(far(a[1], b[1]) > .7, `${a[0]} and ${b[0]} at ${far(a[1], b[1]).toFixed(2)}`);
  for (const [n, o] of floor) if (o[0] > 190 && o[0] < 203) assert.ok(Math.abs(o[2] - deckZ('boat', o[0])) < .06, n);
  const wheel = plan.moorings.bridge.fittings.find(f => f[0] === 'wheel'); assert.ok(far(P.PLACES.find(p => p[0] === 'bridge-dock-wheel')[1].slice(0, 2), wheel.slice(1, 3)) < .01, 'docking wheel over the spindle of the box below');
});
const works = n => { const w = defs.get(n).works; return typeof w === 'function' ? w({}) : w; };
test('the wheels: three feet six and three feet nine, and over all their turns the ram goes its whole stroke', () => {
  assert.ok(Math.abs(WHEEL.inside * 2 - 3.5 * .3048) < .001 && Math.abs(WHEEL.outside * 2 - 3.75 * .3048) < .001);
  const W = works('bridge-telemotor'), a = W.at(-TURNS / 2), b = W.at(TURNS / 2); assert.ok(Math.abs(Math.abs(b.rack - a.rack) - STROKE) < 1e-6);
});
test('outside wheel and docking wheel turn what they are joined to, one to one', () => {
  for (const [n, a, b] of [['bridge-wheel', 'outer', 'long'], ['bridge-dock-wheel', 'wheel', 'spindle']]) { const p = works(n).at(1); assert.ok(Math.abs(Math.abs(p[a] / p[b]) - 1) < 1e-9, n); }
});
// The owner saw a casing over the shaft on the planks, where cBridge.jpg has none (25 December).
test('nothing stands on the planks between the outside wheel and the door of the wheelhouse but the grating', () => {
  const on = [], free = (x, y, h) => x > P.FORE_OUT + .02 && x < PLACE.outside + .08 && Math.abs(y) < 3 && h > .002 && h < .25;
  for (const q of P.PLACES) { const d = defs.get(q[0]); if (q[1][0] < 195 || q[1][0] > 203) continue;
    const s = new Ship(); s.part({id: 'x', name: 'x', parent: 'ship', material: 'white', evidence: 'x', status: 'inferred'}, g => d.draw(g, {with: {...d.options, ...q[3]}, works: {teeth() {}, thread() {}}, move: (_, f) => f(), sheet: () => ({mat: 'white', uv: (a, b) => [a, b]})}));
    for (let i = 0; i < s.pos.length; i += 3) { const v = world(q, [s.pos[i], s.pos[i + 1], s.pos[i + 2]]); if (free(v[0], v[1], v[2] - P.z(v[0]))) { on.push(q[0]); break; } } }
  assert.deepEqual(on, []);
  for (const e of net) for (const p of e.path ?? []) assert.ok(!free(p[0], p[1], p[2] - P.z(p[0])), `${e.id} lies on the planks`);
  assert.ok(OPEN.GIRDERS.every(y => Math.abs(y) > P.GRATINGS.outside[1].wide / 2 + .2), 'the pillars stand beside the way'); // one of them is in the photograph
  const [x, g] = P.GRATINGS.outside, gap = PLACE.outside - (x + g.long / 2); assert.ok(gap > .1 && gap < .25, `the grating begins ${gap.toFixed(2)} abaft the wheel`);
});
test('the shaft between the wheels passes under every beam and clear of every run', () => {
  const at = ([x, y, h]) => [PLACE.inside - x, -y, P.z(PLACE.inside) + h], legs = [[A.foot, B.foot, SHAFT], [A.foot, [A.foot[0], 0, A.foot[2] + .18], .024], [B.foot, [B.foot[0], 0, B.foot[2] + .16], .024]].map(([a, b, r]) => [at(a), at(b), r]);
  const ends = legs.slice(1).map(l => l[0]); let near = 9, passed = 0;
  for (const m of looked()) for (const b of bodies(m)) for (const [p, q, r] of legs) { if (b.lo[0] > 201 || b.hi[0] < 195.5) continue; const o = gap(p, q, b).off - r; near = Math.min(near, o); if (o < .02) passed++; assert.ok(o > .003, `${m.id}: ${(o * 1000).toFixed(1)} mm`); }
  assert.ok(near < .02 && passed >= 5, `the hangers reach the flanges of five beams: ${near} ${passed}`);
  const every = ['bridge', 'bridge-doors', 'electrical', 'electrical-cabins', 'decks-pipes'].flatMap(n => { const j = JSON.parse(readFileSync(new URL(`../fresh/crew/runs/${n}.json`, import.meta.url), 'utf8')); return Array.isArray(j) ? j : j.entries; }), mine = new Set(net.map(e => e.id));
  for (const e of [...net, ...every.filter(e => !mine.has(e.id))]) { const w = (Array.isArray(e.size) ? Math.max(...e.size) : e.size ?? 0) / 2, L = e.path ?? [];
    for (let i = 1; i < L.length; i++) for (const [p, q, r] of [...legs, ...ends.map(o => [o, [o[0] + .001, o[1], o[2]], .046])]) { const o = gap(L[i - 1], L[i], {a: p, b: q, r: 0}).off - r - w; assert.ok(o > .003, `${e.id}: ${(o * 1000).toFixed(1)} mm`); } }
});
test('the lining leaves every opening free', () => {
  const s = new Ship(), ops = [{a: 1, b: 1.8, lo: 0, hi: 2.02}, {a: 2.4, b: 3, lo: .96, hi: 2.09}]; s.part({id: 'x', name: 'x', parent: 'ship', material: 'white', evidence: 'x', status: 'inferred'}, g => lining(g, 4, 2.46, ops));
  // The boards look into the room: wound the other way they came out black (first draft, 25 December).
  let into = 0, away = 0; for (let i = 0; i < s.idx.length; i += 3) { const q = [0, 1, 2].map(k => [0, 1, 2].map(j => s.pos[s.idx[i + k] * 3 + j])), u = q[1].map((v, k) => v - q[0][k]), w = q[2].map((v, k) => v - q[0][k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], c = n[1] / Math.hypot(...n); if (c > .7) into++; if (c < -.75 && q[0][1] > .004) away++; } // backs of the trim lie on the wall, y 0; bevels stand at 45 degrees
  assert.ok(into > 60 && away === 0, `${into} faces look into the room, ${away} into the wall`);
  assert.ok(s.idx.length > 600); for (let i = 0; i < s.idx.length; i += 3) { const c = [0, 1, 2].map(k => [0, 1, 2].reduce((t, j) => t + s.pos[s.idx[i + j] * 3 + k] / 3, 0)); for (const o of ops) { const e = (o.lo ? 0 : STOP) + .002; /* round a door the casing laps over the frame */ assert.ok(!(c[0] > o.a + e && c[0] < o.b - e && c[2] > o.lo + .03 && c[2] < o.hi - e), `a face in the opening at ${c}`); } }
});
test('boards of the open bridge look down from the ceiling, and its front wall looks aft', () => {
  const turned = (draw, k, sign, where) => { const s = new Ship(); s.part({id: 'x', name: 'x', parent: 'ship', material: 'white', evidence: 'x', status: 'inferred'}, draw); let yes = 0, no = 0;
    for (let i = 0; i < s.idx.length; i += 3) { const q = [0, 1, 2].map(j => [0, 1, 2].map(m => s.pos[s.idx[i + j] * 3 + m])), u = q[1].map((v, m) => v - q[0][m]), w = q[2].map((v, m) => v - q[0][m]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], c = n[k] / Math.hypot(...n) * sign; if (!where(q)) continue; if (c > .75) yes++; if (c < -.75) no++; } return [yes, no]; };
  const [down, up] = turned(OPEN.ceiling, 2, -1, q => q.every(p => p[2] > P.z(p[0]) + P.ROOF - .013) && !OPEN.BEAMS.some(x => q.every(p => Math.abs(p[0] - x) < .051)) && !OPEN.GIRDERS.some(y => q.every(p => Math.abs(p[1] - y) < .056))); assert.ok(down > 120 && up === 0, `${down} down, ${up} up`); // the beams' own tops are let into the boards and look up, unseen
  const [aft, fore] = turned(OPEN.front, 0, -1, q => q.every(p => p[0] < OPEN.INNER - .003) && !OPEN.GIRDERS.some(y => q.every(p => Math.abs(p[1] - y) < .06))); /* the stout posts under the girders stand on the thin ones: their backs are unseen */ assert.ok(aft > 100 && fore === 0, `${aft} aft, ${fore} forward`);
});
test('the made bridge is the standard, FRESH_BRIDGE=old draws none of it, and it knows its runs', async () => {
  assert.equal(NEW, process.env.FRESH_BRIDGE !== 'old'); if (!NEW) { const s = new Ship(), n = s.parts.length; (await import('../fresh/ship/trades/bridge-gear.mjs')).default(s); assert.equal(s.parts.length, n); }
  for (const id of [...WIRES, ...PIPES]) assert.ok(by.has(id), id); assert.equal(typeof shown, 'function');
});
