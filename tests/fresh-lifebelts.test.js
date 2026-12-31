// The lifebelts: one to a berth, each lying on something, in no wall, door or other thing.
// The rule is fresh/ship/trades/lifebelts.mjs, the evidence fresh/crew/props/lifebelt.md.
// The rooms are drawn here without triangles: about a minute.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {roomOf, rooms, inside} from '../fresh/ship/plan.mjs';
import {classOf, pictured} from '../fresh/crew/owed.mjs';
import * as T from '../fresh/ship/trades/lifebelts.mjs';
import belt, {CORK, HALF, SHOULDER, STACK, THICK} from '../fresh/ship/props/lifebelt.mjs';

const berths = new Map(JSON.parse(readFileSync(new URL('../fresh/crew/runs/fittings.json', import.meta.url), 'utf8')).places.map(p => [p.room, p.berths ?? 0]));
const s = new Ship(); await assemble(s, {only: ['hull', 'cabins', 'first', 'lower', 'lifebelts'], mesh: false});
const belts = s.placed.filter(p => /^prop\/lifebelt(?!-)/.test(p.kind)), by = new Map();
for (const p of belts) { const r = rooms.find(r => { if (!classOf(r.purpose)) return false; const R = roomOf(r.id); return p.p[2] > R.z - .1 && p.p[2] < R.z + R.height && inside(R.ring, p.p[0], p.p[1]); }); const k = r?.id ?? 'nowhere'; (by.get(k) ?? by.set(k, []).get(k)).push(p); }
const show = a => a.length ? `${a.length}: ${a.slice(0, 20).join('; ')}` : '';
// The corners of the cork, and of the whole belt with its shoulders.
const corners = (p, y0, y1, hx = HALF) => [[-hx, y0], [hx, y0], [hx, y1], [-hx, y1]].map(([u, v]) => [p.p[0] + u * Math.cos(p.turn) - v * Math.sin(p.turn), p.p[1] + u * Math.sin(p.turn) + v * Math.cos(p.turn)]), END = (CORK + SHOULDER) / 2;

test('every berth has its belt, and no other room has one', () => {
  const wrong = [];
  for (const r of rooms) { const c = classOf(r.purpose), n = c && !pictured(r) ? (berths.get(r.id) ?? 0) + (T.COUNTED[r.id]?.more ?? 0) : 0, here = by.get(r.id)?.length ?? 0; if (here !== n) wrong.push(`${r.id} has ${here}, ${n} are owed`); }
  assert.equal(show(wrong), ''); assert.equal(by.get('nowhere')?.length ?? 0, 0, 'belts in no sleeping room');
  assert.ok(belts.length > 3100 && belts.length <= 3560, `${belts.length}: more than she had, or far too few`);
});

test('a room made after a photograph gets none unasked', () => {
  for (const r of rooms) if (pictured(r) && classOf(r.purpose)) assert.equal(by.get(r.id)?.length ?? 0, 0, r.id);
});

test('each lies on a wardrobe, a rack, or another belt', () => {
  // Everything that can carry one, as a rectangle with a height.
  const tops = s.placed.filter(p => /wardrobe|rack/i.test(p.kind) && !/bearer|strap/.test(p.kind)).map(p => { const k = s.kinds.byId.get('kind/' + p.kind); return {p, lo: k.lo.map((v, i) => v * p.scale[i]), hi: k.hi.map((v, i) => v * p.scale[i])}; }), cell = new Map(), key = (x, y) => Math.floor(x / 3) + '/' + Math.floor(y / 3);
  for (const t of tops) for (const i of [-3, 0, 3]) for (const j of [-3, 0, 3]) { const k = key(t.p.p[0] + i, t.p.p[1] + j); (cell.get(k) ?? cell.set(k, []).get(k)).push(t); }
  const loose = [];
  for (const [room, list] of by) for (const b of list) {
    const c = b.p, on = (t, e = .10) => { const x = c[0] - t.p.p[0], y = c[1] - t.p.p[1], a = -t.p.turn, u = x * Math.cos(a) - y * Math.sin(a), v = x * Math.sin(a) + y * Math.cos(a); return u > t.lo[0] - e && u < t.hi[0] + e && v > t.lo[1] - e && v < t.hi[1] + e && Math.abs(c[2] - t.p.p[2] - t.hi[2]) < .012; };
    // The two battens of the six belts over the quartermasters' berths are drawn by lower-crew.mjs, not set down.
    if (/quartermasters|forward-staff-unnumbered-six/.test(room)) continue;
    if (!(cell.get(key(c[0], c[1])) ?? []).some(t => on(t)) && !list.some(o => o !== b && Math.hypot(o.p[0] - c[0], o.p[1] - c[1]) < .05 && Math.abs(c[2] - o.p[2] - STACK) < .005)) loose.push(`${room} at ${c.map(v => v.toFixed(2))}`);
  }
  assert.equal(show(loose), '');
});

test('none sticks in a wall, lies in a doorway or goes through the ceiling', () => {
  const bad = [];
  for (const [id, list] of by) {
    const R = roomOf(id), doors = R.walls.flatMap(w => w.openings.filter(o => o.type === 'door').map(o => ({...o, w})));
    for (const b of list) {
      const all = corners(b, -END, END); if (!all.every(p => inside(R.ring, ...p))) bad.push(id + ': through a wall');
      if (b.p[2] + .118 > R.floor(b.p[0]) + R.height) bad.push(id + ': through the ceiling');
      for (const {a, b: e, hi, w} of doors) if (b.p[2] < R.z + hi) for (const p of all) { const u = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length], t = (p[0] - w.p[0]) * u[0] + (p[1] - w.p[1]) * u[1], o = Math.abs((p[0] - w.p[0]) * u[1] - (p[1] - w.p[1]) * u[0]); if (t > a && t < e && o < .3) bad.push(id + ': in a doorway'); }
    }
  }
  assert.equal(show([...new Set(bad)]), '');
});

test('no two lie in one another, and no thing in the room goes through one', () => {
  const box = p => { const k = s.kinds.byId.get('kind/' + p.kind), m = [0, 1].map(i => (k.lo[i] + k.hi[i]) / 2 * p.scale[i]); return {p, x: p.p[0] + m[0] * Math.cos(p.turn) - m[1] * Math.sin(p.turn), y: p.p[1] + m[0] * Math.sin(p.turn) + m[1] * Math.cos(p.turn), a: p.turn, hx: (k.hi[0] - k.lo[0]) / 2 * p.scale[0], hy: (k.hi[1] - k.lo[1]) / 2 * p.scale[1], z0: p.p[2] + k.lo[2] * p.scale[2], z1: p.p[2] + k.hi[2] * p.scale[2]}; };
  const cork = p => { const [x, y] = [0, 1].map(i => corners(p, SHOULDER - END, END)[0][i] / 2 + corners(p, SHOULDER - END, END)[2][i] / 2); return {p, x, y, a: p.turn, hx: HALF - .004, hy: CORK / 2 - .004, z0: p.p[2] + .004, z1: p.p[2] + 2 * THICK}; };
  const cell = new Map(), key = (x, y) => Math.floor(x / 3) + '/' + Math.floor(y / 3);
  for (const p of s.placed) if (!/lifebelt|passage\/|rivet|stud/.test(p.kind) && s.kinds.byId.get('kind/' + p.kind)) { const b = box(p); if (![b.x, b.y, b.hx, b.hy].every(Number.isFinite)) continue; for (const i of [-1.5, 1.5]) for (const j of [-1.5, 1.5]) { const k = key(b.x + i, b.y + j), l = cell.get(k) ?? cell.set(k, new Set()).get(k); l.add(b); } }
  const bad = [];
  for (const [id, list] of by) for (const [i, p] of list.entries()) {
    const c = cork(p);
    for (const o of list.slice(i + 1)) if (T.meet(c, cork(o))) bad.push(id + ': two belts in one another');
    // Above a berth the belt may come below the heads of its posts, which stand outside the rack.
    for (const o of cell.get(key(c.x, c.y)) ?? []) if (T.meet(c, o) && !(/cot|steerage|bunk|berth|bed/.test(o.p.kind) && o.z1 - c.z0 < .36)) bad.push(`${id}: ${o.p.kind}`);
  }
  assert.equal(show([...new Set(bad)]), '');
});

test('the belt has the measures of the museums and three forms', () => {
  assert.ok(Math.abs(2 * HALF - .33) < .015 && Math.abs(CORK + SHOULDER - .584) < .01); assert.ok(THICK > .044 && THICK < .058, 'cork 1 3/4 to 2 1/4 in');
  assert.ok(belt.forms.far.budget <= 60); assert.ok(belt.forms.near.at < 3); assert.equal(belt.worn.half[1], CORK);
});
