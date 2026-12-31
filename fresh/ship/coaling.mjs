// Where coal came into the ship. In the side on F stands a coaling door for each length of
// bunker, 20 to starboard and 21 to port. Behind each a plated shoot, one frame space broad,
// takes the coal from the door down through the deck. The owner found one of them in the
// photographs of the swimming bath: the box in its forward outer corner.
//
// Plans: The Shipbuilder 1911, Plate V. On F every door has a small box at the ship's side
// lettered C S. In hold 3 the same boxes stand again on G (post office, baggage) and on the
// orlop (mail, baggage), there lettered too, and end in the reserve bunker below. Over the
// boiler rooms G is itself the bunker (p. 238: coal is first shipped into the 'tween deck
// between F and G at each side), so there a shoot ends under F. E and D show nothing.
//
// Size, inboard plate from the ship's side. Third-class saloon (RMG-20506, Olympic), door 140.4:
// put on its two frames of the list, 139.904 and 140.818, both edges of the plate come out at
// y -13.026 and -13.028, that is .99 +-.03; door 147.7, -13.08 and -13.13, .91 +-.04. Bath
// (H1550, st0279): y -12.90 +-.08, .94. The plans give .87 to .95. The breadth is the frame
// space, which the same two edges prove; the face of the one in the bath was measured at
// x 182.84 +-.15, and frame 59 stands at 182.881.
//
// The foot. On RMG-20506, 1914 by its museum, and on a late picture of Olympic's bath the
// shoot bends from 1.30 m above the deck and runs INBOARD, about 38 degrees from the upright.
// H1550 (Olympic, May 1911) and st0279 (Titanic) show the same shoot in the bath straight to
// the deck. Between them lies the refit of 1912 to 1913, when she got an inner skin from
// bulkhead D to M: the coal had to be led clear of it. So Titanic's stand straight, and that
// cause is inferred; the four pictures are not.
//
// The doors are those of plan.ports (crew/runs/shell-ports.json); a shoot follows its door.
export const DEPTH = .95, HOLD3 = 200.254, PLATE = .009, ANGLE = .089;
const EDGE = .10; // of the deck left standing at the ship's side: the bar that ties it to the shell

export function coaling({ports, frames, half, deckZ}) {
  const X = Object.values(frames).sort((a, b) => a - b);
  return ports.filter(p => p.d === 'F' && p.kind === 'box').sort((a, b) => a.x - b.x || a.side - b.side).map(p => {
    const i = X.findIndex(x => x > p.x), a = X[i - 1], b = X[i], down = p.x > HOLD3 ? ['F', 'G', 'orlop'] : ['F'], mid = half(p.x, deckZ('F', p.x) + 1.3) - DEPTH;
    // Plumb on F: RMG-20506 has the edge at y -13.026 above and -13.023 below, st0279 the same.
    // In hold 3 it follows the side down three decks, inferred.
    const face = z => down.length > 1 ? half(p.x, z) - DEPTH : mid, name = `coal shoot ${p.x.toFixed(1)} ${p.side > 0 ? 'port' : 'starboard'}`;
    const cuts = down.map(deck => {
      const z = deckZ(deck, p.x), y0 = face(z) + .02, y1 = Math.min(half(a, z), half(b, z)) - EDGE, [lo, hi] = p.side > 0 ? [y0, y1] : [-y1, -y0], A = a + .10, B = b - .06;
      return {deck, name, kind: 'shoot', a: A, b: B, lo, hi, outline: [[A, lo], [B, lo], [B, hi], [A, hi]], margin: EDGE};
    });
    return {name, door: p, side: p.side, x: p.x, a, b, down, face, top: deckZ('E', p.x), z0: deckZ(down.at(-1), p.x), cuts, ends: p.x > HOLD3 ? 'reserve bunker in hold 3' : 'bunker on G',
      status: 'measured', evidence: `The Shipbuilder 1911, Plate V: box lettered C S${p.x > HOLD3 ? ', on F, G and orlop' : ''}`};
  });
}
// Furniture was laid out before the shoots were known. A piece that reaches into one goes to
// the nearest free place of its own room: clear of walls, of the way through its doors, of
// the other pieces and of every shoot. Its new place is inferred. Gives back what finds none.
const reach = (i, x = i.x, y = i.y, a = i.angle ?? 0) => { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), l = i.length ?? .5, b = i.breadth ?? .5, hx = (l * c + b * s) / 2, hy = (l * s + b * c) / 2; return [x - hx, y - hy, x + hx, y + hy]; };
const meet = (p, q, by = .02) => p[2] > q[0] + by && p[0] < q[2] - by && p[3] > q[1] + by && p[1] < q[3] - by;
const within = (ring, x, y) => { let n = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) n = !n; } return n; };
export function clearShoots({shoots, houses, roomOf, deckZ}) {
  const lost = [], moved = [];
  for (const d of ['F', 'G', 'orlop']) {
    const boxes = shoots.filter(q => q.down.includes(d)).map(q => { const r = room(q, deckZ(d, q.x)); return [r.x0, r.y0, r.x1, r.y1]; }), items = houses[d].items;
    for (const i of items.filter(i => boxes.some(b => meet(reach(i), b)))) {
      const r = roomOf(i.parent), others = items.filter(o => o !== i && o.parent === i.parent).map(o => reach(o)), doors = r.walls.flatMap(w => w.openings.filter(o => o.type === 'door').map(o => {
        const e = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length], P = [o.a, o.b].flatMap(s => [-.6, .6].map(k => [w.p[0] + e[0] * s - e[1] * k, w.p[1] + e[1] * s + e[0] * k])); return [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))]; }));
      let best;
      for (const turn of [0, Math.PI / 2]) for (let x = r.box[0]; x <= r.box[2]; x += .05) for (let y = r.box[1]; y <= r.box[3]; y += .05) {
        const far = Math.hypot(x - i.x, y - i.y) + (turn ? .3 : 0); if (best && far >= best.far) continue;
        const a = (i.angle ?? 0) + turn, b = reach(i, x, y, a), m = .05, edge = [0, .25, .5, .75, 1].flatMap(t => [[b[0] - m + (b[2] - b[0] + 2 * m) * t, b[1] - m], [b[0] - m + (b[2] - b[0] + 2 * m) * t, b[3] + m], [b[0] - m, b[1] - m + (b[3] - b[1] + 2 * m) * t], [b[2] + m, b[1] - m + (b[3] - b[1] + 2 * m) * t]]);
        if (![...boxes, ...others, ...doors].some(q => meet(b, q)) && edge.every(([u, v]) => within(r.ring, u, v))) best = {far, x, y, a};
      }
      if (!best) { lost.push(i); continue; }
      moved.push({id: i.id, from: [i.x, i.y], to: [best.x, best.y]}); Object.assign(i, {z: i.z === undefined ? i.z : i.z + r.floor(best.x) - r.floor(i.x), x: +best.x.toFixed(3), y: +best.y.toFixed(3), angle: best.a, moved: 'coal shoot'});
    }
  }
  return {moved, lost};
}

// The room a shoot takes on one of its decks, for whoever lays a pipe or sets a bed there.
export const room = (s, z) => { const y = [s.side * (s.face(z) - PLATE), s.side * (s.face(z) + DEPTH)].sort((p, q) => p - q); return {x0: s.a - PLATE, x1: s.b + PLATE, y0: y[0], y1: y[1], z0: s.z0, z1: s.top}; };
