// The pneumatic tube between the wireless room and the enquiry office on C: one line from mouth
// to mouth, clear of all else, and wide enough in every bend for its carrier.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import way, {ORIGIN, path} from '../fresh/ship/props/purser-tube-way.mjs';
import {BELLWORK, flap} from '../fresh/ship/props/purser-tube-terminal.mjs';
import {DESK} from '../fresh/ship/trades/marconi.mjs';
import {BORE, CASES, FOOT, OUT, R, SIZE, TUBES, curve, downward, runs, tubes} from '../fresh/ship/purser-tube.mjs';
import {deckZ, inside, plan, rooms} from '../fresh/ship/plan.mjs';
import {CARRIER} from '../fresh/ship/props/purser-tube-carrier.mjs';
import {entries, entryOf} from '../fresh/ship/networks.mjs';
import {resolve, work} from '../fresh/ship/systems.mjs';
import {bitsOf, counts, depth} from '../fresh/crew/tools/runs-clash.mjs';
import {field} from '../fresh/crew/tools/steel-cross.mjs';

const sub = (a, b) => a.map((v, k) => v - b[k]), len = v => Math.hypot(...v), mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const offLine = (line, p) => { let best = Infinity; for (let i = 1; i < line.length; i++) { const d = sub(line[i], line[i - 1]), k = d.reduce((s, v) => s + v * v, 0) || 1, t = Math.max(0, Math.min(1, d.reduce((s, v, j) => s + v * (p[j] - line[i - 1][j]), 0) / k)); best = Math.min(best, len(sub(p, mix(line[i - 1], line[i], t)))); } return best; };

test('the list is what the line says', () => {
  const kept = JSON.parse(readFileSync(new URL('../fresh/crew/runs/purser.json', import.meta.url), 'utf8')), plain = e => { const {through, ...o} = e; void through; return JSON.parse(JSON.stringify(o)); };
  assert.deepEqual(kept.map(plain), runs().map(plain), 'run node fresh/crew/tools/purser-tube.mjs --write');
  for (const id of ['signal/message-tube/1', 'signal/message-tube/2']) assert.equal(entries().filter(e => e.id === id).length, 1, `${id} stands in one list only`);
});

test('each tube runs from its mouth in the wireless room to the office, without a gap', () => {
  const office = entryOf('signal/message-tube/office');
  for (const i of [0, 1]) {
    const l = downward(i), t = TUBES[i];
    assert.ok(len(sub(l[0], [t.x, t.y, t.mouth])) < .001); assert.ok(len(sub(l.at(-1), office.joints[i ? 'up' : 'down'])) < .001); assert.ok(Math.abs(l.at(-1)[2] - FOOT.z) < .001);
    for (let k = 2; k < l.length; k++) { const a = sub(l[k - 1], l[k - 2]), b = sub(l[k], l[k - 1]), c = a.reduce((s, v, j) => s + v * b[j], 0) / len(a) / len(b); assert.ok(c > Math.cos(9 * Math.PI / 180), `tube ${i + 1} has a sharp turn at ${l[k - 1].map(v => v.toFixed(2))}`); }
  }
  assert.deepEqual(resolve(entries()).faults.filter(f => /message-tube/.test(f)), []);
});

test('a carrier passes every bend', () => {
  assert.ok(CARRIER.felt < BORE / 2, 'the felt fits the bore'); assert.ok(SIZE > BORE);
  for (const run of tubes()) {
    const l = curve(run, Math.PI / 90), along = [0]; for (let i = 1; i < l.length; i++) along.push(along[i - 1] + len(sub(l[i], l[i - 1])));
    const at = m => { let i = along.findIndex(v => v >= m); if (i < 1) i = 1; return mix(l[i - 1], l[i], (m - along[i - 1]) / (along[i] - along[i - 1])); };
    // The felts, .020 and .127 from its foot, are held in the middle; between and beyond them the shell is stiff.
    const [f0, f1] = [.020, CARRIER.long - .023]; let least = Infinity;
    for (let m = 0; m < along.at(-1) - CARRIER.long; m += .02) { const p = at(m + f0), q = at(m + f1), first = Math.max(0, along.findIndex(v => v > m - .1) - 1), last = along.findIndex(v => v > m + .3), near = l.slice(first, last < 0 ? undefined : last + 1); for (let u = 0; u <= CARRIER.long + 1e-9; u += CARRIER.long / 10) least = Math.min(least, BORE / 2 - (CARRIER.body + .0013) - offLine(near, mix(p, q, (u - f0) / (f1 - f0)))); }
    assert.ok(least > .001, `${run.id}: ${(least * 1000).toFixed(1)} mm left at the narrowest`);
    for (const r of run.bend) assert.ok(r === 0 || r >= R);
  }
});

test('a carrier that is sent stays inside its tube, comes out at the other end and lies there', () => {
  assert.equal(OUT.desk, DESK.top, 'the desk of the wireless room');
  for (const i of [0, 1]) {
    const W = way.works({way: i}), P = path(i), bent = curve(tubes()[i], Math.PI / 90), lower = p => [p[0], p[1], p[2] - .2] /* mouth, bell and end hang lower than the tube of the list */, line = [lower(bent[0]), ...bent, lower(bent.at(-1))], O = ORIGIN[i], rest = P.rows[0].foot, near = sub(rest, O);
    const pose = v => { const M = W.pose(v).carrier, put = q => [0, 1, 2].map(k => M.o[k] + M.X[k] * q[0] + M.Y[k] * q[1] + M.Z[k] * q[2] + O[k]); return [0, .020, CARRIER.long / 2, CARRIER.long - .023, CARRIER.long].map(h => put([near[0], near[1], near[2] + h])); };
    const stood = pose(W.rest); assert.ok(len(sub(stood[0], rest)) < 1e-6 && stood[4][2] - stood[0][2] > CARRIER.long - 1e-6, 'it stands upright at first');
    const held = W.rest, D = W.drives.send; let worst = 0; for (let k = 0; k <= 3000; k++) { const u = P.hand + (P.out - P.hand - .2) * k / 3000 + .15; for (const q of pose(W.at(u, {drive: 'send', start: held}))) worst = Math.max(worst, offLine(line, q)); }
    assert.ok(worst < SIZE / 2 - CARRIER.body, `tube ${i + 1}: ${(worst * 1000).toFixed(1)} mm off the middle`);
    const lies = pose(W.at(D.to, {drive: 'send', start: held})), floor = i ? OUT.desk : OUT.shelf + .006; for (const q of lies) assert.ok(Math.abs(q[2] - floor - CARRIER.felt) < .001, 'it lies on its side'); assert.ok(Math.hypot(lies[2][0] - line.at(-1)[0], lies[2][1] - line.at(-1)[1]) < .01, 'under the mouth');
    assert.ok(D.mains && !W.drives.main.mains, 'the pump needs current, the hand does not');
    assert.ok(P.speed > 5&& P.speed < 15); assert.ok(Math.abs(D.secs - (D.to - D.from) / P.speed) < .3, `${D.secs} s on the way`);
  }
});

test('the hammer on the pin of the flap meets the gong when it is shut, and only then', () => {
  const {pin: [px, pz], gong: [, gz, r], arm} = BELLWORK, dome = [[r, .010], [r * .93, .017], [r * .75, .0235], [r * .5, .0275], [0, .0290]], HEAD = .0075;
  const front = z => { const d = Math.abs(z - gz); if (d > r) return -Infinity; const i = dome.findIndex(([q]) => q <= d), [a, x] = dome[i - 1] ?? dome[0], [b, y] = dome[i]; return .018 + x + (y - x) * (a === b ? 0 : (a - d) / (a - b)); };
  const gap = deg => { const a = deg * Math.PI / 180, x = -.010 - HEAD, z = arm; return px + x * Math.cos(a) + z * Math.sin(a) - front(pz - x * Math.sin(a) + z * Math.cos(a)); }; // the pin turns the flap down and the hammer out
  assert.ok(gap(0) >= 0 && gap(0) < .003, `${(gap(0) * 1000).toFixed(1)} mm from the gong at rest`);
  for (let a = 5; a <= flap.to; a += 5) assert.ok(gap(a) > gap(0) + .001, `at ${a} degrees the hammer is off the gong`);
});

test('no tube lies open where passengers go: only in working places, in the lift shaft or in a casing', () => {
  // Listed is what may show them. All else fails: halls, stairs, passages (most have no room in the plan), cabins, baths.
  const WORK = {boat: ['officers', 'boat-wireless-bedroom', 'boat-marconi', 'boat-silent', 'grand-machinery'], C: ['c-enquiry-office', 'c-purser-s-office']}, lift = plan.lifts.find(l => l.id === 'first');
  const shut = (p, r) => CASES.some(c => c.boxes.some(([lo, hi]) => p.every((v, k) => v > lo[k] - .001 && v < hi[k] + .001) && p[2] - r > lo[2] && p[2] + r < hi[2]));
  const wrong = p => {
    const [x, y, z] = p; if (z < deckZ('boat', x) && x > lift.a && x < lift.b && y > lift.l && y < lift.h) return null;
    const d = ['boat', 'A', 'B', 'C'].find(q => z >= deckZ(q, x)), here = rooms.filter(q => q.d === d && inside(q.ring, x, y)).map(q => q.id);
    return here.some(id => WORK[d]?.includes(id)) || shut(p, SIZE / 2) ? null : `${d}, ${here.join(' and ') || 'a passage'}, at ${p.map(v => v.toFixed(2)).join(' ')}`;
  };
  for (const i of [0, 1]) { const l = downward(i), found = new Set(); for (let k = 1; k < l.length; k++) { const n = Math.ceil(len(sub(l[k], l[k - 1])) / .02); for (let q = 0; q <= n; q++) { const w = wrong(mix(l[k - 1], l[k], q / n)); if (w) found.add(w); } } assert.deepEqual([...found].slice(0, 5), [], `tube ${i + 1} lies open`); }
  // The way it had until fresh-v7, and the places it crossed, are found.
  for (const p of [[165.73, -4.1, 30.775], [165.73, -8.12, 27], [165.73, -8.12, 24], [165.79, -5, 22.3], [164, -11, 22.2]]) assert.ok(wrong(p), `open at ${p}`);
});

test('the tubes keep clear of the car, the walls and the machine of the lift they pass', () => {
  const lift = plan.lifts.find(l => l.id === 'first'), r = SIZE / 2 + .003 /* a clamp */;
  for (const i of [0, 1]) for (const p of downward(i)) { if (p[1] < lift.l || p[1] > 0) continue;
    if (p[2] < 27.72 && p[2] > deckZ('C', p[0])) { assert.ok(p[0] + r < 165.90 - .05, `${p} is .05 from the car`); assert.ok(p[0] - r > 165.70, `${p} is before the back of the shaft`); }
    if (p[2] > 28.24 && p[2] < 28.76) { assert.ok(p[0] + r < 166.13, `${p} is behind the bed of the winding machine`); if (p[2] > 28.45) assert.ok(p[0] - r > 165.96, `${p} is forward of the wall of the hall`); } }
});

test('the tubes, their pipe and their cable lie in nothing else', () => {
  const mine = runs().filter(e => e.path), ids = new Set(mine.map(e => e.id)), steel = field(), found = [];
  const others = entries().filter(e => counts(e) && !ids.has(e.id)).map(e => ({e, w: work(e)}));
  for (const e of mine) {
    const w = work(e), bits = bitsOf(w, 0, .1), lo = [0, 1, 2].map(k => Math.min(...bits.map(b => b.lo[k]))), hi = [0, 1, 2].map(k => Math.max(...bits.map(b => b.hi[k])));
    for (const h of steel(e, w)) found.push(`${e.id} in ${h.steel}`);
    for (const {e: o, w: v} of others) if (!(o.from?.includes?.('el/box/wireless') && e.from.includes('el/box/wireless')) && bitsOf(v).some(b => b.lo.every((q, k) => q < hi[k]) && b.hi.every((q, k) => q > lo[k]) && bits.some(m => depth(m, b)))) found.push(`${e.id} in ${o.id}`);
  }
  assert.deepEqual(found, []);
});
