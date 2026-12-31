// The ship mirrored in the sea: fresh/app/sides.ts takes the pictures, shipIn()
// of scene.wgsl looks them up. Both must mean the same place of the ship.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SIDE, sideCamera} from '../fresh/app/sides.ts';

const text = f => readFileSync(new URL('../fresh/app/' + f, import.meta.url), 'utf8'), wgsl = text('scene.wgsl'), here = wgsl.slice(wgsl.indexOf('fn shipIn('), wgsl.indexOf('fn skySea(')), look = wgsl.slice(wgsl.indexOf('fn sideAt('), wgsl.indexOf('fn shipIn('));

test('the shader reads a place of the ship where the camera of that side put it', () => {
  const [, from, long, below, high] = look.match(/\(q\.x \+ ([\d.]+)\) \/ ([\d.]+), 1\.0 - \(q\.z \+ ([\d.]+)\) \/ ([\d.]+)\)/).map(Number), low = -below;
  assert.deepEqual([-from, long, low, high], [SIDE.from, SIDE.long, SIDE.low, SIDE.high]);
  assert.match(look, /select\(at\.x, 1\.0 - at\.x, port\)/); assert.equal(+here.match(/0\.5 \/ ([\d.]+)\)/)[1], SIDE.high);
  for (const i of [0, 1]) for (const [x, z] of [[0, 10.35], [129.5, 30], [262, 60]]) {
    const c = sideCamera(i), deep = SIDE.off - SIDE.plate, right = i ? -1 : 1;
    const u = (right * (x - c.eye[0]) / deep / c.across + 1) / 2, v = (1 - (z - c.eye[2]) / deep / c.up) / 2, at = (x + from) / long;
    assert.ok(Math.abs(u - (i ? 1 - at : at)) < 1e-6, `across, side ${i}`); assert.ok(Math.abs(v - (1 - (z - low) / high)) < 1e-6, `up, side ${i}`);
  }
});

test('a mirrored look meets her own surface, not a rule of widths: a funnel is not as wide as the hull', () => {
  const [w, h] = look.match(/vec2f\(([\d.]+), ([\d.]+)\); let d = textureLoad\(sideDepth/).slice(1).map(Number); assert.deepEqual([w, h], [SIDE.w, SIDE.h]);
  const [, off, near] = look.match(/let out = ([\d.]+) - ([\d.]+) \/ d;/).map(Number); assert.equal(off, SIDE.off);
  // What the lens writes for a point of the side, read back as its distance from the middle line.
  assert.match(text('renderer.ts'), new RegExp(`NEAR = ${String(near).replace(/^0/, '0?').replace('.', '\\.')}`));
  for (const y of [0, 3.7, 13.9]) { const d = Math.fround(near / (SIDE.off - y)); assert.ok(Math.abs(off - near / d - y) < .01, `${y} m out`); }
  assert.doesNotMatch(here, /waterline\(/); assert.match(text('renderer.ts'), /view: depth, depthClearValue: 0, depthLoadOp: 'clear', depthStoreOp: 'store'/);
});

test('a picture holds the whole ship, pixels are square and their size is the one the blur counts with', () => {
  assert.ok(SIDE.from < -4 && SIDE.from + SIDE.long > 270 && SIDE.low < 0 /* the keel, when her stern stands out of the water */ && SIDE.low + SIDE.high > 70);
  const wide = SIDE.long / SIDE.w; assert.ok(Math.abs(wide / (SIDE.high / SIDE.h) - 1) < .002);
  assert.ok(Math.abs(+here.match(/foot\) \/ ([\d.]+), 1\.0\)/)[1] / wide - 1) < .002);
});

test('no lights are invented in the sea', () => assert.doesNotMatch(here, /hash|fract/));
