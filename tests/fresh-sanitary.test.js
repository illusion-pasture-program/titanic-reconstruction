// Every basin, bath, closet, sink and shower is a made object, stands on the floor with its back to a real
// wall, and its pipes end in its own taps and trap (walk-2: 57 to 60, 76, 77, 85).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Ship} from '../fresh/ship/core.mjs';
import {listOf} from '../fresh/ship/networks.mjs';
import {kinds, sideWindowOf, survey, windowOf} from '../fresh/ship/cabins.mjs';
import {roomOf} from '../fresh/ship/plan.mjs';
import {leaves, stopped, stops} from '../fresh/crew/tools/leaves.mjs';
import {answers as third} from '../fresh/ship/trades/cabin-third-rule.mjs';
import {added, all, classOf, doorsOf, floorAt, jointsAt, sanitary, site, toWall, wet} from '../fresh/ship/sanitary.mjs';
import {RAIL, SKIRT, SMALL} from '../fresh/ship/rooms/restaurant-lib.mjs';
import {CABINS as FIRST} from '../fresh/ship/trades/cabin-first-rule.mjs';
import {CABINS as SECOND} from '../fresh/ship/trades/cabin-second-rule.mjs';
import {bathing, officerWindows} from '../fresh/ship/trades/deck-windows.mjs';
import plumbing, {inOrder, pipesIn, through} from '../fresh/ship/trades/plumbing.mjs';

const T = all().map(i => ({i, t: site(i, i.d)})), KEY = {'fresh/cold': 'fc', 'fresh/hot': 'fh', 'salt/cold': 'sc', 'salt/hot': 'sh'}, off = (p, q) => Math.hypot(...p.map((v, k) => v - q[k]));
const THROUGH = 116; // 26 December 2026; 189 before the second laying
const NAMES = [...new Set(T.map(o => o.t?.prop))], prop = async n => (await import(`../fresh/ship/props/${n}.mjs`)).default;

test('each of them has its place and is an object of the store, never a symbol stretched to size', async () => {
  assert.ok(T.length > 600, String(T.length)); assert.deepEqual(T.filter(o => !o.t).map(o => o.i.id), []);
  for (const n of NAMES) { const p = await prop(n); assert.equal(p.name, n); }
  for (const f of ['furnish.mjs', 'rooms/restaurant-suites.mjs', 'rooms/baths-turkish.mjs']) assert.match(readFileSync(new URL('../fresh/ship/' + f, import.meta.url), 'utf8'), /sanitary\(/, f + ' sets down its own');
});

test('what hangs on a wall touches its face, .02 clear of it at most', () => {
  const bad = []; for (const {i, t} of T) { if (/^(bath-|galley-sink)/.test(t.prop)) continue; const c = Math.cos(t.turn), s = Math.sin(t.turn), p = [t.at[0] + c * .3, t.at[1] + s * .3], w = toWall(t.R, p, [-c, -s]) - .3; if (Math.abs(w) > .02 && w < .45) bad.push(`${i.id} ${w.toFixed(3)}`); }
  assert.deepEqual(bad, []);
});

test('a bath is carried by feet that touch the floor, and has an outlet, four taps and a waste to lift', async () => {
  for (const n of ['bath-first', 'bath-first-m', 'bath-plain', 'bath-plain-m']) {
    const p = await prop(n), s = new Ship(); s.part({id: 'x', parent: null, material: p.material, evidence: 'test', status: 'inferred'}, g => p.draw(g, {with: {...p.options}, face() {}, move: (_, f) => f()}));
    // Under each quarter of the bath something stands on the floor: its foot.
    const low = {}; for (let i = 0; i < s.pos.length; i += 3) { const [x, y, z] = s.pos.slice(i, i + 3); if (x < 0 || x > 1.7 || Math.abs(y) > .37 || z < -.01) continue; const k = (x > .85) + '' + (y > 0); low[k] = Math.min(low[k] ?? 9, z); }
    assert.equal(Object.keys(low).length, 4); for (const z of Object.values(low)) assert.ok(z < .003, `${n}: a foot ends at ${z}`);
    assert.deepEqual(Object.keys(p.joints).sort(), ['fc', 'fh', 'sc', 'sh', 'waste']); assert.ok(Object.keys(p.moving).length >= 5, n);
  }
});

// The bath of the port recess on F stood .06 inside the swing of its own door (a whole ship built on 26 December 2026).
test('no bath stands so that the leaf of a door of its room strikes it within 36 degrees, hung on either edge', () => {
  const bad = []; let n = 0;
  for (const {i, t} of T) { if (i.kind !== 'bath') continue; n++; const long = t.with?.long ?? 1.7, c = Math.cos(t.turn), s = Math.sin(t.turn), rim = [];
    for (let u = -.09; u <= long; u += .05) rim.push([u, -.43], [u, .43]); for (let v = -.43; v <= .431; v += .04) rim.push([-.09, v], [long, v]);
    for (const o of doorsOf(t.R)) for (const h of [1, -1]) { const H = o.m.map((m, k) => m + o.e[k] * o.half * h), [ex, ey] = o.e.map(e => -e * h);
      if (rim.some(([u, v]) => { const x = t.at[0] + u * c - v * s - H[0], y = t.at[1] + u * s + v * c - H[1], r = Math.hypot(x, y); return r > .2 && r < o.half * 2 - .06 && Math.abs(Math.atan2(ex * y - ey * x, ex * x + ey * y)) < .63; })) bad.push(i.id); } }
  assert.deepEqual(bad, []); assert.ok(n > 130, String(n));
});

test('a pipe laid to a fitting ends in its tap, and its waste begins in its trap', () => {
  const F = listOf('plumbing-fresh'), W = listOf('plumbing-waste'), bad = []; let taps = 0, traps = 0; const rooms = new Set();
  for (const {i, t} of T) { if (!wet(i)) continue; const J = jointsAt(t, i);
    for (const [s, k] of Object.entries(KEY)) { const e = F.get(`${s}/to/${i.id}`); if (!e?.tap || !J[k]) continue; taps++; rooms.add(t.R.id); if (off(e.path.at(-1), J[k]) > .012) bad.push(`${e.id} ${off(e.path.at(-1), J[k]).toFixed(3)}`); }
    const w = W.get(`waste/${i.id.replaceAll('/', '.')}`) ?? W.get('waste/tap/' + i.id); if (w?.laid === 'sanitary') { traps++; if (Math.hypot(w.path[0][0] - J.waste[0], w.path[0][1] - J.waste[1]) > .012) bad.push(w.id); } }
  // No fewer than on 26 December 2026: 973 taps of 1160 and 495 traps of 583, in 405 rooms. In the other rooms a beam, a
  // riser, a duct or a doorway is in the way still: those pipes end near the symbol of the plan.
  assert.deepEqual(bad, []); assert.ok(rooms.size >= 405, `${rooms.size} rooms`); assert.ok(taps >= 973, `${taps} taps`); assert.ok(traps >= 495, `${traps} traps`);
});

// A pipe that was cut back to nothing gave the C gentlemen's lavatory a broken face, which stops the build of a whole ship.
test('every pipe drawn in a room has a length, and the parts of the pipes have sound faces', () => {
  for (const o of pipesIn()) for (const r of o.runs) assert.ok(r.line.some(p => off(p, r.line[0]) > .003), `${o.R.id} ${r.id}`);
  const s = new Ship(), bad = new Set(); for (const d of new Set(T.map(o => o.t.R.d))) s.part({id: 'deck/' + d, parent: null, material: 'store/porcelain', evidence: 'test', status: 'inferred'}, g => g.box([0, 0, 0], [1, 1, 1]));
  const part = s.part.bind(s); s.part = (p, draw) => p.id.startsWith('plumbing/fitting/') ? null : part(p, draw); plumbing(s); // the pipes only, not the things of the store
  assert.ok(s.pos.length > 1e5); for (let i = 0; i < s.nrm.length; i += 3) { const l = Math.hypot(...s.nrm.slice(i, i + 3)); if (!(l > .9 && l < 1.1)) bad.add(s.parts[s.vpart[i / 3]].id); } // as ship/rules.mjs asks of a whole ship
  assert.deepEqual([...bad], []);
});

// An upright pipe goes into the corner or behind the casing, not through the ware (the owner's rule of the second round).
test('upright pipes of the lists do not go through a fitting: those left are counted, and may only grow fewer', () => {
  const others = new Set([...FIRST, ...SECOND, ...Object.keys(third())]), P = ['plumbing-fresh', 'plumbing-waste'].flatMap(n => [...listOf(n)]).filter(([, e]) => e.path), l = [];
  for (const {i, t} of T) if (!others.has(t.R.id)) for (const [id, e] of P) if (e.path.some(p => Math.abs(p[0] - t.at[0]) < 2.5 && Math.abs(p[1] - t.at[1]) < 2.5) && !id.endsWith('/to/' + i.id) && through(t, i.kind, floorAt(t, i), e.path)) l.push(`${i.id} <- ${id}`);
  assert.ok(l.length <= THROUGH, `${l.length}:\n${l.join('\n')}`);
});

test('a pipe is shown only if it ends in a tap, a wall or another pipe: one left over is not, one too long is cut', () => {
  const R = {ring: [[0, 0], [4, 0], [4, 3], [0, 3]], floor: () => 0}, pipe = (id, line, more = {}) => ({id, d: .034, line, a: false, b: false, tap: false, ...more}), ids = S => inOrder(R, S).map(r => r.id);
  const main = () => pipe('main', [[0, .16, .15], [3, .16, .15]], {a: true}), tap = () => pipe('tap', [[2, .16, .15], [2, .05, .6]], {tap: true});
  assert.deepEqual(ids([main()]), []); const both = inOrder(R, [main(), tap()]); assert.deepEqual(both.map(r => r.id), ['main', 'tap']); assert.deepEqual(both[0].line.at(-1), [2, .16, .15]);
  assert.deepEqual(ids([tap()]), [], 'it comes from nowhere'); assert.deepEqual(ids([pipe('over the floor', [[0, 1.5, .15], [4, 1.5, .15]], {a: true, b: true})]), []);
});

test('no pipe in sight goes down through a slab, a pan or a bath', () => {
  const t = {at: [0, 0], turn: Math.PI / 2}, pipe = (x, y) => [[x, y, 2.4], [x, y, 0]]; assert.ok(through(t, 'wash', 0, pipe(0, .3))); assert.ok(!through(t, 'wash', 0, pipe(.45, .3))); assert.ok(!through(t, 'wash', 0, pipe(0, -.1)));
  const bad = []; for (const o of pipesIn()) for (const {i, t} of T) if (t?.R.id === o.R.id) for (const r of o.runs) if (!r.tap && through(t, i.kind, t.R.floor(i.x), r.line)) bad.push(`${r.id} through ${i.id}`);
  assert.deepEqual(bad, []);
});

test('a stand before a panelled wall rests on its rail, so that the rail does not show through its back (60)', () => {
  const {i} = T.find(o => o.t?.prop === 'washstand-first'), put = out => { let p; sanitary({put: (n, x, y) => { p = [x, y]; }}, i, 0, i.d, out); return p; }, [a, b] = [put(0), put(.036)];
  assert.ok(Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) - .036) < 1e-9); const t = site(i, i.d); assert.ok((b[0] - a[0]) * Math.cos(t.turn) + (b[1] - a[1]) * Math.sin(t.turn) > 0);
  const deep = Math.max(...RAIL.map(p => p[0]), ...SKIRT.map(p => p[0]), ...SMALL.map(p => p[1])); assert.ok(deep <= Math.max(...RAIL.map(p => p[0])), 'nothing of the wall stands out farther than the rail');
});

test('the class has its own ware: the first class and the captain one closet, all others the pan of the wreck', () => {
  for (const {i, t} of T) if (i.kind === 'wc') assert.equal(t.prop, classOf(i.id, t.room) === 'first' || /captain/.test(t.room) ? 'wc-first' : 'wc-pacific', i.id);
});

test('what the plan leaves out stands inside its room', () => { for (const i of added()) { assert.ok(roomOf(i.parent)); assert.ok(site(i, i.d).short > -.06, i.id); } });

// The ordinary cabins are furnished by makers of their own, who keep the stand clear of the door by their own rule.
test('no bath goes into the wall at its foot, and no fitting stands before a doorway', () => {
  const others = new Set([...FIRST, ...SECOND]); assert.deepEqual(T.filter(o => o.t.short < -.001).map(o => o.i.id), []);
  assert.deepEqual(T.filter(o => o.t.door > 0 && !others.has(o.t.R.id)).map(o => `${o.i.id} ${o.t.door.toFixed(2)}`), []);
});

test('a window of the officers’ house that looks out of a closet or a bathroom has obscured glass', () => {
  assert.deepEqual(officerWindows().filter(bathing).map(w => w.x.toFixed(2)).sort(), ['172.97', '174.87', '183.46']);
});

test('so have the bathrooms on A and the lavatory on B, and no other cabin window', () => {
  const l = []; for (const d of ['A', 'B']) for (const h of survey(d).holes) if (h.o.type === 'window' && windowOf(h) === 'cabins/window-obscured' && !h.sides.some(t => t.own) && Math.abs(h.p[1]) < 13.5 /* in the ship's side another kind stands */) l.push(`${d} ${((h.p[0] + h.q[0]) / 2).toFixed(1)} ${((h.p[1] + h.q[1]) / 2).toFixed(1)}`);
  assert.deepEqual(l.sort(), ['A 94.0 -9.8', 'A 94.0 9.8', 'B 43.5 -6.1']);
});

test('in the ship’s side on B only the two etched windows of the restaurant scullery are obscured', () => {
  const l = survey('B').holes.filter(h => h.o.type === 'window' && Math.abs(h.p[1]) > 13.5 && sideWindowOf(h) === 'cabins/window-side-obscured').map(h => `${((h.p[0] + h.q[0]) / 2).toFixed(1)} ${h.p[1].toFixed(1)}`);
  assert.deepEqual(l.sort(), ['80.4 13.8', '82.1 13.8']);
});

// Until 26 December 2026 22 pipes at eight doors stood in the way of the leaf.
test('no pipe drawn at a fitting stops the leaf of a door before 69 degrees, as the door is hung', async () => {
  assert.ok(leaves().length > 1900, String(leaves().length));
  const f = leaves().find(f => f.long > .6), on = (a, d) => [0, 1].map(k => f.hinge[k] + d * (f.e[k] * Math.cos(a) + f.n[k] * Math.sin(a))), up = a => [[...on(a, .5), f.z], [...on(a, .5), f.z + 1]];
  assert.ok(stops(up(.6), .02).some(s => s.leaf === f)); assert.ok(!stops(up(-.6), .02).some(s => s.leaf === f)); // on the side it opens to, not on the other
  assert.deepEqual((await stopped()).map(s => `${s.id} at the door ${s.leaf.d} ${s.leaf.at.join()}`), []);
});

test('no daylight comes in between the frame of a cabin window and its border', () => {
  const S = new Ship(); kinds(S); const K = S.kinds; let n = 0;
  for (const p of K.parts.filter(q => /^kind\/cabins\/window/.test(q.id))) {
    const V = []; for (let i = p.from; i < p.to; i++) V.push(K.pos.slice(K.idx[i] * 3, K.idx[i] * 3 + 3)); const h = /wide/.test(p.id) ? .75 : .4; n++;
    const frame = Math.max(...V.filter(v => Math.abs(Math.abs(v[0]) - h + .055) < .003).map(v => Math.abs(v[1]))), border = Math.min(...V.filter(v => Math.abs(v[0]) > h + .03).map(v => Math.abs(v[1])));
    assert.ok(frame >= border, `${p.id}: frame to ${frame}, border from ${border}`);
  }
  assert.equal(n, 5);
});
