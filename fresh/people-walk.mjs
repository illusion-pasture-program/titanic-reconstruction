// Watches the crowd of fresh/app/crowd.ts for some minutes without a browser and says how they walk:
//   node fresh/people-walk.mjs [people] [minutes] [night] [seed]
// Turning: the most anybody turns in a second and in a step. Feet: how far a foot that stands slides.
// Room: how near they come to walls and to one another. fresh/out/people-ways.json: where they went.
import {readFileSync, writeFileSync} from 'node:fs';
import {Crowd} from './app/crowd.ts';

const [count = 160, minutes = 5, night = '', seed = 1912] = process.argv.slice(2), dir = new URL('../public/fresh-people/', import.meta.url), read = n => readFileSync(new URL(n, dir)), whole = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const map = JSON.parse(read('fresh-v7.map.json')), bin = whole(read('fresh-v7.map.bin')), gait = new Float32Array(whole(read('gait.bin'))), cast = JSON.parse(read('people.json'));
let began = performance.now(); const c = new Crowd(cast, map, bin, gait, {count: +count, night: night === 'night', seed: +seed}); console.log(`${c.count} people, ${c.people.filter(p => p.route).length} walk; made in ${(performance.now() - began).toFixed(0)} ms`);
const dt = 1 / 30, turns = [], rooms = [], speeds = [], bends = [], pairs = [], slides = [], jumps = []; let worst = 0, together = 0, walked = 0, slow = 0; const ways = new Map(), last = new Map(), print = new Map(), bad = [];
for (let n = 0; n < minutes * 60 * 30; n++) {
  began = performance.now(); c.step(dt); const ms = performance.now() - began; worst = Math.max(worst, ms); slow += ms;
  for (const p of c.people) {
    const l = last.get(p.id); last.set(p.id, [p.x, p.y, p.h, p.speed]); if (l) { const j = Math.hypot(p.x - l[0], p.y - l[1]); jumps.push(j / dt); }
    if (!p.route || !l) { print.delete(p.id); continue; }
    const d = c.decks[p.deck], v = Math.hypot(p.x - l[0], p.y - l[1]) / dt, a = Math.abs(Math.atan2(Math.sin(p.h - l[2]), Math.cos(p.h - l[2]))) / dt; turns.push(a); if (v > .8) bends.push(a / v); speeds.push(v); walked += v * dt; const [s] = c.along(p.route, p.phi); if (s > .7 && p.route.length - s > .7) rooms.push(d.room(p.x, p.y));
    if (n % 10 === 0) { if (!ways.has(p.id)) ways.set(p.id, []); ways.get(p.id).push([p.deck, +p.x.toFixed(2), +p.y.toFixed(2)]); }
    // A foot that stands: the same print from picture to picture.
    const f = [0, 1].map(j => { const u = p.phi + .5 * j, at = c.foot(p, j), q = c.place(p.route, at); return {n: Math.floor(u), f: u % 1, x: q[0], y: q[1]}; }), g = print.get(p.id); if (g) f.forEach((q, j) => { if (q.n === g[j].n && q.f < .5) slides.push(Math.hypot(q.x - g[j].x, q.y - g[j].y)); }); print.set(p.id, f);
  }
  if (n % 5 === 0) for (let i = 0; i < c.count; i++) for (let j = i + 1; j < c.count; j++) { const p = c.people[i], q = c.people[j]; if (p.deck !== q.deck || !p.route && !q.route) continue; const r = Math.hypot(p.x - q.x, p.y - q.y); if (r < 1.2) { pairs.push(r); if (r < .45) { together++; bad.push([p.id, q.id, +r.toFixed(2), !!p.route, !!q.route, +(c.clock).toFixed(1), +p.x.toFixed(1), +p.y.toFixed(1)]); } } }
}
const q = (l, k) => { l = Float64Array.from(l).sort(); return l.length ? +l[Math.min(l.length - 1, Math.floor(k * l.length))].toFixed(3) : NaN; }, deg = v => +(v * 180 / Math.PI).toFixed(0);
console.log(`walked ${(walked / 1000).toFixed(1)} km; ways ${c.trouble.planned}, none found ${c.trouble.lost}; now ${c.people.filter(p => p.route).length} walk`);
console.log('speed m/s, 5 50 95 %:', q(speeds, .05), q(speeds, .5), q(speeds, .95), '  any jump m/s:', q(jumps, 1));
console.log('turning degrees a second, 50 95 99.9 100 %:', ...[.5, .95, .999, 1].map(k => deg(q(turns, k))), '  bends taken at a walk, radius m, tightest 5 % and 0.1 %:', +(1 / q(bends, .95)).toFixed(2), +(1 / q(bends, .999)).toFixed(2));
console.log('a standing foot slides, most, mm a picture:', q(slides, 1) * 1000); console.log('beyond the free floor m, least 0.1 1 50 %:', q(rooms, 0), q(rooms, .001), q(rooms, .01), q(rooms, .5));
console.log('between two people m, least 1 5 %:', q(pairs, 0), q(pairs, .01), q(pairs, .05), `; nearer than .45 m: ${together} of ${pairs.length} looks`, JSON.stringify(bad.filter((b, i) => i % 12 === 0).slice(0, 10)));
console.log(`a step takes ${(slow / (minutes * 1800)).toFixed(2)} ms, at worst ${worst.toFixed(0)} ms`); writeFileSync(new URL('out/people-ways.json', import.meta.url), JSON.stringify([...ways.values()]));
