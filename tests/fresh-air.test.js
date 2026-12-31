// Does every room get air? Until 25 December nobody asked: the older tests saw only that
// what was laid is joined, and passengers had none on any deck (#134).
//
// Every room of the plan is on one of three lists: air from a fan by a run; air by window,
// door or the room beside it, with the reason; or not known, with the reason. Laid by
// fresh/crew/tools/ventilation-runs.mjs, asked for by fresh/crew/tools/ventilation-rooms.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {entries, listOf, RUNS_AT} from '../fresh/ship/networks.mjs';
import {rooms, plan, deckZ} from '../fresh/ship/plan.mjs';
import {resolve, work, passes, SOURCES} from '../fresh/ship/systems.mjs';
import {through} from '../fresh/crew/tools/doorways.mjs';
import {need, served, volume, PHOTO, RATE} from '../fresh/crew/tools/ventilation-rooms.mjs';
import {clashes} from '../fresh/crew/tools/runs-clash.mjs';
import {field} from '../fresh/crew/tools/steel-cross.mjs';
import {inTheWay} from '../fresh/crew/tools/way-in.mjs';

const file = JSON.parse(readFileSync(new URL('ventilation.json', RUNS_AT), 'utf8')); // of the same copy as the entries
const mine = file.groups.filter(g => g.laid === 'air').flatMap(g => g.entries), air = [...listOf('ventilation').values()], byId = new Map(air.map(e => [e.id, e])), L = v => [].concat(v ?? []);
const up = id => { const seen = []; for (let e = byId.get(id); e; e = byId.get(L(e.from)[0])) { if (seen.includes(e)) return null; seen.push(e); if (L(e.from).some(f => SOURCES.includes(f))) return seen; } return null; };
const inRoom = served(air), unknown = file.air?.unknown ?? {};

test('every room is on one list: a fan and a run, a window or door with the reason, or not known', () => {
  const none = [], two = [], n = {fan: 0, natural: 0, open: 0, unknown: 0};
  for (const r of rooms) {
    const v = need(r), got = inRoom.get(r.id), gone = unknown[r.id];
    if (v.list !== 'fan') { n[v.list]++; if (!v.reason || v.reason.length < 12) none.push(r.id); continue; }
    if (got && gone) two.push(r.id); if (got) n.fan++; else if (gone) n.unknown++; else none.push(r.id);
  }
  assert.deepEqual(none, []); assert.deepEqual(two, []); assert.equal(Object.values(n).reduce((s, v) => s + v), rooms.length);
  assert.ok(n.fan > 1100, `only ${n.fan} rooms have air from a fan`);
});

test('from every mouth the way leads to a fan, a cowl or an open shaft, and that to the open air', () => {
  const bad = []; for (const [room, list] of inRoom) for (const e of list) { const way = up(e.id); if (!way) { bad.push(`${room}: ${e.id} leads nowhere`); continue; } if (e.room && !way.some(q => /fan|cowl|hood/.test(q.what) || q.id.startsWith('air/duct/la-') /* a light and air trunk of the plans, open to the roof */)) bad.push(`${room}: no fan on ${way.map(q => q.id).join(' < ')}`); }
  assert.deepEqual(bad, []);
});

test('every fan draws from somewhere and blows into something', () => {
  const bad = []; for (const f of air.filter(e => ['fan', 'fan and heater'].includes(e.what))) { if (!L(f.from).length) bad.push(`${f.id} has no intake`); if (!air.some(e => L(e.from).includes(f.id) || L(f.to).includes(e.id))) bad.push(`${f.id} has no trunk`); }
  assert.deepEqual(bad, []);
});

test('no trunk ends loose', () => {
  assert.deepEqual(resolve(entries()).faults.filter(f => /^air\//.test(f)), []);
  const feeds = new Set(air.flatMap(e => L(e.from)));
  assert.deepEqual(mine.filter(e => e.path && !feeds.has(e.id)).map(e => e.id), [], 'a trunk with nothing on it');
});

test('what a trunk brings is what its branches and mouths take, and it is wide enough', () => {
  const kids = new Map(); for (const e of mine) for (const f of L(e.from)) (kids.get(f) ?? kids.set(f, []).get(f)).push(e);
  const sums = [], fast = []; for (const e of mine) if (e.path) {
    const out = (kids.get(e.id) ?? []).reduce((s, q) => s + (q.air ?? 0), 0), v = e.air / (e.size[0] * e.size[1]), fan = (kids.get(e.id) ?? []).some(q => q.what === 'fan');
    if (!fan && Math.abs(out - e.air) > .02 + .02 * e.air) sums.push(`${e.id}: ${e.air} in, ${out.toFixed(3)} out`); if (v > (work(e).length < file.air.throat.long ? file.air.throat.fastest : file.air.fastest)) fast.push(`${e.id}: ${v.toFixed(1)} m/s`);
  }
  assert.deepEqual(sums, []); assert.deepEqual(fast, []);
});

// The laying brings three quarters of what the rule asks: some of the 64 fans have no place yet.
// These two numbers may only be lowered. They rose once, on 2026-12-25, from 633 and 28.95, by
// decision of the coordinator: 59 risers stood in passages where nobody could walk past them,
// and what they brought had been counted. Now every one leaves room to pass.
// Lowered the same day from 708 and 31.82, when the narrowest places were opened, and from
// 652 and 26.85, when fans 42 and 43 shared what 42 had been asked for alone.
// 560 became 555 by the rule alone, not by any new trunk: three toilet stalls stand open to their
// lavatory, and what two cells of .6 square metres on G were is not known.
// Then 13 rooms got their first air, and 52 narrow links were opened, squeezed until then by cables since moved.
const SHORT = {rooms: 335, flow: 10.05}; // 21 of them without any; the first laying: 710 and 35.8
test('what is still short is told room by room, and does not grow', () => {
  const s = mine.filter(e => e.wants); for (const e of s) assert.ok(e.room && e.air > 0 && e.wants > e.air, e.id);
  // A room without any air counts with all it wants: else to serve it would look like a loss.
  const none = rooms.filter(r => need(r).list === 'fan' && !inRoom.has(r.id)), flow = s.reduce((n, e) => n + e.wants - e.air, 0) + none.reduce((n, r) => n + volume(r) * need(r).rate / 3600, 0), all = s.length + none.length;
  assert.ok(all <= SHORT.rooms, `${all} rooms get less than the rule asks`); assert.ok(flow <= SHORT.flow, `${flow.toFixed(2)} cubic metres a second short`);
});

// The four aft baths on E opened against the shaft behind them until 25 December. By Plate IV their
// passage is on the after side, and the doors went there (#3394). Not seen here: doors in the
// casings, which are not in the walls of plan.houses.
test('no duct stands in the way in of a door', () => {
  assert.deepEqual(inTheWay(air.filter(e => e.path)).map(h => `${h.run} ${h.door}`), []);
});

test('the new trunks run into no pipe, cable or steel, and stay out of rooms known from photographs', () => {
  const ids = new Set(mine.filter(e => e.path).map(e => e.id)), hit = field(), runs = air.filter(e => ids.has(e.id));
  assert.deepEqual(clashes(entries(), {only: ids}).map(c => `${c.a} ${c.b} ${(c.deep * 1000).toFixed(0)} mm`), []);
  assert.deepEqual(runs.flatMap(e => hit(e).map(h => `${h.run} ${h.steel}`)), []);
  for (const e of mine) if (e.room && PHOTO.has(e.room)) assert.ok(e.seen !== true, e.id);
});

// "These trunk-ways, of course, should not pierce water-tight bulkheads": A. Campbell Holms,
// Practical Shipbuilding, Art. 666. Each compartment has its own way up: on the plans one V
// shaft stands between every two bulkheads from D to K.
test('no air duct of the ship goes through a watertight bulkhead or the opening of a door', () => {
  const pierced = list => list.filter(e => e.path && e.sys === 'air').flatMap(e => passes(work(e)).filter(p => /^bulkhead/.test(p.name)).map(p => `${e.id}: ${p.name} at ${p.p.map(v => v.toFixed(2))}`));
  assert.deepEqual(pierced(entries()), []);
  assert.deepEqual(through(entries().filter(e => e.sys === 'air')).map(h => `${h.run}: ${h.door}`), []);
  const F = plan.bulkheads.find(b => b.id === 'Bulkhead F' && b.d === 'F'), x = F.a[0], z = deckZ('F', x) + 2.1, y = 9; // and the question sees one
  assert.equal(pierced([{id: 'air/duct/try', sys: 'air', what: 'duct', path: [[x - 2, y, z], [x + 2, y, z]], size: [.3, .15], side: [0, 1, 0], mitre: true}]).length, 1);
});

test('what is inferred says so', () => {
  for (const g of file.groups.filter(g => g.laid === 'air')) for (const e of g.entries) { const status = e.status ?? g.status, why = e.evidence ?? g.evidence; assert.ok(['measured', 'photograph', 'sister', 'similar', 'inferred'].includes(status), e.id); assert.ok(why?.length > 10, e.id); if (/^air\/(duct\/[A-G]|louvre|grating)/.test(e.id)) assert.equal(status, 'inferred', e.id); }
  assert.deepEqual(RATE, {fresh: 7, foul: 15});
});
