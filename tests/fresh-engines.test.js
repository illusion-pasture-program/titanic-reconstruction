// The owner's notes 36, 37 and 47 to 50: engine casing, starting platform,
// gratings, stairs and pillars of the reciprocating engine room.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship, MATERIALS, sub, cross} from '../fresh/ship/core.mjs';
import {entryOf, lineOf} from '../fresh/ship/networks.mjs';
import {BELOW, WHEEL, wiresToDial} from '../fresh/ship/bridge/telegraph-lines.mjs';
import {plan, deckZ} from '../fresh/ship/plan.mjs';
import {FRAMES} from '../fresh/ship/steel.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import {lampKinds, wells} from '../fresh/ship/rooms/machinery-kit.mjs';
import {engines, PILLARS, HEAD, WIRE_BOX} from '../fresh/ship/rooms/machinery-engines.mjs';
import {pumpKinds, turbineRoom} from '../fresh/ship/rooms/machinery-turbine.mjs';
import {FLIGHTS, LANDINGS, DOORS, TURBINE} from '../fresh/ship/rooms/machinery-shaft.mjs';
import {LOW, UPPER} from '../fresh/ship/engine/galleries.mjs';
import {BOARDS} from '../fresh/ship/rooms/machinery-gauges.mjs';
import {flight} from '../fresh/ship/rooms/machinery-floors.mjs';
import {SECTORS} from '../fresh/ship/props/engine-telegraph.mjs';
import {FONT} from '../fresh/ship/props/_engine-letters.mjs';

const s = new Ship(); s.kinds = new Ship(); s.props = await loadProps();
s.part({id: 'machinery', name: 'Machinery', parent: 'ship', region: 'machinery', material: 'machPlate', evidence: 'The Shipbuilder 1911, Plates V to VIII', status: 'inferred'});
lampKinds(s); pumpKinds(s); engines(s);
const P = i => s.pos.slice(i * 3, i * 3 + 3), E = plan.machinery.drive.room;
const tris = test => { const out = []; for (const p of s.parts.filter(q => test.test(q.id))) for (let i = p.from; i < p.to; i += 3) out.push([0, 1, 2].map(k => P(s.idx[i + k]))); return out; };
// Heights at which a plumb line at x, y meets these faces.
const plumb = (list, x, y) => list.flatMap(([a, b, c]) => { const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) return []; const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d; return u < 0 || v < 0 || u + v > 1 ? [] : [u * a[2] + v * b[2] + (1 - u - v) * c[2]]; });
// What bears a man on the gratings: sheets that stand for themselves to the walker only.
const FOOT = s.placed.filter(p => p.kind === 'machinery/footing');
const bears = (x, y, z) => FOOT.some(({p, turn = 0, scale: [a, b]}) => { const c = Math.cos(turn), k = Math.sin(turn), u = (x - p[0]) * c + (y - p[1]) * k, v = (y - p[1]) * c - (x - p[0]) * k; return u >= 0 && v >= 0 && u <= a && v <= b && z - p[2] >= 0 && z - p[2] < .02; });

test('36: the ladders of the casing go from the cylinder tops to the boat deck without a gap', () => {
  let z = UPPER; for (const [y, from, to] of FLIGHTS) { assert.ok(Math.abs(from - z) < 1e-9, `starts at ${from}, not ${z}`); z = to; const l = LANDINGS.find(q => Math.abs(q.z - to) < 1e-9); assert.ok(l && y - .23 > l.y[0] && y + .23 < l.y[1], `no landing at the head of ${to}`); }
  assert.equal(z, deckZ('boat', 98.5));
  const mine = s.ladders.filter(l => l.id.startsWith('machinery/engine-casing/')); assert.equal(mine.length, FLIGHTS.length);
  for (const l of mine) { const a = Math.atan2(l.head[2] - l.foot[2], Math.hypot(l.head[0] - l.foot[0], l.head[1] - l.foot[1])) * 180 / Math.PI; assert.ok(a > 60 && a < 75, `${l.id} stands at ${a.toFixed(0)} degrees`); }
});
test('36: one looks up the shaft to the skylight, past nothing', () => {
  // Forward of the gallery on the after wall, which must reach the door at x 96.49. One stands on the
  // upper gallery: z 10.18 since it lies where the Elevation has it, 9.566 before.
  // At x 97.4 the exhaust of the starboard engine, 1.22 across and 2.2 off the middle (Plates
  // VII and VIII of The Shipbuilder), reaches in to y -1.59: there one stands beside it.
  const all = tris(/^machinery-er/); for (const x of [97.4, 98.3, 99.8]) for (const y of [x < 98 ? -1.5 : -1.7, -.9]) { const hits = plumb(all, x, y).filter(z => z > UPPER + .03 && z < 30.6); assert.deepEqual(hits, [], `at ${x}, ${y}`); }
});
test('36: every landing bears a man, and a man can reach each door of the plans', () => {
  const on = bears;
  for (const l of LANDINGS) for (const u of [.25, .5, .75]) assert.ok(on(l.x[0] + (l.x[1] - l.x[0]) * u, l.y[0] + (l.y[1] - l.y[0]) * u, l.z), l.id);
  for (const d of DOORS) assert.ok(on(d.x, d.side * 2.7, deckZ(d.deck, 98.5)), `${d.deck} ${d.side}`);
});
test('36: the ladders of the turbine casing keep within its walls on every deck', () => {
  assert.equal(TURBINE.flights.length, 5);
  for (const l of TURBINE.landings) {
    for (const d of ['E', 'D', 'C', 'B', 'A']) { const w = wells(d, 65.017, 81.382).find(h => h[0] > 75 && h[2] > 80); assert.ok(l.x[0] > w[0] && l.x[1] < w[2], `${l.id} in the well of ${d}`); if (d === l.id) assert.ok(-l.y[1] > w[1] + .06, l.id); }
    for (const [y, a, b] of TURBINE.flights) if (Math.abs(a - l.z) < 1e-9 || Math.abs(b - l.z) < 1e-9) assert.ok(y - .23 > l.y[0] && y + .23 < l.y[1], `a ladder beside landing ${l.id}`);
  }
});
test('37: four telegraphs, each with every order on it, facing the levers', () => {
  const t = s.placed.filter(p => /engine-telegraph/.test(p.kind)); assert.equal(t.length, 4); for (const p of t) assert.ok(Math.cos(p.turn) < -.99);
  const words = SECTORS.flatMap(q => q.slice(1)); for (const w of ['STOP', 'SLOW', 'HALF', 'FULL', 'STAND', 'BY', 'DEAD']) assert.ok(words.includes(w), w);
  for (const c of words.join('')) assert.ok(FONT[c], c);
});
// The wires as they should lie, by the lists: [dial, wire, its way from bulkhead K to the head of the dial].
const WIRES = Object.keys(BELOW).flatMap(key => { const w = lineOf(`signal/telegraph/${key}`).line, i = w.findIndex(p => p[0] < 102.41 && p[2] < 16.2); return wiresToDial(key, [[102.41, w[i][1], w[i][2]], ...w.slice(i)]).map(([n, way]) => [key, n, way]); });
const gap = (p, a, b) => { const d = b.map((v, k) => v - a[k]), t = Math.max(0, Math.min(1, p.reduce((q, v, k) => q + (v - a[k]) * d[k], 0) / (d.reduce((q, v) => q + v * v, 0) || 1))); return Math.hypot(...p.map((v, k) => v - a[k] - t * d[k])); };
const along = way => way.slice(1).flatMap((b, i) => { const a = way[i], n = Math.max(1, Math.ceil(Math.hypot(...b.map((v, k) => v - a[k])) / .04)); return Array.from({length: n + 1}, (_, j) => a.map((v, k) => v + (b[k] - v) * j / n)); });
test('37: all four wires of the lists are drawn at each dial, and each goes in over its own hand', () => {
  assert.equal(WIRES.length, 16); for (const key of Object.keys(BELOW)) assert.equal(entryOf(`signal/telegraph/${key}`).wires, WIRES.filter(w => w[0] === key).length, `${key}: as many as the list has`);
  const part = s.parts.find(p => p.id === 'machinery-er-controls'), rope = new Set(), mat = Object.keys(MATERIALS).indexOf('store/wire-rope'); assert.ok(part && mat >= 0);
  for (let i = part.from; i < part.to; i++) if (s.vmat[s.idx[i]] === mat) rope.add(s.idx[i]); const drawn = [...rope].map(P); assert.ok(drawn.length);
  const met = new Set(); for (const [key, n, way] of WIRES) for (const p of way) { const near = drawn.flatMap((q, i) => Math.hypot(...q.map((v, k) => v - p[k])) < .0032 ? [i] : []); assert.ok(near.length >= 4, `${key} ${n} is drawn at ${p.map(v => v.toFixed(3))}`); near.forEach(i => met.add(i)); }
  assert.equal(met.size, drawn.length, 'and no wire that is in no list');
  for (const [key, n, way] of WIRES) { const {at} = BELOW[key], end = way.at(-1), [what, side] = n.split('-');
    // The wire hangs from the rim of the wheel of its hand; the dial looks aft, so the right of the men is -y.
    assert.ok(Math.abs(Math.abs(end[1] - at[1]) - WHEEL[what]) < 1e-9, `${key} ${n}`); assert.equal(Math.sign(at[1] - end[1]), side === 'fore' ? 1 : -1); assert.equal(Math.sign(end[0] - at[0]), what === 'order' ? 1 : -1, 'the order goes in behind the answer');
    assert.ok(end[2] - at[2] > 1.646 && end[2] - at[2] < 1.672, 'in its stuffing, not over it'); }
});
test('37: the wires of the dials touch neither each other nor anything they pass', () => {
  const pts = WIRES.map(([key, n, way]) => [key, n, along(way), way]);
  for (const [i, [k, n, P0]] of pts.entries()) for (const [l, m, , way] of pts.slice(i + 1)) for (const p of P0) for (let j = 1; j < way.length; j++) assert.ok(gap(p, way[j - 1], way[j]) > .006, `${k} ${n} and ${l} ${m} at ${p.map(v => v.toFixed(2))}`);
  const near = []; for (const p of s.parts) { if (p.id === 'machinery-er-controls') continue; for (let i = p.from; i < p.to; i += 3) { const t = [0, 1, 2].map(k => P(s.idx[i + k])), lo = [0, 1, 2].map(k => Math.min(...t.map(q => q[k])) - .02), hi = [0, 1, 2].map(k => Math.max(...t.map(q => q[k])) + .02);
    if (hi[0] < 99 || lo[0] > 102.3 || hi[1] < -2 || lo[1] > 7.4 || hi[2] < 5.1) continue;
    const u = sub(t[1], t[0]), v = sub(t[2], t[0]), c = cross(u, v), L = Math.hypot(...c); if (L < 1e-9) continue; const N = c.map(q => q / L);
    for (const [k, n, P0] of pts) for (const q of P0) if (q[0] < 102.3 && !q.every((w, j) => w > WIRE_BOX[0][j] && w < WIRE_BOX[1][j]) && q.every((w, j) => w > lo[j] && w < hi[j])) { const h = N.reduce((a, w, j) => a + w * (q[j] - t[0][j]), 0); if (Math.abs(h) > .004) continue; /* twice the wire */ const f = q.map((w, j) => w - N[j] * h), inside = t.every((a, j) => { const b = t[(j + 1) % 3]; return cross(sub(b, a), sub(f, a)).reduce((e, w, z) => e + w * N[z], 0) > -1e-9; });
      if (inside || t.some((a, j) => gap(q, a, t[(j + 1) % 3]) < .004)) near.push(`${k} ${n}: ${p.id} at ${q.map(w => w.toFixed(2))}`); } } }
  assert.deepEqual([...new Set(near)].slice(0, 12), []);
});
test('47: no gauge without a name, a scale and a unit, and none in the air', () => {
  const names = Object.values(BOARDS).flat(2).map(q => q[0]); assert.equal(names.length, 16); assert.equal(new Set(names).size, 16);
  for (const [name, g] of Object.values(BOARDS).flat(2)) { assert.ok(g.says && g.hi > g.lo && (g.hi - g.lo) % g.by === 0, name); assert.ok(g.value >= g.lo && g.value <= g.hi, name); }
  const boards = s.placed.filter(p => p.kind === 'machinery/gauge-board'), x = PILLARS.at(-1).x; assert.equal(boards.length, 2);
  for (const p of s.placed.filter(q => /engine-gauge/.test(q.kind) && Math.abs(q.p[0] - x) < 1)) assert.ok(boards.some(b => Math.abs(Math.abs(p.p[0] - b.p[0]) - .010) < .001 && Math.abs(p.p[1]) < .75 && p.p[2] > 4.68 && p.p[2] < 5.85), 'a gauge off its board');
});
test('48: the gratings are open, and still bear a man', () => {
  for (const [x, y, z] of [[95.5, -1.03, UPPER], [84.9, .1, UPPER], [90, 1.9, LOW], [87.1, .6, LOW]]) assert.ok(bears(x, y, z), `no footing at ${x}, ${y}`);
  // The page never draws that sheet: at any size on the screen its near form stands for it, a chip.
  const K = Object.fromEntries(s.kinds.parts.map(p => [p.kind, p])), near = K['machinery/footing'].forms.near; assert.ok(near.px < .01); assert.equal(K[near.kind].to - K[near.kind].from, 6);
  assert.ok(!tris(/^machinery-er-(galleries|ladders)$/).some(t => t.every(p => p[2] === t[0][2]) && Math.abs((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1])) > .5), 'a sheet under the bars');
  assert.ok(s.placed.filter(p => /engine-grating/.test(p.kind)).length > 60);
});
test('49: the stairs to the cylinder tops keep clear of the platform beside them', () => {
  for (const f of E.flights.filter(q => /Cylinder/.test(q.id))) {
    const t = new Ship(); t.part({id: 'x', parent: 'ship', material: 'machPlate', evidence: 'test', status: 'inferred'}, g => flight(g, f, {inset: f.y > 0 ? [.06, .04] : [.04, .06], to: f.y > 0 ? [null, 1.48] : [-1.48, null], stop: f.y > 0 ? [1.55, null] : [null, 1.55]}));
    let least = 9; for (let i = 1; i < t.pos.length; i += 3) least = Math.min(least, Math.abs(t.pos[i])); assert.ok(least > .305, `comes to ${least.toFixed(3)}; the spine ends at .300`);
  }
});
test('36: the turbine casing leaves out the corner that the plans wall off on each deck', () => {
  turbineRoom(s); const walls = tris(/^machinery-tr-casing$/), D = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'], cut = plan.cuts.filter(c => c.name === 'Turbine' && c.corner && c.deck !== 'boat');
  assert.deepEqual(cut.map(c => c.corner.end).sort(), ['aft', 'forward', 'forward', 'forward', 'forward']); // G has it aft
  for (const c of cut) {
    const x = (c.a + c.b) / 2, z = deckZ(c.deck, x) + 1, aft = c.corner.end === 'aft'; assert.ok(D.includes(c.deck));
    const inside = walls.filter(t => t.some(p => p[2] < z) && t.some(p => p[2] > z)).filter(t => t.some(p => (aft ? p[0] < c.corner.x - .02 : p[0] > c.corner.x + .02) && p[1] > c.corner.y + .02));
    assert.equal(inside.length, 0, `${c.deck}: ${inside.length} faces of the wall stand in the corner, first ${inside[0]}`);
  }
});
test('50: each pillar stands at a frame and ends under its beam', () => {
  for (const p of PILLARS) { assert.ok(FRAMES.some(f => Math.abs(f.x - p.frame) < 1e-6) && Math.abs(p.x - p.frame) < .02); assert.ok(HEAD < deckZ('D', p.x) - .3); }
  const all = tris(/^machinery-er-galleries$/); for (const p of PILLARS) { const hits = plumb(all, p.x + .06, .05).filter(z => z > HEAD - .001); assert.ok(hits.length, 'no beam over the pillar'); }
});
