// The drawing kit fresh/strokes.py and the trial of drawn relief.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const at = p => fileURLToPath(new URL('../fresh/' + p, import.meta.url));
const R = JSON.parse(readFileSync(at('textures/relief.json'), 'utf8'));

const CHECK = `
import json, sys, hashlib
sys.path[:0] = [sys.argv[1], sys.argv[1] + '/textures']
import numpy as np
from strokes import Sheet, dome, prof
import relief
def print_of(f):
    s = f(); m = s.maps(relief.MATS, dark=0)
    return hashlib.sha256(b''.join(np.ascontiguousarray(m[k]).tobytes() for k in ('colour', 'normal', 'rough', 'metal', 'occ'))).hexdigest()
s = Sheet(100, 100, 1, over=2, seed=1)
s.disc(50, 50, 20, dome(20, 8))
s.rect(80, 10, 86, 90, prof(('fillet', .5, -6)))
m = s.maps(relief.MATS, dark=0)
n, o = m['normal'], m['occ']
print(json.dumps(dict(same=[print_of(f) == print_of(f) for f in (relief.lock, relief.tablet)],
    up=float(n[36, 50, 1]), down=float(n[64, 50, 1]), right=float(n[50, 64, 0]), flat=float(n[5, 5, 2]),
    groove=float(o[50, 83]), open=float(o[5, 5]), high=float(m['height'].max()))))
`;

test('the kit draws the same picture twice, green up, hollows shut in', () => {
  const r = JSON.parse(execFileSync('python', ['-c', CHECK, at('')], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']}));
  assert.deepEqual(r.same, [true, true]);
  assert.ok(r.up > .15 && r.down < -.15, `the upper side of a boss must face up: ${r.up}, ${r.down}`);
  assert.ok(r.right > .15, 'its right side must face right');
  assert.ok(r.flat > .999);
  assert.ok(r.groove < .8 * r.open, `a groove is darker than open ground: ${r.groove}, ${r.open}`);
  assert.ok(Math.abs(r.high - 8) < .3, `8 mm drawn, ${r.high} found`);
});

test('pieces lie on their sheets without touching', () => {
  const boxes = Object.entries(R.at);
  for (const [n, p] of boxes) for (const r of [p.u, p.v]) assert.ok(r[0] >= 0 && r[1] <= 1 && r[1] > r[0], n);
  for (const [i, [a, p]] of boxes.entries()) for (const [b, q] of boxes.slice(i + 1)) if (p.layer === q.layer)
    assert.ok(p.u[1] <= q.u[0] || q.u[1] <= p.u[0] || p.v[1] <= q.v[0] || q.v[1] <= p.v[0], `${a} lies over ${b}`);
});

test('sheets carry the word that says how they are packed', () => {
  for (const l of new Set(Object.values(R.at).map(p => p.layer))) {
    const f = at(`../public/fresh/tex/${l}.normal.png`);
    if (!existsSync(f)) continue;             // drawn by fresh/textures/relief.py, not kept in git
    assert.ok(readFileSync(f).subarray(0, 400).includes('maps\0occlusion metal'), l);
  }
});

test('the trial stands outside the ship and names its evidence', async () => {
  const {MODULES} = await import('../fresh/ship/modules.mjs');
  assert.ok(Object.keys(MODULES).length > 5 && !('relief' in MODULES));
  const {default: relief, views, KINDS} = await import('../fresh/ship/trades/relief.mjs');
  assert.equal(Object.keys(views).length, 2 * KINDS.length * 2 * 2 * 2);
  const parts = []; relief({part: p => parts.push(p)});
  const of = id => parts.find(p => p.id === id);
  for (const k of KINDS) {
    assert.match(of(`relief/door-${k}`).evidence, /H1728.*B-58/);
    assert.equal(of(`relief/frame-${k}`).status, 'sister');
    assert.equal(of(`relief/frame-${k}`).ship, 'Olympic');
  }
  assert.ok(R.door.w < 724 && R.door.h <= 2020, 'the leaf fits the opening of B-58');
});
