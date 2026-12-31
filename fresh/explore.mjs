// Explores the built ship on foot from the boat deck and lists the rooms that
// cannot be reached:
//   node fresh/explore.mjs [most seconds] [pack] [threads] [--ladders list.json]
// The floor is cut into squares. From each square reached, a walker tries to
// get to the middle of the eight round it. From a square at either end of a
// ladder he also climbs that. Threads share one copy of the ship.
import {readFileSync, writeFileSync} from 'node:fs';
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {fileURLToPath} from 'node:url';
import {Solid} from './app/solid.ts';
import {Walker} from './app/walker.ts';

const CELL = .5, TALL = .5;
if (!isMainThread) {
  // On his feet he knows of no ladder, so that a square beside one is judged as
  // any other. `c` knows them all.
  const {pack, geometry, kinds, spots} = workerData, solid = new Solid(pack, geometry, kinds, spots), w = new Walker(solid, []), c = new Walker(solid), L = pack.ladders ?? [];
  const climb = (from, l, up) => {
    const [x, y] = l.side, e = up ? l.foot : l.head, aim = [e[0] + x * (up ? .3 : .32), e[1] + y * (up ? .3 : .32)], end = c.floors(l)[+up];
    if (!end || !c.place([from[0], from[1], from[2] + 1.62], 2.2)) return null;
    for (let i = 0; i < 900; i++) {
      if (c.on && c.on.l !== l) return null;
      const d = [aim[0] - c.at[0], aim[1] - c.at[1]], q = Math.hypot(...d), s = up ? -1.8 : 1.8;
      c.step(.05, c.on || q < .06 ? [x * s, y * s] : [d[0] / q * 1.8, d[1] / q * 1.8]);
      if (c.ground && !c.on && Math.abs(c.at[2] - end[2]) < .1 && Math.hypot(c.at[0] - end[0], c.at[1] - end[1]) < .6) return [...c.at];
      if (!c.on && i > 40) return null;
    }
    return null;
  };
  parentPort.on('message', jobs => {
    const out = [];
    for (const [from, tx, ty, rung] of jobs) {
      if (rung !== undefined) { const p = climb(from, L[rung], tx); if (p) { p.rung = rung; p.up = tx; out.push(p); } continue; }
      w.stand(from);
      for (let i = 0; i < 16; i++) { const dx = tx - w.at[0], dy = ty - w.at[1], l = Math.hypot(dx, dy); if (l < .05) break; const v = Math.min(2.4, l / .05); w.speed = [dx / l * v, dy / l * v]; w.step(.05, w.speed); }
      // A drop of more than a step is not a way anyone would go.
      if (w.ground && w.at[2] > from[2] - .8) out.push([...w.at]);
    }
    parentPort.postMessage(out);
  });
} else {
  const args = process.argv.slice(2), own = args.indexOf('--ladders'), list = own < 0 ? null : JSON.parse(readFileSync(args.splice(own, 2)[1], 'utf8'));
  const LIMIT = +(args[0] ?? 60) * 1000, name = args[1] ?? 'fresh', many = +(args[2] ?? 8);
  const dir = new URL(`../public/${name}/`, import.meta.url), read = n => { const b = readFileSync(new URL(n, dir)), s = new SharedArrayBuffer(b.byteLength); new Uint8Array(s).set(b); return s; };
  const pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), files = {geometry: read('geometry.bin'), kinds: read('kinds.bin'), spots: read('spots.bin')};
  if (list) pack.ladders = list;
  const ladders = pack.ladders ?? [], climbed = new Set(); // '3 true': number three, upwards
  const w = new Walker(new Solid(pack, files.geometry, files.kinds, files.spots), []), start = pack.views.boatdeck.eye;
  if (!w.place(start, 6)) throw Error('Nothing to stand on at the start');
  const flat = (x, y) => `${Math.round(x / CELL)},${Math.round(y / CELL)}`, seen = new Map(), found = [], tried = new Set();
  const known = (f, z) => { const s = seen.get(f); return s ? s.some(v => Math.abs(v - z) < TALL) : false; };
  const jobs = [], add = p => { const f = flat(p[0], p[1]); if (known(f, p[2])) return; (seen.get(f) ?? seen.set(f, []).get(f)).push(p[2]); found.push(p); const cx = Math.round(p[0] / CELL), cy = Math.round(p[1] / CELL); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (a || b) jobs.push([p, (cx + a) * CELL, (cy + b) * CELL]);
    ladders.forEach((l, i) => { for (const up of [true, false]) { const e = up ? l.foot : l.head; if (Math.hypot(p[0] - e[0], p[1] - e[1]) < 1.1 && Math.abs(p[2] - e[2]) < .5 && !climbed.has(i + ' ' + up)) jobs.push([p, up, 0, i]); } });
  };
  const began = Date.now(), workers = Array.from({length: many}, () => new Worker(fileURLToPath(import.meta.url), {workerData: {pack, ...files}})), idle = [...workers];
  add([...w.at]); let head = 0, out = 0;
  await new Promise(done => {
    const give = () => {
      if (Date.now() - began > LIMIT || head >= jobs.length && !out) { if (!out) done(); if (Date.now() - began > LIMIT) return; }
      while (idle.length && head < jobs.length) {
        const some = []; while (some.length < 160 && head < jobs.length) { const j = jobs[head++]; if (j.length === 4) { if (!climbed.has(j[3] + ' ' + j[1])) some.push(j); } else if (!known(flat(j[1], j[2]), j[0][2])) some.push(j); }
        if (!some.length) break; out++; idle.pop().postMessage(some);
      }
      if (!out) done();
    };
    for (const k of workers) { k.on('error', e => { throw e; }); k.on('message', list => { out--; idle.push(k); for (const p of list) { if (p.rung !== undefined) climbed.add(p.rung + ' ' + p.up); add(p); } give(); }); }
    give();
  });
  for (const k of workers) k.terminate();
  const inside = (ring, x, y) => { let q = false; ring.forEach((p, i) => { const n = ring[(i + 1) % ring.length]; if ((p[1] > y) !== (n[1] > y) && x < p[0] + (n[0] - p[0]) * (y - p[1]) / (n[1] - p[1])) q = !q; }); return q; };
  const grid = new Map(); for (const p of found) { const k = Math.floor(p[0] / 4) + ',' + Math.floor(p[1] / 4); (grid.get(k) ?? grid.set(k, []).get(k)).push(p); }
  const missed = pack.rooms.filter(r => {
    for (let x = Math.floor(r.lo[0] / 4); x <= Math.floor(r.hi[0] / 4); x++) for (let y = Math.floor(r.lo[1] / 4); y <= Math.floor(r.hi[1] / 4); y++) for (const p of grid.get(x + ',' + y) ?? []) if (p[2] > r.lo[2] - .6 && p[2] < r.lo[2] + 1.3 && inside(r.ring, p[0], p[1])) return false;
    return true;
  }), lost = new Set(missed), tally = {};
  for (const r of pack.rooms) { const t = tally[r.d] ??= [0, 0]; t[1]++; if (!lost.has(r)) t[0]++; }
  console.log(`${found.length} places in ${((Date.now() - began) / 1000).toFixed(0)} s, ${head < jobs.length ? 'NOT FINISHED' : 'finished'}; rooms reached: ${pack.rooms.length - missed.length} of ${pack.rooms.length}\n ` + Object.entries(tally).map(([d, t]) => `${d} ${t[0]}/${t[1]}`).join(', '));
  if (ladders.length) { const up = ladders.filter((_, i) => climbed.has(i + ' true')), down = ladders.filter((_, i) => climbed.has(i + ' false')), none = ladders.filter(l => !up.includes(l) && !down.includes(l)); console.log(`ladders climbed: ${up.length} up, ${down.length} down, of ${ladders.length}${none.length ? '; neither way: ' + none.map(l => l.id).join(', ') : ''}`); }
  writeFileSync(new URL('out/unreached.json', import.meta.url), JSON.stringify(missed.map(r => ({id: r.id, d: r.d, name: r.name, purpose: r.purpose, at: r.at})), null, 1));
  writeFileSync(new URL('out/reached.json', import.meta.url), JSON.stringify(found.map(p => p.map(v => +v.toFixed(2)))));
}
