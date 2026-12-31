// The title, the helm and the paper map: everything they reach for is there.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';

const at = p => new URL('../' + p, import.meta.url), text = p => readFileSync(at(p), 'utf8'), page = text('fresh.html'), voyage = text('fresh/app/voyage.ts');
const ids = new Set([...page.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));

test('no id stands twice in the page', () => { const all = [...page.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]); assert.deepEqual(all.filter((v, i) => all.indexOf(v) !== i), []); });
test('every element the scripts ask for is in the page', () => {
  for (const f of ['main', 'voyage', 'tour', 'notes', 'compare']) for (const m of text(`fresh/app/${f}.ts`).matchAll(/(?:\$(?:<[^>]+>)?|getElementById|click)\('([A-Za-z]+)'/g)) if (m[1] !== 'planName') assert.ok(ids.has(m[1]), `${f}.ts asks for #${m[1]}`);
});
const pack = process.env.PACK ?? 'fresh-draft';
test('every place on offer is a view of the ship', {skip: !existsSync(at(`public/${pack}/ship.json`)) && 'no build ' + pack}, () => {
  const views = JSON.parse(text(`public/${pack}/ship.json`)).views, list = voyage.slice(voyage.indexOf('const PLACES'), voyage.indexOf('export class Voyage')), ids = [...list.matchAll(/, '([A-Za-z0-9-]+)'\]/g)].map(m => m[1]);
  assert.ok(ids.length > 15); for (const id of ids) assert.ok(views[id], id);
});
test('the review tour finds its views and photographs', {skip: !existsSync(at(`public/${pack}/ship.json`)) && 'no build ' + pack}, () => {
  const views = JSON.parse(text(`public/${pack}/ship.json`)).views, pairs = new Set(JSON.parse(text('fresh/crew/compare.json')).pairs.map(p => p.id));
  for (const s of JSON.parse(text('fresh/crew/tour.json')).stops) { if (s.compare) assert.ok(pairs.has(s.compare), `${s.id}: ${s.compare}`); for (const q of s.shots) assert.ok(q.eye || views[q.view], `${s.id}: ${q.view}`); }
});
