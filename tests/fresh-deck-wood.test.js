// The planks of the open decks: fresh/ship/trades/deck-wood.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship, MATERIALS} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {plan, deckZ, roomAt} from '../fresh/ship/plan.mjs';
import {FRAMES} from '../fresh/ship/steel.mjs';
import {COAMING, DECKS, PLANK, LONG, UNDER, WATER, MARGIN, PLATE, buttAt, grow, planksOf, within} from '../fresh/ship/trades/deck-wood.mjs';
import {TONES} from '../fresh/ship/palette/deck-wood.mjs';
import {COVERING, WOOD, covers} from '../fresh/crew/tools/deck-wood-weather.mjs';

const NAMES = Object.keys(MATERIALS), ready = (async () => { const s = new Ship(); await assemble(s, {only: ['hull', 'front', 'upper', 'cabins', 'smoking', 'lounge', 'deck-wood']}); return s; })();
const tris = function * (s, id) { const p = s.byId.get(id.startsWith('deck-wood/') ? planksOf(id.slice(10)) : id), P = s.pos; for (let t = p.from; t < p.to; t += 3) { const v = [0, 1, 2].map(k => s.idx[t + k]), q = v.map(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); yield {m: NAMES[s.vmat[v[0]]], q, up: s.nrm[v[0] * 3 + 2] > .5, n: [0, 1, 2].map(k => s.nrm[v[0] * 3 + k])}; } };
const area = ([a, b, c]) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
const at = (s, id, x, y) => { for (const {m, q, up} of tris(s, id)) { if (!up) continue; const w = [0, 1, 2].map(i => area([q[i], q[(i + 1) % 3], [x, y]])); if (w.every(v => v >= -1e-9)) { const S = w[0] + w[1] + w[2]; return {m, z: (q[2][2] * w[0] + q[0][2] * w[1] + q[1][2] * w[2]) / S}; } } return {m: '', z: NaN}; };

test('the wood covers just what the decks leave to it, and nothing twice', async () => {
  const s = await ready;
  for (const {id, from, plain} of DECKS) {
    let under = 0, over = 0; for (const t of tris(s, from)) if (t.m === 'deckUnder') under += area(t.q); for (const t of tris(s, 'deck-wood/' + id)) if (t.up) { const a = area(t.q); assert.ok(a > -1e-9, `${id}: a piece lies on its face`); over += a; }
    assert.ok(under > (plain ? 3 : 100), id); assert.ok(Math.abs(over / under - 1) < 2e-3, `${id}: ${over.toFixed(1)} over ${under.toFixed(1)} m2`);
    // Nobody draws bare planks beside these.
    for (const t of tris(s, from)) if (t.m === 'teakDeck') assert.ok(id === 'roofs', `${from} still has planks of its own`);
  }
});

test('no seam is left open along the sides (the slit on A at x 80, y 13.9)', async () => {
  const s = await ready;
  for (const [id, y0, xs] of [['A', 13.4, [62, 200]], ['boat', 13.4, [62, 190]]]) {
    const T = [...tris(s, 'deck-wood/' + id)].filter(t => t.up && Math.max(...t.q.map(p => p[1])) > y0);
    for (let x = xs[0] + .03; x < xs[1]; x += .83) {
      const run = []; for (const {q} of T) { const c = []; for (let i = 0; i < 3; i++) { const a = q[i], b = q[(i + 1) % 3]; if ((a[0] > x) !== (b[0] > x)) c.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); } if (c.length === 2) run.push([Math.min(...c), Math.max(...c)]); }
      run.sort((a, b) => a[0] - b[0]); let top = run[0]?.[1]; for (const [a, b] of run) { assert.ok(a - top < .0012, `${id}: open from y ${top.toFixed(4)} to ${a.toFixed(4)} at x ${x.toFixed(2)}`); top = Math.max(top, b); }
    }
  }
});

test('every plank is .133 wide or cut from one, and its tones differ', async () => {
  const s = await ready;
  for (const {id, plain} of DECKS) {
    const tones = new Map(), all = new Set();
    for (const {m, q} of tris(s, 'deck-wood/' + id)) if (/^deckWood\d/.test(m)) {
      const y = q.map(p => p[1]), i = Math.floor((Math.min(...y) + Math.max(...y)) / 2 / PLANK); all.add(m);
      assert.ok(Math.min(...y) > i * PLANK - 1e-5 && Math.max(...y) < (i + 1) * PLANK + 1e-5, `${id}: a piece from ${Math.min(...y)} to ${Math.max(...y)} runs over a seam`);
      if (!tones.has(i)) tones.set(i, new Set()); tones.get(i).add(m);
    }
    assert.ok(all.size >= (plain ? 3 : 5), `${id} has ${all.size} tones of ${TONES.length}`);
    const l = [...tones].sort((a, b) => a[0] - b[0]); assert.ok(l.filter(([, t], i) => i && [...t].sort().join() === [...l[i - 1][1]].sort().join()).length < l.length * .4, `${id}: neighbours look the same`);
  }
});

test('butts lie on frames, no plank is over 11.1 m, and neighbours do not butt together', async () => {
  const s = await ready, X = FRAMES.map(f => f.x);
  for (let i = -20; i < 20; i++) for (let n = 0; n < 40; n++) if (buttAt(i, n)) { assert.ok(buttAt(i, n + LONG)); for (const j of [i - 1, i + 1]) for (const d of [-2, -1, 0, 1, 2]) assert.ok(!buttAt(j, n + d), `planks ${i} and ${j} butt within three frames`); }
  for (let i = LONG; i < X.length; i++) assert.ok(X[i] - X[i - LONG] < 11.1);
  // Seen in the deck itself: pitch across a plank between two lengths of it.
  let seen = 0; for (const {m, q} of tris(s, 'deck-wood/A')) if (m === 'deckSeam') { const x = q.map(p => p[0]), y = q.map(p => p[1]); if (Math.max(...x) - Math.min(...x) < .0075 && Math.max(...y) - Math.min(...y) > .13) { const c = (Math.min(...x) + Math.max(...x)) / 2, y0 = (Math.min(...y) + Math.max(...y)) / 2, wood = v => /^deckWood/.test(at(s, 'deck-wood/A', v, y0).m); if (seen > 1000 || !(wood(c - .02) && wood(c + .02))) continue; seen++; assert.ok(X.some(f => Math.abs(f - c) < 1e-3), `a butt at ${c}`); } }
  assert.ok(seen > 400, `${seen} butts on A`); // the seam beside a margin has wood on one side only
});

test('waterways and margins where the photographs have them', async () => {
  const s = await ready, h = (m, x, y, d = 'boat', id = d) => { const p = at(s, 'deck-wood/' + id, x, y); assert.match(p.m, m, `${id} at ${x}, ${y}: ${p.m}`); return deckZ(d, x) - p.z; };
  const near = (a, b) => assert.ok(Math.abs(a - b) < 2e-3, `${a} for ${b}`), roof = plan.houses.boat.platforms.find(p => p.id === 'boat-smoking-room-raised-roof'), wood = /^deckWood/, w = WATER.roof.wide;
  for (const k of [1, -1]) {
    // Raised roof: waterway, margin plank, planks (st0393; Rau). And across its after end.
    near(h(/Gutter/, 75, k * (8.416 + w / 2)), WATER.roof.deep); near(h(/Margin$/, 75, k * (8.416 + w + .1)), 0); near(h(wood, 75.3, k * (8.416 + w + MARGIN.roof + .07)), 0);
    near(h(/Gutter/, roof.a - w / 2, k * 2), WATER.roof.deep); h(/Margin$/, roof.a - w - .1, k * 5); h(wood, roof.a - w - MARGIN.roof - .1, k * 5.05);
    // Officers' house: a grey margin plank and no waterway (st0286, st0403).
    near(h(/MarginGrey/, 185, k * (6.79 + PLATE + .1)), 0); h(wood, 185.3, k * (6.79 + PLATE + MARGIN.house + .09));
    // Black along the bulwarks of boat deck, A, wells and poop.
    for (const [d, x, y, id] of [['boat', 130, 14.2], ['A', 130, 14.2], ['A', 130, 14.12]]) h(/Gutter/, x, k * y, d, id);
    h(/Margin$/, 130, k * 14.0, 'A'); h(wood, 130.2, k * 13.0, 'A');
  }
  // At the after end of A the planks run up to the coaming (st0402).
  for (const [x, y] of [[COAMING.A - 1, .1]]) { const edge = Math.max(...[...tris(s, planksOf('A'))].flatMap(t => t.up && t.q.some(p => p[0] < x) && t.q.some(p => p[0] > x) ? t.q.map(p => p[1]) : [])); assert.match(at(s, planksOf('A'), x, edge - y).m, wood); }
  // The gymnasium has its broad one to starboard only, from x 144 to the door (st0400).
  h(/Gutter/, 147, -8.9); h(/Gutter/, 151, -8.6); h(wood, 147.3, -9.1); h(/Margin/, 142.6, -8.55); h(/Margin/, 153, -8.55); h(/Margin/, 160, 8.55);
  // The well decks, before the poop.
  assert.match(at(s, 'deck-wood/C', 23.2, 3.6).m, /Gutter/); assert.match(at(s, 'deck-wood/C', 28, 5).m, /^deckWood/);
  // Into the porches under the poop the planks run without a break (st0402).
  for (const y of [-6, 6]) for (const x of [19.3, 22.3, 22.95, 23.2, 24.3]) assert.match(at(s, 'deck-wood/C', x, y).m, /^deck(Wood|Seam)/, `porch at ${x}, ${y}`);
  // At the front of A they end .68 before the plating (st0339), which stands at 202.27 (#2583).
  for (const y of [-5.05, 5.05]) { assert.match(at(s, 'deck-wood/A', 201.75, y).m, /Gutter/); assert.match(at(s, 'deck-wood/A', 201.45, y).m, /^deck(Wood|Seam)/); }
});

test('no deck that the weather reaches is without wood', async () => {
  const s = await ready, laid = new Map();
  // The Shipbuilder 1911: all exposed decks sheathed with wood, composition on the others.
  // The verandahs stand open aft, and had a chequered floor: its Fig. 85 (Olympic).
  const OTHER = {A: ['lounge/port/floor', 'lounge/starboard/floor'], boat: [], B: [], C: []};
  for (const d of ['boat', 'A', 'B', 'C']) {
    const l = covers(s, d).filter(q => COVERING.test(q.m)), bare = l.filter(q => !WOOD.test(q.m) || q.m === 'teakDeck'); laid.set(d, l.filter(q => WOOD.test(q.m)).reduce((n, q) => n + q.area, 0));
    assert.deepEqual([...new Set(bare.map(q => q.id))].sort(), OTHER[d], `deck ${d}: ` + bare.map(q => `${q.id} ${q.m} ${q.area.toFixed(1)} m2 at x ${q.x[0].toFixed(1)}, y ${q.y[0].toFixed(1)}`).join('; '));
  }
  // The air did get about: it must have found most of the planks there are, or the test above proves nothing.
  for (const [d, ids] of [['boat', ['boat']], ['A', ['A']], ['B', ['B', 'forecastle']], ['C', ['C']]]) { let all = 0; for (const id of ids) for (const t of tris(s, planksOf(id))) if (t.up) all += area(t.q); assert.ok(laid.get(d) > .8 * all, `${d}: air over ${laid.get(d).toFixed(0)} of ${all.toFixed(0)} m2`); }
  for (const [id, x, y] of [['B', 37.1, 4.2], ['B', 37.1, -4.2], ['docking-bridge', 2.4, 5.1], ['navigating-bridge', 199, 2.1], ['cab-port', 199.4, 13.1], ['cab-starboard', 199.4, -13.1]]) assert.match(at(s, 'deck-wood/' + id, x, y).m, /^deck(Wood|Seam)/, id);
});

test('without this trade the decks keep planks of their own', async () => {
  const s = new Ship(); await assemble(s, {only: ['hull']}); let n = 0;
  for (const {m, q} of tris(s, 'deck/boat')) { assert.notEqual(m, 'deckUnder'); if (m === 'teakDeck') { n++; if (n < 50) assert.ok(Math.abs(q[0][2] - deckZ('boat', q[0][0])) < .01); } }
  assert.ok(n > 1000); assert.equal(MATERIALS.teakDeck.size, 16 * PLANK); assert.equal(UNDER, .05); void roomAt;
});

test('a ring moved out keeps its distance, round corners and all', () => {
  const r = grow([[0, 0], [4, 0], [4, 2], [2, 2], [2, 1], [0, 1]], .2);
  for (const [x, y, k] of [[2, -.19, 1], [2, -.21, 0], [4.19, 1, 1], [4.13, 2.13, 1], [4.17, 2.17, 0], [1.81, 1.5, 1], [1.7, 1.25, 0], [1, 1.19, 1]]) assert.equal(within(r, x, y), !!k, `${x}, ${y}`);
});
