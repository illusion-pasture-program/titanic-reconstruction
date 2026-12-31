// The ship's side and the steel under the decks as one sees them from inside: knees, laps, coal
// shoots and small pieces, all in the one list. fresh/ship/structure/side.mjs and under.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {items, solid, volume, toe} from '../fresh/ship/structure/list.mjs';
import {KNEE, BELOW_B, seams} from '../fresh/ship/structure/side.mjs';
import {shootPlates, proudStrakes, HEADS} from '../fresh/ship/structure/under.mjs';
import {SHOOTS, deckZ} from '../fresh/ship/plan.mjs';
import {sectionUnder, isWeb} from '../fresh/ship/steel.mjs';
import {steelUnder} from '../fresh/ship/lay.mjs';
import {POSTS} from '../fresh/ship/third-class.mjs';

const L = items(), of = w => L.filter(m => m.what === w), by = new Map(L.map(m => [m.id, m])), near = (a, b, e, say) => assert.ok(Math.abs(a - b) <= e, `${say}: ${a} for ${b}`);

// The Shipbuilder 1911, Fig. 14; st0406 and H1502 have a dark band with one pale line there.
test('a bar runs under the outer ends of the beams of A, on both sides, and every length of it hangs on beams', () => {
  const E = of('edge bar'), beams = of('beam').filter(b => b.deck === 'A').map(b => b.x); assert.ok(E.length > 280 && E.filter(i => i.id.endsWith('-p')).length === E.length / 2, `${E.length} lengths`);
  for (const e of E) { assert.ok(e.path.every(p => p[0] > 61.8 && p[0] < 195), e.id); for (const x of e.beams) assert.ok(beams.some(b => Math.abs(b - x) < .02), `${e.id} hangs on no beam at ${x}`); }
});

test('no knee reaches over the middle line at the ends of the ship', () => {
  for (const k of of('beam knee')) assert.ok(Math.min(...k.ring.map(p => p[0])) > 0, k.id);
});

test('a knee stands at every beam of B and below that ends on an ordinary frame', () => {
  const K = of('beam knee'), has = new Set(K.flatMap(k => { const f = k.to.find(t => t.id.startsWith('frame/')), b = k.to.find(t => t.id.startsWith('beam/')); assert.ok(f && b, `${k.id} is riveted to beam and frame`); return f.id + b.id; }));
  assert.ok(K.length > 3300, `${K.length} knees`);
  for (const k of K) { assert.ok(BELOW_B.includes(k.deck)); const f = by.get(k.to.find(t => t.id.startsWith('frame/')).id); assert.ok(Math.min(...f.path.map(p => p[2])) < Math.min(...k.ring.map(p => p[1])) + .06, `${k.id} hangs on a frame that begins above it`); assert.ok(volume(solid(k)) > 0, `${k.id} is inside out`); }
  const bare = []; for (const f of of('frame')) for (const t of f.to) { const b = by.get(t.id); if (b?.what === 'beam' && BELOW_B.includes(b.deck) && !has.has(f.id + b.id)) bare.push([f, b]); }
  const shoot = ([f]) => SHOOTS.some(q => q.side === f.port && (Math.abs(q.a - f.x) < .02 || Math.abs(q.b - f.x) < .02));
  // Besides shoots: under F where a deep frame stands below, and five stubs of beams at B by the
  // hawse, cut off at the opening within the knee's own reach.
  const deep = ([f, b]) => isWeb(f.x) && Math.min(...f.path.map(p => p[2])) > b.path[0][2] - .6, stub = ([, b]) => Math.min(...b.path.map(p => Math.abs(p[1]))) > .5 && Math.abs(Math.abs(b.path[0][1]) - Math.abs(b.path.at(-1)[1])) < .9;
  assert.deepEqual(bare.filter(p => !shoot(p) && !deep(p) && !stub(p)).map(p => p[0].id + ' ' + p[1].id), []);
});

test('the knee has the form read on H1550', () => {
  const k = by.get('beam knee/E/52F-s') ?? of('beam knee').find(m => m.deck === 'E' && m.x > 170 && m.port < 0), S = sectionUnder('E', k.x), Z = k.ring.map(p => p[1]), Y = k.ring.map(p => p[0]), foot = by.get(k.to.find(t => t.id.startsWith('beam/')).id).path[0][2] - S.deep / 2, edge = toe(k.x, foot) - .254;
  near(foot - Math.min(...Z), .55, .01, 'reach under the beam'); near(edge - Math.min(...Y), KNEE.lap, .01, 'reach inboard');
  // Points of the hollow edge, from the frame inboard and under the beam, .05 being what was read.
  for (const [u, v] of [[.40, 0], [.30, .043], [.18, .146], [.064, .287], [.007, .42]]) assert.ok(k.ring.some((p, i) => { const q = k.ring[(i + 1) % k.ring.length], [a, b] = [edge - u, foot - v], d = [q[0] - p[0], q[1] - p[1]], l = d[0] ** 2 + d[1] ** 2, t = Math.max(0, Math.min(1, ((a - p[0]) * d[0] + (b - p[1]) * d[1]) / l)); return Math.hypot(p[0] + d[0] * t - a, p[1] + d[1] * t - b) < .05; }), `the edge passes ${u}, ${v}`);
});

test('the lap of the side plating in the saloon lies where RMG 20506 has it', () => {
  const Z = seams(143, 12, 13.2).map(s => s.z(143)); assert.ok(Z.some(z => z > 12.58 && z < 12.70), Z.join(' '));
});

test('beams under B aft are 9 in deep, over the entrance 10', () => {
  for (const x of [8, 12, 15.5]) near(sectionUnder('B', x).deep, .2286, .0005, `at ${x}`); near(sectionUnder('B', 20).deep, .254, .0005, 'over the entrance');
  // RMG 20507: .0862 of the height of the plate over the floor, like E 89 (.0861).
  near(sectionUnder('B', 14).deep / 2.643, .0862, .002, 'share of the height');
  for (const b of steelUnder('B').beams.filter(b => b.x < 16.4 && b.x > 5)) near(b.head - b.foot, .2286, .001, b.id);
});

test('the girders of the third-class rooms aft stand 4.2 apart', () => {
  const Y = steelUnder('B').girders.filter(g => g.a < 12 && g.b > 12 && g.y > 1).map(g => g.y).sort((a, b) => a - b); near(Y[1] - Y[0], 4.21, .04, 'apart'); near(Y[1], POSTS.outer.y, .001, 'posts under it'); near(Y[0], POSTS.inner.y, .001, 'posts under it');
});

test('deck strakes lie in and out, and lap where the pictures show rivets', () => {
  const S = proudStrakes(L, 'B', 20.5), E = S.flatMap(s => s.edges); for (const [y, e] of [[.77, .03], [2.25, .08]]) assert.ok(E.some(v => Math.abs(v - y) < e) && E.some(v => Math.abs(v + y) < e), `a lap at ${y}: ${E}`);
  // RMG 20507, bay before 127A: an edge at 8.50, its heads .02 inboard on the lower strake.
  const A = proudStrakes(L, 'B', 15.9); assert.ok(A.some(s => Math.abs(s.y1 - 8.50) < .06 && s.edges.includes(s.y1)), JSON.stringify(A));
  // A raised strake lies clear over each lower one that it crosses.
  const P = of('deck plate').filter(p => p.deck === 'E' && !p.id.endsWith('/upper')), box = p => [0, 1].flatMap(k => [Math.min(...p.ring.map(q => q[k])), Math.max(...p.ring.map(q => q[k]))]);
  for (const p of P.filter(p => p.raised)) for (const q of P.filter(q => !q.raised)) { const [a, b, c, d] = box(p), [e, f, g, h] = box(q), x = (Math.max(a, e) + Math.min(b, f)) / 2, y = (Math.max(c, g) + Math.min(d, h)) / 2; if (Math.min(b, f) - Math.max(a, e) > .1 && Math.min(d, h) - Math.max(c, g) > .02) assert.ok(p.put(x, y, 1)[2] >= q.put(x, y, 0)[2] - 1e-6, `${p.id} runs through ${q.id}`); }
});

test('every coal shoot is in the list, plumb, whole and riveted to the ship', () => {
  for (const q of SHOOTS) for (const d of q.down) {
    const P = shootPlates(q, d); assert.ok(P.length >= 3, q.name); for (const p of P) { const m = by.get(p.id); assert.ok(m, `${p.id} is listed`); assert.ok(m.to.length, `${p.id} is tied`); assert.ok(volume(solid(m)) > 0, `${p.id} is inside out`); }
    // No foot that slopes inboard: that came to Olympic with her refit.
    if (q.down.length === 1) near(q.face(deckZ(d, q.x)), q.face(deckZ(d, q.x) + 2), .001, q.name);
  }
});

test('bars, knee and rivets over the third-class entrance come from the list', () => {
  assert.equal(of('deck bar').length, 3); assert.equal(of('girder knee').length, 2); for (const m of [...of('deck bar'), ...of('girder knee')]) { assert.ok(m.to.length, m.id); assert.ok(volume(solid(m)) > 0, m.id); assert.equal(m.status, 'sister'); }
  const B = of('beam').filter(b => b.heads); assert.ok(B.length >= 7 && B.every(b => b.deck === 'B' && b.heads.length === 6 && b.x > 16 && b.x < 23.06)); near(B[0].heads[4].y, HEADS.y[1], .001, 'middle of the group');
});
