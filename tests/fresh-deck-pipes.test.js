// The pipes, ducts, leads and drains in the open: crew/runs/decks-pipes.json, its joints with
// the networks of the ship, and what trades/deck-a.mjs and deck-walls.mjs draw from it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Ship} from '../fresh/ship/core.mjs';
import {deckZ, plan} from '../fresh/ship/plan.mjs';
import {LISTS, entryOf, lineOf, listOf, on} from '../fresh/ship/networks.mjs';
import {resolve} from '../fresh/ship/systems.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import {aRow} from '../fresh/ship/topside.mjs';
import {edgeHalf} from '../fresh/ship/sheets.mjs';
import {exposed} from '../fresh/ship/air.mjs';
import {FRONT_LAMPS} from '../fresh/ship/side.mjs';
import * as A from '../fresh/ship/trades/deck-a.mjs';
import * as W from '../fresh/ship/trades/deck-walls.mjs';
import {runs} from '../fresh/crew/tools/decks-pipes-runs.mjs';

const mine = [...listOf('decks-pipes').values()], ids = new Set(mine.map(e => e.id));
const s = new Ship(); s.props = await loadProps({only: ['deck-ceiling-lamp', 'deck-a-rail-ball']});
for (const id of ['ship', 'hull', 'deck/A', 'deck/boat', 'hull/joint-aft', 'upper/a-posts', 'front/a-house', 'front/a-bulwark', 'front/boat-deck']) if (!s.byId.has(id)) s.part({id, name: id, parent: id === 'ship' ? undefined : 'ship', material: 'white', evidence: 'test', status: 'inferred'});
A.default(s);
const corners = id => { const p = s.byId.get(id), out = []; for (let t = p.from; t < p.to; t++) out.push(s.pos.slice(s.idx[t] * 3, s.idx[t] * 3 + 3)); return out; };
const near = (line, p) => { let best = 9; for (let i = 1; i < line.length; i++) { const a = line[i - 1], d = line[i].map((v, k) => v - a[k]), l2 = d.reduce((t, v) => t + v * v, 0) || 1, t = Math.max(0, Math.min(1, d.reduce((q, v, k) => q + v * (p[k] - a[k]), 0) / l2)); best = Math.min(best, Math.hypot(...a.map((v, k) => v + d[k] * t - p[k]))); } return best; };

test('the list on disk is what the generator makes', () => {
  assert.deepEqual(JSON.parse(readFileSync(new URL('../fresh/crew/runs/decks-pipes.json', import.meta.url), 'utf8')), JSON.parse(JSON.stringify(runs())));
});

test('every run is joined at both ends, passes its decks by name and turns with a bend', () => {
  const faults = resolve(LISTS.flatMap(n => [...listOf(n).values()])).faults.filter(f => ids.has(f.slice(0, f.indexOf(': '))));
  assert.deepEqual(faults, []);
});

test('from every outlet there is a way back to a boiler, a pump, a board, the sea or the air', () => {
  const ROOT = /^(boiler|tank|battery|sea|open air|hand)$/;
  for (const e of mine) {
    const seen = new Set(), todo = [e.id]; let root = false;
    while (todo.length && !root) { const id = todo.pop(); if (ROOT.test(id)) { root = true; break; } if (seen.has(id)) continue; seen.add(id); let q; try { q = entryOf(id); } catch { assert.fail(`${e.id} rests on ${id}, which is in no list`); } todo.push(...q.from ?? []); if (/pump|dynamo|boiler/.test(q.what ?? '')) root = true; }
    assert.ok(root, `${e.id} leads back to nothing: ${[...seen].join(', ')}`);
  }
});

test('an inferred service says so, and nothing claims more than it has', () => {
  for (const e of mine) { assert.ok(e.evidence && e.status, e.id); if (e.status === 'sister') assert.equal(e.ship, 'Olympic', e.id); else assert.equal(e.status, 'inferred', e.id); }
});

test('every pipe, trunk and lead drawn under the boat deck names its run and lies on it', () => {
  const PIPE = /^deck-a\/(pipe|duct\/box|cable|down)/, parts = s.parts.filter(p => PIPE.test(p.id)); assert.ok(parts.length >= 9, `${parts.length}`);
  for (const p of parts) {
    assert.ok(p.net?.length, `${p.id} names no run`); const lines = p.net.map(id => lineOf(id)), reach = Math.max(...lines.map(l => l.sec.d ? l.sec.d / 2 : Math.hypot(l.sec.w, l.sec.h) / 2));
    // Collars, straps, clips and hangers stand out from the pipe, up to the beam it hangs from.
    for (const q of corners(p.id).filter((_, i) => i % 7 === 0)) assert.ok(Math.min(...lines.map(l => near(l.line, q))) < reach + .16, `${p.id} strays from its run at ${q.map(v => v.toFixed(2))}`);
  }
});

test('three pipes and a trunk to port, one pipe to starboard', () => {
  const whole = id => [id, id + '-aft'].filter(i => s.byId.has(i)).flatMap(corners), side = id => { const y = whole(id).map(p => p[1]); return [Math.min(...y) < 0, Math.max(...y) > 0]; };
  for (const id of ['deck-a/duct/box', 'deck-a/pipe/inner', 'deck-a/pipe/small', 'deck-a/pipe/outer', 'deck-a/pipe/slim']) assert.deepEqual(side(id), [false, true], id);
  assert.deepEqual(side('deck-a/pipe/sanitary'), [true, false]); for (const id of ['deck-a/cable/conduit', 'deck-a/pipe/pale']) assert.deepEqual(side(id), [true, true], id);
  assert.ok(!s.parts.some(p => p.id.startsWith('deck-a/pipe/fire-main')), 'no pipe hangs under the edge of A over B: st0406, Stuart, H1502');
});

test('every lamp of the promenade has its lead, and no lead serves a lamp that is not there', () => {
  for (const [kind, row] of [['lamps', aRow(0, 200)], ['lamps-em', A.innerRow()]]) {
    const fed = mine.filter(e => e.what === 'lamp' && new RegExp(`^el/decks/[ps]/${kind}/`).test(e.id)); assert.equal(fed.length, row.length, kind);
    for (const [x, y] of row) assert.ok(fed.some(e => Math.hypot(e.at[0] - x, e.at[1] - y) < .01), `${kind}: none at ${x.toFixed(2)}, ${y}`);
  }
});

// The two prints of her promenade look at the trunk from either side. Each lower edge must lie on
// the sight lines of both at one height, the same for both edges.
test('the edges of the trunk lie where st0399 and st0312 both see them', () => {
  const unit = a => a.map(v => v / Math.hypot(...a)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const at = (set, u, v, d) => { const c = JSON.parse(readFileSync(new URL(`../fresh/crew/photos/${set}.json`, import.meta.url), 'utf8')).camera, f = unit(c.forward), r = unit(cross(f, c.up)), up = cross(r, f), w = f.map((q, i) => q * c.focal + r[i] * (u - c.size[0] / 2) - up[i] * (v - c.size[1] / 2)); let z = 27.7, p; for (let i = 0; i < 12; i++) { const t = (z - c.eye[2]) / w[2]; p = c.eye.map((q, k) => q + w[k] * t); z = A.under(p[0]) - d; } return p[1]; };
  const seen = (marks, d) => marks.reduce((s, m) => s + at(...m, d), 0) / marks.length, AFT = 'deck-a-port-aft', FWD = 'deck-a-port-forward';
  // Marks of the inboard and of the outboard edge. st0312 looks from inboard and forward, so it has them the other way round.
  for (const [y, a, f] of [[A.BOX.lo, [[AFT, 640, 0], [AFT, 882, 850]], [[FWD, 670, 230], [FWD, 825, 110]]], [A.BOX.hi, [[AFT, 808, 0], [AFT, 925, 850]], [[FWD, 614, 230], [FWD, 722, 110]]]]) { const mid = [seen(a, -.04), seen(f, -.04)]; for (const m of mid) assert.ok(Math.abs(m - y) < .08, /* the marks of st0312 scatter by as much */`edge at ${y}, seen at ${mid.map(v => v.toFixed(3))}`); }
});

test('each conduit by the houses is in two stretches, with none along the recess', () => {
  for (const side of ['p', 's']) for (const row of ['lamps', 'lamps-em']) {
    const [aft, fore] = ['aft', 'fore'].map(e => lineOf(`el/decks/${side}/${row}/${e}`).line.map(p => p[0]));
    assert.ok(Math.max(...aft) < A.RECESS.from && Math.min(...fore) > A.RECESS.to, `${side} ${row}`);
  }
  // The dark one goes into the smoking room's bay and comes out again as in st0312.
  const Y = A.LINES.dark.aft.y, open = x => exposed('A', x, Y); assert.ok(open(77.5) && !open(78.3) && !open(82.7) && open(83.5) && open(A.LINES.dark.aft.to) && !open(A.LINES.dark.aft.to + .5));
});

test('the big main to port crosses between two beams, the slim one turns in by the smoking room', () => {
  { const {line, sec} = lineOf('fresh/decks/cold-over'), m = line[line.length >> 1]; assert.ok(m[2] - sec.d / 2 > A.under(m[0]), 'cold-over hangs under the beams'); }
  const beside = lineOf('fresh/decks/drink-aft').line.filter(p => p[1] > 11).map(p => p[0]); assert.ok(Math.abs(Math.min(...beside) - 84) < 1.6, `turns in at ${Math.min(...beside)}`);
  assert.ok(lineOf('fresh/decks/cold-aft').line.some(p => p[0] < 60 && p[1] > 11), 'the other goes on aft beside the trunk');
});

// Her stout lagging once stopped in two blunt discs, at (112.93, -10.64) and (112.93, -9.62), and
// a thinner pipe went on hidden between the beams: to the eye two pipes that end in the air.
test('the sanitary main to starboard is one pipe of one size, in sight all the way across', () => {
  const id = 'salt/decks/sanitary', {line, sec} = lineOf(id), across = line.filter(p => p[0] < 120 && p[1] < -9.21 && p[1] > -11.13); assert.ok(across.length);
  for (const p of across) { assert.ok(Math.abs(p[0] - 112.93) < .4, `crosses at x ${p[0]}`); assert.ok(p[2] + sec.d / 2 < A.under(p[0]), 'it is hidden by the beams'); }
  assert.ok(!mine.some(e => e.id !== id && e.id.startsWith('salt/decks/sanitary') && e.path?.some(p => Math.abs(p[1]) > 9)), 'a second length of it lies outside');
});

test('the big mains along A come out of a wall of the plan and go into one, not before it', () => {
  const walls = plan.houses.A.walls, off = p => Math.min(...walls.map(w => { const d = [w.q[0] - w.p[0], w.q[1] - w.p[1]], t = Math.max(0, Math.min(1, ((p[0] - w.p[0]) * d[0] + (p[1] - w.p[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))); return Math.hypot(p[0] - w.p[0] - d[0] * t, p[1] - w.p[1] - d[1] * t); }));
  let n = 0; for (const e of mine) { if (!e.path || !/^(salt|fresh)\/decks\/(sanitary|cold)/.test(e.id)) continue; const {length} = lineOf(e.id); for (const [a, b] of A.inOpen(e.id)) for (const [t, end] of [[a, 0], [b, length]]) { if (Math.abs(t - end) < .001) continue; n++; const p = on(e.id, t).p; assert.ok(off(p) < .03, `${e.id} stops ${off(p).toFixed(2)} m before the wall at ${p.map(v => v.toFixed(2))}`); } } assert.ok(n > 3, `${n} ends looked at`);
});

test('three lamps before the front wall, each with its lead', () => {
  for (const [s, y] of FRONT_LAMPS.y) { const e = entryOf(`el/decks/${s}/front-lamp`); assert.ok(Math.hypot(e.at[0] - FRONT_LAMPS.x, e.at[1] - y) < .001); } assert.equal(FRONT_LAMPS.y.length, 3);
});

test('rain pipes end outside the plating, and the porch gear without a network is not drawn', () => {
  for (const side of ['p', 's']) for (const n of A.DOWN) { const {line} = lineOf(`waste/decks/${side}/rain-${n}`), a = line[0], b = line.at(-1); assert.ok(a[2] > deckZ('boat', a[0]) && b[2] < a[2] - 2 && Math.abs(a[1]) < edgeHalf(a[0]) - .03 && Math.abs(b[1]) > edgeHalf(b[0]) + .01, `${side} ${n}`); }
  const {run} = W.PORCH_GEAR; assert.equal(run.tank, null); assert.equal(run.vent, null); assert.ok(ids.has(run.fan));
});
