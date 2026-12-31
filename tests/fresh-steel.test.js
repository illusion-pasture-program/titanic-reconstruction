// One skeleton: whatever looks like a steel beam stands on a numbered frame.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {FRAMES, between, nearest, middle, pieces, isWeb, facing, lengths, beamAt, sectionUnder, CHANNEL, LIGHT} from '../fresh/ship/steel.mjs';
import {plan, inside, deckHalf} from '../fresh/ship/plan.mjs';
import {edgeHalf} from '../fresh/ship/sheets.mjs';

const root = new URL('../fresh/ship/', import.meta.url);

test('all 306 frames, in order, and closer together toward the ends', () => {
  assert.equal(FRAMES.length, 306);
  const gap = FRAMES.slice(1).map((f, i) => f.x - FRAMES[i].x), mid = between(100, 160), at = x => gap[FRAMES.findIndex(f => f.x > x)];
  assert.ok(gap.every(g => g > .5 && g < .98), 'two frames too near or too far');
  assert.ok(mid.slice(1).every((f, i) => Math.abs(f.x - mid[i].x - .9144) < .02), 'three feet amidships');
  assert.ok(at(8) < .75 && at(250) < .75, 'closing up at stern and stem');
});

test('nearest and middle agree with the frames', () => {
  for (const f of [FRAMES[3], FRAMES[150], FRAMES[300]]) { assert.equal(nearest(f.x + .1).name, f.name); assert.ok(Math.abs(nearest(f.x + .1).off - .1) < 1e-9); }
  for (const x of [20, 100, 200]) { const m = middle(x), [a, b] = [between(m - 1, m).at(-1).x, between(m, m + 1)[0].x]; assert.ok(Math.abs(m - (a + b) / 2) < 1e-9); }
});

test('a beam stops at every hole in the deck and at the ship’s side', () => {
  let cut = 0;
  for (const d of ['boat', 'A', 'B', 'C']) for (const {x} of between(40, 200)) for (const [a, b] of lengths(d, x)) {
    assert.ok(Math.max(-a, b) <= ((d === 'boat' || d === 'A') && deckHalf(d, x) > 13 ? edgeHalf(x) : deckHalf(d, x)),`${d} ${x} reaches out of the ship`);
    for (const c of plan.cuts.filter(c => c.deck === d)) for (let y = a; y <= b; y += .1) assert.ok(!inside(c.outline, x, y) || Math.min(y - a, b - y) < .1, `${d} ${x.toFixed(2)} crosses a hole at ${y.toFixed(1)}`);
    if (Math.abs(a + b) > .3) cut++;
  }
  assert.ok(cut > 50, 'no beam is cut anywhere: the holes are not read');
});

// Walk-2 note 164: "you've just randomly cut a structural beam to throw in a staircase?" Of 486 beam ends at the openings
// of stairs and lifts 56 stood on anything. The two of 44A end on the curved coaming of the after grand staircase on A.
test('a beam cut for a stair or a lift ends on a carling or a girder', () => {
  const CURVED = new Set(['beam/A/44A', 'beam/A/44A-1']), deck = r => r.id.replace(/^steel\//, '').split('/')[1], holds = [...pieces('trunk carling'), ...pieces('carling'), ...pieces('girder')], loose = []; let ends = 0;
  for (const c of plan.cuts) if (['stairs', 'lift', 'shaft'].includes(c.kind) && !/^Light and air/.test(c.name)) for (const r of pieces('beam', c.a - .1, c.b + .02)) if (deck(r) === c.deck) for (const [p, edge] of [[r.path[0], c.hi], [r.path.at(-1), c.lo]]) {
    if (Math.abs(p[1] - edge) > .35) continue; ends++; const id = r.id.replace(/^steel\//, '');
    if (!CURVED.has(id) && !holds.some(q => deck(q) === c.deck && Math.abs(q.path[0][1] - p[1]) < .23 && q.path[0][0] < p[0] + .1 && q.path.at(-1)[0] > p[0] - .02)) loose.push(`${id} at ${c.name}`);
  }
  assert.ok(ends > 400, `only ${ends} ends looked at`); assert.deepEqual(loose, []);
});

test('a beam is drawn at its frame, as deep as its section', () => {
  for (const S of [CHANNEL, LIGHT]) { const B = []; beamAt({box: (a, b) => B.push(a, b)}, 100, [-5, 5], 20, S); const z = B.map(p => p[2]), x = B.map(p => p[0]); assert.equal(facing(100) > 0 ? Math.min(...x) : Math.max(...x), 100); assert.ok(Math.abs(Math.max(...z) - Math.min(...z) - S.deep) < 1e-9); assert.ok(Math.abs(Math.max(...x) - Math.min(...x) - S.flange) < 1e-9); }
  // Flanges look away from amidships: read on Olympic at 17F to 38F and at 64A to 79A.
  const at = n => FRAMES.find(f => f.name === n).x; for (const n of ['17F', '38F']) assert.equal(facing(at(n)), 1); for (const n of ['64A', '79A']) assert.equal(facing(at(n)), -1);
  assert.equal(sectionUnder('boat'), LIGHT); assert.equal(sectionUnder('A').deep, .178); assert.equal(sectionUnder('D'), CHANNEL);
});

test('deep frames, strong beams, girders and pillars all stand on frames', () => {
  for (const [what, least] of [['web frame', 90], ['strong beam', 20], ['pillar', 500]]) { const P = pieces(what); assert.ok(P.length > least, what); for (const p of P) if (p.on) {
    // Between two frames a pillar stands on a carling, which itself ends on the beams of both.
    const c = pieces('trunk carling').find(q => q.id === p.on), [x, y, z] = p.path[0]; assert.ok(c, `${p.id} stands on nothing`);
    assert.ok(c.path[0][0] < x && c.path[1][0] > x && Math.abs(c.path[0][1] - y) < .002 && c.path[0][2] < z && z - c.path[0][2] < .3, `${p.id} misses its carling`);
    for (const e of c.path) assert.ok(Math.abs(nearest(e[0]).off) < .002, `${c.id} ends off its frame`);
  } else assert.ok(Math.abs(nearest(p.path[0][0]).off) < .002, `${p.id} stands off its frame`); }
  // The bath has five pillars a side line, on the odd frames 49F to 57F (st0280), and the saloon ten.
  const on = (d, a, b) => [...new Set(pieces('pillar', a, b).filter(p => p.id.includes(`/pillar/${d}/`)).map(p => nearest(p.path[0][0]).name))], at = n => FRAMES.find(f => f.name === n).x;
  assert.deepEqual(on('F', at('48F'), at('58F')), ['49F', '51F', '53F', '55F', '57F']);
  assert.deepEqual(on('D', at('20A'), at('14F')).sort(), ['18A', '12A', '9A', '6A', '3A', '1F', '4F', '7F', '10F', '13F'].sort());
  assert.ok(lengths('boat', 150).at(-1)[1] > 14.2, 'beams reach the edge of the boat deck');
  assert.ok(pieces('girder').length > 50&& pieces('side stringer').length >= 4);
  assert.ok(pieces('web frame')[0].evidence && pieces('web frame')[0].status, 'evidence comes with the piece');
  assert.ok(isWeb(pieces('web frame')[4].path[0][0]) && !isWeb(pieces('web frame')[4].path[0][0] + .3));
});

// The fault this file is for: every place had three feet of its own to count by.
test('nobody steps along the ship by three feet of his own', () => {
  const bad = [];
  for (const f of readdirSync(root, {recursive: true}).filter(f => f.endsWith('.mjs'))) readFileSync(new URL(f.replaceAll('\\', '/'), root), 'utf8').split('\n').forEach((l, i) => { if (/\+= *\.9144?\b|\/ *\.9144?\)|\b(every|beams|frames|step) *[=:] *\.915\b/.test(l.replace(/\/\/.*/, ''))) bad.push(`${f}:${i + 1}`); });
  assert.deepEqual(bad, [], 'take the stations from steel.mjs');
});

// The same fault in another dress: a ceiling divided evenly, or stations written
// down as numbers. A line that draws beams, coffers or ribs across the ship, or one
// of the three before it, may not hold a list or a division of stations. Lines that
// run fore and aft are lists of y and stay under 15. `KEPT` are places where the
// picture shows joiner's work off the frames: file, and what the line holds.
const KEPT = [];
export const privateStations = text => {
  const L = text.split('\n').map(l => l.replace(/\/\/.*/, '')), n = '\\d{2,3}\\.\\d+', bad = [];
  const list = new RegExp(`\\b(xs|xa|BEAMS|stations)\\s*=\\s*(range\\(\\s*${n}|\\[\\s*${n}\\s*,\\s*${n}\\s*,\\s*${n})`), loop = /for \(let x = [^;]*;[^;]*; x \+= [\d.]+\)/, draws = /\b(beamed|coffers|beam|beamAt|girder|channel)\(/;
  L.forEach((l, i) => { if ((list.test(l) || loop.test(l)) && L.slice(i, i + 4).some(q => draws.test(q))) bad.push(i + 1); });
  return bad;
};
test('no room divides its own ceiling or writes down its own beams', () => {
  assert.deepEqual(privateStations('const xs = range(155.62, 165.92, 4), ys = [3.3, 5];\nmirrored(s, q => { coffers(q, xs, ys); });'), [1]);
  assert.deepEqual(privateStations('const xs = [85.28, 86.72, 88.16, 89.60];\ncoffers(g, xs, ys);'), [1]);
  assert.deepEqual(privateStations('for (let x = Math.ceil(a / .9) * .9; x < b; x += .9) beam(g, x);'), [1]);
  assert.deepEqual(privateStations('const xs = beamsIn(155.62, 165.6);\nbeamed(g, xs, ends, [3.4, 6.24, 8.25], z);'), []);
  const bad = [];
  for (const f of readdirSync(root, {recursive: true}).filter(f => /^(rooms|trades).*\.mjs$|^(smoking|front|cabins)\.mjs$/.test(f))) { const t = readFileSync(new URL(f.replaceAll('\\', '/'), root), 'utf8'), L = t.split('\n'); for (const i of privateStations(t)) if (!KEPT.some(([k, s]) => f.endsWith(k) && L[i - 1].includes(s))) bad.push(`${f}:${i} ${L[i - 1].trim().slice(0, 90)}`); }
  assert.deepEqual(bad, [], 'ask steel.mjs between(), or beamsIn() of steel-rooms.mjs');
});
