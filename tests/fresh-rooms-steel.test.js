// The steel seen in the rooms is the ship's own: the beams of a ceiling, cased or
// bare, and the pillars under them stand on her numbered frames. Before 23
// December each room counted its own: six pillars in the swimming bath instead of
// five, a hall with a beam every 1.35 m, a galley with one every .9 m from zero.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {roomOf, inside} from '../fresh/ship/plan.mjs';
import {between, nearest} from '../fresh/ship/steel.mjs';

const s = new Ship(); await assemble(s, {only: ['front', 'smoking', 'hull', 'cabins', 'stairs', 'lounge', 'baths', 'second', 'restaurant', 'first']});
const names = xs => xs.map(x => nearest(x).name).join(' ');

// Everything of a part that a line along the ship at y goes through, `up` over
// the floor of the room: [from, to] of each beam.
function cuts(id, room, y, up, broad = .24) {
  const p = s.byId.get(id), r = roomOf(room), z = x => r.floor(x) + up, hits = []; assert.ok(p, id + ' is not drawn');
  for (let t = p.from; t < p.to; t += 3) {
    const v = [0, 1, 2].map(k => s.idx[t + k] * 3).map(i => [s.pos[i], s.pos[i + 1] - y, s.pos[i + 2] - z(s.pos[i])]);
    const side = (a, b) => a[1] * b[2] - a[2] * b[1], u = [side(v[1], v[2]), side(v[2], v[0]), side(v[0], v[1])], n = u[0] + u[1] + u[2];
    if (Math.abs(n) > 1e-12 && (u.every(q => q >= -1e-12) || u.every(q => q <= 1e-12))) hits.push((u[0] * v[0][0] + u[1] * v[1][0] + u[2] * v[2][0]) / n);
  }
  const out = []; for (const x of hits.sort((a, b) => a - b)) if (out.length && x - out.at(-1)[1] < broad) out.at(-1)[1] = x; else out.push([x, x]);
  return out.filter(([a, b]) => b - a > .003);
}
const CEILINGS = [ // part, room, y, height over the floor, stations that must be there
  ['second-library-ceiling', 'c-library', 4.1, h => h - .22, [44.2, 56.2]], // through the plain face: the mouldings of H1601 spread to .49 at the plaster
  ['second-smoking-ceiling', 'b-second-smoke', 4.1, h => h - .09, [45.3, 56.1]],
  ['second-hall-c-second-entrance-ceiling', 'c-second-entrance', 5.1, h => h - .09, [56.4, 61.7]],
  ['second-hall-b-second-main-ceiling', 'b-second-main', 5.1, h => h - .09, [56.3, 61.7]],
  ['restaurant/cafe-ceiling', 'b-cafe', -12.9, h => h - .1, [61.94, 87.56]],
  ['restaurant/promenade-port-ceiling', 'b-port-private-promenade-by-b52-b54-b56', 12.4, h => h - .20, null], // through the cheeks: foot 2.409, plaster 2.549 over the deck
  ['restaurant/cabin-b-51-ceiling', 'cabin-b-51', -6.3, () => 2.53 - .05, null], // the steel itself, cased: st0283 has one at x 154.55, plaster 2.53 over the floor
  ['first/c-76-ceiling', 'cabin-c-76', null, () => 2.565 - .12, null],
  ['stairs/boat/ceiling', 'grand-entrance', 4.6, h => h - .09, [155.7, 165.7]], ['stairs/boat/ceiling', 'grand-entrance', 7.7, h => h - .09, [157.7, 165.7]],
  ['stairs/A/ceiling', 'a-entrance', 7.7, () => 2.77 - .09, [157.6, 165.4]], ['stairs/A/ceiling', 'a-entrance', 1.1, () => 2.77 - .09, [155.6, 157]],
  ['stairs/B/ceiling', 'b-first-entrance', -4.6, h => h - .026 - .09, [155.6, 165.4]], ['stairs/B/ceiling', 'b-first-entrance', 1.1, h => h - .026 - .09, [155.6, 160.7]],
  ['stairs/aft/ceiling', 'a-after-entrance', 4.1, h => h - .09, [85.3, 95.05]], ['stairs/aft/ceiling', 'a-after-entrance', -5.6, h => h - .09, [85.3, 95.05]],
  ['baths/turkish/ceiling','f-turkish-cooling', -7.0, h => h - .02 - .2, [156.5, 166.9]],
];
for (const [id, room, y, up, ends] of CEILINGS) test(`${id} at y ${y}: every beam stands on a frame`, () => {
  const r = roomOf(room), got = cuts(id, room,y ?? r.mid[1], up(r.height)).map(([a, b]) => (a + b) / 2).filter(x => x > r.box[0] + .1 && x < r.box[2] - (ends ? .1 : .3)); assert.ok(got.length, 'no beam is met');
  for (const x of got) assert.ok(Math.abs(nearest(x).off) < .03, `a beam at ${x.toFixed(2)}, ${nearest(x).off.toFixed(2)} off ${nearest(x).name}`);
  if (ends) assert.equal(names(got), names(between(...ends).map(f => f.x)), 'one to each frame, none left out');
});

test('columns and posts stand on frames, and none was lost', () => {
  // The saloons were counted again in photographs of Olympic (#2244): five columns in the
  // outer line of the second class (RMG 20499), three in the inner line under the library's, and one line of posts a side on every second frame in the third (RMG 20506).
  // On C the general and smoking rooms have four and three each, and the space on D seven a side. Those of the smoking room are slim, of steel worn bright (RMG 20507); those of the general room painted like the saloon's (Fig. 119).
  // The third-class entrance on C has two on the middle line (RMG 20508, board #2563).
  const COUNT = {'second/diningColumn': 10 + 6, 'second/libraryColumn': 6, 'second/smokeColumn': 4, 'second/ironPost': 14 + 20 + 14, /* the thin ones of C: general room, entrance */ 'second/thinPost': 7 + 2, 'second/capPost': 7, 'baths/moor-column': 4};
  for (const [kind, n] of Object.entries(COUNT)) { const P = s.placed.filter(p => p.kind === kind && !(kind === 'baths/moor-column' && p.p[1] < -12)); assert.equal(P.length, n, kind); for (const {p} of P) assert.ok(Math.abs(nearest(p[0]).off) < .005, `${kind} at ${p[0].toFixed(2)}`); }
});

test('five pillars in the swimming bath, on every second frame from 49 to 57', () => {
  const p = s.byId.get('baths/pool/pillars'), seen = new Set(); for (let t = p.from; t < p.to; t++) seen.add(nearest(s.pos[s.idx[t] * 3]).name);
  assert.deepEqual([...seen].sort(), ['49F', '51F', '53F', '55F', '57F']);
  // They reach the girder, and the girder reaches the beams.
  const top = Math.max(...Array.from({length: p.to - p.from}, (_, i) => { const k = s.idx[p.from + i] * 3; return s.pos[k + 2] - roomOf('f-swimming').floor(s.pos[k]); })), C = roomOf('f-swimming').height - .05;
  assert.ok(top > C - .394 && top < C - .26, `the heads end ${(C - top).toFixed(2)} under the deck`);
  const web = cuts('baths/pool/ceiling', 'f-swimming', -9.6, C - .1); assert.equal(names(web.map(w => w[0])), names(between(169.44, 183.69).map(f => f.x)));
  for (const [a] of web) assert.ok(Math.abs(nearest(a).off) < .02);
});

test('lamps hang between or under the beams, not through them', () => {
  // The bulbs of the bath are screwed to the flange of a beam.
  const bulbs = s.placed.filter(p => p.kind === 'baths/plain-lamp' && p.p[0] > 169.3 && p.p[0] < 183.8 && p.p[1] < -5.6); assert.ok(bulbs.length > 20);
  for (const {p} of bulbs) { const off = nearest(p[0]).off; assert.ok(off > 0 && off < .089, `a bulb ${off.toFixed(2)} from its frame`); }
  const car = p => p[0] > 59.6 && p[0] < 61.9 && Math.abs(p[1]) < .92; // the lamp in the lift
  for (const {p} of s.placed.filter(p => (p.kind === 'second/bowl' || p.kind === 'second/bulkhead') && !car(p.p))) assert.ok(Math.abs(Math.abs(nearest(p[0]).off) - .457) < .09 || p[0] < 45, `a lamp ${nearest(p[0]).off.toFixed(2)} from a beam at ${p[0].toFixed(2)}`);
});

test('lounge and smoking room: posts and casings on frames, but for the one line Fig. 79 shows elsewhere', () => {
  const xs = id => { const p = s.byId.get(id), out = new Set(); for (let t = p.from; t < p.to; t++) out.add(s.pos[s.idx[t] * 3]); return [...out].sort((a, b) => a - b); }, mid = (id, a, b) => { const q = xs(id).filter(x => x > a && x < b); return (q[0] + q.at(-1)) / 2; };
  assert.ok(Math.abs(nearest(mid('lounge/posts', 123, 126)).off) < .02); assert.ok(Math.abs(mid('lounge/posts', 129, 132) - 130.3) < .02);
  assert.ok(Math.abs(nearest(mid('smoke/columns', 70, 73)).off) < .02);
  // H1546 and H1547 show two beams over the aisle, soffit 3.34, and at the after posts a panel of plaster instead of a third. The cases are .416 broad there.
  const got = cuts('lounge/beams', 'a-lounge', 4.17, 3.38, .5).map(([a, b]) => (a + b) / 2).filter(x => x > 116 && x < 132); assert.equal(got.length, 2, got.join(' ')); assert.equal(names(got.slice(0, 1)), '13A'); assert.ok(Math.abs(nearest(got[0]).off) < .02); assert.ok(Math.abs(got[1] - 130.3) < .02);
});

test('lamps of the entrance halls hang in the bays, not in a beam', () => {
  const halls = ['grand-entrance', 'a-entrance', 'b-first-entrance', 'a-after-entrance'].map(roomOf), P = s.placed.filter(p => p.kind === 'prop/bead-bowl' && halls.some(r => inside(r.ring, p.p[0], p.p[1]) &&Math.abs(p.p[2] - r.floor(p.p[0]) - r.height) < .15));
  const dome = p => Math.abs(p[1]) < 3 && (p[0] > 157.5 && p[0] < 158 || p[0] > 164.7); // in the plain corners round it; H1577, H1578 and LoC 10900 put the two by the clock wall at x 164.75, with no beam showing there
  assert.ok(P.length > 90, P.length + ' bowls'); for (const {p} of P) assert.ok(dome(p) || Math.abs(Math.abs(nearest(p[0]).off) - .457) < .02, `a bowl ${nearest(p[0]).off.toFixed(2)} from a frame at ${p.map(v => v.toFixed(2))}`);
  assert.equal(P.filter(({p}) => p[2] > halls[0].floor(160) + 2).length, 29, 'as many in the boat-deck hall as the sale list of 1935 counts');
});

test('no room counts its own beams', () => {
  const root = new URL('../fresh/ship/', import.meta.url), bad = [];
  for (const f of readdirSync(root, {recursive: true}).filter(f => /^(rooms|trades).(baths|second|restaurant|lounge|dining|first|lower|crew|passage)[a-z-]*\.mjs$/.test(f))) readFileSync(new URL(f.replaceAll('\\', '/'), root), 'utf8').split('\n').forEach((l, i) => {
    const code = l.replace(/\/\/.*/, ''); if (/for \(let x = [^;]*;[^;]*; x \+= \.9\d*\)[^;]*\bbeam\(/.test(code) || /\bFRAME = \.9/.test(code) || /\/ 1\.35\)/.test(code) && /beam/.test(code)) bad.push(`${f}:${i + 1}`); });
  assert.deepEqual(bad, [], 'take the stations from steel.mjs');
});
