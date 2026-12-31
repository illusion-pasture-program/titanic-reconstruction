// The word that holds part, leaf and indoors: fresh/app/bits.ts, and those who write it out by hand.
//   node --test tests/fresh-bits.test.js
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LEAF_BITS, LEAVES, PARTS, PART_BITS, WORK, leafOf, partOf, wordOf} from '../fresh/app/bits.ts';
import {keepBits} from '../fresh/app/forms.ts';
import {WORKS} from '../fresh/ship/works.mjs';

const parts = [0, 1, 8191, 8192, 9972, 16383, 16384, PARTS - 1], leaves = [0, 1, 131, LEAVES - 1, WORKS, WORKS + 77];
const text = f => readFileSync(new URL(`../fresh/${f}`, import.meta.url), 'utf8');

test('part, leaf and indoors come back as they went in', () => {
  for (const p of parts) for (const l of leaves) for (const inside of [false, true]) {
    const w = wordOf(p, l, inside);
    assert.equal(partOf(w), p); assert.equal(leafOf(w), l); assert.equal(w >>> 31, inside ? 1 : 0);
    assert.equal(!!(w & LEAF_BITS), l > 0); assert.equal(!!(w & WORK), l >= WORKS);
  }
});
test('no two of them share a bit', () => assert.equal((PART_BITS | LEAF_BITS | 0x80000000) >>> 0, 0xffffffff) || assert.equal(PART_BITS & LEAF_BITS, 0));
test('a word of an older pack reads as before', () => {
  for (const p of [0, 77, 7507, 8191]) for (const l of [0, 5, 3000, WORKS + 9]) { const old = (p | l << 13 | 0x80000000) >>> 0; assert.equal(partOf(old), p); assert.equal(leafOf(old), l); }
});
test('too many is refused, not cut short', () => {
  assert.throws(() => wordOf(PARTS)); assert.throws(() => wordOf(3, LEAVES)); assert.throws(() => wordOf(-1));
});
test('a thing that fades keeps its part', () => {
  const mask = +/bits\[o \+ 7\] & (0x[0-9a-f]+)/.exec(text('app/forms.ts'))[1];
  for (const p of parts) for (const goes of [false, true]) { const w = (wordOf(p, 0, true) & mask | keepBits(.4, goes)) >>> 0; assert.equal(partOf(w), p); assert.equal(w >>> 31, 1); assert.equal(w >>> 16 & 255, 102); }
});
test('shaders and flood read the same bits', () => {
  for (const [f, n] of [['app/scene.wgsl', 2], ['app/renderer.ts', 1], ['flood/src/main.rs', 1]]) {
    const t = text(f); assert.equal(t.match(/>> 13u?\) & 0x23fff/g)?.length, n, f); assert.doesNotMatch(t, /& 0x3ffffu?\b/, f);
  }
  assert.match(text('flood/src/main.rs'), /\(w & 0x1fff\) \| \(\(w >> 14\) & 0xe000\)/);
});
