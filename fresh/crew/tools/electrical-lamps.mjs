// Which room each lamp of the built ship stands in; counts by deck, purpose, part.
import fs from 'fs';
import {rooms, inside, deckZ, stripsAt, DECKS} from 'file:///fresh/ship/plan.mjs';
const s = JSON.parse(fs.readFileSync('public/fresh/ship.json', 'utf8'));
export const lamps = s.lamps, parts = s.parts, pub = s.rooms;
const poly = new Map(rooms.map(r => [r.id, r]));
const area = r => Math.abs(r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
export const deckAt = (x, y, z) => { let best = null; for (const d of DECKS) { if (!stripsAt(d, x).length) continue; const f = deckZ(d, x, y); if (f <= z + .05) best = d; } return best; };
for (const l of lamps) {
  l.d = deckAt(l.p[0], l.p[1], l.p[2]);
  const hit = rooms.filter(r => r.d === l.d && inside(r.ring, l.p[0], l.p[1])).sort((a, b) => area(a.ring) - area(b.ring))[0];
  l.room = hit?.id ?? null;
}
export const allRooms = rooms, areaOf = area;
if (process.argv[2] === 'sum') {
  const by = (f, a = lamps) => { const m = new Map(); for (const l of a) { const k = f(l); m.set(k, (m.get(k) ?? 0) + 1); } return [...m].sort((p, q) => q[1] - p[1]); };
  console.log('deck', by(l => l.d)); console.log('module', by(l => l.part.split('/')[0]));
  console.log('no room', by(l => l.part, lamps.filter(l => !l.room)).slice(0, 60).map(a => a.join(' ')).join('\n'));
  const n = new Map(by(l => l.room));
  const dark = rooms.filter(r => !n.has(r.id));
  console.log('rooms', rooms.length, 'dark', dark.length);
  for (const d of DECKS) console.log(d, rooms.filter(r => r.d === d).length, 'dark', dark.filter(r => r.d === d).length, 'm2 dark', dark.filter(r => r.d === d).reduce((a, r) => a + area(r.ring), 0).toFixed(0));
  console.log('biggest dark\n' + dark.sort((a, b) => area(b.ring) - area(a.ring)).slice(0, 90).map(r => `${r.d} ${r.id} | ${r.purpose} | ${area(r.ring).toFixed(0)}`).join('\n'));
  console.log('most lamps\n' + by(l => l.room).slice(0, 60).map(([k, v]) => `${k} ${v} ${k ? (area(poly.get(k).ring) / v).toFixed(1) + ' m2 each' : ''}`).join('\n'));
}
