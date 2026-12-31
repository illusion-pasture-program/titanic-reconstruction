// The fine shadow map holds only what stands near its middle. Where the shader believes it beyond that,
// a side of the ship lies in the sun of an empty map, with an edge that hops along as the camera moves.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const ts = readFileSync(new URL('../fresh/app/renderer.ts', import.meta.url), 'utf8'), wgsl = readFileSync(new URL('../fresh/app/scene.wgsl', import.meta.url), 'utf8');

test('the fine shadow map is believed no farther than it holds the ship', () => {
  const back = +ts.match(/back = far \? \d+ : (\d+)/)[1], [, from, to] = ts.match(/far \? \d+ : (\d+), far \? \d+ : (\d+)\), view/), held = +ts.match(/far \|\| away\(b, c\) < (\d+)/)[1];
  const [, deep, middle, reach] = wgsl.match(/abs\(c\.z \* ([\d.]+) - ([\d.]+)\) \/ ([\d.]+), 0\.0, indoors/);
  assert.equal(+deep, to - from, 'depth of the map in metres'); assert.equal(+middle, back - from, 'where its middle lies');
  assert.ok(+reach < +held, `believed ${reach} m along the ray, but it holds ${held} m`);
});
