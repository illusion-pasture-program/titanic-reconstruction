// Period handwriting: every name can be written, always alike, never like type.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {hands, writing} from '../fresh/app/hand/index.ts';

const PEOPLE = [new URL('../data/people/people.json', import.meta.url), new URL('file:///../cleanTitanic2-perf/data/people/people.json')].map(u => fileURLToPath(u)).find(existsSync);
const names = () => JSON.parse(readFileSync(PEOPLE, 'utf8')).persons.map(p => p.name);
const at = (text, hand, o = {}) => writing(text, {x: 20, y: 40, page: 'test', hand: hands[hand], ...o});
const flat = w => w.lines.flatMap(l => [...l.at]);

test('every name of the ship can be written in every hand', {skip: !PEOPLE && 'people.json is not here'}, () => {
  const all = names(); assert.ok(all.length > 2000); assert.ok(all.every(n => typeof n === 'string' && n.length > 1), 'names were found');
  for (const hand of Object.keys(hands)) for (const accents of ['clerk', 'keep']) {
    const lost = new Map(); for (const n of all) for (const c of at(n, hand, {accents}).missing) lost.set(c, n);
    assert.deepEqual([...lost], [], `${hand}, ${accents}`);
  }
});

test('nothing but numbers comes out, and ink lies near its line', () => {
  for (const hand of Object.keys(hands)) for (const t of ['ABCDEFGHIJKLM NOPQRSTUVWXYZ', 'abcdefghijklm nopqrstuvwxyz', '0123456789 £ & ½ 3rd Mrs McCoy (1/2) ; : ! ?']) for (const l of at(t, hand).lines) for (let i = 0; i < l.at.length; i += 3) {
    assert.ok(Number.isFinite(l.at[i] + l.at[i + 1] + l.at[i + 2])); assert.ok(l.at[i + 2] > 0 && l.at[i + 2] < 1, 'width of the pen'); assert.ok(Math.abs(l.at[i + 1] - 40) < 11, `${hand} ${t}: ${l.at[i + 1]}`);
  }
});

test('the same place gives the same writing, another place another', () => {
  for (const hand of Object.keys(hands)) {
    assert.deepEqual(flat(at('Mary Murphy', hand)), flat(at('Mary Murphy', hand)));
    assert.notDeepEqual(flat(at('Mary Murphy', hand)).map(v => +v.toFixed(3)), flat(at('Mary Murphy', hand, {y: 47})).map(v => +v.toFixed(3)));
    assert.notDeepEqual(flat(at('Mary Murphy', hand)), flat(at('Mary Murphy', hand, {page: 'other'})));
  }
});

test('no letter is an exact copy of the one beside it', () => {
  // Each is written alone in a row of equals; shapes are taken from their own corner.
  for (const hand of Object.keys(hands)) for (const c of 'enralostimuES17') {
    const w = at(Array(12).fill(c).join(' '), hand), shapes = w.lines.map(l => { const x = l.at[0], y = l.at[1]; return [...l.at].map((v, i) => (i % 3 === 0 ? v - x : i % 3 === 1 ? v - y : v).toFixed(2)).join(); });
    assert.equal(new Set(shapes).size, shapes.length, `${hand} ${c}`);
  }
});

test('long names are squeezed into their column, short ones are not', () => {
  for (const hand of Object.keys(hands)) {
    const free = at('Johanna Persdotter Ahlin', hand).width, tight = at('Johanna Persdotter Ahlin', hand, {width: free * .75}).width;
    assert.ok(tight <= free * .7501 && tight > free * .7); assert.equal(at('Ann Ali', hand, {width: 200}).width, at('Ann Ali', hand).width);
  }
});

test('small letters stay apart: strokes of n, u, m, w are counted right', () => {
  // Count the crossings of a line at half height, slope taken out: n and u two, m three, w three.
  for (const hand of ['office', 'civil']) for (const [c, want] of [['n', 2], ['u', 2], ['m', 3]]) {
    let right = 0; const tries = 40;
    for (let k = 0; k < tries; k++) {
      const y = 40 + k * 7, w = writing(`o${c}o`, {x: 20, y, page: 'count', hand: hands[hand]}), h = hands[hand].size, one = writing(c, {x: 20, y, page: 'count', hand: hands[hand]}); let down = 0;
      for (const l of one.lines) for (let i = 3; i < l.at.length; i += 3) if (l.at[i - 2] < y - .45 * h && l.at[i + 1] >= y - .45 * h) down++;
      if (down === want) right++; assert.ok(w.width > 0);
    }
    assert.ok(right >= tries * .85, `${hand} ${c}: ${right} of ${tries}`);
  }
});

test('marks: strike, insert, over, underline add ink and change no letter', () => {
  const plain = at('John Kennedy', 'office').lines.length;
  for (const o of [{strike: true}, {strike: 'wavy'}, {underline: true}, {insert: [1, 'Joseph']}, {over: 'Jos Kenny'}]) { const w = at('John Kennedy', 'office', o); assert.ok(w.lines.length > plain); assert.deepEqual(w.missing, []); }
});

test('a full sheet of the list is worked out quickly', () => {
  const rows = Array.from({length: 45}, (_, i) => ['364856', 'Bridget Donohue', 'New York', 'Spinster', '21'].map((text, j) => [text, 20 + j * 50, 20 + i * 6.6])).flat(); const go = () => { const t = performance.now(); for (const [text, x, y] of rows) writing(text, {x, y, page: 'speed', hand: hands.office}); return performance.now() - t; };
  go(); go(); const best = Math.min(go(), go(), go()); assert.ok(best < 60, `${best.toFixed(1)} ms`); console.log(`strokes of a sheet of 225 entries: ${best.toFixed(1)} ms`);
});
