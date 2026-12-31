// The shared sheets (fresh/props.py): a build lays down only what it uses, and
// nobody else's piece may move or change by it. Works on sheets of its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'fresh-sheets-'));
test.after(() => rmSync(dir, {recursive: true, force: true}));
writeFileSync(join(dir, 'try.py'), `
import json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, sys.argv[1])
import props
D = sys.argv[2]
props.OUT, props.HERE, props.DIR = D, D, os.path.join(D, 'ship', 'props')
os.makedirs(props.DIR)
open(f'{D}/strokes.py', 'w').write('')
props.remember = lambda m: None
made = {'one': (100, 60, 10), 'two': (80, 80, 20), 'three': (50, 200, 30)}
drew = []
def drawn(n):
    drew.append(n)
    w, h, v = made[n]
    a = np.full((h, w, 4), v, np.uint8)
    return {'face': (a, a, w / 10, h / 10)}
props.drawn = drawn
for n in made:
    open(f'{props.DIR}/{n}.py', 'w').write(f'# {n}')
def state():
    j = json.load(open(f'{D}/props.json'))
    pics = {s: np.array(Image.open(f'{D}/{s}.color.png')) for s in j['sheets']}
    out = {}
    for n, p in j['places'].items():
        q = p['face']; x, y = q['at']; w, h = q['pixels']
        out[n] = {'at': q['at'], 'pixels': q['pixels'], 'tones': np.unique(pics[q['sheet']][y:y + h + 16, x:x + w + 16]).tolist()}
    return out
def step(*names):
    drew.clear(); props.shared(names); return {'drew': list(drew), 'is': state()}
out = [step('one'), step('two', 'three'), step('one')]
made['two'] = (80, 80, 99); open(f'{props.DIR}/two.py', 'w').write('# two, another tone')
out.append(step('two'))
made['two'] = (300, 80, 98); open(f'{props.DIR}/two.py', 'w').write('# two, wider')
out.append(step('two'))
os.remove(f'{props.DIR}/one.py')
out.append(step('three'))
for f, t in {'_carve.py': '', '_carve.mjs': '', '_leaf.mjs': '1', '_leaf.json': '{}', '_leaf-band.mjs': '1', '_three.mjs': '1'}.items():
    open(f'{props.DIR}/{f}', 'w').write(t)
open(f'{props.DIR}/two.py', 'w').write("from _carve import carve\\ncarve('leaf')")
was = props.stamp('two')
open(f'{props.DIR}/_leaf.mjs', 'w').write('2')
out.append({'carved': [os.path.basename(p) for p in props.helpers('two')], 'plain': props.helpers('three'), 'anew': props.stamp('two') != was})
print('RESULT' + json.dumps(out))
`);
const r = spawnSync('python', [join(dir, 'try.py'), join(import.meta.dirname, '../fresh'), dir], {encoding: 'utf8'});
const steps = JSON.parse(r.stdout.split('RESULT')[1] ?? 'null'), kin = steps?.pop();

test('a carved drawing hangs on the form it is read from, and on no other', () => {
  assert.ok(kin, r.stderr);
  assert.deepEqual(kin.carved, ['_carve.mjs', '_carve.py', '_leaf.json', '_leaf.mjs']);
  assert.deepEqual(kin.plain, []); assert.ok(kin.anew);
});

test('only the objects asked for are drawn', () => {
  assert.ok(steps, r.stderr);
  assert.deepEqual(steps.map(s => s.drew), [['one'], ['three', 'two'], ['one'], ['two'], ['two'], ['three']]);
});

test('a changed piece keeps its place, a larger one gets another, and the neighbours stay', () => {
  const [, a, , b, c, d] = steps.map(s => s.is);
  assert.deepEqual(b.two.at, a.two.at); assert.deepEqual(b.two.tones, [99]);
  assert.deepEqual(c.two.pixels, [300, 80]); assert.deepEqual(c.two.tones, [98]);
  for (const s of [b, c]) for (const n of ['one', 'three']) assert.deepEqual(s[n], a[n]);
  assert.deepEqual(Object.keys(d).sort(), ['three', 'two']); // a file taken away frees its place
});
