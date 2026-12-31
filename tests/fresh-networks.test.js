// No pipe is decoration. Every pipe, duct, cable and drain of the ship belongs to a run in
// crew/runs/*.json, and every run is fed at one end and joined to something at the other.
import test from 'node:test';
import assert from 'node:assert/strict';
import {entries, blocked, inWay, lineOf, overFlights, CLIMBER} from '../fresh/ship/networks.mjs';
import {plan} from '../fresh/ship/plan.mjs';
import {resolve} from '../fresh/ship/systems.mjs';
import {drawn, judge, NO_PIPE} from '../fresh/crew/tools/networks.mjs';
import {openEnds} from '../fresh/crew/tools/open-ends.mjs';
import {RUNS} from '../fresh/ship/trades/passage.mjs';
import {ONWARD} from '../fresh/ship/trades/passage-onward.mjs';
import {leaving, trayOf} from '../fresh/ship/trades/passage-runs.mjs';

const all = entries();
// The whole ship, drawn once, in memory.
let whole; const ship = () => whole ??= drawn(undefined, {faces: true}).then(d => ({...d, ...judge(d)}));
const say = f => `${f.part}${f.run ? ' ' + f.run : ''} at ${f.at.map(v => v.toFixed(2)).join(' ')}, r ${f.r.toFixed(3)} ${f.mat}${f.off ? `, ${f.off.toFixed(3)} off` : ''}`;
const of = async what => [...new Set((await ship()).found.filter(f => f.what === what).map(say))];

test('every run is reached from a source and meets something at its end', () => {
  assert.ok(all.length > 10000, `only ${all.length} entries were read`);
  assert.deepEqual(resolve(all).faults, []);
});

// A bent pipe turns no tighter than its width. An elbow cast in a mould may, where a drawing
// shows it (`cast`, ship/systems.mjs). These are all there are; a new one is added here by hand.
test('the elbows that turn tighter than their width are these ten, each with its drawing, and an ordinary pipe may not', () => {
  const RECEIVER = ['port', 'stbd'].flatMap(n => ['', '-lower'].flatMap(k => [1, 2].map(c => `steam/receiver-${n}-lp${k} ${c}`))), EXHAUST = ['port', 'stbd'].map(n => `steam/exhaust-${n}-fwd 1`);
  assert.deepEqual(all.flatMap(e => [e.cast ?? []].flat().map(c => `${e.id} ${c.corner}`)).sort(), [...RECEIVER, ...EXHAUST].sort());
  for (const e of all) for (const c of [e.cast ?? []].flat()) { assert.match(c.from, /Plate|Fig\./, e.id); assert.ok(c.read > e.size / 2, `${e.id}: ${c.read} read, ${e.size} across`); }
  const id = 'steam/receiver-port-lp', of = f => resolve(all.map(e => e.id === id ? f(structuredClone(e)) : e)).faults.filter(f => f.startsWith(`${id}: bends to`)).length;
  assert.equal(of(e => e), 0);
  assert.equal(of(e => { delete e.cast; return e; }), 2, 'an ordinary pipe with the same bends');
  assert.equal(of(e => { e.cast.pop(); return e; }), 1, 'it holds for one bend, not for the run');
  assert.equal(of(e => { delete e.cast[0].from; return e; }), 1, 'no source');
  assert.equal(of(e => { e.bend = .42; return e; }), 1, 'tighter than was read at the first');
  assert.equal(of(e => { e.bend = .32; for (const c of e.cast) c.read = .3; return e; }), 2, 'no casting has its axis inside half its width');
});

test('every id stands once, and only a duct is mitred', () => {
  const n = new Map(); for (const e of all) n.set(e.id, (n.get(e.id) ?? 0) + 1);
  assert.deepEqual([...n].filter(q => q[1] > 1), []);
  assert.deepEqual(all.filter(e => e.mitre && !['air', 'coal'].includes(e.sys)).map(e => e.id), []);
});

test('what is let off is said, with its reason', () => {
  for (const [id, , why] of NO_PIPE) assert.ok(typeof why === 'string' && why.length > 8, `${id} has no reason`);
});

// Two pipes under the beams of the starboard promenade ended in the air while the lists were in
// order: only the drawing can be asked (crew/tools/open-ends.mjs).
test('no pipe, duct or cable of the ship is drawn to an end that stops in sight', async () => {
  assert.deepEqual(await of('open'), []);
  assert.deepEqual(await of('step'), []);
});

test('an end in the air is found; one in a wall, at another pipe or worked off to a thinner one is not', () => {
  const part = {id: 'x'}, piece = (a, b, r, ends = [r, r]) => ({part, kind: false, pts: [a, b], r, ends, long: 4, mat: 'white', how: 'tube', own: null});
  // A wall across the ship at x 10 and a floor.
  const faces = {chunks: [{pos: [10, -5, 0, 10, 5, 0, 10, 5, 4, 10, -5, 4, -20, -5, 0, 20, -5, 0, 20, 5, 0, -20, 5, 0], idx: [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]}], kinds: new Map()};
  const ends = (...list) => openEnds(list, faces, []).map(f => [f.what, ...f.p.map(v => Math.round(v * 100) / 100)]);
  const short = piece([4, 0, 2], [9.7, 0, 2], .1), home = piece([4, 0, 2], [10, 0, 2], .1), far = piece([9.9, 0, 2], [4, 0, 2], .1);
  assert.deepEqual(ends(short), [['open', 4, 0, 2], ['open', 9.7, 0, 2]]);
  assert.deepEqual(ends(home), [['open', 4, 0, 2]]);
  assert.equal(ends(far).filter(e => e[1] > 9).length, 1, 'a hand short of the wall is still short');
  assert.equal(ends(home, piece([4, 0, 2], [4, 0, 0], .1)).length, 0);
  // A thinner pipe goes on from it: a blunt disc, unless the one is worked off to the other.
  const thin = piece([4, 0, 2], [4, 0, 0], .06); assert.deepEqual(ends(home, thin), [['step', 4, 0, 2]]);
  assert.deepEqual(ends(piece([4.2, 0, 2], [10, 0, 2], .1), piece([4.2, 0, 2], [4, 0, 2], .08, [.1, .061]), thin), []);
});

test('a cable that leaves the tray of the passage begins in the tray, before its turn, not with a blunt face beside it', () => {
  const mine = [...RUNS, ...ONWARD.flatMap(o => o.runs)].filter(r => r.group === 'cables' && trayOf([r]).length); assert.ok(mine.length > 20, `${mine.length}`);
  let met = 0; for (const r of mine) {
    const line = leaving(r), [t] = trayOf([r]), end = lineOf(t).line.at(-1); if (![r.line[0], r.line.at(-1)].some(p => Math.hypot(...p.map((v, k) => v - end[k])) < .01)) continue; met++;
    const p = [line[0], line.at(-1)].sort((a, b) => Math.hypot(...a.map((v, k) => v - end[k])) - Math.hypot(...b.map((v, k) => v - end[k])))[0];
    assert.ok(Math.abs(p[0] - end[0]) > .1, `${r.of} begins at ${p.map(v => v.toFixed(2))}, its tray cable ends at ${end.map(v => v.toFixed(2))}`);
  }
  assert.ok(met > 15, `${met}`);
});

test('a made-up pipe is found, and one off its run', () => {
  const run = all.find(e => e.path && lineOf(e.id).length > 4), a = lineOf(run.id).line, up = a.map(p => [p[0], p[1], p[2] + .2]);
  const part = (id, net) => ({id, name: id, net, parent: null, lo: [0, 0, 0], hi: [0, 0, 0], from: 0, to: 1});
  const piece = (p, pts) => ({part: p, kind: false, pts, r: .05, long: 4, mat: 'copper', how: 'tube'});
  const P = [part('x-test/loose'), part('x-test/on', [run.id]), part('x-test/off', [run.id]), part('x-test/unknown', ['no/such'])];
  const fake = {parts: P, byId: new Map(P.map(p => [p.id, p])), placed: [], ladders: [], lamps: []};
  const {found} = judge({ship: fake, list: [piece(P[0], a), piece(P[1], a), piece(P[2], up), piece(P[3], a)]});
  assert.deepEqual(found.map(f => [f.part, f.what]).sort(), [['x-test/loose', 'loose'], ['x-test/off', 'astray'], ['x-test/unknown', 'unknown']]);
});

test('a pipe may end at the flange of a casting, not short of it, and a cast bend may cut its corner, not leave its run', () => {
  const part = {id: 'x'}, faces = {chunks: [], kinds: new Map()}, tube = (a, b) => ({part, kind: false, pts: [a, b], r: .06, ends: [.06, .06], long: 2, mat: 'machLag', how: 'tube', own: null}), cast = {part, kind: false, pts: [[0, 0, 0], [0, .2, 0]], r: .07, long: 0, mat: '', how: 'cast'};
  const at = y => openEnds([tube([0, y, 0], [0, 2, 0]), cast], faces, [], e => e.how === 'tube').filter(f => f.p[1] < 1).length;
  assert.equal(at(.2), 0); assert.equal(at(.3), 1); // as with any two pipes, a gap under the radius and MEET is not seen here
  const run = all.find(e => e.path && lineOf(e.id).length > 4), a = lineOf(run.id).line, p = {id: 'x-test/bend', name: 'x', net: [run.id], parent: null}, fake = {parts: [p], byId: new Map([[p.id, p]]), placed: [], ladders: [], lamps: []};
  const bend = up => judge({ship: fake, list: [{part: p, kind: false, pts: a.map(v => [v[0], v[1], v[2] + up]), r: .1, long: 1, mat: 'machLag', how: 'bend'}]}).found.map(f => f.what);
  assert.deepEqual(bend(.04), []); assert.deepEqual(bend(.2), ['astray']);
});

test('the way of a man on a ladder is measured', async () => {
  const {ship: s} = await ship(), l = s.ladders.find(q => q.head[2] - q.foot[2] > 3), mid = l.foot.map((v, i) => (v + l.head[i]) / 2);
  assert.ok(inWay(l, mid, .02) > 0, 'a pipe between the stiles is not in the way');
  assert.equal(inWay(l, [mid[0] + 5, mid[1] + 5, mid[2]], .02), 0);
  assert.ok(CLIMBER.out >= .5 && CLIMBER.over >= 1.75);
});

test('no run, drawn or hidden, stands in the way on a ladder or at its head', async () => {
  const {ship: s} = await ship();
  assert.ok(s.ladders.length >= 40, `only ${s.ladders.length} ladders`); // there are 40 with their places named
  assert.deepEqual(blocked(s.ladders, all).map(b => `${b.run} on ${b.ladder}`), []);
  assert.deepEqual(await of('way'), []);
});

// The stairs and the ladders from deck to deck, which the plan has.
const flights = [...plan.runs, ...plan.halls.map(h => ({id: `${h.c.name}-${h.c.from}${h.c.to}`, c: h.c}))].flatMap(r => (r.c?.flights ?? []).map((f, i) => ({...f, id: `${r.id}/${i}`})));
const over = () => overFlights(flights, all).map(b => `${b.run} on ${b.flight}`);
test('no run lies in the walking space of a stair', () => {
  assert.ok(flights.length > 50); const f = flights.find(f => f.id === 'amid-0/0'), m = [(f.start[0] + f.finish[0]) / 2, f.start[1], (f.lo + f.hi) / 2 + 1];
  assert.equal(overFlights([f], [{id: 'x', sys: 'el', path: [[m[0], m[1] - 2, m[2]], [m[0], m[1] + 2, m[2]]], size: .02, bend: .06}]).length, 1, 'a lead at the height of the breast is not found');
  assert.deepEqual(over(), []);
});
test('nothing comes down through the deck in the way at the foot of the stair from E to D, port', () => {
  const f = flights.find(f => f.id === 'open-p/outer/0'), at = f.start; assert.ok(f, 'the stair has another name');
  const near = all.filter(e => e.path && lineOf(e.id).line.some((q, i, L) => i && [0, .25, .5, .75, 1].some(t => { const p = q.map((v, k) => L[i - 1][k] + (v - L[i - 1][k]) * t); return p[0] > at[0] - .6 && p[0] < at[0] && Math.abs(p[1] - at[1]) < .35 && p[2] > f.lo + .1 && p[2] < f.lo + 1.85; })));
  assert.deepEqual(near.map(e => e.id), []);
});

test('every pipe, duct and cable drawn anywhere in the ship names its run', async () => {
  const {list} = await ship(); assert.ok(list.length > 15000, `only ${list.length} round pieces were read`);
  assert.deepEqual(await of('loose'), []);
  assert.deepEqual(await of('unknown'), []);
});

test('it is drawn where its run lies, and no run ends in the air', async () => {
  assert.deepEqual(await of('astray'), []);
  assert.deepEqual(await of('air'), []);
});
