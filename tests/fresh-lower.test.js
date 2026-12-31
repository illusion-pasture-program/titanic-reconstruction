// Cabins of the second and third class and the crew: patterns that hold in any
// room given to them.
import {test, before} from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {itemsIn, plan} from '../fresh/ship/plan.mjs';
import {shown} from '../fresh/ship/lights-inside.mjs';
import {ROOMS, views} from '../fresh/ship/trades/lower.mjs';
import {shape} from '../fresh/ship/trades/lower-kit.mjs';

let ship, mine, kinds;
before(async () => {
  ship = new Ship(); await assemble(ship, {only: ['hull', 'cabins', 'lower']});
  mine = ship.parts.filter(p => p.id.startsWith('lower/')); kinds = ship.kinds.parts.filter(p => p.kind?.startsWith('lower/'));
});
const placed = id => ship.placed.filter(q => ship.parts[q.part].id.startsWith(`lower/${id}/`));
const inRing = (ring, x, y) => ring.reduce((n, p, i) => { const q = ring[(i + 1) % ring.length]; return (p[1] > y) !== (q[1] > y) && x < p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) ? !n : n; }, false);

test('every room has walls, floor, deckhead, a lamp and evidence', () => {
  for (const {id} of ROOMS) for (const name of ['walls', 'floor', 'deckhead', 'lamp']) assert.ok(mine.some(p => p.id === `lower/${id}/${name}`), `${id} lacks ${name}`);
  for (const p of [...mine, ...kinds]) { assert.ok(p.evidence, p.id + ' has no evidence'); assert.ok(p.status, p.id + ' has no status'); }
});
test('no point is lost and the walls face the room', () => {
  for (const p of mine) for (let i = p.from; i < p.to; i++) for (let k = 0; k < 3; k++) assert.ok(Number.isFinite(ship.pos[ship.idx[i] * 3 + k]), p.id);
  for (const {id} of ROOMS) {
    const R = shape(id), p = mine.find(q => q.id === `lower/${id}/floor`);
    for (let i = p.from; i < p.to; i++) assert.ok(ship.nrm[ship.idx[i] * 3 + 2] > .9, id + ' floor faces down');
    for (const b of R.edges) { const m = b.at(b.l / 2, 1, .05); assert.ok(inRing(R.ring, m[0], m[1]), `${id} wall ${b.i} faces out`); }
  }
});
test('walls are one net, so that light passes from panel to panel', () => {
  // Points of a wall that stand in the same place and carry the same material
  // must be the same point.
  for (const {id} of ROOMS) {
    const p = mine.find(q => q.id === `lower/${id}/walls`), seen = new Map(), names = new Set(); let twice = 0;
    for (let i = p.from; i < p.to; i++) names.add(ship.idx[i]);
    for (const v of names) { const k = [0, 1, 2].map(q => Math.round(ship.pos[v * 3 + q] * 1e3)).join() + '/' + [0, 1].map(q => Math.round(ship.nrm[v * 3 + q] * 10)).join() + '/' + ship.vmat[v]; if (seen.has(k)) twice++; seen.set(k, v); }
    assert.ok(twice < names.size * .12, `${id}: ${twice} of ${names.size} points of the walls are doubled`);
  }
});
test('things stand inside their room', () => {
  for (const {id} of ROOMS) { const R = shape(id), r = R.r; for (const q of placed(id)) {
    if (/door/.test(q.kind)) continue;
    // A side light hangs on the plate behind the lining, and its place is that of its hole.
    if (/^prop\/side-(light|window)/.test(q.kind)) { const [k] = [...shown(ship)].find(([, o]) => o.by === ship.parts[q.part].id && o.at.every((v, i) => Math.abs(v - q.p[i]) < .002)) ?? []; assert.ok(k, `${q.kind} of ${id} is no light of the ship`);
      const p = plan.ports.find(p => p.id + (p.y > 0 ? '+' : '-') === k); assert.ok(p.x > r.box[0] && p.x < r.box[2] && Math.sign(p.y) === Math.sign(r.mid[1]), `${k} is not a light of ${id}`); continue; }
    const [x0, y0, x1, y1] = r.box; assert.ok(q.p[0] > x0 - .02 && q.p[0] < x1 + .02 && q.p[1] > y0 - .02 && q.p[1] < y1 + .02, `${q.kind} stands outside ${id}`);
    assert.ok(q.p[2] > R.floor(q.p[0]) - .02 && q.p[2] < R.floor(q.p[0]) + R.h + .02, `${q.kind} floats in ${id}`);
  } }
});
// How many can lie in a thing, by its shape and not its name: the levels, a sitting height apart, on
// which something flat is long and broad enough for a person and lies no higher than one can climb.
const lying = new Map();
function sleepers(kind) {
  if (lying.has(kind)) return lying.get(kind);
  const K = ship.kinds, p = K.parts.find(p => p.kind === kind), flat = []; assert.ok(p, kind + ' is not drawn');
  for (let i = p.from; i < p.to; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => [0, 1, 2].map(q => K.pos[K.idx[i + k] * 3 + q])), u = b.map((v, q) => v - a[q]), v = c.map((w, q) => w - a[q]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[2] > .7 * Math.hypot(...n)) flat.push({z: (a[2] + b[2] + c[2]) / 3, P: [a, b, c]});
  }
  flat.sort((a, b) => a.z - b.z); const levels = [];
  for (const f of flat) { if (f.z > 1.9) break; const l = levels.at(-1); if (l && f.z - l.z < .35) { l.all.push(...f.P); l.z = Math.max(l.z, f.z); } else levels.push({z: f.z, all: [...f.P]}); }
  const n = levels.filter(l => { const [w, d] = [0, 1].map(q => Math.max(...l.all.map(P => P[q])) - Math.min(...l.all.map(P => P[q]))); return l.z > .25 && Math.max(w, d) > 1.7 && Math.min(w, d) > .5; }).length;
  lying.set(kind, n); return n;
}
test('each man has his berth', () => {
  // On the plates a place for a berth in these rooms, `steerage` with the crew and `cot` in third
  // class, is one berth over another.
  for (const {id, o} of ROOMS.filter(r => r.door || /third/.test(r.id))) {
    const have = placed(id).reduce((n, q) => n + sleepers(q.kind), 0), drawn = itemsIn(id).filter(i => /^(steerage|cot)$/.test(i.kind)).length * 2;
    assert.ok(drawn > 0, id + ' has no berth on the plate'); assert.equal(have, drawn, `${id}: ${have} can lie down, the plate has ${drawn}`); if (o.men) assert.equal(have, o.men, id);
  }
});
test('nothing stands in a doorway', () => {
  for (const {id} of ROOMS) { const R = shape(id); for (const b of R.edges) for (const h of b.holes) if (!h.port && h.lo < .1) for (const q of placed(id)) {
    if (/door|slide|rivet|stud|lamp|bulb/.test(q.kind)) continue;
    const s = (b.q[0] - q.p[0]) * b.e[0] + (b.q[1] - q.p[1]) * b.e[1], out = (q.p[0] - b.q[0]) * b.n[0] + (q.p[1] - b.q[1]) * b.n[1];
    assert.ok(!(s > h.a && s < h.b && out > -.02 && out < .3), `${q.kind} stands in the door of ${id}`);
  } }
});
test('the budget holds', () => {
  const tris = p => (p.to - p.from) / 3, once = [...mine, ...kinds].reduce((n, p) => n + tris(p), 0);
  assert.ok(once < 150000, `${once} triangles`); assert.ok(mine.length <= 80, `${mine.length} parts`);
});
test('the photographers stand in the room', () => {
  for (const [v, id] of [['lower-e90', 'e-2s19'], ['lower-byron', 'f-third-no3-room-27'], ['lower-byron-12', 'f-third-no3-room-12']]) assert.ok(inRing(shape(id).ring, views[v].eye[0], views[v].eye[1]), v + ' stands outside');
});
