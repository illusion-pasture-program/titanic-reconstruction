// The telegraphs of the bridge: from every handle each wire is followed to its dial and the answer back,
// round every wheel, through the lists of runs. No gap, no wire on another's dial, one to one.
// To try a copy of the lists: FRESH_RUNS=<folder> node --test tests/fresh-telegraphs.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {entries} from '../fresh/ship/networks.mjs';
import {work} from '../fresh/ship/systems.mjs';
import {along} from '../fresh/ship/works.mjs';
import {MAIN} from '../fresh/ship/engine-log.mjs';
import below, {SECTORS} from '../fresh/ship/props/engine-telegraph.mjs';
import {ANSWERED, DIALS, EMERGENCY_RUNG, ENGINE, NIGHT, ORDER_OF, RUNG, TRAVEL, UNDER_WAY} from '../fresh/ship/bridge/orders.mjs';
import {BELOW, DIAL_WIRES, INSIDE, LINES, LOOPS, SIT, SOURCE, SPREAD, STANDS, WHEEL, wheelAt, joint, kindOf, wiresAt, wiresIn} from '../fresh/ship/bridge/telegraph-lines.mjs';
import prop, {wireEnds} from '../fresh/ship/props/bridge-telegraph.mjs';

const by = new Map(entries().map(e => [e.id, e])), sub = (a, b) => a.map((v, i) => v - b[i]), len = v => Math.hypot(...v);
const line = id => { const e = by.get(id); assert.ok(e, `${id} is in the lists`); return work(e).line ?? e.path; };
const off = (p, L) => Math.min(...L.slice(1).map((q, i) => { const a = L[i], d = sub(q, a), k = d.reduce((s, v) => s + v * v, 0) || 1, t = Math.max(0, Math.min(1, sub(p, a).reduce((s, v, j) => s + v * d[j], 0) / k)); return len(p.map((v, j) => v - a[j] - t * d[j])); }));
const stand = k => /^\d/.test(k), handles = Object.keys(STANDS).flatMap(n => [n + 'P', n + 'S']);
// Where the wire meets the wheel: under the deck at a stand, over the head of a dial below.
// At the dials below the four wires part at the guide plate, and each has a row of its own to its wheel.
const endAt = k => stand(k) ? joint(k) : BELOW[k] ? [BELOW[k].at[0], BELOW[k].at[1], SPREAD] : by.get(SOURCE[k].id).joints.wire;

test('every handle has one dial of its own, and every dial one line', () => {
  const at = new Map(); for (const l of LOOPS) for (const w of l.wheels) { assert.ok(!at.has(w), `${w} is on ${at.get(w)} and on ${l.name}`); at.set(w, l.name); }
  for (const h of handles) assert.ok(at.has(h), `the handle ${h} is on a wire`);
  for (const b of Object.keys(BELOW)) assert.ok(at.has(b), `the dial ${b} is on a wire`);
  assert.deepEqual(new Set(LOOPS.flatMap(l => l.runs.flat())), new Set(LINES.map(l => l[0])), 'no run without a wire, no wire without a run');
});

test('from every handle the wire goes to its dial and comes back, without a gap', () => {
  for (const l of LOOPS) l.wheels.forEach((from, i) => {
    const to = l.wheels[(i + 1) % l.wheels.length], way = l.runs[i].map(line);
    let p = endAt(from);
    way.forEach((L, k) => {
      // Two runs meet where an end of one lies on the other.
      const next = way[k + 1], goal = next ? [[next, L], [L, next]].flatMap(([a, b]) => [a[0], a.at(-1)].map(q => [q, off(q, b)])).sort((a, b) => a[1] - b[1])[0][0] : endAt(to);
      assert.ok(off(p, L) < .002, `${l.name}: ${l.runs[i][k]} begins ${(off(p, L) * 1000).toFixed(0)} mm from where the wire comes from (${from} to ${to})`);
      assert.ok(off(goal, L) < .002, `${l.name}: ${l.runs[i][k]} ends ${(off(goal, L) * 1000).toFixed(0)} mm short of ${next ? l.runs[i][k + 1] : to}`); p = goal;
    });
  });
});

test('from the guide plate each wire has its own row to the wheel of its hand', () => {
  for (const k of Object.keys(BELOW)) { const e = by.get(BELOW[k].id); assert.equal(e.from.length, 4); for (const w of Object.keys(DIAL_WIRES)) { const id = `signal/telegraph/${k}/${w}`, L = line(id); assert.ok(e.from.includes(id) && by.get(`signal/telegraph/${k}`).to.includes(id)); assert.ok(len(sub(L[0], endAt(k))) < .002, `${id} begins at the guide`); assert.ok(len(sub(L.at(-1), wheelAt(k, w))) < .002 && len(sub(e.joints[w], wheelAt(k, w))) < .002, `${id} ends at its wheel`); } }
});

test('port speaks to port, starboard to starboard, and both ends have the same dial', () => {
  const side = k => k.endsWith('P') || k.endsWith('port') ? 'P' : 'S';
  for (const l of LOOPS) { assert.equal(new Set(l.wheels.map(side)).size, 1, l.name); if (!/tell/.test(l.name)) assert.equal(new Set(l.wheels.map(kindOf)).size, 1, `${l.name}: one kind of dial`); }
});

test('wires that share a casing do not touch each other or its wall', () => {
  for (const [guest, host] of Object.entries(INSIDE)) { assert.equal(by.get(guest).inside, host); const W = wiresIn(host, true), {bore} = by.get(host); assert.ok(W.length > 4, `${host} carries ${W.length}`);
    W.forEach(([n, u, v], i) => { assert.ok(Math.hypot(u, v) + .002 < bore / 2, `${host}: ${n} rubs on the casing`); for (const [m, a, b] of W.slice(i + 1)) assert.ok(Math.hypot(u - a, v - b) > .006, `${host}: ${n} rubs on ${m}`); }); }
});

test('the instrument stands over its wires, and one degree above is one degree below', () => {
  const E = wireEnds(); for (const [k, s] of [['P', 1], ['S', -1]]) for (const [n, [x, y]] of Object.entries(wiresAt(s))) assert.deepEqual(E[`${n.split('-')[0]}${k}-${n.split('-')[1]}`], [x, y, 0]);
  for (const h of handles) { const {at} = STANDS[h[0]], s = h.endsWith('P') ? 1 : -1; assert.ok(Math.abs(joint(h)[1] - at[1] - s * (SIT.order + SIT.answer) / 2) < 1e-4); }
  for (const kind of Object.keys(DIALS)) { const W = prop.works({kind}), ropes = W.links.filter(l => l.rope && /wire/.test(l.name)); assert.equal(ropes.length, 8, `${kind}: four wires to each handle`);
    for (const r of ropes) assert.equal(r.radius, /order/.test(r.name) ? WHEEL.order : WHEEL.answer, r.name);
    for (const w of ['orderP', 'orderS', 'answerP', 'answerS']) assert.deepEqual(ropes.filter(r => r.rope[0] === w).map(r => r.winds).sort(), [-1, 1], `${w}: one wire goes down as the other comes up`); }
});

test('every order stands on the dial, and every answer follows its order', () => {
  for (const D of Object.values(DIALS)) for (const s of ['P', 'S']) { assert.equal(D[s].length, D.fields); for (const [a, ...w] of D[s]) { assert.ok(Math.abs(a / D.field - Math.round(a / D.field)) < 1e-9); assert.ok(w.length); } }
  for (const [n, a] of Object.entries(ORDER_OF)) assert.ok(Math.abs(a) <= TRAVEL.engine + 1e-9, n);
  assert.ok(NIGHT.every((n, i) => n.source && n.status && (!i || n.t > NIGHT[i - 1].t))); assert.equal(RUNG.at(-1)[1], ORDER_OF.stop); assert.equal(EMERGENCY_RUNG.at(-1)[1], ORDER_OF.stop);
  RUNG.slice(1).forEach(([t, a], i) => { const [u, b] = ANSWERED[i + 1]; assert.equal(a, b); assert.ok(u > t, 'the answer comes after the order'); });
});

// The word under a hand, from where the hand really points. Above, the handle leans forward (+x); below, a hand
// goes to the right of the men at the levers, who face the dial (+y there).
const wordAt = a => { const f = ENGINE.filter(([b]) => Math.abs(a - b) < .5); assert.equal(f.length, 1, `a hand at ${a.toFixed(2)} degrees is on one field`); return f[0].join(' '); };
const leans = (W, v, part, forward) => { const t = UNDER_WAY * Math.PI / 180, d = along(W.place(v, part), forward.map((c, i) => c * Math.sin(t) + (i === 2 ? Math.cos(t) : 0))); return Math.atan2(forward.reduce((s, c, i) => s + c * d[i], 0), d[2]) * 180 / Math.PI; };
const drive = (W, part) => Object.values(W.drives).find(d => d.part === part).name;
const above = (n, emergency) => ({W: prop.works({kind: 'engine', tell: !!STANDS[n].tell, night: true, emergency, open: false}), way: [1, 0, 0]}), under = key => ({W: below.works({says: key.replace('-', ' ').toUpperCase()}), way: [0, 1, 0]});

test('every order rung on an engine telegraph of the bridge reads the same below, and the answer the same above', () => {
  assert.equal(SECTORS, ENGINE, 'one table for both ends'); assert.ok(below.draw.toString().includes("dial(g, {kind: 'engine'"), 'and one drawing of it');
  const rung = new Set(); for (const l of LOOPS.filter(q => /^(main|emergency) /.test(q.name))) {
    const key = l.wheels.find(w => BELOW[w]), hands = l.wheels.filter(stand), emergency = /^emergency/.test(l.name), B = under(key); assert.ok(key && hands.length, l.name);
    for (const h of hands) { rung.add(h); for (const [angle, ...say] of ENGINE) for (const [part, there] of [['order', 'order'], ['answer', 'reply']]) {
      // The wire pays out at the wheel of the one end what the wheel of the other takes in.
      const A = above(h[0], emergency), a = part + h[1], down = part === 'order', wire = A.W.links.find(q => q.name === `${a}, wire fore`), pull = v => v[wire.rope[1]] - A.W.rest[wire.rope[1]];
      // An order starts above and goes down by the wire; an answer starts below and comes up by its own.
      const R = WHEEL[part], v = A.W.at(down ? angle : UNDER_WAY + (angle - UNDER_WAY) * R / wire.radius, {drive: drive(A.W, a)}), u = B.W.at(down ? UNDER_WAY + pull(v) * wire.winds / R * 180 / Math.PI : angle, {drive: drive(B.W, there)});
      const up = wordAt(leans(A.W, v, a, A.way)), low = wordAt(leans(B.W, u, there, B.way)); assert.equal(up, low, `${l.name}, ${say.join(' ')}: ${part}`); assert.equal(up, [angle, ...say].join(' '));
    } }
  }
  assert.deepEqual([...rung].sort(), Object.keys(STANDS).filter(n => STANDS[n].kind === 'engine').flatMap(n => [n + 'P', n + 'S']).sort(), 'every engine telegraph was tried, both handles');
});

test('by day and at every moment of the night both ends of a line stand on the same order', () => {
  for (const [key, n, emergency] of [['main-port', '1', false], ['main-starboard', '5', false], ['emergency-port', '3', true], ['emergency-starboard', '3', true]]) {
    const A = above(n, emergency), B = under(key), k = key.endsWith('port') && !key.endsWith('starboard') ? 'P' : 'S', seen = new Set();
    for (const t of [null, ...Array.from({length: 500}, (_, i) => i - 80), 5000]) { const v = A.W.turned(0, t), u = B.W.turned(0, t);
      for (const [a, b] of [['order' + k, 'order'], ['answer' + k, 'reply']]) { const p = leans(A.W, v, a, A.way), q = leans(B.W, u, b, B.way); assert.ok(Math.abs(p - q) < 1e-6, `${key} at ${t}: ${p} above, ${q} below`); seen.add(Math.round(p)); } }
    assert.ok(seen.has(Math.round(ORDER_OF.aheadFull)) && seen.has(0), `${key} was rung in the night`); assert.ok(Math.abs(leans(A.W, A.W.rest, 'order' + k, A.way) - ORDER_OF.aheadFull) < 1e-6, 'she steams full ahead by day');
  }
});

test('the small dial shows which way the engines really go', () => {
  // Without a log it is drawn at STOP, each hand level, out to its own side. AHEAD stands above, ASTERN below.
  const W = above('1', false).W, still = prop.works({kind: 'engine', tell: true, night: false, emergency: false, open: false}), seen = new Set();
  const lift = v => ['P', 'S'].map(k => { const part = 'tellhand' + k, tell = 'tell' + k, d = Object.values(still.drives).find(q => q.part === tell), base = Object.values(W.drives).find(q => q.part === tell); return along(still.place(still.at(base.rest + v[tell] * 180 / Math.PI, {drive: d.name}), part), [0, k === 'P' ? 1 : -1, 0])[2]; });
  for (const [t, rpm] of [[null, MAIN[0][1]], ...MAIN.map(([t], i) => { const mid = (t + (MAIN[i + 1]?.[0] ?? t + 60)) / 2; return [mid, null]; })]) {
    const way = rpm ?? MAIN.filter(([u]) => u <= t).at(-1)[1], [p, s] = lift(W.turned(0, t)); if (rpm === null && MAIN.some(([u]) => Math.abs(u - t) < .6)) continue;
    assert.equal(Math.sign(Math.round(p * 100)), Math.sign(way), `port hand at ${t}`); assert.equal(Math.sign(Math.round(s * 100)), Math.sign(way), `starboard hand at ${t}`); seen.add(Math.sign(way));
  }
  assert.ok(seen.has(1) && seen.has(0), 'ahead and stopped were both seen');
});

test('current for the lamps comes from the fuse box of the bridge, aft from the one under the poop', () => {
  for (const s of Object.values(STANDS)) { const [id] = by.get(s.id).needs; assert.ok(len(sub(line(id).at(-1), by.get(s.id).joints.light)) < .002, s.label); let e = by.get(id), n = 0; while (e?.path && n++ < 9) e = by.get(e.from[0]); assert.equal(e?.id, s.aft ? 'el/box/C-aftofP-p' : 'el/box/bridge', s.label); }
});
