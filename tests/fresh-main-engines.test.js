// The main engines run: their joints hold, they turn as one with shaft and screw,
// nothing goes through fixed metal, and no light is carried round with the metal.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps, worksOf} from '../fresh/ship/props.mjs';
import {check, crossings} from '../fresh/ship/works-check.mjs';
import {along, through, works} from '../fresh/ship/works.mjs';
import {MAIN, TURBINE, LIGHTS_OUT, mains} from '../fresh/ship/engine-log.mjs';
import {CYL, ROD, THROW} from '../fresh/ship/main-engines.mjs';
import {POSES, inSight, mean, meanUp, posed, running} from '../fresh/turned.mjs';
import {readFileSync} from 'node:fs';
import {askedOn, overOpen} from '../fresh/stood.mjs';

SETTINGS.mesh = true;
const NAMES = ['main-engine-crank', 'main-engine-valve', 'main-engine-shaft', 'main-engine-reverser', 'main-shafting'];
const SIDES = ['port', 'starboard'], props = await loadProps(), W = (name, options = {}) => worksOf(props.found.get(name).def, options);
const near = (a, b, e, t) => assert.ok(Math.abs(a - b) < e, `${t}: ${a} and ${b}`);

test('every joint of the engines holds through a turn, and no part goes through another', () => {
  const s = new Ship();
  for (const side of SIDES) for (const [name, w] of [...[0, 1, 2, 3].flatMap(i => [['main-engine-crank', {cyl: i}], ['main-engine-valve', {chest: i}]]), ['main-engine-shaft', {}], ['main-engine-reverser', {}]]) {
    const got = props.make(s, name, {with: {side, ...w}}); assert.ok(!got.error, got.error?.stack);
    const bad = check(got.rec.works, {mesh: got.mesh, steps: 13}).filter(f => !f.ok);
    assert.deepEqual(bad.map(f => `${name} ${JSON.stringify(w)} ${f.what}: ${f.says}`), []);
  }
});

test('the crosshead goes straight up and down, twice the throw of the crank', () => {
  for (const side of SIDES) for (let cyl = 0; cyl < 4; cyl++) {
    const w = W('main-engine-crank', {side, cyl}), at = Array.from({length: 73}, (_, k) => w.place(w.at(k / 72, {time: 0}), 'head').o);
    for (const o of at) { near(o[0], at[0][0], 1e-9, 'along the ship'); near(o[1], at[0][1], 1e-9, 'across'); }
    const z = at.map(o => o[2]); near(Math.max(...z) - Math.min(...z), 2 * THROW, .004, 'stroke'); near(2 * THROW, 75 * .0254, .001, '75 inches');
  }
  assert.ok(ROD > 3 * THROW && CYL.length === 4);
});

test('engine, shaft and screw turn as one, by day and through the night, the wing screws against each other', () => {
  const sense = (w, name) => w.spec.parts[name].turn[0];
  for (const side of SIDES) {
    const all = [[W(`screw-${side}`), 'screw'], [W('main-engine-shaft', {side}), 'shaft'], ...[0, 1, 2, 3].map(cyl => [W('main-engine-crank', {side, cyl}), 'shaft']), [W('main-shafting', {line: side, long: 10}), 'shaft']];
    // How far each has turned about the axis that points forward.
    const turn = (w, part, clock, night) => { const v = w.turned(clock, night), m = w.pose(v)[part] ?? w.place(v, part), d = along(m, [0, 0, 1]); return Math.atan2(-d[1], d[2]); };
    for (const [clock, night] of [[0, null], [.13, null], [7.77, null], [0, 40.3], [0, 90], [0, 170.6], [0, 300.2], [0, 5000]]) {
      const [first, ...rest] = all.map(([w, p]) => turn(w, p, clock, night));
      for (const a of rest) near(Math.cos(a - first), 1, 1e-6, `${side} at ${clock}, ${night}`);
    }
    for (const [w] of all) { assert.equal(w.drives.main.runs, 75); assert.deepEqual(w.drives.main.log, all[0][0].drives.main.log); }
  }
  assert.equal(Math.sign(sense(W('screw-port'), 'screw')), -Math.sign(sense(W('screw-starboard'), 'screw')));
  assert.equal(W('screw-centre').speed(0), W('main-shafting', {line: 'centre', long: 10}).speed(0));
});

test('the night: stopped after she struck, astern, ahead, and stopped for good; the dynamos run until the lights fail', () => {
  const w = W('main-engine-crank', {side: 'port', cyl: 0}), at = t => w.speed(t);
  assert.equal(at(0), 75); assert.equal(at(100), 0); assert.ok(at(180) < 0); assert.ok(at(300) > 0); assert.equal(at(400), 0); assert.equal(at(9000), 0);
  assert.deepEqual(w.turned(0, 400), w.turned(99, 9000)); assert.equal(w.mark(1, 400), w.mark(2, 9000)); assert.notEqual(w.mark(1), w.mark(2));
  for (const log of [MAIN, TURBINE, mains(325)]) for (let i = 1; i < log.length; i++) assert.ok(log[i][0] > log[i - 1][0]);
  for (const name of ['generating-set', 'marconi-generator']) { const g = W(name), r = g.drives.main.runs; assert.equal(g.speed(LIGHTS_OUT - 1), r, name); assert.equal(g.speed(LIGHTS_OUT + 60), 0, name); }
  // The links are thrown over only while the engines stand.
  const v = W('main-engine-valve', {side: 'port', chest: 0}), gear = t => v.turned(0, t).weigh; let last = gear(0);
  for (let t = 1; t < 420; t++) { const g = gear(t); if (Math.abs(g - last) > 1e-9) assert.ok(Math.abs(at(t)) < 1 && Math.abs(at(t - 1)) < 1, `thrown at ${t}`); last = g; }
});

test('no moving part goes through columns, bed, floor, guides or galleries', async () => {
  const {lampKinds} = await import('../fresh/ship/rooms/machinery-kit.mjs'), {engines} = await import('../fresh/ship/rooms/machinery-engines.mjs'), {pumpKinds} = await import('../fresh/ship/rooms/machinery-turbine.mjs');
  const props = await loadProps(), s = new Ship(); s.kinds = new Ship(); s.props = props; s.part({id: 'machinery', name: 'Machinery', parent: 'ship', region: 'machinery', material: 'machPlate', evidence: 'x', status: 'inferred'}); lampKinds(s); pumpKinds(s); engines(s);
  // Bearings, stuffing boxes, guides of the spindles, the reversing cylinder: there metal
  // runs in metal. Ends of pipes drawn on into the closed cylinders are never seen.
  const runsIn = /^(machinery-engine-\w+-(bed\|shaft|cylinders\|(head|spindle)|valves\|(spindle|weigh|ram)|pipes\|head)|machinery-er-exhaust\|head)$/, found = [];
  const tris = []; for (let i = 0; i < s.idx.length; i += 3) tris.push([s.parts[s.vpart[s.idx[i]]].id, [0, 1, 2].flatMap(k => { const v = s.idx[i + k] * 3; return [s.pos[v], s.pos[v + 1], s.pos[v + 2]]; })]);
  for (const q of s.placed.filter(q => /main-engine/.test(q.kind) && /side=port/.test(q.kind))) {
    const got = props.made.get(q.kind), w = got.rec.works, box = got.rec.sweep, c = Math.cos(q.turn), n = Math.sin(q.turn), here = new Map();
    for (const [id, t] of tris) {
      const v = [0, 3, 6].flatMap(k => { const a = t[k] - q.p[0], b = t[k + 1] - q.p[1]; return [c * a + n * b, -n * a + c * b, t[k + 2] - q.p[2]]; });
      if ([0, 1, 2].some(k => Math.min(v[k], v[k + 3], v[k + 6]) > box.hi[k] || Math.max(v[k], v[k + 3], v[k + 6]) < box.lo[k])) continue; here.has(id) ? here.get(id).push(v) : here.set(id, [v]);
    }
    const D = w.drives.reverse, states = (D ? [0, 1] : [0]).flatMap(g => Array.from({length: 12}, (_, i) => { const start = D ? w.at(D.to * g, {drive: 'reverse'}) : w.rest; return {d: g, x: i / 12, v: w.drives.main.runs ? w.at(i / 12, {start, time: 0}) : w.at(w.drives.main.to * i / 11)}; }));
    for (const [id, list] of here) {
      const pos = [...got.mesh.pos], idx = [...got.mesh.idx], leaf = [...got.mesh.leaf]; for (const t of list) for (let k = 0; k < 9; k += 3) { idx.push(leaf.length); leaf.push(0); pos.push(t[k], t[k + 1], t[k + 2]); }
      for (const r of crossings(w, {pos, idx, leaf}, states)) { const part = r.what.match(/^frame against (\w+)/)?.[1] ?? r.what.match(/^(\w+) against frame/)?.[1]; if (!r.ok && part && !runsIn.test(`${id}|${part}`)) found.push(`${q.kind}: ${id} and ${part}: ${r.says}`); }
    }
  }
  assert.deepEqual(found, []);
});

// A drum on a shaft, lit from above only.
function drum() {
  const n = 48, pos = [], nrm = [], idx = [], W = works({parts: {drum: {turn: [1, 0, 0], at: [0, 0, 1]}}, links: [], driver: {part: 'drum', unit: 'turns', from: 0, to: 1, rest: 0, secs: 1, runs: 60, by: 'steam'}});
  for (let i = 0; i < n; i++) for (const x of [0, 1]) { const a = i / n * 2 * Math.PI; pos.push(x, .5 * Math.cos(a), 1 + .5 * Math.sin(a)); nrm.push(0, Math.cos(a), Math.sin(a)); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i * 2, i * 2 + 1, j * 2, j * 2, i * 2 + 1, j * 2 + 1); }
  const part = {works: W}; return {s: {parts: [part], pos, nrm, idx, vpart: Array(2 * n).fill(0), vleaf: Array(2 * n).fill((1 << 17) + W.names.indexOf('drum')), vmat: Array(2 * n).fill(0)}, piece: {from: 0, to: 2 * n, idx}, n: 2 * n, W};
}
const lit = ({nrm}) => { const b = Buffer.alloc(nrm.length / 3 * 8); for (let i = 0; i < nrm.length / 3; i++) for (const o of [0, 4]) { const v = .1 + .9 * Math.max(0, nrm[i * 3 + 2]), e = Math.floor(Math.log2(v)) + 1; b.fill(Math.min(255, Math.round(v * 2 ** (8 - e))), i * 8 + o, i * 8 + o + 3); b[i * 8 + o + 3] = e + 128; } return b; };
const read = (b, i) => b[i * 8] * 2 ** (b[i * 8 + 3] - 136), spread = b => { const v = Array.from({length: b.length / 8}, (_, i) => read(b, i)); return Math.max(...v) / Math.min(...v); };

test('the own light of what turns without end is the same all round, so it cannot flash', () => {
  const {s, piece, n} = drum(); assert.ok(running(s.parts[0]));
  const each = Array.from({length: POSES}, (_, k) => lit(posed(s, piece, k))); assert.ok(spread(each[0]) > 5, 'lit at rest it has a bright side and a dark one');
  const m = mean(each); assert.ok(spread(m) < 1.05, `${spread(m)}`); near(read(m, 0), Array.from({length: n}, (_, i) => read(each[0], i)).reduce((a, b) => a + b) / n, .01, 'the mean over a turn');
  assert.deepEqual([...mean([each[0]])], [...each[0]], 'the mean of one is that one');
});

// overOpen() came later and divided that even light by the slope at rest: the shafts pulsed (walk-2, note 134).
test('and stays so when it is made a share of what an open face has', () => {
  const {s, piece, n} = drum(), m = () => mean(Array.from({length: POSES}, (_, k) => lit(posed(s, piece, k)))), up = meanUp(s, piece);
  assert.ok(Math.max(...up.map(Math.abs)) < 1e-6, 'round a turn a corner looks up as much as down');
  assert.ok(spread(overOpen(m(), n, i => up[i])) < 1.05); assert.ok(spread(overOpen(m(), n, i => s.nrm[i * 3 + 2])) > 1.6, 'by the slope at rest it would flash');
  const build = readFileSync(new URL('../fresh/build.mjs', import.meta.url), 'utf8'); assert.match(build, /overOpen\(light, kv, i => \{[^}]*turning\.get/, 'the build asks for the mean of the turn');
});

test('what does not run without end keeps the light it has at rest', () => {
  assert.equal(running({}), false);
  for (const name of ['main-engine-reverser']) assert.equal(running({works: W(name)}), false);
  for (const name of ['screw-port', 'screw-centre', 'generating-set', 'marconi-generator', 'main-engine-shaft', 'main-engine-crank', 'main-engine-valve', 'main-shafting']) assert.equal(running({works: W(name)}), true, name);
});

test('a running machine is asked for light on its own metal, and places in the dark of a bearing do not count', () => {
  const tri = (x, own = 1) => ({m: [x, 0, 1], rest: [0, 0, 0], n: [0, 0, 1], a: 1, own}), [, , , , up] = askedOn([tri(1), tri(2)], 2); assert.deepEqual(up.map(q => [q.p, q.at]), [[[0, 0, 0], [1, 0, 1]], [[0, 0, 0], [2, 0, 1]]]);
  const l = v => [[v, v, v], [v, v, v]], [asked, found] = inSight([[1, 2, 3], [4]], [[l(1), l(0), l(.5)], [l(.01)]]); assert.deepEqual(asked, [[1, 3], []]); assert.deepEqual(found.map(f => f.length), [2, 0]);
});

test('a plate hung on three rods goes with them', () => {
  const v = W('main-engine-valve', {side: 'port', chest: 1}), hung = v.names.filter(n => v.parts[n].how === 'hang'); assert.ok(hung.length, 'the link of the valve gear');
  for (let k = 0; k < 24; k++) { const state = v.at(k / 24, {time: 0}); for (const n of hung) for (const {o, a, b, long} of v.parts[n].by) { const p = o === 'frame' ? a : through(v.place(state, o), a), q = through(v.place(state, n), b); near(Math.hypot(...p.map((c, i) => c - q[i])), long, 1e-8, n); } }
});
