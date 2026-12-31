// The boats leave the ship: fresh/ship/launch.mjs, as the page plays it. Measured on
// the drawings where the card puts them (boats-page.mjs), not on launch.mjs' own word.
import test from 'node:test';
import assert from 'node:assert/strict';
import {hung, paged, poseAt, propOf} from './boats-page.mjs';
import {TIMES, at, water, DRAUGHT} from '../fresh/ship/launch.mjs';
import {SIZE} from '../fresh/ship/props/lifeboat-collapsible.mjs';
import {half, deckZ} from '../fresh/ship/plan.mjs';
import {edgeHalf} from '../fresh/ship/sheets.mjs';

const s = await hung(), P = paged(s), {page, doors, list} = P, sub = (a, b) => a.map((v, i) => v - b[i]), len = a => Math.hypot(...a);
const IDS = [...Array.from({length: 16}, (_, i) => i + 1), 'A', 'B', 'C', 'D'], WOOD = IDS.slice(0, 16), L = page.boats ?? (P.seek(1), page.boats), kindOf = u => s.kinds.byId.get('kind/' + u.kind);
// Which of the two drawings of a boat stands there now.
const shown = id => ['day', 'night'].map(w => P.of(w, id)[0]).filter(u => page.where(u.n) !== false);
const rig = u => s.props.found.get(propOf(u)).def.works.rig, ring = u => { const r = rig(u); return P.at(u, 'lower', [r.x, r.y, r.ring]); };
// The joints are told of the boat on an even keel; those drawn as at sea lie over by their trim.
const hook = (u, end) => { const [x, y, z] = kindOf(u).joints[end ? 'hook-aft' : 'hook-fore'], a = (u.night[0].launch.trim ?? 0) * Math.PI / 180; return P.at(u, 'hull', [x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a)]); };

test('all twenty leave in the order and at the time of the study of 2026', () => {
  // Its table, p. 3 on: start of the lowering. Typed again here, not read from TIMES.
  const table = {7: [0, 40], 5: [0, 43], 3: [0, 55], 8: [1, 0], 1: [1, 5], 6: [1, 10], 16: [1, 20], 14: [1, 25], 12: [1, 30], 9: [1, 32], 11: [1, 35], 13: [1, 37], 15: [1, 38], 2: [1, 42], 10: [1, 50], 4: [1, 50], C: [2, 0], D: [2, 5], A: [2, 15], B: [2, 15]};
  assert.equal(at(23, 40), 0); assert.equal(at(0, 40), 3600); assert.deepEqual(Object.keys(TIMES).sort(), Object.keys(table).sort());
  for (const [id, [h, m]] of Object.entries(table)) {
    const T = TIMES[id], b = L.of(id); assert.equal(T.leave, at(h, m), `boat ${id}`); assert.ok(T.sure > 0 && T.how && T.who && T.report, `boat ${id} says how sure and by whom`);
    if (T.roof) continue; assert.ok(b.touch > T.leave && b.gone > b.touch && b.gone < T.leave + 900, `boat ${id}: ${b.touch} ${b.gone}`);
    const o = b.at(T.leave).M.o, p = poseAt(T.leave), high = o[2] - (p.level + p.trim * (o[0] - 129.54) + p.list * o[1]), secs = b.touch - T.leave - (T.stops ?? []).reduce((t, s) => t + s.secs, 0); if (id !== '15') assert.ok(high / secs > .03 && high / secs < .08, `boat ${id}: ${(high / secs).toFixed(3)} m/s`);
  }
  assert.ok(L.of(13).touch < L.of(15).touch && L.of(15).halts.length === 1);
});

test('from the davits to the sea the rings never leave the hooks', () => {
  let worst = 0, where = '', most = 0; for (const id of WOOD) {
    const b = L.of(id), T = TIMES[id], falls = [0, 1].map(e => P.of('fall', id, e)[0]); assert.ok(falls.every(Boolean));
    for (const t of [0, 300, ...Array.from({length: 40}, (_, i) => b.own + (T.leave - b.own) * i / 40), ...Array.from({length: 60}, (_, i) => T.leave + (b.gone - .1 - T.leave) * i / 59)]) {
      P.seek(t); const [u] = shown(id); assert.equal(shown(id).length, 1, `one boat ${id} at ${t}`);
      for (const e of [0, 1]) { const off = len(sub(hook(u, e), ring(falls[e]))); if (off > worst) { worst = off; where = `boat ${id}, ${e ? 'aft' : 'fore'}, ${t.toFixed(0)} s`; } }
    }
    P.seek(b.gone + 20); const [u] = shown(id); for (const e of [0, 1]) most = Math.max(most, len(sub(hook(u, e), ring(falls[e]))) > .5 ? 0 : 1);
  }
  assert.ok(worst < .02, `${(worst * 1000).toFixed(1)} mm, ${where}`); assert.equal(most, 0, 'twenty seconds after, she is off them');
});

test('blocks hang under the heads of the davits, wherever the crank stands', () => {
  // The davit turns by its own ratio and the falls by their copy of it: the eye of
  // the block is at the end of the arm that the page draws.
  const davits = P.of('davit'); let worst = 0, n = 0; for (const t of [0, 1500, 1700, 2000, 4000, 5900, 7000, 7100, 7400, 8100, 9000]) {
    P.seek(t); for (const u of list.filter(u => u.night?.[0].launch?.what === 'fall')) {
      // (The davits are all drawn with the arm as over a lifeboat, the cutters' falls as over a cutter.)
      const own = rig(u), eye = P.at(u, 'level', own.eye), [ax, , az] = s.props.found.get('boat-falls').def.works.rig.eye, r = {eye: [ax, own.eye[1], az]}, arm = Math.min(...davits.filter(d => len(sub(d.p, u.p)) < 1).flatMap(d => { const W = page.list.find(m => m.n === d.n).W; return W.names.filter(k => /^(arm|b-arm)/.test(k)).map(k => { const f = P.at(d, k, r.eye), g = P.at(d, k, [r.eye[0], -r.eye[1], r.eye[2]]); return Math.min(len(sub(f, eye)), len(sub(g, eye))); }); }));
      if (Number.isFinite(arm)) { n++; worst = Math.max(worst, arm); }
    }
  }
  assert.ok(n > 300, `${n} looked at`); assert.ok(worst < .12, `${worst.toFixed(3)} m`);
});

test('no boat goes through the side of the ship, her deck or another boat', () => {
  // Her own points against the lines of the hull, at the height where they are.
  let least = [9]; const body = new Map(), pts = u => { if (!body.has(u.kind)) { const {pos, leaf} = s.props.made.get(u.kind).mesh, W = page.list.find(m => m.n === u.n).W, h = W.names.indexOf('hull') + 1, a = []; for (let i = 0; i < leaf.length; i += 11) if (leaf[i] === h) a.push([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]); body.set(u.kind, a); } return body.get(u.kind); };
  const track = []; for (const id of IDS.filter(i => !TIMES[i].roof)) {
    const b = L.of(id), T = TIMES[id], from = (T.out ?? b.own) + 190; for (let t = Math.max(from, T.hook ? T.out + 200 : 0); t < b.gone + 400; t += t > T.leave - 5 && t < b.gone + 60 ? 9 : 47) {
      P.seek(t); const [u] = shown(id); for (const p of pts(u)) { const q = P.at(u, 'hull', p); if (q[0] < 1 || q[0] > 267) continue; const deck = deckZ('boat', Math.max(57, Math.min(202, q[0]))), w = q[2] < deck - .4 ? half(q[0], Math.max(3, q[2])) : q[2] < deck + .05 ? edgeHalf(q[0]) : 0, free = Math.abs(q[1]) - w; if (free < least[0]) least = [free, id, t, q.map(v => +v.toFixed(2))]; }
    }
  }
  assert.ok(least[0] > -.02, `boat ${least[1]} at ${least[2]}: ${least[0].toFixed(3)} at ${least[3]}`);
  // Any two that are off their chocks, by their keels: never nearer than their beam.
  for (let t = 3700; t < 10300; t += 20) { const S = IDS.map(i => [i, L.boat(i, t)]).filter(([, q]) => q.phase !== 'rest'), k = q => [-1, -.5, 0, .5, 1].map(e => q.M.o.map((v, j) => v + q.M.X[j] * e * 3.6)); for (let a = 0; a < S.length; a++) for (let b = a + 1; b < S.length; b++) for (const p of k(S[a][1])) for (const q of k(S[b][1])) { const d = len(sub(p, q)); track.push(d); assert.ok(d > 2.05, `boats ${S[a][0]} and ${S[b][0]}: ${d.toFixed(2)} at ${t}`); } }
  assert.ok(track.length);
});

test('afloat she lies on the sea as it stands at her place, and is pulled clear', () => {
  for (const id of IDS) {
    const b = L.of(id), T = TIMES[id]; if (T.roof && !Number.isFinite(b.gone)) continue; const low = DRAUGHT[id] ?? DRAUGHT[T.falls ? 'collapsible' : id < 3 ? 'cutter' : 'lifeboat'];
    for (const t of [b.gone + 30, b.gone + 300, 10290]) { if (t > 10300) continue; const p = poseAt(t), W = water(p), q = b.at(t), keel = T.over === true ? q.M.o.map((v, i) => v + q.M.Z[i] * SIZE.folded) : q.M.o, up = W.over(keel); assert.ok(Math.abs(up + low) < .4, `boat ${id} at ${t.toFixed(0)}: ${up.toFixed(2)}`); assert.ok(Math.abs(Math.abs(q.M.Z.reduce((a, v, i) => a + v * W.U[i], 0)) - 1) < .02, `boat ${id} lies level`);
      // The plain sum of the flood, at her place, gives the same sea.
      const sea = p.level + p.trim * (keel[0] - 129.54) + p.list * keel[1]; assert.ok(Math.abs((keel[2] - sea) / Math.hypot(p.trim, p.list, 1) - up) < .001); }
    if (!T.roof) { const p = b.at(Math.min(10300, b.gone + 900)).M.o; assert.ok(Math.abs(p[1]) > (id === 7 ? 26 : 40) || p[0] < -5, `boat ${id} is clear: ${p.map(v => v.toFixed(0))}`); }
  }
});

test('any moment is reached at once, forward or back, and by day all hangs as before', () => {
  const T = doors.table, day = Float32Array.from(T), look = () => Buffer.from(T.buffer).toString('base64'); P.seek(null); const still = look(), times = [6100, 300, 9900, 3700, 7450, 4800, 8400, 10200, 5400];
  // What is not used of the rows may hold what was there before: compared by what is seen.
  const seen = () => list.map(u => { const m = page.list.find(m => m.n === u.n); return T[(1 + u.n) * 4 + 3] ? Array.from(T.subarray(m.row * 4, (m.row + m.W.names.length * 3) * 4)) : 0; });
  const first = new Map(); for (const t of times) { const q = paged(s); q.seek(t); first.set(t, list.map(u => { const m = q.page.list.find(m => m.n === u.n); return q.doors.table[(1 + u.n) * 4 + 3] ? Array.from(q.doors.table.subarray(m.row * 4, (m.row + m.W.names.length * 3) * 4)) : 0; })); }
  for (const t of [...times, ...times.reverse()]) { P.seek(t); const a = seen().flat(), b = first.get(t).flat(); assert.equal(a.length, b.length); assert.ok(a.every((v, i) => v === b[i]), `at ${t}`); }
  P.seek(null); assert.equal(look().length, still.length); for (const u of list) { const l = u.night?.[0].launch; if (l && (l.what === 'night' || l.what === 'coil')) assert.equal(page.where(u.n), false); else if (l?.what === 'day') assert.equal(page.rows(u.n), null); } void day;
});

test('nothing is worked out while nothing moves', () => {
  P.seek(600); page.wrote = 0; for (let t = 600; t < 610; t += .5) P.seek(t); assert.equal(page.wrote, 0, 'before the first cover is off');
  // Later once a second for each, but for those that somebody works at or rows.
  const boat = L.boat; for (const t of [2300, 5000, 9900]) { const busy = IDS.filter(i => L.of(i).busy(t) || L.of(i).busy(t + 1)).length; assert.ok(busy < 12, `${busy} busy at ${t}`); P.seek(t); let calls = 0; L.boat = (...a) => { calls++; return boat(...a); }; try { for (let i = 0; i < 60; i++) P.seek(t + i / 60); } finally { L.boat = boat; } assert.ok(calls <= 20 + busy * 61, `${calls} boats worked out in a second of sixty pictures, ${busy} busy`); }
  // The quickest of ten runs, since others use the machine too.
  let each = 1e9; for (let k = 0; k < 10; k++) { const t0 = performance.now(); for (let i = 0; i < 60; i++) P.seek(6000 + k * 6 + i / 10); each = Math.min(each, (performance.now() - t0) / 60); } assert.ok(each < 5, `${each.toFixed(2)} ms a picture in the busiest quarter`);
});

test('the davits of 1 and 2 are cranked in again and carry C and D', () => {
  const lean = (id, t) => L.crank(id, t); for (const [id, c] of [[1, 'C'], [2, 'D']]) { const e = L.of(c), T = TIMES[c], out = lean(id, TIMES[id].leave), inn = lean(id, T.out - 1); assert.ok(inn < -29 && out > 0, `${inn} ${out}`); assert.ok(lean(id, T.leave) > 53.9);
    for (const t of [T.hook + 60, T.out + 60, T.leave, e.touch - 5]) { P.seek(t); const u = P.of('day', c)[0], v = shown(c)[0]; void u; for (const k of [0, 1]) { const f = P.of('fall', id, k)[0], off = len(sub(hook(v, k), ring(f))); assert.ok(off < .02, `${c} at ${t}: ${off.toFixed(3)}`); } } }
  assert.ok(list.every(u => propOf(u)));
});
