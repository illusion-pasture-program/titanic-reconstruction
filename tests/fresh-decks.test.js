// Heights of the decks, the frames and what stands on them.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {plan, deckZ, headAt, roomOf, rooms, stripsAt, frameX, DROP, FLOORS, PIERCED, PASSAGE, JOINTS, UNDER} from '../fresh/ship/plan.mjs';
import {SIDE, sideFace, clear, clearPanel, clearSoffit} from '../fresh/ship/section.mjs';
import {half} from '../fresh/ship/sheets.mjs';
import {seat, shown} from '../fresh/ship/lights-inside.mjs';
import {finer} from '../fresh/ship/finer.mjs';
import {MATERIALS} from '../fresh/ship/materials.mjs';
import {Ship, place} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {makeRaycaster} from '../fresh/crew/fast.mjs';

const FT = .3048, near = (a, b, e, what) => assert.ok(Math.abs(a - b) <= e, `${what}: ${a.toFixed(3)}, expected ${b.toFixed(3)}`);

test('F and G drop between bulkheads G and E as the builders’ offsets give them', () => {
  for (const x of [150, 160, 170, 183]) { near(deckZ('E', x) - deckZ('F', x), 10 * FT, .015, `E over F at ${x}`); near(deckZ('F', x) - deckZ('G', x), 7.5 * FT, .015, `F over G at ${x}`); }
  for (const x of [100, 130, 145, 186, 200]) { near(deckZ('E', x) - deckZ('F', x), 8.5 * FT, .015, `E over F at ${x}`); near(deckZ('F', x) - deckZ('G', x), 8 * FT, .015, `F over G at ${x}`); }
});

test('the steps stand on bulkheads that close them', () => {
  for (const [d, below] of [['F', 'G'], ['G', 'tankTop']]) for (const x of [DROP[d].a, DROP[d].b]) {
    const hi = Math.max(deckZ(d, x - .01), deckZ(d, x + .01)), lo = Math.min(deckZ(d, x - .01), deckZ(d, x + .01)); assert.ok(hi - lo > .25, `${d} has no step at ${x}`);
    const wall = plan.bulkheads.filter(b => [d, below].includes(b.d) && Math.abs(b.a[0] - x) < .01 && b.z0 < lo + .02 && b.h0 > hi - .02), wide = wall.reduce((s, b) => s + Math.abs(b.b[1] - b.a[1]), 0);
    assert.ok(wide > 15, `${d} at ${x}: bulkheads close ${wide.toFixed(1)} m of the step`);
  }
});

test('everything marked on F and G stands on its deck', () => {
  for (const d of ['F', 'G']) for (const i of plan.houses[d].items) if (Number.isFinite(i.z) && stripsAt(d, i.x).length) near(i.z, deckZ(d, i.x), .06, `${i.kind} on ${d} at ${i.x}`);
  for (const b of plan.bulkheads) if (b.d === 'F' && b.a[0] > 149 && b.a[0] < 183 && b.z0 < 12) near(b.z0, deckZ('F', b.a[0]), .05, `bulkhead on F at ${b.a[0]}`);
  for (const r of plan.runs) if (r.c && 'FG'.includes(r.from)) { const p = r.c.flights[0].start; near(r.c.flights[0].lo, deckZ(r.from, p[0]), .12, `foot of stair ${r.id}`); }
  const p = plan.baths.pool; near(p.rim[1], deckZ('F', p.x), .3, 'rim of the bath'); assert.ok(p.bottom > deckZ('G', p.x) + .1, 'the bath clears G deck');
  for (const r of rooms) if (r.d === 'F' && r.box?.[0] >= DROP.F.a - .01 && r.box?.[2] <= DROP.F.b + .01) near(r.height, headAt('F', roomOf(r.id).mid[0]) - deckZ('F', roomOf(r.id).mid[0]), .01, r.id);
});

test('no room has a floor that slopes over a step', () => {
  for (const r of rooms) if ('FG'.includes(r.d)) { const {box, floor} = roomOf(r.id); if (box[0] > 140 && box[2] < 192) near(floor(box[0]), floor(box[2]), .02 * (box[2] - box[0]) + .03, `ends of ${r.id}`); }
});

test('frames are asked for by name', () => {
  near(frameX('1F') - frameX('1A'), .9144, .002, 'one space about midships'); near(frameX('157F'), 259.081, .002, 'the last frame forward');
  near(frameX('60F'), DROP.F.b, .02, 'bulkhead E stands on 60F'); near(frameX('22F'), DROP.G.a, .02, 'bulkhead G on 22F');
  for (const no of ['0A', '0F', '158F', '150A', '12']) assert.throws(() => frameX(no), /No frame/);
  const crew = JSON.parse(readFileSync(new URL('../fresh/crew/runs/hull.json', import.meta.url))).frames;
  for (const k in crew) assert.equal(frameX(k), crew[k], `frame ${k} differs from the table of hull`);
});

test('watertight doors stand level with the plates and their bulkheads are cut to them', () => {
  const base = {M: FLOORS.turbineAft, L: FLOORS.engine, K: FLOORS.engine};
  for (const w of plan.machinery.doors) {
    if ('ON'.includes(w.ref)) continue; near(w.base, base[w.ref] ?? FLOORS.stokehold, .001, `sill of ${w.ref}`);
    const at = plan.bulkheads.filter(b => b.d === 'tankTop' && Math.abs(b.a[0] - w.x) < .01 && b.a[0] === b.b[0] && Math.min(b.a[1], b.b[1]) < w.y && Math.max(b.a[1], b.b[1]) > w.y);
    for (const b of at) assert.ok(b.h0 <= w.base + .01 || b.z0 >= w.base + w.height - .01, `plating across door ${w.ref}`);
  }
});

test('the sections agree with the frames, the beams and the sale list', () => {
  assert.ok(SIDE.face >= SIDE.plate + SIDE.frame, 'the lining covers the frames'); assert.equal(sideFace('C'), SIDE.face); assert.equal(sideFace('A'), .15);
  near(clear('D', 'flat'), 2.81, .01, 'saloon'); near(clearPanel('A', 'hall'), 2.77, .01, 'stair hall on A'); near(clear('B', 'flat'), 2.429, .003, 'restaurant: the beams under A are 7 in, .178. It was 2.455 while the section took them for .152');
  near(clear('F', 'bare', 165) - clear('F', 'bare', 130), DROP.F.by, .02, 'F gains what it drops');
  for (const d of ['A', 'B', 'C', 'D', 'E']) assert.ok(clearSoffit(d) >= 2, `a soffit fits on ${d}`);
});

test('the opening over the grand staircase is clear up to its glass', async () => {
  const s = new Ship(); await assemble(s, {only: ['hull', 'front', 'upper', 'stairs']});
  for (const [x, y] of [[161.7, .5], [160, 1.2], [163.4, -1.5]]) for (const p of s.parts) if (!/dome|light/.test(p.id)) for (let t = p.from; t < p.to; t += 3) {
    const [a, b, c] = [0, 1, 2].map(k => s.idx[t + k] * 3).map(v => [s.pos[v], s.pos[v + 1], s.pos[v + 2]]), z = (a[2] + b[2] + c[2]) / 3; if (z < 29.5 || z > 31.3) continue; // over that the dome itself begins
    const side = (p, q) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]), u = [side(a, b), side(b, c), side(c, a)];
    assert.ok(!(u.every(v => v > 1e-9) || u.every(v => v < -1e-9)), `${p.id} closes the dome at ${x}, ${y}, ${z.toFixed(2)}`);
  }
});

test('a straight stair has a tread or the deck under every step', async () => {
  const s = new Ship(); await assemble(s, {only: ['hull', 'cabins']}); let n = 0;
  for (const r of plan.runs) {
    const p = s.byId.get('cabins/stairs/' + r.id.replace('/', '-')); if (!p) continue;
    for (const f of r.c.flights) {
      const L = Math.hypot(f.finish[0] - f.start[0], f.finish[1] - f.start[1]); if (L < .1) continue; n++;
      const x = f.finish[0] - (f.finish[0] - f.start[0]) / L * .06, y = f.finish[1] - (f.finish[1] - f.start[1]) / L * .06; let top = -9;
      for (let t = p.from; t < p.to; t += 3) { const [a, b, c] = [0, 1, 2].map(k => s.idx[t + k] * 3).map(v => [s.pos[v], s.pos[v + 1], s.pos[v + 2]]), side = (m, q) => (q[0] - m[0]) * (y - m[1]) - (q[1] - m[1]) * (x - m[0]), u = [side(a, b), side(b, c), side(c, a)]; if (u.every(v => v >= 0) && u.some(v => v > 1e-9) || u.every(v => v <= 0) && u.some(v => v < -1e-9)) top = Math.max(top, a[2], b[2], c[2]); }
      assert.ok(f.hi - top < .28, `${r.id}: ${(f.hi - top).toFixed(2)} m down before the top`);
    }
  }
  assert.ok(n > 25, `${n} flights looked at`);
});

// Does anything of the parts named by `of` cross the segment p to q?
const raycasters = new WeakMap();
function crosses(s, of, p, q) {
  let rc = raycasters.get(s); if (!rc) { rc = makeRaycaster(s); raycasters.set(s, rc); }
  return rc.crosses(of, p, q);
}
const hull = (async () => { const s = new Ship(); await assemble(s, {only: ['hull']}); return s; })();

test('shafts and steam pipes pass through the bulkheads, and the flood still finds them whole', async () => {
  const s = await hull; assert.equal(PIERCED.length, 24); // shafts, main steam, and the exhaust through L
  for (const h of PIERCED) {
    assert.equal(h.passes, false, h.what); assert.ok(h.closes, h.what);
    const over = plan.bulkheads.filter(b => !/^Doorway/.test(b.id) && Math.abs(b.a[0] - h.x) < .02 && Math.abs(b.b[0] - h.x) < .02 && (b.a[1] - h.y) * (b.b[1] - h.y) < 0 && b.z0 < h.z && b.h0 > h.z);
    assert.ok(over.length, `${h.what} at ${h.x}, ${h.y} meets no bulkhead`);
    for (const [a, b] of [[0, 0], [h.r * .8, 0], [0, -h.r * .8]]) assert.equal(crosses(s, /^hull\/bulkheads/, [h.x - .1, h.y + a, h.z + b], [h.x + .1, h.y + a, h.z + b]), '', `${h.what} at ${h.x}, ${h.y}`);
    assert.ok(crosses(s, /^hull\/bulkheads/, [h.x - .1, h.y + h.r * 1.15 + .02, h.z], [h.x + .1, h.y + h.r * 1.15 + .02, h.z]), `the plate goes on beside ${h.what} at ${h.x}`);
  }
});

test('the firemen’s passage runs through bulkhead C and its shaft up to G', async () => {
  const s = await hull, C = 215.83, z = deckZ('tankTop', C) + 1;
  assert.equal(crosses(s, /^hull\//, [C - .5, 0, z], [C + .5, 0, z]), '', 'the way through C');
  assert.ok(crosses(s, /^hull\/bulkheads/, [C - .5, PASSAGE.half + .3, z], [C + .5, PASSAGE.half + .3, z]), 'C stands beside the passage'); assert.ok(crosses(s, /^hull\/bulkheads/, [C - .5, 0, PASSAGE.head + .2], [C + .5, 0, PASSAGE.head + .2]), 'and over it');
  const {a, b, half} = PASSAGE.shaft; for (const y of [-half + .2, 0, half - .2]) assert.equal(crosses(s, /^deck\//, [(a + b) / 2, y, 2.2], [(a + b) / 2, y, deckZ('G', a) - .4]), '', `a floor closes the shaft at y ${y}`);
});

test('the root of a shaft bossing ends at the shell', async () => {
  const s = await hull, p = s.byId.get('hull/bossings'); let n = 0;
  for (let t = p.from; t < p.to; t++) { const v = s.idx[t] * 3, [x, y, z] = [s.pos[v], s.pos[v + 1], s.pos[v + 2]]; if (Object.keys(MATERIALS)[s.vmat[s.idx[t]]] !== 'antifoul') continue; n++; assert.ok(Math.abs(y) > half(x, z) - .065 /* .06 deep, for the drawn plate lies up to .014 within the lines and a gap showed */,`${(half(x, z) - Math.abs(y)).toFixed(2)} inside at ${x.toFixed(1)}`); }
  assert.ok(n > 1000);
});

test('no stiffener stands before a watertight door, and none on the face its gear hangs on', async () => {
  const s = await hull, {HAND} = await import('../fresh/ship/bulkhead-sides.mjs');
  // In the doorway on neither face; over it, where the plate is raised, on the side of the gear. On the other face
  // they stand over it on a header (fresh-tunnels.test.js, note 130).
  for (const w of plan.machinery.doors) for (const k of [-1, 1]) for (const y of [-.4, 0, .4]) for (const z of [.4, 1.2, ...k === HAND(w) ? [w.height + .5] : []]) assert.equal(crosses(s, /^hull\/bulkheads/, [w.x + k * .4, w.y + y * w.width, w.base + z], [w.x + k * .06, w.y + y * w.width, w.base + z]), '', `door ${w.ref} at y ${w.y}, side ${k}`);
  const {lines, stiffening} = await import('../fresh/ship/bulkhead-bars.mjs'); let n = 0;
  for (const l of lines()) { const w = plan.machinery.doors.find(w => Math.abs(w.x - l.x) < .02); if (w) for (const b of stiffening(l).bars) { n++; assert.equal(b.k, -HAND(w), `${l.id}: a stiffener on the side of the gear`); } } assert.ok(n > 100);
});

test('no beam of G crosses a coal bunker, and beams hang close under the plate', () => {
  const runs = JSON.parse(readFileSync(new URL('../fresh/crew/runs/hull.json', import.meta.url))).runs.filter(r => r.what === 'beam');
  // The beams of the raised roofs hang under a roof, not under a deck: fresh-under measures each of them.
  for (const r of runs) { const [d] = r.id.split('/').slice(2), [x, , z] = r.path[0]; if (d === 'roof') continue; near(deckZ(d, x) - z - r.size[1] / 2, UNDER, .002, r.id); if (d === 'G') assert.ok(!plan.machinery.bunkers.some(b => x > b.t.a && x < b.t.b), r.id); }
  // One number for list and rooms (#2506): RMG 20503, 20504, H1550.
  near(clear('E', 'bare'), 2.389, .005, 'under the beams of E'); near(clear('F', 'bare', 130), 2.237, .005, 'and of F');
});

test('a box with a bevel is closed at its corners', () => {
  const s = new Ship(); s.part({id: 'x', name: 'x', parent: 'ship', material: 'white', evidence: 'x', status: 'inferred'}, g => g.box([0, 0, 0], [1, .4, .3], {bevel: .02, step: 9}));
  const edges = new Map(), at = i => [0, 1, 2].map(k => s.pos[i * 3 + k].toFixed(5)).join();
  for (let t = 0; t < s.idx.length; t += 3) for (let k = 0; k < 3; k++) { const e = [at(s.idx[t + k]), at(s.idx[t + (k + 1) % 3])]; edges.set(e.join('>'), (edges.get(e.join('>')) ?? 0) + 1); }
  for (const e of edges.keys()) assert.ok(edges.has(e.split('>').reverse().join('>')), `open edge ${e}`);
});

test('the grain of a reveal runs along its longer side', () => {
  const s = new Ship(); s.part({id: 'x', name: 'x', parent: 'ship', material: 'white', evidence: 'x', status: 'inferred'}, g => g.panel([0, 0], [3, 0], 0, 2.4, {thickness: .1, openings: [{a: 1, b: 2, lo: 0, hi: 2}]}));
  let n = 0; for (let t = 0; t < s.idx.length; t += 3) { const v = [0, 1, 2].map(k => s.idx[t + k]), P = k => v.map(i => s.pos[i * 3 + k]), span = a => Math.max(...a) - Math.min(...a); if (span(P(1)) < .05) continue; n++; near(span(v.map(i => s.uv[i * 2 + 1])), Math.max(span(P(0)), span(P(2))), .001, 'v along the reveal'); }
  assert.ok(n > 6);
});

test('a surface close to a lamp gets small triangles, whole and in its own part', () => {
  const s = new Ship(); s.part({id: 'a', name: 'a', parent: 'ship', material: 'white', evidence: 'x', status: 'inferred'}, g => { g.quad([0, 0, 0], [0, 3, 0], [3, 0, 0], {step: 1.5}); g.lamp([1.4, 1.3, -.16], [1, 1, 1], 1); });
  s.part({id: 'b', name: 'b', parent: 'ship', material: 'white', evidence: 'x', status: 'inferred'}, g => g.quad([9, 0, 0], [0, 3, 0], [3, 0, 0], {step: 1.5}));
  const area = id => { const p = s.byId.get(id); let sum = 0, most = 0; for (let t = p.from; t < p.to; t += 3) { const [a, b, c] = [0, 1, 2].map(k => s.idx[t + k] * 3), w = ((s.pos[b] - s.pos[a]) * (s.pos[c + 1] - s.pos[a + 1]) - (s.pos[b + 1] - s.pos[a + 1]) * (s.pos[c] - s.pos[a])) / 2; sum += w; if (Math.hypot(...[0, 1].map(k => (s.pos[a + k] + s.pos[b + k] + s.pos[c + k]) / 3 - [1.4, 1.3][k])) < .2) most = Math.max(most, Math.abs(w)); } return [sum, most, (p.to - p.from) / 3]; };
  const [sum] = area('a'), far = area('b'), {more} = finer(s), now = area('a');
  assert.ok(sum < 0, 'the face looks down'); near(now[0], sum, 1e-6, 'area'); assert.ok(now[1] < .03, `triangles of ${now[1]} beside the lamp`); assert.ok(more > 20 && more < 300, `${more} more`); assert.deepEqual(area('b'), far);
});

test('a floor round a chair near a side light gets small triangles, and only there', () => {
  const made = ports => {
    const s = new Ship(), facts = {material: 'white', evidence: 'x', status: 'inferred'};
    s.kind('stool', facts, g => g.box([-.2, -.2, 0], [.2, .2, .45], {step: 9}));
    s.part({id: 'floor', name: 'x', parent: 'ship', ...facts}, g => { g.quad([0, 0, 0], [12, 0, 0], [0, 4, 0], {step: 1}); g.put('stool', 2, 2, 0); g.put('stool', 11, 2, 0); if (ports) g.port([2, 4, 1.5], [0, -1, 0], .15); });
    return [s, finer(s)];
  };
  assert.equal(made(false)[1].more, 0, 'no daylight, no change');
  const [s, {feet}] = made(true), longest = (x, r) => { let most = 0; for (let t = 0; t < s.idx.length; t += 3) for (let k = 0; k < 3; k++) { const [a, b] = [s.idx[t + k] * 3, s.idx[t + (k + 1) % 3] * 3]; if (Math.hypot(s.pos[a] - x, s.pos[a + 1] - 2) < r) most = Math.max(most, Math.hypot(...[0, 1, 2].map(q => s.pos[a + q] - s.pos[b + q]))); } return most; };
  assert.ok(feet > 60 && feet < 1000, `${feet} more`); assert.ok(longest(2, .5) <= .201, `a side of ${longest(2, .5)} beside the stool`); assert.ok(longest(11, .5) > .9, 'far from the light the floor stays as it was');
});

test('the windows of the first-class entrance are round-headed outside too', async () => {
  const s = new Ship(); await assemble(s, {only: ['front']});
  const x = 160.815, z = deckZ('boat', x) + .684, at = (dx, h) => crosses(s, /^front\/entrance-house/, [x + dx, 8.6, z + h], [x + dx, 8.395, z + h]);
  assert.ok(at(.35, 1.55), 'the wall closes the corner over the arch'); assert.equal(at(.1, 1.45), '', 'the light is open to its glass'); assert.ok(at(.45, .8), 'wall beside it');
});

test('the gymnasium windows are cut round into the plating outside', async () => {
  const s = new Ship(); await assemble(s, {only: ['hull', 'front', 'cabins']});
  const x = 144.176, z = deckZ('boat', x), at = (dx, h) => crosses(s, /^cabins\/boat\/out/, [x + dx, -8.8, z + h], [x + dx, -8.3, z + h]);
  assert.ok(at(-.34, 2.34), 'no square hole behind the round head'); assert.equal(at(0, 1.6), '', 'the light is open'); assert.equal(at(-.2, 2.2), '', 'the head is open');
  // The walls of the wheelhouse stopped .22 short of its ceiling.
  for (const y of [3.033, -3.033]) for (const h of [1.5, 2.3, 2.42]) assert.ok(crosses(s, /^cabins\/boat\/boat-wheelhouse/, [194.7, y * .9, deckZ('boat', 194.7) + h], [194.7, y * 1.03, deckZ('boat', 194.7) + h]), `the wall of the wheelhouse stands at y ${y}, ${h} up`);
  // The officers' roof ran on into the wheelhouse as a second, lower ceiling.
  for (const u of [194.4, 195, 197]) assert.equal(crosses(s, /^front\/quarters-roof/, [u, .7, deckZ('boat', u) + 1.5], [u, .7, deckZ('boat', u) + 2.4]), '', `nothing hangs under the ceiling of the wheelhouse at ${u}`);
});

test('no plate stands before the windows of the private promenades', async () => {
  const s = new Ship(); await assemble(s, {only: ['hull', 'front']});
  const wins = plan.houses.B.walls.filter(w => /private-promenade/.test(w.room) && w.opening?.type === 'window' && Math.abs(w.p[1]) > 13.7); assert.ok(wins.length > 15);
  for (const w of wins) { const x = (w.p[0] + w.q[0]) / 2, k = Math.sign(w.p[1]), z = deckZ('B', x) + 1.5; assert.equal(crosses(s, /^front\/b-side/, [x, k * 14.2, z], [x, k * 13.2, z]), '', `window at ${x.toFixed(2)}`); }
  assert.ok(crosses(s, /^front\/b-side/, [160.2, 14.2, deckZ('B', 160) + 1.5], [160.2, 13.2, deckZ('B', 160) + 1.5]), 'the plate stands forward of them');
});

test('no room has walls or trim longer than itself', async () => {
  const s = new Ship(), long = []; await assemble(s, {only: ['hull', 'cabins']});
  for (const r of rooms) {
    const p = s.byId.get(`cabins/${r.d}/${r.id}`); if (!p) continue;
    const {ring} = roomOf(r.id), b = [0, 1].map(k => [Math.min(...ring.map(q => q[k])), Math.max(...ring.map(q => q[k]))]); let over = 0;
    // The outline is that of the deck. Two things go past it, and only these. A room at the
    // ship's side reaches the plating, which falls out over the deck. And the box of a side
    // light is as wide as the flange of the light, behind the lining, where the plan has a
    // partition nearer than that: lights-inside.mjs.
    const boxes = [...shown(s)].filter(([, o]) => o.by === p.id && !o.bare).map(([key]) => seat(plan.ports.find(q => q.id + (q.y > 0 ? '+' : '-') === key)));
    const boxed = (x, y, z) => boxes.some(q => Math.abs(x - q.at[0]) < q.plate[0] + Math.abs(Math.cos(q.turn) * Math.sin(q.lean * Math.PI / 180)) * q.plate[2] + .005 && z > q.at[2] + q.plate[1] - .02 && z < q.at[2] + q.plate[2] + .02 && y * q.at[1] > 0 && Math.abs(y) > half(x, deckZ(r.d, x) + .05) - .15 - .02);
    for (let t = p.from; t < p.to; t++) {
      const [x, y, z] = [0, 1, 2].map(k => s.pos[s.idx[t] * 3 + k]), side = Math.max(...b[1].map(Math.abs)) > half(x, deckZ(r.d, x) + .05) - .3 ? half(x, z) : 0;
      if (!boxed(x, y, z)) over = Math.max(over, b[0][0] - x, x - b[0][1]);
      over = Math.max(over, Math.min(b[1][0], b[1][0] < 0 ? -side : 0) - y, y - Math.max(b[1][1], b[1][1] > 0 ? side : 0));
    }
    // Two rooms on E share a wall that the plan draws .12 outside of one of them.
    if (over > .08) long.push(`${r.id} ${over.toFixed(3)}`);
  }
  assert.deepEqual(long, []);
  // Where a passage goes round the corner of a room, its two walls meet in one edge. They stopped 2 mm short of each
  // other, and at 784 corners a line of daylight stood there (walk-2, 170).
  const cells = new Map(), key = (d, x, y) => `${d} ${Math.floor(x * 2)} ${Math.floor(y * 2)}`, ways = new Set(s.parts.filter(p => /^cabins\/[^/]+\/way-/.test(p.id)).map(p => s.parts.indexOf(p))), slits = []; let met = 0;
  for (let v = 0; v < s.vpart.length; v++) { if (!ways.has(s.vpart[v]) || Math.abs(s.nrm[3 * v + 2]) > .05) continue; const d = s.parts[s.vpart[v]].id.split('/')[1], k = key(d, s.pos[3 * v], s.pos[3 * v + 1]); (cells.get(k) ?? cells.set(k, []).get(k)).push(v); }
  for (const r of rooms) { if (r.d === 'boat' || !r.ring) continue; const R = roomOf(r.id).ring; R.forEach(([x, y], i) => {
    const u = [R[(i + R.length - 1) % R.length], R[(i + 1) % R.length]].map(o => { const l = Math.hypot(o[0] - x, o[1] - y) || 1; return [(o[0] - x) / l, (o[1] - y) / l]; }); if (Math.abs(u[0][0] * u[1][0] + u[0][1] * u[1][1]) > .01) return;
    const near = [-.5, 0, .5].flatMap(a => [-.5, 0, .5].flatMap(b => cells.get(key(r.d, x + a, y + b)) ?? [])).filter(v => { const up = s.pos[3 * v + 2] - deckZ(r.d, x); return Math.hypot(s.pos[3 * v] - x, s.pos[3 * v + 1] - y) < .13 && (Math.abs(up - .5) < .05 || Math.abs(up - 1.25) < .05); }); // two rows of the wall itself: skirting, dado and cornice stand out before it
    // The end of each face: of those that look along `n`, the one that reaches farthest beyond the corner.
    const end = (n, on) => { let best = null, far = 0; for (const v of near) { const [px, py] = [s.pos[3 * v] - x, s.pos[3 * v + 1] - y], reach = px * on[0] + py * on[1]; if (s.nrm[3 * v] * n[0] + s.nrm[3 * v + 1] * n[1] > .99 && reach > far) { far = reach; best = [px, py, s.materials?.[s.vmat[v]]?.name ?? s.vmat[v], s.pos[3 * v + 2] - deckZ(r.d, x)]; } } return best; };
    const m = u.map(q => [-q[0], -q[1]]), a = end(m[1], m[0]), b = end(m[0], m[1]); if (!a || !b) return; met++; const gap = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap > .0008 && gap < .02) slits.push(`${r.d} ${r.id} ${x} ${y} ${gap.toFixed(4)}: ${[a, b].map(q => q.map(v => v.toFixed?.(3) ?? v).join(' ')).join(' and ')}`); }); }
  assert.ok(met > 300, `${met} corners looked at`); assert.deepEqual(slits, []);
});

test('the well of the after staircase bows aft on A and not on B', async () => {
  const s = await hull, on = (d, x, y) => crosses(s, new RegExp(`^deck/${d}$`), [x, y, deckZ(d, x) + .3], [x, y, deckZ(d, x) - .3]);
  // A round bow of radius 3.155 (plan.mjs), not the squarer one first drawn: its shoulder is deck.
  for (const [x, y] of [[88, 0], [88.95, 2.1], [90, 3]]) for (const k of [1, -1]) assert.equal(on('A', x, y * k), '', `A is open at ${x}, ${y * k}`);
  for (const k of [1, -1]) assert.ok(on('A', 88.4, 2.5 * k), `A is whole at 88.4, ${2.5 * k}`);
  const c = plan.cuts.find(c => c.deck === 'A' && c.name === 'aftGrand'); assert.equal(c.a, Math.min(...c.outline.map(p => p[0]))); assert.equal(plan.cuts.find(c => c.deck === 'B' && c.name === 'aftGrand').a, 89.204);
});

test('hawse pipes, chain pipes and the anchor’s well are open through shell and deck', async () => {
  const s = new Ship(); await assemble(s, {only: ['hull', 'front']}); const z = deckZ('B', 253) + .47;
  const side = (x, h, k) => crosses(s, /^hull\/(black|white|inside)$/, [x, k * 6, h], [x, 0, h]), deck = (x, y) => crosses(s, /^front\/forecastle$/, [x, y, z + 1], [x, y, z - 1.2]);
  for (const k of [1, -1]) {
    // An oval 2.1 high that leans, head abaft: st0061 and h1712 on the bare rim (HAWSE in cargo.mjs).
    for (const [x, h] of [[254.22, 20.92], [253.98, 21.8], [254.46, 20.05], [254.5, 20.92]]) assert.equal(side(x, h, k), '', `the shell is open at ${x}, ${h}`);
    for (const [x, h] of [[253.87, 22.3], [253.87, 19.6], [255, 20.92], [253.4, 20.92], [250, 20.85], [256, 21]]) assert.ok(side(x, h, k), `the shell is whole at ${x}, ${h}`);
    for (const [x, y] of [[253.4, 1.75], [243.74, 1.57], [255, 1]]) assert.equal(deck(x, y * k), '', `the deck is open at ${x}, ${y}`);
    for (const [x, y] of [[252.7, 1.75], [244.3, 1.57], [255.5, 1.7], [250, 1]]) assert.ok(deck(x, y * k), `the deck is whole at ${x}, ${y}`);
  }
});

test('the small houses round funnel 4 have roofs as high as their walls and doors under them', () => {
  const H = plan.houses.boat;
  for (const id of ['games-store', 'deck-store', 'fan-flat', 'fan-forward']) {
    const r = H.roofs.find(r => r.id === id); near(r.rise, 2.816, .001, id);
    for (const w of H.walls.filter(w => w.room === id)) { assert.equal(w.rise, r.rise, id); if (w.opening) assert.ok(r.floorRise + (w.opening.sill ?? 0) + w.opening.height < r.rise, `door of ${id}`); }
  }
});

test('a door at the head of a casing ladder opens level with the deck or roof before it and the landing behind', () => {
  for (const f of plan.fidleys) {
    const out = deckZ('boat', f.exit) + (f.room === 2 || f.room === 3 ? plan.houses.boat.platforms.find(p => p.id === 'boat-lounge-raised-roof').rise : 0), top = f.floors.find(q => q.d === 'boat');
    near(top.z, out, .03, `landing of ${f.id}`); near(f.runs.at(-1).b, out, .03, `head of the ladder of ${f.id}`);
    const w = plan.houses.boat.walls.find(w => w.opening?.type === 'door' && /^uptake/.test(w.room) && Math.abs((w.opening.start + w.opening.end) / 2 - f.exit) < .1 && w.p[1] > 0); if (!w) continue;
    near(deckZ('boat', f.exit) + w.opening.sill, out, .03, `sill of ${f.id}`); assert.ok(w.opening.sill + w.opening.height < w.rise - .03, `head of the door of ${f.id}`);
  }
});

test('the carpenter’s door opens on the lobby and not on the quartermasters', () => {
  const doors = id => roomOf(id).walls.flatMap(w => w.openings.filter(o => o.type === 'door').map(o => [w.p[1] === w.q[1] ? 'across' : 'along', +(o.b - o.a).toFixed(2)]));
  assert.deepEqual(doors('e-carpenter-and-joiner-quarters'), [['across', .6]]); assert.deepEqual(doors('e-quartermasters-quarters'), [['along', .72]]);
});

test('no deck comes through the plating at the counter', async () => {
  const s = await hull;
  // Straight up and down through the deck, just outside the lines and at the plating's own flats.
  for (const k of [1, -1]) for (let x = -4; x < 40; x += 1.3) for (const off of [-.015, .01, .06]) {
    const z = deckZ('C', x), y = k * (half(x, z) + off);
    assert.equal(crosses(s, /^deck\/C(\/open)?$/, [x, y, z + .05], [x + .001, y, z - .2]), '', `C deck at x ${x.toFixed(1)}, ${off} outside`);
  }
});

test('both expansion joints are covered on decks and sides, and stand before no window', async () => {
  const s = await hull;
  const [AFT, FORE] = JOINTS.at;
  for (const [n, x, y, d] of [['aft', AFT, 12, 'boat'], ['fore', FORE, 12, 'boat'], ['aft', AFT, 12, 'A'], ['fore', FORE, 12, 'A']]) for (const k of [1, -1]) assert.ok(crosses(s, new RegExp(`^hull/joint-${n}$`), [x, y * k, deckZ(d, x) + .1], [x, y * k, deckZ(d, x) - .02]), `${n} on ${d}`);
  for (const [n, x, y] of [['aft', AFT, 13.83], ['fore', FORE, 13.84]]) for (const k of [1, -1]) assert.ok(crosses(s, new RegExp(`^hull/joint-${n}$`), [x, k * (y + .1), deckZ('B', x) + 1.3], [x, k * (y - .1), deckZ('B', x) + 1.3]), `${n} on the side of B`);
  for (const d of ['A', 'B', 'boat']) for (const w of plan.houses[d].walls) if (w.opening && Math.abs(w.p[1] - w.q[1]) < .02) for (const x of JOINTS.at) {
    const a = Math.min(w.p[0], w.q[0]), b = Math.max(w.p[0], w.q[0]), m = Math.max(a, Math.min(b, x)); if (Math.abs(m - x) > .12) continue;
    for (const k of [-.2, .2]) assert.equal(crosses(s, /^hull\/joint/, [m, w.p[1], deckZ(d, x) + 1.4], [m, w.p[1] + k, deckZ(d, x) + 1.4]), '', `${w.opening.type} on ${d} at ${m.toFixed(2)}, ${w.p[1]}`);
  }
});

test('ladders are written in ship coordinates and bad ones refused', () => {
  const s = new Ship(), ok = {id: 'a', foot: [0, 0, 0], head: [0, 0, 5], wide: .4, side: [1, 0]};
  s.part({id: 'x', name: 'x', parent: 'ship', material: 'white', evidence: 'x', status: 'inferred'}, g => {
    g.at(place(10, 2, 3, Math.PI / 2), () => g.ladder(ok));
    const no = (o, re) => assert.throws(() => g.ladder({...ok, id: 'b', ...o}), re);
    no({id: 'a'}, /of its own/); no({head: [0, 0, 0]}, /no higher/); no({wide: .1}, /under .2/); no({side: [1, 1]}, /one long/); no({head: [9, 0, 5]}, /stair/); no({head: [1, 0, 5]}, /way it climbs/);
    g.ladder({...ok, id: 'c', head: [-1, 0, 5]});
  });
  const l = s.ladders[0]; near(l.foot[0], 10, 1e-6, 'foot'); near(l.head[2], 8, 1e-6, 'head'); near(l.side[1], 1, 1e-6, 'side'); assert.equal(l.part, 'x'); assert.equal(s.ladders.length, 2);
});

// Asked by rule and not by place (#2065): daylight ran in along a wall higher than its roof.
test('no wall in a house of the boat deck stands above the roof over it, and the higher house next door is closed', async () => {
  const s = new Ship(), high = new Map(); await assemble(s, {only: ['hull', 'front', 'upper', 'cabins']});
  const roofs = plan.houses.boat.roofs, over = (x, y) => roofs.filter(r => x > r.a && x < r.b && y > r.lo && y < r.hi).sort((p, q) => (p.b - p.a) * (p.hi - p.lo) - (q.b - q.a) * (q.hi - q.lo))[0];
  let seen = 0;
  for (const p of s.parts) if (/^cabins\/boat\/(?!out-|open-|stairs)/.test(p.id)) for (let t = p.from; t < p.to; t += 3) {
    const v = [0, 1, 2].map(k => { const i = s.idx[t + k] * 3; return [s.pos[i], s.pos[i + 1], s.pos[i + 2]]; }), e = v[1].map((c, k) => c - v[0][k]), f = v[2].map((c, k) => c - v[0][k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n);
    if (l < 1e-6 || Math.abs(n[2]) > .1 * l) continue;
    // Looked at from the room: a hand before the face of the wall.
    const m = [0, 1, 2].map(k => (v[0][k] + v[1][k] + v[2][k]) / 3), r = over(m[0] + n[0] / l * .1, m[1] + n[1] / l * .1); if (!r) continue; seen++;
    const up = Math.max(...v.map(q => q[2])) - deckZ('boat', m[0]) - (r.floorRise ?? 0) - r.rise; if (up > .03 && up > (high.get(p.id)?.up ?? 0)) high.set(p.id, {up, at: m.map(c => c.toFixed(2)).join()});
  }
  assert.ok(seen > 2000); assert.deepEqual([...high], []);
  const z = (a, b) => deckZ('boat', a) + b;
  for (const [what, a, b, y, h] of [['gymnasium over the entrance', 156, 155, -6, 2.85], ['entrance over the officers', 166.4, 165.6, 5, 2.58], ['wheelhouse front', 198.4, 197.6, 1, 2.4]]) assert.ok(crosses(s, /^(front|upper)\//, [a, y, z(a, h)], [b, y, z(a, h)]), what);
});

test('the plating of B has a row of points at every partition behind it', async () => {
  const s = new Ship(); await assemble(s, {only: ['front']}); const r = s.parts.find(p => p.id === 'front/b-side'), xs = [[], []];
  for (let t = r.from; t < r.to; t++) { const i = s.idx[t] * 3; if (Math.abs(Math.abs(s.pos[i + 1]) - 13.504) < .03) xs[s.pos[i + 1] < 0 ? 0 : 1].push(s.pos[i]); }
  for (const w of plan.houses.B.walls) for (const q of [w.p, w.q]) if (Math.abs(w.p[0] - w.q[0]) < .02 && Math.abs(Math.abs(q[1]) - 13.564) < .02 && q[0] > 156 && q[0] < 195) assert.ok(xs[q[1] < 0 ? 0 : 1].some(x => Math.abs(x - q[0]) < .03), `partition at ${q[0]}, ${q[1]}`);
});

test('fill refuses a hole that is not a rectangle', () => {
  const s = new Ship(), ring = [[0, 0], [4, 0], [4, 4], [0, 4]], lift = ([x, y]) => [x, y, 0];
  s.part({id: 'x', name: 'x', parent: 'ship', material: 'white', evidence: 'x', status: 'inferred'}, g => {
    g.fill(ring, lift, {holes: [[1, 1, 2, 2]]});
    assert.throws(() => g.fill(ring, lift, {holes: [[[1, 1], [2, 1], [2, 2]]]}), /sheet\(\)/); assert.throws(() => g.fill(ring, lift, {holes: [[[1, 1], [2, 1], [2, 2], [1, 2]]]}), /sheet\(\)/);
  });
});
