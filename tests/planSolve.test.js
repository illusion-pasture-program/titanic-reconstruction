// The plan solver, on plans distorted in known ways.

import test from 'node:test';
import assert from 'node:assert/strict';
import { solvePlan } from '../src/ship/planSolve.js';
import { controlError } from '../src/ship/controls.js';

// Fifteen bulkheads, four boxes and the two ends, as on a full deck plan.
const targets = [
  { id: 'aft end', type: 'point', x: -3, y: 0 }, { id: 'stem', type: 'point', x: 259, y: 0 },
  ...[11, 28, 45, 64, 81, 102, 113, 132, 149, 166, 184, 200, 216, 231, 245].map((x, i) => ({ id: `bulkhead ${i}`, type: 'line', x, y: 14 - Math.abs(x - 128) * 0.07 })),
  { id: 'hatch a', type: 'rect', x: [23, 26], y: 2.9 }, { id: 'hatch b', type: 'rect', x: [209, 213], y: 3.1 },
  { id: 'casing a', type: 'rect', x: [106, 123], y: 3.1 }, { id: 'casing b', type: 'rect', x: [140, 157], y: 3.1 },
];
// A sheet that is shifted, scaled, turned and seen at a slant: picture -> ship.
const sheet = (x, y) => {
  const u = (x - 126) / 130, v = y / 130, k = 1 + 0.004 * u - 0.01 * v, t = 0.0025;
  const X = 1.006 * u * Math.cos(t) - v * Math.sin(t) + 0.012, Y = 1.006 * u * Math.sin(t) + 0.99 * v * Math.cos(t) - 0.004;
  return [126 + (130 * X) / k, (130 * Y) / k];
};
// Where a point of the ship is drawn on a picture distorted by `f`.
const drawn = (f, X, Y) => { let x = X, y = Y; for (let k = 0; k < 40; k++) { const [a, b] = f(x, y); x += X - a; y += Y - b; } return [x, y]; };
const markAll = (f, nudge = {}) => Object.fromEntries(targets.map((t) => {
  const d = nudge[t.id] ?? 0;
  const pts = t.type === 'rect' ? [[t.x[0] + d, t.y], [t.x[1] + d, -t.y]] : t.type === 'line' ? [[t.x + d, t.y], [t.x + d, -t.y]] : [[t.x + d, 0], [t.x + d, 0]];
  return [t.id, { type: t.type, img: pts.map(([X, Y]) => drawn(f, X, Y)) }];
}));
const worst = (fit, marks, skip = []) => Math.max(...targets.filter((t) => !skip.includes(t.id)).flatMap((t) => {
  const e = controlError(t, marks[t.id].img.map(([x, y]) => fit.map(x, y)));
  return [...e.along, e.across].map(Math.abs);
}));

test('nothing marked gives no correction', () => {
  assert.equal(solvePlan(targets, {}), null);
});

test('one mark gives a plain shift, not a wild guess', () => {
  const marks = { 'bulkhead 7': { type: 'line', img: [[133.5, 14], [133.5, -14]] } };
  const fit = solvePlan(targets, marks);
  assert.ok(Math.abs(fit.map(133.5, 0)[0] - 132) < 0.05, 'the marked bulkhead is brought home');
  assert.ok(Math.abs(fit.map(20, 0)[0] - 18.5) < 0.3 && Math.abs(fit.map(250, 0)[0] - 248.5) < 0.3, 'and the rest of the plan moves with it');
  assert.ok(Math.abs(fit.sheet.scaleAlong - 1) < 0.002 && Math.abs(fit.sheet.turnDeg) < 0.05);
});

test('a shifted, scaled, turned and slanted sheet is undone', () => {
  const marks = markAll(sheet), fit = solvePlan(targets, marks);
  assert.ok(worst({ map: (x, y) => [x, y] }, marks) > 1, 'the distortion is a metre or more to begin with');
  assert.ok(worst(fit, marks) < 0.08, `left over ${worst(fit, marks).toFixed(3)} m`);
  assert.ok(Math.abs(fit.sheet.turnDeg - (0.0025 * 180) / Math.PI) < 0.03, 'the turn is recognised as a turn');
  // A point nobody marked, off the centreline, comes out right too.
  const [x, y] = drawn(sheet, 90, 9), [X, Y] = fit.map(x, y);
  assert.ok(Math.hypot(X - 90, Y - 9) < 0.08);
});

test('the drawn centre line alone straightens a turned sheet', () => {
  const cl = [{ id: 'centre line', type: 'cline', x: [0, 259], y: 0 }];
  const turned = (x, y) => { const t = 0.004; return [126 + (x - 126) * Math.cos(t) - y * Math.sin(t), (x - 126) * Math.sin(t) + y * Math.cos(t) + 0.6]; };
  const marks = { 'centre line': { type: 'cline', img: [drawn(turned, 12, 0), drawn(turned, 240, 0)] } };
  const fit = solvePlan(cl, marks);
  const e = controlError(cl[0], marks['centre line'].img.map(([x, y]) => fit.map(x, y)));
  assert.ok(Math.max(...e.ends.map(Math.abs)) < 0.05, `ends left ${e.ends.map((v) => v.toFixed(3))} m off`);
  assert.ok(Math.abs(fit.sheet.turnDeg - (0.004 * 180) / Math.PI) < 0.03, `turn found as ${fit.sheet.turnDeg.toFixed(3)} deg`);
  // It says nothing about fore and aft, so nothing moves that way.
  assert.ok(Math.abs(fit.map(126, 0)[0] - 126) < 0.05);
});

test('points along a bowed centre line pull the plan on to centre and move nothing fore or aft', () => {
  const cl = { id: 'centre line', type: 'cline', x: [0, 259], y: 0 }, all = [cl, ...targets];
  // The sheet as before, with its middle sagging 0.7 m to starboard.
  const bowed = (x, y) => { const [X, Y] = sheet(x, y); return [X, Y - 0.7 * Math.exp(-(((X - 125) / 50) ** 2))]; };
  const base = markAll(bowed);
  const ends = { ...base, 'centre line': { type: 'cline', img: [drawn(bowed, 10, 0), drawn(bowed, 250, 0)] } };
  const many = { ...base, 'centre line': { type: 'cline', img: [10, 50, 90, 125, 160, 200, 250].map((X) => drawn(bowed, X, 0)) } };
  const f2 = solvePlan(all, ends), f7 = solvePlan(all, many);
  // Every marked point ends exactly on the centre line.
  for (const [x, y] of many['centre line'].img) assert.ok(Math.abs(f7.map(x, y)[1]) < 1e-6, `point at ${x.toFixed(0)} m is left ${f7.map(x, y)[1].toExponential(1)} m off`);
  // With only the two ends the sag amidships is still there; with points along it, it is gone.
  const mid = drawn(bowed, 125, 0), between = drawn(bowed, 107, 0);
  assert.ok(Math.abs(f2.map(...mid)[1]) > 0.3, 'two ends alone leave the middle off centre');
  assert.ok(Math.abs(f7.map(...between)[1]) < 0.08, `between points it is ${f7.map(...between)[1].toFixed(3)} m off`);
  // And nothing has moved along the ship because of them.
  for (const X of [20, 80, 132, 190, 240]) {
    const p = drawn(bowed, X, 6);
    assert.ok(Math.abs(f7.map(...p)[0] - f2.map(...p)[0]) < 0.02, `at ${X} m the plan moved ${(f7.map(...p)[0] - f2.map(...p)[0]).toFixed(3)} m fore and aft`);
  }
});

test('a line that should run parallel to the centre line is straightened, on its own side only', () => {
  const cl = { id: 'centre line', type: 'cline', x: [0, 259], y: 0 }, all = [cl, ...targets];
  // The port side bulges out amidships, more the further out; the centre line and the starboard side are true.
  const bulge = (x, y) => { const [X, Y] = sheet(x, y); return [X, Y - (Y > 0 ? (Y / 9) * 0.6 * Math.exp(-(((X - 130) / 40) ** 2)) : 0)]; };
  const base = { ...markAll(bulge), 'centre line': { type: 'cline', img: [10, 130, 250].map((X) => drawn(bulge, X, 0)) } };
  const withLine = { ...base, 'straight line 1': { type: 'parallel', img: [60, 95, 130, 165, 200].map((X) => drawn(bulge, X, 9)) } };
  const before = solvePlan(all, base), fit = solvePlan(all, withLine);
  const ys = (f, pts) => pts.map(([x, y]) => f.map(x, y)[1]);
  const spread = (v) => Math.max(...v) - Math.min(...v);
  // Without the line the wall is left bowed; with it every marked point is the same distance out.
  assert.ok(spread(ys(before, withLine['straight line 1'].img)) > 0.3, 'the wall is bowed by more than 0.3 m to begin with');
  assert.ok(spread(ys(fit, withLine['straight line 1'].img)) < 1e-6, `left bowed by ${spread(ys(fit, withLine['straight line 1'].img)).toExponential(1)} m`);
  assert.equal(fit.straight.n, 1);
  // Half way out the plan is moved half as much as at the line; on the centre line and to starboard, not at all.
  const half = drawn(bulge, 130, 4.5), on = drawn(bulge, 130, 9), stbd = drawn(bulge, 130, -9), centre = drawn(bulge, 130, 0);
  const moved = (p) => fit.map(...p)[1] - before.map(...p)[1];
  assert.ok(Math.abs(moved(on)) > 0.15 && Math.abs(moved(half) / moved(on) - 0.5) < 0.06, `moved ${moved(half).toFixed(2)} m half way out against ${moved(on).toFixed(2)} m at the line`);
  // (The line also has a small say in the fit of the sheet as a whole, so "not at all" is to a few centimetres.)
  assert.ok(Math.abs(moved(stbd)) < 0.05, `starboard moved ${moved(stbd).toFixed(3)} m`);
  assert.ok(Math.abs(fit.map(...centre)[1]) < 1e-6, 'the centre line stays put');
  // Nothing moves along the ship, and well past the line's ends nothing moves at all.
  for (const [X, Y] of [[130, 9], [80, 5], [240, 6], [20, 8]]) {
    const p = drawn(bulge, X, Y);
    assert.ok(Math.abs(fit.map(...p)[0] - before.map(...p)[0]) < 0.03, `at ${X} m the plan moved ${(fit.map(...p)[0] - before.map(...p)[0]).toFixed(3)} m fore and aft`);
  }
  const far = drawn(bulge, 240, 6);
  assert.ok(Math.abs(fit.map(...far)[1] - before.map(...far)[1]) < 0.03, 'past the end of the line the plan is left alone');
});

test('lines drawn across the ship are made square and centred, and are never treated as lines along it', () => {
  // A plan with no bulkheads to go by (a boat deck): only a centre line, and house ends drawn across.
  const few = [{ id: 'centre line', type: 'cline', x: [0, 259], y: 0 }];
  // Sheared more towards the stern, and its middle sagging to starboard between the centre line's two ends.
  const warp = (x, y) => [x + 0.02 * ((200 - x) / 100) * y, y - 0.5 * Math.exp(-(((x - 120) / 40) ** 2))];
  const base = { 'centre line': { type: 'cline', img: [drawn(warp, 20, 0), drawn(warp, 240, 0)] } };
  const marks = { ...base };
  // Five house ends, of different widths, each truly square and centred.
  [[196, 14.2], [161, 14.5], [103, 14.5], [92, 6.5], [63, 8.2]].forEach(([X, half], i) => {
    marks[`straight line ${i + 1}`] = { type: 'parallel', img: [drawn(warp, X, half), drawn(warp, X, -half)] };
  });
  const before = solvePlan(few, base), fit = solvePlan(few, marks);
  assert.equal(fit.straight.across, 5);
  // The page lists the lines among its features as well: that changes nothing.
  const listed = solvePlan([...few, ...Object.keys(marks).filter((id) => id !== 'centre line').map((id) => ({ id, type: 'parallel', x: [0, 0], y: 0 }))], marks);
  assert.deepEqual(listed.map(100, 5), fit.map(100, 5));
  assert.deepEqual(listed.sheet, fit.sheet);
  assert.equal(fit.straight.n, 0, 'none is taken for a line along the ship');
  let worstBefore = 0;
  for (let i = 1; i <= 5; i++) {
    const pts = marks[`straight line ${i}`].img, [p, s] = pts.map(([x, y]) => fit.map(x, y)), [p0, s0] = pts.map(([x, y]) => before.map(x, y));
    worstBefore = Math.max(worstBefore, Math.abs(p0[0] - s0[0]), Math.abs(p0[1] + s0[1]) / 2);
    assert.ok(Math.abs(p[0] - s[0]) < 0.02, `line ${i} leans ${(p[0] - s[0]).toFixed(3)} m`);
    assert.ok(Math.abs(p[1] + s[1]) < 0.02, `line ${i}'s ends are ${(p[1] + s[1]).toFixed(3)} m apart in their distance from the centre line`);
  }
  assert.ok(worstBefore > 0.3, 'they were out by more than 0.3 m to begin with');
  // The plan is not thrown about: nothing moves by more than the distortion that was there.
  for (let X = 0; X <= 260; X += 10) for (const Y of [-12, -5, 0, 5, 12]) {
    const [x, y] = drawn(warp, X, Y), [a, b] = fit.map(x, y);
    assert.ok(Math.abs(a - X) < 0.6 && Math.abs(b - Y) < 0.6, `(${X}, ${Y}) ends at (${a.toFixed(2)}, ${b.toFixed(2)})`);
  }
});

test('a line across the ship that disagrees with centre-line points beside it evens the sides, and puts no notch in the plan', () => {
  const few = [{ id: 'centre line', type: 'cline', x: [0, 259], y: 0 }];
  // Centre-line points every few metres, and a line across whose middle is 0.3 m off them.
  const marks = {
    'centre line': { type: 'cline', img: [20, 110, 124, 128.6, 133.9, 139, 150, 240].map((x) => [x, 0]) },
    'straight line 3': { type: 'parallel', img: [[130, 9.6], [130, -10.2]] },
  };
  const fit = solvePlan(few, marks);
  const [p, s] = marks['straight line 3'].img.map(([x, y]) => fit.map(x, y));
  assert.ok(Math.abs(p[1] + s[1]) < 0.01, 'its ends are the same distance out');
  assert.ok(Math.abs(p[1] - s[1] - 19.8) < 0.01, 'and it is as long as it was');
  for (let x = 100; x <= 160; x += 0.25) {
    assert.ok(Math.abs(fit.map(x, 0)[1]) < 1e-6, `the centre line stays put at ${x}`);
    const step = Math.abs(fit.map(x + 0.25, 12)[1] - fit.map(x, 12)[1]);
    assert.ok(step < 0.01, `a fore-and-aft wall steps ${step.toFixed(3)} m in a quarter of a metre at ${x}`);
  }
});

test('a short line across the ship, close to a long one, does not throw the ship\'s side about', () => {
  const few = [{ id: 'centre line', type: 'cline', x: [0, 259], y: 0 }];
  // The end of a casing, 5.7 m wide, less than a metre from a wall right across the ship. Each is a few
  // centimetres out in its own way, which over the casing's short length is a large lean and stretch.
  const marks = {
    'centre line': { type: 'cline', img: [[-10, 0], [130, 0], [260, 0]] },
    'straight line 3': { type: 'parallel', img: [[31.3, 12.6], [31.6, -12.65]] },
    'straight line 4': { type: 'parallel', img: [[30.55, 2.74], [30.7, -2.95]] },
  };
  const fit = solvePlan(few, marks);
  for (const id of ['straight line 3', 'straight line 4']) {
    const [p, s] = marks[id].img.map(([x, y]) => fit.map(x, y));
    assert.ok(Math.abs(p[0] - s[0]) < 0.01 && Math.abs(p[1] + s[1]) < 0.01, `${id} is square and its ends the same distance out`);
  }
  // Out at the ship's side nothing is squeezed or stretched by more than a few per cent, and nothing folds.
  for (const Y of [-14, -8, 8, 14]) for (let x = 20; x <= 45; x += 0.25) {
    const a = fit.map(x, Y), b = fit.map(x + 0.25, Y), stretch = (b[0] - a[0]) / 0.25;
    assert.ok(stretch > 0.85 && stretch < 1.15, `at x ${x}, y ${Y} the plan is stretched ${stretch.toFixed(2)} times along the ship`);
    assert.ok(Math.abs(b[1] - a[1]) < 0.04, `at x ${x}, y ${Y} a fore-and-aft wall steps ${(b[1] - a[1]).toFixed(3)} m in a quarter of a metre`);
  }
});

test('a line drawn askew is not "straightened" at the plan\'s expense', () => {
  const few = [{ id: 'centre line', type: 'cline', x: [0, 259], y: 0 }];
  const marks = {
    'centre line': { type: 'cline', img: [[20, 0], [240, 0]] },
    // Three points that are nowhere near one distance out: not a line parallel to the centre line.
    'straight line 1': { type: 'parallel', img: [[60, 9], [61, -7], [62, 8]] },
  };
  const fit = solvePlan(few, marks);
  assert.equal(fit.straight.n, 0, 'it is left out');
  for (const [X, Y] of [[61, 5], [61, -5], [100, 8], [30, 3]]) {
    const [a, b] = fit.map(X, Y);
    assert.ok(Math.abs(a - X) < 0.3 && Math.abs(b - Y) < 0.3, `(${X}, ${Y}) ends at (${a.toFixed(2)}, ${b.toFixed(2)})`);
  }
});

test('a plan drawn too wide at one end and too narrow at the other is held to the hull by its hull line', () => {
  // Breadth is the one thing bulkheads, hatches and casings say next to
  // nothing about away from the middle body. The hull's breadth at a deck's
  // floor is known (from the builders' body plan), so the handles put on the
  // plan's dashed hull line say how wide the plan should be, all along.
  const hb = (X) => Math.max(0, 14 * (1 - Math.abs((X - 128) / 136) ** 3)); // the hull at this deck
  const wide = (x, y) => [x, y / (1.03 - (0.045 * x) / 259)]; // 3 per cent wide at the stern, 1.5 narrow at the bow
  const plan = [
    { id: 'centre line', type: 'cline', x: [0, 259], y: 0 },
    ...[28, 81, 132, 184, 231].map((x, i) => ({ id: `bulkhead ${i}`, type: 'line', x, y: hb(x), yKnown: false })),
    { id: 'hull, dashed line', type: 'level', hull: true, x: [-5, 262], y: 14, level: hb },
  ];
  const at = [2, 12, 30, 50, 75, 100, 128, 155, 180, 205, 225, 245, 256];
  const marks = {
    'centre line': { type: 'cline', img: [[5, 0], [250, 0]] },
    ...Object.fromEntries(plan.filter((t) => t.type === 'line').map((t) => [t.id, { type: 'line', img: [drawn(wide, t.x, t.y), drawn(wide, t.x, -t.y)] }])),
    // Thirteen handles on the drawn line, and two never moved off the model's
    // line (as if the model were a metre out there): those must count for nothing.
    'hull, dashed line': { type: 'level', img: [...at.map((X) => drawn(wide, X, hb(X))), [60, hb(60) + 1], [190, hb(190) + 1]].sort((a, b) => a[0] - b[0]), placed: [] },
  };
  marks['hull, dashed line'].placed = marks['hull, dashed line'].img.map(([x, y]) => Math.abs(wide(x, y)[1] - hb(x)) < 0.5);
  assert.equal(marks['hull, dashed line'].placed.filter(Boolean).length, 13);
  const side = (fit, X) => fit.map(...drawn(wide, X, hb(X)))[1] - hb(X);
  const without = solvePlan(plan.filter((t) => !t.hull), marks), fit = solvePlan(plan, marks);
  assert.ok(Math.abs(side(without, 30)) > 0.15 && Math.abs(side(without, 128)) > 0.08, `without the hull line the ship's side is left ${side(without, 30).toFixed(2)} and ${side(without, 128).toFixed(2)} m out`);
  assert.ok(fit.side.on && fit.side.n === 5, `${fit.side.n} handles hold the breadth (those where the hull is 12 m out or more)`);
  for (const X of [75, 100, 128, 155, 180]) {
    assert.ok(Math.abs(side(fit, X)) < 0.06, `the ship's side at x=${X} is left ${side(fit, X).toFixed(3)} m out`);
    // Both sides alike, and the centre line stays where it is.
    const [, ys] = fit.map(...drawn(wide, X, -hb(X)));
    assert.ok(Math.abs(ys + hb(X)) < 0.06 && Math.abs(fit.map(X, 0)[1]) < 1e-6, `starboard side and centre line at x=${X}`);
    // Half way out moves in proportion.
    assert.ok(Math.abs(fit.map(...drawn(wide, X, hb(X) / 2))[1] - hb(X) / 2) < 0.04, `half way out at x=${X}`);
  }
  // Towards the ends the handles do not count, but the plan keeps the scaling
  // it has where they stop, which is better than none.
  for (const X of [30, 225]) assert.ok(Math.abs(side(fit, X)) < Math.abs(side(without, X)) + 0.02 && Math.abs(side(fit, X)) < 0.12, `the ship's side at x=${X} is left ${side(fit, X).toFixed(3)} m out (${side(without, X).toFixed(3)} without)`);
  // Nothing moves fore or aft because of it.
  for (const X of [30, 128, 225]) assert.ok(Math.abs(fit.map(X, 10)[0] - without.map(X, 10)[0]) < 0.02, `x=${X} stays where it was along the ship`);
});

test('paper stretched in the middle is undone on top of that', () => {
  const stretched = (x, y) => { const [X, Y] = sheet(x, y); return [X + 0.9 * Math.exp(-(((X - 120) / 45) ** 2)), Y]; };
  const marks = markAll(stretched), fit = solvePlan(targets, marks);
  assert.ok(fit.local.on);
  assert.ok(worst(fit, marks) < 0.2, `left over ${worst(fit, marks).toFixed(3)} m`);
});

test('paper twisted one way at the stern and the other at the bow is untwisted', () => {
  // Port side drawn further aft at the stern and further forward at the bow.
  const twisted = (x, y) => { const [X, Y] = sheet(x, y); return [X + 0.05 * ((X - 126) / 126) * Y, Y]; };
  const marks = markAll(twisted), fit = solvePlan(targets, marks);
  const lean = (f) => Math.max(...targets.filter((t) => t.type === 'line').map((t) => { const [[a], [b]] = marks[t.id].img.map(([x, y]) => f(x, y)); return Math.abs(a - b); }));
  assert.ok(lean((x, y) => [x, y]) > 0.4, `the bulkheads lean by up to ${lean((x, y) => [x, y]).toFixed(2)} m as drawn`);
  assert.ok(fit.local.twist);
  assert.ok(lean(fit.map) < 0.12, `they still lean ${lean(fit.map).toFixed(3)} m`);
  assert.ok(worst(fit, marks) < 0.2, `left over ${worst(fit, marks).toFixed(3)} m`);
});

test('a feature drawn out of place is left out of place, and the rest still fit', () => {
  const marks = markAll(sheet, { 'hatch b': 1.4 }), fit = solvePlan(targets, marks);
  const e = controlError(targets.find((t) => t.id === 'hatch b'), marks['hatch b'].img.map(([x, y]) => fit.map(x, y)));
  assert.ok(Math.min(...e.along) > 1.0, `the hatch still stands ${e.along[0].toFixed(2)} m out`);
  assert.ok(worst(fit, marks, ['hatch b']) < 0.2, `the others are left ${worst(fit, marks, ['hatch b']).toFixed(3)} m out`);
});
