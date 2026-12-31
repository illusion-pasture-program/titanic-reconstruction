// The owner's walk of 26 December through the machinery: notes 101 to 125, each
// held by a rule for the whole ship and not for the one place he stood at.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship, MATERIALS} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {SITES, ROOM, toDoor} from '../fresh/ship/rooms/machinery-doors.mjs';
import {plan} from '../fresh/ship/plan.mjs';
import {slots} from '../fresh/crew/tools/floor-slots.mjs';
import {LOG} from '../fresh/ship/rooms/machinery-joints.mjs';
import {extents, uptakeOver} from '../fresh/ship/rooms/machinery-boilers.mjs';
import {topBar} from '../fresh/ship/rooms/machinery-stokehold.mjs';
import {PITS} from '../fresh/ship/rooms/machinery-ash.mjs';
import * as LIDS from '../fresh/ship/props/ash-ejector.mjs';
import {GALLERY, axis} from '../fresh/ship/rooms/machinery-electric.mjs';
import {lineOf, listOf} from '../fresh/ship/networks.mjs';
import {pieces} from '../fresh/kept.mjs';
import {meanUp} from '../fresh/turned.mjs';
import HOIST from '../fresh/ship/props/ash-hoist.mjs';
import {QUANTITIES, count, drums, reads, rpm} from '../fresh/ship/engine-state.mjs';

const hull = new Ship(); hull.kinds = new Ship(); await assemble(hull, {only: ['hull']});
const triangles = (s, want) => { const out = []; for (let i = 0; i < s.idx.length; i += 3) { const v = [0, 1, 2].map(k => s.idx[i + k]), id = s.parts[s.vpart[v[0]]].id; if (want(id)) out.push({id, T: v.map(q => s.pos.slice(q * 3, q * 3 + 3))}); } return out; };
const plates = triangles(hull, id => id === 'hull/bulkheads');

LOG.on = true; const ship = new Ship(); ship.kinds = new Ship(); await assemble(ship, {only: ['machinery']}); LOG.on = false; const log = LOG.list.slice();
const placed = re => ship.placed.filter(p => re.test(p.kind)), worksOf = id => ship.kinds.parts.find(p => p.id === `kind/${id}`)?.works;
const nearLine = (p, l) => { let m = 9; for (let i = 1; i < l.length; i++) { const a = l[i - 1], d = l[i].map((v, k) => v - a[k]), q = d.reduce((s, v) => s + v * v, 0) || 1, t = Math.max(0, Math.min(1, d.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / q)); m = Math.min(m, Math.hypot(...p.map((v, k) => v - a[k] - d[k] * t))); } return m; };
const fronts = plan.machinery.plant.fronts, ROOMS = [1, 2, 3, 4, 5, 6];

test('101: every steam pump works, or stands by for a reason that is written down', () => {
  assert.deepEqual([...new Set(placed(/^machinery\/(.*pump|refrigerator)$/).map(p => p.kind))], [], 'older pumps that cannot move');
  const all = placed(/^prop\/(duplex-pump|feed-pump|air-pump|circulating-pump|refrigerating-engine)/); assert.ok(all.length >= 35, `${all.length} pumps`);
  let still = 0; for (const p of all) { const w = worksOf(p.kind), d = w?.drives.main; assert.ok(d?.runs > 0, `${p.kind} has no speed`); if (d.day === 0) still++; }
  assert.ok(still > 0 && still < all.length * .2, `${still} of ${all.length} stand by`);
});
test('104: every gauge and counter of the machinery shows the state of the engines, and it moves', () => {
  assert.equal(placed(/^machinery\/(gauge|counter)$/).length, 0); const all = placed(/^prop\/engine-(gauge|counter)/), near = [];
  assert.ok(all.length > 60, `${all.length} gauges`); for (const p of all) { const w = worksOf(p.kind)?.spec, of = w?.gauge?.of; if (/counter/.test(p.kind)) { assert.ok(['port', 'starboard'].includes(w.counter.of)); continue; } assert.ok(QUANTITIES.includes(of), `${p.kind}: ${of}`); near.push(of); }
  for (const of of new Set(near)) { const v = [0, 1.3, 2.9, 4.1].map(clock => reads(of, {clock, phase: .3})); assert.ok(Math.max(...v) > Math.min(...v), `${of} stands still by day`); assert.ok(reads(of, {night: 9000}) !== reads(of, {night: -1}), `${of} does not notice the sinking`); }
  const by = count('port', {clock: 60}) - count('port', {clock: 0}); assert.ok(Math.abs(by - rpm(null)) < 1e-6); // one for each turn
  assert.equal(count('port', {night: 7000}), count('port', {night: 6000}), 'it counts while the engines stand'); assert.ok(count('port', {night: 30}) > count('port', {night: 0}));
  assert.deepEqual(drums(371059).map(Math.floor), [9, 5, 0, 1, 7, 3]);
});
test('104: a drum of a counter moves only while the one to its right goes from 9 to 0, and rests on a figure', () => {
  for (let n = 99980; n < 100020; n += .013) { const d = drums(n); for (let i = 1; i < 6; i++) if (Math.abs(d[i] - Math.round(d[i])) > 1e-6) assert.ok(d[i - 1] > 9 && Math.abs(d[i] % 1 - d[i - 1] % 1) < 1e-6, `${n}: ${d}`); }
  for (const s of ['port', 'starboard']) { const d = drums(count(s, {night: 7000})); for (const v of d) assert.ok(Math.abs(v - Math.round(v)) < 1e-6, `${s} stopped between two figures: ${d}`); }
});
test('104: every figure of a counter is lit as it stands in the slot', () => {
  const names = Object.keys(MATERIALS); let seen = 0;
  for (const p of pieces(ship.kinds)) { if (!p.to || !/^kind\/prop\/engine-counter/.test(ship.kinds.parts[ship.kinds.vpart[p.from]].id)) continue; const up = meanUp(ship.kinds, p); for (let i = p.from; i < p.to; i++) if (/gloss-white/.test(names[ship.kinds.vmat[i]]) && ship.kinds.vleaf[i]) { const u = Math.abs(up[i - p.from]); assert.ok(u < .4, `a figure is lit where it looks up or down by ${u}`); seen++; } }
  assert.ok(seen > 500, `${seen} corners`);
});
test('109, 110: the smokebox closes on the uptake over every firing end', () => {
  for (const f of fronts) { const o = uptakeOver(f); assert.ok(o, `no uptake over ${f.x}, ${f.y}`); const n = ROOMS.find(k => f.x > extents[k][0] && f.x < extents[k][1]), b = topBar(n === 1 ? 2.27 : 2.30, o); assert.ok(b[0] < o[0] && b[1] < o[1] && b[2] > o[2] && b[3] > o[3], `gap at ${f.x}, ${f.y}: bar ${b}, uptake ${o}`); }
});
test('111: no feed branch goes through an uptake or the top of a smokebox', () => {
  const runs = log.filter(l => /^machinery-br\d-fronts$/.test(l.part) && (l.what === 'course' || l.what === 'pipe') && l.r < .06 && Math.max(...l.at.map(p => p[2])) > 5.7); assert.ok(runs.length >= fronts.length * 2, `${runs.length} branches`);
  const boxes = fronts.map(f => { const n = ROOMS.find(k => f.x > extents[k][0] && f.x < extents[k][1]); return {f, c: Math.round(Math.cos(f.angle)), b: topBar(n === 1 ? 2.27 : 2.30, uptakeOver(f))}; });
  for (const l of runs) for (let i = 1; i < l.at.length; i++) for (let t = 0; t <= 1; t += .02) { const p = l.at[i].map((v, k) => l.at[i - 1][k] + (v - l.at[i - 1][k]) * t); if (p[2] < 5.66 || p[2] > 6.0) continue; for (const {f, c, b} of boxes) { const x = c * (p[0] - f.x), y = c * (p[1] - f.y); assert.ok(x < b[0] - l.r || x > b[2] + l.r || y < b[1] - l.r || y > b[3] + l.r, `branch at ${p.map(v => v.toFixed(2))}`); } }
});
test('111: the feed branches keep clear of the large feed mains and of the stringers', () => {
  const mains = ['port', 'stbd'].map(s => lineOf(`fresh/feed-main-${s}`)), stringers = ['p', 's'].map(s => listOf('hull').get(`steel/stringer/upper-${s}`)); let n = 0;
  for (const l of log.filter(l => /^machinery-br\d-(fronts|pipes)$/.test(l.part) && (l.what === 'course' || l.what === 'pipe') && (l.r === .055 || l.r === .035))) { n++; const X = l.at.map(p => p[0]), lo = Math.min(...X) - .5, hi = Math.max(...X) + .5, near = mains.map(({line, sec}) => ({r: sec.d / 2, bits: line.slice(1).map((p, i) => [line[i], p]).filter(([a, b]) => Math.max(a[0], b[0]) > lo && Math.min(a[0], b[0]) < hi)})); for (let i = 1; i < l.at.length; i++) for (let t = 0; t <= 1; t += .02) {
    const p = l.at[i].map((v, k) => l.at[i - 1][k] + (v - l.at[i - 1][k]) * t), P = `${l.part} at ${p.map(v => v.toFixed(2))}`; for (const m of near) for (const b of m.bits) assert.ok(nearLine(p, b) > m.r + l.r, P);
    if (Math.abs(p[2] - 6.1) < .05 + l.r) for (const s of stringers) { const w = nearLine([p[0], p[1], 6.1], s.path); assert.ok(w > s.size[0] / 2 + l.r, `${P}: in the stringer`); }
  } } assert.ok(n >= fronts.length * 4, `${n} halves`);
});
test('113: every holder has a pipe in it, and the feed lines are held all along', () => {
  const pipes = log.filter(l => l.what === 'course' || l.what === 'pipe'), held = log.filter(l => l.what === 'hanger'); assert.ok(held.length > 300);
  const bare = held.filter(h => !pipes.some(l => nearLine(h.at[0], l.at) < .02)); assert.deepEqual(bare.map(h => `${h.part} ${h.at[0].map(v => v.toFixed(2))}`), []);
  for (const n of ROOMS) { const x = {}; for (const h of held) if (h.part === `machinery-br${n}-pipes` && h.at[0][2] > 6 && h.at[0][2] < 6.7) (x[h.at[0][0] < (extents[n][0] + extents[n][1]) / 2 ? 'aft' : 'fore'] ??= []).push(h.at[0][1]); for (const l of Object.values(x)) { l.sort((a, b) => a - b); for (let i = 1; i < l.length; i++) assert.ok(l[i] - l[i - 1] < 4.9, `room ${n}: nothing holds the feed line from ${l[i - 1]} to ${l[i]}`); } }
});
test('115, 116: the steam pipe of each ash hoist ends on its valve, and the hoist on the wall', () => {
  const H = placed(/^prop\/ash-hoist/); assert.equal(H.length, 4);
  for (const h of H) for (const k of ['steam', 'exhaust']) { const j = HOIST.joints[k], at = [h.p[0] + j[0], h.p[1] + j[1], h.p[2] + j[2]], d = Math.min(...log.filter(l => l.what === 'pipe' || l.what === 'course').flatMap(l => [l.at[0], l.at.at(-1)]).map(p => Math.hypot(...p.map((v, i) => v - at[i])))); assert.ok(d < .01, `${k} of the hoist at ${h.p}: the next pipe ends ${d.toFixed(3)} away`); }
});
test('118: the lid of an ejector, thrown back, keeps clear of the plate behind it, all the way up', () => {
  assert.equal(placed(/^prop\/ash-ejector/).length, 10);
  // The ejector stands in a recess now: behind the lid is its back plate, .009 of angle bar on it.
  for (const p of PITS) {
    const s = new Ship(); s.part({id: 'lid', name: 'lid', parent: 'ship', material: 'machBed', evidence: 'test', status: 'inferred'}, g => LIDS.PARTS.lid(g, {with: {lean: p.lean, jut: p.jut, hand: p.f * p.q, lid: LIDS.OPEN}}));
    let back = 0; for (let i = 0; i < s.pos.length; i += 3) back = Math.max(back, -s.pos[i]); const plate = p.deep - p.back - .009; assert.ok(back > .3 && plate - back > .005, `${p.id}: the lid reaches ${back.toFixed(3)} back, the plate stands ${plate.toFixed(3)} behind`);
  }
});
test('123: the rails of the dynamo gallery run from ball to ball', () => {
  const p = ship.parts.findIndex(p => p.id === 'machinery-el-gallery'), V = []; for (let i = 0; i < ship.vpart.length; i++) if (ship.vpart[i] === p) V.push(ship.pos.slice(i * 3, i * 3 + 3));
  const G = GALLERY, e = .025; for (const q of [-1, 1]) for (const [x, v] of [[G.aft + e, G.far - e], [G.hole - e, G.far - e], [G.hole - e, G.in - e], [G.end - e, G.far - e]]) for (const h of [G.rail, G.rail / 2]) { const c = [x, axis(q) - q * v, G.z + h], ends = V.filter(p => Math.abs(Math.hypot(...p.map((k, i) => k - c[i])) - .013) < 1e-4); for (const k of [0, 1]) assert.ok(ends.filter(p => Math.abs(p[k] - c[k]) < 1e-4).length >= 8, `a bar misses the ball at ${c.map(v => v.toFixed(2))}`); }
});
test('107:no sill under a door in the bunkers carries a stiffener', () => {
  const sills = plan.bulkheads.filter(b => /^Sill/.test(b.id)); assert.ok(sills.length >= 6);
  for (const b of sills) { const x = b.a[0], y = [b.a[1], b.b[1]].sort((p, q) => p - q), z = b.h0; const there = plates.filter(({T}) => T.every(p => p[0] < x - .035 && p[0] > x - .25 && p[1] > y[0] && p[1] < y[1] && p[2] <= z + .01 && p[2] > b.z0 - .1) && T.some(p => p[2] > b.z0 + .1) /* the foot angle of the bulkhead beside it, .089 high, ends on the sill's edge under the plates */); assert.deepEqual(there.map(({T}) => T.map(p => p.map(v => v.toFixed(3)).join(' ')).join(' | ')), [], `${b.id}: x ${x}, y ${y}, z ${b.z0} to ${z}`); }
});
test('125: nobody sees through a joint of the plates, in any engine room, boiler room or gallery', () => {
  // The gap itself is right, loose plates have one; under it lies the bar they rest on. 139 were open in the engine rooms.
  const open = slots(ship, Object.keys(MATERIALS), {x0: 44, x1: 232});
  assert.deepEqual(open.map(o => `${o.part} ${o.at.map(v => v.toFixed(2)).join(' ')}`), []);
});
test('106: no stiffener of a bulkhead stands in the room of a watertight door', () => {
  for (const s of SITES) {
    const near = plates.filter(({T}) => T.every(p => Math.abs(p[0] - s.x) < .3 && Math.abs(p[1] - s.y) < 4)).map(({T}) => T.map(p => toDoor(s, p))).filter(T => T.some(p => p[0] > .05));
    const lo = T => [0, 1, 2].map(k => Math.min(...T.map(p => p[k]))), hi = T => [0, 1, 2].map(k => Math.max(...T.map(p => p[k])));
    // The bolted ring round the middle shaft is no stiffener: it cannot leave the shaft, which itself passes there.
    // fresh-machinery-doors.test.js holds it against the drawing of the door through its whole travel (note 130).
    const ring = T => ['O', 'N'].includes(s.id) && T.every(p => Math.hypot(s.y + p[1] * s.face, s.base + p[2] - (s.id === 'O' ? 4.121 : 4.23)) < .4135);
    for (const T of near) { if (ring(T)) continue; const a = lo(T), b = hi(T); for (const r of ROOM(s)) assert.ok([0, 1, 2].some(k => a[k] >= r[k + 3] || b[k] <= r[k]), `door ${s.id}: a stiffener at ${a.map(v => v.toFixed(2))}`); }
  }
});
