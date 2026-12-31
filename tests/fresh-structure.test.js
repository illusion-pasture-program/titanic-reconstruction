// The list of her steel: whole bodies, tied to each other, and the same as what is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import {items, solid, volume, weight, loose, MISSING} from '../fresh/ship/structure/list.mjs';
import {faceAt} from '../fresh/ship/structure/plates.mjs';
import {FRAMES} from '../fresh/ship/steel.mjs';
import {half, foreEnd} from '../fresh/ship/sheets.mjs';
import {plan, inside} from '../fresh/ship/plan.mjs';

const L = items(), of = w => L.filter(m => m.what === w), bodies = new Map(), body = m => { if (!bodies.has(m)) bodies.set(m, solid(m)); return bodies.get(m); };

test('every piece has a name of its own, a source and a status', () => {
  assert.equal(new Set(L.map(m => m.id)).size, L.length);
  for (const m of L) { assert.ok(m.evidence && m.status && m.rolled, m.id); assert.ok(m.status !== 'photograph' || m.what === 'shell plate', m.id); }
  assert.ok(of('shell plate').length > 700 && of('beam').length > 3000 && of('frame').length > 350 && of('pillar').length > 600); assert.ok(MISSING.length > 0);
});

test('every body is closed and turned outward', () => {
  for (const m of L) {
    const {idx} = body(m), edge = new Map(); for (const t of idx) for (let i = 0; i < 3; i++) { const k = t[i] + '>' + t[(i + 1) % 3]; edge.set(k, (edge.get(k) ?? 0) + 1); }
    for (const k of edge.keys()) { const [a, b] = k.split('>'); assert.equal(edge.get(b + '>' + a), edge.get(k), `${m.id} is open at ${k}`); }
    assert.ok(volume(body(m)) > 0, `${m.id} is inside out`);
  }
});

test('the plate that is exported has the face that is drawn', () => {
  for (const p of of('shell plate').filter(p => p.aft && !p.inner).filter((_, i) => i % 7 === 0)) {
    const x = p.aft.x + .5 * (p.fore.x - p.aft.x); if (x > 250 || p.fore.x - p.aft.x < 2) continue; /* the shortest, 1.52, has no point clear of both ends */ const {pos} = body(p), n = pos.length / 2;
    let seen = 0; for (let i = 0; i < n; i++) { const [px, y, z] = pos[i], out = Math.abs(y) - half(px, z); if (px < p.aft.x + 1 || px > p.fore.x - .3) continue; const want = faceAt(px, z, p.side); seen++; assert.ok(out < .09 && out > -.03, `${p.id} ${out.toFixed(3)}`); assert.ok(Math.abs(Math.hypot(...pos[i].map((v, k) => v - pos[i + n][k])) - p.thick) < 1e-6, `${p.id} is not ${p.thick} thick`); void want; } assert.ok(seen > 0);
  }
});

test('beams and frames stand on numbered frames, and frames lie on the shell', () => {
  for (const m of [...of('frame'), ...of('beam'), ...of('web frame'), ...of('strong beam')]) assert.ok(m.x < -.1 ? Math.abs(m.x / .6858 - Math.round(m.x / .6858)) < .01 /* 150A and on, over the counter: at the 27 in of the last frames */ : FRAMES.some(f => Math.abs(f.x - m.x) < .02), m.id);
  for (const m of of('frame')) for (const [x, y, z] of m.path) { const d = half(x, z) - Math.abs(y); assert.ok(d > .015 && d < .053, `${m.id} ${d}`); }
});

test('nothing comes through the shell', () => {
  const bad = {}; for (const m of L) { if (m.deck === 'A' || m.deck === 'boat') continue; if (m.casting || m.outside /* laid on the shell: stem bar, bilge keels, straps */) continue; /* the shaft brackets carry the screws outside her: tests/fresh-stern.test.js */ let most = 0; for (const [x, y, z] of body(m).pos) { if (x < 12 || x > 246 || z < (m.what === 'shell plate' ? 2.2 : .06) /* lower, a plate lies under her, not beside her */ || z > 21.5) continue; most = Math.max(most, Math.abs(y) - half(x, z)); } if (most > (m.what === 'shell plate' ? .12 : .03)) (bad[m.what] ??= []).push(`${m.id} ${most.toFixed(2)}`); }
  assert.deepEqual(Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, `${v.length}: ${v.slice(0, 4).join(', ')}`])), {});
});

// Fins stood out along strake L where an outline ran a millimetre past the last point of a
// section. A plate has no edge much longer than its outline allows.
test('no plate has a corner far from the rest of it', () => {
  for (const m of L) if (m.ring || m.what === 'shell plate') { const {pos, idx} = body(m), n = pos.length / 2; for (let i = 0; i < n; i++) assert.ok(Math.hypot(...pos[i].map((v, k) => v - pos[i + n][k])) < .06, m.id);
    if (m.what === 'shell plate') for (const [a, b] of idx) if (Math.abs(pos[a][0] - pos[b][0]) < .01) assert.ok(Math.hypot(pos[a][1] - pos[b][1], pos[a][2] - pos[b][2]) < 2.6, `${m.id} has a fin`); }
});

test('the bottom is closed from keel to side, and decks leave their openings open', () => {
  const B = of('shell plate').filter(p => p.ring), at = {}; for (const p of B) at[p.strake] = (at[p.strake] ?? 0) + 1; assert.equal(Object.keys(at).join(''), 'ABCDEFGHIJKL');
  for (const x of [20, 60.3, 131, 194.8, 230]) for (const side of [-1, 1]) { // go up the section: each piece begins before the last one ends
    const R = B.filter(p => (p.side === side || !p.side) && p.x[0] <= x && p.x[1] > x).map(p => { const v = p.ring.filter((_, i, A) => true).map(q => q); const lo = Math.min(...v.filter(q => Math.abs(q[0] - x) < 12).map(q => Math.abs(q[1]))), hi = Math.max(...v.map(q => Math.abs(q[1]))); return [p.side ? lo : 0, hi]; }).sort((a, b) => a[0] - b[0]); let end = 0; for (const [a, b] of R) { assert.ok(a <= end + .01, `gap at ${x}`); end = Math.max(end, b); } assert.ok(end > 3); }
  for (const c of plan.cuts) { const X = c.outline.map(p => p[0]), Y = c.outline.map(p => p[1]), m = [(Math.min(...X) + Math.max(...X)) / 2, (Math.min(...Y) + Math.max(...Y)) / 2]; if (!inside(c.outline, ...m)) continue;
    for (const p of of('deck plate')) if (p.deck === c.deck && p.x[0] < m[0] && p.x[1] > m[0]) { const {pos, idx} = body(p); for (const [a, b, d] of idx) if (pos[a][2] === pos[b][2] && inside([pos[a], pos[b], pos[d]], ...m)) assert.fail(`${p.id} covers ${c.name}`); } }
});

test('stem bar, bilge keels and straps lie on the shell and are riveted to it', () => {
  const [bar] = of('stem bar'), K = of('bilge keel'), S = of('strap'); assert.equal(of('stem bar').length, 1); assert.equal(K.length, 2); assert.ok(S.length >= 10, `${S.length} straps`);
  // The fore edge of the bar is the curve of the stem, from the keel to the forecastle.
  const Z = body(bar).pos.filter(p => p[1] === 0); assert.ok(Math.min(...Z.map(p => p[2])) < .1 && Math.max(...Z.map(p => p[2])) > 24); for (const [x, , z] of Z) assert.ok(Math.abs(foreEnd(z) - x) < .002, `bar at z ${z}`);
  for (const k of K) { const X = body(k).pos.map(p => p[0]), long = Math.max(...X) - Math.min(...X); assert.ok(Math.abs(long - 91.4) < .5, `${k.id} ${long}`); }
  for (const s of S) { const {pos} = body(s); for (const [x, y, z] of pos) { const d = Math.abs(y) - half(x, z); assert.ok(d > 0 && d < .11, `${s.id} ${d.toFixed(3)}`); } assert.equal(s.to.length, 2, s.id); }
  for (const m of [bar, ...K]) assert.ok(m.to.length > 10, `${m.id} ${m.to.length}`);
});

test('what is tied to a piece knows it too, and nothing hangs in the air unseen', () => {
  const by = new Map(L.map(m => [m.id, m])); for (const m of L) for (const t of m.to) assert.ok(by.get(t.id)?.to.some(q => q.id === m.id), `${m.id} > ${t.id}`);
  for (const w of ['shell plate', 'frame', 'web frame', 'girder', 'side stringer', 'floor', 'stern frame', 'after bracket', 'forward bracket', 'bracket plate', 'rudder', 'counter plate', 'counter frame']) assert.deepEqual(of(w).filter(m => !m.to.length).map(m => m.id), [], w);
  // Ends that meet a carling, a casing or a bulkhead are not in the list yet (MISSING).
  // The beams of A and the boat deck rest on stanchions, which are missing too.
  const low = of('beam').filter(m => !['A', 'boat', 'roof'].includes(m.deck)), share = q => q.filter(m => loose(m) === 2).length / q.length;
  assert.ok(share(low) < .05, `beams ${share(low).toFixed(3)}`); assert.ok(share(of('pillar')) < .1, `pillars ${share(of('pillar')).toFixed(2)}`);
  assert.ok(MISSING.some(m => /stanchions/.test(m)));
});

test('before the house on A the boat deck is framed out from the wall, as st0339 shows it', () => {
  const beam = n => of('beam').find(m => m.id === `beam/boat/${n}`), ends = m => m.path.map(p => p[1]), near = (a, b, e, what) => assert.ok(Math.abs(a - b) < e, `${what}: ${a}`);
  assert.deepEqual([ends(beam('78F')), ends(beam('79F')), ends(beam('77F')).map(y => Math.abs(y) > 13)], [[-7.05, 7.05], [-5.7, 5.7], [true, true]]);
  const C = of('carling'); assert.deepEqual(C.map(m => m.path[0][1]).sort((a, b) => a - b), [-7.05, -5.7, 0, 5.7, 7.05]);
  // The outer ones run from the wall to the plate of the wing. St0339 has the edge of that plate
  // at x 201.00 by y 7.05 with the deck .22 higher inboard (#2501), so 1.69; read at the height
  // the deck still has, it gave 1.9 to 2.2.
  for (const m of C) { const [a, b] = m.path, long = b[0] - a[0], want = Math.abs(a[1]) > 7 ? [1.6, 1.8] : a[1] ? [1.2, 1.5] : [.9, 1]; assert.ok(long > want[0] && long < want[1] && a[1] === b[1], `${m.id} ${long}`); near(Math.max(...solid(m).pos.map(p => p[2])) - Math.min(...solid(m).pos.map(p => p[2])), .152, .06, m.id); assert.ok(m.to.some(t => t.id === 'beam/boat/78F'), m.id); }
  const W = of('arched web'), P = of('stanchion'); assert.deepEqual([W.length, P.length], [2, 3]);
  for (const m of W) { const p = P.find(q => q.path[0][1] === m.path[0][1]); near(Math.max(...body(m).pos.map(q => q[0])), Math.min(...body(p).pos.map(q => q[0])), .001, 'web to post'); assert.ok(m.to.some(t => t.id === p.id) && m.to.some(t => t.id.startsWith('beam/boat/'))); assert.ok(Math.max(...m.ring.map(q => q[1])) > .8); }
  for (const m of P) near(Math.max(...body(m).pos.map(q => q[1])) - Math.min(...body(m).pos.map(q => q[1])), .13, .001, 'breadth from ahead');
  for (const m of [...C, ...W, ...P]) assert.ok(m.to.some(t => t.id.startsWith('deck/boat/')), `${m.id} hangs from no plate`);
});

test('weights are those of the sections as rolled', () => {
  const b = of('beam').find(m => m.rolled === 'channel 10 in' && m.path[1][1] - m.path[0][1] > 20), kg = weight(b) * 1000 / (b.path[1][1] - b.path[0][1]); assert.ok(kg > 28 && kg < 50, `${kg.toFixed(1)} kg a metre`);
  const p = of('shell plate').find(q => q.strake === 'T' && q.x[0] > 100), t = weight(p); assert.ok(t > 2 && t < 4.6, `${t.toFixed(2)} t: the largest was 4 1/4`);
});
