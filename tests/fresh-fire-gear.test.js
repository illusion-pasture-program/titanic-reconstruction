// The fire service: each hydrant hangs on the fire main from the pump to its valve, is reached
// from a passage, blocks no door and stands in nothing. The places are made by
// fresh/crew/tools/fire-gear-runs.mjs, the evidence is fresh/crew/props/hydrant-deck.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import {frameX,rooms, roomAt, roomOf} from '../fresh/ship/plan.mjs';
import {entries, lineOf} from '../fresh/ship/networks.mjs';
import {pictured} from '../fresh/crew/owed.mjs';
import {atDoor, atLeaf, boardsOf, boxesOf, wanted} from '../fresh/crew/tools/fire-gear-runs.mjs';
import {DECKS, HOSE, beyond, hoseWays, indoors as withHose} from '../fresh/crew/tools/fire-reach.mjs';
import {places, gear} from '../fresh/ship/trades/fire-gear.mjs';

const byId = new Map(entries().map(e => [e.id, e])), show = a => a.length ? `${a.length}: ${a.slice(0, 15).join('; ')}` : '', len = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const s = new Ship(); await assemble(s, {mesh: false}); // the whole ship: with some modules only, a cup rack and a bell board that two boxes stood in went unseen
const indoors = places.filter(p => p.kind !== 'deck'), all = [...boxesOf(s), ...boardsOf(entries())], mine = /hydrant-|hose-|extinguisher-cone|fire-bucket/;
const cls = {boat: 14, A: 15, B: 4}; // read from the plans and the photographs

test('every deck has its hydrants, those of the weather decks where the plans and photographs have them', () => {
  const n = {}, open = {}; for (const p of places) { n[p.deck] = (n[p.deck] ?? 0) + 1; if (p.kind === 'deck' && !p.where) open[p.deck] = (open[p.deck] ?? 0) + 1; }
  assert.deepEqual(open, cls); assert.deepEqual(places.filter(p => p.where && !/well/.test(p.where)).map(p => p.where).sort(), ['forecastle', 'forecastle', 'poop', 'poop']);
  for (const d of ['B', 'C', 'D', 'E', 'F', 'G']) assert.ok(n[d] >= 5, `${d}: ${n[d]}`);
  for (const post of ['17A', '45A']) assert.ok(places.some(p => p.deck === 'A' && p.side === 'p' && Math.abs(p.at[0] - frameX(post)) < .2), `${post}, seen in the photographs of Titanic`);
});

test('each hangs on the salt water main, from the pump to its valve, with no gap', () => {
  const bad = [];
  for (const p of places) {
    const end = lineOf(p.pipe).line.at(-1); if (len(end, p.at) > .03) bad.push(`${p.id}: its pipe ends ${len(end, p.at).toFixed(2)} m off`);
    let e = byId.get(p.id), n = 0; const seen = []; while (e && !/pump/.test(e.id) && n++ < 40) { seen.push(e.id); const up = [e.from ?? []].flat().find(f => byId.has(f)); if (!up) break; const next = byId.get(up);
      if (e.path && next.path) { const a = lineOf(e.id).line[0], w = lineOf(up); let near = Infinity; for (let i = 1; i < w.line.length; i++) { const u = w.line[i - 1], d = w.line[i].map((v, k) => v - u[k]), q = d.reduce((t, v) => t + v * v, 0) || 1, t = Math.max(0, Math.min(1, d.reduce((t, v, k) => t + v * (a[k] - u[k]), 0) / q)); near = Math.min(near, len(a, u.map((v, k) => v + d[k] * t))); } if (near > .12) bad.push(`${e.id} begins ${near.toFixed(2)} m off ${up}`); }
      e = next; }
    if (!e || !/pump/.test(e.id)) bad.push(`${p.id} ends at ${seen.at(-1)}, no pump`);
  }
  assert.equal(show([...new Set(bad)]), '');
});

test('each is drawn whole: valve, hose and nozzle, and the box in the first and second class', () => {
  const kinds = new Map(); for (const p of s.placed) if (mine.test(p.kind)) { const k = p.kind.replace(/^prop\//, '').replace(/@.*/, ''); kinds.set(k, (kinds.get(k) ?? 0) + 1); }
  assert.equal(kinds.get('hydrant-deck'), places.length - indoors.length); assert.ok(kinds.get('hydrant-valve') >= indoors.length); assert.ok(kinds.get('hose-canvas') >= indoors.length);
  assert.equal(kinds.get('hose-box'), indoors.filter(p => p.kind === 'box').length); for (const p of indoors) assert.equal(p.kind === 'box', ['first', 'second'].includes(p.cls), p.id);
  assert.equal(kinds.get('extinguisher-cone') + kinds.get('fire-bucket'), gear.length); for (const g of gear) assert.equal(g.status, 'sister', g.id);
});

test('each hangs on a wall by a passage, clear of every door, and none in a room known from a photograph', () => {
  const bad = [], way = /passage|corridor|companion|alley|landing|lobby|circulation|entrance/i;
  for (const p of [...indoors, ...gear]) {
    const [x, y] = p.face ?? p.at, c = Math.cos(p.turn), n = Math.sin(p.turn), r = roomAt(p.deck, x + c * .4, y + n * .4), R = r && roomOf(r.id); if (r && pictured(r)) bad.push(`${p.id}: in ${r.id}`); if (r && !way.test(`${r.name} ${r.purpose}`)) bad.push(`${p.id}: opens on ${r.id}`);
    let wall = Infinity; for (const Q of rooms.filter(q => q.d === p.deck).map(q => roomOf(q.id)).filter(Q => x > Q.box[0] - 1 && x < Q.box[2] + 1 && y > Q.box[1] - 1 && y < Q.box[3] + 1)) for (const w of Q.walls) {
      const u = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length], t = (x - w.p[0]) * u[0] + (y - w.p[1]) * u[1], off = Math.abs((x - w.p[0]) * u[1] - (y - w.p[1]) * u[0]); if (t > 0 && t < w.length && !w.open.some(([a, b]) => t > a && t < b)) wall = Math.min(wall, off);
      if (off < .4) for (const o of w.openings) if (o.type === 'door' && t > o.a - .16 && t < o.b + .16) bad.push(`${p.id}: before a door of ${Q.id}`);
    }
    if (p.kind === 'box' || p.kind === 'open') { const o = atDoor(p.deck, [x, y], [c, n], [-n, c]); if (o) bad.push(`${p.id}: in the way to the door of ${o}, less than .60 left (our measure, inferred)`); const l = atLeaf(p.deck, [x, y], [c, n], [-n, c]); if (l) bad.push(`${p.id}: stops the leaf of ${l.id} at ${l.angle} degrees`); }
    if (wall > .08) bad.push(`${p.id}: ${wall.toFixed(2)} m from any wall`); void R;
  }
  assert.equal(show([...new Set(bad)]), '');
});

// The open form of a collapsible carries, since 26 December, the oars her men pull once she is afloat, hidden until
// then: her box is 10.8 by 8.5 m. On deck she lies where the covered form does, and that one is asked.
test('none stands in another thing', () => {
  assert.ok(all.filter(b => /^prop\/lifeboat-collapsible/.test(b.kind) && !/cover=false/.test(b.kind)).length >= 4, 'the collapsibles as they lie are asked');
  const own = all.filter(b => mine.test(b.kind)), rest = all.filter(b => !mine.test(b.kind) && !/^prop\/(rail|boat-falls|lifeboat-collapsible@cover=false)|rail/.test(b.kind)), bad = [], cell = new Map(), key = (x, y) => Math.floor(x / 4) + '/' + Math.floor(y / 4);
  for (const b of rest) for (let i = Math.floor(b.lo[0] / 4); i <= Math.floor(b.hi[0] / 4); i++) for (let j = Math.floor(b.lo[1] / 4); j <= Math.floor(b.hi[1] / 4); j++) (cell.get(i + '/' + j) ?? cell.set(i + '/' + j, []).get(i + '/' + j)).push(b);
  for (const b of own) for (const o of cell.get(key(b.o[0], b.o[1])) ?? []) if ([0, 1, 2].every(i => Math.min(b.hi[i], o.hi[i]) - Math.max(b.lo[i], o.lo[i]) > .012)) bad.push(`${b.kind} in ${o.kind} at ${b.o.map(v => v.toFixed(2))}`);
  assert.equal(show([...new Set(bad)]), '');
});

// The law of 1912 asked for a hose that serves any part of the ship (Merchant Shipping Act 1894, s. 285
// and s. 432), so the goal is that one hose of 60 ft, led through the doors and down the stairs, comes to
// every room. BEYOND is no goal: it is what is still out of reach, by name with the reason, and may only
// shrink. Until 26 December it was a count, taken with a hose that slipped past door posts through walls
// and knew no stair: E and F change for that, not for a hydrant. Metres: node fresh/crew/tools/fire-reach.mjs
const GOAL = 0, BEYOND = [
  // No door, hatch or stair to them is on the plan. How they were entered is not known.
  ['tanks, fan, lifts and an enclosure whose use is not known', 'c-engine-tank-starboard c-engine-tank-port c-restaurant-fan c-restaurant-lifts d3-stock f-third-no3-port-ae'],
  ['its stair comes up from the A.E. enclosure on F, which has no door', 'e-forward-ash-place'],
  ['peaks and chain locker, entered from above', 'd-fore-store e-fore-store f-peak-store g-fore-store g-chain-locker g-aft-stern-store'],
  ['stores and shops beside the engine rooms, no door to them on the plan', 'g-flour g-discharge-recess-port g-discharge-recess-starboard g-workshop g-engineers-starboard g-brine-tank g-paint g-engine-oil-tank-room g-engineers-port'],
  // Two hoses joined reach these. No hydrant slid along its own wall, clear of doors, comes near enough without
  // passing a bulkhead or leaving another room behind, and no source shows one more.
  ['past the end of the hydrants at the stern and at the stem', 'c-aft-store c-plumber c-deckmen c-lamp-keeper e-seamen-wash-place e-seamen-water-closets'],
  ['between the hydrants at x 61 and 110, starboard on E', 'cabin-e-70 cabin-e-72 cabin-e-73 cabin-e-74 cabin-e-75 cabin-e-76 cabin-e-77 cabin-e-78'],
  ['between the hydrants at x 74 and 111, port on F', 'f-engineers-port-wc-2 f-engineers-port-wc-1 f-three-assistant-refrigerating-engineers-quarters f-fourth-engineers-quarters f-engineers-port-three-assistant-lower-room f-engineers-port-two-assistant-upper-room f-sixth-engineers-quarters f-fifth-engineers-quarters f-engineers-port-two-assistant-el-labelled-room f-engineers-port-two-dk-labelled-room'],
  ['inner rooms behind others: the Turkish bath, the third-class pantry and its shops', 'f-turkish-temperate f-hot-air f-turkish-hot f-turkish-steam f-butchers-shop f-potato-washing-place f-third-pantry-starboard-c-compartment'],
  ['less than 1.5 m too far', 'b-restaurant-wine-room e-chef-quarters e-barman-quarters e-stewards-wc-aft-large-1 e-stewards-wc-aft-large-2 e-midship-stewards-wc-1'],
].flatMap(([why, ids]) => ids.split(' ').map(id => [id, why]));
test('the rooms beyond one hose are those written down, and no more', t => {
  const all = withHose(), known = new Map(BEYOND), out = DECKS.flatMap(d => { const o = beyond(d, all, wanted(d)); if (o.length > GOAL) t.diagnostic(`${d}: ${o.length} beyond one hose, the goal is ${GOAL}`); return o; });
  assert.equal(known.size, 59); assert.equal(known.size, BEYOND.length);
  assert.deepEqual(out.filter(r => !known.has(r.room)).map(r => `${r.room} ${r.way.toFixed(1)} by ${r.by}`), []);
  const now = new Set(out.map(r => r.room)); assert.deepEqual([...known.keys()].filter(id => !now.has(id)), [], 'in reach now: take them off the list');
});
test('a hose goes through no wall, and down a stair', () => {
  // The paint store of G has one door, to the oil tank room, and that room none to the engine room beside it.
  const by = (d, at) => hoseWays(d, [{id: 'x', deck: d, at, turn: 0}]), paint = by('G', [90, 6]);
  assert.equal(paint.get('g-paint').way, Infinity); assert.equal(paint.get('g-engine-oil-tank-room').way, Infinity);
  assert.ok(by('G', [94, 10]).get('g-paint').way < 6, 'its door is a way');
  // The post office on G has no door to a passage: only the stair from F.
  const mail = withHose().filter(p => p.id === 'salt/hydrant/F-s-2'); assert.equal(mail.length, 1);
  assert.ok(hoseWays('G', mail).get('g-post-office').way < HOSE); assert.equal(hoseWays('G', withHose().filter(p => p.deck === 'G' && p.at[0] > 200)).get('g-chain-locker').way, Infinity);
});

test('the far forms are light', async () => {
  const names = ['hydrant-deck', 'hydrant-valve', 'hose-canvas', 'hose-box', 'extinguisher-cone', 'fire-bucket'], props = await loadProps({only: names});
  for (const n of names) for (const more of n === 'hydrant-valve' ? [{}, {foot: true, cap: false}] : [{}]) { const m = props.make(new Ship(), n, {with: {form: 'far', ...more}}); assert.ifError(m.error); assert.ok(m.tris > 0 && m.tris < 60, `${n}: ${m.tris}`); }
});
