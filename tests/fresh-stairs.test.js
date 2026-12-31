// The forward grand staircase: its steps, the way through it, and faults that
// were found in it once.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship, MATERIALS as ALL} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {readFileSync, existsSync, statSync} from 'node:fs';
import {Solid} from '../fresh/app/solid.ts';
import {Walker} from '../fresh/app/walker.ts';
import {plan, deckZ, ENTRANCE, roomOf, inside, LIFT_LOBBY, DOME} from '../fresh/ship/plan.mjs';
import {besideWalls} from '../fresh/ship/upper.mjs';
import {sheet} from '../fresh/ship/sheets.mjs';
import {readings} from '../fresh/ship/readings.mjs';
import {clearPanel} from '../fresh/ship/section.mjs';
import {MATERIALS} from '../fresh/ship/palette/stairs.mjs';
import {along, between} from '../fresh/ship/props/_bend.mjs';
import drawStairs from '../fresh/ship/rooms/stairs.mjs';
import {bayOf, AFTER_IRON} from '../fresh/ship/rooms/stairs-dome.mjs';
import {BEAMS, beam, beamed, mirrored, taken, raised, whichDrop, POSTS, PEDESTAL, SUNK, COVER, CASE, DOORS} from '../fresh/ship/rooms/stairs-parts.mjs';
import {S, CLOCK, CLOCK_PIECE, PED, TILE, BOAT_POSTS, bandLine, treadAt, upTreadAt, sideLine, railY, DECK_DOOR} from '../fresh/ship/rooms/stairs.mjs';
import {panelOf, meeting, upright, STRING, SLOPE, LEVEL, ARC} from '../fresh/ship/rooms/stairs-iron.mjs';
import {DOOR, down} from '../fresh/ship/rooms/stairs-lobby.mjs';

const ship = new Ship(); await assemble(ship, {only: ['hull', 'cabins', 'front', 'upper', 'stairs']});
const near = (a, b, e, what) => assert.ok(Math.abs(a - b) <= e, `${what}: ${a.toFixed(3)}, expected ${b.toFixed(3)}`);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const point = v => [ship.pos[v * 3], ship.pos[v * 3 + 1], ship.pos[v * 3 + 2]];
const tri = (a, b, c, id, leaf) => ({a, u: sub(b, a), v: sub(c, a), id, leaf, lo: a.map((v, k) => Math.min(v, b[k], c[k]) - 1e-4), hi: a.map((v, k) => Math.max(v, b[k], c[k]) + 1e-4)});
// Triangles near the staircase, once.
const here = []; for (let t = 0; t < ship.idx.length; t += 3) { const [a, b, c] = [0, 1, 2].map(k => point(ship.idx[t + k])), x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, z = (a[2] + b[2] + c[2]) / 3; if (x > 150 && x < 172 && Math.abs(y) < 14 && z > 9 && z < 34) here.push(tri(a, b, c, ship.parts[ship.vpart[ship.idx[t]]].id, ship.vleaf[ship.idx[t]])); }
// What a line meets first, up to `far`. Doors stand open.
function meets(o, d, far, among = here) {
  let best = null; const e = [0, 1, 2].map(k => o[k] + d[k] * far), [x0, y0, z0] = e.map((v, k) => Math.min(v, o[k])), [x1, y1, z1] = e.map((v, k) => Math.max(v, o[k]));
  for (const t of among) {
    // Most triangles lie nowhere near the line: their boxes say so at once.
    if (t.leaf || t.lo[0] > x1 || t.hi[0] < x0 || t.lo[1] > y1 || t.hi[1] < y0 || t.lo[2] > z1 || t.hi[2] < z0) continue; const h = cross(d, t.v), q = dot(t.u, h); if (Math.abs(q) < 1e-12) continue;
    const s = sub(o, t.a), u = dot(s, h) / q; if (u < 0 || u > 1) continue; const w = cross(s, t.u), v = dot(d, w) / q; if (v < 0 || u + v > 1) continue;
    const k = dot(t.v, w) / q; if (k > 1e-6 && k <= far && (!best || k < best.k)) best = {k, id: t.id};
  }
  return best;
}
const floorAt = (x, y, from) => { const m = meets([x, y, from], [0, 0, -1], 3); return m && {z: from - m.k, id: m.id}; };

test('every storey has one height of step', () => {
  for (const k of 'ABCDE') {
    const s = S[k], all = [s.bottom, ...s.zs, ...s.up.map(z => z)], rises = all.slice(1).map((z, i) => z - all[i]);
    assert.ok(Math.max(...rises) - Math.min(...rises) < .002, `${k}: steps of ${Math.min(...rises).toFixed(4)} to ${Math.max(...rises).toFixed(4)}`);
    assert.ok(rises[0] > .150 && rises[0] < .160, `${k}: ${rises[0].toFixed(4)}`);
  }
});

test('from A to the boat deck: 12 and 7 steps, 5.72 wide at the foot', () => {
  assert.equal(S.A.zs.length, 12); assert.equal(S.A.up.length, 7);
  let lo = 0, hi = 0; const p = ship.byId.get('stairs/fwd-A/treads');
  for (let t = p.from; t < p.to; t++) { const [, y, z] = point(ship.idx[t]); if (z < S.A.zs[0] + .01) { lo = Math.min(lo, y); hi = Math.max(hi, y); } }
  near(hi - lo, 5.72, .08, 'lowest step');
});

test('the hall on A stands 2.77 under its panels', () => {
  const m = meets([156.5, 1.2, deckZ('A', 156.5) + 1], [0, 0, 1], 3); near(m.k + 1, clearPanel('A', 'hall'), .03, 'A deck');
});

test('nobody looks through behind the lowest steps', () => {
  // From the flight below, at the height of the floor, toward the after end.
  for (const [k, d] of [['A', 'A'], ['B', 'B'], ['C', 'C'], ['D', 'D']]) for (const y of [-2, -1, .4, 1.2, 2]) {
    const x = S[k].side[0][0] + .42, m = meets([x + .3, y, deckZ(d, x) + .05], [-1, 0, 0], .6);
    assert.ok(m, `${d} at y ${y}: open behind the steps`);
  }
});

test('the floor runs in under the lowest step along its whole curve', () => {
  for (const k of 'AB') { const f = S[k].front[0]; for (const [x, y] of f) for (const o of [.015, .06]) { const m = floorAt(x - .028 - o, y * .98, deckZ(k, x) + .06); assert.ok(m && /Floor|stairs/.test(m.id) && Math.abs(m.z - deckZ(k, x)) < .03, `${k}: ${m ? m.id + ' at ' + m.z.toFixed(2) : 'nothing'} at ${x.toFixed(2)}, ${y.toFixed(2)}`); } }
});

test('tiles lie under the lowest step of the after stair on B along its whole bowed front', () => {
  // A slit of up to .1 was open there (H1576): the reception room ends its floor at an older line.
  const p = ship.byId.get('stairs/aft-B/well'), own = []; for (let t = p.from; t < p.to; t += 3) own.push(tri(...[0, 1, 2].map(i => point(ship.idx[t + i])), ship.idx[t]));
  const hole = plan.cuts.find(c => c.name === 'aftGrand' && c.deck === 'B').a;
  for (const [x, y] of S.aB.front[0]) for (const at of [hole + .003, x - .01]) if (at < x && at > hole) assert.ok(meets([at, y, S.aB.bottom + .1], [0, 0, -1], .15, own), `no floor at ${at.toFixed(2)}, ${y.toFixed(2)}`);
});

test('nothing stands up through the highest tread', () => {
  for (const k of 'ABCDE') { const s = S[k]; for (const y of [-.8, .5, 1]) { const m = floorAt(Math.min(...s.front.at(-1).map(p => p[0])) - .06, y, s.zs.at(-2) + .12); assert.ok(m && Math.abs(m.z - s.zs.at(-2)) < .01, `${k}: ${m?.id} at ${m?.z.toFixed(3)}, tread ${s.zs.at(-2).toFixed(3)}`); } }
});

test('the iron holds its medallions and is held by its frame', () => {
  const near = (p, line) => Math.min(...line.p.slice(1).map((b, i) => { const a = line.p[i], d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))); return Math.hypot(p[0] - a[0] - t * d[0], p[1] - a[1] - t * d[1]); }));
  for (const w of [.3, .9, 1.6, 2.4]) for (const h of [.5, .62]) {
    const b = panelOf(w, h), meet = (a, c) => a.p.some(p => near(p, c) < a.r + c.r + .004) || c.p.some(p => near(p, a) < a.r + c.r + .004), held = new Set(b.lines.slice(0, 3));
    for (let n = -1; n !== held.size;) { n = held.size; for (const l of b.lines) if (!held.has(l) && [...held].some(k => meet(l, k))) held.add(l); }
    for (const m of b.gilt.filter(t => t.k === 'medal')) assert.ok([...held].some(l => near([m.u - .055 * m.s, m.v], l) < .01), `medallion at ${m.u.toFixed(2)} in a panel ${w} by ${h} hangs in the air`);
  }
});

test('the domes stand apart from the ceilings', () => {
  for (const [dome, hall] of [['stairs/boat/dome/ring', 'stairs/boat'], ['stairs/aft/dome/ring', 'stairs/aft']]) {
    const p = ship.byId.get(dome); assert.ok(p, dome); assert.equal(p.parent, hall);
    for (let q = p; q; q = ship.byId.get(q.parent)) assert.ok(!/ceiling$/.test(q.id), `${dome} lies in ${q.id}`);
  }
});

test('the ring of the forward dome is that of Rau\'s plate', () => {
  // #2025: about 140 brackets .1527 apart, dentils .0345, round an oval 7.66 by 5.84.
  const near6 = ship.placed.filter(q => /dome-modillion|stairs\/modillion/.test(q.kind) && q.p[0] > 150), eggs = ship.placed.filter(q => /egg-and-dart/.test(q.kind) && q.p[0] > 150);
  assert.ok(near6.length >= 136 && near6.length <= 144, `${near6.length} brackets`); assert.ok(eggs.length > 270 && eggs.length < 300, `${eggs.length} eggs`);
  const xs = near6.map(q => q.p[0]), ys = near6.map(q => q.p[1]); near((Math.min(...xs) + Math.max(...xs)) / 2, DOME.x, .02, 'middle');
  near(Math.max(...xs) - Math.min(...xs), 2 * (DOME.rx + .054), .02, 'length'); near(Math.max(...ys) - Math.min(...ys), 2 * (DOME.ry + .054), .02, 'breadth');
  const gap = near6.map(q => Math.min(...near6.filter(o => o !== q).map(o => Math.hypot(o.p[0] - q.p[0], o.p[1] - q.p[1])))); assert.ok(Math.min(...gap) > .145 && Math.max(...gap) < .165, `${Math.min(...gap)} to ${Math.max(...gap)} apart`);
});

test('no deck or roof shows inside the rings of the two domes', () => {
  const aft = []; for (let t = 0; t < ship.idx.length; t += 3) { const p = [0, 1, 2].map(k => point(ship.idx[t + k])), x = (p[0][0] + p[1][0] + p[2][0]) / 3, y = (p[0][1] + p[1][1] + p[2][1]) / 3; if (x > 86 && x < 96 && Math.abs(y) < 5 && p[0][2] > 26 && p[0][2] < 32) aft.push(tri(...p, ship.parts.find(q => t >= q.from && t < q.to)?.id)); }
  for (const [x, rx, ry, z, list] of [[DOME.x, DOME.rx, DOME.ry, deckZ('boat', 161) + 2.0, here], [91.02, 2.60, 2.60, deckZ('A', 91) + 2.0, aft]]) for (const k of [.3, .85, .93, .98]) for (let i = 0; i < 24; i++) {
    const a = i / 24 * 2 * Math.PI + .03, at = [x + rx * k * Math.cos(a), ry * k * Math.sin(a)], m = meets([...at, z], [0, 0, 1], 3, list); assert.ok(m && /dome/.test(m.id), `${m?.id} over ${at.map(v => v.toFixed(2))}`);
  }
});

test('oak with pilasters stands round the lobbies before the lifts on A and B', () => {
  for (const d of ['A', 'B']) for (const e of [-1, 1]) for (const [x, up] of [[166.3, .1], [167.0, 1.2], [167.7, 1.2], [168.1, 2.2]]) {
    const o = [x, e * 4.2, deckZ(d, x) + up], m = meets(o, [0, e, 0], 2); assert.equal(m?.id, `stairs/lifts/${d}/lobby`, `${d} at ${x}, ${up} up`);
  }
  // The doors to the hall stay open.
  for (const d of ['A', 'B']) for (const e of [-1, 1]) for (const up of [.3, 1.7]) { const m = meets([167.2, e * 4.3, deckZ(d, 166) + up], [-1, 0, 0], 2.2); assert.ok(!m, `${m?.id} in the way on ${d}`); }
});

test('no deck closes the way of either mast, and the white skirting ends at the oak of the lift block', () => {
  const m = plan.poles.main, f = plan.poles.fore, decks = ship.parts.filter(p => /^deck\/|^front\/forecastle$/.test(p.id));
  for (const [p, o] of [[m, [0, 0]], [f, [0, 0]], [m, [.3, 0]], [f, [-.3, 0]], [m, [0, .3]], [f, [0, -.3]]]) {
    const list = []; for (const q of decks) for (let t = q.from; t < q.to; t += 3) { const [a, b, c] = [0, 1, 2].map(k => point(ship.idx[t + k])); if (Math.max(a[2], b[2], c[2]) > p.z0 + .05 && Math.min(a[0], b[0], c[0]) < p.base + 1 && Math.max(a[0], b[0], c[0]) > p.base - 4) list.push(tri(a, b, c, q.id)); }
    const hit = meets([p.base + o[0], o[1], p.z0 + .05], [-p.rake, 0, 1], 25, list); assert.ok(!hit, `${p.id}: ${hit?.id}`);
  }
  for (const k of ship.parts.filter(p => /^cabins\/A/.test(p.id))) for (let t = k.from; t < k.to; t++) { const [x, y, z] = point(ship.idx[t]); if (Math.abs(ship.nrm[ship.idx[t] * 3 + 1]) > .99 && Math.abs(Math.abs(y) - 3.071) < .002) continue; /* the wall of the block itself, .04 behind its oak: since 26 December it has a corner here, where another wall crosses it; a skirting would stand .018 before it */ assert.ok(!(x > 165.69 && x < 165.71 && Math.abs(y) > 3.0 && Math.abs(y) < 3.10 && z < deckZ('A', 165.7) + .2 && z > deckZ('A', 165.7) - .05), `${k.id} at ${x.toFixed(2)}, ${y.toFixed(2)}`); }
});

test('hatches keep clear of the walls that stand against them', () => {
  for (const h of plan.cargo.hatches.filter(h => h.upper)) { const c = besideWalls(h); assert.equal(c.short.length > 0, /No\. [456]/.test(h.name), h.name); assert.ok(h.a <= c.a && h.b >= c.b && h.lo <= c.lo && h.hi >= c.hi && c.b - c.a > h.b - h.a - .2, h.name); }
});

test('a passenger comes from the stair through the door to the working passage', () => {
  const x = (DOOR.a + DOOR.b) / 2;
  for (const up of [.3, 1, 1.75]) { const m = meets([x, 1, deckZ('E', x) + up], [0, 1, 0], 2.6); assert.ok(!m, `${m?.id} in the way at ${up} m`); }
  // Nowhere else through that wall.
  for (const u of [158.75, 160.3, 162, 164.5]) assert.ok(meets([u, 1.45, deckZ('E', u) + 1.2], [0, 1, 0], 2), `the wall is open at ${u}`);
  assert.ok([...ship.leaves].length > 0, 'doors have leaves');
});

test('the lobby on E opens to the first-class side', () => {
  for (const x of [159, 159.6, 160.2]) for (const up of [.3, 1.7]) { const m = meets([x, -2.4, deckZ('E', x) + up], [0, -1, 0], 4.2); assert.ok(!m, `${m?.id} in the way`); }
});

test('the stair goes on from E to F, with room for a head', () => {
  const path = []; const [x0, y0] = down.start, [x1, y1] = down.turn;
  for (let t = 0; t <= 1; t += .02) path.push([x0 - .3 + (x1 - x0 + .3) * t, y0]); for (let t = 0; t <= 1; t += .02) path.push([x1, y1 + (down.foot - .5 - y1) * t]);
  let z = deckZ('E', x0), low = 9;
  for (const [x, y] of path) {
    const f = floorAt(x, y, z + .5); assert.ok(f, `no floor at ${x.toFixed(2)}, ${y.toFixed(2)}`); assert.ok(z - f.z < .2 && f.z - z < .05, `a drop of ${(z - f.z).toFixed(2)} at ${x.toFixed(2)}, ${y.toFixed(2)}`); z = f.z;
    const m = meets([x, y, z + .1], [0, 0, 1], 2.5); if (m) low = Math.min(low, m.k + .1);
  }
  near(z, deckZ('F', x1), .06, 'the foot'); assert.ok(low > 1.93, `headroom ${low.toFixed(2)}`);
});

test('the fan room beside the stair to F stays shut', () => {
  for (const y of [-1.6, -.8, 0, .8, 1.3]) for (const up of [.6, 1.6]) assert.ok(meets([164.2, y, deckZ('F', 164.2) + up + 1.2], [-1, 0, 0], 1.2), `open to the after side at y ${y}`);
});

test('the clock wall fits under the roof of the entrance, and roof, walls and head follow one number', () => {
  // The clock piece stands 2.825 high from .27 over the landing; at 2.63 its arch went
  // through the ceiling. The edge of Titanic's own roof lies as high (st0139).
  const HOUSE = plan.houses.boat, piece = ship.placed.find(p => /clock-surround/.test(p.kind) && p.p[0] > 150); assert.ok(piece, 'no clock piece');
  assert.ok(CLOCK_PIECE >= 2.8, 'the piece was made smaller'); assert.ok(piece.p[2] + CLOCK_PIECE / 2 <= deckZ('boat', 165.4) + ENTRANCE, `the piece ends at ${piece.p[2] + CLOCK_PIECE / 2}`);
  const x = 157, up = meets([x, 5.5, deckZ('boat', x) + 1], [0, 0, 1], 4); near(1 + up.k, ENTRANCE, .16, `clear height under ${up.id}`);
  const roof = id => HOUSE.roofs.find(r => r.id === id); assert.equal(roof('grand-entrance').rise, ENTRANCE);
  for (const r of HOUSE.rooms) if (/^officers$|-officer$|captain|chart$/.test(r.id)) assert.equal(r.rise, 2.476, `${r.id} was raised too`);
});

test('the band on the floor is grey and runs a quarter metre before the lowest step', () => {
  // No black line: a share of the floor, for the floor itself is darker than when this said .1.
  // Under domes of frosted glass the old field of .205 stood at .43, .46, .72 and .89 of her
  // light beside the lit oak (stairs-rau, -aft, -rau-3, -starboard); at .126 it is .66, .58, 1.12, 1.38.
  const lum = id => MATERIALS[id].tint[1]; assert.ok(!MATERIALS.stairsBlack && lum('stairsFloorBand') > .5 * lum('stairsFloorPlain'), 'black line');
  assert.ok(lum('stairsFloorPlain') > .1, 'the floor itself is black');
  near(lum('stairsFloorBand') / lum('stairsFloorPlain'), .59, .03, 'band against field');   // .58 to .60 on the tones of LoC 10900 and H1597
  // Lowest tread over the floor beside it, on the negative tones: H1576 1.10 to
  // 1.25, H1575 1.31, Rau 1.32. An older test compared the second tread, and let
  // the treads be 2.4 times as light, a blank white (note 51).
  const r = lum(COVER) / lum('stairsFloorPlain'); assert.ok(r > .95 && r < 1.4, `treads ${r.toFixed(2)} times as light as the floor`);
  const mid = bandLine(S.A); near(S.A.foot - mid.find(([, y]) => y === 0)[0], .256, .002, 'before the step');
  // Its corner by the cameras of stairs-rau-3 (161.001, 3.015) and stairs-starboard (161.005,
  // 3.110). It was at 161.18, .06 from the foot of the pedestal, and could hardly be seen.
  const corner = mid.at(-3); near(corner[0], 161.003, .03, 'corner of the band'); near(corner[1], 3.06, .05, 'corner of the band, y');
});

test('the rail of a flight sweeps one way and has no corner (stairs-rau-2 27)', () => {
  // On A it turned 1.4 degrees to the cm and back again, for each step's end is a reading by itself.
  for (const [K, k] of Object.entries(S)) { if (k.straight) continue;
    const l = sideLine(k), way = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, far = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]) * 100;
    for (let i = 1; i < l.length - 1; i++) { const t = (way(l[i], l[i + 1]) - way(l[i - 1], l[i])) / ((far(l[i - 1], l[i]) + far(l[i], l[i + 1])) / 2); assert.ok(t > -.05 && t < .8, `${K}: turns ${t.toFixed(2)} degrees to the cm at ${l[i][0].toFixed(2)}`); }
  }
});

test('a flat piece bends to a line: ends meet, upright stays upright', () => {
  const W = 2, h = .565, kinds = () => { const s = new Ship(); s.kind('t/flat', {material: 'stairsOak', evidence: 'test', status: 'inferred'}, g => g.box([-.02, -W / 2, 0], [.02, W / 2, h], {step: .1})); return s; };
  const corners = (path, draw = (g, d) => d(g)) => {
    const s = kinds(); let set; s.part({id: 't', name: 't', parent: null, material: 'stairsOak', evidence: 'test', status: 'inferred'}, g => draw(g, q => { set = along(q, 'no-such-object', path, {size: [W, h], foot: true, stand: () => 't/flat'}); }));
    const k = s.kinds.byId.get('kind/' + String(set.kind?.id ?? set.kind).replace('kind/', '')), c = Math.cos(set.turn), q = Math.sin(set.turn), z = set.scale?.map ? set.scale : [1, 1, 1], out = [];
    for (let i = k.from; i < k.to; i++) { const v = s.kinds.idx[i] * 3, [a, b, d] = [0, 1, 2].map(n => s.kinds.pos[v + n] * z[n]); out.push([set.p[0] + a * c - b * q, set.p[1] + a * q + b * c, set.p[2] + d]); }
    return out;
  };
  const has = (all, p, what) => assert.ok(all.some(q => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < .025), `nothing at ${what}: ${p.map(v => v.toFixed(2))}`);
  const arc = Array.from({length: 13}, (_, i) => { const a = i / 12 * 1.2; return [5 + 1.7 * Math.sin(a), 3 + 1.7 * (1 - Math.cos(a)), 1 + .5 * i / 12]; });
  for (const [name, path] of [['level', [[0, 0, 1], [2, 0, 1]]], ['raking', [[0, 0, 1], [2, 0, 2]]], ['curved', arc], ['curved the other way', arc.map(([x, y, z]) => [x, -y, z])]]) {
    const all = corners(path); for (const p of [path[0], path.at(-1)]) { has(all, p, `the foot, ${name}`); has(all, [p[0], p[1], p[2] + h], `the head, ${name}`); }
  }
  // On the other side of the ship the same line comes out mirrored.
  const all = corners(arc, (g, d) => mirrored(g, q => { d(q); })); has(all, [arc[0][0], -arc[0][1], arc[0][2]], 'the mirrored foot'); has(all, [arc.at(-1)[0], -arc.at(-1)[1], arc.at(-1)[2] + h], 'the mirrored head');
});

test('a piece ends at the face of the post: a bay or a band can be told where', () => {
  assert.deepEqual(between([[0, 0, 0], [2, 0, 1]], [0, 0]), [[0, 0, 0], [2, 0, 1]]);
  const p = between([[0, 0, 0], [1, 0, 0], [2, 0, 1]], [.1, .2]); assert.equal(p.length, 3); near(p[0][0], .1, 1e-6, 'first'); near(p[2][0], 1.8, 1e-6, 'last'); near(p[2][2], .8, 1e-6, 'height at the last');
  assert.throws(() => between([[0, 0, 0], [.3, 0, 0]], [.15, .15]), /nothing is left/);
  // The cap of a pedestal stands out further than its shaft.
  const path = [[.1, 0, 0], [2, 0, 0]], posts = [['stool', 0, 0, 0]]; near(taken(path, posts, .3, .7)[0], .03, .003, 'at the shaft'); near(taken(path, posts, .861, .915)[0], .052, .006, 'under the cap'); assert.equal(taken(path, posts, .3, .7)[1], 0);
});

test('a maker\'s piece keeps its form when it is bent, and is told the slope', async () => {
  // A bent form whose name began with prop/ was looked up as an object, not
  // found, and a cube of .3 m stood in its place.
  const {Props} = await import('../fresh/ship/props.mjs'), slopes = new Set();
  const def = {name: 'test-bay', label: 'Test bay', material: 'stairsOak', evidence: 'test', status: 'inferred', budget: 5000, options: {width: 2, rake: 0, fine: true}, forms: {far: {at: 6, with: {fine: false}}}, draw: (g, p) => { slopes.add(p.with.rake); g.box([-.02, -p.with.width / 2, 0], [.02, p.with.width / 2, .565], {step: .1}); }};
  const s = new Ship(); s.props = new Props(new Map([['test-bay', {name: 'test-bay', def}]]), new Map());
  const sets = []; s.part({id: 't', name: 't', parent: null, material: 'stairsOak', evidence: 'test', status: 'inferred'}, g => { for (const path of [[[0, 0, 1], [1.6, 0, 1]], [[0, 0, 1], [1.6, 0, 1.8]], [[0, 0, 1], [.8, .1, 1], [1.6, .4, 1]]]) sets.push(along(g, 'test-bay', path, {size: [null, .565], foot: true})); });
  assert.deepEqual([...slopes].sort(), [0, .5]); assert.equal(s.props.stands.size, 0, 'a stand-in');
  for (const t of sets) { const k = s.kinds.byId.get('kind/' + t.kind); assert.ok(Math.hypot(k.hi[0] - k.lo[0], k.hi[1] - k.lo[1]) > 1.58, `${t.kind} has shrunk`); const far = s.kinds.byId.get('kind/' + k.forms?.far.kind); assert.ok(far, `${t.kind} has no far form`); for (const i of [0, 1, 2]) near(far.hi[i], k.hi[i], .01, 'the far form is bent alike'); }
});

test('no stand-in cube hangs in a bay whose object is made', () => {
  for (const s of ship.placed) if (/balustrade-bay|rail-leaf-band|beam-leaf-band/.test(s.kind)) assert.ok(!/\^.*#/.test(s.kind), s.kind);
});

test('no iron and no carved band runs into a post', () => {
  const half = {'stairs/pedestal': [.115, .235]}, tall = {'stairs/pedestal': .9}; for (const [k, [w, H]] of Object.entries(POSTS)) { half['stairs/' + k] = [w / 2, w / 2]; tall['stairs/' + k] = H - .05; }
  const posts = ship.placed.filter(s => half[s.kind]), pieces = ship.placed.filter(s => /rail-leaf-band|balustrade-bay|stairs\/bay-/.test(s.kind)), bad = new Set();
  assert.ok(posts.length > 60 && pieces.length > 200, `${posts.length} posts, ${pieces.length} pieces`);
  for (const s of pieces) {
    const close = posts.filter(p => Math.hypot(p.p[0] - s.p[0], p.p[1] - s.p[1]) < 2.6 && Math.abs(p.p[2] - s.p[2]) < 2.6); if (!close.length) continue;
    const k = ship.kinds.byId.get('kind/' + s.kind), c = Math.cos(s.turn), q = Math.sin(s.turn);
    for (const v of new Set(ship.kinds.idx.slice(k.from, k.to))) {
      const [a, b, d] = [0, 1, 2].map(i => ship.kinds.pos[v * 3 + i] * s.scale[i]), at = [s.p[0] + a * c - b * q, s.p[1] + a * q + b * c, s.p[2] + d];
      // In the axes of the post: those beside the bow on A are turned to the rail.
      for (const p of close) if (Math.abs((at[0] - p.p[0]) * Math.cos(p.turn) + (at[1] - p.p[1]) * Math.sin(p.turn)) < half[p.kind][0] - .012 && Math.abs((at[1] - p.p[1]) * Math.cos(p.turn) - (at[0] - p.p[0]) * Math.sin(p.turn)) < half[p.kind][1] - .012 && at[2] > p.p[2] && at[2] < p.p[2] + tall[p.kind]) bad.add(`${s.kind.replace(/\^.*/, '')} in ${p.kind} at ${p.p.map(n => n.toFixed(2))}`);
    }
  }
  assert.deepEqual([...bad], []);
});

test('a rail runs into the cap of its post, not past it in the air', () => {
  // It stopped a hand's breadth over the cap and beside it, cut square.
  const path = [[0, 0, 1], [2, 0, 2]], posts = [['newel', 0, 0, .95], ['stool', 2, 0, 2.05]], M = meeting(path, posts, ['ease', 'sweep']), cap = posts.map(p => p[3] + POSTS[p[0]][1]);
  near(M.top(M.back(0, 0)), cap[0] - .012, .002, 'at the foot'); near(M.top(M.back(1, 0)), cap[1] - .012, .002, 'at the head'); near(M.top(1), 1.5 + SLOPE, .01, 'half way');
  const slope = (M.top(M.back(0, .03)) - M.top(M.back(0, 0))) / .03; assert.ok(slope > -.05 && slope < .3, `it does not come in level: ${slope.toFixed(2)}`);
  const N = meeting(path, [['pedestal', 0, 0, .85], posts[1]], ['drop', 'sweep']); near(N.top(N.back(0, 0)), .85 + PEDESTAL, .015, 'on the pedestal');
  assert.throws(() => meeting(path, posts, ['ease', 'butt']), /cannot meet/);
});

test('on every flight the rail at the foot newel ends just under the top of its cap', () => {
  // On D the foot of the rail stands on the pedestal of the double column (H1597).
  for (const e of [1, -1]) assert.ok(ship.placed.some(p => p.kind === 'stairs/pairD' && p.p[1] * e > 0 && Math.abs(p.p[2] - S.D.bottom) < .02), 'no double pedestal on D');
  for (const k of 'ABC') for (const e of [1, -1]) {
    const line = S[k].side, all = ship.placed.filter(p => p.kind === 'stairs/newel' && p.p[1] * e > 0 && Math.abs(p.p[2] - S[k].zs[0]) < .01 && Math.hypot(p.p[0] - line[0][0], Math.abs(p.p[1]) - Math.abs(line[0][1])) < .6); assert.equal(all.length, 1, `foot newel of ${k}`);
    const [x, y, z] = all[0].p, to = line.find(q => Math.hypot(q[0] - x, Math.abs(q[1]) - Math.abs(y)) > .3 && q[0] > x), a = Math.atan2(Math.abs(to[1]) * e - y, to[0] - x), r = .15 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    const m = meets([x + r * Math.cos(a), y + r * Math.sin(a), z + 1.6], [0, 0, -1], 1.6); assert.ok(m, `${k}: no rail beside the newel`); near(z + 1.6 - m.k, z + POSTS.newel[1] - .012, .03, `${k}: top of the rail at the newel (${m.id})`);
    // And the newel stands on its tread, over the well with no corner of it.
    for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const f = floorAt(x + u * .11, y + v * .11, z + .2); assert.ok(f, `${k}: nothing under a corner of the newel`);
      // The second step may run into its back; the string, lifted at the foot, enters its side higher up.
      assert.ok(f.z > z - .012 && f.z < z + .17, `${k}: ${f.z.toFixed(3)} under the newel at ${z.toFixed(3)} (${f.id})`); }
  }
});

test('the after well on A is a round bow, with floor up to its rail and columns where the photograph has them', () => {
  // It was drawn as the square of deck B, then as a box with rounded corners.
  const round = plan.cuts.find(c => c.name === 'aftGrand' && c.deck === 'A').brow.filter(p => p[1] < 2.61); assert.ok(round.length > 8); for (const [x, y] of round) near(Math.hypot(x - 87.88 - 3.155, y), 3.155, .005, `radius at y ${y}`);
  for (const k of [S.aB, S.aC]) near(k.x1 - .06 - k.x0, 1.83, .001, 'depth of the landing before its panelling: NARA has 1.71 to 2.00');
  const c = plan.cuts.find(c => c.name === 'aftGrand' && c.deck === 'A'), b = plan.cuts.find(c => c.name === 'aftGrand' && c.deck === 'B'); assert.ok(c.brow && c.a < b.a - 1.2, 'the well of deck B'); near(c.a, 87.88, .001, 'after edge');
  const tris = []; for (let t = 0; t < ship.idx.length; t += 3) { const [p, q, r] = [0, 1, 2].map(k => point(ship.idx[t + k])), x = (p[0] + q[0] + r[0]) / 3, y = (p[1] + q[1] + r[1]) / 3, z = (p[2] + q[2] + r[2]) / 3; if (x > 84 && x < 96 && Math.abs(y) < 7 && z > 24.5 && z < 30) tris.push(tri(p, q, r, ship.parts[ship.vpart[ship.idx[t]]].id)); }
  const line = [...c.brow.slice(1).reverse(), ...c.brow.map(([x, y]) => [x, -y])];
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], z = deckZ('A', m[0]);
    for (const o of [.03, .30, .6]) { const f = meets([m[0] + n[0] * o, m[1] + n[1] * o, z + .08], [0, 0, -1], .2, tris); assert.ok(f, `no floor ${o} m outside the edge at ${m.map(v => v.toFixed(2))}`); }
    const hole = meets([m[0] - n[0] * .12, m[1] - n[1] * .12, z + .08], [0, 0, -1], .5, tris); assert.ok(!hole, `${hole?.id} lies over the well at ${m.map(v => v.toFixed(2))}`);
  }
  const in_ = p => p.p[0] > 87 && p.p[0] < 93 && Math.abs(p.p[1]) < 3.6 && Math.abs(p.p[2] - deckZ('A', p.p[0])) < 1.2, posts = ship.placed.filter(p => /^stairs\/stoolAft/.test(p.kind) && in_(p)), cols = ship.placed.filter(p => /colAftDome/.test(p.kind) && in_(p));
  assert.equal(posts.length, 9, 'posts, two of them free of the rail'); assert.equal(cols.length, 7, 'columns: none on the two posts beside the middle of the bow'); assert.equal(cols.filter(k => Math.abs(k.p[1]) < .01).length, 1, 'one in the middle of the bow');
  for (const k of cols) assert.ok(posts.some(p => Math.hypot(p.p[0] - k.p[0], p.p[1] - k.p[1]) < .02), `no post under the column at ${k.p.map(v => v.toFixed(2))}`);
});

// Both staircases, their own parts only.
const own = []; for (let t = 0; t < ship.idx.length; t += 3) { const id = ship.parts[ship.vpart[ship.idx[t]]].id; if (/^stairs\/(fwd|aft)-.\/(treads|balustrades|centre-rail)$/.test(id)) own.push(tri(...[0, 1, 2].map(k => point(ship.idx[t + k])), id)); }

test('no slit between a step and the string beside it, on any flight (note 51)', () => {
  // The steps ended .005 short of the string, and more where it bends; under the
  // middle rail one looked through between its string and the back of the tread.
  const bad = new Set(); let n = 0;
  const probe = (name, p, side, z) => {
    n++; const [ax, ay] = side, at = o => [p[0] - ax * o, p[1] - ay * o];
    const down = meets([...at(.034), z + .003], [0, 0, -1], .05, own); if (!down || down.k > .006) bad.add(`${name}: no tread at the string, ${p.map(v => v.toFixed(2))}`);
    // Right at its foot too: a hand's breadth of tread, then the string, and no groove between them.
    const foot = meets([...at(.060), z + .003], [ax, ay, 0], .08, own); if (!foot || foot.k > .032) bad.add(`${name}: a groove at the foot of the string, ${p.map(v => v.toFixed(2))}`);
    const across = meets([...at(.12), z + .008], [ax, ay, 0], .17, own); if (!across || across.k > .095) bad.add(`${name}: open under the string, ${p.map(v => v.toFixed(2))}`);
  };
  for (const [K, k] of Object.entries(S)) {
    const lower = treadAt(k), upper = upTreadAt(k), line = sideLine(k);
    for (const e of [1, -1]) {
      for (let i = 1; i < line.length; i++) for (const t of [.2, .5, .8]) {
        const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], out = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], q = [p[0] - out[0] * .034, p[1] - out[1] * .034], z = lower(...q);
        // Not within the foot post, not at the edge of a riser.
        if (i < 2 || z === undefined || p[0] > k.x0 - .2 || lower(q[0] + .05, q[1]) !== z || lower(q[0] - .05, q[1]) !== z) continue; probe(`${K} lower`, [p[0], p[1] * e], [out[0], out[1] * e], z);
      }
      for (let y = k.w + .2; y < k.edge - .1; y += .06) { const z = upper(0, y); if (upper(0, y + .05) !== z || upper(0, y - .05) !== z) continue; n++; const down = meets([k.x0 + .042, y * e, z + .003], [0, 0, -1], .05, own); if (!down || down.k > .006) bad.add(`${K} upper: ${y.toFixed(2)}`); const h = meets([k.x0 + .12, y * e, z + .008], [-1, 0, 0], .17, own); if (!h || h.k > .095) bad.add(`${K} upper, open: ${y.toFixed(2)}`); }
      if (ship.byId.get(`stairs/${K.length > 1 ? 'aft-' + K[1] : 'fwd-' + K}/centre-rail`)) for (let x = k.foot + .75; x < k.x0 - .2; x += .06) { const z = lower(x, .034); if (lower(x + .05, .034) === z && lower(x - .05, .034) === z) probe(`${K} middle`, [x, 0], [0, -e], z); }
    }
  }
  assert.ok(n > 300, `${n} places`); assert.deepEqual([...bad], []);
});

test('every capital of the two staircases carries its beam or ring (note 182)', () => {
  // Over the middles of the four sides of each: from .025 let into what lies on it to .012 under it. A
  // column at a wall, or under the open edge of the crest, has it over two or three of them.
  const caps = ship.props.uses.filter(u => u.name === 'column-capital'), K = {corinthian: 114 * .95e-3, ionic: 99 * .95e-3, square: 134 * 1.068e-3}, bad = [], T = [];
  for (let t = 0; t < ship.idx.length; t += 3) { const p = point(ship.idx[t]); if (caps.some(({set}) => Math.abs(p[0] - set.p[0]) < 5 && Math.abs(p[1] - set.p[1]) < 5 && p[2] > set.p[2] - .05 && p[2] < set.p[2] + .45)) T.push(tri(p, point(ship.idx[t + 1]), point(ship.idx[t + 2]), ship.parts[ship.vpart[ship.idx[t]]].id)); }
  assert.ok(caps.length >= 55, `${caps.length} capitals`);
  for (const {set, part} of caps) {
    const w = Object.fromEntries(set.kind.split('@')[1].split(',').map(v => v.split('='))), d = (w.form === 'square' ? K.square : K[w.order] ?? K.ionic) * (set.scale?.[0] ?? 1) * .94, [x, y, z] = set.p;
    const on = [0, 1, 2, 3].filter(i => meets([x + d * Math.cos(i * Math.PI / 2), y + d * Math.sin(i * Math.PI / 2), z - .025], [0, 0, 1], .037, T)).length;
    if (on < (/\/back$/.test(part) ? 2 : 3)) bad.push(`${part} at ${x.toFixed(2)}, ${y.toFixed(2)}: ${on} of 4`);
  }
  assert.deepEqual(bad, []);
});

test('the door by the clock on A has room for its trim, and one leaf only (note 183)', () => {
  const {wall, lo, hi} = DECK_DOOR; assert.ok(lo - wall >= CASE, `${(lo - wall).toFixed(3)} beside the door, its case is ${CASE}`); assert.ok(hi - lo >= .68 && hi - lo <= .70, `opening ${(hi - lo).toFixed(3)}; .69 on H1577 (walk-2, 183)`);
  const z = deckZ('A', 165.9), other = new Set(); for (let v = 0; v < ship.pos.length / 3; v++) { const p = point(v); if (p[0] > 165.80 && p[0] < 166.10 && Math.abs(p[1]) > lo && Math.abs(p[1]) < hi && p[2] > z + .3 && p[2] < z + 1.9) { const id = ship.parts[ship.vpart[v]].id; if (!id.startsWith('stairs/')) other.add(id); } }
  assert.deepEqual([...other], [], 'something else hangs in the doorway');
});

test('no door of the two staircases is open to what lies behind it, and the wall over it has light of its own (note 183)', () => {
  // Black wedges ran over the case to the pilaster: a strip .045 high between two mouldings with
  // no point of the wall in it, only points behind the carving, where no light comes.
  DOORS.length = 0; const s = new Ship(); drawStairs(s); const P = v => [s.pos[v * 3], s.pos[v * 3 + 1], s.pos[v * 3 + 2]], doors = DOORS.slice(), bad = [];
  assert.ok(doors.length >= 20, `${doors.length} doors`);
  for (const d of doors) {
    const {h, l, y, side} = d, o = d.at([0, 0, 0]), X = sub(d.at([1, 0, 0]), o), Y = sub(d.at([0, 1, 0]), o), mid = d.at([(h.a + h.b) / 2, y, h.hi]), T = [], V = [], name = mid.map(v => v.toFixed(2)).join(' ');
    const box = [h.a - side - .03, h.b + side + .03].flatMap(u => [[u, h.lo], [u, d.strips[1][1]]]).flatMap(([u, z]) => [-.08, .32].map(v => d.at([u, y + v, z]))), min = [0, 1, 2].map(k => Math.min(...box.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...box.map(p => p[k])));
    near: for (let t = 0; t < s.idx.length; t += 3) { for (let k = 0; k < 3; k++) { const [p, q, r] = [s.pos[s.idx[t] * 3 + k], s.pos[s.idx[t + 1] * 3 + k], s.pos[s.idx[t + 2] * 3 + k]]; if (p < min[k] && q < min[k] && r < min[k] || p > max[k] && q > max[k] && r > max[k]) continue near; } T.push(tri(P(s.idx[t]), P(s.idx[t + 1]), P(s.idx[t + 2]), t)); }
    // Straight on from .3 before the wall: something of the staircase within .06 behind its face.
    const lo = h.lo + .012, hi = d.strips[1][1] - .003, a = Math.max(.02, h.a - side - .02), b = Math.min(l - .02, h.b + side + .02);
    const rows = [...Array.from({length: 13}, (_, j) => lo + (hi - lo) * (j + .37) / 13), ...d.strips.flatMap(([p, q]) => [p + .003, (p + q) / 2, q - .003]), h.hi - .003]; // the strips and the head of the leaf above all
    for (let i = 0; i <= 20; i++) for (const z of rows) {
      const u = a + (b - a) * (i + .37) / 21; if (!d.leaf && u > h.a - .01 && u < h.b + .01 && z < h.hi + .01) continue;
      const m = meets(d.at([u, y + .3, z]), Y.map(v => -v), .3 + .06, T); if (!m) bad.push(`${name}: open at ${u.toFixed(3)}, ${z.toFixed(3)}`);
    }
    // In each strip the wall has points right across, no farther apart than its step.
    for (let v = 0; v < s.pos.length / 3; v++) { if (Math.abs(s.pos[v * 3] - mid[0]) > 2 || Math.abs(s.pos[v * 3 + 1] - mid[1]) > 2) continue; const p = sub(P(v), o); if (Math.abs(p[0]) > 40 || Math.abs(dot(p, Y) - y) > 1e-3) continue; const u = (p[0] * X[0] + p[1] * X[1]) / Math.hypot(X[0], X[1]) ** 2, z = P(v)[2] - d.at([u, y, 0])[2]; if (u > h.a - side - .02 && u < h.b + side + .02) V.push([u, z]); }
    for (const [f, t] of d.strips) { const on = [...new Set(V.filter(([, z]) => z > f + .002 && z < t - .002).map(([u]) => +u.toFixed(3)))].sort((p, q) => p - q); if (on.length < 2 || on.some((u, i) => i && u - on[i - 1] > .40) || on[0] > Math.max(0, h.a - side) + .02 || on.at(-1) < Math.min(l, h.b + side) - .02) bad.push(`${name}: no light of its own from ${f.toFixed(3)} to ${t.toFixed(3)}, points at ${on}`); }
  }
  assert.deepEqual(bad.slice(0, 20), [], `${bad.length} places`);
});

test('at the head of every upper flight the rail runs level into the cap of its post (note 52)', () => {
  assert.ok(LEVEL >= .05 && LEVEL <= .065, 'Rau 13235: .05 to .065 of level rail before the cap');
  for (const [K, k] of Object.entries(S)) for (const e of [1, -1]) {
    const [w, h] = POSTS[k.to === 'D' ? 'stoolD' : 'stool'], top = d => { const from = k.top + h + .3, m = meets([k.x0 + .004, (railY(k) - w / 2 - d) * e, from], [0, 0, -1], 1.2, own); assert.ok(m, `${K}: no rail ${d} from the post`); return from - m.k - k.top; };
    for (const d of [.045, .07, .04 + LEVEL - .003]) near(top(d), h - .012, .003, `${K}: ${d} from the post`);
    assert.ok(top(.04 + LEVEL + ARC / 2) < h - .05, `${K}: no curl`);
  }
});

test('the last step of an upper flight has the floor of its hall', () => {
  // In the pale stuff of the treads it looked like a hole in the floor.
  for (const k of Object.values(S)) {
    const y = (k.edge - (k.edge - k.w) / k.up.length / 2), x = (k.x0 + k.x1) / 2; let seen;
    for (let t = 0; t < ship.idx.length && !seen; t += 3) { const p = [0, 1, 2].map(i => point(ship.idx[t + i])); if (p.some(v => Math.abs(v[2] - k.top) > .001 || Math.abs(v[0] - x) > 1.2 || Math.abs(v[1] - y) > .4)) continue; const hit = meets([x, y, k.top + .05], [0, 0, -1], .1, [tri(...p, ship.idx[t])]); if (hit) seen = Object.keys(ALL)[ship.vmat[hit.id]]; }
    assert.ok(seen && seen !== 'stairsTread' && seen !== COVER,`${k.name} to ${k.to}: ${seen}`);
  }
});

test('one steps from the last tread straight on to the floor: no sill lies across the head of an upper flight', () => {
  // The oak in the edge of the well ran on past the post to the wall, .152 high (H1579 has nothing there).
  const heads = []; for (let t = 0; t < ship.idx.length; t += 3) { const p = [0, 1, 2].map(i => point(ship.idx[t + i])), m = [0, 1, 2].map(i => (p[0][i] + p[1][i] + p[2][i]) / 3); if (m[2] > 16 && m[2] < 30 && Math.abs(m[1]) > 2.4 && Math.abs(m[1]) < 4.2 && (m[0] > 163.4 && m[0] < 166 || m[0] > 92 && m[0] < 94.8)) heads.push(tri(...p, ship.idx[t])); }
  const over = [];
  for (const [K, k] of Object.entries(S)) for (const e of [1, -1]) for (const x of [k.x0 + .20, (k.x0 + k.x1) / 2, k.x1 - .15]) for (let y = k.edge - .10; y < k.edge + .35; y += .02) {
    const m = meets([x, e * y, k.top + .9], [0, 0, -1], 1.4, heads); if (!m || .9 - m.k > .03) over.push(`${K} ${x.toFixed(2)}, ${(e * y).toFixed(2)}: ${m ? (.9 - m.k).toFixed(3) : 'no floor'}`);
  }
  assert.deepEqual(over, []);
});

test('the wall beside a landing has tall panels that rake with the flight over it', () => {
  // Rau 13235, Rau, H1597: three panels, the broad one .85; before, one low one under bare boards.
  for (const K of ['B', 'C', 'D', 'aC']) for (const e of [1, -1]) {
    const k = S[K], own = [], long = (k.edge - k.w) / 1.62, at = v => k.w + (v - 1.40) * long;
    for (let t = 0; t < ship.idx.length; t += 3) { const p = [0, 1, 2].map(i => point(ship.idx[t + i])), m = [0, 1, 2].map(i => (p[0][i] + p[1][i] + p[2][i]) / 3); if (Math.abs(m[0] - k.x1) < .4 && m[2] > k.land && m[2] < k.land + 2.6 && m[1] * e > 1 && m[1] * e < 3.4) own.push(tri(...p, ship.idx[t])); }
    // Where the moulding at the foot of the broad panel stands out of its flat, near both
    // ends; over it the flat goes on without a break for .8 or more.
    const face = (v, z) => meets([k.x1 - .5, e * v, z], [1, 0, 0], .7, own)?.k ?? 9, foot = v => { const flat = face(v, k.land + 2.2); assert.ok(flat < 9, `${K}: no panel`); for (let z = k.land + 2.2; z > k.land + 1; z -= .005) if (face(v, z) < flat - .008) return z; return 0; };
    const [a, b] = [foot(at(1.80)), foot(at(2.35))]; assert.ok(a && b < k.land + 2, `${K}: no tall panel found`);
    near((b - a) / (at(2.35) - at(1.80)), (k.top - k.land) / (k.edge - k.w), .08, `${K}: rake of the panel`);
  }
});

test('every door in the arched walls of the forward entrance has its clear way', () => {
  // The readings give a door no type, so the wall outside had a round-headed
  // window before the starboard door, the first of the way in.
  const Y = 8.382, doors = new Map(); for (const {p, q, opening: o} of readings.boat.walls) if (o && o.sill < .05 && Math.abs(Math.abs(p[1]) - Y) < .06 && Math.abs(p[1] - q[1]) < .06 && o.start > 155.57 && o.end < 165.96) doors.set(Math.sign(p[1]) + '/' + o.start.toFixed(2), {side: Math.sign(p[1]), o});
  assert.ok(doors.size, 'no door found in these walls');
  for (const {side, o} of doors.values()) for (const t of [.12, .3, .5, .7, .88]) for (const h of [.1, .5, 1, 1.5, 1.9]) {
    const x = o.start + (o.end - o.start) * t, hit = meets([x, side * (Y + .5), deckZ('boat', x) + h], [0, -side, 0], .8); assert.ok(!hit, `${hit?.id} stands in the door at x ${x.toFixed(2)}, ${h} over the deck`);
  }
});

// The first steps of the owner's walk, in the built ship. PACK=fresh-stairs walks a draft.
// A ship built before its walls were last changed says nothing about them.
const built = new URL(`../public/${process.env.PACK ?? 'fresh'}/`, import.meta.url), age = u => existsSync(u) ? statSync(u).mtimeMs : 0;
const stale = !age(new URL('spots.bin', built)) ? 'the ship has not been built' : !process.env.PACK && age(new URL('ship.json', built)) < age(new URL('../fresh/ship/front.mjs', import.meta.url)) ? 'the built ship is older than the walls of the entrance' : false;
test('one walks from the boat deck to the head of the stairs on both sides, and down', {skip: stale}, () => {
  const read = n => { const b = readFileSync(new URL(n, built)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  const solid = new Solid(JSON.parse(readFileSync(new URL('ship.json', built), 'utf8')), read('geometry.bin'), read('kinds.bin'), read('spots.bin')); solid.leaves = false; // the doors are open
  const eye = deckZ('boat', 156) + 1.62, inside = e => [[156.65, e * 5], [160, e * 3.6], [164.7, e * 3.6], [164.7, e * .2], [163, e * .5], [161.6, e * 1.4], [158.7, e * 1.4]];
  // To starboard by the door in the side, to port by the door aft: the wall there has a window (st0397).
  for (const [side, from, way] of [['starboard', [156.6, -10.5, eye], [[156.6, -7.4], ...inside(-1)]], ['port', [153.5, 10, eye], [[153.5, 7.4], [156.6, 7.4], ...inside(1)]]]) {
    const w = new Walker(solid); assert.ok(w.place(from, 4), `${side}: no deck to stand on`); let head = 0;
    for (const [x, y] of way) {
      let i = 0; for (; i < 900; i++) { const dx = x - w.at[0], dy = y - w.at[1], l = Math.hypot(dx, dy); if (l < .15) break; w.step(1 / 60, [dx / l * 2, dy / l * 2]); }
      assert.ok(i < 900, `${side}: stopped at ${w.at.map(v => v.toFixed(2))} on the way to ${x}, ${y}`);
      if (Math.abs(y) === 3.6 && x > 164) { head = w.at[2]; near(head, deckZ('boat', x), .05, `${side}: the floor at the head of the stairs`); }
    }
    assert.ok(head, `${side}: never at the head of the stairs`); near(w.at[2], deckZ('A', w.at[0]), .05, `${side}: the floor of A at the foot`);
  }
});

test('a deck has no slit where a hole has a round end', () => {
  // Columns under 2 mm were left out, and daylight came through right across the deck (#2006).
  const s = new Ship(), hole = Array.from({length: 96}, (_, i) => [5 + 2 * Math.cos(i / 96 * 2 * Math.PI), 1.5 * Math.sin(i / 96 * 2 * Math.PI)]);
  s.part({id: 't', name: 't', parent: null, material: 'deckhead', evidence: 'test', status: 'inferred'}, g => sheet(g, [[0, -3], [10, -3], [10, 3], [0, 3]], {holes: [hole], lift: ([x, y]) => [x, y, 0]}));
  const p = i => [s.pos[i * 3], s.pos[i * 3 + 1]], columns = []; for (let t = 0; t < s.idx.length; t += 3) { const x = [0, 1, 2].map(k => p(s.idx[t + k])[0]); columns.push([Math.min(...x), Math.max(...x)]); }
  let to = 0; for (const [a, b] of columns.sort((m, n) => m[0] - n[0])) { assert.ok(a <= to + 1e-6, `open from ${to.toFixed(4)} to ${a.toFixed(4)}`); to = Math.max(to, b); } near(to, 10, 1e-6, 'far edge');
});

test('the plate outside is arched where the pane of the hall is', () => {
  let n = 0; for (const d of ['A', 'B']) for (const w of plan.houses[d].walls) {
    if (!['a-entrance', 'a-forward-first-class-port-vestibule', 'a-forward-first-class-starboard-vestibule', 'b-first-entrance'].includes(w.room) || w.opening?.type !== 'window') continue; n++;
    const e = Math.sign(w.p[1]), [a, b] = [w.p[0], w.q[0]].sort((p, q) => p - q), top = w.opening.sill + w.opening.height;
    for (const x of [a + .04, b - .04]) { const m = meets([x, w.p[1] + e * .5, deckZ(d, x) + top - .05], [0, -e, 0], .8); assert.ok(m && /^cabins/.test(m.id), `corner at ${x.toFixed(2)}: ${m?.id}`); }
    const x = (a + b) / 2, m = meets([x, w.p[1] + e * .5, deckZ(d, x) + top - .2], [0, -e, 0], .8); assert.ok(m && /^stairs/.test(m.id), `the middle is shut by ${m?.id}`);
  }
  assert.equal(n, 12);
});

test('the lobbies before the lifts have the star tiles and three bowls', () => {
  // The Shipbuilder 1911, Fig. 74.
  const called = Object.keys(ALL); for (const d of ['A', 'B', 'C']) {
    const l = LIFT_LOBBY[d], p = ship.byId.get('deck/' + d); let tiles = 0; assert.equal(!!ship.byId.get(`stairs/lifts/${d}/lobby`), d !== 'C');
    for (let t = p.from; t < p.to; t += 3) { const q = [0, 1, 2].map(k => point(ship.idx[t + k])), x = (q[0][0] + q[1][0] + q[2][0]) / 3, y = (q[0][1] + q[1][1] + q[2][1]) / 3, m = called[ship.vmat[ship.idx[t]]]; if (x > 168 && x < l.to - .02 && Math.abs(y) < l.half - .02) { assert.notEqual(m, 'carpet', `${d}: carpet at ${x.toFixed(2)}, ${y.toFixed(2)}`); if (m === 'stairsFloor') tiles++; } }
    assert.ok(tiles, d + ': no floor'); const lamps = ship.lamps.filter(q => q.p[0] > 167.9 && q.p[0] < l.to && Math.abs(q.p[1]) < Math.min(l.half, 5.7) /* on C the side passages have lamps of their own */ && q.p[2] > deckZ(d, 169) && q.p[2] < deckZ(d, 169) + 2.9);
    assert.deepEqual(lamps.map(q => q.p[1]).sort((a, b) => a - b), [-2.015, 0, 2.015], d);
  }
});

test('every point of the staircases has a place', () => {
  // The root of a number a hair under nought stopped a whole build.
  const lost = new Set(); for (const p of ship.parts) if (p.id.startsWith('stairs')) for (let t = p.from; t < p.to; t++) if (!point(ship.idx[t]).every(Number.isFinite)) lost.add(p.id); assert.deepEqual([...lost], []);
});

test('the clock shows a forenoon hour by day and ship\'s time through the night', async () => {
  const {default: def} = await import('../fresh/ship/props/clock-honour-glory.mjs'), W = def.works, [h, m] = CLOCK.with.time.split('.').map(Number); assert.ok(h >= 8 && h < 12);
  for (const [t, want] of [[null, h * 60 + m], [0, 23 * 60 + 40], [1200, 24 * 60], [9600, 26 * 60 + 20]]) {
    const v = t === null ? W.rest : W.night(CLOCK.night, t), turned = n => W.reading(v, n);
    near((((m + turned('minute') / 6) % 60) + 60) % 60, want % 60, .02, `minute hand at ${t}`); const hour = ((h * 60 + m) / 720 * 360 + turned('hour')) % 360; near(Math.abs(((hour - want / 2) % 360 + 540) % 360 - 180), 0, .05, `hour hand at ${t}`);
  }
  assert.ok(ship.placed.find(p => /clock-honour-glory/.test(p.kind)).night, 'it is not told of the night');
});

test('a post stands at both ends of every rail', () => {
  // On E the middle rail curled up to a post that was not there. The last
  // points of each hand rail lie within a hand's breadth of a post.
  const posts = ship.placed.filter(p => /^stairs\/(newel|newelHead|newelLow|slim|stool|stoolWell|stoolD|stoolAft\w*|pair|pairD|pedestal)$/.test(p.kind));
  for (const [n, k] of Object.entries(S)) {
    const part = 'stairs/' + (/^a/.test(n) ? 'aft-' + n[1] : 'fwd-' + n); if (!ship.byId.get(part + '/centre-rail')) continue;
    for (const [x, z] of [[k.x0 - .02, k.land], [k.foot + (k.straight ? .24 : PED), k.zs[0]]]) assert.equal(posts.filter(p => Math.hypot(p.p[0] - x, p.p[1]) < .01 && Math.abs(p.p[2] - z) < .01).length, 1, `${part}: middle rail at x ${x.toFixed(2)}`);
  }
  // Every piece of carved band ends or goes on: its two ends touch a post or another piece.
  const bands = ship.placed.filter(p => /rail-leaf-band/.test(p.kind)), ends = bands.map(b => { const k = ship.kinds.byId.get('kind/' + b.kind); const all = []; for (let i = k.from; i < k.to; i++) { const [x, y] = [0, 1].map(n => ship.kinds.pos[ship.kinds.idx[i] * 3 + n] * b.scale[n]), c = Math.cos(b.turn), s = Math.sin(b.turn); all.push([b.p[0] + x * c - y * s, b.p[1] + x * s + y * c, b.p[2]]); }
    const mid = [0, 1].map(n => all.reduce((s, q) => s + q[n], 0) / all.length), far = c => all.reduce((a, q) => Math.hypot(q[0] - c[0], q[1] - c[1]) > Math.hypot(a[0] - c[0], a[1] - c[1]) ? q : a), one = far(mid); return [one, far(one)]; });
  const loose = []; ends.forEach((e, i) => { for (const q of e) if (!ends.some((f, j) => j !== i && f.some(r => Math.hypot(r[0] - q[0], r[1] - q[1]) < .12 && Math.abs(r[2] - q[2]) < .7)) && !posts.some(p => Math.hypot(p.p[0] - q[0], p.p[1] - q[1]) < .34 && Math.abs(q[2] - p.p[2]) < 1.6)) loose.push(q.map(v => v.toFixed(2)).join()); });
  assert.deepEqual(loose, []);
});

test('the flights have the steps that were counted in the photographs', () => {
  // Olympic, LoC 10900, H1597, H1576 and H1579: the after stair has 11 and 7 to a storey, not 10 and 6.
  const n = k => [S[k].zs.length, S[k].up.length];
  assert.deepEqual(['A', 'B', 'C', 'D', 'aB', 'aC'].map(n), [[12, 7], [11, 7], [11, 7], [13, 8], [11, 7], [11, 7]]);
});

test('the ironwork of the domes is real iron, one bay to a rib, and the bars of the after dome stand where H1579 has their feet', async () => {
  const {FORE_BAYS, AFT_BAYS} = await import('../fresh/ship/lobby.mjs');
  // Ten feet read on the print, its camera, the circle of the foot (2.60 round 91.02; the
  // circle may shift by .2, as far as the fit wants it). 24 bays miss them by 2.7 dots, 23
  // and 22 by 6 or more.
  const j = JSON.parse(readFileSync(new URL('../fresh/crew/photos/h1579.json', import.meta.url), 'utf8')), {eye, forward: f, up, focal} = j.camera, R = cross(f, up).map(v => v / Math.hypot(...cross(f, up))), U = cross(R, f), feet = [[165.3, 97], [271.6, 135], [376.4, 163], [475.5, 180], [572.3, 189.6], [671.1, 192], [770.8, 190], [875.5, 181], [986.4, 164], [1108.5, 136]];
  const miss = (n, first) => { let best = 9e9; for (let dx = -.2; dx <= .201; dx += .04) for (let dy = -.2; dy <= .201; dy += .04) for (let z = 27.98; z < 28.16; z += .01) { let s = 0; feet.forEach((p, i) => { const a = (first - i) * 2 * Math.PI / n, d = sub([91.02 + dx + 2.6 * Math.cos(a), dy + 2.6 * Math.sin(a), z], eye), k = dot(d, f); s += (j.middle[0] + focal * dot(d, R) / k - p[0]) ** 2 + (j.middle[1] - focal * dot(d, U) / k - p[1]) ** 2; }); best = Math.min(best, Math.sqrt(s / feet.length)); } return best; };
  const got = miss(AFT_BAYS, .5); assert.ok(got < 3, `the bars miss her feet by ${got.toFixed(1)} dots`); for (const n of [22, 23, 25]) assert.ok(Math.min(...[0, .5, 1].map(b => miss(n, b))) > 1.9 * got, `${n} bays fit as well`); assert.equal(FORE_BAYS, 24);
  // Oval and oblong go by turns in every second bay, without a break where the ring closes.
  const kinds = (n, shift) => Array.from({length: n}, (_, i) => bayOf(i < n / 2 ? i : i - n, shift)); for (const [n, shift] of [[FORE_BAYS, 0], [AFT_BAYS, AFTER_IRON.shift]]) { const k = kinds(n, shift); k.forEach((v, i) => { const next = k[(i + 2) % n]; assert.ok(v === 'ring' ? next === 'ring' : next !== 'ring' && next !== v, `bay ${i} of ${n}`); }); }
  assert.deepEqual([bayOf(0, 1), bayOf(-1, 1), bayOf(-3, 1)], ['ring', 'oval', 'oblong'], 'starboard side as on H1579');
  const iron = Object.keys(ALL).indexOf('stairsIron');
  for (const id of ['stairs/boat/dome/glass', 'stairs/aft/dome/glass']) { const p = ship.byId.get(id); let n = 0; for (let t = p.from; t < p.to; t += 3) if (ship.vmat[ship.idx[t]] === iron) n++; assert.ok(n > 2000, `${id}: ${n} triangles of iron`); }
  assert.equal(MATERIALS.stairsDome.tex, 'plain', 'a pattern is printed on the glass');
});

test('columns round the well of the boat deck stand where three cameras saw them', () => {
  const at = (x, y) => ship.placed.some(p => /^stairs\/col/.test(p.kind) && Math.abs(p.p[2] - deckZ('boat', x)) < 1.2 && Math.hypot(p.p[0] - x, Math.abs(p.p[1]) - y) < .16 && p.p[1] !== 0);
  assert.ok(at(BOAT_POSTS.second, 3.09), 'second'); assert.ok(at(BOAT_POSTS.corner, 3.09), 'after corner'); assert.ok(at(163.8, 3.09), 'at the head of the stair'); assert.ok(at(161.96, 6.24) && at(159.15, 6.24), 'under the outer girder');
});

test('the stars of the floor lie where three plates show them, none on the middle line beside the stair', () => {
  // The picture is four tiles square, with stars in tiles 0,0 and 2,2, its rows from the top.
  const size = MATERIALS.stairsFloor.size, star = (x, y) => { const [u, v] = TILE([x, y]).map(q => ((q / size) % 1 + 1) % 1), i = Math.floor(u * 4), j = Math.floor((1 - v) * 4); return i === j && i % 2 === 0; };
  for (const e of [-1, 1]) { assert.ok(star(160.44, e * 1.93), 'under the band'); assert.ok(star(159.48, e * .99), 'before it'); }
  for (const x of [159.0, 159.5, 159.94]) assert.ok(!star(x, 0), `a star on the middle line at ${x}`);
});

test('the face of a landing post that takes the rail is plain, the others are carved', () => {
  // The rail cut across a carved drop; Rau's plate shows plain oak there.
  assert.ok(SUNK >= .025, 'the fruit stands before the face of the post (board 2413)'); const R = POSTS.newelHead[0] / 2 - SUNK;
  const posts = ship.placed.filter(p => p.kind === 'stairs/newelHead'), drops = ship.placed.filter(p => /newel-drop|stairs\/drop-/.test(p.kind)); assert.ok(posts.length >= 10, `${posts.length}`);
  for (const {p} of posts) for (const [u, v, n] of [[-1, 0, 0], [1, 0, 1], [0, 1, 1], [0, -1, 1]]) assert.equal(drops.filter(d => Math.hypot(d.p[0] - p[0] - u * R, d.p[1] - p[1] - v * R) < .01 && d.p[2] > p[2] && d.p[2] < p[2] + 1.28).length, n, `side ${u}, ${v} of the post at ${p.map(q => q.toFixed(2))}`);
});

test('the iron of the middle rail runs into its pedestal, with an oval bay at the end', () => {
  // It ended .25 before it in an upright, with a board behind (H1597, #2453).
  const runs = [], g = new Proxy({stack: [], step: .3, props: null}, {get: (o, k) => k in o ? o[k] : k === 'at' ? (m, f) => f() : k === 'put' ? (kind, ...p) => runs.push([kind, ...p]) : () => {}, set: (o, k, v) => (o[k] = v, true)});
  for (const n of ['A', 'B', 'C', 'D', 'aB']) {
    const k = S[n], part = 'stairs/' + (/^a/.test(n) ? 'aft-' + n[1] : 'fwd-' + n), face = k.foot + PED + .20, bays = ship.placed.filter(p => /balustrade-bay/.test(p.kind) && Math.abs(p.p[1]) < .02 && p.p[0] > k.foot && p.p[0] < k.x0 && p.p[2] > k.zs[0] && p.p[2] < k.land + 1);
    assert.equal(bays.length, 2, `${part}: two lengths of iron`); const low = bays.sort((a, b) => a.p[0] - b.p[0])[0], K = ship.kinds.byId.get('kind/' + low.kind); let x0 = 9e9; for (let i = K.from; i < K.to; i++) { const [x, y] = [0, 1].map(c => ship.kinds.pos[ship.kinds.idx[i] * 3 + c]); x0 = Math.min(x0, low.p[0] + (x * Math.cos(low.turn) - y * Math.sin(low.turn)) * ([low.scale].flat()[0] ?? 1)); }
    assert.ok(x0 < face, `${part}: the iron begins at ${x0.toFixed(3)}, the pedestal ends at ${face.toFixed(3)}`);
  }
});

test('an upright between two bays stays between string and rail on the slope', () => {
  // As one block for every rail its head and foot stood before both (LoC 13235).
  assert.ok(!ship.placed.some(p => p.kind === 'stairs/upright'), 'no block of one shape for level and raking rails');
  for (const k of [0, .6, -.6]) {
    const got = [], g = {stack: [], mat() {}, mould() {}, put() {}, kind() {}, at: (m, f) => f(), loft: r => got.push(...r.flat())};
    upright(g, {P: s => [s, 0, k * s], turn: () => 0}, 1.5, 0, STRING, 0);
    assert.ok(got.length > 10); for (const [x, , z] of got) { const over = z - k * x; assert.ok(over > STRING - .01 && over < SLOPE - .137 + .01, `slope ${k}: ${over.toFixed(3)} over the nosings`); }
  }
});

test('no beam of the four halls ends in the air, and a pilaster stands under each girder of the boat deck', () => {
  // The outer girder came down on bare panels: it looked as if it ended in mid-air (#2453).
  BEAMS.length = 0; drawStairs(new Ship()); const all = BEAMS.slice(); assert.ok(all.length > 60, `${all.length} beams`);
  const both = all.flatMap(b => [1, -1].map(e => ({...b, p: [b.p[0], b.p[1] * e], q: [b.q[0], b.q[1] * e], path: b.path?.map(([x, y]) => [x, y * e])})));
  const far = (c, a, b) => { const d = [b[0] - a[0], b[1] - a[1]], l = d[0] ** 2 + d[1] ** 2, t = l ? Math.min(1, Math.max(0, ((c[0] - a[0]) * d[0] + (c[1] - a[1]) * d[1]) / l)) : 0; return Math.hypot(c[0] - a[0] - d[0] * t, c[1] - a[1] - d[1] * t); };
  const walls = ['grand-entrance', 'a-entrance', 'b-first-entrance', 'a-after-entrance'].map(roomOf), loose = [];
  for (const b of both) for (const [k, c] of [['p', b.p], ['q', b.q]]) {
    if (b.closed || b.z < 17) continue;   // the lobby on E is no hall of the stair
    const other = k === 'p' ? b.q : b.p, r = walls.filter(r => (inside(r.ring, (c[0] + other[0]) / 2, (c[1] + other[1]) / 2) || inside(r.ring, ...c)) && Math.abs(b.z - r.floor(c[0]) - r.height) < .4), ok =
      // in the lining of a wall, .06 before its middle line, or in the white border of .11
      // along it on the boat deck and after; or in the wall behind the clock
      r.some(r => r.walls.some(w => far(c, w.p, w.q) < (/^grand|after/.test(r.id) ? .17 : .065)) || !inside(r.ring, ...c)) || c[0] > 165.55 && c[0] < 166 && Math.abs(c[1]) < 3.2 || c[0] > 94.2 && c[0] < 95.1 && Math.abs(c[1]) < 3.5 ||
      // in the side of another beam at the same height: in its oak, or in the white border
      // of .11 that some have; white meets white end to end
      both.some(o => { const reach = o.h + (o.white ? .10 : .015); return o !== b && Math.abs(o.z - b.z) < .4 && !(o.p[0] === b.p[0] && o.q[0] === b.q[0] && o.p[1] === b.p[1]) && (o.path ? o.path.slice(1).some((v, i) => far(c, o.path[i], v) < reach) : far(c, o.p, o.q) < reach); }) ||
      // in the oak round a dome
      Math.hypot((c[0] - DOME.x) / (DOME.rx + .5), c[1] / (DOME.ry + .5)) < 1 || Math.hypot(c[0] - 91.02, c[1]) < 2.95;
    if (!ok) loose.push(`${b.sort} ${c.map(v => v.toFixed(2))} z ${b.z.toFixed(2)}`);
  }
  assert.deepEqual([...new Set(loose)], []);
  // A white beam that runs aslant into the oak of a bow lies in it with both its edges: one
  // on A showed the cut end of its casing (stairs-rau 6469,440).
  const aslant = [], at = (c, o) => Math.min(...o.path.slice(1).map((v, i) => far(c, o.path[i], v)));
  for (const b of both) if (b.sort === 'white' && b.z > 17) for (const [c, other] of [[b.p, b.q], [b.q, b.p]]) for (const o of both) if (o.path && Math.abs(o.z - b.z) < .4 && at(c, o) < o.h + .015) {
    const l = Math.hypot(other[0] - c[0], other[1] - c[1]), n = [-(other[1] - c[1]) / l, (other[0] - c[0]) / l];
    for (const e of [.04, -.04]) if (at([c[0] + n[0] * e, c[1] + n[1] * e], o) > o.h) aslant.push(c.map(v => v.toFixed(2)).join());
  }
  assert.deepEqual([...new Set(aslant)], []);
  const wall = roomOf('grand-entrance').walls.findIndex(w => w.p[0] > 165.9 && w.q[0] > 165.9), p = ship.byId.get(`stairs/boat/wall-${wall}`); assert.ok(p, 'forward wall');
  for (const e of [1, -1]) { let lo = 99, hi = 0; for (let t = p.from; t < p.to; t++) { const v = point(ship.idx[t]); if (Math.abs(v[1] - e * 6.24) < .13 && v[0] < 165.96 - .06 - .02) { lo = Math.min(lo, v[2]); hi = Math.max(hi, v[2]); } } assert.ok(lo < deckZ('boat', 165.88) + .27 /* its plinth begins .26 over the deck */ && hi > 30.8, `pilaster at y ${e * 6.24}: from ${lo.toFixed(2)} to ${hi.toFixed(2)}`); }
});

test('white beams lie on the oak of a girder and never hang in front of it', () => {
  // They ended in free stubs before the leaf frieze (LoC 4724, 13235; Rau, after hall).
  for (const [t, d] of [[.11, .285], [.16, .28]]) {
    let mat = ''; const at = {stairsOak: [], stairsPlaster: []}, g = {mat: m => { mat = m; }, mould: rows => at[mat].push(...rows.map(r => r[1])), loft: rows => at[mat].push(...rows.flat().map(p => p[2])), quad() {}};
    beam(g, [0, 0], [3, 0], 0, {d, white: t, plain: true}); const oak = Math.max(...at.stairsOak), low = Math.min(...at.stairsPlaster);
    assert.ok(oak <= -t + .005, `oak goes up to ${oak}`); assert.ok(low >= -t, `border goes down to ${low}`);
    at.stairsPlaster.length = 0; beamed(g, [1.5], [0, 3], [0, 4], () => 0, () => true, {t}); near(Math.min(...at.stairsPlaster), -t, 1e-6, 'soffit of a beam');
    assert.ok(d - t > .10, 'and the oak shows clear below them');
  }
});

test('all pineapples have one size, and a post shows three different drops', () => {
  const top = ship.placed.filter(p => /newel-finial/.test(p.kind)); assert.ok(top.length > 20, `${top.length}`); for (const p of top) { for (const s of [p.scale].flat()) near(s ?? 1, 1, 1e-6, 'size');
    // Square on its post: the foot newels of the after stair stand cornerwise.
    const under = ship.placed.find(q => /^stairs\/(newel|slim|pedestal|stool|pair)/.test(q.kind) && Math.hypot(q.p[0] - p.p[0], q.p[1] - p.p[1]) < .01 && q.p[2] < p.p[2] && q.p[2] > p.p[2] - 1.5); assert.ok(under, `no post under the pineapple at ${p.p}`); near(p.turn ?? 0, under.turn ?? 0, 1e-6, 'turn'); }
  for (const p of ship.placed.filter(p => /^stairs\/(newel|slim|stool)/.test(p.kind))) { const n = whichDrop(...p.p); assert.ok(n === 0 || n === 1 || n === 2); }
});

test('the pedestal stands clear of the second step, which is cut round it', () => {
  for (const [part, k] of [['stairs/fwd-A', S.A], ['stairs/fwd-B', S.B], ['stairs/fwd-C', S.C], ['stairs/fwd-D', S.D], ['stairs/aft-B', S.aB], ['stairs/aft-C', S.aC]]) {
    const p = ship.byId.get(part + '/treads'), x = k.foot + PED; assert.ok(p, part);
    for (let t = p.from; t < p.to; t += 3) {
      const v = [0, 1, 2].map(i => point(ship.idx[t + i])), m = [0, 1, 2].map(i => (v[0][i] + v[1][i] + v[2][i]) / 3);
      for (const q of [...v, m]) assert.ok(!(Math.abs(q[0] - x) < .10 && Math.abs(q[1]) < .175 && q[2] > k.zs[0] + .002 && q[2] < k.zs[0] + .9), `${part}: a step runs through the pedestal at ${q.map(n => n.toFixed(2))}`);
    }
  }
});

test('the hall on the boat deck ends at its vestibules and lines their sides', () => {
  const hall = roomOf('grand-entrance'), H = z => deckZ('boat', 156) + z;
  for (const id of ['grand-port', 'grand-starboard']) { const [x0, y0, x1, y1] = roomOf(id).box; assert.ok(!inside(hall.ring, (x0 + x1) / 2, (y0 + y1) / 2), `the hall runs through ${id}`); }
  // From the hall one meets oak of its own on the side of either vestibule.
  for (const e of [1, -1]) for (const [o, d] of [[[158.6, e * 7.4, H(1.3)], [-1, 0, 0]], [[157.3, e * 5.4, H(1.3)], [0, e, 0]]]) assert.match(meets(o, d, 1.6)?.id ?? 'nothing', /^stairs\/boat\/wall-/);
  // White plating of the outside stays behind the oak and its windows.
  const y = 8.382 - .06; for (const e of [1, -1]) for (const t of here) if (t.id === 'front/entrance-house' && t.a[0] < 165.8 && t.a[0] > 155.7 && !/teak/.test(ship.materials?.[t.mat] ?? '')) assert.ok(Math.abs(t.a[1]) > y + .015 || Math.abs(t.a[1]) < 3.1, `plating at y ${t.a[1].toFixed(3)}`);
});

test('the walls of the halls follow floor and ceiling along the sheer', () => {
  // They stood level in rooms whose floor rises .12: a gap below at one end, above at the other.
  for (const [id, part] of [['grand-entrance', 'stairs/boat/wall'], ['a-entrance', 'stairs/A/wall'], ['b-first-entrance', 'stairs/B/wall']]) {
    const r = roomOf(id); r.walls.forEach((w, i) => {
      if (Math.abs(w.p[1] - w.q[1]) > .01 || w.length < 4) return; const p = ship.byId.get(`${part}-${i}`), low = new Map();
      for (let t = p.from; t < p.to; t++) { const q = point(ship.idx[t]), end = Math.abs(q[0] - w.p[0]) < .2 ? 'p' : Math.abs(q[0] - w.q[0]) < .2 ? 'q' : null; if (end) low.set(end, Math.min(low.get(end) ?? 99, q[2] - r.floor(q[0]))); }
      for (const [end, z] of low) near(z, 0, .008, `${part}-${i} over the floor at ${end}`); assert.equal(low.size, 2);
    });
  }
});

test('the bevel of a raised panel has its grain along the piece, in metres', () => {
  const s = new Ship(); s.part({id: 't', name: 't', parent: null, material: 'stairsOak', evidence: 'test', status: 'inferred'}, g => raised(g, .2, .3, 1.1, 1.9, 0)); const uv = i => [s.uv[i * 2], s.uv[i * 2 + 1]], p = i => [0, 1, 2].map(k => s.pos[i * 3 + k]); let n = 0;
  for (let t = 0; t < s.idx.length; t += 3) {
    const v = [0, 1, 2].map(k => s.idx[t + k]), q = v.map(p), N = cross(sub(q[1], q[0]), sub(q[2], q[0])), l = Math.hypot(...N); if (l < 1e-9 || Math.abs(N[1] / l) < .9 || Math.abs(N[1] / l) > .995) continue;
    const upright = Math.abs(N[0]) > Math.abs(N[2]) ? 2 : 0; if (q.some(a => Math.abs(a[1] - .004) > 1e-5 && Math.abs(a[1] - .014) > 1e-5)) continue; n++;
    for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) near(Math.abs(uv(v[a])[1] - uv(v[b])[1]), Math.abs(q[a][upright] - q[b][upright]), 1e-4, 'along the piece');
  }
  assert.ok(n >= 8, `${n} faces of the bevel`);
});

test('every carved and wrought piece is an object on the list', () => {
  const list = JSON.parse(readFileSync(new URL('../fresh/crew/props/list.json', import.meta.url), 'utf8')), names = new Set(list.objects.map(o => o.name)), used = new Set(ship.props.uses.map(u => u.name));
  for (const n of ['balustrade-bay', 'newel-drop', 'newel-finial', 'clock-surround', 'column-capital', 'beam-leaf-band', 'rail-leaf-band', 'hall-frieze', 'stair-console', 'dome-modillion', 'picture-frame-landing', 'clock-honour-glory']) {
    assert.ok(names.has(n), `${n} is not listed`); assert.ok(used.has(n), `${n} stands nowhere`); assert.ok(list.order[0].includes(n), `${n} is not in the first tier`);
  }
});

test('carving that ends below the steps leaves no loose or doubled faces', () => {
  // Two faces in one place show the back of one of them, black in the light.
  for (const id of ['stairs/fwd-E/down', 'stairs/B/well', 'stairs/D/well', 'stairs/fwd-D/well']) {
    const p = ship.byId.get(id); if (!p) continue; const seen = new Map();
    for (let t = p.from; t < p.to; t += 3) {
      const v = [0, 1, 2].map(k => point(ship.idx[t + k])), key = v.map(q => q.map(n => n.toFixed(4)).join()).sort().join('|'); assert.ok(!seen.has(key), `${id}: two faces at ${key.slice(0, 40)}`); seen.set(key, 1);
    }
  }
});
