// Whoever looks up in a plain room or passage sees the steel of the ship, or in the first class its
// cases: fresh/ship/bare-steel.mjs and trades/ceilings.mjs. On 24 December 1,632 of 1,870 rooms had
// a smooth slab instead (crew/tools/overhead-count.mjs). What is still wrong stands in lists here
// that may only grow shorter.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble, MODULES} from '../fresh/ship/modules.mjs';
import {claimed} from '../fresh/ship/claims.mjs';
import {plan, rooms, roomOf, inside, deckZ, headAt} from '../fresh/ship/plan.mjs';
import {over} from '../fresh/ship/overhead.mjs';
import {facing, nearest} from '../fresh/ship/steel.mjs';
import {above} from '../fresh/ship/plan.mjs';
import {panels, said, showsAt, ours, placeOver, beamsOver, girdersOver} from '../fresh/ship/bare-steel.mjs';
import {AT_ODDS} from '../fresh/ship/trades/ceilings.mjs';
import {FACE} from '../fresh/ship/frieze.mjs';
import {finishedAt} from '../fresh/ship/finished.mjs';
import {corniced} from '../fresh/ship/cabins.mjs';

// Known and not mended. A stall as wide as the beam over it has no bay for its lamp. In the lower
// orlop the cargo is stowed up to the deck.
const LAMPS = ['D d3-p-stall3 14.88 7.05', 'D d3-s-stall3 14.88 -7.05', 'E e-Men-port-4 214.95 8.38', 'E e-Women-starboard-4 214.95 -8.40'], DOORS = [], THINGS = [], CLEAR = [], LOW = [], PILLARS = 57;

// Rooms of the makers that are not drawn here are theirs all the same.
for (const load of Object.values(MODULES)) for (const id of (await load()).rooms ?? []) claimed.add(id);
const s = new Ship(); await assemble(s, {only: ['front', 'hull', 'cabins', 'ceilings', 'first', 'lower', 'furniture', 'passage']});
const DECKS = ['lowerOrlop', 'orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A'], parts = s.parts.filter(p => p.id.startsWith('ceilings/')), f2 = v => v.toFixed(2);
// The level triangles of what the trade drew, [x, y from, y to, z], in cells of half a metre along the ship.
const cells = new Map(); for (const p of parts) { const d = p.id.split('/')[1]; for (let i = p.from; i < p.to; i += 3) { const V = [0, 1, 2].map(j => s.idx[i + j] * 3), Z = V.map(o => s.pos[o + 2]), Y = V.map(o => s.pos[o + 1]); if (s.nrm[V[0] + 2] > -.9 || Math.max(...Z) - Math.min(...Z) > .004) continue; const x = V.reduce((t, o) => t + s.pos[o] / 3, 0), k = d + '/' + Math.floor(x * 2); if (!cells.has(k)) cells.set(k, []); cells.get(k).push([x, Math.min(...Y), Math.max(...Y), Z[0]]); } }
// How much of the line from y0 to y1 they cover at x and that height.
const drawn = (d, x, y0, y1, z) => { const L = []; for (let c = Math.floor((x - .16) * 2); c <= Math.floor((x + .16) * 2); c++) for (const q of cells.get(d + '/' + c) ?? []) if (Math.abs(q[0] - x) < .16 && Math.abs(q[3] - z) < .004 && q[2] > y0 && q[1] < y1) L.push([Math.max(y0, q[1]), Math.min(y1, q[2])]); let to = y0, n = 0; for (const [a, b] of L.sort((p, q) => p[0] - q[0])) if (b > to) { n += b - Math.max(a, to); to = b; } return n; };
const mine = rooms.filter(r => DECKS.includes(r.d) && r.id !== 'officers' && ours(r.d, roomOf(r.id), ...roomOf(r.id).mid)).map(r => roomOf(r.id));
const only = (got, known, what) => { const fresh = got.filter(g => !known.includes(g)), gone = known.filter(k => !got.includes(k)); assert.deepEqual(fresh, [], what); assert.deepEqual(gone, [], 'mended: take it out of the list'); };

test('every room that owes beams has them, on the lines and at the height of the one list', () => {
  const bad = new Set(); let n = 0, seen = 0;
  for (const R of mine) { const shows = said(R.id)?.type ?? 'bare'; if (shows === 'flat') continue; let any = false;
    for (const b of over(R.d, R.box[0], R.box[2]).beams) {
      // Its own look at the room, apart from bare-steel.mjs: the longest chord under the flange.
      const x = b.x + facing(b.x, above(R.d)) * .045; let from = null, best = [0, 0];
      for (let y = Math.max(b.y0, R.box[1]); y <= Math.min(b.y1, R.box[3]) + .02; y += .02) { const i = inside(R.ring, x, y) && placeOver(R.d, x, y) === R; if (i) from ??= y; if (from !== null && y - from > best[1] - best[0]) best = [from, y]; if (!i) from = null; }
      if (best[1] - best[0] < .5) continue; n++; any = true;
      if (drawn(R.d, b.x, ...best, b.foot - (shows === 'cased' ? .02 : 0)) < best[1] - best[0] - .3) bad.add(`${R.id} ${nearest(b.x).name}`);
    } if (any) seen++; }
  assert.ok(seen > 1200, `${seen} rooms, ${n} lengths of beam`); only([...bad], [], 'a beam of the list is not to be seen');
});

test('nothing is drawn that is not on a line of the list', () => {
  for (const d of DECKS) for (const b of beamsOver(d)) { assert.ok(Math.abs(nearest(b.x).off) < .03, `${d} ${f2(b.x)}`); const o = over(d, b.x - .01, b.x + .01).beams.filter(q => q.id === b.id); assert.equal(o.length, 1); assert.ok(b.y0 >= o[0].y0 - 1e-6 && b.y1 <= o[0].y1 + 1e-6, b.id); }
});

// Light is kept at the corners. On 26 December the cases over the passages of D were black: from wall to wall one
// triangle, both its ends behind the coving. So every case over a passage has a corner out in the open on either side.
test('no cased beam over a passage has all its corners behind the coving', () => {
  const COVE = Math.max(...FACE.map(([o]) => o)), P = new Map(), bad = []; let n = 0;
  for (const p of parts) if (/\/cased-/.test(p.id)) { const d = p.id.split('/')[1]; for (let i = p.from; i < p.to; i++) { const o = s.idx[i] * 3, k = d + '/' + Math.floor(s.pos[o] * 2); if (!P.has(k)) P.set(k, []); P.get(k).push([s.pos[o], s.pos[o + 1], s.pos[o + 2]]); } }
  for (const d of DECKS) for (const b of beamsOver(d)) { const m = (b.y0 + b.y1) / 2; if (b.shows !== 'cased' || b.R || !corniced(null, d, b.x) || !finishedAt(d, b.x, m) || !ours(d, b.R, b.x + b.k * .045, m) || b.y1 - b.y0 < 2 * COVE + .15 || b.ends.some(Boolean)) continue; n++;
    const near = [-1, 0, 1].flatMap(i => P.get(d + '/' + (Math.floor(b.x * 2) + i)) ?? []).filter(([x, y, z]) => Math.abs(x - b.x - b.k * .0445) < .12 && y > b.y0 + COVE && y < b.y1 - COVE && z < b.top - .1);
    if (!near.some(v => v[1] < b.y0 + COVE + .1) || !near.some(v => v[1] > b.y1 - COVE - .1)) bad.push(`${d} ${f2(b.x)} ${f2(m)}`); }
  assert.ok(n > 100, `${n} cases over passages`); assert.deepEqual(bad, []);
});

test('where a passage has no coving, the panels between its cased beams reach the walls', () => {
  const P = new Map(), bad = []; let n = 0;
  for (const p of parts) if (/\/cased-/.test(p.id)) { const d = p.id.split('/')[1]; for (let i = p.from; i < p.to; i++) { const o = s.idx[i] * 3; if (s.nrm[o + 2] > -.99) continue; const k = d + '/' + Math.floor(s.pos[o] * 2); if (!P.has(k)) P.set(k, []); P.get(k).push([s.pos[o], s.pos[o + 1]]); } }
  for (const d of DECKS) for (const f of panels(d)) { const m = (f.a + f.b) / 2, [lo, hi] = f.at[0]; if (f.shows !== 'cased' || f.R || corniced(null, d, m) || f.free || Math.abs(f.at[1][0] - lo) > .01 || Math.abs(f.at[1][1] - hi) > .01 || f.b - f.a < .5 || hi - lo < .7 || !finishedAt(d, m, (lo + hi) / 2) || !ours(d, f.R, m, (lo + hi) / 2)) continue; n++;
    const Y = []; for (let c = Math.floor(f.a * 2); c <= Math.floor(f.b * 2); c++) for (const [x, y] of P.get(d + '/' + c) ?? []) if (x > f.a + (f.beams[0] ? .08 : -.001) && x < f.b - (f.beams[1] ? .08 : -.001) /* between the case and the edge of the panel, or up to an open side */ && y > lo - .01 && y < hi + .01) Y.push(y); if (!Y.length || Math.min(...Y) > lo + .09 || Math.max(...Y) < hi - .09) bad.push(`${d} ${f2(m)} ${f2(lo)}`); }
  assert.ok(n > 20, `${n} panels`); assert.deepEqual(bad, []);
});

test('lamps hang in the bays, clear of beam and girder', () => {
  const bad = []; let n = 0;
  for (const {p} of s.placed.filter(p => p.kind === 'cabins/lamp')) { const d = DECKS.find(d => p[2] > deckZ(d, p[0]) + 1.6 && p[2] < deckZ(d, p[0]) + 3.6 && over(d, p[0] - 1, p[0] + 1).beams.length); if (!d) continue; const R = placeOver(d, p[0], p[1]); if (!ours(d, R, p[0], p[1])) continue; n++;
    if (over(d, p[0] - .2, p[0] + .2).beams.some(b => { const k = facing(b.x, above(d)), a = Math.min(-.075, k * .089), c = Math.max(.075, k * .089); return p[1] > b.y0 && p[1] < b.y1 && p[0] > b.x + a - .08 && p[0] < b.x + c + .08; }) || over(d, p[0] - .1, p[0] + .1).girders.some(g => Math.abs(p[1] - g.y) < .21)) bad.push(`${d} ${R?.id ?? 'passage'} ${f2(p[0])} ${f2(p[1])}`); }
  assert.ok(n > 1500, `${n} lamps`); only(bad.sort(), LAMPS, 'a lamp stands in a beam');
});

test('where the outline of an open room only steps, its ceiling goes on without a slot', () => {
  // Every meeting of two fields of one place on every deck, away from a beam. It was asked at one place, the hall of C at x 158.902,
  // until the ceiling there was cut at the mouths of the passages and the two became one field (note 180).
  // By the part of each corner, for what finer.mjs cuts round the lamps lies outside the ranges of the parts.
  const flat = new Map(); for (let i = 0; i < s.idx.length; i += 3) { const p = s.parts[s.vpart[s.idx[i]]]; if (!p?.id.startsWith('ceilings/')) continue; const T = [0, 1, 2].map(j => { const o = s.idx[i + j] * 3; return [s.pos[o], s.pos[o + 1], s.pos[o + 2]]; }), X = T.map(t => t[0]), Z = T.map(t => t[2]); if (s.nrm[s.idx[i] * 3 + 2] > -.99 || Math.max(...Z) - Math.min(...Z) > .06) continue; const d = p.id.split('/')[1]; for (let k = Math.floor(Math.min(...X) * 2); k <= Math.floor(Math.max(...X) * 2); k++) (flat.get(d + '/' + k) ?? flat.set(d + '/' + k, []).get(d + '/' + k)).push(T); }
  // The boxed trunk of a lined passage hangs up to .3 lower and hides what is over it.
  const covered = (d, x, y, z, low = .06) => (flat.get(d + '/' + Math.floor(x * 2)) ?? []).some(T => { if (T[0][2] > z + .06 || T[0][2] < z - low) return false; const S = [0, 1, 2].map(i => { const [a, b] = [T[i], T[(i + 1) % 3]]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); }); return S.every(v => v > -1e-5) || S.every(v => v < 1e-5); });
  // Its own look at the plan, apart from bare-steel.mjs: no wall within .20 of the point.
  const clear = (d, x, y) => plan.houses[d].walls.every(({p, q}) => { const e = [q[0] - p[0], q[1] - p[1]], l = e[0] ** 2 + e[1] ** 2, t = l ? Math.max(0, Math.min(1, ((x - p[0]) * e[0] + (y - p[1]) * e[1]) / l)) : 0; return Math.hypot(x - p[0] - e[0] * t, y - p[1] - e[1] * t) > .2; });
  const shut = [], slots = [], decks = new Set(); let n = 0;
  for (const d of DECKS) { const F = panels(d); for (const f of F) for (const o of F) { if (o === f || o.R !== f.R || o.shows !== f.shows || Math.abs(f.b - o.a) > .003 || f.beams[1] || [f, o].some(q => !ours(d, q.R, (q.a + q.b) / 2, (q.at[0][0] + q.at[0][1]) / 2))) continue;
    const lo = Math.max(f.at[1][0], o.at[0][0]) + .3, hi = Math.min(f.at[1][1], o.at[0][1]) - .3, Y = Array.from({length: Math.max(0, Math.floor((hi - lo) / .1) + 1)}, (_, i) => lo + i * .1); if (!Y.length || !Y.every(y => clear(d, f.b, y))) continue; n++; decks.add(d);
    const where = `${d} ${f.R?.id ?? 'passage'} ${f2(f.b)} ${f2(lo)}`; if (!f.open[1] || !o.open[0]) shut.push(where);
    // Points close on either side of the meeting: not where a beam or its case hides them, nor past an outline that runs aslant.
    const edge = (q, x, s) => q.at[0][s] + (q.at[1][s] - q.at[0][s]) * (x - q.a) / (q.b - q.a), looked = (q, x, y) => x > q.a + (q.beams[0] ? .15 : 0) && x < q.b - (q.beams[1] ? .15 : 0) && y > edge(q, x, 0) + .25 && y < edge(q, x, 1) - .25;
    const bare = Y.flatMap(y => [[f, -.03], [f, -.008], [o, .008], [o, .03]].filter(([q, u]) => looked(q, f.b + u, y) && !covered(d, f.b + u, y, headAt(d, f.b + u) - (q.shows === 'bare' ? .003 : q.drop), q.shows === 'flat' ? .3 : .06)).map(([, u]) => f2(y) + ' ' + u)); if (bare.length) slots.push(`${where}: ${bare.length} points, ${bare[0]}`); } }
  assert.ok(n > 40 && decks.size > 3, `${n} meetings on ${[...decks]}`); assert.deepEqual(shut, [], 'taken for closed by a wall'); assert.deepEqual(slots, [], 'a slot in the ceiling');
});

test('no beam or girder comes down into a doorway', () => {
  const bad = [];
  for (const d of DECKS) for (const w of plan.houses[d]?.walls ?? []) { const l = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]), e = [(w.q[0] - w.p[0]) / l, (w.q[1] - w.p[1]) / l];
    if (w.opening?.type === 'door') { const o = w.opening, x = (w.p[0] + w.q[0]) / 2, y = (w.p[1] + w.q[1]) / 2, z = deckZ(d, x) + (o.sill ?? 0) + (o.height ?? 2.02), hx = Math.abs(e[0]) * l / 2, hy = Math.abs(e[1]) * l / 2;
      for (const b of beamsOver(d)) if (b.foot < z && b.x > x - hx - .1 && b.x < x + hx + .1 && b.y0 < y + hy && b.y1 > y - hy) bad.push(`${d} ${f2(x)} ${f2(y)} beam`);
      for (const g of girdersOver(d)) if (g.foot(x) < z && Math.abs(g.y - y) < hy + .13 && g.x0 < x + hx + .1 && g.x1 > x - hx - .1) bad.push(`${d} ${f2(x)} ${f2(y)} girder`); } }
  only([...new Set(bad)].sort(), DOORS, 'steel in a doorway');
});

test('no berth or other thing of a room stands up into its beams', () => {
  const bad = new Map();
  for (const q of s.placed) { const k = s.kinds.byId.get('kind/' + q.kind); if (!k || /lamp|pipe|rivet|^plate\/heads|door|window|light|bulb|rod|curtain|hook|knee|lug|bracket/.test(q.kind)) continue; const top = q.p[2] + k.hi[2] * q.scale[2], // The deck it stands on is the nearest one under it: a cabin on G stands less than 2.4 over the orlop.
      d = DECKS.filter(d => q.p[2] > deckZ(d, q.p[0]) - .1 && q.p[2] < deckZ(d, q.p[0]) + 2.4).sort((a, b) => deckZ(b, q.p[0]) - deckZ(a, q.p[0]))[0]; if (!d || !over(d, q.p[0] - 1, q.p[0] + 1).beams.length) continue;
    const R = placeOver(d, q.p[0], q.p[1]); if (!R || !ours(d, R, q.p[0], q.p[1])) continue; const c = Math.cos(q.turn), n = Math.sin(q.turn), P = [[k.lo[0], k.lo[1]], [k.hi[0], k.lo[1]], [k.hi[0], k.hi[1]], [k.lo[0], k.hi[1]]].map(([a, b]) => [q.p[0] + (a * c - b * n) * q.scale[0], q.p[1] + (a * n + b * c) * q.scale[1]]), X = P.map(p => p[0]), Y = P.map(p => p[1]), case_ = showsAt(d, R, q.p[0], q.p[1]) === 'cased' ? .02 : 0;
    if (over(d, Math.min(...X) - .06, Math.max(...X) + .06).beams.some(b => b.foot - case_ < top - .003 && b.y0 < Math.max(...Y) && b.y1 > Math.min(...Y))) bad.set(R.id + ' ' + q.kind, 1); }
  only([...bad.keys()].sort(), THINGS, 'a thing stands in a beam');
});

test('clear height under the beams: as the table of ceilings has it, and nowhere too low to walk', () => {
  // The table was made before the floor of F was laid .46 lower between x 148 and 184: there its `model`, the height of the room, is old too.
  const bad = [], low = []; let n = 0, old = 0; for (const R of mine) { const t = said(R.id), B = beamsOver(R.d).filter(b => b.R === R); if (!B.length || (t?.type ?? 'bare') !== 'bare') continue; const h = Math.min(...B.map(b => b.foot - deckZ(R.d, b.x))); if (h < 2.03 && !/^orlop|^lower|^tank/i.test(R.d)) low.push(`${R.id} ${f2(h)}`);
    if (!t?.clear) continue; if (Math.abs(t.model - R.height) > .1) { old++; continue; } n++; if (Math.max(...B.map(b => b.foot - deckZ(R.d, b.x))) - t.clear < -.06 || h - t.clear > .06) bad.push(`${R.id} ${f2(h)} for ${t.clear}`); }
  assert.ok(n > 700, `${n} compared, ${old} of an older plan`); only(low, LOW, 'a beam too low to walk under'); only(bad, CLEAR, 'another height than in runs/ceilings.json');
});

test('where a pillar of the list has no room, it is written down', () => { assert.ok(AT_ODDS.length <= PILLARS, `${AT_ODDS.length} pillars stand in a berth, a door or a way; there were ${PILLARS}`); });
// The panels ended .22 before every wall of a finished passage, for the coving of cabins.mjs; along 12 m of wall on each side of A there is none (#3895).
test('where a wall has no coving the panels of a cased ceiling go on to it', () => { const near = {1: new Set(), [-1]: new Set()};
  for (const p of s.parts) if (/^ceilings\/A\/cased/.test(p.id)) for (let i = p.from; i < p.to; i++) { const v = s.idx[i] * 3, x = s.pos[v], y = s.pos[v + 1]; if (x > 179 && x < 190 && Math.abs(y) > 3 && Math.abs(y) < 3.14 && s.nrm[v + 2] < -.95) near[Math.sign(y)].add(Math.floor(x)); }
  for (const k of [1, -1]) assert.ok(near[k].size >= 9, `side ${k}: at ${[...near[k]]} only`);
});
// By the part of each corner: finer.mjs lays what it cuts smaller round the lamps at the end of
// the ship, outside the ranges of the parts. The brief hoped for 250,000; the lamps take two thirds.
// A million until 26 December. Then the light was cut finer and out to 1.6 m from each of 3,200 lamps, for its patch
// ended on corners that the owner saw (walk-2, notes 105, 148, 178): 1,743,827. The upper side of the bead under the
// cases, which nobody sees, went out: 1,602,770. Before that cutting it is about half a million. This is the count and 5
// per cent. Some 148,000 are cut for a lamp behind a wall; they stay, since light comes through a door as well.
test('cost: parts and triangles', () => { const mine = new Set(parts.map(p => s.parts.indexOf(p))); let n = 0; for (let i = 0; i < s.idx.length; i += 3) if (mine.has(s.vpart[s.idx[i]])) n++;
  assert.ok(parts.length <= 200, parts.length + ' parts'); assert.ok(n > 500000, `only ${n} triangles counted`); assert.ok(n < 1683000, n + ' triangles'); });

