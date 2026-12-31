// The walls of the deck houses at arm's length: faults 5, 8, 9, 11, 12, 15, 16 and 24 of
// fresh/crew/briefs/close-decks-jobs.md, and what was left over from the round before.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import '../fresh/ship/front.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import {plan, deckZ, raisedAt, afterEdge, A_AFT, POOP_FRONT} from '../fresh/ship/plan.mjs';
import {exposed} from '../fresh/ship/air.mjs';
import {edgeHalf} from '../fresh/ship/sheets.mjs';
import {ROUNDED, WALL_LAMPS} from '../fresh/ship/house-plan.mjs';
import {POOP_DOOR} from '../fresh/ship/photo-places.mjs';
import * as T from '../fresh/ship/topside.mjs';
import * as H from '../fresh/ship/houses.mjs';
import deckWalls, * as W from '../fresh/ship/trades/deck-walls.mjs';

const s = new Ship(); s.props = await loadProps(); s.step = .6;
for (const id of ['hull/white', 'deck/boat', 'deck/A', 'deck/B', 'upper/roofs', 'front/quarters','front/quarters-roof']) s.part({id, parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, () => {});
T.kinds?.(s); deckWalls(s);
const at = i => s.pos.slice(s.idx[i] * 3, s.idx[i] * 3 + 3), nor = i => s.nrm.slice(s.idx[i] * 3, s.idx[i] * 3 + 3);
const corners = id => { const p = s.byId.get('deck-walls/' + id), out = []; assert.ok(p, `no part ${id}`); for (let i = p.from; i < p.to; i++) out.push(at(i)); return out; };
const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const range = (a, b) => v => v > a && v < b, z = x => deckZ('boat', x);

test('every face of the trade looks the way its light falls', () => {
  for (const p of s.parts.filter(p => p.id.startsWith('deck-walls/'))) { let bad = 0, n = 0; for (let i = p.from; i < p.to; i += 3) { const [a, b, c] = [at(i), at(i + 1), at(i + 2)], f = cross(sub(b, a), sub(c, a)), l = Math.hypot(...f); if (l < 1e-9) continue; n++; if (dot(f, nor(i)) / l < -.1) bad++; } assert.ok(bad <= n * .001, `${p.id}: ${bad} of ${n}`); }
});

test('the laps lie on the walls, at the photographed heights, and stop at the doors (5)', () => {
  const [boat, A] = ['boat', 'a'].map(d => [...corners('laps-' + d), ...corners(`laps-${d}-aft`)]);
  for (const [side, x0, x1, h] of [[-1, 170, 194, .342], [1, 170, 194, .342], [-1, 142, 153, .375], [1, 57, 63.9, .375]]) {
    const near = boat.filter(p => p[0] > x0 && p[0] < x1 && Math.sign(p[1]) === side && Math.abs(p[1]) > 3); assert.ok(near.length > 20, `no lap at ${x0}`);
    // Its lower edge stands proud of the wall it lies on, or it is lost in it.
    const wall = W.weatherWalls('boat').find(r => !r.k && r.s === side && r.a < x0 && r.b > x0), face = wall.at + side * wall.off;
    assert.ok(near.filter(p => Math.abs(p[2] - z(p[0]) - h) < .006 && side * (p[1] - face) > .005).length > 8, `lap at ${x0} not at ${h}, or not proud`);
    assert.ok(Math.abs(wall.at - plan.houses.boat.walls.filter(w => Math.abs(w.p[1] - w.q[1]) < .001 && Math.abs(w.p[1] - wall.at) < .02).sort((a, b) => Math.abs(b.q[0] - b.p[0]) - Math.abs(a.q[0] - a.p[0]))[0].p[1]) < .001);
  }
  // House of funnel 4: on its raised floor.
  assert.ok(boat.some(p => p[0] > 74 && p[0] < 81 && Math.abs(Math.abs(p[1]) - 3.11) < .02 && Math.abs(p[2] - z(p[0]) - raisedAt('boat', 74, 2.5) - W.LAP.raised) < .01), 'no lap on the house of funnel 4');
  assert.ok(A.some(p => p[0] > 199 && Math.abs(p[2] - deckZ('A', p[0]) - .37) < .006), 'none at the front of A'); assert.ok(A.some(p => p[0] < 54 && Math.abs(p[2] - deckZ('A', p[0]) - .28) < .006), 'none at the after end of A');
  assert.ok(!A.some(p => p[0] > 60 && p[0] < 199), 'a lap along the side of A, where st0399 and st0312 have smooth paint'); assert.ok(A.filter(p => p[0] > 199).every(p => Math.abs(p[1]) < 8.85), 'the lap of the front runs into the round corner');
  for (const w of W.weatherWalls('boat').filter(w => !w.k && !w.front)) for (const o of w.holes.filter(o => o.lo < .3)) assert.ok(!boat.some(p => p[0] > o.a + .02 && p[0] < o.b - .02 && Math.abs(p[1] - w.at) < .1), `a lap runs over the door at ${o.a}`);
});

test('one half-round along the officers’ house, .955 up, and none on another house (5)', () => {
  const all = corners('half-round'); assert.ok(all.every(p => Math.abs(p[2] - z(p[0]) - .955) < .045)); assert.ok(all.every(p => p[0] > 165.9 && p[0] < 194.96 && Math.abs(p[1]) > 6.4));
  for (const k of [-1, 1]) assert.ok(Math.max(...all.filter(p => Math.sign(p[1]) === k).map(p => p[0])) > 194.9, 'it does not turn the corner');
});

test('a hand rail in every gap between windows, clear of them, a ball at each end (9)', () => {
  // By the gymnasium only the three that st0400 shows; by the second-class entrance one a side,
  // and bare plate forward of its forward window (st0393, deck-port-large).
  const list = W.handRails(), second = list.filter(r => Math.abs(r.y) < 4); assert.equal(list.filter(r => r.y < -8).length, 3); assert.deepEqual(second.map(r => Math.sign(r.y)).sort(), [-1, 1]); assert.ok(second.every(r => r.b < 61.9));
  for (const r of list) for (const w of plan.houses.boat.walls.filter(w => w.opening && Math.abs(w.p[1] - r.y) < .02 && Math.abs(w.q[1] - r.y) < .02)) { const [a, b] = [Math.min(w.p[0], w.q[0]), Math.max(w.p[0], w.q[0])]; assert.ok(r.b < a || r.a > b, `rail ${r.a} to ${r.b} over an opening`); }
  assert.ok(corners('hand-rails').every(p => { const h = p[2] - z(p[0]); return h > 1 && h < 1.1; }));
});

test('walls end where a corner is round, and the round plate meets them (15)', () => {
  const c = corners('corners'); for (const r of ROUNDED) {
    const near = c.filter(p => Math.hypot(p[0] - r.x, p[1] - r.y) < r.r + .2); assert.ok(near.length > 20, `no round corner at ${r.x}`);
    // Nothing stands in the square corner any more, and both ends lie on the faces.
    assert.ok(near.every(p => Math.hypot(p[0] - r.x, p[1] - r.y) > .03)); assert.ok(near.some(p => Math.abs(Math.abs(p[1]) - Math.abs(r.y) - W.PLATE) < .002) && near.some(p => Math.abs(Math.abs(p[0] - r.x) - W.PLATE) < .002));
  }
});

test('the lamp’s screen stands on the side of the bridge (8)', async () => {
  const lamp = (await import('../fresh/ship/props/deck-wall-lamp.mjs')).default, g = new Ship(), P = (await import('../fresh/ship/core.mjs')).place;
  g.part({id: 't', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, h => { for (const l of WALL_LAMPS.filter(l => l.hood)) { const from = h.pos.length; h.at(P(l.x, l.y, 0, Math.atan2(l.out[1], l.out[0])), () => lamp.draw(h, {with: {form: 'plain', screen: true, pipe: false, hand: l.out[1] > 0 ? -1 : 1}})); const xs = []; for (let i = from; i < h.pos.length; i += 3) if (Math.abs(h.pos[i + 1] - l.y) > .2) xs.push(h.pos[i] - l.x); assert.ok(Math.max(...xs) > .15 && Math.max(...xs) > -Math.min(...xs) + .01, `lamp at ${l.x}`); } });
  // Two to starboard (st0403). To port the wall between the pair of windows is bare: st0286 to st0288.
  for (const [side, n] of [[-1, 2], [1, 1]]) { const L = WALL_LAMPS.filter(l => l.hood && Math.abs(l.y) === 6.79 && Math.sign(l.y) === side); assert.equal(L.length, n); if (side > 0) assert.ok(L.every(l => l.x < 188 || l.x > 191)); for (const l of L) assert.ok(l.h < 2.0 && l.h > 1.85); }
});

test('the gymnasium’s eave has no fascia down the wall, and its porch leaves the doors free (11, 24)', () => {
  const eave = corners('gymnasium-eave'), rise = W.GYM.rise; assert.ok(Math.min(...eave.map(p => p[2] - z(p[0]) - rise)) > -.16); assert.ok(Math.max(...eave.map(p => p[2] - z(p[0]) - rise)) < .2);
  assert.ok(Math.min(...eave.map(p => p[1])) < -9.65, 'the porch has no edge');
  const porch = corners('gymnasium-porch'); assert.ok(!porch.some(p => W.PORCH.walls.every(x => Math.abs(p[0] - x) > .08) && p[1] > -9.4 && p[2] - z(p[0]) > .1 && p[2] - z(p[0]) < 2.2), 'something stands in the way in');
});

test('the sign of the second-class entrance is read from aft on both sides (16)', () => {
  const p = s.byId.get('deck-walls/second-porches'), E = W.ENTRY.sign; let n = [0, 0];
  for (let i = p.from; i < p.to; i += 3) { const a = at(i); if (Math.abs(a[0] - (E.x - E.thick / 2 - .002)) < 1e-4 && nor(i)[0] < -.99) n[a[1] < 0 ? 0 : 1]++; }
  assert.ok(n[0] > 60 && n[0] === n[1], `strokes ${n}`);
  const all = corners('second-porches'); assert.ok(all.filter(q => Math.abs(q[1]) > W.ENTRY.edge + .1).every(q => q[2] - z(q[0]) > 2.1), 'the way past the porch is not clear');
});

test('no wall of a deck house ends free under a deck: something lies over its outer face', () => {
  const over = {C: 'B', B: 'A', A: 'boat'}, tops = {A: [], B: [], boat: []};
  for (const [id, u] of [['a-after-edge', 'A'], ['b-after-edge', 'B']]) { const c = corners(id); for (let i = 0; i < c.length; i += 3) tops[u].push(c.slice(i, i + 3)); }
  const within = ([a, b, c], x, y) => { const D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(D) < 1e-9) return false; const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / D, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / D; return u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6; };
  let seen = 0; const free = [];
  for (const [d, u] of Object.entries(over)) {
    const laid = plan.strips[u], deck = (x, y) => laid.some(t => { if (x < t.a || x > t.b) return false; const i = Math.max(1, t.at.findIndex(p => p[0] >= x)), [p, q] = [t.at[i - 1], t.at[i]], w = p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0] || 1); return Math.abs(y) <= Math.max(w, u !== 'B' && w > 13 ? edgeHalf(x) : 0) + 1e-6; });
    for (const w of plan.houses[d].walls) {
      const l = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]); if (l < .1) continue; const e = [(w.q[0] - w.p[0]) / l, (w.q[1] - w.p[1]) / l];
      for (const k of [-1, 1]) for (let i = 0, n = Math.ceil(l / .1); i < n; i++) {
        const t = (i + .5) / n * l, m = [w.p[0] + e[0] * t, w.p[1] + e[1] * t], o = r => [m[0] + e[1] * k * r, m[1] - e[0] * k * r]; if (!exposed(d, ...o(.3)) && !exposed(d, ...o(.6))) continue;
        // Within the thickness of a wall of where another one crosses it, that one is outside.
        if (Math.min(t, l - t) < .06) continue; seen++; const p = o(W.PLATE + .006); if (!deck(...p) && !tops[u].some(q => within(q, ...p))) free.push(`${d} ${w.room} ${p.map(v => v.toFixed(2))}`);
      }
    }
  }
  assert.ok(seen > 2000, `${seen} places looked at`); assert.deepEqual(free, []);
  // The moulding reaches below the head of the wall, and nothing of the edge stands over the wood.
  const z = corners('a-after-edge').map(p => p[2] - deckZ('A', p[0])); assert.ok(Math.min(...z) < -.18 && Math.max(...z) < .012, `${Math.min(...z)} to ${Math.max(...z)}`); // .006 as drawn, and the sheer between two stations
});

test('deck, rail and the plate of the edge turn the after corners of A on one line, both sides', () => {
  const S = plan.strips.A, line = T.rounded(afterEdge(A_AFT.rail), A_AFT.turn, 24), off = ([x, y], L) => Math.min(...L.slice(1).map((q, i) => { const p = L[i], l = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2, t = Math.min(1, Math.max(0, ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / (l || 1))); return Math.hypot(p[0] + (q[0] - p[0]) * t - x, p[1] + (q[1] - p[1]) * t - y); }));
  // The outline that deck, planks and map share is the middle line of the rail.
  for (const t of S.slice(0, 3)) for (const [x, h] of t.at) if (x < S[3].a - .6) for (const k of [-1, 1]) assert.ok(off([x, k * h], line) < .012, `the deck leaves the rail at ${x}, ${k * h}`);
  assert.ok(Math.abs(S[0].a - 35.173) < .002); for (const i of [0, 1, 2]) assert.equal(S[i].b, S[i + 1].a);
  // The plate reaches in under the raised foot of the rail (.09 to each side) and no farther.
  const top = corners('a-after-edge').filter((p, i) => p[0] < S[3].a - .6 && Math.abs(p[2] - deckZ('A', p[0]) - .006) < .004); assert.ok(top.length > 100);
  const over = (x, y) => S.slice(0, 3).some(t => { if (x < t.a || x > t.b) return false; const i = Math.max(1, t.at.findIndex(p => p[0] >= x)), [p, q] = [t.at[i - 1], t.at[i]]; return Math.abs(y) < p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0] || 1); });
  for (const p of top) if (over(p[0], p[1])) assert.ok(off(p, line) < .088, `plate on the planks at ${p.map(v => v.toFixed(2))}`);
});

test('the after house of B has the lamp and the lettered board of st0402', () => {
  const {lamp, sign} = W.AFT_HOUSE, walls = plan.houses.B.walls.filter(w => w.room === 'b-second-aft' && Math.abs(Math.abs(w.p[1]) - W.AFT_HOUSE.y) < .001 && Math.abs(Math.abs(w.q[1]) - W.AFT_HOUSE.y) < .001);
  const lamps = s.placed.filter(p => /deck-wall-lamp/.test(p.kind) && p.p[0] < 40); assert.equal(lamps.length, 2);
  for (const l of lamps) assert.ok(walls.some(w => !w.opening && w.p[1] * l.p[1] > 0 && Math.min(w.p[0], w.q[0]) < lamp.x - .2 && Math.max(w.p[0], w.q[0]) > lamp.x + .2), 'the lamp hangs before an opening');
  for (const id of ['s', 'p']) {
    const p = corners('aft-house-sign-' + id), y = p.map(v => Math.abs(v[1])), h = p.map(v => v[2] - deckZ('B', sign.x)); assert.ok(Math.min(...y) < W.AFT_HOUSE.y + W.PLATE + .001 && Math.max(...y) < 3.62);
    assert.ok(Math.min(...h) > 2.1, 'it hangs in the way of heads'); assert.ok(Math.max(...p.map(v => v[2])) < deckZ('A', sign.x) - .2, 'it stands in the edge of A');
    // Letters forward of the plate, first to last from starboard to port for one who looks aft.
    assert.ok(p.some(v => v[0] > sign.x + sign.thick / 2 + .0075));
  }
});

test('front of the poop on C: foot, porches, doors, lights and ladders as in st0402', async () => {
  const F = POOP_FRONT, zC = deckZ('C', F.x + .2), zB = deckZ('B', 22.9), L = plan.houses.C.walls.filter(w => w.room === 'c-3lobby' && Math.abs(w.p[0] - 22.994) < .01 && Math.abs(w.q[0] - 22.994) < .01);
  // The white band over the porches is 38 dots of 13.1 mm deep in st0402, beside the ladder.
  assert.ok(Math.abs(zB - zC - F.head - .50) < .05, `${zB - zC - F.head}`);
  // The wall of the entrance is whole after the lights were moved: no gap and no overlap between -4.291 and 4.291.
  const runs = L.map(w => [w.p[1], w.q[1]].sort((a, b) => a - b)).filter(r => Math.abs(r[0]) < 4.3 && Math.abs(r[1]) < 4.3).sort((a, b) => a[0] - b[0]); assert.ok(Math.abs(runs[0][0] + 4.291) < .002 && Math.abs(runs.at(-1)[1] - 4.291) < .002); runs.slice(1).forEach((r, i) => assert.ok(Math.abs(r[0] - runs[i][1]) < .002, `${runs[i]} and ${r}`));
  // Round light at 1.48 to each side, clear of the door; the door is an iron leaf within the plate.
  const lights = L.filter(w => w.opening?.round), doors = L.filter(w => w.opening?.type === 'door'); assert.equal(lights.length, 2); assert.equal(doors.length, 2);
  for (const w of lights) assert.ok(Math.abs(Math.abs(w.p[1] + w.q[1]) / 2 - 1.48) < .03 && w.opening.sill > 1.2);
  // The lining behind the leaf laps the plate by .022, so that no day shows round the door.
  const leaf = corners('poop-doors').filter(p => p[0] > F.x - .035); assert.ok(corners('poop-doors').filter(p => p[0] > 22.99 && p[0] < F.x - .035).every(p => Math.abs(p[1]) > POOP_DOOR.a - .023 && Math.abs(p[1]) < POOP_DOOR.b + .023));
  // The front is straight out to the ship's side: no light of the side bends it.
  assert.ok(!plan.houses.C.walls.some(w => w.cranked && [w.p, w.q].some(p => Math.abs(p[0] - 22.994) < .01)));
  assert.ok(leaf.length && Math.max(...leaf.map(p => p[0])) < F.x + .05); for (const p of leaf) assert.ok(Math.abs(p[1]) > POOP_DOOR.a - .001 && Math.abs(p[1]) < POOP_DOOR.b + .001);
  // Fourteen treads to each side, dark, .246 apart; no tread and no rail inside the head room of the porch wall.
  for (const id of ['poop-0', 'poop-1']) {
    const r = plan.runs.find(r => r.id === id), f = r.c.flights[0], noses = [...new Set(f.treads.map(t => t.polygon[0][0]))].sort((a, b) => a - b); assert.equal(f.treads.length, 14); noses.slice(1).forEach((x, i) => assert.ok(Math.abs(x - noses[i] - .246) < .002)); assert.ok(Math.abs(noses[0] - 23.2) < .002 && r.b > noses.at(-1));
    const p = corners(id); assert.ok(Math.min(...p.map(v => v[2])) > f.lo - .01, 'it goes through the deck'); assert.ok(p.some(v => v[2] > f.hi + .14 && v[0] < 23.35 && Math.abs(Math.abs(v[1]) - Math.abs(f.start[1])) < r.width / 2 + .001), 'the strings rise over the deck');
  }
  // Tank and fan of the starboard porch stand only once their pipes are in a list of runs (owner's order).
  const {run} = W.PORCH_GEAR, has = id => s.parts.some(p => p.id === 'deck-walls/' + id), fan = s.placed.filter(p => /sirocco|topside\/fan/.test(p.kind) && p.p[2] < zB && p.p[0] > 18.9 && p.p[0] < 23);
  assert.equal(has('porch-tank'), !!run.tank); assert.equal(has('porch-fan'), !!run.fan); assert.equal(fan.length, run.fan ? 1 : 0);
  const lists = new URL('../fresh/crew/runs/', import.meta.url); for (const id of Object.values(run).filter(Boolean)) assert.ok(readdirSync(lists).some(f => f.endsWith('.json') && readFileSync(new URL(f, lists), 'utf8').includes(JSON.stringify(id))), `${id} is in no list of runs`);
  if (run.tank) { const tank = corners('porch-tank'); assert.ok(tank.every(p => p[1] < -9.8 && p[1] > -11.4 && p[0] > 21.7 && p[0] < 22.95)); assert.ok(Math.min(...tank.map(p => p[2])) < zC + .06 && Math.max(...tank.map(p => p[2])) < zC + 1.9); }
  // The trestle of crane 5 carries the head of the jib: sight lines of its legs in st0402.
  const {cranes} = await import('../fresh/ship/cargo.mjs'), cam = JSON.parse(readFileSync(new URL('../fresh/crew/compare.json', import.meta.url), 'utf8')).pairs.find(p => p.id === 'poop').camera, r = cross(cam.forward, cam.up), see = p => { const d = sub(p, cam.eye), k = dot(d, cam.forward); return [cam.size[0] / 2 + cam.focal * dot(d, r) / k, cam.size[1] / 2 - cam.focal * dot(d, cam.up) / k]; };
  const c = cranes.find(c => c.n === 5 && c.s < 0), u = [Math.cos(c.turn), Math.sin(c.turn)], tip = [c.x + u[0] * (.53 + c.size.jib * Math.cos(c.size.lies * Math.PI / 180)), c.y + u[1] * (.53 + c.size.jib * Math.cos(c.size.lies * Math.PI / 180)), c.top + .35 + c.size.jib * Math.sin(c.size.lies * Math.PI / 180)];
  const [a, b] = see(tip); assert.ok(Math.abs(a - 995) < 12 && Math.abs(b - 9 - 730) < 14, `head of the jib at ${a.toFixed(0)}, ${b.toFixed(0)}`);
  assert.equal(c.feet.length, 3); for (const [x, y] of c.feet) assert.ok(Math.hypot(x - tip[0], y - tip[1]) < 2.2, 'the trestle stands away from the head');
});

test('lifebuoys are pale from outside, bells are grey within (st0393, st0394), and the poop has five bars', () => {
  const g = new Ship(); for (const id of ['hull/white', 'hull/poop-rail', 'deck/boat', 'deck/A', 'deck/B', 'upper/roofs', 'upper/ladders', 'upper/ensign-staff']) g.part({id, parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, () => {});
  g.part({id: 'k', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, h => T.ceilingLamps(h, []));
  const k = g.kinds.parts.find(p => p.kind === 'topside/lifebuoy'), K = g.kinds, P = i => K.pos.slice(K.idx[i] * 3, K.idx[i] * 3 + 3), N = i => K.nrm.slice(K.idx[i] * 3, K.idx[i] * 3 + 3); assert.ok(k); let bad = 0, n = 0;
  for (let i = k.from; i < k.to; i += 3) { const [a, b, c] = [P(i), P(i + 1), P(i + 2)], m = a.map((v, j) => (v + b[j] + c[j]) / 3), r = Math.hypot(m[1], m[2]); if (r > .374) continue; const o = [m[0] - .06, m[1] - m[1] / r * .305, m[2] - m[2] / r * .305]; n++; if (dot(cross(sub(b, a), sub(c, a)), o) < 0 || dot(N(i), o) < 0) bad++; }
  assert.ok(n > 100 && bad === 0, `${bad} of ${n} faces of the lifebuoy look inwards`);
  // The bell about its own axis, at the mouth: the lining looks inwards, white outwards.
  const keep = g.material, buff = g.mat('store/grey-paint').material; g.material = keep;
  const cowls = K.parts.filter(p => /topside\/.*cowl/.test(p.kind)); assert.ok(cowls.length >= 8, `${cowls.length} cowls`); let inside = 0;
  for (const p of cowls) {
    const T3 = []; for (let i = p.from; i < p.to; i += 3) T3.push(i); const mine = T3.filter(i => K.vmat[K.idx[i]] === buff); if (!mine.length) continue; inside++;
    const xs = mine.flatMap(i => [P(i), P(i + 1), P(i + 2)]), end = Math.max(...xs.map(q => q[0])), rim = xs.filter(q => q[0] > end - .03).map(q => q[2]), mid = (Math.min(...rim) + Math.max(...rim)) / 2;
    const outward = i => { const [a, b, c] = [P(i), P(i + 1), P(i + 2)], m = a.map((v, j) => (v + b[j] + c[j]) / 3), n = cross(sub(b, a), sub(c, a)); return m[0] < end - .15 || m[0] > end - .03 || m[2] < mid ? 0 : Math.sign(n[1] * m[1] + n[2] * (m[2] - mid)); };
    const wrong = T3.filter(i => outward(i) === (mine.includes(i) ? 1 : -1)); assert.equal(wrong.length, 0, `${p.kind ?? p.id}: ${wrong.length} faces of the bell look the wrong way`);
  }
  assert.ok(inside >= 8, `${inside} bells with a lining in them`);
  // Rods of the poop rail: how many heights cross a plane between two posts.
  const source = readFileSync(new URL('../fresh/ship/hull.mjs', import.meta.url), 'utf8'), part = source.slice(source.indexOf("'hull/poop-rail'"), source.indexOf("'hull/ends'")); assert.match(part, /five = \{bars: 5\b/); assert.equal(part.match(/sixBars\([^;]*five/g).length, 2);
});
