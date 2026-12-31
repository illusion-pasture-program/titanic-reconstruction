// The look of the film: every place has a mood, moods run into one another
// without a jump, and nothing of it touches a picture taken without the grade.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {PLACES, moodNames, moodNamed, moodOf, moodFrom, kindOf, placeOf, boxRooms, Moods} from '../fresh/app/moods.ts';
import {starTable, skyTurn, sunAt} from '../fresh/app/stars.ts';
import {TARGETS, card, cie, printed} from '../fresh/crew/look/card.mjs';
import {way} from '../fresh/crew/look/descent.mjs';
import {DAYLIGHT, LAMPS} from '../fresh/ship/daylight.mjs';
import {LIFT_LOBBY} from '../fresh/ship/lobby.mjs';

const root = new URL('../', import.meta.url), text = p => readFileSync(new URL(p, root), 'utf8');
const room = (id, purpose, x0, x1, d = 'B') => ({id, purpose, d, lo: [x0, -5, 0], hi: [x1, 5, 2.6], ring: [[x0, -5], [x1, -5], [x1, 5], [x0, 5]]});

test('every mood is whole at every hour and stage of the sinking', () => {
  for (const n of moodNames) for (const day of [1.5, 1, .5, .12, .03, .004, 0]) for (const sunk of [0, .5, 1]) {
    const v = moodOf(n, day, sunk), m = moodFrom(v);
    assert.ok(v.every(Number.isFinite), `${n} at ${day}`);
    assert.ok(m.key > 0 && m.most >= 1 && m.slope > .5 && m.white > m.black && m.adapt > 0 && m.adapt <= 1, `${n} at ${day}`);
    assert.ok([...m.lamp, ...m.day, ...m.sky].every(c => c >= 0), `${n} at ${day}: light cannot be negative`);
  }
});

test('moods run on evenly from day through dusk to night', () => {
  for (const n of moodNames) {
    let was = null;
    for (let h = 0; h <= 400; h++) {
      const v = moodOf(n, Math.exp(Math.log(.004) * h / 400));
      if (was) { const a = moodFrom(v), b = moodFrom(was); assert.ok(Math.abs(Math.log(a.key / b.key)) < .06 && a.lamp.every((c, i) => Math.abs(c - b.lamp[i]) < .04), `${n}, step ${h}`); }
      was = v;
    }
  }
});

test('walking through a door changes the mood by degrees, and it settles', () => {
  const M = new Moods([room('x-lounge', 'lounge', 0, 10), room('br', 'boiler-room', 10, 20)], () => true), dt = 1 / 60;
  let was = M.walk([5, 0, 1.6], 1), most = 0;
  for (let i = 0; i < 500; i++) { const m = M.walk([Math.min(15, 5 + i * .04), 0, 1.6], 1, 0, dt); most = Math.max(most, Math.abs(Math.log(m.key / was.key))); was = m; }
  assert.ok(most > 0 && most < .06, `largest step ${most}`);
  assert.ok(M.still); assert.ok(Math.abs(was.key - moodFrom(moodOf('boilers', 1)).key) < .01);
  // A leap to another place is not walked: it is there at once.
  M.walk([5, 0, 1.6], 1, 0, dt); assert.ok(M.still);
});

test('the smallest room about a point gives the mood', () => {
  const rooms = [room('hall', 'dining', 0, 20), room('porch', 'vestibule', 0, 3)];
  assert.equal(placeOf([1, 0, 1.6], rooms, true), 'stairs'); assert.equal(placeOf([9, 0, 1.6], rooms, true), 'saloon');
  assert.equal(placeOf([50, 0, 40], rooms, false), 'outside');
});

test('the lobbies before the lifts have the mood of their stair hall', () => {
  // They are no rooms of the plan and got that of the passages: green on white walls.
  for (const l of Object.values(LIFT_LOBBY)) {
    const rooms = [room(l.hall, 'first-class entrance hall', 155, l.from)], x = l.lamps[1][0];
    assert.equal(placeOf([x, 0, 1.6], rooms, true), 'stairs');
    for (const p of [[x, l.half + .3, 1.6], [l.to + .3, 0, 1.6]]) assert.notEqual(placeOf(p, rooms, true), 'stairs', p.join());
    assert.notEqual(placeOf([x, 0, 20], rooms, true), 'stairs', 'another deck');
  }
});

test('rooms of the ship get the mood of their use', t => {
  for (const [purpose, want] of [['first-class stateroom', 'suite'], ['second-class stateroom', 'second'], ['third-class stateroom', 'thirdCabin'], ['boiler-room', 'boilers'], ['reciprocating engine-room', 'engines'], ['wheelhouse', 'bridge'], ['steward quarters', 'second'], ['restaurant kitchen', 'crew'], ['first-class reception and staircase hall', 'stairs']])
    assert.equal(kindOf({id: 'x', purpose, d: 'D'}), want, purpose);
  // What a room was for goes before what its name says it lies beside.
  assert.equal(kindOf({id: 'f-aft-turbine-port-bath-1', purpose: 'bathroom', d: 'F'}), 'crew');
  assert.equal(kindOf({id: 'boiler-room-1', purpose: 'steam generation', d: 'tank'}), 'boilers');
  const f = new URL('public/fresh/ship.json', root); if (!existsSync(f)) return t.skip('no ship built');
  for (const r of JSON.parse(readFileSync(f, 'utf8')).rooms ?? []) assert.ok(PLACES[kindOf(r)], r.id);
});

test('without the grade the last pass takes the old way, and grey turns the grade off', () => {
  const r = text('fresh/app/renderer.ts'), post = text('fresh/app/post.wgsl'), main = text('fresh/app/main.ts');
  assert.match(r, /get film\(\) \{ return this\.look\.grey \? 0 : this\.look\.grade; \}/);
  assert.match(r, /look: Look = \{[^}]*grade: 0[,}]/);
  assert.doesNotMatch(r + main, /\bmended\b/, 'one light for every picture: no switch for mends');
  assert.match(post, /grade\.x/);
  assert.match(main, /grade: v\.grade \?\? 0/, 'fresh.shot leaves the grade off unless asked');
  assert.match(text('fresh/app/film.ts'), /grade: s\.grade \?\? 0/, 'the film of the sinking too');
});

// #1304. The number is a sum, not a taste: whoever changes the colours of the sky
// or the scale of lamps must do the sum again.
test('lamps against daylight: the number is what its sum gives', () => {
  const lum = c => c[0] * .2126 + c[1] * .7152 + c[2] * .0722; let sky = 0; const n = 20000;
  for (let i = 0; i < n; i++) { const k = 1 - Math.sqrt((i + .5) / n) ** .45; sky += (lum(DAYLIGHT.zenith) * (1 - k) + lum(DAYLIGHT.horizon) * k) / n; } // by the cosine, as Scene.sky of the bake
  const candle = .1, unit = 1 / candle * .77 * 1.02 /* cd */, day = 20000 / Math.PI / sky /* cd per square metre */, want = unit / Math.PI / day;
  assert.ok(Math.abs(LAMPS / want - 1) < .02, `${LAMPS} against ${want}`);
  assert.ok(LAMPS > 5.6e-5 && LAMPS < 5.9e-4, 'between full sun and a closed sky');
});
test('by day no mood raises the daylight or dims the sky by hand', () => {
  for (const n of moodNames) { const m = moodFrom(moodOf(n, 1)); assert.equal(m.lit, 1, n); if (n !== 'outside' && n !== 'promenade') m.sky.forEach(v => assert.equal(v, 1, n)); }
});
test('drawn relief stands out: the direction frame knows that a screen counts downward', () => {
  assert.match(text('fresh/app/scene.wgsl'), /let c1 = cross\(gn, dp2\); let c2 = cross\(dp1, gn\);/);
});

// In round one a wrong row in the change to OKLab took half the yellow out of
// every colour and left grey alone. White was right; oak was mauve.
test('a print that changes nothing gives every colour back', () => {
  const none = {pivot: .4, slope: 1, white: 1, black: 0, dark: [0, 0, 1], mid: [0, 0, 1], light: [0, 0, 1], turn: 0};
  for (const c of [[.7, .45, .2], [.35, .14, .08], [.2, .3, .6], [.5, .5, .5], [.1, .5, .2]]) printed(c, none).forEach((v, i) => assert.ok(Math.abs(v - c[i]) < 1e-3, `${c} came back ${v}`));
  // The shader has the same numbers as the copy tested here.
  const rows = s => [...s.matchAll(/-?\d*\.\d{6,}/g)].map(m => +Number(m[0]).toFixed(7)), post = text('fresh/app/post.wgsl'), mine = new Set(rows(text('fresh/crew/look/card.mjs')));
  const lab = rows(post.slice(post.indexOf('fn toLab'), post.indexOf('// Curve, colour'))); assert.equal(lab.length, 33); for (const v of lab) assert.ok(mine.has(v), `${v} is not in card.mjs`);
});

test('a neutral card comes out as the whites of the film, and never olive', () => {
  const film = JSON.parse(text('fresh/crew/look/film.json')).scenes, OF = {stairs: 'stairs', suite: 'suite-night'};
  for (const [name, by, hour, scene] of TARGETS) {
    const [, a, b] = card(name, hour, by, 72), dome = name === 'stairs' && by === 'day' /* measured on the ceiling, a 0, b 7 to 21; the bare card lacks the dome's glass, so it is held to its own aim */, white = dome ? null : Array.isArray(scene) ? film[OF[name]]?.all.whites.lab : film[scene].all.whites.lab, off = white ? Math.hypot(a - white[1], b - white[2]) : Math.hypot(a - scene[0], b - scene[1]);
    assert.ok(off < 7, `${name}, ${by} at ${hour}: card ${a.toFixed(1)}, ${b.toFixed(1)} is ${off.toFixed(1)} from the film`);
    for (const L of [45, 60, 80]) { const c = card(name, hour, by, L); assert.ok(c[1] > -7, `${name}, ${by} at ${hour}, L ${L}: green, a ${c[1].toFixed(1)}`); }
  }
});

// #2146. Tones as they stand before the print, measured in B-58 (raw.mjs). The
// film's lit mahogany (wood.py): L 28 to 36, chroma 38, 95 of 100 under 48, hue 63.
test('mahogany under a lamp prints as the film\'s, and walls, skin and fire do not move', () => {
  const at = (c, n) => { const [L, a, b] = cie(printed(c, moodFrom(moodOf(n, .004)))); return {L, C: Math.hypot(a, b), h: Math.atan2(b, a) * 180 / Math.PI}; };
  for (const c of [[.58, .28, .13], [.58, .27, .14]]) { const w = at(c, 'suite'); assert.ok(w.C > 34 && w.C < 51 && w.h > 52 && w.h < 68 && w.L > 26 && w.L < 38, JSON.stringify(w)); }
  const beam = at([.7, .36, .2], 'smoking'); assert.ok(beam.C < 53 && beam.L > 36 && beam.L < 46 && beam.h > 60, 'the beam over the bays of the smoking room: 95 of 100 of the film\'s wood so light have chroma under 53, hue 68');
  const off = m => ({...m, turn: 3.2}); // the least turn at which nothing is held back
  for (const n of ['suite', 'second', 'smoking', 'stairs']) for (const [what, c] of [['wall', [.51, .41, .26]], ['pale wall', [.59, .51, .36]], ['skin', [.62, .45, .34]], ['skin, dark', [.42, .28, .19]], ['oak', [.54, .36, .20]]]) {
    const m = {...moodFrom(moodOf(n, .004)), turn: 4}; printed(c, m).forEach((v, i) => assert.ok(Math.abs(v - printed(c, off(m))[i]) < .012, `${what} in ${n}`));
  }
  assert.ok(at([.5, .23, .07], 'boilers').C > 54, 'a pipe before the fires keeps its glow');
});

test('a lit red signal stays red in every mood, and wood still turns to honey', () => {
  const hue = c => { const [, a, b] = cie(c); return Math.atan2(b, a) * 180 / Math.PI; }, red = [246, 45, 34].map(v => v / 255), oak = [.62, .42, .24];
  for (const p of moodNames) for (const day of [1, .12, .004]) { const m = moodFrom(moodOf(p, day)); assert.ok(Math.abs(hue(printed(red, m)) - hue(red)) < 6, `${p} at ${day}: hue ${hue(printed(red, m)).toFixed(0)}, plain ${hue(red).toFixed(0)}`); }
  const s = moodFrom(moodOf('stairs', .004)); assert.ok(hue(printed(oak, s)) - hue(printed(oak, {...s, turn: 0})) > 8);
});

test('a finished picture does not hang on what was drawn before it', () => {
  // The air is as bright as the room was measured, and is measured itself.
  const r = text('fresh/app/renderer.ts');
  assert.match(r, /for \(let n = 0; \(this\.film \|\| this\.worth < 1\) && n < 12; n\+\+\) \{ const was = this\.mean;/);
  // The page's own view is not measured meanwhile, and the unit of noon does not stay on into the night.
  assert.match(r, /!target && !this\.taking\) void this\.meter/); assert.match(r, /this\.unit = Math\.max\(1, Math\.min\(1 \/ this\.worth,/);
});

test('no point on the way down the grand staircase changes the mood abruptly', () => {
  const box = (id, purpose, lo, hi) => ({id, purpose, d: '', lo, hi, ring: [[lo[0], lo[1]], [hi[0], lo[1]], [hi[0], hi[1]], [lo[0], hi[1]]]});
  const sets = {'as in the ship': [box('grand-entrance', 'entrance hall', [155.6, -8.4, 28.4], [166, 8.4, 30.8]), box('a-entrance', 'entrance hall', [155.6, -8.3, 25.5], [165.6, 8.3, 28.3]), box('b-first-entrance', 'entrance hall', [155.6, -8.5, 22.7], [165.6, 8.5, 25.4]), box('d-reception', 'first-class reception and staircase hall', [147.2, -14, 16.8], [172.8, 14, 19.9])]};
  sets['a draft, mirrors only'] = boxRooms({'stairs-boat': {lo: [155.6, -8.4, 28.36], hi: [165.9, 8.4, 30.86]}, 'stairs-A': {lo: [155.6, -8.3, 25.47], hi: [165.6, 8.3, 28.27]}, 'stairs-B': {lo: [155.6, -8.5, 22.72], hi: [165.6, 8.5, 25.37]}});
  for (const f of ['fresh', 'fresh-stairs']) { const u = new URL(`public/${f}/ship.json`, root); if (existsSync(u)) { let p; try { p = JSON.parse(readFileSync(u, 'utf8')); } catch { continue; /* being written */ } sets[f] = p.rooms?.length ? p.rooms : boxRooms(p.probes); } }
  for (const [n, rooms] of Object.entries(sets)) for (const day of [1, .12, .004]) {
    const M = new Moods(rooms, p => p[2] < 27.9), full = moodFrom(moodOf('stairs', day)); let was = null;
    for (const p of way(1200)) { // steps of about 5 cm
      const m = moodFrom(M.at(p, day)); if (p[2] > 21) assert.deepEqual(m, full, `${n}: at ${p.map(v => v.toFixed(1))} it is not the mood of the stairs`);
      if (was) for (const k of ['key', 'slope', 'white']) assert.ok(Math.abs(m[k] - was[k]) < .04 * full[k], `${n}, day ${day}, ${p.map(v => v.toFixed(2))}: ${k} jumps`);
      if (was) for (const k of ['lamp', 'mid', 'light']) m[k].forEach((v, i) => assert.ok(Math.abs(v - was[k][i]) < .15, `${n}, day ${day}, ${p.map(v => v.toFixed(2))}: ${k} jumps`)); was = m;
    }
  }
  assert.equal(new Moods(sets['a draft, mirrors only'], () => false).place([158.4, -3.4, 29.95]), 'stairs', 'the landing by the clock is not outside');
});

test('the sun stands where it stood, and runs without a jump', () => {
  const baked = [.6, -.62, .5], deg = v => v * 180 / Math.PI, set = sunAt(.12, baked).dir;
  assert.ok(Math.abs(deg(Math.asin(set[2])) - 5.5) < .5); assert.ok(Math.abs(deg(Math.atan2(set[1], set[0])) + 17) < 1, 'it set 17 degrees to starboard of the bow');
  let was = null; for (let h = 0; h <= 600; h++) { const day = Math.exp(Math.log(.004) * h / 600), s = sunAt(day, baked); assert.ok(Math.abs(Math.hypot(...s.dir) - 1) < 1e-6); if (was && s.left > .02 && was.left > .02) assert.ok(Math.hypot(...s.dir.map((v, i) => v - was.dir[i])) < .05, `at ${day}`); if (was) assert.ok(Math.abs(s.left - was.left) < .05, `at ${day}`); was = s; }
});

test('the stars of 14 April 1912', () => {
  const t = starTable(), cells = t[0] ** 2; assert.ok((t.length - cells - 3) / 6 > 2500); assert.equal(t[2 + cells], t.length);
  const [bow, port, up] = skyTurn(0), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0); for (const [a, b] of [[bow, port], [port, up], [up, bow]]) assert.ok(Math.abs(dot(a, b)) < 1e-9);
  assert.ok(Math.abs(Math.asin(up[2]) * 180 / Math.PI - 41.77) < .1, 'the pole as high as the latitude'); // she lay at 41° 46' N
});

test('a thing on the bench is seen in the mood of the room it is for', () => {
  const f = 'fresh/crew/props/list.json'; if (existsSync(new URL(f, root))) { const all = Object.values(JSON.parse(text(f)).objects); assert.ok(all.some(p => p.place)); for (const p of all) if (p?.place) assert.ok(PLACES[moodNamed(p.place)], p.place); }
  assert.match(text('fresh/bench.mjs'), /mood: wanted\.place/);
});

test('the look adds no lamps and carries no picture of the film', () => {
  for (const f of ['moods.ts', 'post.wgsl', 'scene.wgsl', 'renderer.ts']) assert.doesNotMatch(text('fresh/app/' + f), /['"`][^'"`\n]*(crew\/look|out\/look|\.(jpg|cube|mkv))/i, f);
  assert.doesNotMatch(text('fresh/app/moods.ts'), /lamps\.push|power:/);
});

test('the proof names scenes that were measured', () => {
  const pairs = JSON.parse(text('fresh/crew/look/pairs.json')).pairs, film = JSON.parse(text('fresh/crew/look/film.json')).scenes;
  assert.ok(pairs.length > 15); for (const p of pairs) assert.ok(film[p.scene]?.all?.luma?.p50 > 0, p.name);
});
