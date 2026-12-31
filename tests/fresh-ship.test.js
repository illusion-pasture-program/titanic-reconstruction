// Rules for the fresh build. No browser, textures or baked light needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {Ship, STATUS} from '../fresh/ship/core.mjs';
import {check, gaps} from '../fresh/ship/rules.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import {front} from '../fresh/ship/front.mjs';
import {smoking, arrangement, obstacles, footprint, nearest, into, clear, room, byPicture} from '../fresh/ship/smoking.mjs';

// The outside sets down objects of props/, as the build does.
const ship = new Ship(); ship.props = await loadProps();
front(ship);
smoking(ship);
const drawn = ship.parts.filter(p => p.to > p.from);

test('every part passes the build rules', () => assert.deepEqual(check(ship), []));

test('every part says what it belongs to, what shows it and how far to trust it', () => {
  for (const p of ship.parts.slice(1)) {
    assert.ok(ship.byId.has(p.parent), p.id);
    assert.ok(p.evidence.length > 3, p.id);
    assert.ok(STATUS.includes(p.status), p.id);
    let q = p, n = 0;
    while (q.parent !== null) { q = ship.byId.get(q.parent); assert.ok(++n < 20, `${p.id} never reaches the ship`); }
    assert.equal(q.id, 'ship');
  }
});

test('`photograph` stands only on a part with a side by side picture on record', () => {
  const dir = new URL('../fresh/crew/matched/', import.meta.url), list = JSON.parse(readFileSync(new URL('list.json', dir), 'utf8'));
  for (const [id, file] of Object.entries(list)) if (id !== 'read me') assert.ok(existsSync(new URL(file, dir)), `${id}: no picture ${file}`);
  for (const p of ship.parts) if (p.status === 'photograph') assert.ok(p.match, p.id);
  const s = new Ship(), shown = {parent: 'ship', material: 'white', evidence: 'Stuart', status: 'photograph'};
  s.part({id: 'named-only', ...shown}); s.part({id: 'front/funnel-1', ...shown});
  assert.deepEqual(['named-only', 'front/funnel-1'].map(id => [s.byId.get(id).status, s.byId.get(id).claims, s.byId.get(id).match]), [['inferred', 'photograph', undefined], ['photograph', undefined, 'funnels-stuart-1.jpg']]);
});

test('anything known from an Olympic plate says Olympic', () => {
  for (const p of ship.parts) {
    if (p.status === 'sister') assert.equal(p.ship, 'Olympic', p.id);
    if (/Fig\. 8[234]/.test(p.evidence)) assert.equal(p.ship, 'Olympic', p.id);
  }
});

test('nothing cites the Mauretania plates', () => {
  for (const p of ship.parts) assert.doesNotMatch(p.evidence, /Fig\. (99|10[0-3])/, p.id);
});

test('nothing floats clear of the thing that carries it', () => assert.deepEqual(gaps(ship), []));

test('furniture clears the walls, the pillars and each other', () => {
  const items = arrangement(), walls = obstacles(), bad = [];
  assert.equal(items.length, 113);
  for (const i of items) for (const f of footprint(i)) {
    assert.ok(f.p[0] > room.lo[0] && f.p[0] < room.hi[0] && Math.abs(f.p[1]) < room.hi[1], `item ${i.n} is outside the room`);
  }
  // Walls are tested against every point actually drawn, not an outline.
  // Marks for which the photographs show something else, or a clear floor, are not drawn
  // as marked; what stands there instead is tested in fresh-smoke-walls.test.js.
  assert.equal(items.filter(i => byPicture(i) !== 'as marked').length, 14); // four writing tables, their eight chairs, two chairs absent from H1548
  for (const i of items) {
    if (byPicture(i) !== 'as marked') continue;
    const p = ship.byId.get(`smoke/furniture/${i.kind}-${i.n}`), near = walls.filter(w => { const n = nearest(i.p, w); return Math.hypot(i.p[0] - n[0], i.p[1] - n[1]) < 1.4; });
    let worst = 0;
    for (const v of new Set(ship.idx.slice(p.from, p.to))) for (const w of near) worst = Math.max(worst, into([ship.pos[v * 3], ship.pos[v * 3 + 1]], w, i.p).need);
    if (worst > .035) bad.push(`${i.kind} ${i.n} is ${(worst * 100).toFixed(0)} cm into a wall`);
  }
  for (let a = 0; a < items.length; a++) for (let b = a + 1; b < items.length; b++) for (const f of footprint(items[a])) for (const h of footprint(items[b])) {
    const d = Math.hypot(f.p[0] - h.p[0], f.p[1] - h.p[1]) - f.r - h.r - clear(items[a].kind, items[b].kind);
    if (d < -.03) bad.push(`${items[a].kind} ${items[a].n} is ${(-d * 100).toFixed(0)} cm into ${items[b].kind} ${items[b].n}`);
  }
  assert.deepEqual(bad, []);
});

test('furniture stays close to its mark in the figure', () => {
  for (const i of arrangement()) assert.ok(i.moved < .45, `${i.kind} ${i.n} moved ${(i.moved * 100).toFixed(0)} cm`);
});

test('both regions are drawn and carry lamps', () => {
  for (const r of ['front', 'smoke']) assert.ok(drawn.some(p => p.region === r), r);
  assert.ok(ship.lamps.length > 40);
  for (const l of ship.lamps) assert.ok([...l.p, ...l.color, l.power, l.radius].every(Number.isFinite));
});

test('the pattern runs straight up a turned shape that hardly changes in width, and keeps its size', () => {
  const turned = (profile, how) => { const s = new Ship(); s.part({id: 'a', name: 'a', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, g => g.turn(profile, 24, how)); return s; };
  // For every triangle: how a metre up the shape and a metre round it lie on the sheet.
  const lean = (s, up) => { let worst = 0, size = [9, 0]; for (let t = 0; t < s.idx.length; t += 3) { const [a, b, c] = [0, 1, 2].map(k => s.idx[t + k]), P = i => s.pos.slice(i * 3, i * 3 + 3), U = i => s.uv.slice(i * 2, i * 2 + 2);
    for (const [i, j] of [[a, b], [b, c], [c, a]]) { const d = P(j).map((v, k) => v - P(i)[k]), e = U(j).map((v, k) => v - U(i)[k]), l = Math.hypot(...d); if (l < 1e-6) continue; const turn = Math.abs(Math.atan2(P(j)[1], P(j)[0]) - Math.atan2(P(i)[1], P(i)[0]));
      if (turn < 1e-6) worst = Math.max(worst, Math.abs(e[0]) / l); else if (Math.abs(d[2]) < 1e-9 && Math.abs(Math.hypot(P(i)[0], P(i)[1]) - Math.hypot(P(j)[0], P(j)[1])) < 1e-9 && turn < 1 && up) { size[0] = Math.min(size[0], Math.abs(e[0]) / l); size[1] = Math.max(size[1], Math.abs(e[0]) / l); } } } return {worst, size}; };
  for (const how of [undefined, {square: true}]) { const {worst} = lean(turned([[2.40, 0], [2.36, .1], [2.31, .2]], how)); assert.ok(worst < 1e-6, `leans ${worst}`); }
  const leg = lean(turned([[.030, 0], [.026, .3], [.024, .6]]), true); assert.ok(leg.worst < 1e-6 && leg.size[0] > .84 && leg.size[1] < 1.16, JSON.stringify(leg));
  // With a sharp edge between them, foot and shaft are measured each by itself.
  const two = lean(turned([[.10, 0], [.10, .05], [.03, .05], [.03, .6]]), true); assert.ok(two.size[0] > .99 && two.size[1] < 1.01, JSON.stringify(two));
});
test('bad parts are refused', () => {
  const s = new Ship(), ok = {id: 'a', parent: 'ship', material: 'white', evidence: 'Plan', status: 'measured'};
  assert.throws(() => s.part({...ok, parent: 'nowhere'}), /no parent/);
  assert.throws(() => s.part({...ok, evidence: ''}), /no evidence/);
  assert.throws(() => s.part({...ok, status: 'certain'}), /status/);
  assert.throws(() => s.part({...ok, status: 'sister'}), /which/);
  assert.throws(() => s.part({...ok, material: 'cheese'}, g => g.box([0, 0, 0], [1, 1, 1])));
  s.part(ok);
  assert.throws(() => s.part(ok), /twice/);
});

test('the rules catch a floating part and a broken point', () => {
  const s = new Ship(), base = {material: 'white', evidence: 'Plan', status: 'measured'};
  s.part({id: 'deck', parent: 'ship', ...base}, g => g.box([0, 0, 0], [4, 4, .1]));
  s.part({id: 'chair', parent: 'deck', ...base}, g => g.box([1, 1, .5], [2, 2, 1]));
  assert.deepEqual(gaps(s).map(g => g.id), ['chair']);
  s.pos[4] = NaN;
  assert.match(check(s).join('\n'), /broken point/);
});
