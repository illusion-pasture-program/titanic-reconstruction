// The working passage on E deck, port: what has gone wrong before, or easily could.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {entryOf} from '../fresh/ship/networks.mjs';
import {fileURLToPath} from 'node:url';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {DOORS, INNER, LAMPS, OUTER, RUNS, TRAY, BUNDLE, DUCT, WAY_OUT, X0, X1} from '../fresh/ship/trades/passage.mjs';
import {HIGH, FRAME} from '../fresh/ship/trades/passage-kit.mjs';

const at = p => fileURLToPath(new URL('../fresh/' + p, import.meta.url));
const ship = new Ship(), built = await assemble(ship, {only: ['hull', 'cabins', 'passage'], without: []});
const own = ship.parts.map((p, i) => [p, i]).filter(([p]) => p.id === 'passage' || p.id.startsWith('passage/'));
const face = x => INNER.find(w => x >= w.a - 1e-6 && x <= w.b + 1e-6)?.y ?? INNER[0].y;

test('within its budget', () => {
  const mine = new Set(own.map(([, i]) => i)), kinds = new Map(ship.kinds.parts.map((p, i) => [p.kind, i]).filter(([k]) => k));
  let once = 0; for (let i = 0; i < ship.idx.length; i += 3) if (mine.has(ship.vpart[ship.idx[i]])) once++;
  const each = {}; for (let i = 0; i < ship.kinds.idx.length; i += 3) { const p = ship.kinds.vpart[ship.kinds.idx[i]]; each[p] = (each[p] ?? 0) + 1; }
  const placed = ship.placed.filter(p => p.kind.startsWith('passage/')), all = placed.reduce((n, p) => n + each[kinds.get(p.kind)], 0);
  console.log(`${own.length} parts, ${once} triangles once, ${placed.length} things set down with ${all}`);
  assert.ok(once <= 150000, `${once} triangles`); assert.ok(own.length <= 80);
  assert.ok(built.views['passage-aft'] && built.probes.passage);
});

test('every surface lies in the passage, none has broken numbers', () => {
  const mine = new Map(own.map(([p, i]) => [i, p.id])), bad = new Set();
  for (let v = 0; v < ship.vpart.length; v++) { const id = mine.get(ship.vpart[v]); if (!id || /kept|casing$/.test(id)) continue; const [x, y, z] = ship.pos.slice(v * 3, v * 3 + 3); if (!(x > X0 - .1 && x < X1 + .1 && y > 2.9 && y < 7 && z > 13.8 && z < 17.6)) bad.add(`${id} ${x} ${y} ${z}`); }
  assert.deepEqual([...bad].slice(0, 5), []);
});

test('the lamps: seven, on the wall, clear of doors', () => {
  const here = ship.lamps.filter(l => l.p[0] > X0 && l.p[0] < X1 && l.p[1] > 3 && l.p[1] < 5.75 && l.p[2] > 15.2 && l.p[2] < 17);
  assert.equal(here.length, LAMPS.length);
  // 26 on 194 m: one in 7.4 m.
  assert.ok(Math.abs((X1 - X0) / LAMPS.length - 194 / 26) < 1.2);
  for (const x of LAMPS) for (const d of DOORS) if (d.wall === 'inner') assert.ok(Math.abs(x - d.x) > d.w / 2 + .12, `lamp ${x} at door ${d.id}`);
});

test('doors do not run into each other, the recess or the ends', () => {
  for (const wall of ['inner', 'outer']) { const l = DOORS.filter(d => d.wall === wall).map(d => [d.x - d.w / 2 - FRAME, d.x + d.w / 2 + FRAME, d.id]); if (wall === 'outer') l.push([...WAY_OUT, 'recess']); l.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < l.length; i++) assert.ok(l[i][0] > l[i - 1][1], `${l[i - 1][2]} and ${l[i][2]}`); assert.ok(l[0][0] > X0 && l.at(-1)[1] < X1); }
});

// Runs as straight lengths [x, y, up] with a radius.
const lengths = RUNS.flatMap(r => r.path.slice(1).map((q, i) => ({id: r.id, r: r.d / 2, a: r.path[i], b: q})));
function apart(p, q) {
  let least = Infinity; const N = 160, mix = (s, t) => s.a.map((v, k) => v + (s.b[k] - v) * t);
  // Nearest distance of two lengths: the point on one, nearest on the other.
  for (const [s, o] of [[p, q], [q, p]]) for (let i = 0; i <= N; i++) { const m = mix(s, i / N), d = o.b.map((v, k) => v - o.a[k]), l = d.reduce((n, v) => n + v * v, 0), t = Math.max(0, Math.min(1, d.reduce((n, v, k) => n + v * (m[k] - o.a[k]), 0) / l)), w = mix(o, t); least = Math.min(least, Math.hypot(...m.map((v, k) => v - w[k]))); }
  return least;
}
test('no pipe or cable cuts another, unless it branches from it', () => {
  const bad = new Set(), ends = r => [r.path[0], r.path.at(-1)];
  const joins = (a, b) => [[a, b], [b, a]].some(([p, q]) => ends(p).some(e => q.path.slice(1).some((t, i) => apart({a: e, b: e.map(v => v + 1e-6)}, {a: q.path[i], b: t}) < q.d / 2 + .05)));
  const by = new Map(RUNS.map(r => [r.id, r]));
  // The cables of the tray lie on one another in it, and are left out among themselves.
  for (const [i, p] of lengths.entries()) for (const q of lengths.slice(i + 1)) { if (p.id === q.id || (/^tray/.test(p.id) && /^tray/.test(q.id)) || [0, 1, 2].some(k => Math.min(p.a[k], p.b[k]) - p.r > Math.max(q.a[k], q.b[k]) + q.r || Math.min(q.a[k], q.b[k]) - q.r > Math.max(p.a[k], p.b[k]) + p.r)) continue; const d = apart(p, q) - p.r - q.r; if (d < -.001 && !joins(by.get(p.id), by.get(q.id))) bad.add(`${p.id} and ${q.id}: ${(d * 1000).toFixed(0)} mm`); }
  assert.deepEqual([...bad], []);
});

test('long runs stay under the beams, inside the walls and clear of tray, casing and duct', () => {
  for (const s of lengths) {
    if (Math.abs(s.b[0] - s.a[0]) < 1.9 || Math.abs(s.b[1] - s.a[1]) > .01) continue;
    const top = Math.max(s.a[2], s.b[2]) + s.r, low = Math.min(s.a[2], s.b[2]) - s.r, y = s.a[1], [x0, x1] = [s.a[0], s.b[0]].sort((a, b) => a - b);
    assert.ok(top <= HIGH.beam + .002, `${s.id} in the beams: ${top}`);
    assert.ok(low > 2.03, `${s.id} hangs at the height of a head: ${low}`);
    assert.ok(y + s.r <= OUTER + .001 && y - s.r >= face((x0 + x1) / 2) - .02, `${s.id} in a wall`);
    if (x1 > DUCT.a && top > DUCT.top - DUCT.high) assert.ok(y - s.r > DUCT.y[1] - .001 || y + s.r < DUCT.y[0], `${s.id} in the duct`);
    if (!/^tray/.test(s.id)) for (const t of TRAY.lines) for (const [i, p] of t.path.entries()) { const q = t.path[i + 1]; if (q && x0 < Math.max(p[0], q[0]) - .05 && x1 > Math.min(p[0], q[0]) + .05) assert.ok(Math.abs(y - (p[1] + q[1]) / 2) >= s.r + TRAY.w / 2 - .001 || low > Math.max(p[2], q[2]) + .05, `${s.id} in the tray`); }
  }
  for (const t of TRAY.lines) for (const p of t.path) assert.ok(p[1] - TRAY.w / 2 > BUNDLE.y[1] && (p[0] < DUCT.a || p[1] - TRAY.w / 2 > DUCT.y[1]), `tray ${p}`);
});

// Channel beams at every frame, flange .09 wide, from 2.389 up.
test('nothing athwart or upright goes through a beam', () => {
  const bad = new Set(), rods = []; for (let f = 30; f <= 84; f++) rods.push(159.106 + (f - 33) * .9144);
  for (const s of lengths) { const n = Math.max(1, Math.ceil(Math.hypot(...s.a.map((v, k) => s.b[k] - v)) / .02)); for (let i = 0; i <= n; i++) { const p = s.a.map((v, k) => v + (s.b[k] - v) * i / n); if (p[2] + s.r > HIGH.beam + .002) for (const x of rods) if (Math.abs(p[0] - x) < .043 + s.r) bad.add(`${s.id} at ${x.toFixed(2)}`); } }
  assert.deepEqual([...bad], []);
});

test('each run is one of the ship, the wires in the casing too', () => {
  assert.ok(RUNS.length > 100 && BUNDLE.of.length > 10); for (const id of [...RUNS.map(r => r.of), ...BUNDLE.of, TRAY.of, DUCT.of]) assert.equal(entryOf(id).id, id);
  // No pipe of the passage stands outside the networks.
  for (const [p] of own) if (/^passage\/(pipe|cable|duct)\//.test(p.id)) assert.ok(p.net?.length, p.id);
});

test('the sheets hold what the makers ask for', () => {
  const S = JSON.parse(readFileSync(at('textures/passage.json'), 'utf8'));
  for (const d of DOORS) if (d.says) assert.ok(S.words.includes(d.says), d.says);
  assert.equal(S.wall.h / 1000, HIGH.wall);
  for (const [n, p] of Object.entries(S.at)) for (const r of [p.u, p.v]) assert.ok(r[0] >= 0 && r[1] <= 1 && r[1] > r[0], n);
});

test('the place of H1598 is not in the ship', () => { assert.ok(!own.some(([p]) => p.id === 'passage/photo')); assert.ok(!built.views['passage-h1598']); });
