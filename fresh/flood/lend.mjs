// A sinking reckoned on an earlier build, played in a later one: the doors that burst are
// known by their number, and a new build numbers them anew. Each is found again by its place.
//   node fresh/flood/lend.mjs <pack it was reckoned on> <pack that borrows it>
// Writes only public/<borrower>/flood/flood.json; the water itself is not touched.
import {readFileSync, writeFileSync} from 'node:fs';

const [from, to] = process.argv.slice(2), read = (p, f) => JSON.parse(readFileSync(new URL(`../../public/${p}/${f}`, import.meta.url), 'utf8'));
const old = read(from, 'ship.json').leaves[0], now = read(to, 'ship.json').leaves[0], head = read(from, 'flood/flood.json');
const mid = l => l.a.map((v, i) => (v + l.b[i]) / 2), gap = (p, q) => Math.hypot(...p.map((v, i) => v - q[i]));
const places = now.map(mid), taken = new Set(), lost = [];
const doors = head.doors.flatMap(([n, at, how]) => {
  const l = old[n - 1]; if (!l) return []; // number 0 is no leaf: the page passes over it as well (app/doors.ts)
  const p = mid(l); let best = -1, least = .25;
  places.forEach((q, i) => { const d = gap(p, q); if (d < least && !taken.has(i)) { best = i; least = d; } });
  if (best < 0) { lost.push([n, at, how, p.map(v => +v.toFixed(2))]); return []; }
  taken.add(best); return [[best + 1, at, how]];
});
writeFileSync(new URL(`../../public/${to}/flood/flood.json`, import.meta.url), JSON.stringify({...head, doors, lent: from}));
console.log(`${doors.length} of ${head.doors.length} doors found again (${old.length} leaves then, ${now.length} now); ${doors.filter((d, i) => d[0] !== head.doors[i]?.[0]).length} have another number`);
for (const l of lost) console.log('  no leaf there now:', JSON.stringify(l));
