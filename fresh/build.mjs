// Builds the ship package: parts -> geometry -> soft light.
//
//   node fresh/build.mjs --ship     the whole ship into public/fresh: the lead only
//   node fresh/build.mjs --out fresh-<role> [--rays 96] [--no-light] [--keep-light] [--only smoking,lounge]
//                        [--without flooring] [--taken] [--systems]
//
// `--near` names the place you will look at: a view (first-b58), a room
// (cabin-a-23) or a box x0,y0,z0,x1,y1,z1; several with a semicolon between.
// Only there is the light worked out in full; the rest gets a rough one, right
// in brightness but grainy. Always give it in a draft: the card is shared.
//
// A draft gets its light with the rest of the ship standing round it, as the last
// whole build or `node fresh/around.mjs` kept her (around.mjs says why). `--alone`
// leaves her out: then open sky stands behind every wall of the draft.
//
// `--without` leaves a trade out, so that the rooms show their own surfaces
// again. `--taken` lists what each trade has taken over. `--systems` writes
// only fresh/out/systems/<pack>.json and says what is wrong with the systems.
//
// `--only` builds the named modules by themselves. `--out` names a folder
// under public/, so that one room can be worked on beside the whole ship:
// open fresh.html?pack=<folder> to see it.
import {copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join, dirname} from 'node:path';
import {Ship, MATERIALS} from './ship/core.mjs';
import {lacking} from './ship/props.mjs';
import {check} from './ship/rules.mjs';
import {stuart} from './ship/readings.mjs';
import {DAYLIGHT} from './ship/daylight.mjs';
import {assemble, MODULES} from './ship/modules.mjs';
import {age, around, besides, gather, save as keepAround, show, single, uncover, wholeRooms} from './around.mjs';
import {LEAVES, PARTS, wordOf} from './app/bits.ts';
import {resolve} from './ship/systems.mjs';
import {LISTS, listOf} from './ship/networks.mjs';
import {half, tuck} from './ship/sheets.mjs';
import {eyeFor, shaftOf} from './eyes.mjs';
import {doorsOf, endsOf, FAR, layOut, mend, read as readLight} from './ends.mjs';
import {askedOn, onItsMetal, overOpen, putSides, shell, shutDoor, sidesOf, stopsLight} from './stood.mjs';
import {packTextures} from './pack.mjs';
import {narrow} from './narrow.mjs';
import {PASS, WIRE, wayOf, wires, wireByte} from './passes.mjs';
import {roomOf, rooms as planRooms, plan, deckZ} from './ship/plan.mjs';
import {doorWays} from './ship/door-ways.mjs';
import {marks, stoodIn} from './within.mjs';
import {createHash} from 'node:crypto';
import {Kept, nameOf, pieces, spotOf} from './kept.mjs';
import {POSES, alone, askedRound, gathered, inSight, meanUp, posed, running, turns} from './turned.mjs';
import {through} from './panes.mjs';
import {atSkin, closed, untraced} from './closed.mjs';
import {write} from './write.mjs';
import {evenGlass} from './even.mjs';
import {crossings, cut} from './cut.mjs';
import {lampTable, lookRound} from './lamps.mjs';

const here = dirname(fileURLToPath(import.meta.url));
// Nothing is written before the options are understood. `node fresh/build.mjs
// --help` once began a whole ship and spoiled the pack the owner looks at.
const OPTIONS = {rays: 1, only: 1, near: 1, without: 1, out: 1, 'no-light': 0, 'keep-light': 0, taken: 0, systems: 0, sizes: 0, plans: 0, ship: 0, alone: 0};
for (let i = 2; i < process.argv.length; i++) {
  const name = process.argv[i].slice(2), needs = OPTIONS[name], next = process.argv[i + 1];
  if (!process.argv[i].startsWith('--') || needs === undefined) { console.error(`${process.argv[i]} is not an option. There are: ${Object.keys(OPTIONS).map(o => '--' + o).join(' ')}. They are explained at the top of fresh/build.mjs. Nothing was built.`); process.exit(2); }
  if (needs) { if (!next || next.startsWith('--')) { console.error(`--${name} needs a value. Nothing was built.`); process.exit(2); } i++; }
}
if (!process.argv.includes('--ship') && !process.argv.includes('--systems') && (!process.argv.includes('--out') || process.argv[process.argv.indexOf('--out') + 1] === 'fresh')) {
  console.error('public/fresh is the ship the owner looks at, and only the lead builds it: node fresh/build.mjs --ship. For a draft, name a folder: --out fresh-<role>. Nothing was built.'); process.exit(2);
}
const arg =(k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const out = join(here, '../public', arg('out', 'fresh')), bakeDir = join(out, 'bake');
const mark = join(out, 'unfinished.txt');   // taken away in the last line; shots.mjs refuses a folder that has it
if (!process.argv.includes('--systems')) { mkdirSync(bakeDir, {recursive: true}); writeFileSync(mark, `${process.pid}\nbegun ${new Date().toTimeString().slice(0, 5)}, ${process.argv.slice(2).join(' ')}`); }
// Many builders share this computer. A build of the whole ship takes about 9 GB,
// so there is one at a time; of single modules, six. The bench and the line-up have
// lanes of their own, 'small' and 'light-small', so that no chair waits for a ship: they
// load this file with a place of their own already in hand.
if (/[\\/]build\.mjs$/.test(process.argv[1] ?? '')) {
  const {place} = await import('./shots.mjs'), part = process.argv.includes('--only');
  await place(part ? 'bake' : 'whole', part ? 6 : 1, t => console.log(`${t}. Somebody else is building; this one starts by itself. Do not stop it or start a second.`));
}
// Seconds of work; those spent in a queue (place() counts them) are named apart.
let began = Date.now(), queued = globalThis.freshClock?.wait ?? 0;
const lap = t => { const q = globalThis.freshClock?.wait ?? 0, w = q - queued; console.log(`${t} ${Math.max(0, (Date.now() - began) / 1000 - w).toFixed(1)}s${w >= 1 ? `, and ${w.toFixed(1)}s waiting for others` : ''}`); began = Date.now(); queued = q; };
const only = arg('only')?.split(','), without = arg('without')?.split(',') ?? [];

const ship = new Ship(), done = [], stop = lines => { console.error(lines.slice(0, 40).join('\n')); console.error(lines.length + ' faults'); process.exit(1); };
const {views, probes, loaded, warnings} = await assemble(ship, {only, without, each: process.argv.includes('--sizes') || !only ? name => { done.push({name, parts: ship.parts.length, ports: ship.ports.length}); if (process.argv.includes('--sizes')) console.log(name, ship.parts.length, 'parts', Math.round(ship.pos.length / 3), 'vertices', ship.placed.length, 'placed'); } : undefined}).catch(e => stop([e.stack]));
for (const w of warnings) console.warn('Warning: ' + w);
// What the trades took over. Lamps and doors go with the drawing they were in.
const lost = {}; for (const t of ship.taken) { const l = lost[t.by] ??= {n: new Set(), lamps: 0, leaves: 0}; l.n.add(t.id); l.lamps += t.lamps.length; l.leaves += t.leaves; }
for (const [by, l] of Object.entries(lost)) console.log(`${by} takes ${l.n.size} surfaces${l.lamps ? `, and with them ${l.lamps} lamps` : ''}${l.leaves ? `, ${l.leaves} door leaves` : ''}`);
if (process.argv.includes('--taken')) for (const t of ship.taken) console.log(' ', t.by, t.id, t.lamps.length, 'lamps');
// Objects with makers of their own (ship/props.mjs), and the stand-ins that
// are still in the ship. A broken object stops nobody, but is not kept quiet.
const objects = ship.props.report();
if (objects.made.length || objects.stands.length || objects.broken.length) {
  const dir = join(here, 'out/props'); mkdirSync(dir, {recursive: true}); writeFileSync(join(dir, arg('out', 'fresh') + '.json'), JSON.stringify(objects, null, 1));
  console.log(`Objects: ${objects.made.length} made, set down ${objects.made.reduce((n, o) => n + o.places, 0)} times; ${objects.stands.length} still stand-ins, in ${objects.stands.reduce((n, o) => n + o.places, 0)} places`);
  for (const o of objects.stands) console.log(`  STAND-IN ${o.name} x ${o.places}${o.why === 'broken' ? ', BROKEN' : ''}${o.listed ? '' : ', NOT IN crew/props/list.json'}, first in ${o.in[0]}`);
  for (const w of objects.warnings) console.warn('Warning: ' + w);
  for (const o of objects.broken) console.error(`\n!!! BROKEN OBJECT ${o.name} (ship/props/${o.name}.mjs)\n${o.error}\n`);
}

// The systems go beside the pack, never into it: the page does not load them. What a trade ties
// may start from a thing of the lists (a sign from its lamp box), so the lists are read with it.
// A fault in the lists is said and stops nobody: tests/fresh-networks and fresh-whole-systems hold them.
const own = new Set(ship.tied.keys()), lists = new Map();
if (own.size && !only) for (const n of LISTS) for (const e of listOf(n).values()) if (!own.has(e.id) && !lists.has(e.id)) lists.set(e.id, e);
const systems = resolve([...ship.ties, ...lists.values()], {parts: new Set(ship.byId.keys()), lamps: ship.lamps, wired: ship.wired});
if (ship.ties.length || process.argv.includes('--systems')) {
  const dir = join(here, 'out/systems'); mkdirSync(dir, {recursive: true});
  writeFileSync(join(dir, arg('out', 'fresh') + '.json'), JSON.stringify({format: 1, pack: arg('out', 'fresh'), modules: loaded, whole: !only && !without.length, entries: systems.entries}));
}
// A module built by itself may be fed by one that is not there.
const loose = only || without.length ? systems.faults.filter(f => /which does not exist|is reached by no source|meets nothing|not drawn/.test(f)) : [];
if (loose.length) console.warn(`${loose.length} links lead out of these modules, the first: ${loose[0]}`);
const listed = systems.faults.filter(f => !loose.includes(f) && !own.has(f.split(': ')[0]));
if (listed.length) console.warn(`${listed.length} faults in the lists of the systems:\n  ${listed.slice(0, 20).join('\n  ')}`);
// `course: 'owed'`: what feeds the thing is named, but nobody has laid the run. Said at every build.
const owed = new Set(ship.ties.filter(t => t.course === 'owed').map(t => t.id)), unlaid = systems.faults.filter(f => owed.has(f.split(': ')[0]) && /is no joint|is reached by no source/.test(f));
if (owed.size) console.warn(`OWED: ${owed.size} runs are named and not laid, the first: ${[...owed][0]}`);
const bad = systems.faults.filter(f => !loose.includes(f) && !listed.includes(f) && !unlaid.includes(f));
if (process.argv.includes('--systems')) {
  for (const f of bad) console.log(f);
  lap(`${systems.entries.length} things and runs of the systems, ${bad.length} faults:`);
  process.exit(bad.length ? 1 : 0);
}
tuck(ship);
const faults = [...bad, ...check(ship)];
if (ship.kinds) faults.push(...check(ship.kinds));
if (faults.length) stop(faults);
lap(`${ship.parts.length} parts, ${(ship.pos.length / 3e6).toFixed(2)}M vertices, ${(ship.idx.length / 3e6).toFixed(2)}M triangles, ${ship.placed.length} placed, ${ship.lamps.length} lamps, ${ship.ports.length} side lights:`);
// The whole ship, kept for the light of the drafts. A fault there must not stop her.
if (!only && !without.length && !process.argv.includes('--keep-light')) { try { keepAround(gather(ship, done, await besides(ship, done, MODULES, Object.keys(MATERIALS)))); lap('kept for drafts'); } catch (e) { console.warn(`Warning: the ship was not kept for the drafts: ${e.message}`); } }
// The boxes of --near. A view takes what lies before it as far as its target and a
// little beyond, at most 14 m; a room its own box.
const near = arg('near')?.split(';').map(t => {
  const v = views[t], m = v ? null : planRooms.some(r => r.id === t) ? roomOf(t) : null, own = t.split(',').map(Number);
  if (v) { const f = v.forward ?? v.target.map((c, k) => c - v.eye[k]), l = Math.hypot(...f), far = Math.min(14, (v.forward ? 9 : l) + 3), end = v.eye.map((c, k) => c + f[k] / l * far), wide = Math.max(3, far * .5); return [...v.eye.map((c, k) => Math.min(c, end[k]) - wide), ...v.eye.map((c, k) => Math.max(c, end[k]) + wide)]; }
  if (m) return [m.box[0] - .6, m.box[1] - .6, m.z - .4, m.box[2] + .6, m.box[3] + .6, m.z + m.height + .4];
  // Half a metre more: a box set by eye that ended .15 above the floor left the floor grainy, with white patches.
  if (own.length === 6 && own.every(Number.isFinite)) return own.map((c, k) => k < 3 ? c - .5 : c + .5);
  console.error(`--near: ${t} is no view, no room and no box.`); process.exit(2);
});
if (near) wholeRooms(near, Object.values(probes));
// The rest of the ship round a draft (around.mjs): some of it joins the ship here,
// the remainder goes to the baker alone. Not for the bench and its like (bench.mjs,
// crew/lineup.mjs, relief.mjs, store.mjs): they lend the build a module of their own, and a thing stands there by itself.
const rest = (() => {
  if (!only || process.argv.includes('--alone') || process.argv.includes('--no-light') || only.some(m => /^(bench|lineup|relief|store)$/.test(m))) return null;
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of ship.parts) if (p.to > p.from) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p.lo[k]); hi[k] = Math.max(hi[k], p.hi[k]); }
  const kept = around(near ?? [[...lo, ...hi]], [...only, ...without]);
  if (!kept) { console.warn('Warning: no whole ship is kept, so open sky stands behind the walls of this draft and its light is wrong. node fresh/around.mjs keeps one (4 minutes).'); return null; }
  // Rooms of the plan that a module left out draws in the whole ship: `cabins` draws them plain here.
  // The kept ship may be older than the plan: a room renamed since stopped every draft.
  const now = new Set(planRooms.map(r => r.id)), gone = kept.head.rooms.filter(([id]) => !now.has(id)).map(([id]) => id); if (gone.length) console.warn(`Warning: the ship as kept has rooms that the plan no longer knows: ${gone.join(', ')}. Passed over; node fresh/around.mjs keeps her anew.`);
  const plain = only.includes('cabins') ? kept.head.rooms.filter(([id, m]) => !only.includes(m) && now.has(id)).map(([id, m]) => { const r = roomOf(id); return {by: kept.head.modules.indexOf(m), lo: [r.box[0], r.box[1], r.z - .1], hi: [r.box[2], r.box[3], r.z + r.height + .1]}; }) : [];
  const bare = uncover(kept, ship, plain), names = Object.keys(MATERIALS), to = kept.head.materials.map(m => names.indexOf(m)), white = names.indexOf('white');
  kept.mats = kept.mats.map(m => to[m] < 0 ? white : to[m]); kept.lamps = single(kept.lamps, ship.lamps); kept.ports = single(kept.ports, ship.ports);
  // Without --near a draft may run the length of the ship, and most of her would be shown.
  if (!near && kept.fine.reduce((n, v) => n + (v === 2), 0) > 1.5e6) { kept.fine = kept.fine.map(v => Math.min(v, 1)); console.warn('Warning: without --near the rest of the ship only gives shade here and is not shown: sky stands in open doorways, and polish mirrors it.'); }
  const r = show(kept, ship); lap(`round it stands the rest of the ship as kept ${age(kept.head)} ago: ${(r.shown / 1e6).toFixed(2)}M triangles shown, ${(r.idx.length / 3e6).toFixed(2)}M only for the light, ${r.lamps.length} lamps, ${r.ports.length} side lights${bare ? `; ${bare} triangles over surfaces shown bare here taken off` : ''}:`);
  return r;
})();

const STRIDE = 32, list = Object.values(MATERIALS), glass = new Uint8Array(list.map(wayOf)); // how the page draws each: passes.mjs
const outdoors = p => /^(front|out)/.test(p.region);

// Vertices of one drawing, in the layout the graphics card reads.
function vertices(s, dv, from = 0, move = null, indoors = null, wire = null) {
  const nv = s.pos.length / 3, thin = narrow(s);
  const P = s.pos, N = s.nrm, U = s.uv, M = s.vmat, VP = s.vpart, VL = s.vleaf;
  const f32 = new Float32Array(dv.buffer, dv.byteOffset, dv.byteLength >> 2);
  const i8 = new Int8Array(dv.buffer, dv.byteOffset, dv.byteLength);
  const u32 = new Uint32Array(dv.buffer, dv.byteOffset, dv.byteLength >> 2);
  for (let i = 0; i < nv; i++) {
    const fi = (from + i) * 8, bi = (from + i) * 32, p3 = i * 3, u2 = i * 2;
    if (move) {
      const m = move(i);
      f32[fi] = P[p3] + m[0]; f32[fi + 1] = P[p3 + 1] + m[1]; f32[fi + 2] = P[p3 + 2] + m[2];
    } else {
      f32[fi] = P[p3]; f32[fi + 1] = P[p3 + 1]; f32[fi + 2] = P[p3 + 2];
    }
    const nx = N[p3], ny = N[p3 + 1], nz = N[p3 + 2];
    i8[bi + 12] = Math.round((nx < -1 ? -1 : nx > 1 ? 1 : nx) * 127);
    i8[bi + 13] = Math.round((ny < -1 ? -1 : ny > 1 ? 1 : ny) * 127);
    i8[bi + 14] = Math.round((nz < -1 ? -1 : nz > 1 ? 1 : nz) * 127);
    i8[bi + 15] = wire && wire[i] ? wireByte(wire[i]) : thin[i];
    f32[fi + 4] = U[u2]; f32[fi + 5] = U[u2 + 1];
    u32[fi + 6] = M[i];
    // Part, door leaf (0: none) and indoors: app/bits.ts.
    u32[fi + 7] = wordOf(VP[i], VL[i], indoors ? !!indoors(VP[i], i) : false);
  }
}

// Sort triangles into boxes of the ship, so that only those near the eye or
// in front of it need drawing. Clear glass comes last, over everything else.
const nv = ship.pos.length / 3, nt = ship.idx.length / 3, isOut = ship.parts.map(outdoors), within = marks(ship, isOut); // turns some triangles, so before all that reads them
if (within.torn) console.log(`${within.torn} triangles share all their points with neighbours on the other side of a wall`);
// Under the open sky round tubes thinner than a pixel break into dashes, so
// those that do not move are drawn as wires (#1546).
const shipWire = wires(ship, i => isOut[ship.vpart[i]] && !ship.vleaf[i]), wayAt = (s, r, t) => { const w = glass[s.vmat[s.idx[t]]]; return !w && r[s.idx[t]] && r[s.idx[t + 1]] && r[s.idx[t + 2]] ? WIRE : w; };
const keyOf = new Float64Array(nt), order = new Uint32Array(nt), keys = new Map();
const BYDAY = 50, chunkKey = (outside, x, z) => outside ? Math.max(0, Math.floor((x + 10) / 30)) : 100 + Math.floor((x + 10) / 12) * 20 + Math.max(0, Math.floor((z - 1) / 2.9));
{
  const P = ship.pos, I = ship.idx, VP = ship.vpart, parts = ship.parts;
  for (let t = 0; t < nt; t++) {
    const t3 = t * 3, v0 = I[t3], a = v0 * 3, b = I[t3 + 1] * 3, c = I[t3 + 2] * 3, vp = VP[v0];
    const outside = isOut[vp];
    // What is taken in at sunset, flags, keeps groups of its own: the page leaves them out at night.
    const k = wayAt(ship, shipWire, t3) * 1e6 + (parts[vp].region === 'out-by-day' ? BYDAY : 0) + chunkKey(outside, (P[a] + P[b] + P[c]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3);
    keyOf[t] = k;
    keys.set(k, (keys.get(k) ?? 0) + 1);
  }
  // Linear-time stable counting sort (replaces O(N log N) JS comparator sort on 25M triangles).
  const uniq = [...keys.keys()].sort((a, b) => a - b);
  const offsets = new Map();
  let acc = 0;
  for (const k of uniq) { offsets.set(k, acc); acc += keys.get(k); }
  const offArr = new Uint32Array(uniq.length), kToB = new Map();
  for (let b = 0; b < uniq.length; b++) { offArr[b] = offsets.get(uniq[b]); kToB.set(uniq[b], b); }
  for (let t = 0; t < nt; t++) order[offArr[kToB.get(keyOf[t])]++] = t;
}
const groups = [], indices = new Uint32Array(nt * 3);
for (let i = 0, g = null, last = -1; i < nt; i++) {
  const t = order[i], k = keyOf[t];
  if (k !== last) { g = {out: k % 1e6 < 100, ...(k % 1e6 >= BYDAY && k % 1e6 < 100 ? {byDay: true} : {}), ...PASS[Math.floor(k / 1e6)], from: i * 3, count: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9]}; groups.push(g); last = k; }
  for (let j = 0; j < 3; j++) {
    const v = indices[i * 3 + j] = ship.idx[t * 3 + j];
    for (let q = 0; q < 3; q++) { const w = ship.pos[v * 3 + q]; if (w < g.lo[q]) g.lo[q] = w; if (w > g.hi[q]) g.hi[q] = w; }
  }
  g.count += 3;
}
void keys;

// Things that repeat. Each is lit once by itself, for the shade in its own
// folds, and each one set down also samples the light where it stands.
const kinds = ship.kinds, kv = kinds ? kinds.pos.length / 3 : 0, kidx = [], kindList = {};
const open = new Set(ship.placed.filter(i => isOut[i.part]).map(i => i.kind)); // what stands outside, and its other forms
if (kinds) for (const p of kinds.parts) if (open.has(p.kind)) for (const f of Object.values(p.forms ?? {})) open.add(f.kind);
const kindWire = kinds && open.size ? wires(kinds, i => !kinds.vleaf[i] && open.has(kinds.parts[kinds.vpart[i]].kind)) : [];
if (kinds) for (const p of kinds.parts.slice(1)) {
  const k = kindList[p.kind] = {part: p.index, lo: p.lo, hi: p.hi, ranges: [], ...(p.forms && {forms: p.forms}), ...(p.sweep && {sweep: p.sweep})}; // sweep: the room a machine needs on all its ways
  for (const see of PASS.keys()) {
    const from = kidx.length;
    for (let i = p.from; i < p.to; i += 3) if (wayAt(kinds, kindWire, i) === see) kidx.push(kinds.idx[i], kinds.idx[i + 1], kinds.idx[i + 2]);
    if (kidx.length > from) k.ranges.push({...PASS[see], from, count: kidx.length - from});
  }
}
const names = Object.keys(kindList), placed = ship.placed.map(i => ({...i, k: names.indexOf(i.kind), outside: isOut[i.part]}));
for (const i of placed) i.key = chunkKey(i.outside, i.p[0], i.p[2] + .4) * (names.length > 1000 ? 1e5 : 1000) + i.k;
placed.sort((a, b) => a.key - b.key);
const stands = [];
placed.forEach((i, n) => {
  let g = stands.at(-1);
  if (!g || g.key !== i.key) stands.push(g = {key: i.key, kind: i.kind, out: i.outside, first: n, count: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9]});
  const k = kindList[i.kind].sweep ?? kindList[i.kind], r = Math.hypot(Math.max(-k.lo[0], k.hi[0]) * i.scale[0], Math.max(-k.lo[1], k.hi[1]) * i.scale[1]);
  g.count++;
  [i.p[0] - r, i.p[1] - r, i.p[2] + k.lo[2] * i.scale[2]].forEach((v, q) => { g.lo[q] = Math.min(g.lo[q], v); });
  [i.p[0] + r, i.p[1] + r, i.p[2] + k.hi[2] * i.scale[2]].forEach((v, q) => { g.hi[q] = Math.max(g.hi[q], v); });
});

for (const s of [ship, kinds]) if (s && (s.parts.length >= PARTS || s.leaves.length >= LEAVES)) throw Error(`Too many parts (${s.parts.length} of ${PARTS}) or doors (${s.leaves.length} of ${LEAVES}) for the bits set aside for them`);
// `--keep-light` leaves the baked light as it is. Only for changes that move
// nothing: every point is compared with the last build before it is replaced.
const keep = process.argv.includes('--keep-light');
function save(name, b, points) {
  if (keep) {
    const old = readFileSync(join(out, name)); let same = old.length === b.length;
    for (let i = 0; same && i < points * STRIDE; i += STRIDE) same = b.compare(old, i, i + 28, i, i + 28) === 0;
    if (!same || b.compare(old, points * STRIDE, old.length, points * STRIDE, b.length)) { console.error(`${name} has changed shape, so its light must be baked again. Nothing was replaced.`); process.exit(1); }
  }
  writeFileSync(join(out, name), b);
}
const shipped = Buffer.alloc(nv * STRIDE + indices.byteLength), dv = new DataView(shipped.buffer, shipped.byteOffset, shipped.length);
vertices(ship, dv, 0, undefined, (p, i) => within.marks[i], shipWire);
Buffer.from(indices.buffer).copy(shipped, nv * STRIDE);
// Surfaces that go through a wall are parted there once the light is known (cut.mjs). The cuts
// are written down, so that `--keep-light` can make the same ones again.
const cutsAt = join(out, 'cuts.json'), whole = r => Buffer.concat([r.points, Buffer.from(r.I.buffer)]), parted = (cuts, light) => cut({points: shipped.subarray(0, nv * STRIDE), light, I: indices, groups}, cuts);
let again = null; if (keep && existsSync(cutsAt)) { const cuts = JSON.parse(readFileSync(cutsAt, 'utf8')); if (cuts.length) again = parted(cuts, readFileSync(join(out, 'light.bin')).subarray(0, nv * 8)); }
again ? save('geometry.bin', whole(again), again.vertices) : save('geometry.bin', shipped, nv);
let kindsRaw;
if (kinds) {
  const b = kindsRaw = Buffer.alloc(kv * STRIDE + kidx.length * 4), d = new DataView(b.buffer, b.byteOffset, b.length);
  vertices(kinds, d, 0, undefined, undefined, kindWire);
  Buffer.from(Uint32Array.from(kidx).buffer).copy(b, kv * STRIDE);
  save('kinds.bin', b, kv);
}

const tex = join(here, '../public/fresh/tex'), means = JSON.parse(readFileSync(join(tex, 'means.json'), 'utf8'));
const n = v => v.map(t => +t.toFixed(5)).join(' '), D = DAYLIGHT;
const matLines = list.map(m => `mat ${n(m.tint.map((t, i) => Math.min(.92, t * (means[m.tex]?.[i] ?? 1))))} ${n(m.pass ?? (m.kind === 'lamp' ? [1, 1, 1] : [0, 0, 0]))} ${['glass', 'lead', 'lamp', 'cut', 'bead', 'blown'].includes(m.kind) || m.pass ? 1 : 0} ${m.spread ? 1 : 0}`); // spread: frosted glass, which scatters what falls on it
const sky = [`sun ${n(D.sun)} ${n(D.sunColor)}`, `sky ${n(D.zenith)} ${n(D.horizon)} ${n(D.sea)}`];
// Only surfaces that are used need to exist and to be loaded.
const usedMats = new Set(); for (const s of [ship, kinds]) if (s) for (const m of s.vmat) usedMats.add(m);
const usedTex = [...new Set([...usedMats].map(m => list[m].tex))];
// The shared masks of wear come first: the page reads them from layer 0.
if ([...usedMats].some(m => list[m].wear)) { const i = usedTex.indexOf('storeWear'); if (i >= 0) usedTex.splice(i, 1); usedTex.unshift('storeWear'); }
for (const t of usedTex) { const no = lacking(t, means); if (no) throw Error(no); }

const manifest = {
  vertices: again?.vertices ?? nv, indices: again?.I.length ?? indices.length, stride: STRIDE, groups: again?.groups ?? groups, textures: usedTex,
  materials: Object.entries(MATERIALS).map(([name, m]) => ({name, ...m})),
  parts: ship.parts.map(({from, to, lo, hi, ...p}) => p),
  kinds: {vertices: kv, indices: kidx.length, list: kindList, parts: kinds?.parts.map(({from, to, lo, hi, ...p}) => p) ?? []},
  // Moving leaves of doors, in the order of the numbers the points carry.
  leaves: [ship, kinds].map(s => (s?.leaves ?? []).map(l => ({a: l.a.map(v => +v.toFixed(4)), b: l.b.map(v => +v.toFixed(4)), hung: l.hung, part: l.part}))),
  ways: doorWays().map(w => [...w.at, ...w.to]), // the side each door of the plan opens to (app/doors.ts)
  ladders: ship.ladders,
  worked: placed.flatMap((i, n) => i.night ? [[n, i.night]] : []), // what is done to machines that night
  stands, placed: placed.length, ends: !keep || existsSync(join(out, 'ends.bin')), lamps: ship.lamps, daylight: D, stuart, views, probes,
  // Half-width at the water every 5 m from x = -10, where the hull is drawn.
  // Height of the open deck every 2 m from x = -10: below it one is aboard.
  weather: Array.from({length: 136}, (_, i) => { const x = i * 2 - 10; return +(x > 39.8 && x < 203 ? 27.9 : deckZ(x > 23 && x < 39.8 || x > 203 && x < 220.8 ? 'C' : 'B', x) - .1).toFixed(2); }),
  waterline: ship.parts.some(p => p.id === 'hull/bottom') ? Array.from({length: 56}, (_, i) => +half(i * 5 - 10, 10.35).toFixed(3)) : [0, 0],
  ...(ship.shut?.length && {shut: ship.shut}), // holds and stores, whose goods are drawn only for an eye that can see in (app/forms.ts)
  // For the deck plan, the search box and the mood of every place.
  // Drafts carry them too since 23 December: without them the page gave a
  // stokehold the mood of a cold hold, and drafts were judged wrongly (#2050).
  ...(arg('only') === 'bench' ? {} : {
    rooms: planRooms.map(r => { const m = roomOf(r.id), z = m.z, c = m.mid, w = eyeFor(r.id), q = p => p.map(v => +v.toFixed(2)); return {eye: q(w.eye), target: q(w.target), ...(shaftOf(r.id, w.eye) ? {shaft: true} : {}), id: r.id, d: r.d, name: r.name, purpose: r.purpose ?? '', ring: m.ring, at: [c[0], c[1], z], lo: [m.box[0], m.box[1], z], hi: [m.box[2], m.box[3], z + m.height]}; }),
    plans: Object.fromEntries(Object.entries(plan.strips).map(([d, list]) => [d, [...list.flatMap(t => t.at.map(p => [p[0], p[1]])), ...[...list].reverse().flatMap(t => [...t.at].reverse().map(p => [p[0], -p[1]]))]])),
  }),
};
writeFileSync(join(out, 'ship.json'), JSON.stringify(manifest));
lap('written');
if (keep) { rmSync(mark, {force: true}); process.exit(0); }
// Only sheets that changed. Without them the page falls back to the PNGs, so a
// failure here, such as a sheet another maker is drawing, must not stop a build.
try { packTextures(...usedTex); } catch (e) { console.warn(`Surfaces were not packed: ${e.message}`); }
lap('surfaces packed');

const exe = join(here, 'bake/target/release/fresh-bake' + (process.platform === 'win32' ? '.exe' : ''));
// The graphics card does the same work in a tenth of the time (bake-gpu). It has
// time to spare, so it follows four times the rays. FRESH_LIGHT=processor goes
// back to the old way, which is also taken where no card can follow rays.
const cardExe = join(here, 'bake-gpu/target/release/fresh-bake-gpu' + (process.platform === 'win32' ? '.exe' : ''));
// `also`: what else needs the card, done before its place in the queue is given up.
async function bake(rays, all = false, also) {
  if (near && !all) process.env.BAKE_NEAR = near.flat().join(' '); else delete process.env.BAKE_NEAR;
  if (process.env.FRESH_LIGHT !== 'processor' && existsSync(cardExe)) {
    const asked = Date.now(), {place: line, watched, QUIET} = await import('./shots.mjs'), mine = () => line('card', 2, t => console.log(`${t}. Two others have the graphics card; it takes about a minute each.`)); let cardDone = await mine(); const had = Date.now();
    const r = await watched(cardExe, [bakeDir, String(rays * 4)], {ms: near ? QUIET : QUIET * 4, again: async () => { cardDone(); cardDone = await mine(); }}); if (r.status === 0) also?.(); cardDone();
    console.log(`card: waited ${((had - asked) / 1000).toFixed(1)}s, worked ${((Date.now() - had) / 1000).toFixed(1)}s`);
    if (r.status === 0) return readFileSync(join(bakeDir, 'light.bin'));
    console.warn('The graphics card did not do it. The processor takes over; that is slow but gives the same light.');
  }
  // The light takes every core there is, so more than two at once only wait for each other.
  const {place: line, watched} = await import('./shots.mjs'), mine = () => line(...(arg('only') === 'bench' ? ['light-small', 2] : ['light', 2]), t => console.log(`${t}. Two others are at their light; this one goes on by itself.`)); let lightDone = await mine();
  const r = await watched(exe, [bakeDir, String(rays)], {low: true, again: async () => { lightDone(); lightDone = await mine(); }}); lightDone();
  if (r.status !== 0) { console.error('The light baker failed. Build it with: npm run fresh:setup'); process.exit(1); }
  return readFileSync(join(bakeDir, 'light.bin'));
}
const lit = !process.argv.includes('--no-light');
const grey = count => { const b = Buffer.alloc(count * 8); for (let i = 0; i < count * 8; i += 4) { b[i] = b[i + 1] = b[i + 2] = 110; b[i + 3] = 128; } return b; };

// The things that repeat, stood well apart under an even sky.
if (kinds) {
  let light;
  if (lit) {
    const parts = kinds.parts.length, room = Object.keys(MATERIALS).indexOf('room'), kept = new Kept(join(here, 'out/light-kept'));
    const program = process.env.FRESH_LIGHT !== 'processor' && existsSync(cardExe) ? cardExe : exe, knobs = Object.entries(process.env).filter(([k]) => /^BAKE_(?!NEAR|TELL)/.test(k)).sort().join();
    const baker = [createHash('sha256').update(readFileSync(program)).digest('hex'), 128, knobs, matLines[room], 'even 1'].join(), all = pieces(kinds), floorOf = i => { const {lo, sweep} = kinds.parts[i], z = running(kinds.parts[i]) ? sweep.lo[2] : lo[2]; return (Number.isFinite(z) ? z : 0) - .004; };
    // One light for a thing that stands still, and one for each of several places in a turn
    // for a machine that runs without end: its corners get the mean (turned.mjs).
    const asks = all.map((p, i) => { if (!p.to) return []; const b = `${baker} ${floorOf(i).toFixed(4)}`; return turns(kinds.parts[i]) ? Array.from({length: POSES}, (_, k) => ({i, k, name: nameOf(...alone(kinds, p, posed(kinds, p, k)), matLines, b)})) : [{i, name: nameOf(kinds, p, matLines, b)}]; });
    light = Buffer.alloc(kv * 8);
    const fill = () => {
      const missing = new Map(), had = new Map(), find = a => { if (!had.has(a.name)) { had.set(a.name, kept.get(a.name)); if (!had.get(a.name)) missing.set(a.name, a); } return had.get(a.name); };
      asks.forEach((list, i) => { const l = list.map(find); if (l.length && l.every(Boolean)) (l.length > 1 ? gathered(kinds, all[i], l) : l[0]).copy(light, all[i].from * 8); }); return missing;
    };
    let missing = fill();
    if (missing.size) {
      // One at a time: the next one finds most of what it wants already done.
      const {place: line} = await import('./shots.mjs'), done = await line('kinds', 1, t => console.log(`${t}. Another build is lighting the objects; this one will use what it makes.`)); missing = fill();
      const list = [...missing.values()], count = list.reduce((n, {i}) => n + all[i].to - all[i].from, 0), tri = list.reduce((n, {i}) => n + all[i].idx.length, 0);
      if (list.length) {
        const b = Buffer.alloc((count + list.length * 4) * STRIDE + (tri + list.length * 6) * 4), d = new DataView(b.buffer, b.byteOffset, b.length); let v = 0, t = (count + list.length * 4) * STRIDE;
        list.forEach(({i, k: turn}, j) => {
          const {from, to, idx} = all[i], o = spotOf(j, list.length), f = count + j * 4, now = turn === undefined ? null : posed(kinds, all[i], turn);
          kindsRaw.copy(b, v * STRIDE, from * STRIDE, to * STRIDE);
          for (let q = from; q < to; q++) for (let k = 0; k < 3; k++) { const at = (v + q - from) * STRIDE; d.setFloat32(at + k * 4, (now ? now.pos[(q - from) * 3 + k] : kinds.pos[q * 3 + k]) + o[k], true); if (now) d.setInt8(at + 12 + k, Math.round(Math.max(-1, Math.min(1, now.nrm[(q - from) * 3 + k])) * 127)); }
          for (const q of idx) { d.setUint32(t, v + q - from, true); t += 4; }
          [[-3, -3], [3, -3], [3, 3], [-3, 3]].forEach(([x, y], q) => {
            [o[0] + x, o[1] + y, floorOf(i)].forEach((c, k) => d.setFloat32((f + q) * STRIDE + k * 4, c, true)); d.setInt8((f + q) * STRIDE + 14, 127); d.setUint32((f + q) * STRIDE + 24, room, true);
          });
          for (const q of [0, 1, 2, 0, 2, 3]) { d.setUint32(t, f + q, true); t += 4; }
          v += to - from;
        });
        writeFileSync(join(bakeDir, 'geometry.bin'), b);
        writeFileSync(join(bakeDir, 'bake.txt'), [`count ${count + list.length * 4} ${tri + list.length * 6} ${count}`, 'even', ...sky, ...matLines].join('\n'));
        const got = await bake(128, true); v = 0;
        for (const {i, name} of list) { const n = all[i].to - all[i].from; kept.put(name, got.subarray(v * 8, (v + n) * 8)); v += n; }
        if (fill().size) throw Error('Light that was just kept cannot be found again.');
      }
      done(); kept.tidy();
    }
    lap(`objects: ${missing.size} of ${new Set(asks.flat().map(a => a.name)).size} shapes lit anew`);
    // Points buried where two pieces meet would stain the face they belong to.
    const total = new Float64Array(parts), count = new Float64Array(parts), e = o => light[o + 1] * 2 ** (light[o + 3] - 136);
    for (let i = 0; i < kv; i++) { total[kinds.vpart[i]] += e(i * 8); count[kinds.vpart[i]]++; }
    for (let i = 0; i < kv; i++) { const low = total[kinds.vpart[i]] / count[kinds.vpart[i]] * .28; if (e(i * 8) < low) { const x = Math.floor(Math.log2(low)) + 1, m = Math.floor(low * 2 ** (8 - x)); light.fill(m, i * 8, i * 8 + 3); light[i * 8 + 3] = x + 128; light.copy(light, i * 8 + 4, i * 8, i * 8 + 4); } }
    const turning = new Map(all.flatMap((p, i) => p.to && turns(kinds.parts[i]) ? [[i, meanUp(kinds, p)]] : []));
    overOpen(light, kv, i => { const p = kinds.vpart[i], up = turning.get(p); return up ? up[i - all[p].from] : kinds.nrm[i * 3 + 2]; }); // the share of an open face, not of the even sky: stood.mjs
  } else light = grey(kv);
  writeFileSync(join(out, 'kinds-light.bin'), light);
}

// The ship. Six more points round each thing set down read its light, four more
// at the other end of a long one (ends.mjs). Solid ones stand there in their own
// shape and are asked on their own faces (stood.mjs); a plain block of the size of
// a sofa left the sofa's back in the dark (#2174).
const stood = layOut(placed, k => kindList[k]), probesN = stood.points.length, looks = doorsOf(kinds, k => kindList[k]);
const stops = new Map(), blocks = placed.map((i, w) => ({i, w})).filter(({i}) => { if (!stops.has(i.kind)) { const p = kinds.byId.get('kind/' + i.kind); stops.set(i.kind, stopsLight(p, kinds.vmat, kinds.idx, list, shutDoor(p, looks[i.kind]))); } return stops.get(i.kind); }), solids = [];
// A machine that runs without end is asked on its own metal all round a turn (turned.mjs).
const runs = lit ? placed.map((i, w) => ({i, w})).filter(({i}) => !stops.get(i.kind) && running(kinds.byId.get('kind/' + i.kind))) : [];
if (runs.length) {
  const own = readFileSync(join(out, 'kinds-light.bin')), all = pieces(kinds), shapes = {}, light = v => readLight(own, v * 8).reduce((x, y) => x + y, 0) / 3;
  const shapeOf = kind => shapes[kind] ??= {points: [], idx: [], asked: askedRound(kinds, all[kinds.byId.get('kind/' + kind).index], kindList[kind].ranges.flatMap(r => kidx.slice(r.from, r.from + r.count)), light, askedOn)};
  for (const {i, w} of runs) solids.push({i, w, shape: shapeOf(i.kind), ask: true, round: true});
}
// Other machines and large things indoors that stop no light: on their metal as they stand (stood.mjs, onItsMetal).
const metal = new Map(), still = lit ? placed.map((i, w) => ({i, w})).filter(({i}) => {
  if (stops.get(i.kind) || i.outside && !stoodIn(i.kind, i.p) || (looks[i.kind] ?? -1) >= 0) return false;
  if (!metal.has(i.kind)) { const p = kinds.byId.get('kind/' + i.kind); metal.set(i.kind, !running(p) && onItsMetal(p, kinds.vmat, kinds.idx, list)); } return metal.get(i.kind);
}) : [];
if (lit && blocks.length + still.length) {
  const own = readFileSync(join(out, 'kinds-light.bin')), shapes = {}, joined = new Set(stood.pairs.flat().map(q => q < placed.length * 6 ? Math.floor(q / 6) : stood.long[Math.floor((q - placed.length * 6) / 4)].w));
  const bare = {}, metalOf = kind => bare[kind] ??= {points: [], idx: [], asked: shapeOf(kind, 16).asked.map(l => l.map(q => ({...q, own: 1})))}; // it throws no shadow there, so nothing is divided by the own light
  const shapeOf = (kind, many) => shapes[kind] ??= (() => {
    const idx = kindList[kind].ranges.flatMap(r => kidx.slice(r.from, r.from + r.count)), tris = [], at = v => [0, 1, 2].map(k => kinds.pos[v * 3 + k]);
    for (let t = 0; t < idx.length; t += 3) {
      const v = [idx[t], idx[t + 1], idx[t + 2]], [a, b, c] = v.map(at), e = b.map((x, k) => x - a[k]), f = c.map((x, k) => x - a[k]), area = Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) / 2; if (!(area > 1e-9)) continue;
      const m = [0, 1, 2].map(k => v.reduce((s, q) => s + kinds.nrm[q * 3 + k], 0)), l = Math.hypot(...m) || 1;
      tris.push({m: a.map((x, k) => (x + b[k] + c[k]) / 3), n: m.map(x => x / l), a: area, own: v.reduce((s, q) => s + readLight(own, q * 8).reduce((x, y) => x + y, 0) / 9, 0)});
    }
    return {...shell(kinds.pos, kinds.vmat, idx), asked: askedOn(tris, many)};
  })();
  for (const {i, w} of blocks) solids.push({i, w, shape: shapeOf(i.kind), ask: !joined.has(w) && (looks[i.kind] ?? -1) < 0});
  for (const {i, w} of still) if (!joined.has(w)) solids.push({i, w, shape: metalOf(i.kind), ask: true, round: true});
  if (still.length) console.log(`${still.length} machines and large things that stop no light are asked on their own metal`);
}
// Obscured glass is one sheet with one light, that of its weather side. So no
// lamp of a room ever shone through its window: at night the arched windows of
// the gymnasium stood dark on a dark deck. Each of its points is asked for a
// second time, looking into the room; the lamps of both sides go together.
const leads = []; list.forEach((m, k) => { if (m.kind === 'lead') leads.push(k); });
const panes = []; for (let i = 0; i < nv; i++) if (leads.includes(shipped.readUInt32LE(i * STRIDE + 24))) panes.push(i);
const lampOf = o => light[o + 7] ? [0, 1, 2].map(k => light[o + 4 + k] * 2 ** (light[o + 7] - 136)) : [0, 0, 0];
const putLamp = (o, c) => { const m = Math.max(...c); if (m < 1e-30) { light.fill(0, o + 4, o + 8); return; } const x = Math.floor(Math.log2(m)) + 1; c.forEach((v, k) => { light[o + 4 + k] = Math.min(255, Math.round(v * 2 ** (8 - x))); }); light[o + 7] = x + 128; };
let light;
if (lit) {
  const seenN = stood.points.length; let probesN = seenN + panes.length, shellV = 0, shellI = 0;
  for (const s of solids) { s.first = nv + probesN; if (s.ask) probesN += s.shape.asked.flat().length; shellV += s.shape.points.length; shellI += s.shape.idx.length; }
  const restV = rest?.points.length / 3 || 0, restI = rest?.idx.length ?? 0;
  const total = nv + probesN + shellV + restV, ab = new ArrayBuffer(total * STRIDE + indices.byteLength + (shellI + restI) * 4), b = Buffer.from(ab);
  const f32 = new Float32Array(ab), i8 = new Int8Array(ab), u32 = new Uint32Array(ab);
  const S4 = STRIDE >> 2;
  shipped.copy(b, 0, 0, nv * STRIDE);
  for (let j = 0; j < stood.points.length; j++) {
    const [p, e] = stood.points[j], o4 = (nv + j) * S4, ob = (nv + j) * STRIDE + 12;
    f32[o4] = p[0]; f32[o4 + 1] = p[1]; f32[o4 + 2] = p[2];
    i8[ob] = Math.round(e[0] * 127); i8[ob + 1] = Math.round(e[1] * 127); i8[ob + 2] = Math.round(e[2] * 127);
  }
  for (let j = 0; j < panes.length; j++) {
    const i = panes[j], o = (nv + seenN + j) * STRIDE, src = i * STRIDE;
    shipped.copy(b, o, src, src + STRIDE);
    i8[o + 12] = -shipped.readInt8(src + 12); i8[o + 13] = -shipped.readInt8(src + 13); i8[o + 14] = -shipped.readInt8(src + 14);
  }
  u32.set(indices, total * S4);
  let at4 = total * S4 + indices.length, base = nv + probesN;
  for (const {i, shape, ask, first} of solids) {
    const c = Math.cos(i.turn), s = Math.sin(i.turn);
    const px = i.p[0], py = i.p[1], pz = i.p[2], sx = i.scale[0], sy = i.scale[1], sz = i.scale[2];
    if (ask) {
      let j = 0;
      for (const list of shape.asked) {
        for (let k = 0; k < list.length; k++, j++) {
          const q = list[k], qn = q.n;
          const mx = qn[0] / sx, my = qn[1] / sy, mz = qn[2] / sz;
          const invL = 1 / Math.hypot(mx, my, mz);
          const ex = mx * invL, ey = my * invL, ez = mz * invL;
          const qp = q.at ?? q.p;
          const lx = qp[0] * sx + ex * .004, ly = qp[1] * sy + ey * .004, lz = qp[2] * sz + ez * .004;
          const o4 = (first + j) * S4, ob = (first + j) * STRIDE + 12;
          f32[o4] = px + lx * c - ly * s; f32[o4 + 1] = py + lx * s + ly * c; f32[o4 + 2] = pz + lz;
          i8[ob] = Math.round((ex * c - ey * s) * 127); i8[ob + 1] = Math.round((ex * s + ey * c) * 127); i8[ob + 2] = Math.round(ez * 127);
        }
      }
    }
    const pts = shape.points, nPts = pts.length;
    for (let j = 0; j < nPts; j++) {
      const q = pts[j], qp = q.p, lx = qp[0] * sx, ly = qp[1] * sy, lz = qp[2] * sz, o4 = (base + j) * S4;
      f32[o4] = px + lx * c - ly * s; f32[o4 + 1] = py + lx * s + ly * c; f32[o4 + 2] = pz + lz;
      u32[o4 + 6] = q.mat;
    }
    const sidx = shape.idx, nIdx = sidx.length;
    for (let j = 0; j < nIdx; j++) u32[at4++] = base + sidx[j];
    base += nPts;
  }
  // Points of the rest of the ship are never lit, they only stand there.
  for (let j = 0; j < restV; j++) {
    const o4 = (base + j) * S4;
    f32[o4] = rest.points[j * 3]; f32[o4 + 1] = rest.points[j * 3 + 1]; f32[o4 + 2] = rest.points[j * 3 + 2];
    u32[o4 + 6] = rest.mats[j];
  }
  for (let j = 0; j < restI; j++) u32[at4++] = base + rest.idx[j];
  if (solids.length) console.log(`${solids.length} solid things stand in the light as they are: ${shellI / 3} triangles, asked at ${solids.reduce((n, s) => n + (s.ask ? s.shape.asked.flat().length : 0), 0)} places`);
  write(join(bakeDir, 'geometry.bin'), b);
  writeFileSync(join(bakeDir, 'bake.txt'), [`count ${total} ${indices.length + shellI + restI} ${nv + probesN}`, ...sky, ...matLines,
    ...[...ship.lamps, ...rest?.lamps ?? []].map(l => `lamp ${n(l.p)} ${n(l.color.map(c => l.hand ? 0 : c * l.power))} ${l.radius}`), // those of the draft first: the table of lamps counts on it
    ...[...ship.ports, ...rest?.ports ?? []].map(p => `port ${n(p.p)} ${n(p.n)} ${p.radius}`)].join('\n'));
  // Incremental dirty-region GPU bake: reuse unchanged regions from previous build unless --full-light or --near.
  const prevBake = join(out, '.bake-prev');
  if (!near && !process.argv.includes('--full-light') && arg('only') !== 'bench' && existsSync(join(prevBake, 'light.bin'))) {
    process.env.BAKE_REUSE = prevBake;
  } else delete process.env.BAKE_REUSE;
  light = await bake(arg('rays', '96'), false, arg('only') === 'bench' ? null : () => lookRound(bakeDir));
  delete process.env.BAKE_REUSE;
  if (!near && arg('only') !== 'bench') {
    mkdirSync(prevBake, {recursive: true});
    for (const f of ['bake.txt', 'geometry.bin', 'light.bin']) copyFileSync(join(bakeDir, f), join(prevBake, f));
  }
  // The edge of a pane sits in its frame and sees nothing. It takes the light of
  // its neighbours on the sheet, as the baker does for points with triangles.
  const rooms = through(panes, panes.map((_, j) => lampOf((nv + seenN + j) * 8)), indices);
  panes.forEach((i, j) => { const own = lampOf(i * 8), room = rooms[j]; putLamp(i * 8, room.map((v, k) => v + .26 * own[k])); });
} else light = grey(nv + probesN);
// Closed holds, `ship.dark`, and all below the side lights: no day comes there (closed.mjs). The rim of a bulkhead stands in the gap
// between the inner skin and the plates of her side and took a hundred thousandth of the day
// there; for an eye used to the dark hold that was a white slit. More than a trace is left alone.
if (lit) {
  let n = 0, m = 0; for (let i = 0; i < nv; i++) if (!isOut[ship.vpart[i]]) { const p = [ship.pos[i * 3], ship.pos[i * 3 + 1], ship.pos[i * 3 + 2]]; if (closed(p, ship.dark)) n += untraced(light, i * 8, atSkin(p, half)); }
  // And from what stands there: the six points round each thing, its far ends, and those on its own metal.
  const owner = j => j < placed.length * 6 ? Math.floor(j / 6) : stood.long[Math.floor((j - placed.length * 6) / 4)]?.w;
  stood.points.forEach(([p], j) => { const i = placed[owner(j)]; if (i && !i.outside && closed(p, ship.dark)) m += untraced(light, (nv + j) * 8); });
  for (const {i, shape, ask, first} of solids) if (ask && !i.outside && closed(i.p, ship.dark)) shape.asked.flat().forEach((_, j) => { m += untraced(light, (first + j) * 8); });
  console.log(`closed holds and all below the side lights: a trace of day taken from ${n} points of the ship and ${m} by things`);
}
const round = light.subarray(nv * 8); if (lit) mend(round, placed.length, stood.long, stood.pairs, w => looks[placed[w].kind] ?? -1);
const ends = endsOf(round, placed.length, stood.long);
for (const {i, w, shape, ask, first, round: turns} of solids) if (ask) {
  let j = first; const found = shape.asked.map(list => list.map(() => { const o = j++ * 8; return [readLight(light, o), readLight(light, o + 4)]; })), k = kindList[i.kind];
  putSides(sidesOf(...turns ? inSight(shape.asked, found) : [shape.asked, found], k.lo, k.hi, i.scale), light, (nv + w * 6) * 8, ends, w * FAR);
}
writeFileSync(join(out, 'ends.bin'), ends);
// Not in use (#3812): a triangle that was parted beside one that was not left a hard edge on the
// plates. It wants every crossed side cut for both its triangles, and light baked at the new
// points, not copied from a corner. FRESH_CUT=1 tries it.
const lightOfShip = light.subarray(0, nv * 8); let cuts = [];
if (lit) evenGlass(ship, list, lightOfShip); // opal glass shows no shade of what lies behind it
if (lit && process.env.FRESH_CUT === '1') {
  const F = new Float32Array(shipped.buffer, shipped.byteOffset, nv * 8), U = new Uint32Array(shipped.buffer, shipped.byteOffset, nv * 8);
  cuts = crossings({F, U, I: indices, light: lightOfShip, clear: list.map(m => ['glass', 'lead', 'lamp', 'cut', 'bead', 'blown'].includes(m.kind) || !!m.pass)});
}
if (cuts.length) {
  const r = parted(cuts, lightOfShip); writeFileSync(join(out, 'geometry.bin'), whole(r)); writeFileSync(join(out, 'light.bin'), r.light);
  Object.assign(manifest, {vertices: r.vertices, indices: r.I.length, groups: r.groups}); writeFileSync(join(out, 'ship.json'), JSON.stringify(manifest));
  console.log(`${cuts.length} surfaces parted where they go through a wall`);
} else writeFileSync(join(out, 'light.bin'), lightOfShip);
writeFileSync(cutsAt, JSON.stringify(cuts));

// Where each thing stands, how large it is, and the light on its six sides.
const SPOT = 80, spots = Buffer.alloc(placed.length * SPOT);
placed.forEach((i, w) => {
  [...i.p, i.turn, ...i.scale].forEach((v, k) => spots.writeFloatLE(v, w * SPOT + k * 4));
  spots.writeUInt32LE(wordOf(i.part, 0, !(i.outside && !stoodIn(i.kind, i.p))), w * SPOT + 28);
  light.copy(spots, w * SPOT + 32, (nv + w * 6) * 8, (nv + w * 6 + 6) * 8);
});
writeFileSync(join(out, 'spots.bin'), spots);
// How far each lamp sees, so that its highlight stays on its side of a wall.
// Not on the bench: makers go round there dozens of times, and it has no walls.
if (lit && arg('only') !== 'bench') { began = Date.now(); lampTable(bakeDir, out, ship.lamps, near); lap('table of lamps'); }
else rmSync(join(out, 'lamps.bin'), {force: true});
void copyFileSync; void existsSync;
rmSync(mark, {force: true}); lap('finished');
