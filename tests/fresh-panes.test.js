// Light of a room on the inner side of its obscured windows.
import test from 'node:test';
import assert from 'node:assert/strict';
import {through} from '../fresh/panes.mjs';

test('points in the frame take the light of the open ones of their own sheet', () => {
  // Two sheets: points 10..14 with one open point in the middle, points 20..22 all open.
  const panes = [10, 11, 12, 13, 14, 20, 21, 22], light = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [.01, 0, 0], [3, 2, 1], [.5, .5, .5], [.4, .4, .4], [.6, .6, .6]];
  const out = through(panes, light, [10, 11, 14, 11, 12, 14, 12, 13, 14, 13, 10, 14, 20, 21, 22, 1, 2, 3, 10, 11, 5]);
  for (const j of [0, 1, 2, 3, 4]) assert.deepEqual(out[j], [3, 2, 1]);
  assert.deepEqual(out.slice(5), light.slice(5), 'a sheet with even light stays as it is');
  assert.deepEqual(light[0], [0, 0, 0], 'what was given is not changed');
});
test('a window of a dark room stays dark', () => {
  assert.deepEqual(through([1, 2, 3], [[0, 0, 0], [0, 0, 0], [0, 0, 0]], [1, 2, 3]), [[0, 0, 0], [0, 0, 0], [0, 0, 0]]);
});
