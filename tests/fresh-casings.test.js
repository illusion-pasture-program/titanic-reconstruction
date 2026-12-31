// Holes in the decks are open, and what stands beside them stands on something.
//
// 23 December: from the turbine room one looked up at the carpet of the smoking room
// (#2254), walls of cabin passages hung over the engines (#2255), the columns of the rooms
// stood on other lines than the skeleton's (#2244), and partitions of B ran into windows,
// which had been pushed aside for them (#2198). Each is looked for in the whole ship.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {readFileSync} from 'node:fs';
import {plan, inside, deckZ, stripsAt, rooms, roomOf, itemsIn, SIDE_LEFT, DECKS, GALLEY_AIR} from '../fresh/ship/plan.mjs';
import {casingWalls, toEdge} from '../fresh/ship/casings.mjs';
import {pillarsOn, girdersUnder, linesUnder, pieces, nearest} from '../fresh/ship/steel.mjs';
import {steelUnder} from '../fresh/ship/lay.mjs';
import {CRANKED, B_WINDOWS} from '../fresh/ship/side.mjs';
import {entries} from '../fresh/ship/networks.mjs';

// The whole ship is drawn, module by module, and of each only the triangles that are asked
// about here are kept: those over an opening of a deck, those by the fan house and the smoking
// room's floor and ceiling. All of them together took more memory than a test may have.
const OPENINGS = plan.cuts.map(c => { const X = c.outline.map(p => p[0]), Y = c.outline.map(p => p[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; }), FAN = [84.5, -3.2, 88, 3.2];
const s = new Ship(), kept = [], points = new Map(); let parts = 0, kinds = 0, slats = null;
function keep() {
  for (const p of s.parts.slice(parts)) {
    const all = /^smoke\/(floor|ceiling)$/.test(p.id), boxes = /^(cabins|smoke|second|third|first|lower|dining|lounge|restaurant|baths|passage|openings|deck|upper\/platforms)/.test(p.id) && p.to > p.from ? [...OPENINGS, FAN].filter(b => p.lo[0] < b[2] && p.hi[0] > b[0] && p.lo[1] < b[3] && p.hi[1] > b[1]) : [], out = [];
    if (all || boxes.length) for (let t = p.from; t < p.to; t += 3) {
      const i = [0, 1, 2].map(k => s.idx[t + k] * 3), x = i.map(i => s.pos[i]), y = i.map(i => s.pos[i + 1]);
      if (all || boxes.some(b => Math.min(...x) < b[2] && Math.max(...x) > b[0] && Math.min(...y) < b[3] && Math.max(...y) > b[1])) for (const j of i) out.push(s.pos[j], s.pos[j + 1], s.pos[j + 2]);
    }
    if (out.length) kept.push({id: p.id, lo: p.lo, hi: p.hi, tri: Float64Array.from(out)});
  }
  parts = s.parts.length;
  // Of the objects the corners alone, and of the slatted bench its triangles.
  const K = s.kinds; if (!K) return;
  for (const k of K.parts.slice(kinds)) {
    if (!(k.to > k.from)) continue; const corners = new Set(); for (let t = k.from; t < k.to; t++) corners.add(K.idx[t] * 3);
    points.set(k.id, Float32Array.from([...corners].flatMap(i => [K.pos[i], K.pos[i + 1], K.pos[i + 2]])));
    if (!slats && k.id.startsWith('kind/prop/bench-third')) { slats = []; for (let t = k.from; t < k.to; t++) slats.push([0, 1, 2].map(j => K.pos[K.idx[t] * 3 + j])); }
  }
  kinds = K.parts.length;
}
await assemble(s, {mesh: false, each: keep}); keep();
const UP =Object.fromEntries(DECKS.map((d, i) => [d, x => DECKS.slice(i + 1).find(u => stripsAt(u, x).length)]));

// What is drawn over an opening and may be: it goes through the opening, closes it, or
// belongs to what is in it. Anything else that lies across one is a fault.
const PASSES = [
  /^stairs\//, /^cabins\/stairs/, /^second-(stair|hall|lift)/, /stair|ladder|lift|escape/i,      // stairs, ladders and lifts
  /^machinery|^engine|^turbine|^boiler|^funnel|^uptake|^vent|^openings\/(uptake|trunk|fidley)/i,   // what the casing is there for
  /^upper\/|^hatch|hatches|coaming|^cargo|^props?\//i,                                             // covers and gear of the hatches
  /^steel|^hull|^structure|^front\/|^topside|^rig|^mast/i,                                         // masts, and plating judged elsewhere
  /^baths\/court\//,                                                                               // the squash court is what its opening is for
  /^smoke\/casing-head$/,                                                                          // ledge outside the smaller opening of A
  // Smoke pipes, no walls of rooms. All flues of the great galley go below the deck (Shipbuilder 1911,
  // p. 101) and up the fourth funnel (British report): under D in the head of the engine casing, aft
  // of its open shaft, then up the turbine casing, where those of the restaurant and the bake house
  // join. The pipe of the third-class galley ends in the uptake of funnel 3. Ways between inferred.
  /^second-d-galley-flues$/, /^second-b-restaurant-galley-flue$/, /^cabins\/D\/d-bake\/flue$/, /^cabins\/F\/f-third-galley\/flue$/,
];
// The wall of the electric bath on F stands .22 inside the forward edge of uptake 2: the
// plan of F has it so. Which of the two readings is out is unresolved. No more than that.
const KNOWN = {'F Uptake 2: cabins/F/way-6': 8};
const ROOMS = /^(cabins|smoke|second|third|first|lower|dining|lounge|restaurant|baths|passage|openings|deck)/;

function across(kinds, deep = .2) {
  const cuts = plan.cuts.filter(c => kinds.includes(c.kind)).map(c => { const X = c.outline.map(p => p[0]), Y = c.outline.map(p => p[1]); return {c, box: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)], z: deckZ(c.deck, (c.a + c.b) / 2), up: UP[c.deck]((c.a + c.b) / 2)}; });
  const hit = new Map();
  for (const p of kept) {
    if (!ROOMS.test(p.id) || PASSES.some(r => r.test(p.id))) continue;
    const near = cuts.filter(({box, z}) => p.lo[0] < box[2] && p.hi[0] > box[0] && p.lo[1] < box[3] && p.hi[1] > box[1] && p.lo[2] < z + 4 && p.hi[2] > z - .5); if (!near.length) continue;
    for (let t = 0; t < p.tri.length; t += 9) {
      const v = [0, 3, 6].map(k => [p.tri[t + k], p.tri[t + k + 1], p.tri[t + k + 2]]);
      for (const {c, box, up} of near) {
        if (Math.max(v[0][0], v[1][0], v[2][0]) < box[0] || Math.min(v[0][0], v[1][0], v[2][0]) > box[2] || Math.max(v[0][1], v[1][1], v[2][1]) < box[1] || Math.min(v[0][1], v[1][1], v[2][1]) > box[3]) continue;
        const u = [0, 1, 2].map(k => v[1][k] - v[0][k]), w = [0, 1, 2].map(k => v[2][k] - v[0][k]), area = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
        let k = 0; for (let i = 0; i < 5; i++) for (let j = 0; j < 5 - i; j++) {
          const f = (i + 1 / 3) / 5, g = (j + 1 / 3) / 5, q = [0, 1, 2].map(m => v[0][m] + u[m] * f + w[m] * g);
          if (q[2] > deckZ(c.deck, q[0]) - .1 && q[2] < (up ? deckZ(up, q[0]) - .1 : deckZ(c.deck, q[0]) + 2.3) && inside(c.outline, q[0], q[1]) && toEdge(c.outline, q) > deep
            // A ceiling, and the beams over it, may close the opening at its head, unless the next deck is open there too.
            && (!up || q[2] < deckZ(up, q[0]) - .75 || plan.cuts.some(h => h.deck === up && inside(h.outline, q[0], q[1]) && toEdge(h.outline, q) > deep))) k++;
        }
        if (k) { const key = `${c.deck} ${c.name}: ${p.id}`; hit.set(key, (hit.get(key) ?? 0) + area * k / 15); }
      }
    }
  }
  return [...hit].filter(([k, a]) => a > (KNOWN[k] ?? .3)).map(([k, a]) => `${k} ${a.toFixed(1)} m2`).sort();
}

test('no wall, floor or ceiling of a room lies across a casing, uptake, hatch or shaft', () => {
  assert.deepEqual(across(['well', 'cargo', 'shaft', 'light']), []);
});

test('nor across the wells of the lifts and stairs', () => {
  assert.deepEqual(across(['lift', 'stairs']), []);
});

test('one looks up from the turbine room past the smoking room', () => {
  for (const id of ['smoke/floor', 'smoke/ceiling']) {
    const p = kept.find(p => p.id === id), d = id.endsWith('floor') ? 'A' : 'boat', holes = plan.cuts.filter(c => c.deck === d && c.kind === 'well' && c.b > p.lo[0] && c.a < p.hi[0]); let bad = 0; assert.ok(holes.length, 'no casing goes through ' + d);
    for (let t = 0; t < p.tri.length; t += 9) { const m = [0, 1].map(a => (p.tri[t + a] + p.tri[t + 3 + a] + p.tri[t + 6 + a]) / 3); if (holes.some(h => inside(h.outline, ...m) && toEdge(h.outline, m) > .15)) bad++; }
    assert.equal(bad, 0, id + ' closes the casing');
  }
});

test('the plating of every casing stands on the deck, not in the opening', () => {
  let n = 0;
  for (const d of DECKS) for (const w of casingWalls(d, {bare: true})) {
    n++; const l = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]), out = [(w.q[1] - w.p[1]) / l * .15, (w.p[0] - w.q[0]) / l * .15];
    for (const t of [.05, .5, .95]) { const m = [w.p[0] + (w.q[0] - w.p[0]) * t + out[0], w.p[1] + (w.q[1] - w.p[1]) * t + out[1]]; assert.ok(!plan.cuts.some(c => c.deck === d && c.kind !== 'pool' && inside(c.outline, ...m) && toEdge(c.outline, m) > .03), `${d} ${w.name} at ${m.map(v => v.toFixed(2))} hangs over an opening`); }
  }
  assert.ok(n > 60, n + ' pieces of casing');
});

// --- girders and pillars ---------------------------------------------------------------------------
const BELOW = {A: 'B', B: 'C', C: 'D', D: 'E', E: 'F', F: 'G'};
// The lines of the ship lie .7 apart between F and G by her own midship section.
const REACH = .75;
const bulkheads = plan.bulkheads.map(b => ({x: (b.a[0] + b.b[0]) / 2}));
function carried(d, x, y) {
  const b = BELOW[d]; if (!b || d === 'G') return 'the bottom';
  if (pillarsOn(b, x - .1, x + .1).some(p => Math.abs(p.y - y) < REACH)) return 'pillar';
  if (girdersUnder(d, x - .2, x + .2).some(g => Math.abs(g.y - y) < REACH)) return 'girder';
  if (bulkheads.some(k => Math.abs(k.x - x) < .5)) return 'bulkhead';
  // The beam that closes the end of a well, from a girder on one side of the well to one on the
  // other: post 123A of the third-class entrance stands on it in RMG 20508. The strength of that
  // beam is not known; that it carries the post is inferred from the picture.
  if (plan.cuts.some(c => c.deck === d && c.kind === 'stairs' && (Math.abs(c.b - x) < .15 || Math.abs(c.a - x) < .15) && y > c.lo && y < c.hi && [c.lo, c.hi].every(e => girdersUnder(d, x - .2, x + .2).some(g => Math.abs(g.y - e) < .15))) && steelUnder(d).beams.some(b => Math.abs(b.x - x) < .02 && b.y0 < y - 2.7 && b.y1 > y + 2.7)) return 'end beam of a well';
  const toWall = w => { const e = [w.q[0] - w.p[0], w.q[1] - w.p[1]], l = e[0] ** 2 + e[1] ** 2, t = l ? Math.max(0, Math.min(1, ((x - w.p[0]) * e[0] + (y - w.p[1]) * e[1]) / l)) : 0; return Math.hypot(x - w.p[0] - e[0] * t, y - w.p[1] - e[1] * t); };
  // Half a metre: the measured column at 33F stands that far past the end of its wall on E.
  if (plan.houses[b]?.walls.some(w => toWall(w) < .5) || casingWalls(b, {bare: true}).some(w => toWall(w) < .5)) return 'wall';
}

test('every pillar of the skeleton stands on a pillar, a girder, a bulkhead or a wall', () => {
  const loose = [];
  for (const d of ['B', 'C', 'D', 'E']) for (const p of pillarsOn(d)) if (!carried(d, p.x, p.y)) loose.push(`${p.id} y ${p.y}`);
  assert.deepEqual(loose, []);
});

test('columns of the rooms are the pillars of the skeleton', () => {
  const IS = /^(dining\/(post|reception-post)|second\/(diningColumn|libraryColumn|smokeColumn|ironPost|thinPost|capPost))$/;
  const all = s.placed.filter(p => IS.test(p.kind)), P = pieces('pillar').map(p => p.path[0]); assert.ok(all.length > 100, all.length + ' columns');
  for (const c of all) assert.ok(P.some(q => Math.abs(q[2] - c.p[2]) < .3 && Math.hypot(q[0] - c.p[0], q[1] - c.p[1]) < .02), `${c.kind} at ${c.p.map(v => v.toFixed(2))} is no pillar of the ship`);
  // And none of hers is left out of a room that shows them.
  for (const id of ['d-second', 'c-library', 'b-second-smoke', 'd-reception', 'f-third-dining-aft', 'f-third-dining-forward', 'c-3general', 'c-3smoke', 'd3-promenade']) { const r = roomOf(id), n = pillarsOn(r.d, r.box[0], r.box[2]).filter(p => inside(r.ring, p.x, p.y)).length; assert.equal(all.filter(c => Math.abs(c.p[2] - r.z) < 1 && inside(r.ring, c.p[0], c.p[1])).length, n, id); }
});

test('a room of the second class shows the girder of the next', () => {
  // The outer line of the saloon goes no higher: H1601 and H1602 show the ceilings over it without (#2762).
  assert.deepEqual(linesUnder('C', 50, 54), [-7.34, -3.14, 3.14, 7.34], 'under C');
  for (const d of ['A', 'B']) assert.deepEqual(linesUnder(d, 50, 54), [-3.14, 3.14], 'under ' + d);
  assert.deepEqual(linesUnder('C', 153, 160), [-5.73, 5.73], 'over the reception room');
  assert.deepEqual(linesUnder('C', 125, 135), [-8.88, -3.13, 3.13, 8.88], 'over the saloon, in line with its screens');
});

// Columns with no pillar of the ship at their place. A new one has to be looked into.
test('columns that are joiner’s work, or unresolved, are known by name', () => {
  const P = pieces('pillar').map(p => p.path[0]), own = {};
  for (const c of s.placed) if (/(column|post|pillar)$/i.test(c.kind) && !/lamp|bed|newel/i.test(c.kind) && c.p[2] > 5 && !P.some(q => Math.abs(q[2] - c.p[2]) < .3 && Math.hypot(q[0] - c.p[0], q[1] - c.p[1]) < .02)) own[c.kind] = (own[c.kind] ?? 0) + 1;
  assert.deepEqual(own, {
    'baths/gym-column': 3,   // the gymnasium, a deck house: over a wall of A
    'prop/voltmeter-pillar': 1, // the stand of the main voltmeters at the switchboard: breast high, it carries instruments
    'ways/post': 66,         // posts of the rails round the openings of the crew's stairs: rail high, they carry no deck. 56 more stood round the firemen's spirals until their rail was made one with the stair (firemen-spirals.mjs)
    'second/hallColumn': 2,  // corners of the after stair; those of the main stair are part of its newels
  });
});

// --- third class: furniture by the photographs of Olympic -------------------------------------------
const THIRD_ROOMS = ['f-third-dining-aft', 'f-third-dining-forward', 'c-3general', 'c-3smoke'];
test('the third-class saloons seat 473, at tables athwart the ship', () => {
  const all = THIRD_ROOMS.slice(0, 2).flatMap(id => itemsIn(id)); assert.equal(all.filter(i => i.kind === 'spindle').length, 473);
  const tables = all.filter(i => /^refectory/.test(i.kind)), athwart = tables.filter(i => Math.abs(Math.sin(i.angle)) > .99); assert.deepEqual([tables.length, athwart.length], [48, 44]); // RMG 20506; one a side stands fore and aft in each saloon
});

test('tables, benches and chairs of the third class stand clear of posts, walls, doors and each other', () => {
  const box = (i, by = 0) => { const a = i.angle, l = i.length / 2 - by, b = i.breadth / 2 - by, c = Math.cos(a), s = Math.sin(a); return [[-l, -b], [l, -b], [l, b], [-l, b]].map(([u, v]) => [i.x + u * c - v * s, i.y + u * s + v * c]); };
  const apart = (P, Q) => [P, Q].some(R => R.some((p, k) => { const q = R[(k + 1) % R.length], n = [q[1] - p[1], p[0] - q[0]], on = S => S.map(v => v[0] * n[0] + v[1] * n[1]); return Math.min(...on(P)) > Math.max(...on(Q)) || Math.min(...on(Q)) > Math.max(...on(P)); }));
  const bad = [];
  for (const id of THIRD_ROOMS) {
    const r = roomOf(id), all = itemsIn(id), posts = pillarsOn(r.d, r.box[0], r.box[2]).filter(p => inside(r.ring, p.x, p.y)); assert.ok(all.length > 40 && posts.length >= 7, id);
    all.forEach((i, n) => {
      for (const v of box(i, .04)) if (!inside(r.ring, ...v)) bad.push(`${i.id} passes the wall`);
      // A double bench stands about its posts, and a chair is pushed in under its table.
      // The top of a table on one foot reaches over the edge of a bench by .2 (RMG 20507), no more.
      if (i.kind !== 'settle') for (const p of posts) { const o = {x: p.x, y: p.y, angle: 0, length: .13, breadth: .13}; if (!apart(box(i), box(o))) bad.push(`${i.id} stands in ${p.id}`); }
      for (const j of all.slice(n + 1)) if (!(/spindle/.test(i.kind + j.kind) && /refectory|cards/.test(i.kind + j.kind)) && !(/settle/.test(i.kind + j.kind) && /cards/.test(i.kind + j.kind) && apart(box(i, .11), box(j, .11))) && !apart(box(i, .02), box(j, .02))) bad.push(`${i.id} and ${j.id}`);
    });
    for (const w of r.walls) for (const o of w.openings.filter(o => o.type === 'door')) {
      const e = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length], m = (o.a + o.b) / 2, way = {x: w.p[0] + e[0] * m - e[1] * .4, y: w.p[1] + e[1] * m + e[0] * .4, angle: Math.atan2(e[1], e[0]), length: o.b - o.a, breadth: .8};
      for (const i of all) if (!apart(box(i), box(way))) bad.push(`${i.id} before a door`);
    }
  }
  assert.deepEqual(bad, []);
});

test('the light and air trunk before the turbine casing goes through the boat deck', () => {
  const c = plan.cuts.filter(c => c.name === 'Light and air trunk'); assert.deepEqual(c.map(c => c.deck), ['boat']);
  const under = roomOf('a-smoke-light').box, over = roomOf('boat-smoke-light').box; assert.deepEqual([over[0], over[2]], [under[0], under[2]]); assert.equal(roomOf('fan-forward').box[0], over[2]);
  assert.ok(plan.houses.boat.walls.some(w => w.p[0] === c[0].b && w.q[0] === c[0].b && Math.abs(w.p[1] - w.q[1]) > 6));
});

test('the light and air trunk to the galley stands on its run of the ventilation list, on three decks', () => {
  const run = JSON.parse(readFileSync(new URL('../fresh/crew/runs/ventilation.json', import.meta.url), 'utf8')).groups.flatMap(g => g.entries).find(e => e.id === GALLEY_AIR.run); assert.ok(run, 'the run is in the list');
  assert.deepEqual([GALLEY_AIR.x, GALLEY_AIR.deep, GALLEY_AIR.broad], [run.path[0][0], ...run.size]);
  const cuts = plan.cuts.filter(c => c.name === 'Light and air trunk to the galley'); assert.deepEqual(cuts.map(c => c.deck).sort(), ['A', 'B', 'boat']);
  for (const c of cuts) {
    assert.ok(Math.abs(c.b - run.path[0][0] - run.size[0] / 2) < 1e-6 && c.a < run.path[0][0] - run.size[0] / 2 + .09 && c.hi - c.lo === run.size[1], c.deck);
    const r = roomOf(c.deck.toLowerCase() + '-galley-light'); assert.ok(r.walls.length === 4 && r.walls.every(w => !w.open.length && !w.openings.length), c.deck + ' is closed');
  }
  for (const id of ['a-after-entrance', 'b-reception']) { const r = roomOf(id); assert.ok(!inside(r.ring, 85.65, 0) && r.walls.every(w => !w.open.length), id); for (const i of itemsIn(id)) assert.ok(!(i.x - i.breadth / 2 < 86.1 && Math.abs(i.y) < 2.2), i.id + ' stands in the trunk'); }
});

test('no gap is open under the front of the fan house and under the trunk before it', () => {
  // Rays aft and inboard, .4 over the boat deck: under the raised floor of the house, .93 up.
  const hit = (o, k, to) => kept.some(p => {
    if (!/^cabins\/|^upper\/platforms/.test(p.id) || [0, 1, 2].some(j => j === k ? p.hi[j] < Math.min(o[k], to) || p.lo[j] > Math.max(o[k], to) : p.lo[j] > o[j] || p.hi[j] < o[j])) return false;
    const [u, v] = [0, 1, 2].filter(j => j !== k), P = p.tri;
    for (let t = 0; t < P.length; t += 9) {
      const [a, b, c] = [t, t + 3, t + 6], D = (P[b + u] - P[a + u]) * (P[c + v] - P[a + v]) - (P[c + u] - P[a + u]) * (P[b + v] - P[a + v]); if (Math.abs(D) < 1e-9) continue;
      const m = ((o[u] - P[a + u]) * (P[c + v] - P[a + v]) - (P[c + u] - P[a + u]) * (o[v] - P[a + v])) / D, n = ((P[b + u] - P[a + u]) * (o[v] - P[a + v]) - (o[u] - P[a + u]) * (P[b + v] - P[a + v])) / D;
      if (m < 0 || n < 0 || m + n > 1) continue; const w = P[a + k] + m * (P[b + k] - P[a + k]) + n * (P[c + k] - P[a + k]); if (w >= Math.min(o[k], to) && w <= Math.max(o[k], to)) return true;
    }
    return false;
  });
  for (const y of [-2.9, -2.6, -1.1, .1, 1.1, 2.6, 2.9]) assert.ok(hit([87, y, deckZ('boat', 85.7) + .4], 0, 85.1), 'open below the wall at y ' + y);
  for (const k of [-1, 1]) assert.ok(hit([85.7, 2.8 * k, deckZ('boat', 85.7) + .4], 1, 2 * k), 'the side of the trunk is open');
});

test('the third-class rooms draw no duct, pipe or cable that is not a run of the ship', () => {
  const runs = JSON.parse(readFileSync(new URL('../fresh/crew/runs/ventilation.json', import.meta.url), 'utf8')).groups.flatMap(g => g.entries);
  const air = s.parts.filter(p => /^second-(third|3|smoke|general)/.test(p.parent ?? '') && /trunk|duct|pipe|cable/i.test(p.id + ' ' + p.name));
  // By `net`, and in any list of the ship: the saloon also has a waste pipe and cables.
  const ids = new Set(entries().map(e => e.id)); assert.ok(air.length > 2);
  for (const p of air) assert.ok(p.net?.length && p.net.every(n => ids.has(n)), `${p.id} names no run`);
  if (!runs.some(r => r.id === 'air/duct/third-saloon-forward')) assert.ok(!s.parts.some(p => /-air$/.test(p.id) && /Third-class|third/i.test(p.parent ?? '')), 'the trunk of the forward saloon waits for its run');
});

test('posts of the third class have the thickness of the photographs, and the slats look out', () => {
  const at = (deck, lo, hi) => pillarsOn(deck, lo, hi).map(p => p.size.d);
  // The outer line. The two at 5F, 3 m out, are behind the camera's left edge and not judged.
  const line = pillarsOn('F', 131.7, 148.2).filter(p => Math.abs(p.y) > 8 && inside(roomOf('f-third-dining-forward').ring, p.x, p.y)); assert.ok(line.length === 16 && line.every(p => p.size.d === .12));
  assert.ok(at('C', 7.7, 18.6).length >= 14 && pillarsOn('C', 7.7, 18.6).filter(p => ['c-3smoke', 'c-3general'].some(id => inside(roomOf(id).ring, p.x, p.y))).every(p => p.size.d === .07));
  // Slats turned inside out enclose less than nothing, and are black in the picture.
  let v = 0; assert.ok(slats?.length > 2);
  for (let i = 0; i < slats.length; i += 3) { const [a, b, c] = slats.slice(i, i + 3); v += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; }
  assert.ok(v > .012, `the bench encloses ${v.toFixed(4)} m3`);
});

// --- windows of B ----------------------------------------------------------------------------------
test('every window of B stands where the photographs have it, and no partition ends on one', () => {
  assert.deepEqual(SIDE_LEFT, []);
  const side = plan.houses.B.walls.filter(w => w.p[1] === w.q[1] && Math.abs(w.p[1]) > 13.5), wins = side.filter(w => w.opening && w.opening.type !== 'door'); assert.ok(wins.length > 80, wins.length + ' windows');
  for (const w of wins.filter(w => w.p[1] < 0 && w.opening.status === 'photograph')) { const x = (w.opening.start + w.opening.end) / 2; assert.ok(B_WINDOWS.some(b => Math.abs(b.x - x) < .006), `a window at ${x.toFixed(2)} was moved`); }
  for (const w of plan.houses.B.walls) for (const e of [w.p, w.q]) if (Math.abs(e[1]) > 13.5 && Math.abs(w.p[1] - w.q[1]) > .1) assert.ok(!wins.some(o => Math.sign(o.p[1]) === Math.sign(e[1]) && e[0] > o.opening.start - .05 && e[0] < o.opening.end + .05), `a partition ends on the window at ${e.map(v => v.toFixed(2))}`);
});

test('a partition that gives way leaves both its rooms closed', () => {
  const C = CRANKED.filter((c, i) => CRANKED.findIndex(o => o.x === c.x && o.y === c.y) === i); assert.equal(C.length, 30);
  for (const c of C) {
    assert.ok(Math.abs(c.to - c.x) < .3 && Math.abs(c.y - c.knee) < .51);
    const both = rooms.filter(r => r.d === 'B' && r.ring.some(p => p[0] === c.to && p[1] === c.y)); assert.ok(both.length === 2, `${c.x}: ${both.map(r => r.id)}`);
    for (const r of both) { const R = roomOf(r.id), slant = R.walls.find(w => Math.abs(w.p[0] - w.q[0]) > .02 && Math.abs(w.p[1] - w.q[1]) > .4); assert.ok(slant && !slant.open.length, r.id + ' stands open at the slant'); }
  }
});

test('nothing stands in the slant of a partition', () => {
  const C = CRANKED.filter((c, i) => CRANKED.findIndex(o => o.x === c.x && o.y === c.y) === i), bad = new Set();
  for (const p of s.placed) {
    // The frame of the window touches the pier; the leaves of a plant touch the wall.
    if (/window|planter/.test(p.kind)) continue;
    const near = C.filter(c => Math.sign(c.y) === Math.sign(p.p[1]) && Math.hypot(p.p[0] - c.x, p.p[1] - c.y) < 2.6 && Math.abs(p.p[2] - deckZ('B', c.x)) < 2.5); if (!near.length) continue;
    const P = points.get('kind/' + p.kind), a = Math.cos(p.turn), b = Math.sin(p.turn); assert.ok(P, p.kind + ' was not kept');
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i] * p.scale[0], y = P[i + 1] * p.scale[1], q = [p.p[0] + x * a - y * b, p.p[1] + x * b + y * a, p.p[2] + P[i + 2] * p.scale[2]];
      for (const c of near) { const u = (q[1] - c.knee) / (c.y - c.knee), up = q[2] - deckZ('B', q[0]); if (up > .01 && up < 2.3 && u > 0 && u < .88 && Math.abs(q[0] - c.x - (c.to - c.x) * u) < .03) bad.add(`${p.kind} at ${p.p.map(v => v.toFixed(2))}`); }
    }
  }
  assert.deepEqual([...bad], []);
});

test('columns stand on numbered frames', () => {
  // One between two frames stands on a carling; fresh-steel tests that it does.
  for (const p of pieces('pillar')) if (/^steel\/pillar\/[A-F]\//.test(p.id) && !p.on) assert.ok(Math.abs(nearest(p.path[0][0]).off) < .01, p.id);
});
