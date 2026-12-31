// Doors that let nobody through, mended after the original plans.
//
// In the first whole ship sixteen doors stopped the walker (crew/stuck-doors.mjs). These stood
// where the plan data had only inferred a door, or had read a shaft, a lift or a passage as part
// of a room. Plates IV and V are The Shipbuilder's of 1911; A and B are Titanic's own (NARA).
// Rooms keep their ids, since many lists name them. plan.mjs calls this once, after markHinges().
// tests/fresh-room-doors.test.js asks the plan for the same causes everywhere.
const IV = 'The Shipbuilder 1911, Plate IV', V = 'The Shipbuilder 1911, Plate V', NARA = 'NARA, Titanic';
const E3 = v => Math.round(v * 1e3) / 1e3, near = (a, b) => Math.abs(a - b) < .004;

// A blank or pierced wall on x or y = at (k = 1: along y) from a to b.
function wall(walls, shared, k, at, a, b, opening) {
  const pt = v => k ? [at, E3(v)] : [E3(v), at], add = (p, q, more) => { if (q - p > .001) walls.push({room: shared[0], p: pt(p), q: pt(q), shared, ...more}); };
  if (!opening) return add(a, b);
  const {from, to, ...o} = opening; add(a, from); add(from, to, {opening: {type: 'door', start: from, end: to, sill: 0, height: 2.02, ...o}}); add(to, b);
}
// Takes the pieces out that part exactly these rooms on that line, and says from where to where they ran.
function take(walls, shared, k, at) {
  const names = [...shared].sort().join(), of = walls.filter(w => [...(w.shared ?? [w.room])].sort().join() === names && near(w.p[1 - k], at) && near(w.q[1 - k], at));
  if (!of.length) throw Error(`room-doors: no wall of ${names} at ${at}`);
  for (const w of of) walls.splice(walls.indexOf(w), 1);
  const v = of.flatMap(w => [w.p[k], w.q[k]]); return [Math.min(...v), Math.max(...v), of[0].shared ?? [of[0].room], of.find(w => w.opening)?.opening];
}
// The same wall with its opening elsewhere, or with none.
function rehang(walls, shared, k, at, opening) { const [a, b, names, old] = take(walls, shared, k, at); wall(walls, names, k, at, a, b, opening && {...old?.hinge && {hinge: old.hinge}, ...opening}); }
function outline(H, id, ring, more) { const r = H.rooms.find(r => r.id === id), X = ring.map(p => p[0]), Y = ring.map(p => p[1]); Object.assign(r, {ring, a: Math.min(...X), b: Math.max(...X), lo: Math.min(...Y), hi: Math.max(...Y)}, more); }

export function roomDoors({boat, A, B, D, E, F}) {
  const item = (H, id) => { const i = H.items.find(i => i.id === id); if (!i) throw Error('room-doors: no ' + id); return i; };

  // Boat deck, engineers' smoking room: house-plan.mjs has a door at x 99.55, where the plan data
  // put an armchair. It goes forward of the door, under the window. Both places are inferred.
  item(boat, 'boat/engineers-smoking/armchair-4').x = 100.55;

  // A, starboard cloak room: the leaf hangs beside the partition of the stair, and the wall ends in
  // a round corner. The plan data had the opening run into the round.
  rehang(A.walls, ['a-starboard-cloakroom-adjoining-lounge'], 1, 111.419, {from: -7.925, to: -7.275, status: 'measured', source: NARA});

  // B, wardrobe rooms of B-69 and B-70: their doors stay as narrow as the plan data has them. White
  // Star's plan draws the bed against that wall, and a wardrobe is reached into, not walked through.

  // D, after end of the second-class entrance: all three cells are lettered V. No closet, no door.
  rehang(D.walls, ['d-second-hall', 'd-second-wc'], 1, 56.506, null);
  Object.assign(D.rooms.find(r => r.id === 'd-second-wc'), {name: 'Lobby vent · middle', purpose: 'ventilation trunk', source: IV});
  D.items.splice(D.items.indexOf(item(D, 'D/d-second-wc/wc-1')), 1);

  // D, infectious hospitals: two rooms with a partition between them, each with its door in the wall under
  // the head of the stairs; the attendant's door is in his after wall. The plan data had inferred one door at
  // x 70.64 and one at y -8.45. The sheet lies .50 abaft of ours and .13 to starboard here, read on the walls
  // next to them. There is no NARA sheet of D. Furniture is not drawn: one bed and one basin in each, inferred.
  {
    const aft = 'd-hospital-iso', fore = 'd-hospital-iso-forward', att = 'd-hospital-attendant', X = 67.79, r = D.rooms.find(r => r.id === aft), read = {status: 'measured', source: IV};
    const [, b] = take(D.walls, [aft], 0, -10.66), x0 = 66.976;
    wall(D.walls, [aft], 0, -10.66, x0, X, {from: 67.06, to: 67.64, ...read}); wall(D.walls, [fore], 0, -10.66, X, b, {from: 67.90, to: 68.48, ...read});
    const [lo, hi] = take(D.walls, [aft], 1, b); wall(D.walls, [fore], 1, b, lo, hi);
    // The ship's side runs on behind both; the plan data has no wall there.
    const side = r.ring.find(p => near(p[0], 67.693)), next = r.ring.find(p => near(p[0], 70.525)), y = E3(side[1] + (next[1] - side[1]) * (X - side[0]) / (next[0] - side[0]));
    wall(D.walls, [aft, fore], 1, X, y, -10.66);
    D.rooms.push({...r, id: fore, name: 'Infectious hospital · forward'});
    outline(D, fore, [[X, -10.66], [b, -10.66], [b, lo], next, [X, y]], {source: IV});
    outline(D, aft, [[64.743, -10.14], [x0, -10.14], [x0, -10.66], [X, -10.66], [X, y], side, [64.743, -13.733]], {name: 'Infectious hospital · aft', source: IV});
    const bed = item(D, `D/${aft}/bed-2`), basin = item(D, `D/${aft}/wash-4`); Object.assign(bed, {id: `D/${fore}/bed-1`, parent: fore});
    D.items.push({...basin, id: `D/${fore}/wash-2`, parent: fore, x: 68.18}); basin.x = 67.38;
    rehang(D.walls, [att], 0, -8.449, null); rehang(D.walls, [att], 1, 71.344, {from: -9.62, to: -8.97, ...read});
    item(D, `D/${att}/berth-1`).x = 73.95; // it stood before the door
    D.leaves.push({...D.leaves.find(l => l.room === aft), room: fore});
  }

  // E, second-class baths aft: the shaft V stands against their forward wall, the passage runs along
  // the after one. The plate draws no leaves: which part of the after wall is inferred, clear of the bath.
  for (const [n, from] of [-2.841, -1.421, .049, 1.569].entries()) rehang(E.walls, ['e-aft-bath-' + n], 1, 53.742, {from, to: E3(from + .6), status: 'inferred', source: IV});
  for (let n = 0; n < 4; n++) rehang(E.walls, ['e-aft-bath-' + n], 1, 55.783, null);

  // E, the cell in the engineers' office: a box without a door, the goods lift to their pantry
  // (ways-plan.mjs, LIFTS). Instead of a door it has the hatch of the landing.
  rehang(E.walls, ['e-engineers-office', 'e-engineers-office-small-unlabelled-cell'], 0, 11.56, {type: 'loading', from: 84.36, to: 84.90, sill: .70, height: .80, status: 'inferred', source: IV});
  Object.assign(E.rooms.find(r => r.id === 'e-engineers-office-small-unlabelled-cell'), {name: 'Lift to the engineers’ pantry', purpose: 'food lift enclosure', source: IV});

  // E, stewards' closets: a frame of the ship's side, .22 deep, left .47 in the outermost. Its partition
  // goes .07 inboard, which is within the breadth of the line on the plate.
  {
    const one = 'e-stewards-wc-aft-large-1', two = 'e-stewards-wc-aft-large-2', y = 13.149, X = 117.477, [a, b, names] = take(E.walls, [one, two], 0, 13.219);
    wall(E.walls, names, 0, y, a, b); const [, side] = take(E.walls, [one], 1, X), [low] = take(E.walls, [two], 1, X);
    wall(E.walls, [one], 1, X, y, side, {from: 13.18, to: 13.74, status: 'inferred', source: IV}); wall(E.walls, [two], 1, X, low, y, {from: 12.484, to: 13.084, status: 'inferred', source: IV});
    const move = (id, f) => { const r = E.rooms.find(r => r.id === id); outline(E, id, r.ring.map(([p, q]) => [p, near(q, 13.219) ? y : q])); f(item(E, `E/${id}/wc-1`)); };
    move(one, i => { i.y = E3(i.y - .07); }); move(two, i => { i.y = E3(i.y - .035); });
  }

  // F, hot air tanks: the leaf is in the starboard wall, at its forward end. Ours opened forward, behind a canvas chair.
  rehang(F.walls, ['f-hot-air', 'f-turkish-temperate'], 1, 152.763, null);
  rehang(F.walls, ['f-hot-air', 'f-turkish-temperate'], 0, -8.929, {from: 152.05, to: 152.70, status: 'measured', source: V});

  // F, chief engineer: a short passage leads from the lobby past his lavatory to his door, and the
  // strip abaft his room, down to the ship's side, belongs to the two assistant third engineers. The
  // plate has the passage .55 wide; .70 lets a door stand at its end.
  {
    const two = 'f-two-assistant-third-engineers-quarters', chief = 'f-chief-engineer-quarters', lav = 'f-chief-engineer-lavatory', W = F.walls, p = 98.701, q = 99.401, y0 = -9.077, y1 = -11.164, x0 = 95.869, x1 = 96.852, side = -14.02;
    for (const [s, k, at] of [[[two], 0, y0], [[two, chief], 0, y1], [[two, lav], 1, q], [[two, chief], 1, x1], [[two, chief], 0, -13.203], [[chief], 1, x0], [[two], 1, x0], [[lav], 0, y0]]) take(W, s, k, at);
    wall(W, [two], 0, y0, x0, p); wall(W, [two], 1, p, y1, y0); wall(W, [two, chief], 0, y1, x1, p); wall(W, [two, chief], 1, x1, side, y1);
    wall(W, [two], 1, x0, side, y0, {from: -10.539, to: -9.825, status: 'symbol'});
    wall(W, [chief], 0, y1, p, q, {from: 98.731, to: 99.371, status: 'measured', source: V});
    wall(W, [lav], 1, q, y1, y0, {from: -10.20, to: -9.55, status: 'measured', source: V}); wall(W, [lav], 0, y0, q, 102.413);
    outline(F, two, [[x0, y0], [p, y0], [p, y1], [x1, y1], [x1, side], [x0, -14.019]], {source: V});
    outline(F, chief, [[x1, y1], [102.413, y1], [102.413, -14.021], [99.141, side], [x1, side]], {source: V});
    // What stood in the passage or before the new door moves aside: places inferred.
    Object.assign(item(F, `F/${two}/desk-3`), {x: 98.126, y: -10.45}); item(F, `F/${two}/wardrobe-4`).x = 97.235; F.items.find(i => i.parent === chief && i.kind === 'settee').x = 100.44;
  }

  // The plan data lists the leaves once more beside the walls; the signs over the doors go by them.
  // A leaf whose door has moved goes to the nearest door of its room, and without a door it goes.
  for (const H of [A, B, D, E, F]) H.leaves = H.leaves.filter(l => {
    const doors = H.walls.filter(w => w.opening?.type === 'door' && (w.shared ?? [w.room]).includes(l.room)).map(w => { const k = near(w.p[0], w.q[0]) ? 1 : 0, c = [E3((w.p[0] + w.q[0]) / 2), E3((w.p[1] + w.q[1]) / 2)]; return {k, c, w: E3(Math.abs(w.q[k] - w.p[k])), off: Math.hypot(c[0] - l.cx, c[1] - l.cy)}; }).sort((a, b) => a.off - b.off);
    if (!MOVED.has(l.room) || doors[0]?.off < .01) return true; if (!doors.length) return false;
    const {k, c, w} = doors[0], hung = [...c]; hung[k] = E3(c[k] - l.hinge * (w / 2 - .088)); Object.assign(l, {x: hung[0], y: hung[1], cx: c[0], cy: c[1], dx: 1 - k, dy: k, width: w}); return true;
  });
}
const MOVED = new Set(['a-starboard-cloakroom-adjoining-lounge', 'd-second-wc', 'd-hospital-iso', 'd-hospital-iso-forward', 'd-hospital-attendant', 'e-engineers-office-small-unlabelled-cell', ...[0, 1, 2, 3].map(n => 'e-aft-bath-' + n), 'e-stewards-wc-aft-large-1', 'e-stewards-wc-aft-large-2', 'f-hot-air', 'f-chief-engineer-quarters', 'f-chief-engineer-lavatory']);
