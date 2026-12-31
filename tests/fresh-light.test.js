// The two light bakers: fresh/bake on the processor, fresh/bake-gpu on the card.
// A small yard: a floor, one wall across it, a roof over one half, one lamp.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const end = process.platform === 'win32' ? '.exe' : '', at = p => join(import.meta.dirname, '../fresh', p + end);
const processor = process.env.BAKE_PROCESSOR ?? at('bake/target/release/fresh-bake'), card = process.env.BAKE_CARD ?? at('bake-gpu/target/release/fresh-bake-gpu');
const LAMP = [2, 0, 2];

const yard = (albedo, head) => place(albedo, head, LAMP, sheet => {
  sheet([-6, -4, 0], [12, 0, 0], [0, 8, 0], 48, 32);          // floor
  sheet([.1, -4, 0], [0, 8, 0], [0, 0, 3], 32, 12);           // wall, the side to the lamp
  sheet([-.1, 4, 0], [0, -8, 0], [0, 0, 3], 32, 12);          // wall, the side away from it
  sheet([0, 4, 3], [6, 0, 0], [0, -8, 0], 24, 32);            // roof from below, on the lamp's side
  sheet([0, -4, 3.1], [6, 0, 0], [0, 8, 0], 24, 32);          // roof from above
});
// A shut room, 4 by 3 by 2.6 m, seen from within.
const shut = albedo => place(albedo, [], [2, 1.5, 1.6], sheet => {
  sheet([0, 0, 0], [4, 0, 0], [0, 3, 0], 32, 24); sheet([0, 3, 2.6], [4, 0, 0], [0, -3, 0], 32, 24);
  sheet([0, 0, 0], [0, 3, 0], [0, 0, 2.6], 24, 20); sheet([4, 3, 0], [0, -3, 0], [0, 0, 2.6], 24, 20);
  sheet([4, 0, 0], [-4, 0, 0], [0, 0, 2.6], 32, 20); sheet([0, 3, 0], [4, 0, 0], [0, 0, 2.6], 32, 20);
});
function place(albedo, head, lamp, build) {
  const v = [], f = [];
  const sheet = (o, a, b, na, nb) => {   // na by nb squares from o along a and b
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n), first = v.length;
    for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) v.push([o.map((c, k) => c + a[k] * i / na + b[k] * j / nb), n.map(c => c / l)]);
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const p = first + j * (na + 1) + i; f.push(p, p + 1, p + na + 2, p, p + na + 2, p + na + 1); }
  };
  build(sheet);
  const b = Buffer.alloc(v.length * 32 + f.length * 4);
  v.forEach(([p, n], i) => { p.forEach((c, k) => b.writeFloatLE(c, i * 32 + k * 4)); n.forEach((c, k) => b.writeInt8(Math.round(c * 127), i * 32 + 12 + k)); });
  f.forEach((p, i) => b.writeUInt32LE(p, v.length * 32 + i * 4));
  const text = [`count ${v.length} ${f.length} ${v.length}`, ...head, 'sun 0.6 -0.62 0.5 1.02 0.93 0.8', 'sky 0.17 0.27 0.42 0.52 0.59 0.66 0.055 0.085 0.095', `mat ${albedo} ${albedo} ${albedo} 0 0 0 0`, `lamp ${lamp.join(' ')} 1 1 1 0.03`].join('\n');
  return {v, f, b, text};
}
function light(exe, y, rays) {
  const dir = mkdtempSync(join(tmpdir(), 'fresh-light-'));
  try {
    writeFileSync(join(dir, 'geometry.bin'), y.b); writeFileSync(join(dir, 'bake.txt'), y.text);
    const r = spawnSync(exe, [dir, String(rays)], {encoding: 'utf8'});
    if (r.status === 3) return null;                          // no card here that can follow rays
    assert.equal(r.status, 0, r.stderr); return readFileSync(join(dir, 'light.bin'));
  } finally { rmSync(dir, {recursive: true, force: true}); }
}
const value = (b, i, o) => (b[i * 8 + o] + b[i * 8 + o + 1] + b[i * 8 + o + 2]) / 3 * 2 ** (b[i * 8 + o + 3] - 136);
// Floor points clear of wall and rim, by which side of the wall they are on.
const floor = (y, side) => y.v.map(([p], i) => [p, i]).filter(([p], j) => j < 49 * 33 && p[0] * side > .6 && Math.abs(p[0]) < 5.3 && Math.abs(p[1]) < 3.3);
const mean = l => l.reduce((a, b) => a + b, 0) / l.length;

const there = existsSync(card), y = yard(.5, []), first = there ? light(card, y, 384) : null;
const skip = first ? false : 'no graphics card here that can follow rays, or fresh/bake-gpu is not built';

test('the card gives the same bytes twice', {skip}, () => assert.ok(first.equals(light(card, y, 384))));

test('the card gives the light of the processor, by day and by lamp', {skip}, () => {
  const other = light(processor, y, 1500);
  for (const [name, o] of [['day', 0], ['lamp', 4]]) for (const side of [1, -1]) {
    const pts = floor(y, side), a = pts.map(([, i]) => value(first, i, o)), b = pts.map(([, i]) => value(other, i, o));
    // The wall is as wide as the floor: no way round it for the lamp, for either.
    if (o === 4 && side < 0) { assert.ok(Math.max(...a, ...b) === 0, 'lamp light behind the wall'); continue; }
    assert.ok(Math.abs(mean(a) / mean(b) - 1) < .04, `${name}, side ${side}: ${mean(a)} on the card, ${mean(b)} on the processor`);
    const apart = a.map((q, i) => Math.abs(q - b[i]) / Math.max(b[i], mean(b) * .1)).sort((p, q) => p - q);
    assert.ok(apart[apart.length * .9 | 0] < .2, `${name}, side ${side}: one point in ten is more than ${apart[apart.length * .9 | 0]} off`);
  }
});

test('with black surfaces a lamp falls off as the law says, and nothing comes through the wall', {skip}, () => {
  const dark = yard(0, []), b = light(card, dark, 384), law = p => { const d = Math.hypot(...p.map((c, k) => c - LAMP[k])); return LAMP[2] / d ** 3; };
  const lit = floor(dark, 1), k = lit.map(([p, i]) => value(b, i, 4) / law(p)), m = mean(k);
  for (const [i, q] of k.entries()) assert.ok(Math.abs(q / m - 1) < .06, `at ${lit[i][0]}: ${q / m} of the law`);
  // Beyond the wall the lamp is seen only past its ends, far to the sides.
  for (const [p, i] of floor(dark, -1)) if (Math.abs(p[1]) < 1.5) assert.ok(value(b, i, 4) < m * law([2, 0, 0]) * .002, `light behind the wall at ${p}`);
});

// The one case of light thrown to and fro whose sum is known without reckoning:
// in a shut room of one grey, all light that falls on the walls together is what
// comes straight from the lamp, over 1 - grey. No ray may be lost and none doubled.
const all = (room, b, o) => { let s = 0; for (let i = 0; i < room.f.length; i += 3) { const [p, q, r] = [0, 1, 2].map(k => room.v[room.f[i + k]][0]), u = q.map((c, k) => c - p[k]), w = r.map((c, k) => c - p[k]); s += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2 * [0, 1, 2].reduce((a, k) => a + value(b, room.f[i + k], o), 0) / 3; } return s; };
for (const [name, exe, rays] of [['card', card, 384], ['processor', processor, 400]]) test(`the ${name} keeps all light in a shut room`, {skip: name === 'card' ? skip : !existsSync(processor)}, () => {
  const black = shut(0), straight = all(black, light(exe, black, rays), 4);
  for (const grey of [.3, .5, .8]) {
    const room = shut(grey), b = light(exe, room, rays), got = all(room, b, 4) / straight * (1 - grey);
    console.log(`${name}, grey ${grey}: ${(got * 100).toFixed(1)} % of the light`);
    assert.ok(Math.abs(got - 1) < .06, `grey ${grey}: ${got}`); 
    // The processor let some rays slip out where two walls meet, until the boxes of
    // its tree (tree.rs) were made a hair wider than the walls in them.
    const leak = all(room, b, 0) / 60; assert.ok(leak === 0, `daylight in a shut room: ${leak}`);
  }
});

test('under an even sky open ground is even', {skip}, () => {
  const open = yard(0, ['even']), b = light(card, open, 384), l = floor(open, -1).filter(([p]) => p[0] < -4.5).map(([, i]) => value(b, i, 0));
  assert.ok(Math.max(...l) / Math.min(...l) < 1.12, `${Math.min(...l)} to ${Math.max(...l)}`);
});
