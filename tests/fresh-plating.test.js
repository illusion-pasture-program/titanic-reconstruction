// The hull's plates: what is drawn is the list of plates, hole for hole, and nothing else.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shellNet, PAINT, colour, head, SWEEPS} from '../fresh/ship/hull.mjs';
import {butts, clear, foot, stations, strapped, tall, OUTER, ROWS, STEPS} from '../fresh/ship/plating.mjs';
import {plates, plateAt, edges, faceAt, draw, strakes} from '../fresh/ship/structure/plates.mjs';
import {rivets, straps, corners, outline, STRAP, ALONG, ACROSS, DOME} from '../fresh/ship/structure/rivets.mjs';
import {whiteHeads} from '../fresh/ship/structure/white-side.mjs';
import {lightOf} from '../fresh/ship/structure/lights.mjs';
import {AFT, THICK, LAP} from '../fresh/ship/structure/sizes.mjs';
import {both, paintLine, paintStations} from '../fresh/ship/front.mjs';
import {middlesFor} from '../fresh/ship/port-frames.mjs';
import {faults, lights} from '../fresh/crew/tools/ports-clear.mjs';
import {batten} from '../fresh/ship/fair.mjs';
import {half, outward} from '../fresh/ship/sheets.mjs';
import {plan, deckZ, D_SIDE, SIDE_EFG} from '../fresh/ship/plan.mjs';
import {MATERIALS, materialIndex} from '../fresh/ship/materials.mjs';
import {meanOf} from '../fresh/ship/palette/store.mjs';
import {Ship} from '../fresh/ship/core.mjs';

const T = JSON.parse(readFileSync(new URL('../fresh/crew/runs/shell.json', import.meta.url), 'utf8')), xs = shellNet.xs;
let made; const ship = () => {
  if (made) return made; const s = made = new Ship(); s.part({id: 'hull', name: 'Hull', parent: 'ship', material: 'black', evidence: 'test', status: 'measured'});
  s.part({id: 'hull/plates', name: 'Plates', parent: 'hull', material: 'black', evidence: 'test', status: 'measured'}, () => both(s, (g, side) => { for (const {mat} of PAINT) draw(g, side, mat, PAINT, xs); }));
  rivets(s, {colour, foul: 10.75, xs}); return s;
};
const P3 = (s, i) => [s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]], N3 = (s, i) => [s.nrm[i * 3], s.nrm[i * 3 + 1], s.nrm[i * 3 + 2]];
const pointsOf = (s, id) => { const k = s.parts.findIndex(p => p.id === id), out = []; for (let i = 0; i < s.vpart.length; i++) if (s.vpart[i] === k) out.push(P3(s, i)); return out; };
const trisOf = (s, id) => { const k = s.parts.findIndex(p => p.id === id), out = []; for (let i = 0; i < s.idx.length; i += 3) if (s.vpart[s.idx[i]] === k) out.push([s.idx[i], s.idx[i + 1], s.idx[i + 2]]); return out; };
// Looks straight across the ship at a place [x, z] and gives the outermost |y| drawn there.
let bins; const across = (x, z, side) => {
  const s = ship();
  if (!bins) { bins = new Map(); for (const t of trisOf(s, 'hull/plates')) { const q = t.map(i => P3(s, i)), X = q.map(p => p[0]), k = Math.sign(q[0][1]); for (let b = Math.floor(Math.min(...X)); b <= Math.max(...X); b++) { const key = b + '/' + k; if (!bins.has(key)) bins.set(key, []); bins.get(key).push(q); } } }
  let most = null;
  for (const [a, b, c] of bins.get(Math.floor(x) + '/' + side) ?? []) {
    const d = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]); if (Math.abs(d) < 1e-7) continue;
    const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / d, v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / d;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) most = Math.max(most ?? 0, Math.abs(a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1])));
  }
  return most;
};
const within = (ring, x, z) => { let odd = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > z) !== (ring[j][1] > z) && x < (ring[j][0] - ring[i][0]) * (z - ring[i][1]) / (ring[j][1] - ring[i][1]) + ring[i][0]) odd = !odd; return odd; };

test('every butt read in a photograph is the end of a plate, on its own side', () => {
  const read = T.butts.filter(b => b.status === 'photograph' && b.strake >= 'M' && b.x > AFT + 1 && b.x < 257), L = plates();
  // Each goes to the frame it was read beside: half of them by less than the error of the
  // reading, none by a frame space, and only where a light stands is it not the nearest.
  const near = b => L.find(p => p.strake === b.strake && (p.side > 0) === (b.side === 'port') && p.aft.moved !== undefined && Math.abs(p.aft.x - p.aft.moved - b.x) < 1e-6);
  assert.ok(read.length > 75); assert.deepEqual(read.filter(b => !near(b)).map(b => `${b.strake} ${b.side} ${b.x}`), []);
  const by = read.map(b => Math.abs(near(b).aft.moved)).sort((a, b) => a - b); assert.ok(by[by.length >> 1] < .14 && by.at(-1) < .9 && by.length, `${by[by.length >> 1]}, ${by.at(-1)}`);
  for (const b of read.filter(b => Math.abs(near(b).aft.moved) > .46)) { const p = near(b), [lo, hi] = edges(b.strake, p.aft.x).seen; assert.ok(L.some(q => q.side === p.side && q.strake === p.strake && q.holes.some(h => Math.abs(h.x - b.x) < 1.6 && h.z + h.h > lo && h.z - h.h < hi)), `${b.strake} ${b.side} ${b.x} went far and no light is the reason`); }
  const P = pointsOf(ship(), 'hull/plates'); for (const b of read) assert.ok(P.some(p => Math.abs(p[0] - near(b).aft.x) < .02 && (p[1] > 0) === (b.side === 'port')), `not drawn: ${b.strake} ${b.x}`);
});

test('plates follow each other without a gap, and none is a stub or longer than was rolled', () => {
  for (const side of [-1, 1]) for (const k of strakes()) {
    const L = plates().filter(p => p.side === side && p.strake === k); assert.equal(L[0].aft.x, AFT); assert.ok(L.at(-1).fore.stem);
    for (let i = 1; i < L.length; i++) assert.equal(L[i].aft.x, L[i - 1].fore.x);
    for (const p of L) { const l = p.fore.x - p.aft.x; assert.ok(l < 13.6, `${p.id} is ${l}`); /* two readings may lie close: they are not ours to move */ assert.ok(l > 3.3 || p.status === 'photograph' || p.aft.status === 'photograph' && p.fore.stem, `${p.id} is ${l}`); if (!p.fore.stem) assert.ok(Math.abs(p.x[1] - p.fore.x - (strapped(p.fore) || p.fore.turned ? 0 : p.fore.lap)) < 1e-9); if (p.aft.turned) assert.ok(Math.abs(p.aft.x - p.aft.lap - p.x[0]) < 1e-9); }
  }
});

test('the side as drawn is the list: steel wherever a plate is, open wherever one is cut', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; let steel = 0, open = 0, stray = 0;
  for (let i = 0; i < 9000; i++) {
    const side = rnd() < .5 ? -1 : 1, x = 9 + rnd() * 243, lo = foot('M', x), z = lo + .02 + rnd() * (head(x) - lo - .04), p = plateAt(x, z, side), y = across(x, z, side); assert.ok(p, `no plate at ${x} ${z}`);
    const hole = p.holes.find(h => within(h.ring, x, z)), rim = p.holes.some(h => Math.abs(x - h.x) < h.w + .06 && Math.abs(z - h.z) < h.h + .06);
    if (hole) { if (within(hole.ring.map(([a, b]) => [hole.x + (a - hole.x) * .8, hole.z + (b - hole.z) * .8]), x, z)) { assert.equal(y, null, `${hole.id} is not open`); open++; } continue; }
    if (rim) continue; assert.ok(y !== null, `daylight at ${x.toFixed(2)}, ${z.toFixed(2)}, ${p.id}`); steel++;
    // A finger from an edge the step itself may lie either side of the line.
    const [a, b] = edges(p.strake, x).seen; if (z - a < .04 || b - z < .04 || Math.abs(x - p.aft.x) < .02 || Math.abs(x - p.fore.x) < .02) continue;
    // `half` at the height the outward normal starts from, as the plate is laid.
    const n = outward(x, z), want = half(x, z) + faceAt(x, z, side) / Math.max(.3, -n[1]); const off = Math.abs(y - want) * -n[1]; if (off > .012) stray++; assert.ok(off < .04, `${p.id} lies ${(y - want).toFixed(3)} off at ${x.toFixed(2)}, ${z.toFixed(2)}`);
  }
  // Flat faces across the sharp turn of the lines at the forecastle's edge stray most.
  assert.ok(steel > 7000 && open > 20 && stray < steel * .005, `${steel} ${open} ${stray}`);
});

test('every opening is cut in a plate, and none runs across a seam', () => {
  for (const q of [...plan.ports.filter(p => p.x > AFT + .3).map(p => ({...p, side: Math.sign(p.y), h: p.b ?? p.w}))]) {
    const p = plateAt(q.x, q.z, q.side); assert.ok(p?.holes.some(h => h.id === q.id), q.id);
    const [a, b] = edges(p.strake, q.x).seen; assert.ok(q.z - q.h / 2 > a && q.z + q.h / 2 < b, `${q.id} runs across a seam`);
  }
  for (const d of plan.gangways.doors) assert.ok(plateAt(d.x, d.z, d.side).holes.some(h => h.id === d.id), d.id);
});

test('faces turn outward and normals are of unit length', () => {
  const s = ship(); let wrong = 0, all = 0;
  for (const id of ['hull/plates', 'hull/rivets']) for (const t of trisOf(s, id)) {
    const [a, b, c] = t.map(i => P3(s, i)), u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = N3(s, t[0]); if (Math.hypot(...n) < 1e-6) continue;
    all++; if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) wrong++;
  }
  assert.ok(wrong < all * .001, `${wrong} of ${all}`); for (let i = 0; i < s.vpart.length; i++) assert.ok(Math.abs(Math.hypot(...N3(s, i)) - 1) < .02);
});

test('heads and straps lie on the plates, neither sunk in nor clear of them', () => {
  // Where the corner of X climbs over the foot of Y (st0406, shell-side#17) there is air under it, as
  // much as the two plates it climbs: that strip, at most .3 high, is measured by itself.
  const climb = {[-1]: corners(-1), [1]: corners(1)}, onCorner = ([x, y, z]) => climb[Math.sign(y)].some(c => x > c.a - .01 && x < c.b + .03 && z > foot('Y', x) - c.drop - .01 && z < foot('Y', x) + .01);
  const s = ship(); let sunk = 0, all = 0;
  for (const t of trisOf(s, 'hull/rivets')) { { const q = t.map(i => P3(s, i)), m = [0, 1, 2].map(k => (q[0][k] + q[1][k] + q[2][k]) / 3); if (onCorner(m)) { const y = across(m[0], m[2], Math.sign(m[1])); assert.ok(y === null || Math.abs(m[1]) - y < 2 * THICK + .012, `corner clear by ${Math.abs(m[1]) - y}`); continue; } } const q = t.map(i => P3(s, i)), m = [0, 1, 2].map(k => (q[0][k] + q[1][k] + q[2][k]) / 3), y = across(m[0], m[2], Math.sign(m[1])); if (Math.abs(N3(s, t[0])[1]) < .5 /* the thickness of a strap */ || y === null || Math.max(...q.map(p => p[0])) - Math.min(...q.map(p => p[0])) < .01 /* the step at a butt */) continue; all++; const d = Math.abs(m[1]) - y; if (d < .0005) sunk++; assert.ok(d < .04, `clear by ${d.toFixed(3)} at ${m[0].toFixed(2)}, ${m[2].toFixed(2)} on ${Math.sign(m[1])}`); }
  assert.ok(sunk < all * .005, `${sunk} of ${all} sunk in`);
  // Under a strap the butt itself is not seen: the strap lies over it.
  const R = pointsOf(s, 'hull/rivets'); for (const side of [-1, 1]) for (const b of straps(side)) for (const e of [-STRAP.half, STRAP.half]) assert.ok(R.some(p => Math.abs(p[0] - b.x - e) < .02 && Math.sign(p[1]) === side), `no strap over ${b.x}`);
  // st0406: straps end at 156.46, 163.67 and 169.25 on her starboard side.
  const E = straps(-1).flatMap(b => [b.x - STRAP.half, b.x + STRAP.half]); for (const x of [156.46, 163.67, 169.25]) assert.ok(E.some(e => Math.abs(e - x) < .2), `no strap ends at ${x}: ${E.map(e => e.toFixed(2))}`);
});

test('an outer plate stands a thickness before its neighbours, and its after end rides over the last', () => {
  for (const x of [60, 150, 210]) for (const k of 'PRTV') { const m = foot(k, x) + tall(k, x) / 2, below = foot(k, x) - .2, p = plateAt(x, m, -1), at = p.aft.x + LAP + 1.5; assert.ok(Math.abs(faceAt(at, foot(k, at) + .5, -1) - p.thick) < 1e-9); assert.ok(faceAt(x, below, -1) <= THICK + 1e-9);
    const last = plates().find(q => q.side === -1 && q.strake === k && q.fore.x === p.aft.x); assert.ok(Math.abs(faceAt(p.aft.x + .1, foot(k, p.aft.x) + .5, -1) - p.thick - last.thick) < 1e-9); }
  // 1 in amidships and thinner to the ends, in whole twentieths.
  for (const p of plates()) { assert.ok(Number.isInteger(p.t20) && p.t20 >= 12 && p.t20 <= 20); if (p.x[0] > 82 && p.x[1] < 193) assert.ok(Math.abs(p.thick - THICK) < 1e-9); }
});

test('long lines of the hull are fair: no bend at one frame, no straight piece to the next', () => {
  const bend = (f, x) => (f(x + 3) - 2 * f(x) + f(x - 3)) / 9, lines = {paint: [paintLine, paintStations, .031]};
  for (const k of OUTER) if (k < 'X') lines[k] = [x => foot(k, x), stations(k), .14]; // X and Y: the next test
  for (const [k, [f, S, e]] of Object.entries(lines)) {
    const a = Math.min(...S.map(s => s[0])) + 4, b = Math.max(...S.map(s => s[0])) - 4; let last = null;
    // Round the counter, abaft x 6, five photographs (ROUND in plan.mjs) show the paint line rise
    // less and less toward the end: a bend of .003 at most. It passes into the hollow of the side
    // by x 10, no quicker than .0004 a metre. Forward of that the rule is as before.
    for (let x = a; x <= b; x += 1) { const c = bend(f, x), paint = k === 'paint'; assert.ok(c > (paint && x < 6 ? -3e-3 : -2e-4), `${k} bends down at ${x}`); if (last !== null) assert.ok(Math.abs(c - last) < (paint && x < 10 ? 4e-4 : 1.5e-4), `${k} turns sharply at ${x.toFixed(1)}`); last = c; }
    for (const [x, z] of S) assert.ok(Math.abs(f(x) - z) <= Math.max(.161, 2 * e), `${k} leaves its reading at ${x}`);
  }
});

// The owner, 23 December: "draw an arc connecting the top row of heavy rivets and look at its
// distance from the decks". Heights over deck C as shell-levels.py read them in the photographs,
// each photograph corrected by its own known lights (runs/shell-rows.json).
const READ = JSON.parse(readFileSync(new URL('../fresh/crew/runs/shell-rows.json', import.meta.url), 'utf8')).rows;
const rowsOf = (strake, x) => ALONG.filter(([k, , , [a, b]]) => k === strake && x > a && x < b).flatMap(([, n, at]) => Array.from({length: n}, (_, i) => at(x) + (i + .5) * ACROSS - deckZ('C', x))).sort((a, b) => a - b);
test('every heavy row stands from deck C where the photographs have it', () => {
  // What all rows of a photograph are off by at one place is its camera, at most .1. What is
  // left is the distance of the rows from each other, which no camera spoils: within .06,
  // and .08 in the two of Olympic, whose paint and upper landing stand .03 to .05 higher.
  // Olympic has four rows at the foot of Y where Titanic has five, so her edge there is no measure.
  const by = {'band, lowest row': x => rowsOf('Y', x).at(-4), 'band, top row': x => rowsOf('Y', x).at(-1), 'foot of Y, top row': x => { const L = rowsOf('Y', x).filter(z => z < 0); return L.at(-1); }, 'foot of Y, edge': x => foot('Y', x) - deckZ('C', x), 'foot of Y forward of 59, edge': x => foot('Y', x) - deckZ('C', x), 'foot of X, edge': x => foot('X', x) - deckZ('C', x), 'foot of X, third row': x => rowsOf('X', x).at(-1), 'pair at C, upper': x => rowsOf('Y', x).filter(z => z > 0 && z < .4).at(-1), 'pair at C, lower': x => rowsOf('Y', x).filter(z => z > 0 && z < .4)[0]};
  const off = [], seen = new Set(), at = new Map(), middle = L => { const S = [...L].sort((a, b) => a - b), m = S.length >> 1; return S.length % 2 ? S[m] : (S[m - 1] + S[m]) / 2; };
  // The foot of X: H1502 is Olympic, and st0406 was read through a camera since corrected, whose heights
  // came up to 5 in 100 wrong. Titanic by st0406 with its new camera (shell-side#22): z at three places.
  const old = (row, photo) => row.startsWith('foot of X') && ['H1502', 'st0406'].includes(photo);
  for (const [x, z] of [[167.5, 17.91], [173, 17.94], [176, 17.98]]) assert.ok(Math.abs(foot('X', x) - z) < .06, `foot of X at ${x}: ${foot('X', x)}`);
  for (const {row, photo, ship, stations: S} of READ) if (by[row] && !old(row, photo) && !(ship === 'Olympic' && row === 'foot of Y, edge')) S.forEach(([x], i) => {
    if (STEPS.some(s => Math.abs(s - x) < .6)) return; const h = middle(S.slice(Math.max(0, i - 1), i + 2).filter(s => Math.abs(s[0] - x) < 2.1).map(s => s[1])), k = photo + ' ' + x; // a row runs straight past its neighbours
    if (!at.has(k)) at.set(k, []); at.get(k).push([row, by[row](x) - h]); seen.add(Math.round(x / 10));
  });
  for (const [k, L] of at) { const c = middle(L.map(l => l[1])); if (!(Math.abs(c) <= .1)) off.push(`${k}: all by ${c.toFixed(3)}`); for (const [row, d] of L) if (!(Math.abs(d - c) <= (k.startsWith('H150') ? .08 : .06))) off.push(`${k} ${row}: ${(d - c).toFixed(3)} beside ${c.toFixed(3)}`); }
  assert.ok(seen.size >= 8 && at.size > 40, `${seen.size} places along the ship, ${at.size} stations`); assert.deepEqual(off, []);
});

test('no row has a bend that deck C has not, but at the named ends of the band', () => {
  const bend = (f, x) => (f(x + 3) - 2 * f(x) + f(x - 3)) / 9, C = x => deckZ('C', x); let n = 0;
  for (const [k, , at, [a, b]] of ALONG) for (let x = a + 3.2; x < b - 3.2; x += .5) { if (STEPS.some(s => Math.abs(s - x) < 3.8)) continue; n++; assert.ok(Math.abs(bend(at, x) - bend(C, x)) < 1.2e-3, `a row on ${k} bends at ${x.toFixed(1)}: ${(bend(at, x) - bend(C, x)).toFixed(5)}`); }
  assert.ok(n > 900, `${n}`);
  // It does tell: one plate set .05 off its row over 6 m is a bend.
  const dent = x => C(x) + .05 * Math.max(0, 1 - Math.abs(x - 100) / 3); assert.ok(Math.abs(bend(dent, 100) - bend(C, 100)) > 1.2e-3);
  for (const s of ROWS.steps) assert.ok(s.evidence.length > 20 && s.status);
});

// D_SIDE in plan.mjs: read on her port side, one by one.
test('side lights of D stand where the photographs have them, and starboard says it is taken over', () => {
  const D = k => plan.ports.filter(p => p.d === 'D' && p.side === k).sort((a, b) => a.x - b.x || a.z - b.z), P = D(1), S = D(-1);
  for (const x of [...D_SIDE.aft, ...D_SIDE.mid, ...D_SIDE.pairs, ...D_SIDE.forward]) assert.equal(P.filter(p => Math.abs(p.x - x) < .02).length, D_SIDE.pairs.includes(x) ? 2 : 1, `D at ${x}`);
  assert.ok(P.filter(p => p.x > 89.5 && p.x < 97.5).length === 8, 'H1569 shows four pairs from 90 to 98'); assert.ok(S.filter(p => p.x < 112).every(p => p.status === 'inferred'));
  for (const [x, h] of [[7.88, -.85], [25.41, -1.14], [41.61, -1.28], [58.06, -1.39], [208.03, -1.42], [230.96, -1.23], [244.03, -.88]]) { const p = P.find(p => Math.abs(p.x - x) < .02); assert.ok(Math.abs(p.z - deckZ('C', p.x) - h) < .04, `D at ${x}: ${(p.z - deckZ('C', p.x)).toFixed(3)}`); }
});

test("the ship's side is fair too: no kink from one frame to the next", () => {
  for (const z of [6, 8, 10, 12, 14, 16, 18, 20]) for (let x = 24; x < 228; x++) { const c = u => (half(u + 2, z) - 2 * half(u, z) + half(u - 2, z)) / 4; assert.ok(Math.abs(c(x + 2) - c(x)) < .008, `kink at ${x}, ${z}: ${Math.abs(c(x + 2) - c(x)).toFixed(4)}`); }
});

test('a batten passes a straight line and a parabola unchanged, and smooths a wrong reading', () => {
  const X = Array.from({length: 20}, (_, i) => i * 12), bow = x => 20 + 1e-4 * (x - 110) ** 2, clean = batten(X.map(x => [x, bow(x), .05]));
  for (let x = 5; x < 225; x += 7) assert.ok(Math.abs(clean(x) - bow(x)) < .06);
  const off = batten(X.map((x, i) => [x, bow(x) + (i === 9 ? .1 : 0), .08])); assert.ok(Math.abs(off(108) - bow(108)) < .06);
});

test('no plate stands over the edge of the hull, and each set of rows ends where it was read', () => {
  // The bulwark plate of B stands on the house, not on the hull: 'the white plating' below looks after it.
  const s = ship(), white = s.parts.findIndex(p => p.id === 'hull/white-plates'); for (let i = 0; i < s.pos.length; i += 3) if (s.vpart[i / 3] !== white && s.pos[i] > 2 && s.pos[i] < 255) assert.ok(s.pos[i + 2] < Math.max(...[-.01, 0, .01].map(d => head(s.pos[i] + d))) + .005 /* the head is plumb where a sweep begins */, `over the edge at ${s.pos[i].toFixed(2)}`);
  const R = pointsOf(s, 'hull/rivets').filter(p => p[1] > 0), first = (a, b) => Math.min(...R.filter(([x, , z]) => x < 100 && z > a(x) && z < b(x)).map(p => p[0]));
  const near = (v, at) => assert.ok(Math.abs(v - at) < .1, `${v} is not ${at}`);
  near(first(x => foot('Y', x), x => foot('Y', x) + 2), ROWS.ends.Y.x[0]); near(first(x => foot('X', x), x => foot('Y', x) - .02), ROWS.ends.X.x[0]); near(first(x => foot('V', x), x => foot('X', x) - .02), ROWS.ends.W.x[0]);
});

// What is outermost at a place, with every plate, head and strap drawn: [its material, its corner].
let hung; const outermost = (x, z, side) => {
  const s = ship(); if (!hung) { hung = new Map(); for (const id of ['hull/plates', 'hull/rivets']) for (const t of trisOf(s, id)) { const q = t.map(i => P3(s, i)), X = q.map(p => p[0]); for (let b = Math.floor(Math.min(...X)); b <= Math.max(...X); b++) { const k = b + '/' + Math.sign(q[0][1]); if (!hung.has(k)) hung.set(k, []); hung.get(k).push([q, t[0]]); } } }
  let most = -1, best = null; for (const [[a, b, c], i] of hung.get(Math.floor(x) + '/' + side) ?? []) { const d = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]); if (Math.abs(d) < 1e-7) continue; const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / d, v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / d; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const y = Math.abs(a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1])); if (y > most) { most = y; best = i; } }
  return best;
};
// No photograph of Titanic or Olympic shows the yellow line that ran here: PAINT in hull.mjs.
test('white meets black at once along the whole ship, and the top row of heads stands in the black', () => {
  assert.ok(!PAINT.some(p => p.mat === 'gold')); for (let x = 62; x < 204; x += 1) { const [, , low] = ALONG.find(a => a[0] === 'Y' && a[3][0] <= x && a[3][1] >= x && a[1] === 4), top = low(x) + 3.5 * ACROSS; assert.ok(top < colour(x) - .008 && colour(x) - top < .08, `${x}: the top row at ${top.toFixed(3)}, the paint at ${colour(x).toFixed(3)}`); }
  const s = ship(), names = Object.keys(MATERIALS), name = i => i === null ? 'nothing' : names.find(k => materialIndex(k) === s.vmat[i]), off = []; let n = 0;
  for (const side of [-1, 1]) for (let x = AFT + 1.13; x < 254; x += .37) for (const [d, want] of [[-.09, 'black'], [-.05, 'black'], [-.02, 'black'], [.01, 'white'], [.05, 'white']]) {
    const z = colour(x) + d; if (z > head(x) - .01 /* above that the bulwark, not a plate */ ||plateAt(x, z, side)?.holes.some(h => Math.abs(h.x - x) < h.w + .02 && Math.abs(h.z - z) < h.h + .02)) continue;
    n++; let got = name(outermost(x, z, side)); if (got === 'hullGap') got = 'black'; /* the shade beside a butt of the black strake */ if (!got.toLowerCase().includes(want)) off.push(`${side} ${x.toFixed(2)} ${d}: ${got}`);
  }
  assert.ok(n > 6000, `${n}`); assert.deepEqual(off, []);
});

// Tilted outward by 30 degrees, the edges of straps and plates mirrored the sun and stood white.
test('the edge of a plate or a strap faces along the side, not outward', () => {
  const s = ship(); let n = 0;
  for (const id of ['hull/plates', 'hull/rivets']) for (const t of trisOf(s, id)) {
    const [a, b, c] = t.map(i => P3(s, i)), m = (a[0] + b[0] + c[0]) / 3, z = (a[2] + b[2] + c[2]) / 3; if (m < 40 || m > 215 || z < 14) continue;
    const o = outward(m, z), N = N3(s, t[0]), side = Math.sign(a[1]), out = N[0] * o[0] - N[1] * o[1] * side + N[2] * o[2];
    if (Math.abs(out) > .97) continue; if (plateAt(m, z, side)?.holes.some(h => Math.abs(h.x - m) < h.w + .02 && Math.abs(h.z - z) < h.h + .02)) continue; /* a rim runs level inboard */ n++; assert.ok(Math.abs(out) < .15 /* the fault was .5 */, `${id} at ${m.toFixed(2)}, ${z.toFixed(2)}: ${out.toFixed(2)} outward`);
  }
  assert.ok(n > 2000, `${n}`);
});

test('beyond the band Z lies over Y, within it Y stands before Z', () => {
  for (const side of [-1, 1]) for (const [x, e] of [[25, 1], [31, 1], [219, 1], [230, 1], [33, -1], [100, -1], [150, -1], [217, -1]]) {
    const t = edges('Y', x).seen[1], d = faceAt(x, t + .02, side) - faceAt(x, t - .02, side); assert.ok(d * e > .015, `at ${x}: Z stands ${d.toFixed(3)} before Y`);
  }
});

// #2287: st0406 and H1501 against H1559. The rows stood on the wrong side of the edge.
test('rows of a butt lie within its lap: abaft the edge amidships in X, forward of it aft', () => {
  const s = ship(), R = trisOf(s, 'hull/rivets').map(t => t.map(i => P3(s, i))), L = plates().filter(p => p.strake === 'X' && !p.aft.cut && p.aft.x > 41 && p.aft.x < 200 && p.aft.status === 'photograph');
  assert.ok(L.some(p => p.aft.turned) && L.some(p => !p.aft.turned));
  for (const p of L) {
    const x = p.aft.x, z = foot('X', x) + .75, on = d => R.some(t => { const X = t.map(q => q[0]), Z = t.map(q => q[2]); return Math.sign(t[0][1]) === p.side && Math.min(...X) <= x + d && Math.max(...X) >= x + d && Math.min(...Z) <= z && Math.max(...Z) >= z; });
    // Three places over the breadth of the lap: a single row at a frame covers one at most.
    // Where a side light stands in the lap its heads are left out (150.64, a known conflict).
    const free = e => !p.holes.concat(plates()[plates().indexOf(p) - 1].holes).some(h => Math.abs(h.x - x - e * .35) < h.w + .35 && Math.abs(h.z - z) < h.h + .15); if (!free(p.aft.turned ? -1 : 1)) continue;
    const six = e => [.15, .33, .55].every(d => on(e * d)); assert.equal(six(-1), p.aft.turned, `${p.id} abaft`); assert.equal(six(1), !p.aft.turned, `${p.id} forward`);
    const e = p.aft.turned ? 1 : -1; assert.ok(faceAt(x - e * .1, z, p.side) > faceAt(x + e * .1, z, p.side) + .015, `${p.id}: the outer plate is on the wrong side`);
  }
});

test('no head hangs over a side light', () => {
  const s = ship(), H = [-1, 1].map(side => [...new Map(plates().filter(p => p.side === side).flatMap(p => p.holes).filter(h => !/hawse|mooring/.test(h.id)).map(h => [h.id, h])).values()]);
  for (const t of trisOf(s, 'hull/rivets')) { const q = t.map(i => P3(s, i)), x = (q[0][0] + q[1][0] + q[2][0]) / 3, z = (q[0][2] + q[1][2] + q[2][2]) / 3; for (const h of H[q[0][1] > 0 ? 1 : 0]) if (((x - h.x) / h.w) ** 2 + ((z - h.z) / h.h) ** 2 < .9) assert.fail(`${h.id}: heads at ${x.toFixed(2)}, ${z.toFixed(2)}`); }
});

test('no row of heads runs across a gangway door', () => {
  const R = pointsOf(ship(), 'hull/rivets');
  for (const d of plan.gangways.doors) for (const [x, y, z] of R) if (Math.sign(y) === d.side && Math.abs(x - d.x) < d.w / 2 && Math.abs(z - d.z) < d.h / 2) assert.fail(`a point inside ${d.id} at x ${x.toFixed(2)}`);
  assert.deepEqual(clear(10, 20, 1, () => [0, .1]), [[10, 20]]); assert.ok(butts('port').length > 300);
});

// Note 28: a repeating picture of plates stood for the real ones.
test('every strake meets the next one, from the counter to the stem, without a jump', () => {
  // Forward of the last reading of Y, X fell short of it by .85, and a square stood open in the bow.
  const K = strakes();
  for (let x = AFT + .05; x < 259.7; x += .05) for (let i = 0; i < K.length; i++) {
    const [lo, hi] = edges(K[i], x).seen; if (i) assert.ok(lo - edges(K[i - 1], x).seen[1] < .003, `${K[i - 1]} and ${K[i]} stand apart at x ${x.toFixed(2)}`);
    const next = edges(K[i], x + .05).seen; assert.ok(Math.abs(next[0] - lo) < .06, `foot of ${K[i]} jumps at ${x.toFixed(2)}`); if (K[i] !== 'Z') assert.ok(Math.abs(next[1] - hi) < .06, `top of ${K[i]} jumps at ${x.toFixed(2)}`);
  }
});

// The owner, 23 December: "I don't see a single place where a porthole interrupts a riveted section".
test('no side light breaks a row of rivets: none stands on a frame, a butt or a seam', () => {
  for (const side of [-1, 1]) { assert.ok(lights(side).size > 500); assert.deepEqual(faults(side).map(f => `${f.id} ${f.kind} ${f.at}`), []); }
  // The order of a row is kept and no two take one space, also when they stand close.
  assert.deepEqual(middlesFor([10.1, 10.2, 10.3], [9.5, 10.5, 11.5, 12.5]), [9.5, 10.5, 11.5]);
});

test('no edge of a plate is drawn across an opening', () => {
  // Outer plates end within the gangway doors of D, and their edges ran over the leaf.
  const s = ship(), doors = plan.gangways.doors.filter(d => d.d === 'D' && d.panes), pts = trisOf(s, 'hull/plates').map(t => t.map(i => P3(s, i)));
  assert.ok(doors.length >= 2);
  // The lap at the foot of X crosses both doors of a side: neither it nor its shade may be there.
  for (const d of doors) for (const t of [-.4, -.2, 0, .2, .4]) for (const e of [.01, -.012]) { const x = d.x + t * d.w, z = foot('X', x) + e; assert.equal(across(x, z, d.side), null, `${d.id}: the lap runs over the door at ${x.toFixed(2)}`); }
  for (const d of doors) for (const q of pts) if (Math.sign(q[0][1]) === d.side) { const c = [0, 2].map(k => (q[0][k] + q[1][k] + q[2][k]) / 3); assert.ok(Math.abs(c[0] - d.x) > d.w / 2 - .15 || Math.abs(c[1] - d.z) > d.h / 2 - .15, `${d.id}: plate at ${c.map(v => v.toFixed(2))}`); }
});

test('doors and large lights of D stand where st0406 has them', () => {
  // Read from the photograph laid flat on the side: tops and feet of the doors, middles of the lights.
  for (const side of [-1, 1]) {
    for (const [end, lo, hi] of [['aft', 17.28, 19.23], ['fore', 17.32, 19.28]]) { const d = plan.gangways.doors.find(q => q.d === 'D' && q.panes && q.side === side && q.id.endsWith(end)); assert.ok(Math.abs(d.z - d.h / 2 - lo) < .03 && Math.abs(d.z + d.h / 2 - hi) < .03, `${d.id}: ${d.z - d.h / 2} to ${d.z + d.h / 2}`); }
    // The first two by its new camera (shell-side#21); st0139, the other side, has the run .11 to .12 under the
    // 18.72, 18.80 and 18.87 of the old one (shell-port#5), and the third follows that.
    for (const [x, z] of [[173.32, 18.60], [175.18, 18.67], [177.04, 18.75]]) { const p = plan.ports.filter(q => q.d === 'D' && q.kind === 'oval' && q.side === side).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; assert.ok(Math.abs(p.x - x) < .15 && Math.abs(p.z - z) < .03, `${side}: ${p.x}, ${p.z}`); }
  }
});

test('each side has its own lights of E, F and G, as its own photographs give them, and neither is the other mirrored', () => {
  for (const d of 'EFG') {
    const [port, star] = [['port', 1], ['starboard', -1]].map(([name, side]) => {
      const R = SIDE_EFG.rows[name][d], L = plan.ports.filter(p => p.side === side && p.id?.startsWith(d + '-'));
      assert.equal(L.length, R.length, `${name} ${d}`);
      for (const r of R) assert.ok(L.some(p => Math.abs(p.x - r.x) < .02), `${name} ${d}: no light at ${r.x}`);
      return R;
    });
    if (d !== 'G') assert.notDeepEqual(port.map(r => r.x), star.map(r => r.x), `${d} to port is the mirror of starboard`);
  }
});

test('the plating falls to a well in one fair hollow sweep, with no long step from column to column', () => {
  for (const S of SWEEPS) {
    for (const x of S) assert.ok(xs.some(v => Math.abs(v - x) < 1e-9), `no column at ${x}`);
    // The last sweep still climbs with `low` of front.mjs (board #2496), so it is held to less.
    const most = S === SWEEPS.at(-1) ? .45 : .25;
    for (let i = 1; i < S.length; i++) assert.ok(Math.abs(head(S[i]) - head(S[i - 1])) < most, `drop of ${Math.abs(head(S[i]) - head(S[i - 1])).toFixed(2)} at ${S[i].toFixed(2)}`);
  }
});

test('the lower edge of a black plate is dark and throws a line on the plate below', () => {
  const s = ship(), dark = materialIndex('hullGap'), P = []; for (let i = 0; i < s.vpart.length; i++) if (s.parts[s.vpart[i]].id === 'hull/plates' && s.vmat[i] === dark) P.push(P3(s, i));
  for (const k of ['R', 'T', 'V']) for (const x of [60, 120, 180, 235]) assert.ok(P.some(p => Math.abs(p[0] - x) < 4 && p[2] < foot(k, p[0]) - .015 && p[2] > foot(k, p[0]) - .035), `${k} at ${x}`);
});

// st0113 and st0395, Titanic: under the knuckle of the counter the laps nearly go out, the butts stay.
test('the shade under a lap grows narrow where the plate faces down to the sea', () => {
  const s = ship(), dark = materialIndex('hullGap'), wide = {}; for (let i = 0; i < s.idx.length; i += 3) {
    const v = [0, 1, 2].map(k => s.idx[i + k]); if (v.some(q => s.vmat[q] !== dark) || s.parts[s.vpart[v[0]]].id !== 'hull/plates') continue;
    const p = v.map(q => P3(s, q)), [xs, zs] = [0, 2].map(k => p.map(q => q[k])), X = (Math.min(...xs) + Math.max(...xs)) / 2, tall = Math.abs((xs[1] - xs[0]) * (zs[2] - zs[0]) - (xs[2] - xs[0]) * (zs[1] - zs[0])) / Math.max(...[0, 1, 2].map(j => Math.hypot(xs[j] - xs[(j + 1) % 3], zs[j] - zs[(j + 1) % 3]))) /* across the strip: a lap may slope */, k = ['R', 'T', 'V'].find(k => zs.every(z => Math.abs(z - foot(k, X)) < .05)); if (!k) continue;
    // Off the plate's own face by .003: the strip, not the thickness of the edge.
    const off = p.map(q => Math.abs(q[1]) - half(q[0], q[2])); if (Math.max(...off) - Math.min(...off) > .005) continue;
    const at = X > 12 && X < 17 ? 'under' : X > 100 && X < 140 ? 'upright' : ''; if (at && Math.max(...xs) - Math.min(...xs) > .2) (wide[at] ??= []).push(tall);
  }
  const mean = L => L.reduce((a, b) => a + b, 0) / L.length; assert.ok(wide.under?.length > 5 && wide.upright?.length > 5, 'both are drawn'); assert.ok(mean(wide.under) < .75 * mean(wide.upright), `${mean(wide.under).toFixed(3)} against ${mean(wide.upright).toFixed(3)}`);
});

// st0061, sharp and at rest: a third as much black at a butt as at a lap. Both had the lap's strip.
test('the shade beside a butt is narrower than the shade under a lap', () => {
  const s = ship(), dark = materialIndex('hullGap'); let n = 0, most = 0; for (let i = 0; i < s.idx.length; i += 3) {
    const v = [0, 1, 2].map(k => s.idx[i + k]); if (v.some(q => s.vmat[q] !== dark) || s.parts[s.vpart[v[0]]].id !== 'hull/plates') continue;
    const p = v.map(q => P3(s, q)), [w, h] = [0, 2].map(k => Math.max(...p.map(q => q[k])) - Math.min(...p.map(q => q[k]))), x = p[0][0]; if (x < 100 || x > 200 || h < .2 || w > .1 || w < .004) continue; // amidships the ends stand upright
    n++; most = Math.max(most, w);
  }
  assert.ok(n > 50 && most < .016, `${n} pieces, the broadest ${most.toFixed(4)}`);
});

test('the black paint carries no picture of plates', () => assert.notEqual(MATERIALS.black.tex, 'plates'));

// The strips were left on the old matt paint when the plates went to the store, and lay
// on the band as dark bars. How they look: node fresh/crew/look/strips.mjs.
test('a strip of rivets wears the paint of the plate under it', () => {
  const pairs = {rivetsBlack: 'black', rivetsWhite: 'white', rivetsSteel: 'steelWhite', rivetsSecond: 'secondWhite', rivetsMatt: 'store/matt-white'};
  for (const [k, m] of Object.entries(MATERIALS)) if (m.tex === 'rivets') assert.ok(pairs[k], `${k}: name the paint of its plate here`);
  for (const [k, on] of Object.entries(pairs)) {
    const a = MATERIALS[k], b = MATERIALS[on], light = m => m.tint.map((v, i) => v * meanOf(m.tex)[i]);
    for (const p of ['rough', 'coat', 'wear', 'store']) assert.equal(a[p], b[p], `${k} and ${on}: ${p}`);
    light(a).forEach((v, i) => assert.ok(Math.abs(v / light(b)[i] - 1) < .01, `${k} and ${on}: colour`));
  }
});

// st0391 and st0406, Titanic: white plates over the band, with laps, butts and small heads.
test('the white plating: its heads lie on it, in the white and clear of every light', () => {
  const {across} = ROWS.white.head;
  for (const side of [-1, 1]) { const H = plan.ports.filter(p => p.y * side > 0).map(p => ({...lightOf(p), x: p.x, z: p.z})); for (const {x, z, on} of whiteHeads(side, colour)) { if (on === 'B') { assert.ok(x < 194.93 + .1 && z > deckZ('B', x) && z < deckZ('B', x) + ROWS.white.bulwark.top); continue; }
    assert.ok(z > colour(x) && z < head(x) + .02, `head at ${x.toFixed(2)}, ${z.toFixed(2)}, white from ${colour(x).toFixed(2)} to ${head(x).toFixed(2)}`); assert.ok(H.every(p => p.d ? Math.hypot(p.x - x, p.z - z) > (p.d + across) / 2 : Math.abs(p.x - x) > (p.w + across) / 2 || Math.abs(p.z - z) > (p.h + across) / 2), `head in a light at ${x.toFixed(2)}, ${z.toFixed(2)}`); } }
  const s = ship(); for (const p of pointsOf(s, 'hull/white-plates')) { const [x, y, z] = p; if (z > deckZ('B', x) - .3) continue; const d = Math.abs(y) - half(x, z) - faceAt(x, z, Math.sign(y)); assert.ok(d > -.006 && d < .03, `${d.toFixed(3)} off the plate at ${x.toFixed(2)}, ${z.toFixed(2)}`); }
});

test('the page, the sheet and the caps hold a rivet head to be of one size', () => {
  const read = f => readFileSync(new URL('../fresh/' + f, import.meta.url), 'utf8'), page = read('app/scene.wgsl'), sheet = read('textures/shell.py');
  const high = +page.match(/const HEAD = ([.\d]+)/)[1]; assert.equal(high, +sheet.match(/head, ([.\d]+) \/ \(ROWS/)[1]); assert.equal(high, DOME.high);
  assert.equal(+sheet.match(/across = ([.\d]+) \/ PITCH/)[1], DOME.across);
  assert.ok(Math.abs(+page.match(/const CAP = ([.\d]+)/)[1] - DOME.ball) < 1e-5, 'the page sinks a cap by the radius of its ball');
});

// A drawn head shrank to a sliver at the angles one sees her side from, and her rivets vanished
// (st0406, st0391: every one a round dark dot). So on each drawn head stands a cap.
test('a cap stands on every drawn head, and nowhere else', () => {
  const s = ship(), part = s.byId.get('hull/rivet-heads'), I = s.idx.slice(part.from, part.to), points = [...new Set(I)], near = new Map(), key = p => p.map(v => Math.floor(v / .06)).join();
  assert.ok(points.length % 17 === 0 && points.length / 17 > 45000, `${points.length / 17} caps`);
  const mids = []; for (let i = 0; i < points.length; i += 17) { const at = [0, 1, 2].map(k => { let q = 0; for (let j = 0; j < 17; j++) q += s.pos[points[i] * 3 + j * 3 + k] - s.nrm[points[i] * 3 + j * 3 + k] * DOME.ball; return q / 17; }); mids.push(at); }
  // The page finds the middle of the ball from any one point; all 17 must agree on it.
  for (let i = 0; i < points.length; i += 17 * 211) for (let j = 0; j < 17; j++) { const v = points[i] + j, m = mids[i / 17]; assert.ok(Math.hypot(...m.map((c, k) => s.pos[v * 3 + k] - s.nrm[v * 3 + k] * DOME.ball - c)) < 1e-4); assert.ok(s.uv[v * 2] > 2048, 'not marked as a cap'); }
  for (const m of mids) { const k = key(m); if (!near.has(k)) near.set(k, []); near.get(k).push(m); }
  const about = m => { const [a, b, c] = m.map(v => Math.floor(v / .06)), L = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let n = -1; n < 2; n++) L.push(...near.get([a + i, b + j, c + n].join()) ?? []); return L; };
  for (let i = 0; i < mids.length; i += 13) assert.ok(about(mids[i]).filter(q => q !== mids[i]).every(q => Math.hypot(...q.map((v, k) => v - mids[i][k])) > DOME.across), `two caps in one place at ${mids[i].map(v => v.toFixed(2))}`);
  // None hangs in a side light.
  const H = [-1, 1].map(side => [...new Map(plates().filter(p => p.side === side).flatMap(p => p.holes).map(h => [h.id, h])).values()]);
  for (const m of mids) for (const h of H[m[1] > 0 ? 1 : 0]) if (Math.abs(m[0] - h.x) < h.w && Math.abs(m[2] - h.z) < h.h) assert.ok(((m[0] - h.x) / h.w) ** 2 + ((m[2] - h.z) / h.h) ** 2 > .9, `${h.id}: a cap in the hole`);
});
