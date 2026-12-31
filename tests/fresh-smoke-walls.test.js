// Walls, screens, windows and furniture places of the first-class smoking room (fresh/ship/smoking-walls.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship, MATERIALS} from '../fresh/ship/core.mjs';
import {smoking, arrangement, byPicture, floor, obstacles, nearest, footprint} from '../fresh/ship/smoking.mjs';
import {WRITING, STAND, CHAIR} from '../fresh/ship/smoking-stands.mjs';
import {PLACES, BLOCK_FACE, FIGURE, GREAT, blockOpenings, lampsBehind} from '../fresh/ship/smoking-walls.mjs';
import {deckZ} from '../fresh/ship/readings.mjs';

const s = new Ship(); smoking(s, {whole: true});
const names = Object.keys(MATERIALS), INNER = 3.17, BLOCK = 76.065;
const points = (id, mat) => { const out = [], p = s.byId.get(id); for (let i = 0; i < s.pos.length / 3; i++) if (s.vpart[i] === p.index && (!mat || names[s.vmat[i]] === mat)) out.push([s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]]); return out; };
const above = ([x, , z]) => z - deckZ('A', x);

test('windows and columns of the block do not run into each other', () => {
  const C = BLOCK_FACE.columns;
  for (const o of blockOpenings(0)) for (const c of C) assert.ok(c + .075 < o.a || c - .075 > o.b, `column ${c} stands in the window ${o.a} to ${o.b}`);
  assert.ok(C.at(-1) + .1 < INNER);
  assert.ok(PLACES.side.mid + C.at(-1) + .1 < PLACES.side.door - .47, 'the last column is clear of the lavatory door');
  assert.ok(FIGURE.spring + FIGURE.r <= FIGURE.hi + 1e-9 && GREAT.hi < 3.2);
});

test('every opening of the block is filled with painted glass and lit from behind', () => {
  const glass = points('smoke/panelling-block', 'smokeGlass'), lamps = s.placed.filter(p => p.kind === 'smoke/window-lamp');
  assert.equal(lamps.length, 3 * lampsBehind.length);
  const faces = [{along: p => p[1], out: p => Math.abs(p[0] - BLOCK) < .1, mid: 0}, ...[-1, 1].map(k => ({along: p => p[0], out: p => Math.abs(p[1] - k * INNER) < .1, mid: PLACES.side.mid}))];
  for (const f of faces) for (const o of blockOpenings(f.mid)) {
    const g = glass.filter(p => f.out(p) && f.along(p) > o.a - .01 && f.along(p) < o.b + .01), u = g.map(f.along), z = g.map(above);
    assert.ok(Math.min(...u) < o.a + .02 && Math.max(...u) > o.b - .02, 'as wide as its opening');
    assert.ok(Math.min(...z) < o.lo + .03 && Math.max(...z) > o.hi - .03, 'as high as its opening');
  }
  // The lamps stand inside the block, never in the room.
  for (const {p} of lamps) assert.ok(p[0] > BLOCK + .15 && Math.abs(p[1]) < INNER - .15, p.join());
});

test('the screens end where both photographs have them', () => {
  const y = points('smoke/screens', 'mahoganyDark').map(p => Math.abs(p[1])), end = Math.min(...y);
  // The crown stands out .20 under the ceiling; the wall itself ends at 6.17.
  assert.ok(end > PLACES.screen.end - .21 && end < PLACES.screen.end, `${end}`);
  assert.ok(Math.abs(PLACES.screen.end - 6.17) < .05);
  assert.ok(points('smoke/screens', 'mirror').length > 0);
});

test('nothing of the panelling stands behind the mouth of a bay in the weather', () => {
  for (const p of points('smoke/bay-ceilings')) assert.ok(Math.abs(p[1]) > 8.15 && Math.abs(p[1]) < 9.45, p.join());
});

test('furniture by the screens is that of the sale: four tables, eight revolving chairs, one stand', () => {
  const n = k => s.placed.filter(p => p.kind === 'smoke/' + k).length;
  assert.deepEqual([n('writing-table'), n('captains-chair'), n('writing-lamp'), n('service-stand')], [4, 8, 4, 1]);
  const all = arrangement(), clear = all.filter(i => byPicture(i) === 'clear');
  assert.deepEqual(clear.map(i => i.n), [100, 101], 'only the two chairs that would stand in H1548 are left out');
});

test('what stands in place of marks of Fig. 83 clears the walls and its neighbours', () => {
  const round = (d, r) => d.map(([x, y]) => ({x, y, r})), at = p => { // feet and tops as rounds about the middle
    const [x, y] = p.p;
    return p.kind === 'smoke/captains-chair' ? round([[x, y]], CHAIR.r) : p.kind === 'smoke/writing-table' ? round([-.23, 0, .23].map(d => [x, y + d]), WRITING.d / 2) : round([-.6, -.3, 0, .3, .6].map(d => [x + d, y]), STAND.d / 2);
  };
  const mine = s.placed.filter(p => /captains-chair|writing-table|service-stand/.test(p.kind)), bad = [];
  const others = arrangement().filter(i => byPicture(i) === 'as marked').flatMap(i => footprint(i).map(f => ({x: f.p[0], y: f.p[1], r: f.r, what: i.kind + ' ' + i.n})));
  for (const p of mine) for (const a of at(p)) {
    for (const w of obstacles()) { const n = nearest([a.x, a.y], w), d = Math.hypot(a.x - n[0], a.y - n[1]) - a.r - w.r; if (d < -.035) bad.push(`${p.kind} at ${p.p.map(v => v.toFixed(2))} ${(-d * 100).toFixed(0)} cm into a wall`); }
    for (const o of others) { const d = Math.hypot(a.x - o.x, a.y - o.y) - a.r - o.r; if (d < -.03) bad.push(`${p.kind} at ${p.p.map(v => v.toFixed(2))} ${(-d * 100).toFixed(0)} cm into ${o.what}`); }
  }
  assert.deepEqual([...new Set(bad)], []);
});

test('sizes of picture and mantel follow the sale of 1935', () => {
  const size = (id, mat, k) => { const v = points(id, mat).map(p => p[k]); return Math.max(...v) - Math.min(...v); };
  assert.ok(Math.abs(size('smoke/painting', 'artHallOil', 1) - 1.727) < .01 && Math.abs(size('smoke/painting', 'artHallOil', 2) - .787) < .01);
  const m = points('smoke/chimneypiece').filter(p => above(p) > 1.3), y = m.map(p => p[1]);
  assert.ok(Math.abs(Math.max(...y) - Math.min(...y) - 2.438) < .01 && Math.abs(Math.max(...m.map(above)) - 1.448) < .02);
});

test('what is read from Olympic says so', () => {
  for (const p of s.parts) if (/^smoke\//.test(p.id) && /H154[89]/.test(p.evidence ?? '')) assert.equal(p.ship, 'Olympic', p.id);
  assert.ok(floor > 25);
});
