// A draft stands in the rest of the ship while its light is worked out (fresh/around.mjs).
// A small ship of two modules: `room`, a lined room with a row of nails through its
// ceiling, and `hull`, the steel round it. The draft is `room` alone.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Ship, MATERIALS} from '../fresh/ship/core.mjs';
import {MODULES, assemble} from '../fresh/ship/modules.mjs';
import {around, besides, gather, save, show, single, uncover, wholeRooms} from '../fresh/around.mjs';

const materials = Object.keys(MATERIALS), W = 4, D = 3, H = 2.6;
// A wall from o along a and b in squares of about .25; `hole` [u0, v0, u1, v1] in parts of it stays open.
const wall = (g, o, a, b, hole) => {
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n), I = 16, J = 12, at = [];
  for (let j = 0; j <= J; j++) for (let i = 0; i <= I; i++) at.push(g.vertex(o.map((c, k) => c + a[k] * i / I + b[k] * j / J), n.map(c => c / l), [i, j]));
  for (let j = 0; j < J; j++) for (let i = 0; i < I; i++) { const u = (i + .5) / I, v = (j + .5) / J; if (hole && u > hole[0] && u < hole[2] && v > hole[1] && v < hole[3]) continue; const p = j * (I + 1) + i; g.tri(at[p], at[p + 1], at[p + I + 2]); g.tri(at[p], at[p + I + 2], at[p + I + 1]); }
};
// A box seen from within, `out` metres larger than the room; the window is in the wall x = 0.
const box = (g, out, window) => {
  const a = -out, x = W + 2 * out, y = D + 2 * out, z = H + 2 * out, X = W + out, Y = D + out, hole = window ? [.3, .3, .7, .7] : null;
  wall(g, [a, a, a], [x, 0, 0], [0, y, 0]); wall(g, [a, Y, H + out], [x, 0, 0], [0, -y, 0]); wall(g, [a, a, a], [0, y, 0], [0, 0, z], hole);
  wall(g, [X, Y, a], [0, -y, 0], [0, 0, z]); wall(g, [X, a, a], [-x, 0, 0], [0, 0, z]); wall(g, [a, Y, a], [x, 0, 0], [0, 0, z]);
};
const about = {parent: null, material: 'white', evidence: 'test', status: 'inferred'};
function room(s, window) {
  s.part({id: 'room/lining', name: 'Lining', ...about}, g => { g.mat('white'); box(g, 0, window); });
  // Nails: their heads stand out under the ceiling, their ends 5 mm over it.
  s.part({id: 'room/nails', name: 'Nails', ...about}, g => { g.mat('white'); for (let i = 1; i < 8; i++) wall(g, [i * .5, 1.5, H + .005], [.02, 0, 0], [0, 0, -.015]); });
}
function whole(window) {
  const s = new Ship(), ends = []; room(s, window); ends.push({name: 'room', parts: s.parts.length, ports: 0});
  s.part({id: 'hull/steel', name: 'Steel', ...about}, g => { g.mat('white'); box(g, .3, window); }); ends.push({name: 'hull', parts: s.parts.length, ports: 0});
  return {s, ends};
}
const draft = window => { const s = new Ship(); room(s, window); return s; };
const kept = (window, more, use) => { const dir = mkdtempSync(join(tmpdir(), 'fresh-around-')); try { const {s, ends} = whole(window); save(gather(s, ends, {materials, ...more}), dir); return use(dir); } finally { rmSync(dir, {recursive: true, force: true}); } };
const HERE = [[0, 0, 0, W, D, H]], alike = l => l.map(k => Number(k.toFixed(4)));

test('the store gives back what stands round the draft, and nothing the draft draws itself', () => kept(false, {}, dir => {
  const k = around(HERE, ['room'], {dir}), names = new Set([...k.module].map(m => k.head.modules[m])); assert.deepEqual([...names], ['hull']);
  const {s} = whole(false), steel = s.byId.get('hull/steel').index; let n = 0; for (let i = 0; i < s.idx.length; i += 3) if (s.vpart[s.idx[i]] === steel) n++;
  assert.equal(k.fine.filter(f => f).length, n);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < k.points.length; i++) { lo[i % 3] = Math.min(lo[i % 3], k.points[i]); hi[i % 3] = Math.max(hi[i % 3], k.points[i]); }
  assert.deepEqual([...alike(lo), ...alike(hi)], [-.3, -.3, -.3, W + .3, D + .3, H + .3]);
  assert.equal(around(HERE, [], {dir: join(dir, 'nothing')}), null);
}));
test('what is near is shown under its own name and marked, the rest only throws shade', () => kept(false, {}, dir => {
  const s = draft(false), own = s.idx.length, k = around(HERE, ['room'], {dir}), all = k.fine.filter(f => f === 2).length, r = show(k, s);
  assert.equal(r.shown, all); assert.equal(s.idx.length, own + all * 3); assert.equal(r.idx.length / 3, k.fine.length - all);
  const part = s.parts[s.vpart[s.idx[own]]]; assert.equal(part.id, 'hull/steel'); assert.equal(part.around, true); assert.ok(Math.max(...s.idx) < s.pos.length / 3);
}));
test('a surface that a module left out had taken over is bare in the draft: what hid it is taken off', () => {
  // The hull has taken the lining over: its steel lies 2 mm before it.
  const s = new Ship(); room(s, false); const ends = [{name: 'room', parts: s.parts.length, ports: 0}];
  s.part({id: 'hull/skin', name: 'Skin', ...about}, g => { g.mat('white'); box(g, -.002); }); ends.push({name: 'hull', parts: s.parts.length, ports: 0});
  const dir = mkdtempSync(join(tmpdir(), 'fresh-around-')); try {
    save(gather(s, ends, {materials, taken: [{id: 'room/lining', by: 'hull', lo: [-1, -1, -1], hi: [W + 1, D + 1, H + 1]}]}), dir);
    const k = around(HERE, ['room'], {dir}), fine = k.fine.filter(f => f).length, gone = uncover(k, draft(false)); assert.ok(gone > fine * .98, `${gone} of ${fine}`);
  } finally { rmSync(dir, {recursive: true, force: true}); }
});
test('a draft of the bow without the wood of the decks has one deck there, not two in one plane', async () => {
  // The true modules: the planks lie .05 over the sheet of the forecastle, and a draft of `front` alone draws that sheet at their height.
  const only = ['front', 'deck-wood'], s = new Ship(), ends = []; await assemble(s, {only, modules: MODULES, each: name => ends.push({name, parts: s.parts.length, ports: s.ports.length})});
  const dir = mkdtempSync(join(tmpdir(), 'fresh-around-')); try {
    save(gather(s, ends, await besides(s, ends, MODULES, Object.keys(MATERIALS))), dir);
    const d = new Ship(); await assemble(d, {only: ['front'], modules: MODULES}); assert.ok(!d.planked);
    const box = [[232, -5, 24, 242, 5, 26]], k = around(box, ['front'], {dir}), deck = d.byId.get('front/forecastle').index;
    // Points of the draft's own deck that a kept triangle covers within 1 cm.
    const own = []; for (let t = 0; t < d.idx.length; t += 3) if (d.vpart[d.idx[t]] === deck) { const m = [0, 1, 2].map(a => (d.pos[d.idx[t] * 3 + a] + d.pos[d.idx[t + 1] * 3 + a] + d.pos[d.idx[t + 2] * 3 + a]) / 3); if (m.every((v, a) => v > box[0][a] && v < box[0][a + 3])) own.push(m); }
    const twice = () => own.filter(m => { for (let t = 0; t < k.fine.length; t++) { if (!k.fine[t]) continue; const [p, q, r] = [0, 1, 2].map(c => k.points.subarray(k.idx[t * 3 + c] * 3, k.idx[t * 3 + c] * 3 + 3)); if (Math.abs(p[2] - m[2]) > .06) continue; const D = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); if (Math.abs(D) < 1e-9) continue; const u = ((m[0] - p[0]) * (r[1] - p[1]) - (m[1] - p[1]) * (r[0] - p[0])) / D, v = ((q[0] - p[0]) * (m[1] - p[1]) - (q[1] - p[1]) * (m[0] - p[0])) / D; if (u >= 0 && v >= 0 && u + v <= 1 && Math.abs(p[2] + u * (q[2] - p[2]) + v * (r[2] - p[2]) - m[2]) < .01) return true; } return false; }).length;
    const before = twice(); assert.ok(own.length > 50 && before > own.length * .9, `the fault itself does not show here: ${before} of ${own.length}`);
    const gone = uncover(k, d); assert.equal(twice(), 0); console.log(`${own.length} places on the deck, ${before} of them covered twice before, ${gone} triangles taken off`);
  } finally { rmSync(dir, {recursive: true, force: true}); }
});
test('a lamp that the draft has itself is not lit twice', () => assert.equal(single([{p: [1, 1, 1]}, {p: [3, 1, 1]}], [{p: [1.1, 1, 1]}]).length, 1));
test('a box of --near takes a room whole that it mostly covers, and the storey between two boxes', () => {
  const pool = {lo: [169.3, -14, 9.56], hi: [183.8, -5.6, 13.75]}, [b] = wholeRooms([[169, -15, 11, 184, -5, 14]], [pool]); assert.ok(b[2] < 9.56, 'the floor of the tank');
  assert.deepEqual(wholeRooms([[169, -15, 13, 172, -5, 14]], [pool]), [[169, -15, 13, 172, -5, 14]]); // only a corner of it
  assert.deepEqual(wholeRooms([[0, 0, 0, 4, 4, 3], [1, 1, 8, 5, 5, 11]], []).at(-1), [1, 1, 3, 4, 4, 8]);
});

// The light, as build.mjs hands it to the baker.
const end = process.platform === 'win32' ? '.exe' : '', at = p => join(import.meta.dirname, '../fresh', p + end), exe = [process.env.BAKE_CARD ?? at('bake-gpu/target/release/fresh-bake-gpu'), process.env.BAKE_PROCESSOR ?? at('bake/target/release/fresh-bake')];
function light(s, rest) {
  const nv = s.pos.length / 3, extra = (rest?.points.length ?? 0) / 3, idx = [...s.idx, ...[...rest?.idx ?? []].map(i => i + nv)], b = Buffer.alloc((nv + extra) * 32 + idx.length * 4);
  for (let i = 0; i < nv + extra; i++) for (let k = 0; k < 3; k++) { b.writeFloatLE(i < nv ? s.pos[i * 3 + k] : rest.points[(i - nv) * 3 + k], i * 32 + k * 4); if (i < nv) b.writeInt8(Math.round(s.nrm[i * 3 + k] * 127), i * 32 + 12 + k); }
  idx.forEach((p, i) => b.writeUInt32LE(p, (nv + extra) * 32 + i * 4));
  const dir = mkdtempSync(join(tmpdir(), 'fresh-around-')); try {
    writeFileSync(join(dir, 'geometry.bin'), b); writeFileSync(join(dir, 'bake.txt'), [`count ${nv + extra} ${idx.length} ${nv}`, 'sun 0.6 -0.62 0.5 1.02 0.93 0.8', 'sky 0.17 0.27 0.42 0.52 0.59 0.66 0.055 0.085 0.095', 'mat .5 .5 .5 0 0 0 0', 'lamp 2 1.5 1.6 1 1 1 0.03'].join('\n'));
    for (const e of exe) { if (!existsSync(e)) continue; const r = spawnSync(e, [dir, '256'], {encoding: 'utf8'}); if (r.status === 3) continue; assert.equal(r.status, 0, r.stderr); const l = readFileSync(join(dir, 'light.bin')); return (i, o = 0) => (l[i * 8 + o] + l[i * 8 + o + 1] + l[i * 8 + o + 2]) / 3 * 2 ** (l[i * 8 + o + 3] - 136); }
  } finally { rmSync(dir, {recursive: true, force: true}); }
}
const skip = exe.some(existsSync) ? false : 'no baker is built';
const days = (s, day, id) => { const n = s.byId.get(id).index, l = []; for (let i = 0; i < s.pos.length / 3; i++) if (s.vpart[i] === n) l.push(day(i)); return l; }, most = l => Math.max(...l), mean = l => l.reduce((a, b) => a + b, 0) / l.length;

test('a closed room of a draft gets no light from outside through its linings; alone it does', {skip}, () => kept(false, {}, dir => {
  const s = draft(false), r = show(around(HERE, ['room'], {dir}), s), day = light(s, r), alone = draft(false), bare = light(alone, null);
  const old = most(days(alone, bare, 'room/nails')); assert.ok(old > .05, `the fault itself does not show here: ${old}`);
  for (const id of ['room/nails', 'room/lining']) { const m = most(days(s, day, id)); assert.ok(m < old * 1e-3, `${id}: ${m}, alone ${old}`); }
  assert.ok(mean(days(s, i => day(i, 4), 'room/lining')) > .01, 'the lamp burns');
}));
test('a room with a window in lining and hull gets its daylight in the draft', {skip}, () => kept(true, {}, dir => {
  const s = draft(true), r = show(around(HERE, ['room'], {dir}), s), got = mean(days(s, light(s, r), 'room/lining'));
  const {s: ship} = whole(true), want = mean(days(ship, light(ship, null), 'room/lining')); assert.ok(want > 1e-3, `${want}`);
  assert.ok(Math.abs(got / want - 1) < .1, `draft ${got}, whole ${want}`);
}));
