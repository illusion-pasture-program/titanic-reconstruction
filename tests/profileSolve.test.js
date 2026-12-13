// The profile drawing as a control plane, and the ties from it to the deck plans.

import test from 'node:test';
import assert from 'node:assert/strict';
import { controlTargets, controlError } from '../src/ship/controls.js';
import { solvePlan } from '../src/ship/planSolve.js';
import { profileTies, tiedTargets } from '../src/ship/ties.js';

const targets = controlTargets('profile');
const by = (id) => targets.find((t) => t.id === id);
// A print like the real one: drawn 1.3 per cent too tall, its keel sagging
// towards the bow, shifted a little, and leaning forward at the bow.
const sag = (X) => (X < 150 ? 0 : 0.8 * ((X - 150) / 110) ** 1.5);
const bent = (x, y) => { const X = x * 1.002 - 0.25 + 0.004 * Math.max(0, x - 180) * (y / 20); return [X, y / 1.013 + sag(X)]; };
// Where a point of the ship is drawn on a picture distorted by `f`.
const drawn = (f, X, Y) => { let x = X, y = Y; for (let k = 0; k < 60; k++) { const [a, b] = f(x, y); x += X - a; y += Y - b; } return [x, y]; };
const mark = (t, pts) => ({ type: t.type, img: pts.map(([X, Y]) => drawn(bent, X, Y)) });
// Everything that straightens the profile, marked where it truly is.
function markAll(shift = {}) {
  const marks = {};
  for (const t of targets) {
    if (t.type === 'cline') marks[t.id] = mark(t, [14, 45, 80, 115, 150, 175, 200, 220, 234].map((X) => [X, 0]));
    if (t.type === 'xpoint') marks[t.id] = mark(t, [[t.x, t.y], [t.x, t.y]]);
    if (t.type === 'xline') marks[t.id] = mark(t, [[t.x, t.y[0]], [t.x, t.y[1]]]);
    if (t.type === 'level') marks[t.id] = mark(t, [t.x[0] + 2, (t.x[0] + t.x[1]) / 2, t.x[1] - 2].map((X) => [X, t.level(X)]));
    // The shared features, at walls of our choosing: not where the model has them.
    if (t.measure && shift[t.id]) marks[t.id] = mark(t, [[shift[t.id][0], t.yr[0]], [shift[t.id][1], t.yr[1]]]);
  }
  return marks;
}

test('the profile has the features that are known, and the shared ones under the plans\' names', () => {
  assert.ok(by('keel line') && by('aft perpendicular') && by('forward perpendicular'));
  assert.equal(targets.filter((t) => t.type === 'xline' && !t.measure).length, 15, 'all fifteen bulkheads');
  assert.equal(targets.filter((t) => t.group === 'Flues').length, 14, 'eleven flue legs and three trunks, measured');
  assert.ok(targets.filter((t) => t.group === 'Flues' || t.group.startsWith('Ends of the poop')).every((t) => t.measure), 'flues and deck breaks are measured only on the profile');
  assert.equal(targets.filter((t) => t.type === 'level' && !t.measure).length, 9, 'eight decks and the tank top');
  // The two ends of the hull: an outline and the decks lettered there, all
  // measured only, so they can never move the drawing.
  for (const [group, decks] of [['Bow', 8], ['Stern', 6]]) {
    const own = targets.filter((t) => t.group === group);
    assert.equal(own.filter((t) => t.type === 'path').length, 1, `${group}: one outline`);
    assert.equal(own.filter((t) => t.type === 'level' && t.free).length, decks, `${group}: ${decks} decks`);
    assert.ok(own.every((t) => t.measure), `${group}: measured only`);
  }
  const plan = controlTargets('C').map((t) => t.id), shared = targets.filter((t) => t.group === 'Shared with the deck plans').map((t) => t.id);
  assert.ok(shared.length >= 9);
  for (const id of shared) assert.ok(plan.includes(id), `${id} is on the C deck plan under the same name`);
  // The funnels are measured on the profile and are on no deck plan: the boat
  // deck plan draws the boiler casings, not the funnels standing on them.
  assert.equal(targets.filter((t) => /^funnel \d$/.test(t.id) && t.measure).length, 4, 'four funnels, measured only, on the profile');
  assert.equal(controlTargets('boat').filter((t) => /^funnel \d$/.test(t.id)).length, 0, 'none on the boat deck plan');
  for (const b of targets.filter((t) => t.type === 'xline' && !t.measure)) assert.ok(controlTargets('E').some((t) => t.id === b.id), `${b.id} is on the E deck plan under the same name`);
});

test('a bent, stretched print is straightened by the keel, the bulkheads and the deck heights', () => {
  const marks = markAll(), fit = solvePlan(targets, marks);
  // As drawn, the forward part is well out in height and along the ship.
  const low = drawn(bent, 250, 3), high = drawn(bent, 130, 45);
  assert.ok(Math.hypot(low[0] - 250, low[1] - 3) > 0.5, 'the print is out by more than half a metre low down near the bow');
  assert.ok(Math.abs(high[1] - 45) > 0.5, 'and by more than half a metre in height at the boat deck');
  for (const [X, Y] of [[240, 30], [200, 12], [130, 45], [60, 20], [15, 8], [250, 3]]) {
    const [x, y] = drawn(bent, X, Y), [a, b] = fit.map(x, y);
    assert.ok(Math.abs(a - X) < 0.2 && Math.abs(b - Y) < 0.2, `(${X}, ${Y}) comes back as (${a.toFixed(2)}, ${b.toFixed(2)})`);
  }
  // Every keel point sits on the keel line.
  const e = controlError(by('keel line'), marks['keel line'].img.map(([x, y]) => fit.map(x, y)));
  assert.ok(Math.max(...e.ends.map(Math.abs)) < 1e-6);
});

test('a drawing whose decks are all drawn too high above its own keel is held to the documented heights', () => {
  // As the Shipbuilder's profile: keel and tank top right, every deck from E up 0.2 m high.
  const lifted = (x, y) => { const [X, Y] = bent(x, y); return [X, Y - 0.2 * Math.min(1, Math.max(0, (Y - 2) / 11))]; };
  const marks = {};
  for (const t of targets) {
    const put = (pts) => { marks[t.id] = { type: t.type, img: pts.map(([X, Y]) => drawn(lifted, X, Y)) }; };
    if (t.type === 'cline') put([14, 80, 150, 200, 234].map((X) => [X, 0]));
    if (t.type === 'xpoint') put([[t.x, t.y], [t.x, t.y]]);
    if (t.type === 'xline') put([[t.x, t.y[0]], [t.x, t.y[1]]]);
    if (t.type === 'level') put([t.x[0] + 2, t.x[1] - 2].map((X) => [X, t.level(X)]));
  }
  const fit = solvePlan(targets, marks);
  assert.ok(fit.heights.on && fit.heights.max > 0.1, `heights were moved by up to ${fit.heights.max.toFixed(2)} m`);
  // Every marked deck, the tank top and the keel end at their documented heights.
  // (Not the decks at the bow and stern, which are only measured.)
  for (const t of targets.filter((q) => (q.type === 'level' && !q.measure) || q.type === 'cline')) {
    const e = controlError(t, marks[t.id].img.map(([x, y]) => fit.map(x, y)));
    assert.ok(Math.max(...e.ends.map(Math.abs)) < 0.05, `${t.id} is left ${e.ends.map((v) => v.toFixed(3))} m out`);
  }
  // Something between two decks, and something above the highest, come right too.
  for (const [X, Y] of [[110, 15], [110, 24], [110, 40], [110, 5]]) {
    const [x, y] = drawn(lifted, X, Y), b = fit.map(x, y)[1];
    assert.ok(Math.abs(b - Y) < 0.12, `height ${Y} m comes back as ${b.toFixed(2)}`);
  }
  // And nothing moves along the ship because of it.
  const [x, y] = drawn(lifted, 150, 20);
  assert.ok(Math.abs(fit.map(x, y)[0] - 150) < 0.2);
});

test('a shared feature is measured, not believed, and its place carries over to the plans', () => {
  // Put No. 2 hatch 0.6 m further forward than the model has it, and 0.3 m longer.
  const t = by('No. 2 hatch'), truth = [t.x[0] + 0.6, t.x[1] + 0.9];
  const without = solvePlan(targets, markAll()), marks = markAll({ 'No. 2 hatch': truth }), fit = solvePlan(targets, marks);
  // Marking it changes nothing about how the profile is straightened.
  for (const [x, y] of [[20, 5], [130, 30], [220, 12]]) assert.deepEqual(fit.map(x, y), without.map(x, y));
  const ties = profileTies(marks);
  assert.ok(Math.abs(ties['No. 2 hatch'][0] - truth[0]) < 0.15 && Math.abs(ties['No. 2 hatch'][1] - truth[1]) < 0.15, `measured at ${ties['No. 2 hatch'].map((v) => v.toFixed(2))}`);
  // On a deck plan the hatch is now expected where the profile has it.
  const onE = tiedTargets('E', marks).find((q) => q.id === 'No. 2 hatch'), plain = controlTargets('E').find((q) => q.id === 'No. 2 hatch');
  assert.ok(onE.tied && Math.abs(onE.x[0] - truth[0]) < 0.15 && Math.abs(plain.x[0] - t.x[0]) < 1e-9);
  // Features not marked on the profile keep the model's place.
  assert.ok(!tiedTargets('E', marks).find((q) => q.id === 'No. 1 hatch').tied);
  // An uptake's walls slope below C deck, so a tie from the profile is not used on D.
  const up = by('uptake 2'), m2 = markAll({ 'uptake 2': [up.x[0] + 0.5, up.x[1] + 0.5] });
  assert.ok(tiedTargets('C', m2).find((q) => q.id === 'uptake 2').tied);
  assert.ok(!tiedTargets('D', m2).find((q) => q.id === 'uptake 2').tied);
});
