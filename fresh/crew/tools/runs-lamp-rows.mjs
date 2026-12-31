// Runs that went through the ceiling lamps of the first-class dining saloon and reception room on D and
// of the two private promenade suites on B, laid round them. The places of the lamps come from
// photographs, so the lamps stay (board #3885).
//
//   FRESH_RUNS=<folder with a copy> node fresh/crew/tools/runs-lamp-rows.mjs
//
// Writes only to a copy. The common cause: the generators of the lists know the beams, the walls and one
// another, but not the lamps. So the starboard bank of the D deck feeders (tray, emergency circuit and the
// feeder of the heaters) ran for 24 m along the lamp row at y -4.675 of the saloon and through the bowls at
// y -4.45 of the reception room. The others are single drains and pipes that cross a lamp.
//
// Each change names the corners it takes out and those it puts in, so a list that was laid anew in
// another way stops here and is not spoiled. A run that has its new corners already is left as it is.
// Every course is inferred, as it was before. What a lamp takes up: bowl-small .20, bowl .31, lantern .09 round
// its middle; ship/lamp-air.mjs asks for .13 and .045 of air besides.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs'; // refuses the live lists
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {RUNS_AT} from '../../ship/networks.mjs';

const dir = fileURLToPath(RUNS_AT); if (resolve(dir) === resolve(fileURLToPath(new URL('../runs/', import.meta.url)))) { console.error('Prepare it on a copy: FRESH_RUNS=<folder>'); process.exit(1); }
const same = (p, q) => p.every((v, k) => q[k] === null || Math.abs(v - q[k]) < .0015);
const find = (path, pts) => { for (let i = 0; i + pts.length <= path.length; i++) if (pts.every((q, k) => same(path[i + k], q))) return i; return -1; };

// --- the tray of the D deck feeders, with what lies in it: each corner is moved, none is added -----------------
// [corner as it is, corner as it shall be]; the height is kept where none is given.
const TRAYS = {
  // To starboard round the lamp at 116.774: the crossing of the ship lies .3 further aft.
  'el/tray/cable/D-p-fore': [[[116.7, -2.74], [116.4, -2.74]], [[116.7, -4.84], [116.4, -4.84]], [[117.3, -5.44], [117, -5.44]]],
  // Outboard of the lamp at 122.26, inboard of the row from there to 144.204, and to its old place behind it.
  'el/tray/cable/D-s-fore': [[[119.1, -3.54], [119.15, -3.54]], [[119.8, -4.24], [119.85, -4.24]], [[119.8, -4.74], [119.85, -4.78]], [[120, -4.94], [120.05, -4.98]],
    ...[120.2, 120.4, 120.6, 121.1, 121.2, 121.5, 123.1].map(x => [[x, -4.94], [x, -4.98]]), [[123.6, -4.44], [123.74, -4.34]],
    ...[131.6, 131.8, 132, 132.3, 132.4, 132.5, 137, 137.3, 137.5, 137.8, 141.8, 141.9, 142.1, 142.3, 142.4, 142.5].map(x => [[x, -4.44], [x, -4.34]]),
    [[142.7, -4.44], [145.1, -4.34, 19.370]], [[143.1, -4.84], [145.62, -4.86, 19.3757]], ...[151.225, 159.35, 167.475, 175.6].map(x => [[x, -4.84], [x, -4.86]])],
};

// --- the others: [corners taken out, corners put in]; null in a corner taken out: any -----------------------------
const COURSES = {
  electrical: {
    // Outboard of the lamps all through the saloon, so that it need not cross the tray abaft them; over the tray at 144.95, between two beams;
    // inboard of the bowls of the reception room, and from 156.1 as before.
    'el/em/cable/D-s-fore': [
      [[[119.6, -4.54, null], [119.6, -4.94, null], [119.8, -5.14, null], [120, -5.14, null], [120.1, -5.14, null], [120.2, -5.14, null], [120.6, -4.74, null], [121.6, -4.74, null], [121.7, -4.74, null], [122.6, -4.74, null], [122.8, -4.74, null], [123.1, -5.04, null], [123.2, -5.04, null], [123.4, -5.04, null], [123.5, -5.04, null], [123.9, -4.64, null]],
        [[119.1, -4.04, 19.189], [119.1, -4.84, 19.189], [119.4, -5.14, 19.190], [120, -5.14, 19.192], [120.1, -5.14, 19.242], [121.6, -5.14, 19.249], [121.7, -5.14, 19.2], [123.2, -5.14, 19.206], [123.39, -4.95, 19.207]]],
      ...[131.7, 131.8, 132, 132.1, 137.1, 137.4, 137.5, 137.8].map(x => [[[x, -4.64, null]], [[x, -4.95, null]]]),
      [[[142.7, -4.64, null], [142.7, -4.64, null], [142.7, -4.94, null], [142.7, -4.94, null], [143, -4.94, null], [143.3, -4.64, null], [143.6, -4.64, null], [144.6, -4.64, null], [144.7, -4.54, null], [145, -4.54, null], [145.1, -4.64, null], [152.75, -4.64, null]],
        [[144.95, -4.95, 19.368], [144.95, -4.95, 19.618], [144.95, -4.04, 19.618], [144.95, -4.04, 19.368], [152.75, -4.04, 19.456], [155.5, -4.04, 19.495], [156.1, -4.64, 19.5035]]]],
    'el/em/cable/D-J-H-s': [[[[120.8, -4.74, null], [120.8, -4.04, null]], [[120.35, -5.14, 19.243], [120.35, -4.49, 19.243], [120.8, -4.04, 19.245]]]],
    'el/em/cable/D-H-G-s': [[[[140, -4.64, null], [140, -4.64, null]], [[140, -4.95, 19.321], [140, -4.95, 19.471]]]],
    // What leaves the tray inboard begins where the tray now lies.
    'el/feeder/cable/D-J-H-s': [[[[124.1, -4.24, null], [124.1, -4.14, null], [123.4, -3.44, null]], [[124.1, -4.14, 19.21], [124.1, -4.04, 19.21], [123.5, -3.44, 19.207]]]],
    'el/feeder/cable/D-H-G-s': [[[[140.3, -4.24, null]], [[140.3, -4.14, 19.324]]]],
    'el/feeder/cable/D-G-F-s': [[[[141.3, -4.24, null], [141.3, -4.14, null], [141.4, -4.04, null], [141.9, -4.04, null], [141.9, -3.84, null], [142.2, -3.54, null]], [[141.3, -4.14, 19.333], [141.3, -4.04, 19.333], [141.4, -3.94, 19.334], [141.9, -3.94, 19.338], [141.9, -3.74, 19.438], [142.1, -3.54, 19.440]]]],
  },
  'electrical-cabins': {
    'el/feeder/cable/heat-E-s-8': [
      [[[118.907, -3.194, null], [119.908, -4.195, null], [119.908, -4.647, null], [120.059, -4.798, null], [123.041, -4.798, null], [123.507, -4.332, null], [141.458, -4.332, null], [141.458, -4.332, null], [142.478, -4.332, null], [142.478, -4.332, null], [142.793, -4.332, null], [143.159, -4.698, null]],
        [[118.949, -3.194, 19.213], [119.95, -4.195, 19.217], [119.95, -4.647, 19.217], [120.101, -4.798, 19.217], [120.45, -4.798, 19.219], [120.816, -4.432, 19.220], [123.407, -4.432, 19.232], [123.607, -4.232, 19.233], [141.458, -4.232, 19.359], [141.458, -4.232, 19.179], [142.478, -4.232, 19.189], [142.478, -4.232, 19.369], [144, -4.232, 19.384], [144.272, -3.96, 19.387], [155.6, -3.96, 19.535], [156.338, -4.698, 19.545]]]],
  },
  'plumbing-waste': {
    // Over the plaster where it passes the lamp, between the same two beams.
    'waste/C.cabin-c-61.wash-3': [[[[141.504, -10.81, 19.565], [141.504, -3.45, 19.356], [141.047, -3.45, 19.346]], [[141.504, -10.81, 19.605], [141.504, -3.45, 19.386], [141.047, -3.45, 19.366]]]],
    'waste/C.cabin-c-118.wash-3': [[[[133.275, .46, 19.219], [133.275, 8.05, null]], [[133.275, .46, 19.235], [132.95, .46, 19.228], [132.95, 8.05, 19.071], [133.275, 8.05, 19.064]]]],
    'waste/C.cabin-c-66.wash-3': [[[[141.962, 11.96, null], [138.532, 11.96, null], [138.304, 11.96, null]], [[141.962, 12.04, 19.381], [138.532, 12.04, 19.311], [138.304, 12.04, 19.302]]]],
    'waste/C.cabin-c-36.wash-4': [[[[170.765, 11.27, 19.741], [164.364, 11.27, null], [164.135, 11.27, null]], [[170.765, 11.27, 19.906], [170.765, 10.98, 19.9], [170.765, 10.98, 19.741], [164.364, 10.98, 19.61], [164.135, 10.98, 19.497]]]],
    'waste/C.cabin-c-34.wash-4': [[[[169.622, 11.04, null], [169.622, 11.27, null]], [[169.622, 10.75, 19.8615], [169.622, 10.98, 19.718]]]],
    'waste/C.cabin-c-95.wash-3': [[[[152.477, -4.37, 19.479]], [[152.477, -4.37, 19.75], [152.62, -4.37, 19.607], [152.62, -4.37, 19.479]]]],
    'waste/C.cabin-c-104.wash-3': [[[[152.477, 4.37, 19.686], [152.477, 13.34, 19.503]], [[152.477, 4.37, 19.715], [152.477, 13.34, 19.53]]]],
    'waste/C.c-aft-central-bath-stack-observed-bath-1.bath-1': [[[[125.08, 1.263, 19.205]], [[125.08, 1.263, 19.21], [125.46, 1.263, 19.202]]]],
    // Laid by sanitary on 26 December, past a lantern: it goes aside over the plaster first, between the same two beams.
    'waste/C.c-port-outside-wardrobe-bath-modules-observed-bath-2.bath-1': [[[[125.634, 13.016, 19.208], [125.634, 13.216, 19.203]], [[125.634, 13.016, 19.47], [125.44, 13.016, 19.465], [125.44, 13.016, 19.204], [125.44, 13.216, 19.199]]]],
    // On B: over the ceiling where the lamp hangs from it, by as much as was wanting.
    'waste/vent/B.b-private-promenade-suites-observed-wc-1.wc-1': [[[[146.762, 4.83, 25.104]], [[146.762, 4.83, 25.124]]]],
    'waste/vent/B.b-private-promenade-suites-observed-wc-2.wc-1': [[[[146.802, -4.83, 25.104]], [[146.802, -4.83, 25.124]]]],
  },
  'plumbing-fresh': {
    'salt/fire/to-C-154s16': [[[[143.836, -12.9, 19.507], [143.836, -12.9, 19.307], [153.975, -12.9, null], [153.975, -12.9, null]], [[143.836, -12.84, 19.507], [143.836, -12.84, 19.307], [153.975, -12.84, null], [153.975, -12.84, null]]]],
    'salt/fire/to-C-156p6': [[[[143.736, 12.9, 19.506], [143.736, 12.9, 19.306], [155.698, 12.9, null], [155.698, 12.9, null]], [[143.736, 12.84, 19.506], [143.736, 12.84, 19.306], [155.698, 12.84, null], [155.698, 12.84, null]]]],
    // Past the bowls at y 4.45 on their inboard side, and over the plaster to the old place in deck C.
    'fresh/cold/wash-W94': [[[[164.078, 4.316, 19.79], [164.078, 4.316, 19.53], [152.239, 4.316, 19.37]], [[164.078, 4.085, 19.79], [164.078, 4.085, 19.53], [152.239, 4.085, 19.37], [152.239, 4.085, 19.58], [152.239, 4.316, 19.58]]]],
    'fresh/hot/wash-W94': [[[[164.129, 4.246, 19.791], [164.129, 4.246, 19.531], [152.309, 4.246, 19.371]], [[164.129, 4.015, 19.791], [164.129, 4.015, 19.531], [152.309, 4.015, 19.371], [152.309, 4.015, 19.58], [152.309, 4.246, 19.58]]]],
  },
  'signs-wires': {
    'el/signs/d/lift-first': [[[[172.5, -.54, null], [172.1, -.14, null]], [[172.5, -.84, null], [172.1, -.44, null]]],
      ...[172, 171.8, 171.7, 171.2, 171.1, 170.9, 170.8, 170.3, 170.2, 170, 169.9, 169.4, 169.31].map(x => [[[x, -.14, null]], [[x, -.44, null]]]),
      [[[168.5, -.14, null]], [[168.5, -.44, null], [168.298, -.2, 19.728]]]],
  },
};

const lists = new Map(), textOf = new Map(), changed = new Map();
const load = name => { if (!lists.has(name)) { const t = readFileSync(resolve(dir, name + '.json'), 'utf8'); textOf.set(name, t); lists.set(name, JSON.parse(t)); changed.set(name, new Set()); } const j = lists.get(name); return j.entries ?? j.runs; };
const need = (list, id) => { const e = list.find(q => q.id === id); if (!e?.path) throw Error(`${id} is not in its list any more`); return e; };

const all = load('electrical');
for (const [id, moves] of Object.entries(TRAYS)) {
  const tray = need(all, id), D = tray.path.map(() => null); let on = 0, done = 0;
  for (const [from, to] of moves) { const i = tray.path.findIndex((p, k) => !D[k] && same(p.slice(0, 2), from)); if (i >= 0) { D[i] = [to[0] - from[0], to[1] - from[1], to[2] === undefined ? 0 : to[2] - tray.path[i][2]]; on++; } else if (tray.path.some(p => same(p.slice(0, 2), to))) done++; else throw Error(`${id} has no corner at ${from}: laid anew? Look at it before this is used again`); }
  if (done === moves.length) { console.log(`${id}: done before`); continue; } if (done) throw Error(`${id} is half moved`);
  // Corner for corner the cables follow the tray; where one leaves it, on corners of its own, it goes across the ship as far as the tray has gone there.
  const old = tray.path;
  for (const e of [tray, ...all.filter(q => q.inside === id)]) {
    const was = e.path; let last = null; e.path = was.map((p, i) => { const own = i < old.length && Math.hypot(p[0] - old[i][0], p[1] - old[i][1]) < .16 ? D[i] : last && [0, last[1], 0]; last = own; return own ? p.map((v, k) => +(v + own[k]).toFixed(4)) : p; });
    if (e.path.some((p, i) => p !== was[i])) changed.get('electrical').add(e.id);
  }
  console.log(`${id}: ${on} corners`);
}
for (const [name, runs] of Object.entries(COURSES)) {
  const list = load(name);
  for (const [id, swaps] of Object.entries(runs)) {
    const e = need(list, id), was = e.path; let path = was, done = 0;
    for (const [out, into] of swaps) {
      const i = find(path, out); if (i < 0) { if (find(path, into) >= 0) { done++; continue; } throw Error(`${id} has no corners ${JSON.stringify(out[0])} ...: laid anew? Look at it before this is used again`); }
      path = [...path.slice(0, i), ...into.map((q, k) => q.map((v, c) => v ?? path[i + Math.min(k, out.length - 1)][c])), ...path.slice(i + out.length)];
    }
    if (done === swaps.length) { console.log(`${id}: done before`); continue; } e.path = path; changed.get(name).add(id);
    if (Array.isArray(e.bend)) throw Error(`${id} has a bend for each corner`);
  }
}
// Each list keeps the form it has: laid out in full, or a line to each run.
for (const [name, ids] of changed) {
  if (!ids.size) continue; const j = lists.get(name), old = textOf.get(name); let text = JSON.stringify(j, null, 1);
  if (JSON.stringify(JSON.parse(old), null, 1) !== old) {
    const by = new Map((j.entries ?? j.runs).filter(e => ids.has(e.id)).map(e => [e.id, e])); let n = 0;
    text = old.split('\n').map(l => { const id = l.match(/"id": ?"([^"]+)"/)?.[1]; if (!by.has(id)) return l; const body = l.replace(/^\s*/, ''), comma = /,\s*$/.test(body) ? ',' : ''; JSON.parse(body.replace(/,\s*$/, '')); n++; return JSON.stringify(by.get(id)) + comma; }).join('\n');
    if (n !== ids.size) throw Error(`${name}: ${n} lines for ${ids.size} runs`);
  }
  JSON.parse(text); writeFileSync(resolve(dir, name + '.json'), text); console.log(`${name}: ${ids.size} runs moved`);
}
