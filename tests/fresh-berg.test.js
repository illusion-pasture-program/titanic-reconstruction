// The iceberg, the stars it comes out of, and the ice it leaves on her decks:
// crew/props/iceberg.md says what is known and what is inferred.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {BELLS, BLOW, HELM, HOME, LAST, LEVEL, STROKES, TURNED, bergAt, heelAt, inSight, placed, trackAt, turnedAt} from '../fresh/ship/berg-way.mjs';
import {TRIAL, steer} from '../fresh/ship/turn.mjs';
import {HARD_OVER, follow} from '../fresh/ship/helm-log.mjs';
import {way} from '../fresh/app/way.ts';
import {skyTurn} from '../fresh/app/stars.ts';

const file = f => new URL('../' + f, import.meta.url), D = Math.PI / 180, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const open = f => { const b = gunzipSync(readFileSync(file(f))), n = b.readUInt32LE(0); return {b, head: JSON.parse(b.subarray(4, 4 + n)), at: 4 + n}; };

test('no remark has swallowed the rest of its line', () => { // it happened twice: once the page broke, once the ice only lost its light
  for (const f of ['deck-ice.ts', 'deck-ice.wgsl', 'berg.ts', 'berg.wgsl', 'berg-sea.wgsl']) readFileSync(file('fresh/app/' + f), 'utf8').split('\n').forEach((line, i) => {
    const said = /(?<!:)\/\/(.*)$/.exec(line)?.[1] ?? ''; assert.ok(!/(\+=|\blet \w+ =|\bconst \w+ =|\w\);\s*\w)/.test(said), `${f}:${i + 1}: ${said.slice(0, 80)}`);
  });
});

test('the same second gives the same place, in any order', () => {
  const list = Array.from({length: 200}, (_, i) => -90 + i * 2.5), once = list.map(bergAt); [...list.keys()].reverse().forEach(i => assert.deepEqual(bergAt(list[i]), once[i]));
});

test('it is there round the blow and at no other hour', () => {
  for (const t of [null, -600, -91, LAST + 1, 600, 8000]) assert.equal(inSight(t), false); for (const t of [-90, -37, 0, 60]) assert.equal(inSight(t), true);
  for (const t of [-600, HELM, HOME, 600, 9000]) assert.equal(turnedAt(t), 0, 'her heading at ' + t); assert.ok(Math.abs(turnedAt(0) - TURNED) < .01);
});

test('it goes by as fast as she runs', () => {
  assert.deepEqual([bergAt(0).x, bergAt(0).y], [BLOW.x, BLOW.y]);
  for (const [a, b] of [[-80, -45], [110, 200]]) { const p = bergAt(a), q = bergAt(b), run = way(0, b).run - way(0, a).run; assert.ok(Math.abs(Math.hypot(p.x - q.x, p.y - q.y) - run) < .5, `${a} to ${b}`); assert.ok(q.x < p.x); }
});

// The owner's question on cut 3: why is it to the left of the bow, if she turned left to clear it?
const bearing = (t, x) => { const g = bergAt(t); return Math.atan2(g.y, g.x - x) / D; }; // degrees, plus to port
test('it is right ahead when it is seen, stays there until the order, and then goes to starboard only', () => {
  for (const x of [224, 258, 201]) for (let t = -90; t <= HELM; t += 2) assert.ok(Math.abs(bearing(t, x)) < 1.5, `${bearing(t, x).toFixed(1)} degrees to port at ${t} s, from x ${x}`);
  for (let t = HELM; t < 0; t++) assert.ok(bearing(t + 1, 224) <= bearing(t, 224) + .01, `it slides to the right at ${t} s`);
  assert.ok(bearing(-3, 224) < -8 && bearing(0, 224) < -20); assert.ok(BELLS >= -60 && BELLS <= HELM - 20 && STROKES.length === 3, 'half a minute for the telephone (Hichens q973)');
});

test('her path is the work of her rudder, and her rudder that of Olympic on trial', () => {
  const {rudder} = follow([[0, 0], [7, -HARD_OVER], [60, -HARD_OVER]]), at = t => { const i = rudder.findIndex(p => p[0] >= t); if (i < 1) return i ? -HARD_OVER : 0; const [a, p] = rudder[i - 1], [b, q] = rudder[i]; return p + (q - p) * (t - a) / (b - a); };
  const rows = steer({rudder: at, start: TRIAL.knots * 1852 / 3600, to: 500}), then = rows[TRIAL.seconds * 32], half = rows.find(r => r.turned >= 180);
  assert.ok(Math.abs(then.turned - TRIAL.turned) < .5, `${then.turned} degrees`); assert.ok(Math.abs(then.x - TRIAL.forward) < 15, `${then.x} m forward: this one was not fitted`); assert.ok(Math.abs(half.y - TRIAL.across) < 25, `${half.y} m across`);
  let most = [0, 0]; for (let t = HELM; t < HOME; t += .5) { const v = turnedAt(t); if (v > most[1]) most = [t, v]; assert.ok(Math.abs(turnedAt(t + .5) - v) < .6, 'no jerk at ' + t); }
  assert.ok(TURNED > 5 && TURNED < 12, 'about a point or less at the blow'); assert.ok(most[1] > 20 && most[1] < 28 && most[0] > 15, `two points and a little at the most: ${most}`); assert.ok(turnedAt(10) > 11.25 && turnedAt(10) < 22.5, 'between one and two points while it is alongside (Fleet)');
  assert.ok(trackAt(40).rate < -.3, 'under port helm her head goes to starboard (Scarrott)');
});

test('she leans a little towards the turn, then away from it, and is upright at every other hour', () => {
  for (const t of [-600, HELM, LEVEL, 600]) assert.equal(heelAt(t), 0); assert.ok(heelAt(-10) > 0 && heelAt(-10) < 1.5); assert.ok(heelAt(0) < -1 && heelAt(0) > -4); let most = 0; for (let t = -20; t < LEVEL; t++) most = Math.max(most, Math.abs(heelAt(t))); assert.ok(most < 7, `${most}`);
});

// Her half breadth by metre and half metre, as the flood has it.
const HULL = file('public/fresh-draft/flood/hull.json');
test('it touches her under water where she was opened, and goes through nothing above', {skip: !existsSync(HULL) && 'no ship package here'}, () => {
  const H = JSON.parse(readFileSync(HULL)), NX = H.length / 69, half = (x, z) => { const i = x + 10, k = z / .5; if (i < 0 || i >= NX - 1 || z < 0 || k >= 68) return -1; const a = Math.floor(i), b = Math.floor(k), f = i - a, g = k - b, h = (p, q) => H[q * NX + p]; return (h(a, b) * (1 - f) + h(a + 1, b) * f) * (1 - g) + (h(a, b + 1) * (1 - f) + h(a + 1, b + 1) * f) * g; };
  const wide = (x, z) => Math.max(half(x, z), z > 28 && x < 200 && x > 30 ? 15.2 : z > 24.5 && x < 200 && x > 40 ? 14.5 : z > 19 && x > 20 && x < 258 ? half(x, Math.min(z, 21)) : -1);
  const {b, head, at} = open('fresh/app/berg.bin'), read = o => [0, 2, 4].map(d => b.readInt16LE(o + d) * head.unit), top = [], low = [], many = head.low[0] * head.low[1];
  for (let i = 0; i < head.corners; i += 9) top.push(read(at + i * 24)); for (let i = 0; i < many; i++) low.push(read(b.length - many * 6 + i * 6));
  const gap = (t, list, ok) => { const g = bergAt(t); let m = 1e9; for (const p of list) { const q = placed(g, p); if (!ok(q[2])) continue; const w = wide(q[0], q[2]); if (w >= 0) m = Math.min(m, -q[1] - w); } return m; };
  for (let t = -4; t <= 30; t++) { assert.ok(gap(t, top, z => z > 10.8) > 1.5, `above the water at ${t} s: ${gap(t, top, z => z > 10.8)}`); assert.ok(gap(t, low, z => z < 9) > -.35, `under water at ${t} s: ${gap(t, low, z => z < 9)}`); }
  // Where they meet first: her starboard side, well forward (Fleet q17297), and at the poop it is a few yards off (Rowe).
  const g0 = bergAt(0); let first = [1e9]; for (const p of low) { const q = placed(g0, p); if (q[2] >= 9) continue; const w = wide(q[0], q[2]); if (w >= 0 && -q[1] - w < first[0]) first = [-q[1] - w, q[0], q[1]]; } assert.ok(first[1] > 225 && first[2] < 0, `first at x ${first[1]}`);
  assert.ok(Math.min(gap(20, top, z => z > 10.8), gap(21, top, z => z > 10.8)) < 6, 'close by the poop');
  for (const t of [1, 2, 3, 4, 5]) assert.ok(gap(t, low, z => z < 9) < .35, `it grinds along her at ${t} s`); assert.ok(gap(-2, low, z => z < 9) > .35 && gap(12, low, z => z < 9) > .35);
});

// PyEphem 4.2.1, 41.77 N 50.23 W, 15 April 1912 02.38 GMT, no air: altitude, azimuth, magnitude.
const ALMANAC = {Procyon: [12.21, 266.39, .4], Arcturus: [61.73, 135.19, -.05], Vega: [26.98, 60.93, .03], Capella: [15.21, 319.04, .08], Spica: [37.01, 170.16, .98], Regulus: [43.7, 242.92, 1.36], Pollux: [27.46, 284.53, 1.16], Castor: [27.68, 289.62, 1.58], Deneb: [13.15, 40.16, 1.25], Antares: [5.75, 133.29, 1.06], Dubhe: [63.83, 330.73, 1.81], Alioth: [75.33, .86, 1.76], Alkaid: [77.49, 45.66, 1.85], Denebola: [59.93, 212.1, 2.14], Alphecca: [53.81, 100.94, 2.22], Polaris: [40.62, 359.75, 1.97], Alphard: [21.42, 236.1, 1.99], Mirfak: [7.02, 336.64, 1.79], Kochab: [54.43, 13.52, 2.07], Jupiter: [4.59, 124.85, -2.23], Mars: [12.02, 293.09, 1.26]};
test('the stars stand where an almanac has them, as bright', () => {
  const sky = JSON.parse(readFileSync(file('fresh/app/stars.json'))).stars, [bow, port, up] = skyTurn(0);
  for (const [name, [alt, az, mag]] of Object.entries(ALMANAC)) {
    const w = (266 - az) * D, want = [Math.cos(alt * D) * Math.cos(w), Math.cos(alt * D) * Math.sin(w), Math.sin(alt * D)]; let best = [9, 9];
    for (let i = 0; i < sky.length; i += 4) { const a = sky[i] / 100 * D, d = sky[i + 1] / 100 * D, e = [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)], off = Math.acos(Math.min(1, dot([dot(e, bow), dot(e, port), dot(e, up)], want))) / D, m = Math.abs(sky[i + 2] / 100 - mag); if (off < .3 && off + m < best[0] + best[1]) best = [off, m]; }
    assert.ok(best[0] < .12, `${name} stands ${best[0].toFixed(2)} degrees off`); assert.ok(best[1] < .2, `${name} is ${best[1].toFixed(2)} of a magnitude off`);
  }
});

test('the ice lies on the well deck where the witnesses saw it, and as much', () => {
  const {b, head, at} = open('fresh/app/deck-ice.bin'), S = head.reach / 32767, well = head.loose.filter(l => l.p[0] < 220.95), kg = head.loose.reduce((s, l) => s + l.kg, 0);
  assert.ok(kg > 250 && kg < 2100, `half a ton to two tons, small stuff not counted: ${kg}`); assert.ok(Math.max(...head.loose.map(l => l.long)) < .5, 'no piece larger than a basin');
  const off = well.map(l => 12.9 - (l.p[0] - 206) * .105 + l.p[1]).sort((p, q) => p - q); assert.ok(off[off.length >> 1] < 1.6, `half of it within a man's stride of the bulwark: ${off[off.length >> 1]}`); assert.ok(well.length > head.loose.length * .8);
  for (let k = 0; k < 4; k++) assert.ok(well.filter(l => l.p[0] >= 204 + k * 4.2 && l.p[0] < 208.2 + k * 4.2).length > 40, 'all along the well deck');
  const high = well.filter(l => l.p[1] < -(12.9 - (l.p[0] - 206) * .105) + .5 && l.p[2] - l.long > 20.9 + (l.p[0] - 205) * .0286 + .15); assert.equal(high.length, 0, 'none on the rail or hung on the bulwark'); assert.ok(head.from > 0 && head.settled < 30 && head.stirs > 1200, 'at rest within half a minute, and for the next twenty at least');
  // A piece is where its list says once all is still.
  const keysAt = at + head.pieces * 32, rows = o => b.readUInt32LE(o); for (const l of head.loose.filter((_, i) => i % 50 === 0)) {
    const from = rows(at + l.row * 32), n = rows(at + l.row * 32 + 4); let last = from; for (let i = from; i < from + n; i++) if (b.readFloatLE(keysAt + i * 4) < 60) last = i;
    const o = keysAt + head.keys * 4 + last * 16, p = [0, 1, 2].map(k => head.origin[k] + b.readInt16LE(o + k * 2) * S); assert.ok(Math.hypot(...p.map((v, i) => v - l.p[i])) < .01, 'row ' + l.row);
  }
});
