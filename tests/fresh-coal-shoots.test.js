// Coal shoots. The owner saw a boxed-in corner in the photographs of the swimming bath
// that no plan of ours had. It is one of 41: the ship had none of them, runs and beds stood
// in their place, and beside the one in the bath stood a door that never was.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {plan, SHOOTS, FROM_SHOOTS, half, deckZ} from '../fresh/ship/plan.mjs';
import {room, DEPTH, HOLD3} from '../fresh/ship/coaling.mjs';

const FRAMES = JSON.parse(readFileSync(new URL('../fresh/ship/frames.json', import.meta.url), 'utf8')).x;
const s = new Ship(); await assemble(s, {only: ['hull', 'baths', 'coal-shoots']});
const near = (a, b, e, what) => assert.ok(Math.abs(a - b) <= e, `${what}: ${a.toFixed(3)}, not ${b} +-${e}`);
const at = (x, side) => SHOOTS.find(q => q.side === side && Math.abs(q.x - x) < .3);

test('every coaling door of F has its shoot, in one bay of the frames', () => {
  const doors = plan.ports.filter(p => p.d === 'F' && p.kind === 'box');
  assert.equal(doors.length, 41); assert.equal(SHOOTS.length, 41);
  const X = Object.values(FRAMES).sort((a, b) => a - b);
  for (const q of SHOOTS) {
    assert.ok(q.a < q.x && q.x < q.b, q.name); assert.equal(X.indexOf(q.b), X.indexOf(q.a) + 1, q.name);
    assert.ok(s.byId.has(`coal-shoots/${q.side > 0 ? 'port' : 'starboard'}-${q.x.toFixed(1)}`), `${q.name} is drawn`);
  }
});
test('each goes on through the deck: F over the boiler rooms, F, G and orlop in hold 3', () => {
  for (const q of SHOOTS) {
    const want = q.x > HOLD3 ? ['F', 'G', 'orlop'] : ['F'];
    assert.deepEqual(plan.cuts.filter(c => c.kind === 'shoot' && c.name === q.name).map(c => c.deck), want, q.name);
  }
  assert.equal(SHOOTS.filter(q => q.x > HOLD3).length, 6);
});
test('they stand where the photographs put them', () => {
  // RMG-20506: both edges of the near plate, and the far one. H1550 and st0279: the bath.
  near(at(140.361, -1).a, 139.904, .02, 'after edge'); near(at(140.361, -1).b, 140.818, .02, 'fore edge');
  near(at(140.361, -1).face(12.6), 13.027, .06, 'saloon, near'); near(at(147.676, -1).face(12.6), 13.107, .06, 'saloon, far');
  const b = at(183.338, -1); near(b.a, 182.84, .15, 'bath, face'); near(b.face(12.4), 12.90, .08, 'bath, inboard plate');
});
test('a shoot in the model fills its box from deck to deck, and stays in it', () => {
  for (const q of [at(183.338, -1), at(140.361, 1), at(208.941, -1)]) {
    const p = s.byId.get(`coal-shoots/${q.side > 0 ? 'port' : 'starboard'}-${q.x.toFixed(1)}`), r = room(q, 12.5), {lo, hi} = p;
    assert.ok(lo[0] > r.x0 - .05 && hi[0] < r.x1 + .05, `${q.name} x ${lo[0]} ${hi[0]}`); assert.ok(hi[2] > q.top - .1 && lo[2] < q.z0 + .02, `${q.name} z ${lo[2]} ${hi[2]}`);
  }
});

// Eighteen did on 23 December (#2469); all have been led round since. None is let off.
test('no other pipe, duct or cable goes through a shoot', () => {
  const dir = new URL('../fresh/crew/runs/', import.meta.url), hit = new Set(), boxes = SHOOTS.map(q => room(q, (q.top + q.z0) / 2));
  const walk = o => {
    if (!o || typeof o !== 'object') return;
    // `coal/…` is the way of the coal itself, down the shoot.
    if (o.id && !o.id.startsWith('coal/') && Array.isArray(o.path) && Array.isArray(o.path[0])) for (let i = 1; i < o.path.length; i++) {
      const a = o.path[i - 1], b = o.path[i], n = Math.max(1, Math.ceil(Math.hypot(...a.map((v, k) => v - b[k])) / .05));
      for (let j = 0; j <= n; j++) { const [x, y, z] = a.map((v, k) => v + (b[k] - v) * j / n); if (boxes.some(r => x > r.x0 + .02 && x < r.x1 - .02 && y > r.y0 + .02 && y < r.y1 - .02 && z > r.z0 + .02 && z < r.z1 - .02)) hit.add(o.id); }
    }
    for (const v of Object.values(o)) walk(v);
  };
  for (const f of readdirSync(dir)) if (f.endsWith('.json')) walk(JSON.parse(readFileSync(new URL(f, dir), 'utf8')));
  assert.deepEqual([...hit], []);
});
test('no bed, basin or table stands in a shoot, and none was lost on the way out', () => {
  assert.deepEqual(FROM_SHOOTS.lost.map(i => i.id), []); assert.ok(FROM_SHOOTS.moved.length >= 20);
  for (const d of ['F', 'G', 'orlop']) for (const i of plan.houses[d].items) {
    const a = i.angle ?? 0, c = Math.abs(Math.cos(a)), n = Math.abs(Math.sin(a)), hx = (i.length * c + i.breadth * n) / 2, hy = (i.length * n + i.breadth * c) / 2;
    for (const q of SHOOTS) if (q.down.includes(d)) { const r = room(q, deckZ(d, q.x)); assert.ok(!(i.x + hx > r.x0 + .03 && i.x - hx < r.x1 - .03 && i.y + hy > r.y0 + .03 && i.y - hy < r.y1 - .03), `${i.id} in ${q.name}`); }
  }
});
test('the bath: a bare bulkhead beside the box, no door in it, and no hoop at the steps', () => {
  assert.ok(![...s.byId.keys()].some(id => /^baths\/pool\/.*(false|round|forward-door|scuttle)/.test(id)));
  const src = readFileSync(new URL('../fresh/ship/rooms/baths-pool.mjs', import.meta.url), 'utf8');
  assert.ok(!/ws\[\d\]/.test(src), 'walls are found by place, never by number');
  assert.ok(!src.includes("g.mat('brass'); for (const y of"), 'no brass hoops');
  assert.ok(s.byId.has('baths/pool/clock'));
});
test('the stiffeners of bulkhead E stand where both ships show them', async () => {
  const {PITCH, STIFF, SHOOT} = await import('../fresh/ship/rooms/baths-pool.mjs');
  STIFF.forEach((k, i) => near(k * PITCH, [8.35, 9.11, 9.87, 10.63, 11.38][i], .02, `stiffener ${i + 1}`));
  assert.equal(SHOOT, at(183.338, -1)); assert.ok(half(183.338, 12.4) - DEPTH > 12.5 + .205, 'the round thing is clear of the box'); assert.ok(deckZ('E', 183) > deckZ('F', 183) + 2.4);
});
