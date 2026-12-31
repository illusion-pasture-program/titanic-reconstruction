// A plant that stands close to a wall, and keeps its leaves on its own side of it.
//
// The plans mark the plants of the reception rooms, suites and verandahs, many of them .35 to .40 m from a wall, and
// the makers' palms reach .7 m: the tips of those in B-51 and B-52 hung in the passage behind (31 December). The place
// is measured, so the plant gives way and not the place: on the side of the wall the fronds are pressed back and stand
// steeper, as those of a real palm do. INFERRED, like the size of every plant.
//
//   besideWalls(ship, set, ring, {lining, climbs})   after put(): `set` is what put() returned
//     ring     the faces of the room's walls, [[x, y], ...] in the ship's own axes (facesOf(id).ring, or a room's ring)
//     lining   how far the panelling stands inside that ring
//     climbs   it grows on a wall: that one is let be, and its stems are pressed with the leaves
// tests/fresh-plants.test.js asks every plant of the ship.
import {MATERIALS} from './core.mjs';
export const GREEN = /^(leaf|restIvy(Pale)?|loungeIvy(Pale)?|store\/leaf-.*)$/;
const GAP = .012, FREE = .4 /* so much of the way to the wall as it grew */, RISE = .45, LEAST = .05, NAMES = Object.keys(MATERIALS);

// How far a point goes towards a wall `D` off that would have gone `n`: straight on at first, then ever less, never there.
export const pressed = (n, D) => { const k = D * FREE; return n <= k ? n : k + (D - k) * (1 - Math.exp(-(n - k) / (D - k))); };

export function besideWalls(ship, set, ring, {lining = 0, climbs = false} = {}) {
  const K = ship.kinds, base = K.byId.get('kind/' + set.kind), P = [];
  for (let i = 0; i < K.vpart.length; i++) if (K.vpart[i] === base.index) P.push(i);
  const at = i => [K.pos[i * 3], K.pos[i * 3 + 1], K.pos[i * 3 + 2]], moved = new Set(climbs ? P : P.filter(i => GREEN.test(NAMES[K.vmat[i]])));
  const c = Math.cos(set.turn), s = Math.sin(set.turn), [a, b, h] = set.scale; let reach = 0; for (const i of moved) { const [x, y] = at(i); reach = Math.max(reach, Math.hypot(x * a, y * b)); }
  // The walls within its reach: the way to each, in the axes of the plant, and how far off its face is.
  const area = ring.reduce((t, p, i) => { const q = ring[(i + 1) % ring.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0), walls = [];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < .02) return;
    const e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = area > 0 ? [e[1], -e[0]] : [-e[1], e[0]], v = [set.p[0] - p[0], set.p[1] - p[1]], along = v[0] * e[0] + v[1] * e[1], far = -(v[0] * n[0] + v[1] * n[1]) - lining, D = far - GAP;
    if (D > reach || far < -.3 || along < -reach || along > l + reach || climbs && far < LEAST) return;
    if (D < LEAST) { if (along < 0 || along > l) return; throw Error(`${set.kind} at ${set.p.map(t => t.toFixed(2))} stands ${far.toFixed(3)} from a wall`); }
    walls.push([+(n[0] * c + n[1] * s).toFixed(4), +(-n[0] * s + n[1] * c).toFixed(4), +D.toFixed(3)]);
  });
  if (!walls.length) return set;
  const {name: label, material, evidence, status, ship: of, note, solid} = base, name = `${set.kind}@${[...walls.flat(), +a.toFixed(3), +b.toFixed(3), +h.toFixed(3)].join()}`;
  ship.kind(name, {material, evidence, status, ship: of, solid, label, note: [note, 'Pressed back from the wall beside it: inferred'].filter(Boolean).join('. ')}, g => {
    const was = g.material, now = new Map();
    for (const i of P) {
      let [x, y, z] = at(i); if (moved.has(i)) for (const [u, v, D] of walls) { const n = x * a * u + y * b * v, d = n - pressed(n, D); x -= d * u / a; y -= d * v / b; if (!climbs) z += RISE * d / h; }
      g.material = K.vmat[i]; now.set(i, g.vertex([x, y, z], [K.nrm[i * 3], K.nrm[i * 3 + 1], K.nrm[i * 3 + 2]], [K.uv[i * 2], K.uv[i * 2 + 1]]));
    }
    for (let i = 0, end = K.idx.length; i < end; i += 3) if (now.has(K.idx[i])) g.tri(now.get(K.idx[i]), now.get(K.idx[i + 1]), now.get(K.idx[i + 2]));
    g.material = was;
  });
  set.kind = name; return set;
}
