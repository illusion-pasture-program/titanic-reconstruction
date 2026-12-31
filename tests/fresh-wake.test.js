// The sea as she steams through it: fresh/app/wake.ts, wake-lines.ts and the map of
// fresh/bake-wake.py. What theory and the metres run demand, asked of the map itself.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {TILES, G, shifts, waveLength, between, ages, squares, ripples, EACH, FIELD, FAR, STEPS, STUART, TAKES, bowTop, bowLong} from '../fresh/app/wake-lines.ts';
import {way, KNOT, FULL_KNOTS} from '../fresh/app/way.ts';
import {alongSide, wash, AGO, FROM, LONG, SIZE} from '../fresh/app/wash.ts';

const text = f => readFileSync(new URL('../fresh/app/' + f, import.meta.url), 'utf8'), wgsl = text('wake.wgsl');
const raw = gunzipSync(readFileSync(new URL('../fresh/app/wake-map.bin', import.meta.url))), n = raw.readUInt32LE(0), head = JSON.parse(raw.subarray(4, 4 + n)), body = 4 + n + (4 - n % 4) % 4;
const all = head.sheets.reduce((s, q) => s + q.w * q.h, 0);
// Height of her waves at speed k of the map, on sheet m, at x, y.
const high = (k, m, x, y) => {
  const s = head.sheets[m], i = Math.round((x - s.x) / s.d), j = Math.round((y - s.y) / s.d), before = head.sheets.slice(0, m).reduce((a, q) => a + q.w * q.h, 0);
  return raw.readInt16LE(body + (k * all + before + j * s.w + i) * 4) / head.perMetre;
};
const share = v => v - Math.floor(v), near = (a, b, e, why) => assert.ok(Math.abs(a - b) < e, `${why}: ${a}, not ${b}`);

test('the map holds what its head says', () => {
  assert.equal(raw.length, body + (head.knots.length * all + head.lace ** 2) * 4); assert.equal(head.knots[0], FULL_KNOTS);
  assert.ok(head.knots.every((k, i) => !i || k < head.knots[i - 1]));
});

test('from crest to crest astern is as long as her speed makes it', () => {
  near(waveLength(FULL_KNOTS), 83.9, .2, 'metres at 22 1/4 knots');
  for (const [i, knots] of head.knots.entries()) {
    const want = waveLength(knots), m = want > 20 ? 1 : 0, up = [], end = m ? -110 : -20, y = 2; let last = 0;
    for (let x = head.sheets[m].x + 20 * head.sheets[m].d; x < end; x += head.sheets[m].d) { const h = high(i, m, x, y); if (last < 0 && h >= 0) up.push(x); last = h; }
    assert.ok(up.length > 2, `${knots} knots: ${up.length} waves`); near((up.at(-1) - up[0]) / (up.length - 1) / want, 1, .06, `${knots} knots, share of the length theory gives`);
  }
});

test('her waves stay inside the wedge of Kelvin, 19.47 degrees to each side', () => {
  const edge = Math.asin(1 / 3); near(edge * 180 / Math.PI, 19.47, .01, 'degrees');
  for (const back of [1500, 2500, 3500]) {
    const x = 200 - back, s = head.sheets[2], row = []; for (let y = 0; y < (s.h - 2) * s.d; y += s.d) { let e = 0; for (let k = -12; k <= 12; k++) e = Math.max(e, Math.abs(high(0, 2, x + k * s.d, y))); row.push(e); }
    const most = Math.max(...row), at = row.indexOf(most) * s.d, angle = Math.atan(at / back) * 180 / Math.PI, out = Math.tan(edge) * back, beyond = Math.max(...row.slice(Math.ceil(out * 1.22 / s.d)));
    assert.ok(angle < 20.5, `the highest ${back} m aft stands at ${angle.toFixed(1)} degrees`); assert.ok(beyond < most * .25, `${beyond} m outside the wedge, ${most} m within`);
  }
});

test('water, ripples and foam go aft together, by just the metres run', () => {
  for (const clock of [3, 100, 3599.5, 40000]) {
    const a = way(clock, null, 22.25), b = way(clock + .25, null, 22.25), run = b.run - a.run; near(run, 22.25 * KNOT * .25, 1e-6, 'metres in a quarter of a second');
    // A point of the pattern is found again `run` metres farther aft, on every tile.
    shifts(b.run).forEach((v, i) => { const d = share(v - shifts(a.run)[i] - run / TILES[i] + .5) - .5; near(d * TILES[i], 0, 1e-5, `tile of ${TILES[i]} m`); });
  }
  // The shader looks them all up at x + run, and on tiles of the same size.
  const [, L] = wgsl.match(/LONG = vec3f\(([^)]+)\)/), one = k => +wgsl.match(new RegExp(k + ' = (?:vec2f\\()?([\\d.]+)'))[1];
  assert.deepEqual([...L.split(',').map(Number), one('LACE'), one('WIDE'), one('PATCH')], [...TILES]);
  for (const s of ['p.x / L + W.shift[i]', 'p.x / LACE.x + W.shift.w', 'p.x / WIDE.x + W.more.x', 'p.x / PATCH + W.more.y']) assert.ok(wgsl.includes(s), s);
  // The turned and smaller copies move by whole tiles of the one they are taken from.
  assert.ok(wgsl.includes('-u1.x * 5.0') && wgsl.includes('- W.shift.z * 4.0'));
});

test('between two speeds of the map she takes from both, and below the slowest her waves sink away', () => {
  assert.deepEqual(between(22.25, head.knots), {a: 0, b: 0, k: 0, worth: 1}); const m = between(16, head.knots); assert.deepEqual([m.a, m.b, m.k, m.worth], [1, 2, .5, 1]);
  let last = 9; for (const k of [7, 5, 3, 1, .1, 0]) { const w = between(k, head.knots).worth; assert.ok(w < last); last = w; } assert.equal(last, 0);
  for (const k of head.knots.slice(1)) { const a = between(k + 1e-6, head.knots), b = between(k, head.knots); near(a.a + a.k, b.a + b.k, 1e-3, `no jump at ${k} knots`); }
});

test('the water aft is as old as the way since she stirred it, on the night as well', () => {
  const day = ages(way(100, null, 22.25), 100, null, 22.25); for (let i = 0; i < STEPS; i++) near(day[i * 4], Math.min(900, (i / (STEPS - 1)) ** 2 * FAR / (22.25 * KNOT)), .01, `step ${i}`);
  const t = 400, now = way(0, t), night = ages(now, 0, t, 0); let last = -1;
  for (let i = 0; i < STEPS; i++) { const s = (i / (STEPS - 1)) ** 2 * FAR, age = night[i * 4]; assert.ok(age >= last - 1e-3); last = age; if (age < 890) near(now.run - way(0, t - age).run, s, .5, `${s.toFixed()} m aft`); }
});

test('without way nothing is made or drawn', () => {
  assert.equal(way(1000, null, 0).knots, 0); assert.equal(way(1000, 900).knots, 0); assert.equal(way(1000, 5400).knots, 0);
  const ts = text('wake.ts'), r = text('renderer.ts'), prepare = ts.slice(ts.indexOf('  prepare(')); assert.match(prepare, /const now = way\([^)]*\); this\.live = now\.knots > 0 \? now : null; if \(!this\.live\) return false;/);
  assert.match(r, /ordered = 0;/); assert.match(r, /if \(steams\) \{ this\.wake!\.sky\(p\); ours\(\); \} else \{ p\.setPipeline\(this\.pipes\['sky' \+ count\]\); p\.draw\(3\); \}/);
  assert.match(r, /const steams = count === 4 && this\.steaming/); assert.match(r, /if \(steams\) this\.wake!\.spray\(p\);/);
});

test('at the bow the water is highest at the stem, as Stuart photographed it, and falls from there', () => {
  assert.deepEqual(wgsl.match(/TAKES = vec2f\(([^)]+)\)/)[1].split(',').map(Number), [...TAKES]);
  for (const [aft, high_] of STUART) near(bowTop(aft, 14), high_, 1e-9, `${aft} m aft at 14 knots`);
  const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (const [i, knots] of [[2, 14], [0, FULL_KNOTS]]) {
    // As `plough` in wake.wgsl: on the plating it is the profile, and farther aft the waves of the map.
    const line = []; for (let aft = 0; aft < 40; aft += .5) { const w = high(i, 0, 258.5 - aft, 1 + aft * .17), k = step(...TAKES, aft / bowLong(knots)); line.push([aft, Math.max(bowTop(aft, knots), w * .45) * (1 - k) + w * k]); }
    const most = Math.max(...line.map(p => p[1])), at = line.find(p => p[1] === most)[0]; assert.ok(at <= 3, `${knots} knots: highest ${at} m aft of the stem`);
    assert.ok(line[0][1] > most * .8, `${knots} knots: ${line[0][1]} m at the stem of ${most}`); assert.ok(knots < 20 ? most < 2 : most > 2.4 && most < 3.3 /* Noblesse's formula for a fine bow, for her half angle of entrance */, `${knots} knots: ${most} m`);
    line.forEach(([aft, v], n) => { if (aft > at && aft < 20) assert.ok(v <= line[n - 1][1] + .02, `${knots} knots: it rises again ${aft} m aft`); });
  }
});

test('the near sea has neither hole nor overlap, and is finest close by', () => {
  for (const eye of [[260, -20, 13], [-40, 30, 24], [120, -235, 60], [900, 900, 300]]) {
    const list = squares(eye, 10.35, 200, () => true), area = list.reduce((s, q) => s + (q.cell * FIELD.cells) ** 2, 0); assert.equal(area, FIELD.long * FIELD.wide); assert.equal(new Set(list.map(q => `${q.x} ${q.y}`)).size, list.length);
  }
  const by = squares([260, -20, 13], 10.35, 200, () => true).find(q => q.x <= 260 && q.x + q.cell * 32 > 260 && q.y <= -20 && q.y + q.cell * 32 > -20); assert.equal(by.cell, FIELD.fine);
});

// Her side for the shore: a hull as fine as she is forward, of full breadth after 80 m.
const hull = new Float32Array(69 * 280).fill(0).map((_, i) => { const x = i % 280 - 10; return x < 0 || x > 258.5 ? 0 : Math.min(14.1, (258.5 - x) * .17, 2 + x * .3); });
const map32 = new Uint32Array(raw.buffer.slice(raw.byteOffset + body, raw.byteOffset + raw.length)), sides = alongSide(map32, head.knots.map((_, k) => k * all), head.sheets[0], head.perMetre, hull);
const table = (knots, clock, night = null, calm = 0) => { const f = new Float32Array(SIZE); wash(f, 0, way(clock, null, knots), clock, night, calm, head.knots, sides, t => ({level: 10.35 + t / 1000, trim: t / 1e5, list: 0})); return f; };
const BESIDE = 8 + AGO.length * 4, at = (f, x, port = 0) => f[BESIDE + port * LONG + x - FROM];

test('the wet band follows the water beside it, wave by wave', () => {
  const calm = table(FULL_KNOTS, 100, null, 1);
  assert.ok(at(calm, 254) > 2, `${at(calm, 254)} m at the bow`); assert.ok(at(calm, 194) < -.7, `${at(calm, 194)} m in the first hollow`);
  for (let x = 0; x < 260; x += 5) assert.equal(at(calm, x), at(calm, x, 1), 'without a breeze both sides are alike');
  const breeze = table(FULL_KNOTS, 100); assert.ok(Array.from({length: 250}, (_, x) => Math.abs(at(breeze, x) - at(calm, x))).some(v => v > .2), 'the waves of the open sea pass along her too');
  const scene = text('scene.wgsl').replace(/\r/g, ''), damp = scene.slice(scene.indexOf('fn damp('), scene.indexOf('fn shore(')); assert.match(damp, /still - standsAt\(p\.x, p\.y > 0\.0\)/, 'the plate measures from the water at that metre');
});

test('at full speed the hollow by her side is no deeper than the one on the measured mile', () => {
  // Mauretania, some 26 knots: 2.1 m from hollow to the next crest, by the square of the speed 1.5 at 22 1/4.
  const line = table(FULL_KNOTS, 100, null, 1), low = Math.min(...Array.from({length: 90}, (_, i) => at(line, 150 + i))), crest = Math.max(...Array.from({length: 40}, (_, i) => at(line, 130 + i)));
  assert.ok(low < -.8 && low > -1.2, `${low} m`); assert.ok(crest - low > 1.3 && crest - low < 1.8, `${crest - low} m`);
});

test('at rest nothing of the shore reaches beyond a metre and a half from her', () => {
  const still = table(0, 100); for (let i = BESIDE; i < SIZE; i++) assert.equal(still[i], 0);
  const scene = text('scene.wgsl').replace(/\r/g, ''), shore = scene.slice(scene.indexOf('fn shore(')); assert.match(shore.slice(0, 260), /off > 1\.6 .*return vec3f\(0\.0, 1\.0, 0\.0\)/s);
});

test('the shore of a second is the same however it was reached, and remembers the sea of that night', () => {
  const a = table(14, 321.5); table(22.25, 9000); assert.deepEqual(table(14, 321.5), a);
  const f = table(0, 0, 8000, 1); assert.equal(f[4], AGO.length);
  AGO.forEach((ago, i) => { near(f[8 + i * 4], 10.35 + (8000 - ago) / 1000, 1e-3, `level ${ago} s ago`); assert.equal(f[11 + i * 4], ago); });
  near(table(0, 0, 100, 1)[8 + 4 * 4], 10.35, 1e-6, 'not before the beginning');
});

test('ripples run at the speed their length gives them, and close on their tiles', () => {
  const f = ripples(); let steep = 0; assert.equal(f.length, EACH * 24);
  for (let i = 0; i < EACH * 3; i++) {
    const [nx, ny, w, slope, , unit] = f.subarray(i * 8); assert.ok(Number.isInteger(nx) && Number.isInteger(ny) && (nx || ny)); const k = Math.hypot(nx, ny) * unit;
    near(w / Math.sqrt(G * k * (1 + 7.5e-6 * k * k)), 1, 1e-4, 'speed'); steep += slope ** 2 / 2;
  }
  assert.ok(steep > .012 && steep < .05, `slopes ${steep}: a light breeze`);
});
