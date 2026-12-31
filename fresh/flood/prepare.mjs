// What the plans know that the triangles do not say: where each deck is plated,
// where the shell is, which bulkheads are tight, how water got about.
// Writes public/<pack>/flood/plan.bin for the slicer.
//
//   node fresh/flood/prepare.mjs [pack] [cell size in metres]
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {plan, DECKS, deckZ, deckHalf, stripsAt, inside, rooms, roomOf, raisedAt} from '../ship/plan.mjs';
import {half} from '../ship/sheets.mjs';
import {gates, carves, lids, pipes, GATE} from './openings.mjs';

const pack = process.argv[2] ?? 'fresh', dx = +(process.argv[3] ?? .25);
const dir = fileURLToPath(new URL(`../../public/${pack}/`, import.meta.url));
mkdirSync(dir + 'flood', {recursive: true});
const X0 = -14, X1 = 262, Y1 = 16, nx = Math.round((X1 - X0) / dx), ny = Math.round(2 * Y1 / dx);
const X = i => X0 + (i + .5) * dx, Y = j => -Y1 + (j + .5) * dx;

// Height of each deck where it is plated for certain, NaN elsewhere.
const decks = new Float32Array(DECKS.length * nx * ny).fill(NaN), M = .16;
DECKS.forEach((d, k) => {
  const cuts = plan.cuts.filter(c => c.deck === d);
  for (let i = 0; i < nx; i++) {
    const x = X(i); if (!stripsAt(d, x).length) continue;
    const w = deckHalf(d, x), near = cuts.filter(c => x > c.a - M && x < c.b + M);
    for (let j = 0; j < ny; j++) {
      const y = Y(j); if (Math.abs(y) > w - .1) continue;
      // Round a cut there is a margin: its edge is for the triangles to say.
      if (near.some(c => y > c.lo - M && y < c.hi + M)) continue;
      decks[(k * ny + j) * nx + i] = deckZ(d, x, y);
    }
  }
});

// The shell: half breadth every 10 cm of height, and the top of the plating.
const nz = 340, shell = new Float32Array(nx * nz), rim = new Float32Array(nx);
for (let i = 0; i < nx; i++) {
  const x = X(i);
  for (let k = 0; k < nz; k++) { let v = 0; try { v = half(x, (k + .5) * .1); } catch { v = 0; } shell[k * nx + i] = Number.isFinite(v) ? v : 0; }
  rim[i] = deckZ(x > 23 && x < 39.8 || x > 203 && x < 220.8 ? 'C' : 'B', x);
}

// Rooms that keep water out, for the lift of the houses above the shell: the
// height of the highest roof over each column.
// Elsewhere it is the top of the plating.
const house = new Float32Array(nx * ny).fill(0);
for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (Math.abs(Y(j)) < half(X(i), rim[i] - .2)) house[j * nx + i] = rim[i];
for (const r of rooms) if (['B', 'A', 'boat'].includes(r.d)) {
  const m = roomOf(r.id), [ax, ay, bx, by] = m.box;
  for (let i = Math.max(0, Math.floor((ax - X0) / dx)); i <= Math.min(nx - 1, (bx - X0) / dx); i++) for (let j = Math.max(0, Math.floor((ay + Y1) / dx)); j <= Math.min(ny - 1, (by + Y1) / dx); j++) {
    if (!inside(m.ring, X(i), Y(j))) continue;
    const at = j * nx + i; house[at] = Math.max(house[at], m.floor(X(i)) + raisedAt(r.d, X(i), Y(j)) + m.height);
  }
}

const walls = plan.bulkheads.filter(b => b.z0 !== undefined && b.h0 > b.z0 + .02 && !/^Doorway/.test(b.id)).map(b => [...b.a, ...b.b, b.z0, b.h0, 0]);
gates.forEach((q, k) => { const g = .06, y0 = Math.min(q.a[1], q.b[1]) - g, y1 = Math.max(q.a[1], q.b[1]) + g; walls.push([q.a[0], y0, q.b[0], y1, q.lo - .05, q.hi + .05, GATE + k]); });
// The walls of the coal bunkers are drawn with a straight outer edge, and the
// plating bellies out beyond it. The real ones were riveted to the plating.
for (const b of plan.machinery.bunkers) { const [p, q] = b.face; for (const e of [p, q]) if (Math.abs(e[1]) > 8) { const s = Math.sign(e[1]); walls.push([b.x, Math.min(s * (Math.abs(e[1]) - .3), s * 15.5), b.x, Math.max(s * (Math.abs(e[1]) - .3), s * 15.5), b.z, b.h, 0]); } }
// The side walls of the passages through them meet them without a gap. They go
// on up to the top: as in the game, the coal on one side is taken not to
// communicate with the other.
for (const [t, h] of new Map(plan.machinery.bunkers.map(b => [b.t.ref, [b.t, b.h]])).values()) for (const y of [t.lo, t.hi]) walls.push([t.a - .02, y, t.b + .02, y, 1.6, h, 0]);

// The joints of the boards on a hatch: a narrow way through each column. A
// burst of -1 marks boards, which lift under pressure from below.
const ways = pipes.map(p => [...p.a, ...p.b, p.area, p.burst]);
for (const l of lids) for (let i = 0; i < nx; i++) if (X(i) > l.ring[0] && X(i) < l.ring[1]) for (let j = 0; j < ny; j++) if (Y(j) > l.ring[2] && Y(j) < l.ring[3]) ways.push([X(i), Y(j), l.z - .2, X(i), Y(j), l.z + .1, l.joints * dx * dx, -1]);

const p = JSON.parse(readFileSync(dir + 'ship.json', 'utf8'));
// Things that would only trip the slicer, and what lets water through: wires,
// lamps, gratings, and the black screens that hide the casings from below.
// Stowed goods (stowage/…) are crates, sacks and coal with ways between them: they take up room
// (cargo.mjs) but dam nothing. As solid blocks they stood before the wounds of holds 2 and 3 and
// kept a third of the water out of No. 3 in the first five minutes.
const skip = p.parts.map(q => /^stowage\/|(wire|stay|shroud|halyard|rope|lamp|glow|flame|smoke$)/i.test(q.id) ? 1 : 0);
// The boards and tarpaulins drawn on the inner hatches (hatches.mjs) let water by here: what they hold
// back is reckoned by `lids` and `ways` below, joints that seep and boards that lift. Drawn solid they
// shut the holds like steel, and she stopped filling at 40 minutes.
const open = p.materials.map(m => /^(soot|machGrate|restGrating|bathsWater|bathsSea|canvas|store\/deal-weathered(~\d)?)$/.test(m.name) ? 1 : 0);
const stands = p.stands.map(s => { const k = p.kinds.list[s.kind]; return [s.first, s.count, ...[0, 1].flatMap(n => k.ranges[n] ? [k.ranges[n].from, k.ranges[n].count] : [0, 0])]; });
const head = Int32Array.from([nx, ny, nz, DECKS.length, walls.length, p.vertices, p.indices, p.kinds.vertices, p.kinds.indices, stands.length, p.parts.length, p.materials.length, carves.length, lids.length, ways.length]);
const F = a => Float32Array.from(a.flat()), I = a => Int32Array.from(a.flat());
writeFileSync(dir + 'flood/plan.bin', Buffer.concat([
  head, F([dx, X0, -Y1]), decks, shell, rim, house, F(walls), I(stands), I(skip), I(open), F(carves.map(c => [...c.box, c.door])), F(lids.map(l => [...l.ring, l.z])), F(ways),
].map(a => Buffer.from(a.buffer, a.byteOffset, a.byteLength))));
// Where the sea stops at the plating: half breadths every metre from 10 m aft,
// every half metre up. Above the plating the outline goes straight on.
const hull = []; for (let k = 0; k < 69; k++) for (let i = 0; i < 280; i++) { let v = 0; try { v = half(i - 10, Math.min(k * .5, 21)); } catch { v = 0; } hull.push(Number.isFinite(v) ? +v.toFixed(3) : 0); }
writeFileSync(dir + 'flood/hull.json', JSON.stringify(hull));
writeFileSync(dir + 'flood/plan.json', JSON.stringify({pack, dx, nx, ny, x0: X0, y0: -Y1, decks: DECKS, gates, pipes: pipes.map(q => q.what), leaves: p.leaves[0].length}));
console.log(`${nx} x ${ny} columns of ${dx} m, ${gates.length} watertight doors, ${carves.length} holes to cut, ${lids.length} hatches, ${ways.length} narrow ways`);
