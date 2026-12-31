// The signs of the ship: fresh/ship/signs.mjs, signs-rule.mjs, trades/signs.mjs,
// crew/tools/signs-fit.mjs. Finds and rules: fresh/crew/briefs/signs.md.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {plan, rooms, roomOf, roomAt, deckZ} from '../fresh/ship/plan.mjs';
import {all, doors, together, landing, RULES, EVIDENCE} from '../fresh/ship/signs-rule.mjs';
import {WORDS, wordsOf} from '../fresh/ship/signs.mjs';
import {hangs, leadOf, leads, single} from '../fresh/ship/trades/signs.mjs';
import {CASE, free, growing} from '../fresh/crew/tools/signs-hang.mjs';
import {known, readable, sizeOf} from '../fresh/ship/props/ship-sign.mjs';
import {numberOf} from '../fresh/ship/door-numbers.mjs';
import {classOf} from '../fresh/crew/owed.mjs';
import {entries} from '../fresh/ship/networks.mjs';

const json = f => JSON.parse(readFileSync(process.env.FRESH_SIGNS ? `${process.env.FRESH_SIGNS}/${f}` : new URL(`../fresh/crew/runs/${f}`, import.meta.url), 'utf8'));
const L = all(), H = hangs(), FIT = json('signs.json'), WAYS = json('signs-routes.json');
const LEAVES = doors(), facing = s =>[Math.cos(s.turn), Math.sin(s.turn)];
// These may only grow shorter: signs for which the walls had no place. Strike what is solved.
const NO_PLACE = 24;
const OWED = 0; // lit signs without a cable
const SPAN = .35; // metres a casing may bridge, at a corner or from a beam to the wall

test('every sign says what it rests on: a photograph, or a rule that is written down', () => {
  assert.equal(new Set(L.map(s => s.id)).size, L.length);
  for (const s of [...L, ...FIT.boards]) {
    assert.ok(s.evidence?.length > 10, s.id); assert.ok(s.seen || RULES[s.rule] && EVIDENCE[s.rule], `${s.id} has neither photograph nor rule`);
    if (s.rule && !s.seen) assert.ok(s.status === 'inferred' || s.id.startsWith('C/landing-after'), `${s.id}: a place by rule is inferred, not ${s.status}`);
    if (s.status === 'sister') assert.ok(s.ship, s.id); if (s.status === 'photograph') assert.match(s.evidence, /Titanic/, s.id);
  }
});

test('the words can be written with the letters there are, and name rooms of the plan', () => {
  const ids = new Set(rooms.map(r => r.id)); for (const id of Object.keys(WORDS)) assert.ok(ids.has(id), `${id} is no room`);
  for (const s of [...L, ...FIT.boards]) for (const t of s.lines ?? [s.text]) assert.ok(known(t), `${s.id}: ${t}`);
  for (const s of L) if (s.room && s.kind !== 'painted') assert.equal(s.text, wordsOf(roomOf(s.room)).text, s.id);
});

test('the name of a deck hangs on the landing, not in a cabin beside it', () => {
  for (const s of H.filter(s => /\/landing-/.test(s.id))) { const n = facing(s), r = roomAt(s.d, s.p[0] + n[0] * .4, s.p[1] + n[1] * .4); assert.ok(landing(r), `${s.id} hangs in ${r?.name}`); }
});

test('the room behind a door is the room its sign names', () => {
  for (const s of L.filter(s => s.door && !s.across)) { const n = facing(s); assert.equal(roomAt(s.d, s.door[0] - n[0] * .3, s.door[1] - n[1] * .3)?.id, s.room, s.id); }
  for (const s of H.filter(s => s.door)) { const l = Math.hypot(s.p[0] - s.door[0], s.p[1] - s.door[1]); assert.ok(l < 1.6, `${s.id} hangs ${l.toFixed(2)} m from its door`); if (!s.across) { const n = facing(s), out = (s.p[0] - s.door[0]) * n[0] + (s.p[1] - s.door[1]) * n[1]; assert.ok(out > -.12, `${s.id} is on the wrong side of the wall`); } }
});

test('a board gives the cabins that lie that way', () => {
  assert.ok(FIT.boards.length > 20);
  const num = r => +numberOf(r)?.text.replace(/\D/g, ''), CABINS = rooms.filter(r => ['first', 'convertible', 'second', 'third'].includes(classOf(r.purpose)) && numberOf(r));
  for (const s of FIT.boards) {
    const R = s.lines.map(l => l.replace(/[A-G](?=\d)/g, '').match(/\d+/g).map(Number)).map(q => [q[0], q.at(-1)]), on = n => R.some(([a, b]) => n >= a && n <= b), Q = s.rooms.map(id => rooms.find(r => r.id === id)), N = Q.map(num); assert.ok(N.length > 4, s.id);
    // The numbers are those of the doors of today.
    for (const [a, b] of R) assert.ok(N.includes(a) && N.includes(b), `${s.id}: ${a} TO ${b} has no such door at its ends`);
    assert.ok(N.filter(on).length >= .6 * N.length, `${s.id} tells ${N.filter(on).length} of ${N.length}`);
    // And no door inside a range lies only another way. `also`: one comes there this way too, at most a third longer.
    const one = N.every(n => n % 2 === N[0] % 2), wrong = CABINS.filter(r => r.d === s.d && !s.rooms.includes(r.id) && !s.also.includes(r.id) && on(num(r)) && !N.includes(num(r)) && (!one || num(r) % 2 === N[0] % 2)); assert.deepEqual(wrong.map(r => r.id), [], s.id);
  }
});

test('nothing hangs in the way of a head, or through the deck', () => {
  for (const s of H) { if (s.flat) continue; const {h} = sizeOf(s), up = s.p[2] - deckZ(s.d, s.p[0]); if (s.kind === 'box') assert.ok(up - h / 2 > 1.95, `${s.id}: foot at ${(up - h / 2).toFixed(2)}`); assert.ok(up > .8 && up < 3.6, `${s.id} at ${up.toFixed(2)}`); }
});

test('no sign hangs on the leaf of a door or in its doorway, not even its own name: the leaf opens and the sign would stay (#3509)', () => {
  const on = []; for (const s of H.filter(s => !s.flat && !s.drawn && s.kind !== 'box')) { const w = sizeOf(s).w, n = facing(s); for (const o of LEAVES) { if (o.d !== s.d) continue; const v = [s.p[0] - o.l.cx, s.p[1] - o.l.cy]; if (Math.abs(v[0] * n[0] + v[1] * n[1]) < .15 && Math.abs(o.n[0] * n[0] + o.n[1] * n[1]) > .9 && Math.abs(v[1] * n[0] - v[0] * n[1]) < (w + o.l.width) / 2 && s.p[2] - sizeOf(s).h / 2 < deckZ(s.d, s.p[0]) + 2.0) { on.push(`${s.id} on ${o.inner.id}`); break; } } }
  assert.deepEqual(on, []);
});

test('who comes along can read a board before he must choose', () => {
  // A metre for each 4 mm of the letters, from two metres before the fork, at eye height, turned to him.
  for (const s of [...FIT.boards, ...FIT.turns.filter(s => s.kind === 'plate')]) { assert.ok(s.from, `${s.id} does not say from where it is read`); const v = [s.p[0] - s.from[0], s.p[1] - s.from[1]], l = Math.hypot(...v), n = facing(s), up = s.p[2] - deckZ(s.d, s.p[0]); assert.ok(l <= readable(s) + .1, `${s.id}: ${l.toFixed(1)} m off, letters good for ${readable(s).toFixed(1)}`); assert.ok(-(v[0] * n[0] + v[1] * n[1]) / l > .4, `${s.id} is turned away`); assert.ok(up > 1.4 && up < 2.0, `${s.id} at ${up.toFixed(2)}`); }
  assert.ok(readable({kind: 'box'}) >= 6);
});

test('no two signs stand closer than .30 m unless they belong together, and at most two lit boxes face a reader within 8 m', () => {
  const D = Map.groupBy(H, s => s.d);
  for (const Q of D.values()) for (let i = 0; i < Q.length; i++) for (let j = 0; j < i; j++) { const [a, b] = [Q[i], Q[j]], A = sizeOf(a), B = sizeOf(b), gap = together(a, b) || a.drawn || b.drawn ? 0 : .295; if (Math.abs(a.p[2] - b.p[2]) >= (A.h + B.h) / 2 + gap || a.flat || b.flat) continue; const l = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]), n = facing(a), m = facing(b); if (n[0] * m[0] + n[1] * m[1] > .9) assert.ok(l > (A.w + B.w) / 2 + gap || Math.abs((a.p[0] - b.p[0]) * n[0] + (a.p[1] - b.p[1]) * n[1]) > .02, `${a.id} and ${b.id}`); }
  for (const d of D.keys()) { const B = D.get(d).filter(s => s.kind === 'box'); for (const s of B) { const n = facing(s); for (const k of [1, -1]) { const e = [s.p[0] + k * n[0] * 4, s.p[1] + k * n[1] * 4], seen = B.filter(q => { const v = [q.p[0] - e[0], q.p[1] - e[1]], l = Math.hypot(...v), m = facing(q); return l < 8 && -(v[0] * n[0] + v[1] * n[1]) * k / l > .8 && Math.abs(v[0] * m[0] + v[1] * m[1]) / l > .5 && roomAt(d, ...e)?.id === roomAt(d, q.p[0], q.p[1])?.id; }); assert.ok(seen.length < 3, `${s.id}: ${seen.map(q => q.text)}`); } } }
});

test('no sign hangs in a lift shaft, and a lift is named where one waits for it', () => {
  // Twelve once hung inside, every other test content: the landings of the plan say where people stand.
  for (const s of H) for (const l of plan.lifts) assert.ok(!(s.p[0] > l.a && s.p[0] < l.b && s.p[1] > l.l && s.p[1] < l.h && l.levels.includes(s.d)), `${s.id} is in the shaft of ${l.id}`);
  for (const s of H.filter(s => s.lift)) { const l = plan.lifts.find(l => l.id === s.lift), at = l.cars[0].landings.find(q => q.d === s.d).p; assert.ok((s.p[0] - l.front) * (at.x - l.front) > 0, `${s.id} hangs behind the front`); assert.ok(Math.abs(s.p[0] - at.x) < 2.2, s.id); }
});

test('what was read in RMG 20500 hangs where the photographer saw it', () => {
  const c = JSON.parse(readFileSync(new URL('../fresh/crew/photos/rmg-20500.json', import.meta.url), 'utf8')).camera, dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0), r = [c.forward[1] * c.up[2] - c.forward[2] * c.up[1], c.forward[2] * c.up[0] - c.forward[0] * c.up[2], c.forward[0] * c.up[1] - c.forward[1] * c.up[0]];
  for (const s of H.filter(s => s.px)) { const v = s.p.map((q, i) => q - c.eye[i]), t = dot(v, c.forward), off = Math.hypot(c.size[0] / 2 + c.focal * dot(v, r) / t - s.px[0], c.size[1] / 2 - c.focal * dot(v, c.up) / t - s.px[1]) * t / c.focal; assert.ok(off < .3, `${s.id}: ${off.toFixed(2)} m from its place in the picture`); }
  assert.equal(H.filter(s => s.px).length, 2);
});

test('a lit box in a hall hangs close under its beam, as in RMG 20500; a rod is the exception', () => {
  const B = H.filter(s => s.kind === 'box' && !s.open && !s.drawn), rods = B.filter(s => s.hang > .09); assert.ok(B.length > 30);
  // Nine hang lower: five names at a turn, which a deeper beam would hide from afar, and four where a pipe or the high ceiling of D leaves no more. May only grow fewer.
  assert.ok(rods.length <= 9, `on rods: ${rods.map(s => `${s.id} ${s.hang}`).join(', ')}`); for (const s of B) assert.ok(s.hang >= .04 && s.hang < .4, `${s.id}: ${s.hang}`);
});

test('no sign sends third class to the boats; that is on purpose', () => {
  for (const s of L) assert.ok(!/\bBOATS\b|TO BOAT|LIFEBOAT|EXIT/.test(s.text), s.id);
  for (const s of L.filter(s => /BOAT DECK/.test(s.text))) assert.equal(s.rule, 5, s.id);
});

test('every lit sign hangs from a lamp box of its deck', async () => {
  const s = new Ship(); await assemble(s, {only: ['signs']}); // with its triangles: without `mesh` they are thrown away, and nothing would be drawn
  const lit = s.placed.filter(p => /^prop\/ship-sign.*kind=box/.test(p.kind)), runs = (process.env.FRESH_SIGNS ? [...s.tied.values()] : entries()).filter(e => e.id.startsWith('el/signs/') && !e.id.endsWith('/lamp')); // they stand in the lists of the networks, not in this trade
  assert.equal(lit.length, H.filter(q => q.kind === 'box').length); assert.equal(runs.length, lit.length);
  for (const p of lit) assert.equal(p.net?.length, 1);
  // A real cable to each: from a lamp box of its deck, on the open deck from the line of the deck lamps. What is still owed may only grow less.
  for (const e of runs) assert.match(e.from[0], /^el\/(box\/|decks\/[ps]\/lamps\/)/);
  const owed = H.filter(q => q.kind === 'box' && !leadOf(q)).map(q => q.id); assert.ok(owed.length <= OWED, `without a cable: ${owed.join(', ')}`);
  // Objects have one light for the whole sign; what lies in or on a surface is drawn into the ship.
  assert.equal(s.placed.filter(p => /^prop\/ship-sign/.test(p.kind)).length, H.filter(single).length);
  const drawn = new Set(s.vpart); for (const p of s.parts.filter(p => p.id.startsWith('signs/') && !s.placed.some(q => q.part === p.index))) assert.ok(drawn.has(p.index), `${p.id} is not drawn`);
});

// The ship is built once for the two tests below. Of her triangles only those round the cables are kept.
const CASED = leads().filter(q => q.cased), HUNG = [[157.8, 6.26, 30.3734], [157.7, 6.16, 30.3721], [157.7, -8.04, 30.3721]]; // as porch-1st-s hung in fresh-v6, note 52
const WHOLE = new Ship(), ROUND = growing([...CASED.map(q => q.line), HUNG]);
const built = assemble(WHOLE, {mesh: false, each: () => ROUND.each(WHOLE)}).then(() => ROUND.each(WHOLE));

test('no cable of a sign hangs free in a finished place: it lies on ceiling, beam, wall or cornice (note 52)', async () => {
  await built; assert.ok(CASED.length > 35 && ROUND.count > 1000, `${CASED.length} casings, ${ROUND.count} cells`);
  const bad = CASED.flatMap(q => free(q.line, CASE, ROUND.near, {up: q.up, end: q.last ? .25 : 0}).filter(f => f.long > SPAN).map(f => `${q.id}: ${f.long.toFixed(2)} m, ${f.off.toFixed(2)} off, at ${f.at.map(v => v.toFixed(2)).join(' ')}`));
  assert.deepEqual(bad, []);
  const was = free(HUNG, CASE, ROUND.near, {end: 0}); assert.ok(was.some(f => f.long > 5), 'the line of note 52 is found');
});

test('a cable of a sign is bare only where the crew works or in the open air, and there may keep its distance', () => {
  for (const q of leads().filter(q => !q.cased)) for (const p of q.line) { const r = roomAt(q.deck, p[0], p[1]); assert.ok(!r || !/first|second|saloon|entrance|smoking|lounge|reading/i.test(r.name ?? '') || q.open, `${q.id} is bare in ${r?.id}`); }
});

test('no two parts of the whole ship have the same name', async () => {
  // Port and starboard once fell together: "-4" and "--4" became one name. `part` refuses a second one.
  await built; const s = WHOLE; const ids = s.parts.map(p => p.id);
  assert.equal(new Set(ids).size, ids.length); assert.ok(ids.filter(id => id.startsWith('signs/')).length > 100);
});

test('the places are of the plan of today', () => {
  const own = L.filter(s => s.p && !s.drawn), lost = own.filter(s => !H.some(q => q.id === s.id)); assert.ok(lost.length <= NO_PLACE, `${lost.length} signs have no place: ${lost.slice(0, 12).map(s => s.id)}. Run crew/tools/signs-fit.mjs`);
  void plan;
});

test('the usual ways are answered at their forks, and what is not is written down', () => {
  for (const c of ['first', 'second', 'third', 'crew']) { const q = WAYS.sum[c]; assert.ok(q?.ways > 4, `${c}: hardly walked`); assert.ok(q.share >= WAYS.least[c], `${c}: ${q.share}`); }
  assert.ok(Array.isArray(WAYS.unanswered));
});
