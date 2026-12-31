// The boats in their davits: fresh/ship/boats.mjs. Measured on the triangles that
// are set down, not on the sums that put them there.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps} from '../fresh/ship/props.mjs';
import {plan, deckZ} from '../fresh/ship/plan.mjs';
import {edgeHalf, half} from '../fresh/ship/sheets.mjs';
import {readings} from '../fresh/ship/readings.mjs';
import {berth, berths, frames, setDown} from '../fresh/ship/boats.mjs';
import {hung, paged, propOf} from './boats-page.mjs';
import {eyeAt, LEAN, SETS, REACH} from '../fresh/ship/props/_davit-welin.mjs';
import * as top from '../fresh/ship/topside.mjs';
import {readFileSync} from 'node:fs';
import {STATION as GRIPE} from '../fresh/ship/props/lifeboat-gripe.mjs';
import {FALL} from '../fresh/ship/props/_boat-falls.mjs';
import lifeboatDef from '../fresh/ship/props/lifeboat.mjs';

// As the page has them by day; the night is in fresh-launch.
const s = await hung(), page = paged(s);

const partOf = u => s.parts[u.part].id, sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const made = kind => { const m = s.props.made.get(kind); assert.ok(m?.mesh, `${kind} is drawn`); return m.mesh; };
const box = q => ({q, lo: [0, 1, 2].map(k => Math.min(...q.map(p => p[k]))), hi: [0, 1, 2].map(k => Math.max(...q.map(p => p[k])))});
function tris(u) {
  return u.tris ??= page.tris(u).map(box);
}
const apart = (a, b) => a.lo.some((v, k) => v > b.hi[k] || b.lo[k] > a.hi[k]);
function cut(a, b, [A, B, C]) { const d = sub(b, a), e = sub(B, A), g = sub(C, A), p = cross(d, g), det = dot(e, p); if (Math.abs(det) < 1e-14) return; const o = sub(a, A), u = dot(o, p) / det, c = cross(o, e), w = dot(d, c) / det, l = dot(g, c) / det; if (u >= 0 && w >= 0 && u + w <= 1 && l >= 0 && l <= 1) return a.map((v, i) => v + d[i] * l); }
// Where two things pass through each other, but for the places in `free`.
function meet(A, B, free = () => false) {
  const all = l => ({lo: [0, 1, 2].map(k => l.reduce((m, t) => Math.min(m, t.lo[k]), 1e9)), hi: [0, 1, 2].map(k => l.reduce((m, t) => Math.max(m, t.hi[k]), -1e9))}), a0 = all(A), b0 = all(B); if (apart(a0, b0)) return null;
  const near = A.filter(t => !apart(t, b0)), far = B.filter(t => !apart(t, a0)).sort((p, q) => p.lo[0] - q.lo[0]);
  for (const a of near) for (const b of far) { if (b.lo[0] > a.hi[0]) break; if (apart(a, b)) continue; for (let k = 0; k < 3; k++) { const h = cut(a.q[k], a.q[(k + 1) % 3], b.q) ?? cut(b.q[k], b.q[(k + 1) % 3], a.q); if (h && !free(h)) return h.map(v => v.toFixed(3)).join(' '); } }
  return null;
}
const set = page.list.filter(u => page.page.where(u.n) !== false), boatOf = b => set.find(u => /^lifeboat(-cutter)?$/.test(propOf(u)) && Math.hypot(...sub(u.p, setDown(b).p)) < 1e-6), here = berths();

test('fourteen boats and two cutters, under the names the ship knows', () => {
  assert.equal(set.filter(u => propOf(u) === 'lifeboat').length, 14); assert.equal(set.filter(u => propOf(u) === 'lifeboat-cutter').length, 2);
  assert.equal(set.filter(u => /davit/.test(propOf(u))).length, 20); assert.equal(set.filter(u => /falls/.test(propOf(u))).length, 32);
  for (const [pre, ids] of [['front/', [1, 3, 5, 7, 'A', 'C']], ['upper/', [9, 11, 13, 15]]]) for (const i of ids) assert.ok(s.byId.get(`${pre}boat-${i}`), `${pre}boat-${i}`);
  assert.equal(s.props.report?.(s)?.stands?.length ?? 0, 0);
  // Every number once, on its own boat; odd ones to starboard.
  const no = set.filter(u => propOf(u) === 'lifeboat-number'), read = no.map(u => +u.kind.match(/number=(\d+)/)[1]); assert.deepEqual([...read].sort((a, b) => a - b), Array.from({length: 16}, (_, i) => i + 1));
  no.forEach((u, i) => assert.ok(u.p[1] * (read[i] % 2 ? -1 : 1) > 0, `boat ${read[i]} on its side`));
});

test('each boat hangs under the heads of her davits, her hooks in the rings, the falls plumb', () => {
  for (const b of here) {
    const u = boatOf(b); assert.ok(u, `boat ${b.id}`); const J = s.kinds.byId.get('kind/' + u.kind).joints, t = setDown(b).trim * Math.PI / 180;
    b.ends.forEach((q, i) => {
      const [ex, ez] = eyeAt(q.lean), eye = q.world([ex, q.hand * ((q.single ? SETS.single : SETS.twin).arm + REACH), ez]);
      // The cutters' davits stand as far apart as the others, so their falls draw
      // in along the ship, as in Stuart; athwart they too are plumb.
      const along = b.small ? .655 : .001; assert.ok(Math.abs(eye[0] - q.ring[0]) < along && Math.abs(eye[1] - q.ring[1]) < (b.small ? .02 : .001), `boat ${b.id}: the fall is plumb`); assert.ok(eye[2] - q.ring[2] > .8, `boat ${b.id}: the ring hangs under the head`);
      const [x, , z] = J[i ? 'hook-aft' : 'hook-fore'], [X, Z] = [x * Math.cos(t) - z * Math.sin(t), x * Math.sin(t) + z * Math.cos(t)], hook = [u.p[0] + X * Math.cos(u.turn), u.p[1] + X * Math.sin(u.turn), u.p[2] + Z];
      const off = Math.hypot(...sub(hook, q.ring)); assert.ok(off < .02, `boat ${b.id}: ${off.toFixed(3)} from hook to ring`);
      const f = frames().find(f => f.side === b.side && Math.abs(f.x - q.o[0]) < .01); assert.ok(f.arms.some(a => a.hand === q.hand && a.boat === b.id), `boat ${b.id} has an arm of her own`);
    });
  }
});

test('no boat stands in a davit, a chock, the deck or a house', () => {
  for (const b of here) {
    const u = boatOf(b), T = tris(u), hooks = b.rings, clear = h => hooks.some(r => Math.hypot(...sub(h, r)) < .3);
    for (const o of set) { const n = propOf(o); if (o === u || n === 'lifeboat-number' || Math.abs(o.p[0] - u.p[0]) > 7 || o.p[1] * u.p[1] < 0) continue;
      // The ring lies in the hook; the gripe takes hold of the gunwale, the falls'
      // spare rope is led into the boat.
      if (n === 'lifeboat-gripe') continue;
      const at = meet(T, tris(o), n.startsWith('boat-falls') ? h => clear(h) || h[2] > b.rings[0][2] - .75 : undefined); assert.equal(at, null, `boat ${b.id} and ${n} at ${at}`); }
    for (const t of T) for (const p of t.q) { if (Math.abs(p[1]) < edgeHalf(p[0])) assert.ok(p[2] > deckZ('boat', p[0]) + .3, `boat ${b.id} is ${(p[2] - deckZ('boat', p[0])).toFixed(2)} over the deck`); }
    const inner = Math.min(...T.flatMap(t => t.q.map(p => Math.abs(p[1])))), house = Math.max(...plan.houses.boat.roofs.map(r => Math.max(-r.lo, r.hi))); assert.ok(inner > 11 && (inner > house + .8 || house > 13), `boat ${b.id}: ${inner.toFixed(2)} from the middle, houses to ${house.toFixed(2)}`);
  }
});

test('the chocks carry the boats and stand on the deck', () => {
  for (const b of here.filter(b => !b.small)) {
    const T = tris(boatOf(b)), mine = set.filter(u => /chock/.test(propOf(u)) && Math.hypot(u.p[0] - setDown(b).p[0], u.p[1] - setDown(b).p[1]) < 3); assert.equal(mine.length, 2, `boat ${b.id}`);
    for (const c of mine) {
      assert.ok(Math.abs(c.p[2] - deckZ('boat', c.p[0])) < .01); for (const t of tris(c)) for (const p of t.q) assert.ok(Math.abs(p[1]) < edgeHalf(p[0]) + .001, 'it stands on the deck and not beside it');
      // From its top straight up to the planks: near, and never within.
      const up = tris(c).flatMap(t => t.q).filter(p => p[2] > c.p[2] + .35), gaps = up.map(p => { let g = 1e9; for (const t of T) { if (t.lo[0] > p[0] || t.hi[0] < p[0] || t.lo[1] > p[1] || t.hi[1] < p[1]) continue; const h = cut(p, [p[0], p[1], p[2] + .5], t.q); if (h) g = Math.min(g, h[2] - p[2]); } return g; }).filter(g => g < 1);
      assert.ok(gaps.length > 5 && Math.min(...gaps) < .06, `boat ${b.id} lies on her chock: ${Math.min(...gaps).toFixed(3)}`);
    }
  }
});

test('swung out, every boat is clear of her davits and of the ship from the rail to the water', () => {
  for (const id of here.map(b => b.id)) for (const lean of [-20, -30, LEAN.out]) {
    const b = berth(id, {lean}), d = setDown(b), {pos} = made(boatOf(berth(id)).kind), c = Math.cos(d.turn), n = Math.sin(d.turn); let near = 1e9, ends = 0;
    // The arms stand outside her ends at any lean.
    for (let i = 0; i < pos.length; i += 3) ends = Math.max(ends, Math.abs(pos[i])); for (const q of b.ends) { const arm = Math.abs(q.o[0] - (b.rings[0][0] + b.rings[1][0]) / 2) - (q.single ? SETS.single : SETS.twin).arm; assert.ok(arm > ends + .03,`boat ${id}: arm ${arm.toFixed(2)}, end ${ends.toFixed(2)}`); }
    if (lean !== LEAN.out) continue;
    for (let i = 0; i < pos.length; i += 15) { const x = d.p[0] + pos[i] * c - pos[i + 1] * n, y = Math.abs(d.p[1] + pos[i] * n + pos[i + 1] * c); near = Math.min(near, y - edgeHalf(x)); for (const z of [26, 22, 18, 14, 11]) near = Math.min(near, y - half(x, z)); }
    assert.ok(near > .12, `boat ${id} is ${near.toFixed(2)} from the side`);
  }
});

test('two leads by every davit frame, clear of frame, guys and each other; gripes 2.0 from the middle; ropes dark', () => {
  // st0394 and Rau. The falls were new manila, the gripes stood 2.66 out by the length of the boat.
  const leads = s.placed.filter(p => p.kind === 'prop/deck-lead' || /deck-lead/.test(p.kind)), F = frames(); assert.equal(leads.length, 2 * F.length);
  for (const f of F) { const own = leads.filter(p => Math.abs(p.p[0] - f.x) < .5 && Math.sign(p.p[1]) === f.side); assert.equal(own.length, 2, `frame at ${f.x}`); for (const p of own) { const y = Math.abs(p.p[1]); assert.ok(y > 11.4 && y < Math.abs(f.p[1]) - 1, `lead at y ${y.toFixed(2)}`); for (const g of plan.funnels.stays) assert.ok(Math.hypot(g.foot[0] - p.p[0], g.foot[1] - p.p[1]) > .2, `a lead stands on the foot of ${g.id}`); } }
  assert.equal(GRIPE, 2.0); assert.equal(FALL, 'store/rope-tarred');
});

test('the cover of a boat is a low cushion, and only the side away from the ship is lettered', () => {
  // st0393, st0394: ridge .14 lower than the tent that was drawn; bare planks toward the deck.
  const near = readFileSync(new URL('../fresh/ship/props/_lifeboat-build.mjs', import.meta.url), 'utf8'); assert.ok(!/'port', s/.test(near));
  const mesh = lifeboatDef; assert.ok(mesh); const g = new Ship(); g.props = s.props; g.part({id: 'one', name: 'one', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, g => g.put('prop/lifeboat', 0, 0, 0));
  const m = [...g.props.made.entries()].find(([k]) => /lifeboat(\W|$)/.test(k))?.[1]?.mesh; if (m) { let top = -9; for (let i = 0; i < m.pos.length; i += 3) if (Math.abs(m.pos[i]) < 1) top = Math.max(top, m.pos[i + 2]); assert.ok(top < 1.66, `amidships the cover stands ${top.toFixed(2)} high`); }
});

test('rails and breastwork give way to boats and davits', () => {
  const r = new Ship(); for (const [id, parent] of [['front', 'ship'], ['front/boat-deck', 'front'], ['deck/boat', 'ship']]) r.part({id, parent, material: 'white', evidence: 'test', status: 'inferred'});
  top.frontRail(r); top.boatRail(r); const out = [];
  for (const id of ['front/boat-rail', 'upper/boat-rail']) {
    const p = r.byId.get(id), T = []; for (let i = p.from; i < p.to; i += 3) T.push(box([0, 1, 2].map(k => r.pos.slice(r.idx[i + k] * 3, r.idx[i + k] * 3 + 3))));
    for (const u of set.filter(u => /^(lifeboat|davit)/.test(propOf(u)) && propOf(u) !== 'lifeboat-number')) { const at = meet(tris(u), T); if (at) out.push(`${id} and ${propOf(u)} at ${at}`); }
  }
  assert.deepEqual(out, []);
});

test('seen from afar the plain hull has no holes', () => {
  for (const name of ['lifeboat', 'lifeboat-cutter']) {
    const u = set.find(u => propOf(u) === name), {pos, idx} = made(s.kinds.byId.get('kind/' + u.kind).forms.far.kind), T = []; for (let i = 0; i < idx.length; i += 3) T.push([0, 1, 2].map(k => pos.slice(idx[i + k] * 3, idx[i + k] * 3 + 3)));
    let seed = 11, hits = 0, back = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let r = 0; r < 1500; r++) { const a = rnd() * 6.283, eye = [40 * Math.cos(a), 40 * Math.sin(a), rnd() * 30 - 12], to = [(rnd() - .5) * 8, (rnd() - .5) * 1.6, .2 + rnd()], end = to.map((v, i) => 2 * v - eye[i]); let best = 2, w; for (const q of T) { const h = cut(eye, end, q); if (h) { const l = (h[0] - eye[0]) / (end[0] - eye[0] || 1e-9); if (l < best) { best = l; w = q; } } } if (!w) continue; hits++; if (dot(cross(sub(w[1], w[0]), sub(w[2], w[0])), sub(end, eye)) > 0) back++; }
    assert.ok(hits > 500 && back / hits < .01, `${name}: ${back} of ${hits} looks meet the back of a face`);
  }
});
