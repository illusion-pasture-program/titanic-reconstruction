// Cranes, anchors and cables: fresh/ship/cargo.mjs, crew/briefs/cargo.md.
// Measured on the ship as it is put together, not on the lists it is made from.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {gaps} from '../fresh/ship/rules.mjs';
import {plan, deckZ, inside} from '../fresh/ship/plan.mjs';
import {half} from '../fresh/ship/sheets.mjs';
import {PITCH, LINK} from '../fresh/ship/props/_anchor-hall.mjs';
import {cableEnd} from '../fresh/ship/props/_bower.mjs';
import {drive, slope, SIZES} from '../fresh/ship/props/_deck-crane.mjs';
import {SETTINGS, loadProps} from '../fresh/ship/props.mjs';
import {check as checkWorks} from '../fresh/ship/works-check.mjs';
import * as cargo from '../fresh/ship/cargo.mjs';
import {solids} from './solids.mjs';

const ship = new Ship();
await assemble(ship, {only: ['hull', 'front', 'upper']});
const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], say = p => p.map(v => v.toFixed(2)).join(' ');
const corners = (s, p) => { const out = []; for (let i = p.from; i < p.to; i++) { const v = s.idx[i] * 3; out.push([s.pos[v], s.pos[v + 1], s.pos[v + 2]]); } return out; };
const part = id => { const p = ship.byId.get(id); assert.ok(p, `${id} is gone`); return corners(ship, p); };
const CRANES = cargo.cranes.map(c => ({...c, id: `upper/crane-${c.n}-${c.s < 0 ? 'starboard' : 'port'}`}));

// Everything set down, carried to its place. The usual form is what is measured.
const forms = new Map(), carried = o => {
  if (!forms.has(o.kind)) forms.set(o.kind, corners(ship.kinds, ship.kinds.byId.get('kind/' + o.kind)));
  const c = Math.cos(o.turn), s = Math.sin(o.turn), e = o.scale; return forms.get(o.kind).map(([x, y, z]) => [o.p[0] + x * e[0] * c - y * e[1] * s, o.p[1] + x * e[0] * s + y * e[1] * c, o.p[2] + z * e[2]]);
};
const known = ship.placed.filter(o => ship.kinds.byId.get('kind/' + o.kind)), set = re => known.filter(o => re.test(o.kind));
const {hits} = solids(ship, {name: o => `${o.kind} at ${say(o.p)}`});
// Clashes that wait for another maker. The two of #1701 are settled (#1915).
const OPEN = [];

test('the parts keep their names', () => {
  for (const id of [...CRANES.map(c => c.id), 'upper/cargo', 'upper/windlass', 'upper/bower-anchors', 'upper/spare-anchor', 'upper/cable-locker', 'upper/winches', 'upper/mooring']) assert.ok(ship.byId.get(id), id);
  assert.equal(CRANES.length, 8);
  assert.equal(set(/^prop\/crane-(poop|well|promenade|fore)/).length, 8); assert.equal(set(/^prop\/anchor-/).length, 3); assert.equal(set(/^prop\/crane-anchor/).length, 1);
});

test('a crane slews, tops its jib and hoists by its own teeth, worm and rope, and nothing cuts', async () => {
  // The crane is held and the ring turned under it: see `held` in _deck-crane.mjs.
  SETTINGS.mesh = true; const name = 'crane-poop-starboard', props = await loadProps({only: [name]}), got = props.make(new Ship(), name, {with: {form: 'near', inside: true}}); SETTINGS.mesh = false; assert.ok(!got.error, got.error?.stack);
  const real = props.found.get(name).def.works, w = drive(SIZES.poopStarboard, {held: true}); w.drawn = real.drawn;
  for (const x of [30, 60, 90, 120]) { const a = real.at(x, {drive: 'slew'}), b = w.at(-x, {drive: 'slew'}); for (const n of ['slew-pinion', 'slew-motor', 'hoist-motor', 'barrel']) assert.ok(Math.abs(a[n] - b[n]) < 1e-6, `${n} at ${x}`); }
  const r = checkWorks(w, {mesh: {pos: got.mesh.pos, idx: got.mesh.idx, leaf: got.mesh.leaf.map(v => v & 0xffff)}, steps: 25}); assert.ok(r.length > 50);
  assert.deepEqual(r.filter(x => !x.ok && x.what !== 'post: is driven').map(x => `${x.what}: ${x.says}`), []);
});

test('the hoist rope keeps its length, and the hook stops above the deck', () => {
  // Wound on the barrel (.29), round the head sheave (.27), to the jib, along to the
  // pulley, round it (.265), hanging. A turn of a length about its sheave takes off
  // it what lies round it; the pulley loses at the far side what the hook swings down.
  for (const [name, q] of Object.entries(SIZES)) {
    const w = drive(q), {main, hoist} = w.drives, all = v => v.barrel * .29 - v['aim-a'] * .27 + v['rope-a'] + v['rope-b'] + (v['aim-b'] - v.plumb) * .265 + v['fall-rope'], top = w.at(main.to);
    for (const [d, D] of [['main', main], ['hoist', hoist]]) for (let i = 0; i <= 12; i++) { const v = w.at(D.from + (D.to - D.from) * i / 12, {drive: d}); assert.ok(Math.abs(all(v)) < .002, `${name}, ${d} ${i} of 12: rope ${all(v).toFixed(4)} longer`); }
    const a = w.at(hoist.from, {drive: 'hoist'}); assert.ok(Math.abs(a.hook - top.hook) < 1e-6, `${name}: the hook leaps ${(a.hook - top.hook).toFixed(3)} when the hoist begins`);
    // The hook ends .61 under the weight, which hangs .94 under the pulley when it is home.
    const pulley = q.pivot + q.jib * Math.sin(slope(q) * Math.PI / 180), end = pulley - .94 - .61 - (a.hook - w.at(hoist.to, {drive: 'hoist'}).hook); assert.ok(end > .02 && end < .3, `${name}: hook ends ${end.toFixed(2)} over the deck`);
  }
});

test('nothing of ours is in the air', () => {
  const own = /^upper\/(crane-|windlass|bower-anchors|spare-anchor|cable-locker)/, bad = gaps(ship).filter(g => own.test(typeof g === 'string' ? g : g.id ?? JSON.stringify(g)));
  assert.deepEqual(bad, []);
  // Each drum, and each foot of a crutch, reaches the deck as it is drawn and does not go through it.
  for (const c of CRANES) {
    const low = Math.min(...part(c.id).map(p => p[2] - cargo.floorAt(c.d, p[0]))); assert.ok(low < .02 && low > -.12, `${c.id} begins ${low.toFixed(3)} from its deck`);
    const feet = c.feet ?? []; for (const [x, y] of [...feet, [c.x + c.r + .06, c.y], [c.x - c.r - .06, c.y]]) { const z = cargo.floorAt(c.d, x), h = hits([x, y, z + .3], [x, y, z - .5]).find(t => t.id !== c.id && !t.id.startsWith('prop/crane')); assert.ok(h, `no deck under ${c.id} at ${x.toFixed(2)} ${y.toFixed(2)}`); assert.ok(Math.abs(h.t * .8 - .3) < .15, `${c.id}: ${h.id} lies ${(h.t * .8 - .3).toFixed(2)} below where the crane has it`); }
  }
});

test('the cranes stand on their drums and the jibs lie in their crutches', () => {
  for (const c of CRANES) {
    const o = set(/^prop\/crane-/).find(t => Math.hypot(t.p[0] - c.x, t.p[1] - c.y) < .01); assert.ok(o, c.id); assert.ok(Math.abs(o.p[2] - c.top) < .001);
    const top = Math.max(...part(c.id).filter(p => Math.hypot(p[0] - c.x, p[1] - c.y) < c.r + .01).map(p => p[2])); assert.ok(Math.abs(top - c.top) < .06, `${c.id}: drum ends at ${top.toFixed(3)}, crane begins at ${c.top.toFixed(3)}`);
    if (!c.feet) continue;
    const u = [Math.cos(c.turn), Math.sin(c.turn)], at = [c.x + u[0] * c.support, c.y + u[1] * c.support], saddle = Math.max(...part(c.id).filter(p => Math.abs((p[0] - at[0]) * u[0] + (p[1] - at[1]) * u[1]) < .06 && Math.abs(-(p[0] - at[0]) * u[1] + (p[1] - at[1]) * u[0]) < .3).map(p => p[2]));
    const jib = Math.min(...jibLow(o, at, u)); assert.ok(Math.abs(jib - saddle) < .05, `${c.id}: jib ${jib.toFixed(3)}, saddle ${saddle.toFixed(3)}`);
  }
});
// Lowest height of the beams over a place: along the edges of the triangles that cross it.
function jibLow(o, at, u) { const p = carried(o), out = []; for (let i = 0; i < p.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const m = p[i + a], n = p[i + b], s = q => (q[0] - at[0]) * u[0] + (q[1] - at[1]) * u[1], w = q => -(q[0] - at[0]) * u[1] + (q[1] - at[1]) * u[0], sm = s(m), sn = s(n); if (sm * sn > 0 || Math.abs(sm - sn) < .3) continue; const t = sm / (sm - sn), v = w(m) + (w(n) - w(m)) * t; if (Math.abs(v) > .12 && Math.abs(v) < .5) out.push(m[2] + (n[2] - m[2]) * t); } return out; }

test('no crane, at sea, goes through a house, a rail, a boat, a wire or another crane', t => {
  const bad = new Set();
  for (const o of set(/^prop\/crane-/)) {
    const c = CRANES.find(t => Math.hypot(t.x - o.p[0], t.y - o.p[1]) < .01), own = c ? c.id : 'upper/spare-anchor', me = `${o.kind} at ${say(o.p)}`, p = carried(o), done = new Set();
    for (let i = 0; i < p.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
      const m = p[i + a], n = p[i + b], k = [say(m), say(n)].sort().join('|'); if (done.has(k)) continue; done.add(k);
      for (const h of hits(m, n)) if (h.id !== own && h.id !== me && !(own === 'upper/spare-anchor' && /^(front\/forecastle)$/.test(h.id))) bad.add(`${c?.id ?? o.kind} through ${h.id}`);
    }
  }
  for (const b of bad) if (OPEN.some(o => b.startsWith(o))) t.diagnostic(`still open, #1701: ${b}`);
  assert.deepEqual([...bad].filter(b => !OPEN.some(o => b.startsWith(o))), []);
});

test('the cable is unbroken from the anchor to the locker', () => {
  for (const side of [1, -1]) {
    const l = cargo.links(side), inner = LINK.long / 2 - LINK.d;
    // First link: its near end goes round the bolt of the anchor's joining shackle.
    const near = sub(l[0].p, l[0].t.map(v => v * inner)), want = cableEnd(side).p; assert.ok(Math.hypot(...sub(near, want)) < .02, `side ${side}: ${Math.hypot(...sub(near, want)).toFixed(3)} from the anchor`);
    for (let i = 1; i < l.length; i++) {
      const end = l[i - 1].p.map((v, k) => v + l[i - 1].t[k] * inner), begin = l[i].p.map((v, k) => v - l[i].t[k] * inner), gap = Math.hypot(...sub(end, begin)); assert.ok(gap < LINK.d * .5, `side ${side}, link ${i} at ${say(l[i].p)}: ${(gap * 1000).toFixed(0)} mm from the last`);
      assert.ok(Math.abs(dot(l[i].u, l[i - 1].u)) < .5, `side ${side}: links ${i - 1} and ${i} lie in one plane`);
    }
    const end = l.at(-1).p, floor = cargo.LOCKER.floor; assert.ok(end[2] - floor > 1.7 && end[2] - floor < 2.6 && end[0] > cargo.LOCKER.a && end[0] < cargo.LOCKER.b, `ends at ${say(end)}`);
    // And there it meets the heap that is drawn.
    const heap = part('upper/cable-locker').filter(p => Math.hypot(p[0] - end[0], p[1] - end[1]) < .4 && p[2] < floor + 3); assert.ok(Math.max(...heap.map(p => p[2])) > end[2] - .35, 'the cable ends over the heap');
    assert.ok(l.length > 60, `${l.length} links`); assert.ok(Math.abs(PITCH - 4 * LINK.d) < 1e-9);
  }
});

test('the anchors lie outside the plating, and the shank alone goes in, by the hawse pipe', () => {
  for (const o of set(/^prop\/anchor-bower/)) for (const p of carried(o)) {
    const into = half(p[0], p[2]) - Math.abs(p[1]); if (into < .03) continue;
    // Within the bore as traced in three photographs, or above it in the pipe.
    const bore = Array.from({length: 40}, (_, i) => cargo.hawseOval(.15)(i / 40 * 2 * Math.PI)); assert.ok(inside(bore, p[0], p[2]) || p[2] > 21.4 && Math.hypot(p[0] - cargo.hawseAxis(1, p[2])[0]) < .5, `${o.kind}: ${into.toFixed(2)} inside the plating at ${say(p)}`);
  }
});

test('a housed bower bears on its lip and cuts neither lip, plating nor pipe, and each link bears on the next', async () => {
  SETTINGS.mesh = true; const props = await loadProps({only: ['anchor-bower-port', 'anchor-bower-starboard']});
  for (const side of [1, -1]) for (const form of ['near', 'plain', 'far']) {
    const b = cargo.bowerAt(side), {pos, idx, leaf} = props.make(new Ship(), b.prop, {with: {form}}).mesh, c = Math.cos(b.turn), s = Math.sin(b.turn), W = i => { const [x, y, z] = pos.slice(i * 3, i * 3 + 3); return [b.at[0] + x * c - y * s, b.at[1] + x * s + y * c, b.at[2] + z]; };
    let head = 9, pipe = 9, foot; for (let i = 0; i < idx.length; i += 3) {
      const t = [W(idx[i]), W(idx[i + 1]), W(idx[i + 2])], m = Math.max(1, Math.ceil(Math.max(...[0, 1, 2].map(k => Math.hypot(...sub(t[k], t[(k + 1) % 3])))) / .04));
      for (let a = 0; a <= m; a++) for (let d = 0; a + d <= m; d++) {
        const p = t[0].map((v, j) => v + (t[1][j] - v) * a / m + (t[2][j] - v) * d / m);
        if (leaf[idx[i]]) { const g = cargo.lipGap(p), v = Math.min(g.lip, g.plate); if (v < head) [head, foot] = [v, p]; } else if (p[2] > 22.2) pipe = Math.min(pipe, cargo.hawseGap(side, p));
      }
    }
    assert.ok(head < .012 && head > -.012, `${b.prop} ${form}: ${(head * 1000).toFixed(0)} mm from lip or plating at ${say(foot)}`);
    assert.ok(foot[2] < 20.5, `it bears at ${say(foot)}, not on the foot of the lip`); assert.ok(pipe > -.02, `${b.prop} ${form}: ${(pipe * 1000).toFixed(0)} mm through the pipe`);
  }
  const inner = LINK.long / 2 - LINK.d; for (const side of [1, -1]) cargo.links(side).reduce((a, b, i) => {
    const v = b.p.map((x, k) => x - b.t[k] * inner - a.p[k] - a.t[k] * inner), along = dot(v, a.t), aside = Math.sqrt(Math.max(0, dot(v, v) - along ** 2));
    assert.ok(along < .003 && along > -.014 && aside < .012, `side ${side}, link ${i}: ${(along * 1000).toFixed(0)} mm along and ${(aside * 1000).toFixed(0)} aside of the last`); return b;
  });
});

test('the cable meets no deck on its way down', () => {
  for (const side of [1, -1]) {
    // Every link from the anchor on: out of the shell, up through the forecastle, down again.
    const all = cargo.links(side), l = all.filter(q => q.p[0] > 243 && q.p[0] < 247.5 && q.p[2] < cargo.floorAt('B', 244));
    for (let i = 1; i < all.length; i++) for (const h of hits(all[i - 1].p, all[i].p)) assert.ok(/^upper\/(windlass|cable-locker)/.test(h.id), `side ${side}: through ${h.id} at ${say(all[i].p)}`);
    for (const d of ['B', 'C', 'D', 'E', 'F']) { const i = l.findIndex(q => q.p[2] < deckZ(d, q.p[0])), cut = plan.cuts.find(c => c.deck === d && c.name === `chain pipe ${side > 0 ? 'port' : 'starboard'}`); assert.ok(cut, d); assert.ok(inside(cut.outline, l[i].p[0], l[i].p[1]), `${d}: the hole is not where the cable is`); }
  }
});

test('nothing but the cable stands in the hawse pipes and the chain pipes', () => {
  // The pipe itself is of two parts: its bore in upper/windlass, its outer skin in hull/hawse-pipes.
  const own = /^(upper\/(windlass|cable-locker|bower-anchors)|hull\/hawse-pipes|prop\/anchor-bower)/, bad = new Set();
  for (const side of [1, -1]) {
    const pipe = cargo.chainPipe(side), ways = [];
    for (let z = 22.8; z < cargo.floorAt('B', 253.55); z += .1) ways.push([cargo.hawseAxis(side, z), cargo.hawseBore(z)]);
    for (let k = 1; k < pipe.length; k++) for (let t = 0; t < 1; t += .03) ways.push([pipe[k - 1].map((v, i) => v + (pipe[k][i] - v) * t), .19]);
    // Low down the pipe is flattened where it runs along the plating.
    const skin = (x, y, z) => z < 24 ? Math.sign(y) * Math.min(Math.abs(y), cargo.hawseSide(x, z)) : y;
    for (const [c, r] of ways) for (let k = 0; k < 12; k++) for (const h of hits(c, [c[0] + r * Math.cos(k * Math.PI / 6), skin(c[0] + r * Math.cos(k * Math.PI / 6), c[1] + r * Math.sin(k * Math.PI / 6), c[2]), c[2] + .001])) if (!own.test(h.id)) bad.add(`${h.id} in the pipe near ${say(c)}`);
  }
  assert.deepEqual([...bad], []);
});

test('the centre anchor lies clear of the hawse pipes, its own well and crane, and every deck', () => {
  const [o] = set(/^prop\/anchor-centre/), p = carried(o), bad = new Set();
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) for (const h of hits(p[i + k], p[i + (k + 1) % 3])) if (/^(upper\/(windlass|spare-anchor)|prop\/crane-anchor|front\/|deck\/|hull\/)/.test(h.id)) bad.add(`${h.id} near ${say(p[i + k])}`);
  assert.deepEqual([...bad].slice(0, 12), []);
});

test('no slit in the forecastle beside the hawse castings', () => {
  // Straight down on a grid of 12 mm: wood, casting, pipe, anchor or its well, but never past them all.
  const well = plan.bow.well, inWell = (x, y) => { let c = false; for (let i = 0, j = well.length - 1; i < well.length; j = i++) { const [a, b] = [well[i], well[j]]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }, open = []; let looked = 0;
  for (const side of [1, -1]) for (let x = 252.6; x < 254.35; x += .012) for (let y = .9; y < 2.4; y += .012) {
    const [hx, hy] = cargo.deckHawse(1); if (inWell(x, y) || Math.hypot(x - hx, y - hy) < .29) continue; // the well, and the mouth of the pipe itself
    looked++; const z = cargo.floorAt('B', x); if (!hits([x, side * y, z + .6], [x, side * y, z - .12]).length) open.push(say([x, side * y, z]));
  }
  assert.ok(looked > 20000); assert.deepEqual([open.length, ...open.slice(0, 8)], [0]);
});

test('no hatch, winch or bitt goes through a deck', () => {
  const upper = plan.cargo.hatches.filter(h => h.upper); assert.ok(upper.length >= 6);
  for (const h of upper) {
    const low = Math.min(...part('upper/hatch-' + h.name.replace(/\W+/g, '-')).map(([x, , z]) => z - cargo.floorAt(h.d, x))); assert.ok(low < .03 && low > -.30, // the coaming is let into the deck; level below, while the deck rises .17 along No. 1
 `${h.name} begins ${low.toFixed(2)} from its deck`);
  }
  const mine = known.filter(o => /^upper\/(winches|mooring)/.test(ship.parts[o.part].id)); assert.ok(mine.length > 10, `${mine.length} winches and bitts`);
  for (const o of mine) {
    const foot = Math.min(...carried(o).map(p => p[2])), off = Math.min(...['boat', 'A', 'B', 'C', 'D'].map(d => foot - cargo.floorAt(d, o.p[0])).filter(v => v > -1.2).map(Math.abs)); assert.ok(off < .12, `${o.kind} at ${say(o.p)} begins ${off.toFixed(2)} from a deck`);
  }
});
