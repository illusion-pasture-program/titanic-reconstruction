// Windlass and capstan gear: trains, places, contacts, and what it is joined to.
// Numbers: fresh/ship/ground-tackle/numbers.mjs; page: fresh/crew/props/ground-tackle.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import {fits, inBeams} from '../fresh/ship/ground-tackle/check.mjs';
import {CABLE, FORE, HOLDER, HW, RATIO, ROPE, RPM, SPEED, W1, W2, W3, BV, WOUND, BARREL, pr} from '../fresh/ship/ground-tackle/numbers.mjs';
import {DRUMS, HOLDERS, MACHINES, PART, SPINDLES, STANDS, flanges} from '../fresh/ship/ground-tackle/places.mjs';
import {RODS, firstSnug} from '../fresh/ship/trades/ground-tackle.mjs';
import {links, floorAt} from '../fresh/ship/cargo.mjs';
import {PITCH} from '../fresh/ship/props/_anchor-hall.mjs';
import {plan, deckZ, inside} from '../fresh/ship/plan.mjs';
import {lengths, pieces} from '../fresh/ship/steel.mjs';
import {listOf, lineOf} from '../fresh/ship/networks.mjs';
import {SETTINGS, loadProps, worksOf} from '../fresh/ship/props.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {check} from '../fresh/ship/works-check.mjs';

const TAU = 2 * Math.PI, near = (a, b, d, say) => assert.ok(Math.abs(a - b) <= d, `${say ?? ''} ${a} for ${b}`), far = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));

test('the trains give the speeds that the makers print for Mauretania, within a sixth', () => {
  assert.equal(RATIO.holder, 42); near(RATIO.fore, 10 * 25 / 31, 1e-9); assert.equal(RATIO.own, 9);
  near(RPM / 60 / RATIO.holder * TAU * HOLDER.r, SPEED.cable, SPEED.cable / 6, 'cable');
  for (const r of [RATIO.fore, RATIO.own]) near(RPM / 60 / r * TAU * BARREL, SPEED.rope, SPEED.rope / 6, 'rope');
  near(pr(W1), .78, 1e-9); near(pr(W3) * 2, 1, 1e-9); near(pr(W2), 1.146, 1e-9); assert.equal(BV.teeth.length, 2);
});

test('engine, worm, wheel and drum on deck turn by one ratio, 42 to 1 for the cable and 9 or 8.06 for the ropes, over the whole travel', async () => {
  const props = await loadProps(), W = (n, over = {}) => { const d = props.found.get(n).def; return worksOf(d, {...d.options, ...over}); };
  const go = (w, drive, from, to, ratio) => { const d = w.drives[drive]; for (let i = 0; i <= 16; i++) { const v = w.at(d.to * i / 16, {drive}); assert.ok(Math.abs(Math.abs(v[to] - 0) * ratio - Math.abs(v[from])) < 1e-6 * (1 + Math.abs(v[from])), `${from} ${v[from]} and ${to} ${v[to]}`); } return d.secs * RPM / 60 / d.to; };
  for (const side of ['port', 'starboard']) { const w = W('windlass-gear', {side}); near(go(w, 'heave', 'crank', 'wheel', RATIO.holder), 1, 1e-9); near(go(w, 'main', 'crank', 'drum', RATIO.fore), 1, 1e-9); }
  for (const m of MACHINES.filter(m => m.prop === 'capstan-gear')) { const w = W(m.prop, m.with); go(w, 'main', 'crank', 'drum', RATIO.own); if (m.with.also) go(w, 'main', 'crank', 'low', RATIO.own); }
  // The drum on deck is another object with the same clock: turns in a second.
  const deck = (n, o, r) => { const d = W(n, o).drives.main; near(d.to / d.secs, RPM / 60 / r, RPM / 60 / r * .001, n); };
  deck('cable-holder', {heave: true}, RATIO.holder); deck('capstan', {kind: 'fore'}, RATIO.fore); deck('capstan', {kind: 'own'}, RATIO.own);
});

test('a worm wheel has short teeth, of the pitch of its thread, and is hollowed round the worm', () => {
  for (const w of [W1, W2, W3]) {
    const lead = Math.PI * w.module * w.starts, height = 2.157 * w.module; near(lead / w.starts, TAU * pr(w) / w.teeth, 1e-9, 'pitch'); assert.ok(height < .065, `teeth ${height} high`); assert.ok(w.width < 1.2 * 2 * (w.radius - 1.157 * w.module), 'the face is no wider than the worm holds');
    const hollow = w.radius - Math.sqrt(w.radius ** 2 - (w.width / 2) ** 2); assert.ok(hollow > .02 && hollow < .04, `hollow ${hollow}`);
  }
});

test('the cable fits the snugs: ten links go round, and a snug stands in every second one', () => {
  near(HOLDER.r * TAU / CABLE.links, PITCH, 1e-3);
  for (const h of HOLDERS) {
    const on = links(h.side === 'port' ? 1 : -1).filter(l => Math.hypot(l.p[0] - h.x, l.p[1] - h.y) < HOLDER.r + .02), edge = on.filter(l => Math.abs(l.u[2]) < .5), a0 = firstSnug(h); assert.ok(on.length > 4, `${on.length} links on the holder`);
    for (const l of on) near(Math.hypot(l.p[0] - h.x, l.p[1] - h.y), HOLDER.r, .03, 'circle of the chain'); // the middle of a straight link lies inside the circle, by up to .027
    for (const l of edge) { const t = (Math.atan2(l.p[1] - h.y, l.p[0] - h.x) - a0) / (TAU / CABLE.snugs); near(t, Math.round(t), .04, 'a link beside its snug'); }
  }
});

test('the rope of the centre anchor goes on the drum: 175 fathoms of 9 1/2 inches', () => {
  near(ROPE.d, .0768, .001); const need = ROPE.fathoms * 1.8288; assert.ok(WOUND > need && WOUND < need * 1.12, `${WOUND} for ${need}`); assert.ok(HW.turns * ROPE.d <= 2 * HW.half + .001);
});

test('every spindle goes down through its hole, midway between two whole beams', () => {
  assert.equal(SPINDLES.length, 10); assert.equal(DRUMS.length, 8);
  for (const {x, y, r} of SPINDLES) {
    assert.ok(plan.cuts.some(c => c.deck === 'B' && /^spindle/.test(c.name) && inside(c.outline, x, y) && c.a <= x - r + .01 && c.b >= x + r - .01), `no hole at ${x}, ${y}`);
    const beams = [...new Set(pieces('beam', x - .8, x + .8).filter(b => b.id.includes('/B/')).map(b => b.path[0][0]))]; assert.ok(beams.length >= 2);
    for (const b of beams) { assert.equal(lengths('B', b).length, 1, `beam at ${b} is cut`); const k = b < 100 ? [b, b + .089] : [b, b + .089]; assert.ok(x - r > k[1] || x + r < k[0], `spindle ${x} in beam ${b}`); }
  }
  near(HOLDERS[0].x + FORE.x, DRUMS.find(d => d.kind === 'fore').x, 1e-6);
});

test('nine machines, carried through their travel, meet neither each other nor what is about them', {timeout: 600000}, async () => {
  assert.equal(MACHINES.length, 9); const r = await fits(); assert.ok(r.points > 1e6); assert.deepEqual(r.bad, []);
});

test('every train is held, driven and free, in each of its settings', {timeout: 600000}, async () => {
  SETTINGS.mesh = true; const props = await loadProps(), sets = [['capstan', {}], ['cable-holder', {}], ['cable-holder', {heave: true}], ['deck-stand', {}], ['hawser-winch', {}], ['windlass-gear', {side: 'port'}], ['windlass-gear', {side: 'starboard'}], ...MACHINES.filter(m => m.prop === 'capstan-gear').map(m => ['capstan-gear', {h: m.h, also: m.with?.also ?? ''}])];
  for (const [name, over] of sets) {
    const def = props.found.get(name).def, w = {...def.options, ...over}, got = props.make(new Ship(), name, {with: over}); if (got.error) throw got.error;
    const bad = check(worksOf(def, w), {mesh: {pos: got.mesh.pos, idx: got.mesh.idx, leaf: got.mesh.leaf?.map(v => v & 0xffff)}, steps: 13}).filter(c => !c.ok); assert.deepEqual(bad.map(b => `${name}: ${b.what}: ${b.says}`), []);
  }
});

test('each hand wheel has its rod, from the stand down to what it works, and no rod runs through a beam', () => {
  assert.equal(RODS.length, STANDS.length); assert.deepEqual(inBeams(), []);
  for (const r of RODS) {
    near(r.path[0][2], floorAt('B', r.x) + .2, .01); for (let i = 1; i < r.path.length; i++) assert.equal(r.path[i].filter((v, k) => Math.abs(v - r.path[i - 1][k]) > 1e-6).length, 1, 'a rod runs square');
    const e = r.path.at(-1), m = MACHINES.find(m => m.id === r.to); if (m) assert.ok(Math.hypot(e[0] - m.x, e[1] - m.y) < 4.5 && e[2] > deckZ('C', e[0]) + .3); else assert.ok(HOLDERS.some(h => Math.hypot(e[0] - h.x, e[1] - h.y) < .62), 'under the box of the holder');
  }
});

test('steam comes to every engine and exhaust leaves it, by pipes that end on its flanges', t => {
  const L = listOf('machinery'); if (!L.has('steam/windlass-header')) return t.skip('the runs are not in the shared list yet: runs-ground-tackle.mjs');
  const ends = [...L.values()].filter(e => e.path).flatMap(e => { const {line} = lineOf(e.id); return [line[0], line.at(-1)].map(p => ({id: e.id, p})); });
  for (const [id, f] of Object.entries(flanges())) for (const k of ['steam', 'exhaust']) assert.ok(ends.some(e => far(e.p, f[k]) < .03), `nothing ends on the ${k} flange of ${id}`);
  for (const m of MACHINES) { const e = [...L.values()].find(e => e.part === PART(m) && e.what === 'engine'); assert.ok(e?.supply?.length || e?.from?.length || e?.joints, m.id); }
});
