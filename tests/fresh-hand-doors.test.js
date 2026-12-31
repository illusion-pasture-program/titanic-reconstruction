// The twenty hand-worked watertight doors of E, F and the orlop: that each is a machine that
// closes its own opening, joined from the key on the deck above to the plate, and that
// nothing stands in its way. By hand: node --test tests/fresh-hand-doors.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {check} from '../fresh/ship/works-check.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps, worksOf} from '../fresh/ship/props.mjs';
import {MODULES} from '../fresh/ship/modules.mjs';
import {plan, deckZ} from '../fresh/ship/plan.mjs';
import {entries, listOf} from '../fresh/ship/networks.mjs';
import {gates} from '../fresh/flood/openings.mjs';
import {SITES, boxesOf, holeAt} from '../fresh/ship/trades/hand-doors-sites.mjs';
import handDoors, {hang, before, shutAt} from '../fresh/ship/trades/hand-doors.mjs';
import {TURN, SX, travel, turns} from '../fresh/ship/props/_watertight-door-hand.mjs';
import {runsIn, wallsIn, linesOf} from '../fresh/crew/tools/hand-doors.mjs';

const was = {...SETTINGS}; Object.assign(SETTINGS, {mesh: true, sheets: 'own'}); test.after(() => Object.assign(SETTINGS, was));
const D = 'watertight-door-hand', P = 'door-deck-plate', props = await loadProps({only: [D, P]});
const make = (name, w) => { const got = props.make(new Ship(), name, {with: w}); assert.equal(got.error, undefined, `${name}: ${got.error}`); return got; };
const near = (a, b, e, what) => assert.ok(Math.abs(a - b) <= e, `${what}: ${a}, not ${b}`);
const hung = SITES.map(s => ({s, h: hang(s)}));
// Where a point of an object set down stands in the ship.
const world = ({at, turn}, p) => { const c = Math.cos(turn), k = Math.sin(turn); return [at[0] + p[0] * c - p[1] * k, at[1] + p[0] * k + p[1] * c, at[2] + p[2]]; };
// Whether a triangle of a part, moved by dy, covers the point y, z as seen along x.
function covers({pos, idx, leaf}, part, dy, y, z) {
  for (let i = 0; i < idx.length; i += 3) {
    if (leaf[idx[i]] !== part) continue; const [a, b, c] = [0, 1, 2].map(k => [pos[idx[i + k] * 3 + 1] + dy - y, pos[idx[i + k] * 3 + 2] - z]);
    const s = [[a, b], [b, c], [c, a]].map(([p, q]) => p[0] * q[1] - p[1] * q[0]); if (s.every(v => v > 0) || s.every(v => v < 0)) return true;
  }
  return false;
}

test('twenty hand doors, one in every opening above the tank top for which the flood has a gate', () => {
  assert.equal(SITES.length, 20); assert.equal(gates.filter(g => g.d !== 'tankTop').length, 20); assert.ok(MODULES['hand-doors'], 'the trade is in no build');
  for (const s of SITES) assert.ok([900, 1200].includes(shutAt(s)), s.id);
});

test('every door fills the hole of its bulkhead and stands on the deck; the list says the same', () => {
  for (const s of SITES) {
    const H = holeAt(s.d, s.x, s.y), g = gates.find(g => g.d === s.d && Math.abs(g.a[0] - s.x) < .02 && Math.abs((g.a[1] + g.b[1]) / 2 - s.y) < .05), e = listOf('openings').get(`door/${s.id}`);
    near(s.z, deckZ(s.d, s.x, s.y), .03, `${s.id}: sill and deck`); near(s.z + s.h, H.hi, .03, `${s.id}: head`); near(H.y1 - H.y0, s.w, .02, `${s.id}: breadth`);
    near(s.z, g.lo, .03, `${s.id}: sill and flood`); near(e.at[2], s.z, .003, `${s.id}: list`);
  }
});

test('the ratio is that of the teeth: 12 of 1 1/2 inch, .457 m a turn', () => near(TURN, .4572, 1e-9, 'a turn of the key'));

for (const {s, h} of hung) test(`${s.id}: a key above turns shaft, pinions and racks, and the plate closes the opening`, () => {
  const w = h.door.with, {mesh} = make(D, w), W = worksOf(props.found.get(D).def, w), no = n => W.names.indexOf(n) + 1, T = travel(s.w), shut = -w.hand * T;
  near(W.at(W.drives.main.to).plate, -T, 1e-9, 'closed'); near(Math.abs(W.drives.main.to) * TURN, T, 1e-9, 'turns by the ratio'); near(turns(s.w), T / TURN, 1e-9, 'turns');
  near(Math.abs(W.at(W.drives.door.to, {drive: 'door'}).plate), T, 1e-9, 'closed at the door');
  for (const u of [.02, .27, .5, .73, .98]) for (const v of [.02, .25, .5, .75, .99]) {
    const y = (u - .5) * s.w, z = v * s.h; assert.ok(!covers(mesh, no('plate'), 0, y, z), `open, the plate stands in the way at ${y.toFixed(2)}, ${z.toFixed(2)}`); assert.ok(covers(mesh, no('plate'), shut, y, z), `shut, it leaves a hole at ${y.toFixed(2)}, ${z.toFixed(2)}`);
  }
  const bad = check(W, {mesh, steps: 9}).filter(c => !c.ok).map(c => `${c.what}: ${c.says}`); assert.deepEqual(bad, []);
  // At its hour it begins to close and 45 seconds later it is shut.
  const t = h.night[0].t; near(W.night(h.night, t - 1).plate, 0, 1e-9, 'before'); near(W.night(h.night, t + 45).plate, -T, 1e-9, 'after 45 s');
  // Joined: the shaft stands in the socket of the deck plate, the key hangs in its clips.
  const axis = world(h.door, [SX, w.hand * (s.w / 2 + w.out), w.rise]); for (const k of [0, 1, 2]) near(axis[k], h.plate.at[k], .002, 'shaft and deck plate'); near(h.plate.at[2], s.deck, 1e-9, 'deck');
  const top = Math.max(...[...Array(mesh.pos.length / 3).keys()].filter(i => mesh.leaf[i] === no('shaft')).map(i => mesh.pos[i * 3 + 2])); near(top, w.rise + .018, .001, 'head of the shaft over the deck');
  const key = world(h.door, [w.kx, w.ky, w.rise]), clip = h.plate.with; near(key[0], h.plate.at[0] + clip.kx, .002, 'key in its clips, x'); near(key[1], h.plate.at[1] + clip.ky, .002, 'key in its clips, y');
});

test('all that is drawn of a door stays in the room kept for it', () => {
  for (const {s, h} of hung) {
    const w = h.door.with, {mesh} = make(D, w), W = worksOf(props.found.get(D).def, w), own = W.names.indexOf('key') + 1, {gear, shaft} = boxesOf(s), out = [];
    for (let i = 0; i < mesh.pos.length / 3; i++) { if (mesh.leaf[i] === own) continue; const q = world(h.door, [...mesh.pos.slice(i * 3, i * 3 + 3)]); if ((q[0] - s.x) * s.face < .031) continue; if (![gear, shaft].some(B => q.every((v, k) => v > B[k] - .003 && v < B[k + 3] + .003))) out.push(q.map(v => v.toFixed(3)).join()); }
    assert.deepEqual(out.slice(0, 3), [], s.id);
  }
});

test('no partition stands in the way of a plate', () => {
  before(); const n = plan.houses.E.walls.length + plan.houses.F.walls.length; before(); assert.equal(plan.houses.E.walls.length + plan.houses.F.walls.length, n, 'done twice it does nothing more');
  assert.deepEqual(wallsIn().filter(w => w.opening !== 'loading').map(w => `${w.door}: ${w.room}`), []);
});

test('door, rod and deck plate in the list of runs are those that stand', () => {
  const all = new Map(entries().map(e => [e.id, e])), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  for (const s of SITES) { const [d, r, p] = linesOf(s), at = k => { const e = all.get(k.id); assert.ok(e, k.id); assert.equal(e.part, `hand-doors/${s.id}`); return e; }; assert.ok(far(at(d).joints.rod, d.joints.rod) < .002, d.id); const e = at(r); assert.ok(far(e.path[0], r.path[0]) < .002 && far(e.path.at(-1), r.path[1]) < .002, r.id); assert.ok(far(at(p).at, p.at) < .002, p.id); }
});

// There were 107 (board 3204 to 3206); all go over the travel of the plate or beside it now.
test('no run passes through plate, guides or shaft', () => { assert.equal(runsIn().length, 0); });

test('the trade hangs a door and a deck plate at every place, and says when they shut', async () => {
  const s = new Ship(); s.props = await loadProps({only: [D, P]}); handDoors(s);
  const got = s.placed.map(q => q.kind); assert.equal(got.filter(k => k.startsWith('prop/' + D)).length, 20); assert.equal(got.filter(k => k.startsWith('prop/' + P)).length, 20);
  assert.equal(s.placed.filter(q => q.night?.length === 1).length, 20);
});

test('each form keeps to its budget; from afar under sixty triangles', () => {
  for (const {h} of hung) for (const [form, a, b] of [['plain', 11000, 1400], ['near', 24000, 3600], ['far', 59, 40]]) { const m = make(D, {...h.door.with, form}).tris, n = make(P, {...h.plate.with, form}).tris; assert.ok(m <= a, `${form} door ${m}`); assert.ok(n <= b, `${form} plate ${n}`); }
});
