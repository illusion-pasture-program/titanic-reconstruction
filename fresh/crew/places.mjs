// Can the visitor get about at the places where the owner could not? Each way is
// walked by the page's own rules, in both directions, in a finished pack:
//
//   node fresh/crew/places.mjs <pack> [part of a name] [--trace]
//
// A way is a list of feet: [x, y, z]; z is checked, x and y are walked to in a
// straight line, with a slide along what is met. `up`: over a ladder of the pack,
// named by a part of its id. The numbers are those of the owner's notes.
import {readFileSync} from 'node:fs';
import {Solid} from '../app/solid.ts';
import {Walker} from '../app/walker.ts';

export const WAYS = JSON.parse(readFileSync(new URL('places.json', import.meta.url), 'utf8')).ways, DT = 1 / 60;

export function open(name) {
  const dir = new URL(`../../public/${name}/`, import.meta.url), read = n => { const b = readFileSync(new URL(n, dir)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  const pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')); return {pack, solid: new Solid(pack, read('geometry.bin'), read('kinds.bin'), read('spots.bin'))};
}
const say = p => p.map(v => v.toFixed(2)).join(', ');
// Walks from place to place; '' when all was well, else where it stopped and what stands there.
export function go(w, path, pack, {near = .14, speed = 1.6, trace = false, seconds = 14} = {}) {
  const [a, ...rest] = path; w.stand(a); for (let i = 0; i < 12; i++) w.step(DT, [0, 0]); if (Math.hypot(w.at[0] - a[0], w.at[1] - a[1]) > .3 || Math.abs(w.at[2] - a[2]) > .35) return `cannot stand at ${say(a)}, but at ${say(w.at)}`;
  for (const to of rest) {
    let ok = false;
    for (let i = 0; i < seconds / DT; i++) {
      const dx = to[0] - w.at[0], dy = to[1] - w.at[1], l = Math.hypot(dx, dy); if (l < near && !w.on && Math.abs(w.at[2] - to[2]) < .35) { ok = true; break; }
      const v = Math.min(speed, Math.max(.3, l * 6)); w.step(DT, [dx / (l || 1) * v, dy / (l || 1) * v]); if (trace && i % 20 === 0) console.log(`   ${say(w.at)}${w.turned ? ' sideways' : ''}${['', ' bent', ' crouching'][w.bend]}${w.on ? ' on ' + w.on.l.id : ''}`);
    }
    if (ok) continue;
    const by = new Map(); for (const h of [.45, .6, .8, .95, 1.1, 1.3, 1.5, 1.65]) for (let k = 0; k < 32; k++) { const t = k * Math.PI / 16, q = w.solid.cast([w.at[0], w.at[1], w.at[2] + h], [Math.cos(t), Math.sin(t), 0], .4); if (q) { const n = q.kind ?? pack.parts[q.part].id, e = by.get(n); if (!e || q.t < e[0]) by.set(n, [q.t, h]); } }
    return `stopped at ${say(w.at)}${w.turned ? ' sideways' : ''} on the way to ${say(to)}; near ${[...by].sort((p, q) => p[1][0] - q[1][0]).slice(0, 4).map(([n, [t, h]]) => `${n} ${t.toFixed(2)} (at ${h})`).join(', ')}`;
  }
  return '';
}

if (process.argv[1]?.endsWith('places.mjs')) {
  const args = process.argv.slice(2), trace = args.includes('--trace'), [name = 'fresh', only = ''] = args.filter(a => !a.startsWith('--')), {pack, solid} = open(name); let bad = 0, all = 0;
  for (const q of WAYS) if (q.name.includes(only) || String(q.note).includes(only)) for (const back of [false, true]) {
    all++; const why = go(new Walker(solid), back ? [...q.path].reverse() : q.path, pack, {trace}); if (why) bad++;
    console.log(`${why ? 'NO ' : 'yes'} ${q.note ?? ''} ${q.name}${back ? ', back' : ''}${why ? ': ' + why : ''}`);
  }
  console.log(`${bad} of ${all} ways are shut`);
}
