// Second walk, group purser: papers that can be read, the typewriter, the board under the tubes, the
// holes behind the louvres (notes 162, 174 to 177).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {Ship, MATERIALS} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps} from '../fresh/ship/props.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {roomOf} from '../fresh/ship/plan.mjs';
import {hole, pierce} from '../fresh/ship/pierce.mjs';
import {PAPERS_ON_BOARD} from '../fresh/ship/props/_papers.mjs';
import {breadth, layout, setType} from '../fresh/ship/props/_type.mjs';
import {PINNED} from '../fresh/ship/props/purser-notice-board.mjs';
import {KEYS, ROWS, typeBar} from '../fresh/ship/props/purser-typewriter.mjs';
import {UNDERSIDE} from '../fresh/ship/purser-tube.mjs';

const before = SETTINGS.mesh; SETTINGS.mesh = true; test.after(() => { SETTINGS.mesh = before; });
const ship = new Ship(); await assemble(ship, {only: ['purser', 'ventilation', 'signs', 'passage', 'second']});
const file = p => readFileSync(new URL(p, import.meta.url), 'utf8');

test('every paper is set within its sheet, in letters there are, large enough to read', () => {
  for (const [id, d] of Object.entries(PAPERS_ON_BOARD)) {
    const l = layout(d); assert.ok(l.runs.length, id);
    for (const r of l.runs) { const e = r.x + breadth(r.text, r.em, r.cut, r.track); assert.ok(r.x > -.01 && e < d.w + .01 && r.y > 0 && r.y < d.h, `${id}: “${r.text}” leaves the sheet`); assert.ok(r.em >= 1.8, `${id}: letters of ${r.em.toFixed(1)} mm`); }
    for (const [i, a] of l.runs.entries()) for (const b of l.runs.slice(i + 1)) if (Math.abs(a.y - b.y) < .5 * Math.min(a.em, b.em)) { const [p, q] = a.x < b.x ? [a, b] : [b, a]; assert.ok(p.x + breadth(p.text, p.em, p.cut) < q.x + .3, `${id}: “${p.text}” runs into “${q.text}”`); }
  }
});

test('every paper says whose words it has, and ours are never passed off as Titanic’s', () => {
  for (const [id, d] of Object.entries(PAPERS_ON_BOARD)) { assert.match(d.kind, /^(genuine|period|composed)$/, id); assert.ok(d.source?.length > 40, `${id} names no source`); if (d.kind === 'composed') assert.match(d.source, /ours?\b|by us|we |not known|open|inferred|Heads of the form/i, id); }
});

test('no paper has bars for words: each that is hung or laid out is set in type (162, 175)', () => {
  const names = new Set(ship.props.uses.map(u => u.name)); for (const n of ['paper-print', 'notice-framed', 'purser-sheet', 'purser-list', 'purser-book', 'ship-sign']) assert.ok(names.has(n), n);
  for (const n of ['ship-sign', 'purser-sheet', 'purser-list', 'purser-book', 'marconi-pad', 'bridge-binnacle', 'paper-print']) assert.match(file(`../fresh/ship/props/${n}.mjs`), /setType\(g, p,/, n);
  const hung = ship.props.uses.filter(u => u.name === 'paper-print').map(u => u.set.kind); for (const doc of [...Object.values(PINNED).flat().map(v => v[0]), 'information', 'marconi', 'meals', 'service', 'surgeon', 'office', 'second']) assert.ok(hung.some(k => k.includes(doc)) || doc === 'valuables' && hung.length, `${doc} hangs nowhere`);
  assert.equal(ship.placed.filter(p => /^(lower|first|passage)\/notice/.test(p.kind)).length, 0, 'an old notice with lines');
});

test('a card bent round a post does not dip into it (the deviations on the binnacle)', () => {
  // Its flat pieces were so broad that their middles lay a millimetre deep, and the mahogany stood through the card.
  const bend = .2, s = new Ship(); let low = Infinity, n = 0;
  s.part({id: 'card', name: 'card', parent: null, material: 'white', evidence: 'test', status: 'inferred'}, g => setType(g, {sheet: () => ({mat: 'store/enamel-white', material: MATERIALS['store/enamel-white'], uv: (u, v) => [u, v]})}, PAPERS_ON_BOARD.deviation, {bend, dots: false}));
  for (let t = 0; t < s.idx.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const m = [0, 1].map(k => (s.pos[s.idx[t + a] * 3 + k] + s.pos[s.idx[t + b] * 3 + k]) / 2); low = Math.min(low, Math.hypot(m[0] + bend, m[1])); n++; }
  assert.ok(n > 30 && low > bend - .0003, `${((bend - low) * 1000).toFixed(2)} mm deep`);
});

test('the list of the letters is that of the drawing', () => {
  const r = spawnSync('python', ['-X', 'utf8', '-c', 'import sys, json, importlib.util as u; s = u.spec_from_file_location("p", sys.argv[1]); m = u.module_from_spec(s); s.loader.exec_module(m); print(json.dumps(m.cells()))', new URL('../fresh/ship/props/paper-print.py', import.meta.url).pathname.slice(1)], {encoding: 'utf8'});
  assert.equal(r.status, 0, r.stderr); assert.deepEqual(JSON.parse(r.stdout), JSON.parse(file('../fresh/ship/props/paper-print.json')), 'run: python fresh/ship/props/paper-print.py cells');
});

test('no board hangs in the pneumatic tubes (177)', () => {
  const boards = ship.placed.filter(p => p.kind.startsWith('prop/purser-notice-board') && !/far/.test(p.kind)); assert.equal(boards.length, 3);
  const tubes = []; for (let v = 0; v < ship.pos.length / 3; v++) if (ship.parts[ship.vpart[v]].id === 'purser/tube-office-C') tubes.push([0, 1, 2].map(k => ship.pos[v * 3 + k])); assert.ok(tubes.length > 100); assert.ok(Math.min(...tubes.filter(p => p[0] > 161).map(p => p[2])) >= UNDERSIDE - .001, 'the couplings hang lower than told');
  for (const b of boards) { const w = Object.fromEntries((b.kind.split('@')[1] ?? '').split(',').map(v => v.split('='))), wide = +(w.wide ?? .76), high = +(w.high ?? .92), c = Math.abs(Math.cos(b.turn)) > .7; for (const p of tubes) { const along = Math.abs(p[c ? 1 : 0] - b.p[c ? 1 : 0]), out = Math.abs(p[c ? 0 : 1] - b.p[c ? 0 : 1]); assert.ok(along > wide / 2 || out > .08 || p[2] > b.p[2] + high + .08, `board at ${b.p.map(v => v.toFixed(2))}, tube at ${p.map(v => v.toFixed(2))}`); } }
});

test('the typewriter: every type strikes at the one place, and every key has its letter (174)', () => {
  assert.deepEqual(ROWS.map(r => r.keys.length), [10, 11, 11, 10]); assert.equal(new Set(KEYS.map(k => k.says)).size, 42); assert.ok(!KEYS.some(k => k.says.includes('1')), 'an Underwood has no 1'); assert.equal(KEYS.map(k => k.says).filter(s => /^[A-Z]$/.test(s)).length, 26);
  for (let i = 0; i < 42; i++) { const {pin, head, up} = typeBar(i), l = q => Math.hypot(...q.map((v, k) => v - pin[k])); assert.ok(Math.abs(l(head) - l(up)) < 1e-6, `bar ${i}`); if (i) assert.ok(Math.hypot(...pin.map((v, k) => v - typeBar(i - 1).pin[k])) > .0025, 'bars lie in each other'); }
  for (const [i, a] of KEYS.entries()) for (const b of KEYS.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > .0164, `${a.says} and ${b.says} touch`);
});

test('a mouth without a trunk in sight is in the wall its branch comes through, and one half on a beam goes to the next bay (176)', () => {
  // 23 hung in mid air, .46 to 2.35 m within their cabins; 15 lay half on the casing of a beam.
  let n = 0; for (const h of ship.holes.filter(h => h.seat && h.out[2] > -.5 && h.back > .01)) {
    const room = h.id.split('/').at(-1); let ring; try { ring = roomOf(room).ring; } catch { continue; } const back = [];
    for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length], e = [q[0] - p[0], q[1] - p[1]], D = -h.out[0] * e[1] + h.out[1] * e[0]; if (Math.abs(D) < 1e-6) continue; const w = [p[0] - h.o[0], p[1] - h.o[1]], t = (w[0] * e[1] - w[1] * e[0]) / D, u = (-w[0] * h.out[1] + w[1] * h.out[0]) / D; if (u >= 0 && u <= 1) back.push(t); }
    n++; assert.ok(back.some(t => t > -.2 && t < .35 + (h.ahead ?? 0)) /* the front of the enquiry office stands within its plan line */,`${h.id}: its wall lies ${back.map(t => t.toFixed(2))} behind it`);
  }
  assert.ok(n > 200, `${n} mouths`);
  // A ceiling at 3, a beam .2 broad cased down to 2.8 across it, a mouth of .3 set under the edge of the beam.
  const s = new Ship(), rec = {parent: null, material: 'white', evidence: 'test', status: 'inferred'};
  s.part({...rec, id: 'ceiling', name: 'c'}, g => { g.quad([0, 4, 3], [4, 0, 0], [0, -4, 0], {step: 1}); g.box([1.9, 0, 2.8], [2.1, 4, 3], {step: 1}); });
  const h = hole(s, {id: 'm', o: [2.05, 2, 2.6], out: [0, 0, -1], across: [0, 1, 0], up: [1, 0, 0], w: .3, h: .3, back: .036, seat: .75, set: {p: [2.05, 2, 2.6]}}), r = pierce(s);
  assert.deepEqual([r.loose, r.half, r.aside], [0, 0, 1]); assert.ok(Math.abs(h.o[2] - 3) < 1e-6 && (h.o[0] > 2.25 || h.o[0] < 1.75), h.o.join(' ')); assert.ok(h.cut > .95 * .09, `${h.cut} cut`); assert.deepEqual(h.set.p, h.o);
});

test('behind a louvre is its hole: no wall, panel or moulding lies in it (176)', () => {
  // Those of the rooms drawn here. A mouth that found no wall is loose: another module draws its wall.
  const H = ship.holes.filter(h => !h.loose), mine = H.filter(h => h.o[0] > 156 && h.o[0] < 165 && h.o[1] < -8 && h.o[2] > 19.5 && h.o[2] < 23); assert.ok(mine.length >= 1, `${mine.length} mouths in the purser’s offices`);
  for (const h of mine) assert.ok(h.cut > .9 * h.w * h.h, `at ${h.o.map(v => v.toFixed(2))}: ${(h.cut / h.w / h.h * 100).toFixed(0)} per cent open`);
});
