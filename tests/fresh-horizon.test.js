// Dull paint out of doors mirrors the horizon softly (around() in fresh/app/scene.wgsl).
// Her black side is nearly upright: from the quay the mirrored look crosses the horizon
// wherever the plating leans a hair more or less, and that ran in long smears (#2565).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const text = readFileSync(new URL('../fresh/app/scene.wgsl', import.meta.url), 'utf8'), body = text.slice(text.indexOf('fn around('), text.indexOf('fn ', text.indexOf('fn around(') + 5));
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// The share of sky in the mirror at a slope z, read from the lines of the shader; 1 above, 0 below.
const how = body.match(/let wide = ([\d.]+) \* rough \* rough;[^]*?wide > ([\d.]+)\)[^]*?smoothstep\(-wide, wide, r\.z\)/);
const share = (rough, z) => { const wide = how[1] * rough * rough, sharp = v => 1 - smooth(0, .1, -v); return Math.abs(z) < wide && wide > how[2] ? sharp(-.5 * wide) + (1 - sharp(-.5 * wide)) * smooth(-wide, wide, z) : sharp(z); };

test('the horizon is as wide as the stuff is dull', () => {
  assert.ok(how, 'around() no longer widens the horizon by the roughness');
  const steep = rough => { let most = 0; for (let z = -.9; z < .9; z += .01) most = Math.max(most, Math.abs(share(rough, z + .05) - share(rough, z))); return most; };
  assert.ok(steep(.448) < .15, `black paint: ${steep(.448).toFixed(2)} of the way from sky to sea in .05 of slope`); // it was .69
  assert.ok(steep(.1) > .5, 'glass and varnish keep a sharp one');
});
