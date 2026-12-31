// The plates of The Shipbuilder 1911 show the class, Olympic first: what is read from them alone is no measurement of
// Titanic. The same rule stands in fresh-whole.test.js, which takes twelve minutes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('no part of trades/ways.mjs calls a place measured that only the class plates show', () => {
  const text = readFileSync(new URL('../fresh/ship/trades/ways.mjs', import.meta.url), 'utf8');
  for (const [i, line] of text.split('\n').entries()) if (/status: 'measured'/.test(line)) assert.match(line, /NARA|White Star/, `line ${i + 1}`);
});
