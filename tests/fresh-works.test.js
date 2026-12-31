// Things that work: fresh/ship/works.mjs, works-check.mjs, app/works.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {works, dashpot, through, WORKS} from '../fresh/ship/works.mjs';
import {check, crossings} from '../fresh/ship/works-check.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps, proper} from '../fresh/ship/props.mjs';
import {Works as Page} from '../fresh/app/works.ts';

const TAU = 2 * Math.PI, no = r => r.filter(c => !c.ok).map(c => c.what), all = r => assert.deepEqual(r.filter(c => !c.ok), []);
const close = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const pair = (a, b, {apart = (a + b) * .005, count = [a, b], ...more} = {}) => works({driver: {part: 'a', unit: 'turns', from: 0, to: 1.37}, parts: {a: {turn: [0, 0, 1], at: [0, 0, 0]}, b: {turn: [0, 0, 1], at: [apart, 0, 0]}}, links: [{gear: ['a', 'b'], teeth: count, module: .01, ...more}]});
// The Welin davit as its maker reads it from Engineering, 1 July 1910, Figs 1, 4, 5 and US 938,447.
const M = .0070744, davit = ({teeth = [14, 24], apart = 19 * M} = {}) => works({
  driver: {part: 'crank', unit: 'turns', from: -28.6, to: 54, rest: 0, secs: 183},
  parts: {crank: {turn: [-1, 0, 0], at: [1.3, 0, 1.08 - apart]}, screw: {turn: [1, 0, 0], at: [0, 0, 1.08]}, nut: {slide: [1, 0, 0]}, arm: {turn: [0, 1, 0], at: [0, 0, 1.08], on: 'nut', zero: -9}},
  links: [{name: 'wheels', gear: ['crank', 'screw'], teeth, module: M}, {screw: ['screw', 'nut'], lead: .01746}, {name: 'rack', rack: ['arm', 'frame'], teeth: 86, module: .023244, toward: [0, 0, -1]}],
  ends: {arm: [8, -40.5]}, turns: {screw: [48.5, .6]},
});

test('pairs of every form run in contact and never cut, all the way', () => {
  for (const o of [{form: 'involute', angle: 14.5}, {form: 'involute', angle: 20}, {form: 'cycloid'}]) for (const [a, b] of [[12, 12], [12, 40], [30, 50]]) {
    const w = pair(a, b, o); all(check(w)); close(w.at(1).b, -TAU * a / b); // the other way round, by the teeth
  }
  const ring = works({driver: {part: 'a', unit: 'turns', from: 0, to: 1.37}, parts: {a: {turn: [0, 0, 1], at: [0, 0, 0]}, b: {turn: [0, 0, 1], at: [-.1, 0, 0]}}, links: [{gear: ['a', 'b'], teeth: [20, 40], module: .01, type: 'internal', angle: 20}]});
  all(check(ring)); close(ring.at(1).b, Math.PI); // the same way
  const bevel = works({driver: {part: 'a', unit: 'turns', from: 0, to: 1.37}, parts: {a: {turn: [0, 0, 1], at: [0, 0, 0]}, b: {turn: [1, 0, 0], at: [.1, 0, .2]}}, links: [{gear: ['a', 'b'], teeth: [18, 27], module: .01}]});
  all(check(bevel)); close(Math.abs(bevel.at(1).b), TAU * 18 / 27);
  const worm = works({driver: {part: 'a', unit: 'turns', from: 0, to: 31.37}, parts: {a: {turn: [0, 0, 1], at: [0, 0, 0]}, b: {turn: [1, 0, 0], at: [0, .25, 0]}}, links: [{worm: ['a', 'b'], teeth: 40, module: .01, radius: .05}]});
  all(check(worm)); close(Math.abs(worm.at(40).b), TAU, 1e-6);
});

test('the thread of a screw or worm shows its outside, whichever hand it has', () => {
  const parts = {a: {turn: [0, 0, 1], at: [0, 0, 0]}, b: {turn: [1, 0, 0], at: [0, .25, 0]}}, long = {from: -.1, to: .1};
  for (const hand of ['right', 'left']) for (const [kind, w, opt, crest] of [
    ['worm', works({driver: {part: 'a', unit: 'turns', from: 0, to: 40}, parts, links: [{worm: ['a', 'b'], teeth: 40, module: .01, radius: .05, hand}]}), long, .057],
    ...['square', 'acme', 'v'].map(cut => [`${cut} screw`, works({driver: {part: 'a', unit: 'turns', from: 0, to: 2}, parts: {a: parts.a, b: {slide: [0, 0, 1]}}, links: [{screw: ['a', 'b'], lead: .02, hand}]}), {...long, r: .05, cut, segments: 24}, .0485]),
  ]) {
    const s = new Ship(); s.part({id: 'thread-test', parent: 'ship', material: 'machCast', evidence: 'test', status: 'inferred'}, g => w.thread(g, 'a', opt));
    const V = (l, i) => l.slice(3 * i, 3 * i + 3); let n = 0;
    for (let i = 0; i < s.idx.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map(j => V(s.pos, s.idx[i + j])), m = [0, 1].map(j => (a[j] + b[j] + c[j]) / 3); if (Math.hypot(...m) < crest) continue;
      const u = b.map((v, j) => v - a[j]), q = c.map((v, j) => v - a[j]), face = [u[1] * q[2] - u[2] * q[1], u[2] * q[0] - u[0] * q[2]], light = V(s.nrm, s.idx[i]); n++;
      assert.ok(face[0] * m[0] + face[1] * m[1] > 0, `${hand} ${kind}: a crest triangle is wound inward`); assert.ok(light[0] * m[0] + light[1] * m[1] > 0, `${hand} ${kind}: its light comes from inside`);
    }
    assert.ok(n > 20, `${hand} ${kind}: only ${n} triangles of the crest found`);
  }
});

test('a wrong count of teeth fails, and so does a centre one millimetre off', () => {
  assert.deepEqual(no(check(pair(12, 40, {apart: .26, count: [12, 39]}))).slice(0, 2), ['gear a-b: distance of the centres', 'gear a-b: teeth do not cut (drive main, 97 positions)']);
  assert.ok(no(check(pair(12, 40, {apart: .261}))).some(t => /distance of the centres/.test(t)));
  assert.ok(no(check(pair(12, 40, {apart: .259}))).some(t => /do not cut/.test(t)), 'pushed together, teeth cut');
  assert.ok(no(check(davit({teeth: [14, 23]}))).some(t => /wheels: teeth do not cut/.test(t)));
  assert.ok(no(check(davit({apart: 19 * M + .001}))).some(t => /wheels: distance/.test(t)));
});

test('the davit: from the crank alone the arm rolls from 8 degrees inboard to 40.5 outboard', () => {
  const w = davit(); all(check(w)); const v = w.at(54); close(w.reading(v, 'arm'), -40.5, .1);
  // Rolling without slip: the point of the rim that touches stands still.
  const r = 43 * .023244, a = w.at(10), b = w.at(10.001), low = through(w.place(a, 'nut'), [0, 0, 1.08 - r]), p = m => { const q = w.place(a, 'arm'), d = low.map((x, i) => x - q.o[i]), own = [q.X, q.Y, q.Z].map(e => e[0] * d[0] + e[1] * d[1] + e[2] * d[2]); return through(w.place(m, 'arm'), own); };
  assert.ok(Math.hypot(...p(b).map((x, i) => x - low[i])) < 1e-7);
});

test('a pinion thrown over drives the other wheel, and the first keeps its place', () => {
  const y = .0967, c = 19 * M, drop = Math.sqrt(c * c - (y - .02) ** 2), at = s => [0, s * .02, -drop], tilt = Math.atan2(.02, 1 - drop) * 180 / Math.PI, all_ = {part: 'crank', unit: 'turns', from: 0, to: 9, rest: 0};
  const w = works({driver: {...all_, without: ['two'], set: {arm: 0}}, drives: {b: {...all_, without: ['one'], set: {arm: 2 * tilt}}},
    parts: {arm: {turn: [1, 0, 0], at: [0, 0, -1]}, crank: {turn: [1, 0, 0], at: at(-1), on: 'arm'}, a: {turn: [1, 0, 0], at: [0, -y, 0]}, b: {turn: [1, 0, 0], at: [0, y, 0]}},
    links: [{name: 'one', gear: ['crank', 'a'], teeth: [14, 24], module: M}, {name: 'two', gear: ['crank', 'b'], teeth: [14, 24], module: M, when: {arm: -2 * tilt}}]});
  // The bracket swings the other way for the second wheel: said wrongly above, it must be found out.
  assert.ok(no(check(w)).length); w.spec.drives.b.set.arm = -2 * tilt; const good = works(w.spec); all(check(good));
  const one = good.at(5), two = good.at(4, {drive: 'b', start: one}); close(two.a, one.a); assert.ok(Math.abs(two.b) > 1);
});

test('what has been moved otherwise since is taken up where it stands', async () => {
  // One crank for two arms: after the first the second still has its whole way.
  const y = .0967, c = 19 * M, drop = Math.sqrt(c * c - (y - .02) ** 2), tilt = Math.atan2(.02, 1 - drop) * 180 / Math.PI, d = {part: 'crank', unit: 'turns', from: 0, to: 9, rest: 0, secs: 90};
  const w = works({driver: {...d, reads: 'a', without: ['two'], set: {arm: 0}}, drives: {b: {...d, reads: 'b', without: ['one'], set: {arm: -2 * tilt}}},
    parts: {arm: {turn: [1, 0, 0], at: [0, 0, -1]}, crank: {turn: [1, 0, 0], at: [0, -.02, -drop], on: 'arm'}, a: {turn: [1, 0, 0], at: [0, -y, 0]}, b: {turn: [1, 0, 0], at: [0, y, 0]}},
    links: [{name: 'one', gear: ['crank', 'a'], teeth: [14, 24], module: M}, {name: 'two', gear: ['crank', 'b'], teeth: [14, 24], module: M, when: {arm: -2 * tilt}}]});
  all(check(w)); const full = w.at(9).a, b = w.at(9, {drive: 'b'}).b, night = [{t: 0, to: 9}, {t: 200, drive: 'b', to: 9}, {t: 400, to: 0}];
  const v = w.night(night, 300); close(v.a, full); close(v.b, b, 1e-9); const e = w.night(night, 600); close(e.a, 0, 1e-9); close(e.b, b, 1e-9); close(w.stands('b', v), 9, 1e-9);
  // A door that falls, is raised, falls again and is raised again.
  const {drive} = await import('../fresh/crew/works/door-drive.mjs'), n = [{t: 0, drive: 'fall'}, {t: 600, drive: 'raise'}, {t: 1200, drive: 'fall'}, {t: 1800, drive: 'raise'}], at = t => drive.night(n, t).plate;
  close(at(100), -2.05, 1e-6); close(at(1100), 0, 1e-6); assert.ok(at(1214) < -.5 && at(1214) > -1.2); close(at(1300), -2.05, 1e-6); close(at(1950), -1.025, .01); close(at(2500), 0, 1e-6);
});

test('rope, rod, lever, cam and float move as geometry has it', () => {
  const engine = works({driver: {part: 'shaft', unit: 'turns', from: 0, to: 1, runs: 325}, parts: {shaft: {turn: [1, 0, 0], at: [0, 0, 0]}, head: {slide: [0, 0, 1]}, rod: {rod: [['shaft', [0, 0, .3]], ['head', [0, 0, 1.5]]]}}, links: [{rod: ['shaft', 'head'], pins: [[0, 0, .3], [0, 0, 1.5]]}]});
  all(check(engine)); close(engine.at(.5).head, -.6); close(engine.at(.25).head, Math.sqrt(1.44 - .09) - 1.5);
  const winch = works({driver: {part: 'drum', unit: 'turns', from: 0, to: 4}, parts: {drum: {turn: [0, 1, 0], at: [0, 0, 0]}, hook: {slide: [0, 0, 1]}}, links: [{rope: ['drum', 'hook'], radius: .2, winds: 1, parts: 2}]});
  close(winch.at(1).hook, TAU * .1);
  const lift = works({driver: {part: 'water', unit: 'metres', from: 0, to: 1}, parts: {water: {slide: [0, 0, 1]}, float: {slide: [0, 0, 1]}, pull: {slide: [0, 0, 1]}, lever: {turn: [1, 0, 0], at: [0, 0, 1]}}, links: [{float: ['water', 'float'], low: .3, high: .5}, {cam: ['float', 'pull'], law: [[0, 0], [1, 1]]}, {lever: ['lever', 'pull'], pin: [0, .4, 1]}]});
  close(lift.at(.2).float, 0); close(lift.at(.4).pull, .1); close(lift.at(.4).lever, Math.asin(.25)); close(lift.at(1).float, .2);
});

test('the door falls slowly at first and almost freely at the last, in the time stated', () => {
  const T = dashpot({travel: 2.05, secs: 28, free: .53}); close(T.secs, 28, .05); const slow = T.time(1.52);
  assert.ok(slow > 26, `${slow} s for the first part`); assert.ok(28 - slow < 1.5, 'the rest is short'); assert.ok(T.table.every((r, i, a) => !i || r[1] >= a[i - 1][1]));
});

test('what is impossible is said when it is written', () => {
  const parts = {a: {turn: [0, 0, 1], at: [0, 0, 0]}, b: {slide: [1, 0, 0]}};
  assert.throws(() => works({driver: {part: 'c', unit: 'turns', to: 1}, parts, links: []}), /no part/);
  assert.throws(() => works({driver: {part: 'a', unit: 'metres', to: 1}, parts, links: []}), /cannot be metres/);
  assert.throws(() => works({driver: {part: 'a', unit: 'turns', to: 1}, parts, links: [{screw: ['a', 'b'], lead: .01}]}), /along the screw/);
  assert.ok(no(check(works({driver: {part: 'a', unit: 'turns', to: 1}, parts, links: []}))).includes('b: is driven'), 'a part without a driver is found');
});

test('parts that pass through each other are found, and stay excused only where it was said', () => {
  const spec = (touch = []) => works({driver: {part: 'arm', unit: 'degrees', from: 0, to: 90}, parts: {arm: {turn: [0, 0, 1], at: [0, 0, 0]}}, links: [], touch}), g = new Ship();
  g.part({id: 'kind/x', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, g => { g.box([.3, .6, -.1], [.5, .8, .1]); g.swing = WORKS; g.box([.05, -.05, -.05], [1, .05, .05]); g.swing = 0; });
  const mesh = {pos: g.pos, idx: g.idx, leaf: g.vleaf.map(l => l >= WORKS ? l - WORKS + 1 : 0)}, run = w => crossings(w, mesh, Array.from({length: 25}, (_, i) => ({x: i, v: w.at(i * 90 / 24), d: 'main'})));
  assert.match(run(spec()).find(c => !c.ok).what, /arm against frame/);
  assert.ok(run(spec([['arm', 'frame', 'test', {at: [0, 0, 0], r: .2}]])).some(c => !c.ok), 'an excuse for one place is none for another');
  assert.ok(run(spec([['arm', 'frame', 'test', {at: [.4, .7, 0], r: .4}]])).every(c => c.ok));
});

test('the water in the gauge glasses lies as the sea does, near the eye only', async () => {
  const props = await loadProps({only: ['water-gauge']}), s = new Ship(), parts = [], list = {}, stands = [], spots = [];
  // x, y, turn: the forward firing end, the after one, one a long way off, the single-ended boiler of room 1.
  for (const side of ['left', 'right']) {
    const {rec} = props.make(s, 'water-gauge', {with: {side}}), y = side === 'left' ? -.595 : .595; list[rec.kind] = {part: parts.length}; parts.push(JSON.parse(JSON.stringify(rec)));
    stands.push({kind: rec.kind, first: spots.length / 20, count: 4});
    for (const [x, turn] of [[194, 0], [187.9, Math.PI], [140, 0], [107, 0]]) spots.push(x, y * Math.cos(turn), 5, turn, 1, 1, 1, ...Array(13).fill(0));
  }
  const doors = {table: new Float32Array(4 * (1 + 8)), changed: new Set()}; doors.table.set([1, 1]);
  const page = new Page({stands, kinds: {list, parts}}, new Float32Array(spots).buffer, doors), eye = [191, 0, 5], P = {level: 10, trim: 0, list: 0}; page.sea = () => P;
  const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6 /* turns are kept in 32 bits */, `${a} is not ${b}`), level = i => page.list[i].v.level, settle = () => page.step(.02, eye);
  page.night(1000, () => 0); assert.equal(settle(), false, 'an even keel writes nothing'); assert.equal(doors.changed.size, 0);
  P.trim = .02; assert.equal(settle(), true); assert.ok(level(0) > .08 && level(0) < .09, 'down by the head: the forward glass rises'); close(level(1), -level(0), 1e-9); close(level(4), level(0), 1e-9); close(level(2), 0); close(level(3), 0);
  assert.equal(page.stale, false, 'no new shadows for it'); assert.equal(settle(), false);
  P.trim += .0004; assert.equal(settle(), false, 'under 2 mm it waits'); assert.equal(page.wrote, 0);
  // Port goes down: the glass on the port side of either front, which is the right one forward and the left one aft.
  Object.assign(P, {trim: 0, list: .05}); settle(); close(level(4), .595 * .05, 1e-9); close(level(0), -.595 * .05, 1e-9); close(level(1), .595 * .05, 1e-9); close(level(5), -.595 * .05, 1e-9);
  // A cock that somebody has turned stays turned, and the glass goes on.
  const m = page.list[0]; m.drive = 'steam'; m.start = m.v; page.turn(m, .6); const cock = m.v.steam; assert.ok(cock > .5); P.list = -.05; settle(); close(m.v.steam, cock); close(m.v.level, .595 * .05, 1e-9); page.turn(m, .1); close(m.v.level, .595 * .05, 1e-9);
  // No glass shows more than it has; a boiler with one end is shorter.
  Object.assign(P, {trim: .1, list: 0}); settle(); close(level(0), .18); P.trim = .02; page.step(.02, [107, 0, 5]); assert.ok(level(3) > .055 && level(3) < .06);
  // A finished picture has them all; then back, and by day at their working level.
  const was = level(2), back = page.hold(undefined, 1000); assert.ok(level(2) > .08); back(); close(level(2), was);
  page.night(null, () => 0); for (let i = 0; i < 8; i++) close(level(i), 0);
});

test('the drive of the watertight door holds together, with its drawing', async () => {
  const was = {...SETTINGS}; Object.assign(SETTINGS, {dir: join(import.meta.dirname, '../fresh/crew/works'), mesh: true, sheets: 'own'});
  try {
    const props = await loadProps({only: ['door-drive']}), d = props.found.get('door-drive').def, s = new Ship(), got = props.make(s, 'door-drive'); assert.equal(got.error, undefined);
    all(check(d.works, {mesh: got.mesh, steps: 25})); assert.deepEqual(new Set(got.mesh.leaf).size, 9, 'the frame and eight parts');
    // Falls at 23:40, is raised by hand later: played at any moment, in any order.
    const n = [{t: 0, drive: 'fall'}, {t: 600, drive: 'raise'}], at = t => d.works.night(n, t).plate; close(at(-1), 0); assert.ok(at(14) < -.5 && at(14) > -1.2); close(at(100), -2.05, 1e-6); close(at(5000), 0, 1e-6); close(at(100), -2.05, 1e-6);
    assert.match(proper({...d, moving: {}}, 'door-drive'), /both/);
    // The page writes the same places, and nothing for what stands still.
    const rec = got.rec, spots = new Float32Array(40), pack = {stands: [{kind: rec.kind, first: 0, count: 2}], kinds: {list: {[rec.kind]: {part: 0}}, parts: [JSON.parse(JSON.stringify(rec))]}}, doors = {table: new Float32Array([1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), changed: new Set()};
    const page = new Page(pack, spots.buffer, doors), W = d.works; assert.equal(doors.table.length, 12 + 2 * 9 * 12); assert.equal(doors.changed.size, 0);
    page.put(page.list[1], W.at(-30)); assert.equal(doors.table[7], 0); const row = doors.table[11]; assert.ok(row >= 3);
    const j = W.names.indexOf('plate') * 3, p = [.2, .1, 3], q = [0, 1, 2].map(i => { const o = (row + j + i) * 4, t = doors.table; return t[o] * p[0] + t[o + 1] * p[1] + t[o + 2] * p[2] + t[o + 3]; }), z = through(W.place(W.at(-30), 'plate'), p); q.forEach((v, i) => close(v, z[i], 1e-5));
    page.rest(); assert.equal(doors.table[11], 0);
    // By hand, twice over: let go, it falls by itself; then the crank raises it.
    const m = page.list[0], eye = [0, 0, 0]; for (let round = 0; round < 2; round++) {
      while (m.drive !== 'fall') page.next(m); for (let i = 0; i < 300; i++) page.step(.1, eye); close(m.v.plate, -2.05, 1e-6); assert.equal(m.drive, 'raise');
      page.turn(m, 150); close(m.v.plate, -1.025, .01); page.turn(m, 200); close(m.v.plate, 0, 1e-6);
    }
    page.rest(); assert.equal(doors.table[7], 0);
  } finally { Object.assign(SETTINGS, was); }
});
