// The four funnels: what the photographs of Titanic and the 1911 papers settle.
// Readings and sources: fresh/crew/briefs/funnels.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {hang, opening, signalEye} from '../fresh/ship/funnels.mjs';
import gear, {eyeOf} from '../fresh/ship/props/funnel-gear.mjs';
import whistles, {BELLS} from '../fresh/ship/props/funnel-whistles.mjs';
import {readFileSync} from 'node:fs';
import {A, B, RIM, funnelOf} from '../fresh/ship/props/_funnel.mjs';

const ship = new Ship();
await assemble(ship, {only: ['hull', 'front', 'upper']});
const FOUR = [1, 2, 3, 4], own = n => n === 1 ? 'front/funnel-1' : 'upper/funnel-' + n, pre = n => n === 1 ? 'front/funnel' : 'upper/funnel-' + n;
const near = (a, b, tol, say) => assert.ok(Math.abs(a - b) <= tol, `${say}: ${a.toFixed(3)}, wanted ${b} within ${tol}`);
// One object by itself: its corners and its number of triangles.
function drawn(d, part) {
  const g = new Ship(), from = g.pos.length;
  g.part({id: 'one', name: 'one', parent: 'ship', material: 'store/buff-paint', evidence: 'test', status: 'inferred'}, () => d.draw(g, {with: {...d.options, ...part}}));
  const p = []; for (let i = from; i < g.pos.length; i += 3) p.push([g.pos[i], g.pos[i + 1], g.pos[i + 2]]);
  return {p, triangles: g.idx.length / 3};
}
const corners = id => { const p = ship.byId.get(id), out = []; assert.ok(p, id); for (let i = p.from; i < p.to; i++) { const v = ship.idx[i] * 3; out.push([ship.pos[v], ship.pos[v + 1], ship.pos[v + 2]]); } return out; };

test('the ids the ship knows the funnels by are all there', () => {
  for (const n of FOUR) for (const id of [own(n), pre(n) + '-pipes', pre(n) + '-stays']) assert.ok(ship.byId.has(id), id);
});

test('each rim and each foot of the black where Stuart has it', () => {
  // One height for all four had 2, 3 and 4 too low by .42, .55 and .25: 14, 17 and 8 of its dots.
  const c = JSON.parse(readFileSync(new URL('../fresh/crew/photos/stuart.json', import.meta.url), 'utf8')).camera, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  const f = c.forward, r = cross(f, c.up), u = cross(r.map(v => v / Math.hypot(...r)), f), row = p => { const d = p.map((v, i) => v - c.eye[i]); return c.size[1] / 2 - c.focal * dot(d, u) / dot(d, f); };
  const round = (F, z) => Array.from({length: 72}, (_, i) => { const t = i / 72 * 2 * Math.PI; return row(F.world([A * Math.cos(t), B * Math.sin(t), z])); });
  for (const [n, rim, foot] of [[1, 1115, 1325], [2, 1229, 1420], [3, 1333, 1504], [4, 1429, 1589]]) { const F = funnelOf(n); near(Math.min(...round(F, 0)), rim, 6, `rim of ${n}, in dots`); near(Math.min(...round(F, F.line)), foot, 10, `foot of the black of ${n}, in dots`); }
});

test('24 ft 6 in by 19 ft, and nothing stands above the rim', () => {
  near(2 * A, 24.5 * .3048, .002, 'length'); near(2 * B, 19 * .3048, .002, 'width');
  for (const n of FOUR) {
    const F = funnelOf(n), top = Math.max(...corners(own(n)).map(p => F.local(p)[2]));
    near(F.rim[2], RIM[n], .001, 'rim of ' + n); assert.ok(top < .01, `shell of ${n} ends ${top} over the rim`);
    const high = Math.max(...drawn(gear, {n, form: 'near'}).p.map(([x, y, z]) => F.local([x + F.rim[0], y + F.rim[1], z + F.rim[2]])[2]));
    assert.ok(high <= .01, `gear of ${n} rises ${high} over the rim`);
  }
});

test('no two funnels carry the same pipes', () => {
  const said = FOUR.map(n => JSON.stringify(drawn(gear, {n}).p.map(p => p.map(v => +v.toFixed(2)))));
  assert.equal(new Set(said).size, 4);
});

test('whistle: 9, 15 and 12 inches, 4 ft 2 1/2 in high, 3 ft 6 in wide', () => {
  const by = Object.fromEntries(BELLS.map(([k, y, r, , hi]) => [k, {y, d: 2 * r, hi}])), inch = .0254;
  near(by.starboard.d, 9 * inch, .001, 'starboard bell'); near(by.middle.d, 15 * inch, .001, 'middle bell'); near(by.port.d, 12 * inch, .001, 'port bell');
  assert.ok(by.starboard.y < 0 && by.port.y > 0 && by.middle.hi > by.port.hi && by.port.hi > by.starboard.hi);
  const p = drawn(whistles, {}).p, up = p.map(([x, , z]) => z * Math.cos(Math.atan(.167)) - x * Math.sin(Math.atan(.167))), ys = p.map(v => v[1]);
  near(Math.max(...up), 50.5 * inch, .04, 'height'); near(Math.max(...ys) - Math.min(...ys), 42 * inch, .06, 'width');
});

test('every guy ends on its own eye on the hoop, and none of them hangs in the air', () => {
  for (const n of FOUR) {
    const F = funnelOf(n), wire = corners(pre(n) + '-stays').map(F.local); assert.ok(F.guys.length >= 10, `${n} has ${F.guys.length} guys`);
    for (const y of F.guys) {
      const {p} = eyeOf(F, y), gap = Math.min(...wire.map(q => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])));
      near(p[2], F.line, .001, 'height of the eye'); assert.ok(gap < .42, `${y.id}: ${gap.toFixed(2)} from its eye`);
      // Round the funnel the place is measured. Its height was given for a rim at 49.4 and goes with the hoop.
      const s = F.local(y.head); assert.ok(Math.hypot(s[0] - p[0], s[1] - p[1]) < .2 && Math.abs(s[2] - p[2]) < .8, `${y.id}: eye far from the measured head`);
    }
  }
  const F = funnelOf(1); near(F.local(signalEye)[2], F.line, .001, 'eye of the signal stay');
});

test('the guys hang between their ends: guy 1 of funnel 4 by .45 to .6, a short one by less', () => {
  // Drawn dead straight they ran up to .6 over hers in st0393, st0394 and Rau.
  const F = funnelOf(4), wire = corners('upper/funnel-4-stays');
  const low = y => { const h = F.world(eyeOf(F, y).p), f = y.foot, d = f.map((v, i) => v - h[i]), dd = d.reduce((s, v) => s + v * v, 0); let most = 0; for (const p of wire) { const q = p.map((v, i) => v - h[i]), t = q.reduce((s, v, i) => s + v * d[i], 0) / dd; if (t < .2 || t > .8) continue; const o = q.map((v, i) => v - d[i] * t), e = Math.hypot(o[0], o[1]); if (e < .55 && o[2] < 0) most = Math.max(most, Math.abs(q[2] - d[2] * ((q[0] * d[0] + q[1] * d[1]) / (d[0] ** 2 + d[1] ** 2)))); } return most; };
  const [one, two] = ['1', '2'].map(n => F.guys.find(y => y.id === `funnel 4 / stay ${n} port`)); assert.ok(low(one) > .4 && low(one) < .65, `guy 1 hangs ${low(one).toFixed(2)}`); assert.ok(hang(F.world(eyeOf(F, two).p), two.foot) < hang(F.world(eyeOf(F, one).p), one.foot) / 2);
});

test('no roof, skylight or casing goes through a funnel', () => {
  // A little inside the shell, from under the roof to the rim.
  const inside = (F, p) => { const [x, y, z] = F.local(p); return z < 0 && z > F.foot(x, y) - .1 && (x / (A - .12)) ** 2 + (y / (B - .12)) ** 2 < 1; };
  const ours = p => FOUR.some(n => p.id === own(n) || p.id.startsWith(pre(n) + '-'));
  for (const n of FOUR) {
    const F = funnelOf(n), bad = new Set();
    for (const part of ship.parts) if (part.to > part.from && !ours(part)) for (let i = part.from; i < part.to; i += 3) {
      const t = [0, 1, 2].map(k => { const v = ship.idx[i + k] * 3; return [ship.pos[v], ship.pos[v + 1], ship.pos[v + 2]]; });
      if (Math.min(...t.map(p => Math.abs(p[0] - F.rim[0]))) > 12) continue;
      const m = [0, 1, 2].map(k => (t[0][k] + t[1][k] + t[2][k]) / 3);
      if ([...t, m].some(p => inside(F, p))) bad.add(part.id);
    }
    assert.deepEqual([...bad], [], 'inside funnel ' + n);
    assert.equal(opening(n).length, 72);
  }
});

test('triangles: 25,000 for a funnel near by, 3,000 far off', () => {
  for (const n of FOUR) {
    const shell = [own(n), pre(n) + '-stays'].reduce((s, id) => s + corners(id).length / 3, 0);
    const [close, far] = ['near', 'far'].map(form => shell + drawn(gear, {n, form}).triangles + drawn(whistles, {form}).triangles);
    assert.ok(close <= 25000, `${n} near: ${close}`); assert.ok(far <= 3000, `${n} far: ${far}, of which shell and guys ${shell}`);
  }
});
