// Tables, benches and chairs of the third-class rooms, laid by photographs of Olympic.
// No plan of either ship draws them: NARA 5722336 and Plate V leave these rooms empty.
// Plain data. plan.mjs puts it in the place of the earlier proposal.
const PI = Math.PI, E3 = v => Math.round(v * 1000) / 1000;
const SIZE = {refectory4: [2.24, .60, .795], refectory6: [3.54, .60, .795], spindle: [.476, .476, .901], settle: [1.905, .611, .992], cards: [.86, .67, .765]};
// Room of one seat, by the screws of the first row of RMG 20506: y 6.762, 7.420, 8.066.
export const SEAT = {refectory4: .65, refectory6: .65};
// Middle of a chair from the middle of a long table: the same screws, x 133.63 to 133.69,
// abaft a table whose middle stands at 134.05. The chairs are pushed well in.
const FROM_TABLE = .40;
// The chairs are screwed down, their legs a little askew to the row and their seats turned on
// them, no two neighbours alike (20506: legs and seat 40 degrees apart in one, within 24 in the
// rest). [legs, seat] in degrees from square to the table; which chair has which is chance.
const ASKEW = [[-14, 4], [9, -6], [-3, 10], [18, 2], [-21, -5], [5, 7], [-9, -11], [34, -4], [12, 5]];
const loose = (n, x, y) => { const [legs, seat] = ASKEW[(n * 5 + Math.floor(Math.abs(x * 7 + y * 3))) % ASKEW.length], own = 3 * Math.sin(n * 12.9898 + x * 78.233 + y * 37.719); return {askew: E3((legs + own) * PI / 180), seat: seat - legs}; };
export const SALOONS = 473; // seats of both saloons, The Shipbuilder, June 1911

// `face` is the way the front looks, 0 forward and a quarter turn to port.
function room(parent, floor) {
  const list = [], count = {};
  const put = (kind, x, y, face, more = {}) => { const [length, breadth, height] = SIZE[kind], n = count[kind] = (count[kind] ?? 0) + 1; list.push({kind, x: E3(x), y: E3(y), z: E3(floor(x)), length, breadth, height, angle: E3(face - PI / 2), parent, id: `${parent[0].toUpperCase()}/${parent}/${kind}-${n}`, ...kind === 'spindle' && loose(n, x, y), ...more}); };
  return {list, put};
}

// Dining saloons on F: RMG 20506, the forward one to starboard, looking forward. The camera
// was found from the seven posts, the casing and the coal casing by the bulkhead (NARA).
//   A row of four seats a side beside the casing: seven tables, 2.17 apart.
//   A gangway with the posts on its outer edge.
//   Tables of about six a side from there to the ship's side: five, 2.55 apart, on their own
//   pitch. A sixth abreast of the after bulkhead would stand in the air escape of the plan.
//   In the corner of the casing one table fore and aft.
// Port is the mirror of starboard and the after saloon that of the forward one, as far as its
// length allows: inferred. So laid they seat 472; the book has 473.
const INNER = 7.74, OUTER = 9.30 + 1.77, NOOK = 5.30, DIVISION = 131.674;
export const SALOON = {
  'f-third-dining-forward': {inner: [134.05, 136.22, 138.39, 140.56, 142.73, 144.90, 147.07], outer: [136.30, 138.86, 141.41, 143.97, 146.52], nook: ['refectory6', 135.03]},
  'f-third-dining-aft': {inner: [129.30, 127.13, 124.96, 122.79, 120.62], outer: [129.60, 127.05, 124.50, 121.95, 119.40], nook: ['refectory4', 128.95]},
};
export function saloon(id, floor) {
  const {list, put} = room(id, floor), {inner, outer, nook} = SALOON[id];
  const table = (kind, x, y, along) => { // along: 0 fore and aft, 1 athwart
    put(kind, x, y, along ? PI : PI / 2); const n = +kind.at(-1); // four or six a side
    for (const k of [-1, 1]) for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * SEAT[kind]; along ? put('spindle', x + k * FROM_TABLE, y + u, k > 0 ? PI : 0) : put('spindle', x + u, y + k * FROM_TABLE, -k * PI / 2); }
  };
  for (const s of [-1, 1]) { for (const x of inner) table('refectory4', x, s * INNER, 1); for (const x of outer) table('refectory6', x, s * OUTER, 1); table(nook[0], nook[1], s * NOOK, 0); }
  // The one seat that is over: at the head of a table, as the earlier proposal had it.
  if (id === 'f-third-dining-forward') put('spindle', nook[1] - 1.77 - .30, NOOK, 0);
  return list;
}

// General room and smoking room on C: RMG 20507, the smoking room of Olympic, looking aft,
// and Fig. 119, the general room, looking forward. Both show the two girders with their
// posts, a double bench under each, benches round the walls, and square tables served by a
// bench and two or three chairs. Tables stand where RMG 20507 has them, within .3.
//
// The lines of the girders (board #2609). RMG 20507 gives how far they stand apart, 4.21 +-.04 by
// the floor, 4.25 on the after wall, 4.25 to 4.36 by the posts alone; not where they stand. The
// inner one lies along the side of the stair of Titanic's plan, 2.84 (Fig. 119: 2.8 and 2.9), so
// the outer one is at 7.04: the camera of the set has 7.035 by itself, the first reading had 7.1.
// It stood at 6.87, half way to the 6.7 of Fig. 119, and all that was read from it stood .17 too
// far in: with 7.04 the lining is .30 inside the plating, as in every other room, and the box
// on the middle line .85, as on the plan.
export const POSTS = {inner: {y: 2.84, frames: ['135A', '132A', '129A']}, outer: {y: 7.04, frames: ['135A', '132A', '129A', '126A']}};
export const BENCH = {[POSTS.inner.y]: [9.50, 14.12, 3], [POSTS.outer.y]: [9.50, 16.37, 4], half: .36};
// The panelling at the ship's side leans out with the plating, as RMG 20507 has it: .142 to
// .156 in 1 beside the after wall, .085 to .106 farther forward; the plating behind leans .166
// there and .07 at the forward wall. It stands `in` = .30 (+-.1) inside the plating at the height of
// the rail. [x, distance from the middle line at the floor, lean], straight from end to end.
export const SIDE = {in: .30, rail: .97, after: [7.696, 10.30, .16], fore: [18.57, 11.57, .07]};
export const sideAt = x => { const [a, b] = [SIDE.after, SIDE.fore], t = (x - a[0]) / (b[0] - a[0]); return {y: a[1] + (b[1] - a[1]) * t, lean: a[2] + (b[2] - a[2]) * t}; };
export function social(id, floor) {
  const {list, put} = room(id, floor), s = id === 'c-3general' ? -1 : 1, white = s < 0, out = s * PI / 2;
  const bench = (x, y, face, more) => put('settle', x, s * y, face, more);
  for (const {y} of [POSTS.inner, POSTS.outer]) { const [a, b, n] = BENCH[y], l = (b - a) / n; for (let i = 0; i < n; i++) for (const k of [-1, 1]) bench(a + l * (i + .5), y + k * BENCH.half, k * out, {length: l}); }
  // Along the walls. After wall: clear of the door to the lavatories in the smoking room, of
  // the piano in the general room. Forward wall and side: Fig. 119.
  for (const y of white ? [5.2, 7.12, 9.04] : [3.4, 5.32, 7.24, 9.16]) bench(8.02, y, 0);
  for (const y of [5.6, 7.52, 9.44]) bench(18.24, y, PI);
  for (const x of [9.9, 11.82, 13.74]) bench(x, .40, out);
  // The benches at the side stand with their back feet to the panelling.
  const slant = Math.atan((SIDE.fore[1] - SIDE.after[1]) / (SIDE.fore[0] - SIDE.after[0]));
  // Abaft they come up to the front of the bench on the after wall; second.mjs lets the two run
  // into each other there, as in RMG 20507.
  for (const [x, length] of [[9.335, 1.995], [11.31], [13.24], [15.17], [17.03]]) bench(x, sideAt(x).y - .315, -out + s * slant, length && {length});
  // The four tables of RMG 20507 by the corners of their tops, .74 high, and the feet of their
  // chairs on the floor, all within .1 but the farthest, x within .25. Each chair stands where
  // it was found: [forward, outboard] of the middle of its table. A table on one foot reaches
  // over the edge of the bench beside it, by .2 at 11.17.
  const table = (x, y, chairs = [[-.68, 0], [.68, 0]]) => { put('cards', x, s * y, PI / 2); for (const [u, v] of chairs) put('spindle', x + u, s * (y + v), Math.abs(u) > Math.abs(v) ? (u < 0 ? 0 : PI) : -Math.sign(v) * out); };
  table(12.95, 8.14, [[-.74, .10], [.67, .03]]); table(11.17, 9.90, [[-.45, -.21], [1.16, .04], [.41, -.74]]);
  table(14.53, 10.24, [[-.68, -.09], [.16, -.69]]); table(8.65, 9.52,[[.75, -.05], [-.11, -.80]]); // read at -.14, which is .03 into the bench; x there is good to .25
  // Behind the camera, inferred.
  table(16.55, 10.37, [[.68, 0]]);
  for (const x of [9.9, 12.4, 15.0]) table(x, 5.35); table(11.2, 3.93);
  return list;
}
