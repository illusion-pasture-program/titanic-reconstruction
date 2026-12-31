// The promenade of A at arm's length: trades/deck-a.mjs and what it shares with
// houses.mjs, upper.mjs and front.mjs. Figures: st0399 (camera st0399e) and st0339.
import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {plan, deckZ, inside} from '../fresh/ship/plan.mjs';
import {entries} from '../fresh/ship/networks.mjs';
import {edgeHalf} from '../fresh/ship/sheets.mjs';
import {exposed} from '../fresh/ship/air.mjs';
import {FRAMES, LIGHT, nearest, pieces} from '../fresh/ship/steel.mjs';
import {A_FORE, RAIL} from '../fresh/ship/side.mjs';
import {readings} from '../fresh/ship/readings.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import * as H from '../fresh/ship/houses.mjs';
import * as A from '../fresh/ship/trades/deck-a.mjs';
import {A_ROW, aRow} from '../fresh/ship/topside.mjs';

const s = new Ship(); s.props = await loadProps({only: ['deck-ceiling-lamp', 'deck-a-rail-ball']});
// Parents of the trade's parts, which the modules before it draw.
for (const id of ['ship', 'hull', 'deck/A', 'deck/boat', 'hull/joint-aft', 'upper/a-posts', 'front/a-house', 'front/a-bulwark', 'front/boat-deck']) if (!s.byId.has(id)) s.part({id, name: id, parent: id === 'ship' ? undefined : 'ship', material: 'white', evidence: 'test', status: 'inferred'});
A.default(s);
const corners = id => { const p = s.byId.get(id), out = []; for (let t = p.from; t < p.to; t++) out.push(s.pos.slice(s.idx[t] * 3, s.idx[t] * 3 + 3)); return out; };
const own = s.parts.filter(p => p.id.startsWith('deck-a/'));

test('every part says what it rests on, and Olympic is called Olympic', () => {
  assert.ok(own.length > 15);
  for (const p of own) { assert.ok(p.evidence && p.status, p.id); if (p.status === 'sister') assert.equal(p.ship, 'Olympic', p.id); if (!/st0/.test(p.evidence)) assert.ok(p.status === 'sister' || p.status === 'inferred' && /plan|Bob Read/.test(p.evidence), p.id); }
});

test('nothing under the edge of the boat deck comes out through the bridge wing', () => {
  const face = readings.wing.curve[0][0]; for (const p of corners('deck-a/edge-bar-fore')) assert.ok(p[0] < face - .04, `the channel reaches x ${p[0].toFixed(2)}, the wing stands at ${face}`);
  // Nor do the members out from the front wall: the plate slants, so each has its own end.
  const c = readings.wing.curve.map(([x, y]) => [x, Math.abs(y)]).sort((a, b) => a[1] - b[1]);
  for (const [x, y, z] of corners('deck-a/front-framing')) { const i = c.findIndex(p => p[1] >= Math.abs(y)); if (i < 1) continue; const [p, q] = [c[i - 1], c[i]], at = p[0] + (q[0] - p[0]) * (Math.abs(y) - p[1]) / (q[1] - p[1]); assert.ok(x < at - .02, `a member at y ${y.toFixed(2)}, z ${z.toFixed(2)} reaches x ${x.toFixed(2)}, the plate stands at ${at.toFixed(2)}`); }
});

test('the wood of the rail tops at 1.11 and nothing of the bulwark stands higher', () => {
  assert.equal(RAIL.top, H.RAIL_A); assert.ok(Math.abs(RAIL.top - 1.116) < .012 && Math.abs(RAIL.top - RAIL.cap - 1.04) < .012);
  const g = new Ship(); g.part({id: 'w', name: 'w', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, h => A.stiffeners(h, 100, 130));
  for (let i = 0; i < g.pos.length; i += 3) assert.ok(g.pos[i + 2] - deckZ('A', g.pos[i]) < RAIL.top - RAIL.cap + 1e-4);
  for (const p of corners('deck-a/front-cap')) assert.ok(p[2] - deckZ('A', A.FRONT.palm) < RAIL.top + .002);
});

test('stiffeners stand on every frame, straight inside nearly to the deck, blunt at the head, a dark spot by each', () => {
  const g = new Ship(); g.part({id: 'w', name: 'w', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, h => A.stiffeners(h, 118, 130.9));
  for (const {name, x} of FRAMES.filter(f => f.x > 118 && f.x < 130.9)) {
    const P = []; for (let i = 0; i < g.pos.length; i += 3) if (Math.abs(g.pos[i] - x) < .012) P.push([edgeHalf(x) + g.pos[i + 1], g.pos[i + 2] - deckZ('A', x)]);
    assert.ok(P.length, `none at ${name}`); const deep = (a, b) => Math.max(...P.filter(p => p[1] >= a && p[1] <= b).map(p => p[0])), post = H.A_FRAMES.includes(x);
    assert.ok(Math.abs(deep(.3, .8) - (post ? A.POST.deep : .09)) < .002, `${name}: ${deep(.3, .8)}`); assert.ok(deep(0, .02) < .05, `${name} spreads at the foot`);
    // Heads read .92 to .95 at the plate and .78 to .81 at the edge (st0312); no point, a cut .04 broad.
    if (post) continue; const top = Math.max(...P.map(p => p[1])); assert.ok(top > .919 && top < .951, `${name}: head ${top}`); assert.ok(deep(top - .001, top) > .035, `${name}: a pointed head`);
    assert.ok(deep(.08, .12) > .088, `${name}: its inner edge curves away above the foot`);
    assert.ok(Array.from({length: g.pos.length / 3}, (_, i) => g.pos.slice(i * 3, i * 3 + 3)).some(p => Math.abs(p[0] - x - A.SPOT.on) < .02 && Math.abs(p[2] - deckZ('A', x) - .90) < .03), `${name}: no spot forward of it`);
  }
});

test('posts, line and edge of the open side are those of st0399 and st0312', () => {
  const x = H.A_FRAMES[4], P = corners('deck-a/posts').filter(p => Math.abs(p[0] - x) < .5 && p[1] < 0).map(([X, y, z]) => [X - x, y + edgeHalf(x), z]), beam = A.under(x), mid = P.filter(p => p[2] < beam - .5 && p[2] > deckZ('A', x) + 1.2);
  const deep = Math.max(...mid.map(p => p[1])) - Math.min(...mid.map(p => p[1])); assert.ok(deep > .115 && deep < .14, `post ${deep.toFixed(3)} deep`);
  const knee = Math.max(...P.map(p => p[1])); assert.ok(knee > .34 && knee < .39, `knee ${knee.toFixed(3)}`);
  assert.ok(P.every(p => p[1] < .2 || Math.abs(p[0]) < .01), 'the knee lies in the web of the beam');
  // Made fast 2.08 (st0399) to 2.14 (st0312) up, and carried on past the last post to the swept plate.
  assert.ok(A.LINE.up > 2.08 && A.LINE.up < 2.14); const L = corners('deck-a/weather-line').map(p => p[0]); assert.ok(Math.max(...L) > Math.max(...H.A_FRAMES) + 2);
  // The strip at the edge ends above the lower edge of the beams.
  for (const id of ['deck-a/edge-bar-aft', 'deck-a/edge-bar-fore']) for (const p of corners(id)) assert.ok(p[2] > A.under(p[0]) + .08, id);
  for (const id of ['upper/a-posts', 'upper/a-bulwark', 'upper/a-weather-line']) assert.ok(id && /upper/.test(String(A.before)), id);
});

test('the framing at the front of A is drawn from the list of steel, faces outward', () => {
  const P = corners('deck-a/front-framing'), near = y => P.filter(p => Math.abs(p[1] - y) < .1);
  for (const what of ['carling', 'arched web']) for (const {path: [a, b], size} of pieces(what)) {
    const Q = near(a[1]), X = Q.map(p => p[0]); assert.ok(Math.abs(Math.min(...X) - a[0]) < .002 && (Math.abs(Math.max(...X) - b[0]) < .002 || what === 'carling' && Math.max(...X) < b[0]), `${what} at ${a[1]}`); // the plate of the wing may cut a carling short
    const down = Math.max(...Q.map(p => deckZ('boat', p[0]) - .1 - p[2])); assert.ok(Math.abs(down - size[1]) < .003, `${what} ${down}`);
  }
  // An outward surface about a closed body holds a volume above nothing; these are open at
  // the top only by the weld, so each piece by itself gives its own steel within a tenth.
  const vol = Q => { let v = 0; const o = Q[0]; for (let i = 0; i < Q.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => Q[i + k].map((q, j) => q - o[j])); v += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; } return v; };
  for (const y of [-7.05, -5.7, -2.95, 0, 2.95, 5.7, 7.05]) assert.ok(vol(near(y)) > .002, `inside out at ${y}: ${vol(near(y))}`);
  // The box hangs clear of heads, .43 to .50 under the plating as read.
  for (const p of corners('deck-a/duct/front-trunk')) assert.ok(p[2] - deckZ('A', p[0]) > 2.34); assert.ok(A.TRUNK.deep >= .43 && A.TRUNK.deep <= .50);
});

test('all that hangs overhead hangs from the beams and stays clear of heads and houses', () => {
  // A lead may come down to a board that the electrical list sets on the outside of a wall.
  const boards = entries().filter(e => /^el\/(em\/)?box\/A-/.test(e.id)).flatMap(e => [e.at, ...Object.values(e.joints ?? {})]), down = (x, y) => boards.some(p => Math.hypot(p[0] - x, p[1] - y) < .25);
  for (const id of own.map(p => p.id).filter(id => /^deck-a\/(duct\/box|pipe\/(?!fire|down)|cable\/conduit)/.test(id))) for (const [x, y, z] of corners(id)) {
    if (down(x, y)) continue;
    assert.ok(z - deckZ('A', x) > 2.28, `${id} hangs ${(z - deckZ('A', x)).toFixed(2)} over A at ${x.toFixed(1)}`); assert.ok(z < deckZ('boat', x) - .09, `${id} goes through the deck at ${x.toFixed(1)}`);
    // Along its lane; the ends turn in to a house, each where its run says.
    if (Math.abs(y) > 9.8 && !/inner|small/.test(id)) assert.ok(exposed('A', x, y), `${id} runs into a house at ${x.toFixed(1)}, ${y.toFixed(2)}`);
  }
  // Runs do not go through one another.
  const lanes = [[A.BOX.lo, A.BOX.hi], ...A.PIPES.map(p => [p.y - p.r * 1.3, p.y + p.r * 1.3])].sort((a, b) => a[0] - b[0]); for (let i = 1; i < lanes.length; i++) assert.ok(lanes[i][0] > lanes[i - 1][1] - .062, `${lanes[i - 1]} and ${lanes[i]}`);
});

test('two rows of lamps in turn, each midway between two beams', () => {
  const inner = A.innerRow(), outer = aRow(0, 300); assert.ok(inner.length > 24);
  for (const [x] of [...inner, ...outer]) assert.ok(Math.abs(Math.abs(nearest(x).off) - .457) < .01, `${x} hangs under a beam`);
  assert.ok(outer.some(([x, y]) => y > 0 && Math.abs(x - 130.30) < .05), 'none where st0399 has one'); assert.ok(inner.some(([x, y]) => y > 0 && Math.abs(x - 128.47) < .05 && Math.abs(y - 10.25) < .02));
  assert.equal(A_ROW.every, 8); assert.equal(inner.length % 2, 0);
});

test('every ceiling lamp of the promenade has deck above it, and no lamp hangs in a stair', () => {
  const cuts = plan.cuts.filter(c => c.deck === 'boat'), open = (x, y) => cuts.some(c => [[0, 0], [.17, 0], [-.17, 0], [0, .17], [0, -.17]].some(([a, b]) => inside(c.outline, x + a, y + b)));
  assert.ok(cuts.length > 10); assert.ok(open(194.31, 10.25) && open(194.31, -10.25), 'the openings of the stairs to the bridge are not in the plan');
  const drawn = s.placed.filter(p => /ceiling-lamp/.test(p.kind)).map(p => p.p); assert.equal(drawn.length, A.innerRow().length + 2); // and the one by the wall, on each side
  for (const [x, y] of [...drawn, ...A.innerRow(), ...aRow(0, 300)]) { assert.ok(Math.abs(y) < edgeHalf(x), `no deck over the lamp at ${x}, ${y}`); assert.ok(!open(x, y), `the lamp at ${x.toFixed(2)}, ${y} hangs in an opening of the boat deck`); }
  assert.ok(!A.innerRow().some(([x]) => x > 190), 'the pair at x 194.31 is left out, not moved');
});

test('rivets sit in the flange of their beam at the pitch that was read', () => {
  const R = s.placed.filter(p => p.kind === 'deck-a/rivets-8'); assert.ok(R.length > 800, `${R.length}`);
  for (const p of R) { const f = nearest(p.p[0]); assert.ok(Math.abs(f.off) > .01 && Math.abs(f.off) < LIGHT.flange, `${p.p}`); assert.ok(exposed('A', p.p[0], p.p[1])); }
  assert.ok(Math.abs(A.PITCH - .128) < .003);
});

test('posts of the recess stand on frames, before its mouth; pipes at posts', () => {
  const {posts, from, to, y} = A.RECESS; for (const n of posts) { const x = FRAMES.find(f => f.name === n).x; assert.ok(x > from - .1 && x < to, n); for (const k of [-1, 1]) assert.ok(exposed('A', x + .3, k * (y - 1)), `${n}: a wall behind it`); }
  for (const n of A.DOWN) assert.ok(H.A_FRAMES.includes(FRAMES.find(f => f.name === n).x), n);
});

test('each bay window has its frame and rail, and no rail crosses the glass', () => {
  const W = A.bayWindows(); assert.equal(W.length, 18);
  for (const w of W) { const h = A.railUnder(w.opening.sill); assert.ok(h + .05 < w.opening.sill, `${w.room}: rail ${h}, sill ${w.opening.sill}`); }
  // Outside the plate of every wall, also of the slanting ones, which the plan runs either way.
  // The lounge has no rail on the slant that looks forward (st0399).
  const bare = w => w.room === 'a-lounge' && w.p[1] !== w.q[1] && w.q[1] > w.p[1];
  for (const id of ['deck-a/bay-rails', 'deck-a/bay-frames']) for (const w of W.filter(w => !(id === 'deck-a/bay-rails' && bare(w)))) {
    const [mx, my] = [(w.p[0] + w.q[0]) / 2, (w.p[1] + w.q[1]) / 2], L = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]), e = [(w.q[0] - w.p[0]) / L, (w.q[1] - w.p[1]) / L];
    const out = corners(id).map(([x, y]) => [(x - mx) * e[0] + (y - my) * e[1], (x - mx) * e[1] - (y - my) * e[0]]).filter(([u, v]) => Math.abs(u) < L / 2 + (id === 'deck-a/bay-rails' ? .40 : .01) && Math.abs(v) < .2).map(q => q[1]);
    // A rail stands off the wall; a frame lies in the opening and no wood on the wall round it.
    if (id === 'deck-a/bay-rails') assert.ok(out.length && Math.max(...out) > .06, `${id} ${w.room} at ${mx.toFixed(1)}: ${Math.max(...out)}`); else assert.ok(out.length && Math.max(...out) < .053, `${id} ${w.room}: stands ${Math.max(...out)} out of the wall`);
  }
  // st0399: sill 1.06, rail .90; st0312: sill 1.13, rail .96.
  for (const [sill, up] of [[1.06, .90], [1.13, .96]]) assert.ok(Math.abs(A.railUnder(sill) - up) < .01, `rail under a sill at ${sill}`);
  // Knobs of the smoking room .72 apart.
  for (const r of A.bayRails().filter(r => r.room === 'a-smoke')) { const n = Math.round((r.b - r.a) / .72); assert.ok(Math.abs((r.b - r.a) / n - .72) < .08, `${(r.b - r.a) / n}`); }
});

test('the front of A by the camera of st0339: rail, brackets, frames, stays, cap', () => {
  const F = A.FRONT, z = deckZ('A', F.palm), P = corners('deck-a/front-stays'); assert.ok(F.rail > .945 && F.rail < .965);
  for (const y of F.read) assert.ok(F.brackets.includes(y)); for (let i = 1; i < F.brackets.length; i++) { const d = F.brackets[i] - F.brackets[i - 1]; assert.ok(d > 1 && d < 1.4, `brackets ${d.toFixed(2)} apart`); }
  for (const y of F.seen) assert.ok(F.stays.some(s => s[0] === y), `no stay at ${y}`); for (const y of [3.6, 5.7, 6.7, 7.2]) assert.ok(F.frames.includes(y));
  assert.ok(Math.min(...P.filter(p => Math.abs(p[1]) < 12).map(p => p[0])) > A_FORE.front - .72); const top = Math.max(...P.map(p => p[2])) - z; assert.ok(top > .68 && top < .72, `heads ${top}`);
  // Each head lies along a frame, on one side of it.
  for (const [, f] of F.stays) assert.ok(F.frames.includes(f)); const front = corners('deck-a/front-frames').filter(p => p[0] > F.face - .001); assert.ok(front.length && front.every(p => F.frames.some(y => Math.abs(Math.abs(p[1]) - y) < .007) || Math.abs(p[1]) > 13.5), 'a flange on a frame');
  const cap = corners('deck-a/front-cap').map(p => p[0]); assert.ok(Math.abs(Math.max(...cap) - A_FORE.front) < .03 && Math.max(...cap) - Math.min(...cap) > .28 && Math.max(...cap) - Math.min(...cap) < .32, 'broad rail');
});

test('casements and linings of the bays end behind the face of the plate, and are as dark as the frame outside', () => {
  for (const [file, word] of [['rooms/lounge-saloon.mjs', '-.094'], ['rooms/lounge-reading.mjs', '-.084'], ['smoking.mjs', '-.018']]) {
    const line = readFileSync(new URL(`../fresh/ship/${file}`, import.meta.url), 'utf8').split('\n').find(l => /^\s+sash\(/.test(l) && l.includes('mullions')); assert.ok(line.includes(`set: ${word}`) && line.includes("wood: 'store/teak-dark'"), `${file}: ${line}`);
  }
});

test('no corner of a stiffener lies within 1 cm over its flange: the light takes it for buried', () => {
  assert.ok(A.STIFF.blunt > .038 + .01, `tip at ${A.STIFF.blunt}`); assert.ok(A.STIFF.deep - A.STIFF.blunt > .02, 'the head still slopes');
});

test('no part of the promenade reaches farther than a pack allows', () => {
  for (const p of own) { const X = corners(p.id).map(c => c[0]); if (X.length) assert.ok(X.reduce((a, b) => Math.max(a, b)) - X.reduce((a, b) => Math.min(a, b)) < 130, p.id); }
});

test('it stays within its budget', () => {
  const n = own.reduce((t, p) => t + (p.to - p.from) / 3, 0); assert.ok(n < 190000, `${n} triangles drawn`); // with the rivets under the rail (19000, before a kind set down 280 times) and with bulwark, posts and line, some 40000, which stood under upper/ before
  const kind = k => { const p = s.kinds.byId.get('kind/' + k); return (p.to - p.from) / 3 * s.placed.filter(q => q.kind === k).length; };
  for (const k of ['deck-a/rivets-8']) assert.ok(kind(k) < 400000, `${k}: ${kind(k)} over all places`);
});
