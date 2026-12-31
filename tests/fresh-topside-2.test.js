// Second pass over the open decks: causes of fresh/crew/runs/photo-topside-2.json.
// 24 December: the scuppers by the bridge, the lap under the windows of A, the roofs of the wing cabs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {aRim, foreTop, paintLine} from '../fresh/ship/front.mjs';
import {A_FORE} from '../fresh/ship/side.mjs';
import {aHalf, edgeHalf} from '../fresh/ship/sheets.mjs';
import {beamHalf} from '../fresh/ship/steel.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import {plan, deckZ, raisedAt} from '../fresh/ship/plan.mjs';
import * as top from '../fresh/ship/topside.mjs';
import * as houses from '../fresh/ship/houses.mjs';
import {ROOF_CORNER, CHAIR, AFTER_B, POOP_DOOR} from '../fresh/ship/photo-places.mjs';
import deckWalls, * as W from '../fresh/ship/trades/deck-walls.mjs';

const s = new Ship(); s.props = await loadProps(); s.step = .6;
for (const id of ['hull', 'hull/white', 'deck/boat', 'deck/A', 'deck/B', 'upper/roofs', 'upper/ladders', 'upper/platforms', 'front/quarters', 'front/quarters-roof']) s.part({id, parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, () => {});
s.kind('boatWinch', {evidence: 'test'}, g => g.box([-.55, -.85, 0], [.55, .85, .86]));
top.kinds?.(s); deckWalls(s); s.part({id: 'chairs', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, () => top.seats(s)); houses.houses(s);
const at = i => s.pos.slice(s.idx[i] * 3, s.idx[i] * 3 + 3), corners = id => { const p = s.byId.get(id), out = []; assert.ok(p, `no part ${id}`); for (let i = p.from; i < p.to; i++) out.push(at(i)); return out; };
const within = (ring, [x, y]) => { let odd = false; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; if (a[1] > y !== b[1] > y && x < a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])) odd = !odd; } return odd; };

test('the wall of the smoking room stands inside the raised roof over it, corner and all (#2428)', () => {
  const p = plan.houses.boat.platforms.find(p => p.id === 'boat-smoking-room-raised-roof');
  // smoking.mjs: after wall at x 65.087, sides at 8.30, fore wall at 85.224; that one meets the block, not a corner.
  for (const k of [-1, 1]) for (const q of [[65.087, k * 8.3], [65.087, k * 6], [70, k * 8.3]]) assert.ok(within(p.ring, q), `${q} is outside the roof`);
  for (const r of plan.houses.boat.platforms.filter(p => /raised-roof/.test(p.id))) {
    // No long slant is left but those of the bays of the lounge, and the corners reach to a round of .10.
    r.ring.forEach((a, i) => { const b = r.ring[(i + 1) % r.ring.length], d = [0, 1].map(j => Math.abs(a[j] - b[j])); assert.ok(!(d.every(v => v > .1 && v < .47) && d[0] < .47), `${r.id}: a corner cut off at ${a}`); });
    const x = r.id.includes('lounge') ? 115.255 : 64.931, y = r.id.includes('lounge') ? 8.5 : 8.416, c = [x + ROOF_CORNER.r, y - ROOF_CORNER.r];
    assert.ok(r.ring.some(q => Math.abs(Math.hypot(q[0] - c[0], q[1] - c[1]) - ROOF_CORNER.r) < .002 && q[0] < c[0] && q[1] > c[1]), `${r.id}: no round corner`);
  }
  // Every end of a rail over them lies on the edge of its roof.
  const line = plan.houses.boat.platforms.filter(p => /raised-roof/.test(p.id)).flatMap(p => p.ring.map((a, i) => [a, p.ring[(i + 1) % p.ring.length]])), off = q => Math.min(...line.map(([a, b]) => { const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = Math.min(1, Math.max(0, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / l)); return Math.hypot(a[0] + (b[0] - a[0]) * t - q[0], a[1] + (b[1] - a[1]) * t - q[1]); }));
  for (const r of plan.houses.boat.rails.filter(r => /raised-roof/.test(r.id))) for (const q of [r.a, r.b]) assert.ok(off(q) < .01, `${r.id} ends ${off(q).toFixed(2)} from the edge at ${q}`);
});

test('A ends at x 202.27, draws in forward of 191.96 and has a sharp corner (#2583; st0391, Stuart, bow-port)', () => {
  const F = A_FORE, R = F.round(12); assert.equal(F.front, 202.27);
  // The lines of side and front meet at 13.90, whatever the round takes off.
  const m = (F.half(200) - F.half(196)) / 4; assert.ok(Math.abs(F.half(200) + m * 2.27 - 13.90) < .002);
  assert.ok(Math.abs(aHalf(190) - 14.326) < .001 && Math.abs(edgeHalf(200) - 14.326) < .001, 'the boat deck keeps its breadth'); assert.ok(F.r <= .2, 'three photographs have no round there'); assert.deepEqual(R.at(-1), F.r ? R.at(-1) : [202.27, 13.90]);
  R.slice(1).forEach((q, i) => assert.ok(q[0] >= R[i][0] && q[1] < R[i][1])); assert.ok(Math.abs(R[0][1] - F.half(R[0][0])) < .001 && Math.abs(R.at(-1)[0] - F.front) < .001);
  // Planks, steel and the deck to walk on end there too.
  const t = plan.strips.A.at(-1); assert.equal(t.b, F.front); for (const p of t.at) if (p[0] > F.from) assert.ok(p[1] < F.half(p[0]), `the deck reaches past its edge at ${p[0]}`);
  for (const x of [194, 198, 201.5]) assert.ok(Math.abs(beamHalf('A', x) - F.half(x)) < .001); assert.ok(aRim(180).every(([x, y]) => x <= F.front + .001 && y <= 14.327));
});

test('the scuppers by the bridge are the bold slots of st0386, and lie on their plate', () => {
  const slot = d => houses.SCUPPERS.filter(q => q.d === d && q.x > 190); for (const [d, x] of [['A', 192.5], ['B', 196.27]]) { const [q, more] = slot(d); assert.ok(!more && Math.abs(q.x - x) < .06 && q.w > .75 && q.h >= .25, d); }
  const y = houses.scupperFace('B', 196.27, deckZ('B', 196.27) + .41); assert.ok(y < 13.62 && y > 13.55, `the side of B is at ${y}`);
  houses.promenades(s); const p = corners('upper/scuppers').filter(v => v[0] > 195 && v[1] < 0); assert.ok(p.length && p.every(v => Math.abs(-v[1] - y) < .04), 'the slot stands off the side');
});

test('the white strake of the forecastle is as deep as in Stuart, H1712 and shell-bow (#2489)', () => {
  for (const [x, deep] of [[228, 1.57], [240, 1.50], [248, 1.42], [257, 1.24]]) assert.ok(Math.abs(foreTop(x) - paintLine(x) - deep) < .05, `x ${x}: ${(foreTop(x) - paintLine(x)).toFixed(2)}`);
});

test('the open chairs of A stand in the rows of the photographs, close but not in each other', () => {
  const open = s.placed.filter(p => /^prop\/deck-chair/.test(p.kind) && p.p[2] < deckZ('boat', 80) - 1);
  for (const k of [-1, 1]) {
    const x = open.filter(p => p.p[1] * k > 0).map(p => p.p[0]).sort((a, b) => a - b); assert.equal(x.length, 64);
    x.slice(1).forEach((v, i) => assert.ok(v - x[i] > .572, `chairs at ${x[i]} and ${v} stand in each other`));
    for (const g of CHAIR.groups) assert.equal(x.filter(v => v > g.at - .05 && v < g.at + CHAIR.pitch * (g.n - 1) + .05).length, g.n, `group at ${g.at}`);
  }
});

test('the after house of B has one door, with its board just forward and no window beside it (st0402)', () => {
  const {door, window} = AFTER_B;
  for (const k of [-1, 1]) {
    const walls = plan.houses.B.walls.filter(w => w.room === 'b-second-aft' && [w.p, w.q].every(e => Math.abs(e[1] - k * 3.06) < .002)), runs = walls.map(w => [w.p[0], w.q[0]].sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]);
    assert.deepEqual(walls.filter(w => w.opening).map(w => w.opening.type).sort(), ['door', 'window']); runs.slice(1).forEach((r, i) => assert.ok(Math.abs(r[0] - runs[i][1]) < .001, 'a gap in the wall'));
    const o = walls.find(w => w.opening?.type === 'door').opening; assert.ok(Math.abs(o.start - door.a) < .001 && Math.abs(o.end - door.b) < .001);
  }
  const {sign, lamp} = W.AFT_HOUSE; assert.ok(sign.x > door.b && sign.x < door.b + 1, 'the board hangs elsewhere'); assert.ok(lamp.x > window.b + .3 && lamp.x < door.a - 1);
});

test('the edge of A over B is pale above and has a black round moulding under it (st0402)', () => {
  const p = s.byId.get('deck-walls/a-after-edge'), was = s.material, black = s.mat('store/black-paint').material; s.material = was; let n = 0;
  for (let i = p.from; i < p.to; i++) { const v = at(i), h = v[2] - deckZ('A', v[0]), dark = s.vmat[s.idx[i]] === black; if (dark) { n++; assert.ok(h < -.09 && h > -.2, `black at ${h.toFixed(3)}`); } else if (h > -.08) assert.ok(!dark); }
  assert.ok(n > 500);
});

test('side doors of the house of funnel 4 lie flush and white, with a long dark handle aft (st0393, st0394)', () => {
  const doors = W.sideDoors(); assert.equal(doors.length, 3); const p = corners('deck-walls/funnel-4-doors');
  for (const w of doors) {
    const k = Math.sign(w.p[1]), a = Math.min(w.p[0], w.q[0]), z0 = deckZ('boat', a + .39) + raisedAt('boat', 74, 2.5), face = 3.057 + W.PLATE, mine = p.filter(v => v[1] * k > 0 && v[0] > a - .03 && v[0] < a + .85);
    const bar = mine.filter(v => v[1] * k > face + .029); assert.ok(bar.length > 20 && Math.max(...bar.map(v => v[2])) - Math.min(...bar.map(v => v[2])) > .55, 'no long handle');
    assert.ok(bar.every(v => v[0] < a + .2), 'the handle is not at the after edge'); assert.ok(Math.min(...mine.map(v => v[2])) > z0 - .001);
  }
});

test('ladders on the ends of the houses are slim iron and stop under the roof (st0393)', () => {
  const p = corners('houses/ladders'); for (const [x, y] of [[94.172, -3.34], [94.172, 3.34], [71.314, -2.22]]) {
    const q = p.filter(v => Math.abs(v[0] - x) < .4 && Math.abs(v[1] - y) < .4), ys = q.map(v => v[1]); assert.ok(q.length); assert.ok(Math.max(...ys) - Math.min(...ys) < .30);
    assert.ok(Math.max(...q.map(v => v[2])) < top.surface(x + .2, y) - .05, 'it rises over the edge of the roof'); assert.ok(Math.min(...q.map(v => v[2])) > top.surface(x - .15, y) - .01, 'its foot is in the deck');
  }
});

test('the doors in the front of the poop are .82 wide and 1.85 high (st0402)', () => {
  const d = plan.houses.C.walls.filter(w => w.room === 'c-3lobby' && w.opening?.type === 'door' && Math.abs(w.p[0] - 22.994) < .01 && Math.abs(w.q[0] - 22.994) < .01); assert.equal(d.length, 2);
  for (const w of d) { const v = [w.opening.start, w.opening.end].map(Math.abs).sort(); assert.ok(Math.abs(v[0] - POOP_DOOR.a) < .001 && Math.abs(v[1] - POOP_DOOR.b) < .001); assert.equal(w.opening.height, POOP_DOOR.height); }
});
