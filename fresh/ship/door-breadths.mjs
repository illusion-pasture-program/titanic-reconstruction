// How broad the doors of the cabins on the boat deck are: 2 ft 2 (owner's note 98, "a standard width door?").
//
// The plan data had them from .72 to .91: some read off the leaf as it is drawn on the plan, by hand and to
// no measure, some .77 by guess. At .77 the leaf struck the beds of the pilot and the sixth officer.
// The catalogue of the sale of Olympic, 1935, measures doors that hung in her:
//   lot 4198        26 in.    the officers' entrances, port and starboard, each with an inner door
//   lots 584, 578   25 in., 2 ft. 1   bathrooms;    lot 591   2 ft. 2   a lavatory
// That the doors of the cabins inside were like those of the entrances is INFERRED; no source found
// measures one. First class has the same breadth (first-doors.json).
//
// .660 is the clear opening. The leaf stands in a rebate and is a few millimetres broader (fittings.mjs, LET).
// The middle of each door stays where it was, for hinges, ways and numbers are looked up by it.
// Left out: doors a photograph measures, baths and closets, stores, the wheelhouse and its rooms, and all
// other decks: fresh/out/walk2/answers/door-widths.md has the table for those.
export const BREADTH = .660;
export const CABIN = /^boat-(unnumbered-stateroom|(first|second|third|fourth|fifth|sixth|chief)-officer$|pilot$|captain-(sitting|bedroom)$|wireless-bedroom$)/;
const E3 = v => Math.round(v * 1e3) / 1e3, same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < .004;

// Changes the walls in place; gives back the doors changed.
export function standardDoors(houses) {
  const walls = houses.boat.walls, out = [];
  for (const w of [...walls]) {
    if (w.opening?.type !== 'door' || !(w.shared ?? [w.room]).some(r => CABIN.test(r)) || /photograph|^st0/.test(w.opening.status ?? '')) continue;
    const l = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]), cut = (l - BREADTH) / 2; if (cut < .002) continue;
    const u = [(w.q[0] - w.p[0]) / l, (w.q[1] - w.p[1]) / l], k = Math.abs(u[1]) > .5 ? 1 : 0, was = {p: w.p, q: w.q}, {opening, ...blank} = w;
    w.p = [E3(w.p[0] + u[0] * cut), E3(w.p[1] + u[1] * cut)]; w.q = [E3(was.q[0] - u[0] * cut), E3(was.q[1] - u[1] * cut)];
    w.opening = {...opening, start: Math.min(w.p[k], w.q[k]), end: Math.max(w.p[k], w.q[k]), breadth: 'Olympic sale, 1935, lot 4198: inferred'};
    // The wall beside it grows by as much; where the door stood in a corner a piece of wall is put there.
    for (const [end, now] of [[was.p, w.p], [was.q, w.q]]) {
      const v = walls.find(v => v !== w && !v.opening && v.room === w.room && (same(v.p, end) || same(v.q, end)) && Math.abs((v.q[0] - v.p[0]) * u[1] - (v.q[1] - v.p[1]) * u[0]) < .004);
      if (v) v[same(v.p, end) ? 'p' : 'q'] = now; else walls.splice(walls.indexOf(w) + (end === was.q ? 1 : 0), 0, {...blank, p: end === was.p ? end : now, q: end === was.p ? now : end});
    }
    out.push({room: w.room, was: E3(l), at: [(w.p[0] + w.q[0]) / 2, (w.p[1] + w.q[1]) / 2]});
  }
  return out;
}
