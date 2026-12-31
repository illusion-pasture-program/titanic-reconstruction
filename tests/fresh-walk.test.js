// Walking about the built ship: npm run fresh:build first. No browser needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {Solid} from '../fresh/app/solid.ts';
import {Walker} from '../fresh/app/walker.ts';
import {Doors} from '../fresh/app/doors.ts';

// PACK=fresh-architect walks a draft instead.
const dir = new URL(`../public/${process.env.PACK ?? 'fresh'}/`, import.meta.url), skip = existsSync(new URL('geometry.bin', dir)) ? false : 'the ship has not been built';
const read = n => { const b = readFileSync(new URL(n, dir)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const pack = skip ? null : JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), spots = skip ? null : read('spots.bin');
const solid = skip ? null : new Solid(pack, read('geometry.bin'), read('kinds.bin'), spots);
solid?.warm();
const doors = skip ? null : new Doors(pack, spots), DT = 1 / 60;
// Walk towards a point; true when within `near` of it.
function to(w, x, y, seconds = 10, near = .35, speed = 2.2) {
  for (let i = 0; i < seconds / DT; i++) { const dx = x - w.at[0], dy = y - w.at[1], l = Math.hypot(dx, dy); if (l < near) return true; w.step(DT, [dx / l * speed, dy / l * speed]); }
  return false;
}

test('nobody is squeezed through a wall', () => {
  // The ship's side along y = 0 and a bunk that leaves a gap narrower than the
  // body: the push away from one must not shove it through the other.
  const quad = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d], up = (x0, y0, x1, y1, z) => quad([x0, y0, 0], [x1, y1, 0], [x1, y1, z], [x0, y0, z]);
  const run = loose => {
    let out = 0;
    for (let i = 0; i < 60; i++) {
      const gap = .08 + i % 10 * .04, top = .9, tris = [...quad([-9, -9, 0], [9, -9, 0], [9, 9, 0], [-9, 9, 0]), ...up(-9, 0, 9, 0, 2.4), ...up(-9, -gap, 9, -gap, top), ...quad([-9, -2, top], [9, -2, top], [9, -gap, top], [-9, -gap, top])];
      const w = new Walker({near: () => tris, cast: (o, d) => d[2] < 0 ? {t: o[2] - top} : null}); w.place([0, -1, top + 1.65]); w.at = [0, -gap / 2, .3]; w.ground = false; if (loose) w.crossed = () => false;
      const a = .3 + Math.floor(i / 10) * .45; for (let k = 0; k < 120; k++) w.step(DT, [5 * Math.cos(a), 5 * Math.sin(a)], k % 40 === 0);
      if (w.at[1] > 0) out++;
    }
    return out;
  };
  assert.ok(run(true) > 0, 'the gap is no trial: it holds without the rule too'); assert.equal(run(false), 0);
});

test('one can stand up in every room', {skip}, () => {
  const bad = [];
  for (const r of pack.rooms) { const w = new Walker(solid); if (!w.place(r.eye)) bad.push(r.id + ' no floor'); else { for (let i = 0; i < 30; i++) w.step(DT, [0, 0]); if (!w.ground || Math.abs(w.at[2] - r.lo[2]) > .9) bad.push(`${r.id} floor ${r.lo[2].toFixed(2)}, stood at ${w.at[2].toFixed(2)}`); } }
  console.log(`${bad.length} of ${pack.rooms.length} rooms odd`, bad.slice(0, 12));
  assert.ok(bad.length < pack.rooms.length * .03, bad.slice(0, 20).join('\n'));
});

test('whoever takes over on the review tour stands in the space he was shown', {skip}, () => {
  const {stops} = JSON.parse(readFileSync(new URL('../fresh/crew/tour.json', import.meta.url), 'utf8')), bad = [];
  const roomOf = p => pack.rooms.find(r => [0, 1, 2].every(i => p[i] > r.lo[i] && p[i] < r.hi[i] + (i === 2 ? .4 : 0)))?.id;
  // Without places of its own a space is entered where the photographer stood. Outside the ship one flies.
  const {pairs} = JSON.parse(readFileSync(new URL('../fresh/crew/compare.json', import.meta.url), 'utf8'));
  for (const s of stops) for (const q of s.shots.length ? s.shots : [pairs.find(p => p.id === s.compare).camera]) {
    const e = q.eye ?? pack.views[q.view].eye, w = new Walker(solid); if (!w.place(e)) { if (!/^outside/.test(s.id)) bad.push(`${s.id} ${q.view ?? e} has no floor`); continue; }
    const far = Math.hypot(w.at[0] - e[0], w.at[1] - e[1]), at = [w.at[0], w.at[1], w.eye]; if (far > 1.7 || roomOf(at) !== roomOf(e)) bad.push(`${s.id} ${q.view ?? e}: ${far.toFixed(2)} m off, from ${roomOf(e)} to ${roomOf(at)}`);
  }
  assert.deepEqual(bad, []);
});
test('the doors let one through', {skip}, () => {
  // From both sides. Doors that lead nowhere on purpose, each with its reason:
  const known = [[159.88, -4.96, 'cooling room of the Turkish bath: a locker in the boiler casing (seen in the wreck)'], [201.42, -5.27, 'mail hoist, G and orlop: the landing doors open on the shaft'],
    // Closets reached into, not walked through: White Star's plan draws the bed against that wall.
    [124.965, 8.697, 'wardrobe of B-70, .52 wide'], [124.987, -8.697, 'wardrobe of B-69, .56 wide'],
    // Not a fault of the plan: the bench ends at y -1.86 in st0393 and is 2.29 long, the door is at .12 to .78 in st0394. One enters by the side door, x 72.16.
    [169.12, -1.68, 'fans of the swimming baths: the motor stands .5 m behind the sill, so one goes in sideways round it to port, not straight on (crew/places.json)'],
    [71.31, .45, 'deck games: the bench stood before this door on 11 April 1912 (how far it covers the door: inferred)']];
  let through = 0, tried = 0; const shut = [];
  for (const d of doors.list) for (const way of [1, -1]) {
    if (d.turning || known.some(([x, y]) => Math.hypot(d.mid[0] - x, d.mid[1] - y) < .1)) continue;
    const nx = -way * (d.b[1] - d.a[1]) / d.long, ny = way * (d.b[0] - d.a[0]) / d.long, w = new Walker(solid), z = d.a[2] + 1.62;
    if (!w.place([d.mid[0] + nx * .5, d.mid[1] + ny * .5, z], 2)) continue;
    // Only where there is room to stand on this side.
    if (Math.hypot(w.at[0] - d.mid[0] - nx * .5, w.at[1] - d.mid[1] - ny * .5) > .15) continue;
    tried++; to(w, d.mid[0] - nx * .55, d.mid[1] - ny * .55, 2, .2);
    if ((w.at[0] - d.mid[0]) * nx + (w.at[1] - d.mid[1]) * ny < -.15) through++; else shut.push(`${pack.parts[d.row < pack.leaves[0].length + 1 ? pack.leaves[0][d.row - 1].part : 0].id} ${d.mid.map(v => v.toFixed(1))} z ${d.a[2].toFixed(1)}`);
  }
  // Every one: a share of 98.5 in a hundred let sixteen shut doors pass. What each stands
  // against: node fresh/crew/stuck-doors.mjs <pack>.
  console.log(`${through} of ${tried} ways through a door passed`);
  assert.deepEqual(shut, []);
});

test('every stair and ladder of the plan can be climbed', {skip}, () => {
  // Two of the known failures start inside a wall. The third is the stewards'
  // stair from B to A, too tight for the head going up.
  const said = execFileSync(process.execPath, [fileURLToPath(new URL('../fresh/climb.mjs', import.meta.url)), process.env.PACK ?? 'fresh'], {encoding: 'utf8'}), [, bad, all] = /(\d+) of (\d+) climbs fail/.exec(said);
  assert.ok(+all > 140 && +bad <= 3, said);
});

test('walls, rails and the ship’s side hold', {skip}, () => {
  // Push outwards from every sixth room and see who escapes. For every room, and
  // where the hole is: node fresh/crew/falls.mjs <pack>.
  // Three ways down that belong to the ship, looked at one by one on 25 December.
  const open = {'boat-galley-light': 'the light and air trunk down to the galley', 'f-third-racquet-perimeter-port-fore-upper': 'the coal shoot through F and G at x 212.6', 'orlop-switchboard': 'the ladders from the switchboard gallery to the dynamos'};
  const out = [];
  for (let i = 0; i < pack.rooms.length; i += 6) {
    const r = pack.rooms[i], w = new Walker(solid); if (open[r.id] || !w.place(r.eye)) continue;
    for (const a of [0, 1.6, 3.1, 4.7]) for (let k = 0; k < 90; k++) w.step(DT, [5 * Math.cos(a), 5 * Math.sin(a)], k % 40 === 0);
    if (Math.abs(w.at[1]) > 14.4 || w.at[2] < 0 || w.at[2] < r.lo[2] - 3.5) out.push(`${r.id} at ${w.at.map(v => v.toFixed(1))}`);
  }
  console.log('escaped or fell:', out);
  assert.ok(out.length < 2, out.join('\n'));
});

test('doors open the way they are hung, or away from the walker, and shut behind', {skip}, () => { // the one way of each: tests/fresh-door-ways.test.js
  const d = doors.list.find(v => v.hung !== 'mid' && v.long > .6), nx = -(d.b[1] - d.a[1]) / d.long, ny = (d.b[0] - d.a[0]) / d.long;
  for (const s of [1, -1]) {
    const at = k => [d.mid[0] + nx * k * s, d.mid[1] + ny * k * s, d.a[2]], go = [-nx * s, -ny * s];
    for (let i = 0; i < 40; i++) doors.step(DT, at(1), go);
    assert.ok(Math.abs(d.angle) > 1.5, 'it opened');
    const free = d.hinge[0] === d.a[0] && d.hinge[1] === d.a[1] ? d.b : d.a, x = free[0] - d.hinge[0], y = free[1] - d.hinge[1], e = [x * Math.cos(d.angle) - y * Math.sin(d.angle), x * Math.sin(d.angle) + y * Math.cos(d.angle)];
    if (d.way) assert.equal(Math.sign(d.angle), d.way, 'its one way, from either side'); else assert.ok((e[0] * nx + e[1] * ny) * s < 0, 'away from the walker');
    for (let i = 0; i < 80; i++) doors.step(DT, at(-3), go);
    assert.equal(d.angle, 0);
  }
});

test('a step costs little', {skip}, () => {
  const w = new Walker(solid), times = [];
  for (const r of pack.rooms.filter((_, i) => i % 37 === 0)) { if (!w.place(r.eye)) continue; for (let i = 0; i < 60; i++) { const t = performance.now(); w.step(DT, [2 * Math.cos(i / 9), 2 * Math.sin(i / 9)]); times.push(performance.now() - t); } }
  times.sort((a, b) => a - b); const at = q => times[Math.floor(times.length * q)];
  console.log(`a step: usual ${at(.5).toFixed(3)} ms, 99 in 100 under ${at(.99).toFixed(2)} ms, worst ${times.at(-1).toFixed(1)} ms`);
  assert.ok(at(.99) < 4);
});
