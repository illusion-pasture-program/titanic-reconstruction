// The working rooms where food was made: what stands in each, that a cook can get at it, that it is
// joined, and what it costs. The rule is fresh/ship/trades/galleys-rule.mjs; this asks the rule and
// needs no build.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {ZONES, netOf, plan4, taps, walk} from '../fresh/ship/trades/galleys-rule.mjs';
import {meet} from '../fresh/ship/trades/cabin-fit.mjs';
import {entries} from '../fresh/ship/networks.mjs';
import {itemsIn, deckZ, rooms} from '../fresh/ship/plan.mjs';
import {tapped} from '../fresh/ship/furnish.mjs';

const PLANT = JSON.parse(readFileSync(new URL('../fresh/crew/runs/galleys.json', import.meta.url), 'utf8')).plant, all = ZONES.map(([id]) => [id, plan4(id)]), stand = all.flatMap(([id, P]) => P.stand.map(c => ({...c, id})));
const upon = c => (c.on ?? c.with.on ?? []).map(o => o[0]), kinds = id => new Set(plan4(id).stand.flatMap(c => [c.prop, ...upon(c)])), SHELF = new Set(['galley/p1-plates']); // the plate racks over the presses

test('every machine of the list stands in its room', () => {
  const got = new Set(stand.map(c => c.plant)); assert.deepEqual(PLANT.filter(p => !got.has(p.id) && !SHELF.has(p.id)).map(p => p.id), []); assert.ok(PLANT.length >= 75);
});
test('the rooms have what the books and plans name in them', () => {
  for (const [id, ...names] of [
    ['d-galley', 'range', 'roaster', 'grill', 'steam-oven', 'stockpot', 'bain-marie', 'producer', 'slicer', 'sink'], ['d-pantry1-starboard', 'hot-press', 'bain-marie', 'cold-locker', 'dresser-corner', 'cabinet', 'sink'], ['d-pantry1-port', 'hot-press', 'cold-locker', 'dresser-corner', 'sink'],
    ['d-pantry2', 'hot-press', 'sink'], ['b-restaurant-galley', 'range', 'grill', 'hot-press'], ['f-third-galley', 'range', 'bread-oven', 'stockpot', 'sink'], ['d-bake', 'bread-oven'], ['d-bakers', 'dough-mixer', 'prover'], ['d-butchers', 'sink', 'cold-locker']]) {
    const Z = ZONES.find(z => z.includes(id)); assert.ok(Z, `${id} is no zone`); const has = new Set(Z.flatMap(() => [...kinds(Z[0])])); for (const n of names) assert.ok(has.has(n), `${id} has no ${n}: ${[...has].join(' ')}`);
  }
});
test('nothing stands in anything else, and no hanging thing in another', () => {
  for (const [id, {stand, hung, boards}] of all) for (const L of [stand, hung, boards]) for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) { const a = L[i], b = L[j]; if ((a.foot ?? 0) >= (b.top ?? 9) - .001 || (b.foot ?? 0) >= (a.top ?? 9) - .001) continue; assert.ok(!meet(a.poly, b.poly, .012), `${id}: ${a.prop} in ${b.prop} at ${a.x.toFixed(2)}, ${a.y.toFixed(2)}`); }
});
test('no piece stands in the swing of a door, and every door that could be reached still can, .60 m broad', () => {
  for (const [id, {Z, stand}] of all) {
    for (const c of stand) for (const k of Z.keep) if (k.why === 'lift' || k.why === 'door' && c.from !== 'BL24990/038') assert.ok(!meet(k.poly, c.poly, .012), `${id}: ${c.prop} at ${c.x.toFixed(2)}, ${c.y.toFixed(2)} in a ${k.why}`);
    const free = walk(Z, []), now = walk(Z, stand); free.doors.forEach((d, i) => assert.ok(!d || now.doors[i], `${id}: door at ${Z.doors[i].at.map(v => v.toFixed(2))} is cut off`));
  }
});
test('each piece stands on its floor or hangs from the wall or deckhead', () => {
  for (const [id, {Z, stand, hung}] of all) { for (const c of stand) assert.ok(Math.abs(c.z - Z.floor(c.x)) < .001 && !c.foot, `${id}: ${c.prop}`); for (const c of hung) assert.ok(c.at || c.with.up !== undefined && Math.abs(c.foot + c.with.up - Z.h) < .08, `${id}: ${c.prop} hangs from nothing`); }
});
test('each machine is joined to what it needs, but for those named', () => {
  const LINES = entries().filter(e => e.path), of = (id, re) => LINES.some(e => re.test(e.id) && (e.id.endsWith(id.replace('galley/', '/galley/')) || e.id.endsWith('/' + id.replace('galley/', '')) || [e.from, e.to].flat().includes(id)));
  const NEEDS = {steam: /^steam\/(?!plant\/return)/, exhaust: /^steam\/(galley-return|plant\/return)/, freshCold: /^fresh\/(drink|cold|plant\/drink)/, freshHot: /^fresh\/(hot|plant\/hot)/, flue: /^galley\/flue/, el: /^el\//, brine: /^salt\/(plant\/)?brine/};
  const open = PLANT.flatMap(p => p.needs.filter(n => NEEDS[n] && !of(p.id, NEEDS[n])).map(n => `${p.id.replace('galley/', '')} ${n}`)).sort();
  // A drain also counts where a pipe of the plan data ends under the machine.
  for (const p of PLANT) if (p.drain && !stand.filter(c => c.plant === p.id).some(c => netOf(c).some(n => n.id.startsWith('waste/')))) open.push(`${p.id.replace('galley/', '')} drain`);
  // OPEN: what no way was found for, or what is a question; fresh/crew/props/galley-plant.md.
  assert.deepEqual(open.filter(o => !OPEN.includes(o)), []); assert.deepEqual(OPEN.filter(o => !open.includes(o)), [], 'laid by now: strike these out');
});
const OPEN = JSON.parse(readFileSync(new URL('../fresh/crew/runs/galley-open.json', import.meta.url), 'utf8')).open;
test('a sink has cocks only where the network brings water to it', () => {
  for (const c of stand) if (c.prop === 'sink' && c.with.taps !== false) assert.ok(c.plant || taps.some(t => Math.hypot(t.at[0] - c.x, t.at[1] - c.y) < 1.5 && Math.abs(t.at[2] - c.z - .7) < 1), `${c.id} ${c.x}`);
  assert.ok(stand.filter(c => c.prop === 'sink' && (c.plant || c.wet)).every(c => netOf(c).length), 'a sink with cocks and no pipe');
});
test('a basin filled by hand has no taps: third class to a man, and most of the second', () => {
  const by = {third: [0, 0], second: [0, 0]}; for (const r of rooms) { const c = /third|steerage/i.test(r.purpose) && /cabin|berth|stateroom/i.test(r.purpose) ? 'third' : /second/i.test(r.purpose) && /cabin|berth|stateroom/i.test(r.purpose) ? 'second' : null; if (c) for (const i of itemsIn(r.id)) if (i.kind === 'wash') by[c][tapped(i.x, i.y, deckZ(r.d, i.x)) ? 0 : 1]++; }
  assert.ok(by.third[1] > 100, JSON.stringify(by)); assert.equal(by.third[0], 0, JSON.stringify(by));
});
test('there is an object for each kind, with a form for far off', async () => {
  const files = readdirSync(new URL('../fresh/ship/props/', import.meta.url)).filter(f => /^galley-.*\.mjs$/.test(f)); assert.ok(files.length >= 33);
  for (const f of files) { const d = (await import('../fresh/ship/props/' + f)).default; assert.equal(d.name + '.mjs', f); assert.ok(d.forms.far.budget <= 60 && d.forms.near, f); assert.ok(d.evidence && d.status, f); if (['sister', 'similar'].includes(d.status)) assert.ok(d.ship && d.ship !== 'Titanic', f); }
  const made = new Set(files.map(f => f.slice(7, -4))); for (const c of [...stand, ...all.flatMap(([, P]) => [...P.hung, ...P.boards])]) assert.ok(made.has(c.prop), c.prop);
});
