// The fine shadow map for an eye far off, and the sun of a photograph (owner's notes 21, 27, 30).
import test from 'node:test';
import assert from 'node:assert/strict';
import {farSeen, AFAR} from '../fresh/app/afar.ts';
import {pairs, viewOf} from '../fresh/crew/compare.mjs';

// An eye at the origin that looks along +x with +z up: right is -y.
const view = [0, 0, -1, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1];
const lens = (l, r, b, t) => { const P = new Array(16).fill(0); P[0] = 2 / (r - l); P[5] = 2 / (t - b); P[8] = (r + l) / (r - l); P[9] = (t + b) / (t - b); return P; };
const wall = at => (o, d) => d[0] > 0 && Math.abs(d[2] / d[0]) < .2 ? at / d[0] : undefined; // a wall across x = at, sky above

test('far off, the map lies on what fills the middle of the picture; near by it stays before the eye', () => {
  const at = farSeen({eye: [0, 0, 0], view, proj: lens(-.1, .1, -.1, .1)}, wall(400));
  assert.ok(Math.hypot(at[0] - 400, at[1], at[2]) < 1e-6, String(at));
  assert.equal(farSeen({eye: [0, 0, 0], view, proj: lens(-.1, .1, -.1, .1)}, wall(AFAR - 1)), null);
});
test('for a piece of a photograph it is the middle of the piece, not of the lens', () => {
  const at = farSeen({eye: [0, 0, 0], view, proj: lens(.2, .3, .05, .15)}, wall(100));
  assert.ok(Math.abs(at[1] + 25) < 1e-6 && Math.abs(at[2] - 10) < 1e-6, String(at));
});
test('with sky in the middle it takes what stands beside or below; with nothing at all, null', () => {
  assert.ok(farSeen({eye: [0, 0, 0], view, proj: lens(-.5, .5, -.25, .75)}, wall(100)));
  assert.equal(farSeen({eye: [0, 0, 0], view, proj: lens(-.1, .1, -.1, .1)}, () => undefined), null);
});
test('the sun of a pair reaches its view, stands over the horizon, and says how it was found', () => {
  const own = pairs().filter(p => p.sun); assert.ok(own.some(p => p.id === 'broadside'));
  for (const p of own) { assert.deepEqual(viewOf(p).sun, p.sun); assert.ok(p.sun[2] > .1 && p.sunBy, p.id); }
  assert.equal(viewOf(pairs().find(p => !p.sun)).sun, undefined);
});
