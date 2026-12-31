// Partitions that would stand in a side light give way to it, as those of B do to the
// windows (crank() in side.mjs, the owner's answer on board 2223): the plan is read to about
// .2, the lights of the photographs to .05. The last half metre slants until the flange of
// the light is clear. The corner of both rooms and the walls of the side move as one, and
// what stood in the corner makes room. No partition can have crossed one: the hole of a
// pivot light is .71 wide, and its frame was screwed on from the room all round.
//
// Watertight bulkheads stand on their frames and do not yield. YIELDED tells what was done.
import {lightOf} from './structure/lights.mjs';
import {LIGHTS_LEFT} from './side.mjs';

export const YIELDED = [], STRAIGHT = [], UNMET = [];
const MOST = .42, SHIFT = .06, LEAST = .02, R = v => Math.round(v * 1e3) / 1e3;
// The hole, the works round it, and half a partition: the edge of the flange may lie in the
// partition. For a pivot light .455: the partitions of the D cabins stand .457 from theirs,
// on the frames, and that is how it was built.
const need = p => { const L = lightOf(p); return L.d ? L.d / 2 + .1 : L.w / 2 + .11; };

// side.mjs moved 36 lights of C off the partitions, .01 to .21. Back to where the photograph
// has them: to be asked before they are set to the middle of their frame space (plan.mjs).
export function photographed(data) {
  for (const l of LIGHTS_LEFT) { const p = data.ports.find(p => p.d === 'C' && p.side === l.side && p.x === l.x && Math.abs(p.x - l.want) < .3 && p.id.endsWith(l.want.toFixed(2))); if (p) p.x = l.want; }
  LIGHTS_LEFT.length = 0;
}
// Moves partitions only, never a light. After the lights have their last places.
export function giveWay(data) {
  photographed(data);
  for (const d of ['C', 'D', 'E', 'F']) {
    const {walls, rooms, items = []} = data.houses[d], ports = data.ports.filter(p => p.d === d), steel = data.bulkheads.filter(b => b.d === d && Math.abs(b.a[0] - b.b[0]) < .1).map(b => b.a[0]), feet = new Map();
    // Towards the ends the side falls out over the deck, up to 3 m at the height of a light:
    // there a foot is at the side when nothing of the deck lies further out beside it.
    const corners = rooms.flatMap(r => r.ring), outermost = (x, y) => !corners.some(c => c[1] * y > 0 && Math.abs(c[0] - x) < 1.2 && Math.abs(c[1]) > Math.abs(y) + .3 + .55 * Math.abs(c[0] - x)); // the side itself draws in by up to .5 in 1
    for (const w of walls) if (Math.abs(w.p[0] - w.q[0]) < .01) for (const e of ['p', 'q']) {
      const [x, y] = w[e], side = Math.sign(y), over = (x < 60 || x > 195) && outermost(x, y) ? 3.5 : .3, near = ports.filter(p => p.side === side && Math.abs(p.x - x) < .95 && Math.abs(Math.abs(p.y) - Math.abs(y)) < over &&Math.abs(y) > Math.abs(w[e === 'p' ? 'q' : 'p'][1])); if (!near.length || w.opening) continue;
      // The front of the poop is an outer plate of the ship and straight in st0402 (POOP_FRONT in
      // plan.mjs); the light it gave way to, C-018, is no longer drawn: st0386 has it at 20.93.
      if (d === 'C' && Math.abs(x - 22.994) < .01) continue;
      const k = side + '/' + x.toFixed(2); if (!feet.has(k)) feet.set(k, {x, y, side, near});
    }
    for (const {x, y, side, near} of feet.values()) {
      const goal = () => { const lo = Math.max(-1e9, ...near.filter(p => p.x < x).map(p => p.x + need(p))), hi = Math.min(1e9, ...near.filter(p => p.x >= x).map(p => p.x - need(p))); return R(lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, x))); };
      const to = goal(), by = to - x, KNEE = Math.max(.5, R(Math.abs(by) * 2)), tell = why => UNMET.push({d, x, y, want: to, why}); if (Math.abs(by) < LEAST) continue;
      if (Math.abs(by) > MOST) { tell('too far'); continue; } if (steel.some(s => Math.abs(s - x) < .12)) { tell('bulkhead'); continue; }
      const is = p => Math.abs(p[0] - x) < .011 && Math.abs(p[1] - y) < .06, knee = R(y - side * KNEE), mine = walls.filter(v => Math.abs(v.p[0] - v.q[0]) < .01 && (is(v.p) || is(v.q)));
      // A partition cut up by the stalls behind it has no length to slant in. Where it lacks a
      // hand's breadth and no door is in it, all of it goes over, straight, and the stalls with it.
      const line = p => Math.abs(p[0] - x) < .011 && p[1] * side > 0, all = walls.filter(v => line(v.p) && line(v.q));
      if (Math.abs(by) <= SHIFT && mine.some(v => Math.abs(v.p[1] - v.q[1]) < KNEE + .05) && !all.some(v => v.opening)) {
        const over = p => line(p) ? [to, p[1]] : p, from = Math.min(...all.flatMap(v => [Math.abs(v.p[1]), Math.abs(v.q[1])])), dir = Math.sign(by);
        for (const v of walls) { v.p = over(v.p); v.q = over(v.q); } for (const r of rooms) r.ring = r.ring.map(over);
        for (const i of items) { const c = Math.abs(Math.cos(i.angle)), s = Math.abs(Math.sin(i.angle)), u = (c * i.length + s * i.breadth) / 2, push = (to + dir * .055 - (i.x - dir * u)) * dir; if (i.y * side > from && (i.x - x) * dir > 0 && Math.abs(i.x - x) < 1.6 && push > 0 && push < SHIFT + .06) i.x = R(i.x + dir * push); }
        STRAIGHT.push({d, x, to, side, from, lights: near.map(p => p.id)}); continue;
      }
      if (mine.some(v => v.opening || Math.abs(v.p[1] - v.q[1]) < KNEE + .05)) { tell('door or stub beside it'); continue; }
      // The foot keeps to the line of the side, which draws in towards the ends of the ship.
      const edge = rooms.flatMap(r => r.ring.flatMap((c, i) => is(c) ? [r.ring[(i + 1) % r.ring.length], r.ring.at(i - 1)] : [])).find(c => Math.abs(c[0] - x) > .3 && Math.abs(c[1] - y) < .5 * Math.abs(c[0] - x)), out = edge ? R(by * (edge[1] - y) / (edge[0] - x)) : 0;
      for (const v of mine) { const foot = is(v.p) ? 'p' : 'q', far = foot === 'p' ? 'q' : 'p'; walls.push({...v, [far]: [v[far][0], knee], [foot]: [to, R(v[foot][1] + out)], cranked: true}); v[foot] = [v[foot][0], knee]; }
      for (const v of walls) if (Math.abs(v.p[1] - v.q[1]) < Math.abs(v.p[0] - v.q[0])) for (const e of ['p', 'q']) if (is(v[e])) v[e] = [to, R(v[e][1] + out)];
      for (const r of rooms) { const i = r.ring.findIndex(is); if (i < 0) continue; const n = r.ring.length, [rx, ry] = r.ring[i], before = Math.abs(r.ring[(i + n - 1) % n][0] - rx) < .011, foot = [to, R(ry + out)]; r.ring.splice(i, 1, ...(before ? [[rx, knee], foot] : [foot, [rx, knee]])); }
      // Only what the slant would touch, and only as far as it must.
      const dir = Math.sign(by); for (const i of items) { const c = Math.abs(Math.cos(i.angle)), s = Math.abs(Math.sin(i.angle)), u = (c * i.length + s * i.breadth) / 2, v = (s * i.length + c * i.breadth) / 2, deep = Math.min(1, (side * i.y + v - side * knee) / KNEE); if (i.y * side < 0 || deep <= 0 || (i.x - x) * dir < 0 || Math.abs(i.x - x) > 1.6) continue;
        const face = x + by * deep + dir * .055, push = (face - (i.x - dir * u)) * dir; if (push > 0) i.x = R(i.x + dir * push); }
      YIELDED.push({d, x, to, y, knee, lights: near.map(p => p.id)});
    }
  }
}
