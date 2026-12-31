// How the boats left the ship. The timetable, with where each time is from, and
// from it the place of every boat, arm and fall at any moment of the night.
//
//   const L = launch(berths, poseAt);      berths: boats.mjs, `night` of what is set down
//   L.boat(7, 3700)                        -> where she is, how her arms and falls stand
//
// Plain sums, read by the page (app/works.ts), by the build and by the tests.
// Nothing is remembered from one call to the next, so the night may be entered
// anywhere and played backwards. What depends on the sea, the moment a boat
// floats, is worked out once, when the flood is known.
//
// Seconds since she struck, 11.40 pm. Ship's axes: x forward, y to port, z up,
// metres; they lie over with the ship. `pose` of the flood: the sea stands at
// level + trim * (x - 129.54) + list * y.
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), unit = a => mul(a, 1 / len(a));
const RAD = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { const k = clamp(t); return k * k * (3 - 2 * k); };

// --- when -----------------------------------------------------------------------
const h = (hour, min, s = 0) => ((hour < 12 ? hour + 24 : hour) * 60 + min - (23 * 60 + 40)) * 60 + s; // h(0, 40): 12.40 am
export const at = h;
export const SOURCES = {
  study: 'Fitch, Layton and Wormstedt, Titanic: The Lifeboat Launching Sequence, A New Study, v. 1.3, April 2026',
  report: 'British report 1912, table of the boats: when each left the ship',
  first: 'Wormstedt, Fitch and Behe, The Lifeboat Launching Sequence Re-Examined, 2001, as kept up on their site',
};
// `leave`: she began to go down, by the study; `report`: the time of the British
// inquiry. `sure`: how far the time may be out, in minutes, our own judgement from
// how far the two and the witnesses differ. `strip`: cover off and gripes let go;
// `out`: the crank is first turned. No witness gives these for each boat; they are
// spread over what is known: uncovering from 0.05, swinging out 0.20 to 0.45.
// `raise`: the sides of a collapsible go up, before she is hooked on: Lightoller
// q13984, "we lifted the gunwale of the boat, which opens it up, hooked on the
// tackles, put it over the side". When, and that it took RAISING seconds, is ours.
// `deck`: loaded level with the boat deck, or with A. `stops`: she hangs still
// `high` metres over the sea or `below` metres under where she was loaded, `secs`
// long. `tilt`: [seconds after leaving or 'high' m, degrees her bow is up].
// `hold`: seconds afloat before the falls are off. `way`: where she is rowed, metres
// from midships forward and from the middle line outward; `rests`: [after m, secs].
export const TIMES = {
  7: {strip: h(0, 12), out: h(0, 22), leave: h(0, 40), report: h(0, 45), sure: 3, hold: 25, way: [[45, 32], [66, 106]], rests: [[20, 900]],
    how: 'The first. Lowered at one end by Murdoch’s order, at the other by Evans; no trouble', who: 'Jewell q100 to 165: pulled about 20 yards off and lay there, later beside boat 5'},
  5: {strip: h(0, 13), out: h(0, 24, 30), leave: h(0, 43), report: h(0, 55), sure: 3, hold: 30, way: [[58, 40], [79, 106]], rests: [[92, 1500]], tilt: [[20, 0], [32, 3.4], [55, 3.2], [75, -3.4], [105, -3], [125, 0]],
    how: 'One end went first, then the other, so that those within feared to be tipped out', who: 'Pitman q15025: about 100 yards off; Crowe and Dr Dodge’s wife for the jerks'},
  3: {strip: h(0, 14), out: h(0, 27), leave: h(0, 55), report: h(1, 0), sure: 5, hold: 25, way: [[70, 45], [105, 150]], tilt: [[40, 0], [55, 2.2], [80, -2], [105, 0]],
    how: 'Lowered in jerks', who: 'Moore, American inquiry; Mrs Hays'},
  8: {strip: h(0, 14, 30), out: h(0, 26), leave: h(1, 0), report: h(1, 10), sure: 7, hold: 30, way: [[60, 40], [420, 700], [700, 1300]],
    how: 'Went before boat 6. Told to pull for the light on the port bow, land there and come back', who: 'Jones and Crawford, American inquiry'},
  1: {strip: h(0, 9), leave: h(1, 5), report: h(1, 10), sure: 5, hold: 25, way: [[105, 60], [175, 200], [170, 390]], stops: [{below: 6.2, secs: 330}],
    how: 'Hung up on a wire guy below B deck, which was cut; about ten minutes to the water', who: 'Symons q11445 to 11501, 11798: 200 yards, then a quarter of a mile; Stengel'},
  6: {strip: h(0, 15), out: h(0, 23, 30), leave: h(1, 10), report: h(0, 55), sure: 10, hold: 40, way: [[75, 55], [330, 420], [560, 860]], stops: [{below: 5.5, secs: 75}], tilt: [[20, 0], [35, 3.6], [60, 3.2], [80, -3.4], [100, 0]],
    how: 'Jerked, bow up and then stern up; stopped below the deck while Major Peuchen climbed down a fall. The report has her third, the study seventh', who: 'Peuchen and Hichens, American inquiry'},
  16: {strip: h(0, 17), out: h(0, 30), leave: h(1, 20), report: h(1, 35), sure: 7, hold: 25, way: [[-90, 60], [-60, 390]],
    how: 'The first of the four after boats to port; quietly', who: 'Archer, American inquiry; Morris q5335, a quarter of a mile'},
  14: {strip: h(0, 17, 30), out: h(0, 32, 30), leave: h(1, 25), report: h(1, 30), sure: 5, hold: 14, drop: 1.5, way: [[-55, 45], [-46, 146]],
    how: 'Three shots along the side as she went. Her fore end reached the sea, the after fall was twisted and hung; Lowe threw the lever and she dropped about five feet', who: 'Scarrott q383 to 406, Lowe q15840 to 15853: about 150 yards off'},
  12: {strip: h(0, 18), out: h(0, 35), leave: h(1, 30), report: h(1, 25), sure: 5, hold: 30, way: [[-48, 48], [-70, 150]],
    how: 'No trouble but in letting go of the falls', who: 'Poingdestre q2991: about 150 yards; Clench'},
  9: {strip: h(0, 16), out: h(0, 29), leave: h(1, 32), report: h(1, 20), sure: 5, hold: 25, way: [[-40, 45], [-52, 190]],
    how: 'The first of the after boats to starboard', who: 'Haines, Wheat; the study moved her from 1.30'},
  11: {strip: h(0, 16, 30), out: h(0, 31, 30), deck: 'A', lower: h(1, 12), leave: h(1, 35), report: h(1, 25), sure: 3, hold: 45, way: [[-50, 50], [-70, 390]], tilt: [['high', 6, 0], ['high', 4.5, -3.4], ['high', 1.5, -3], ['high', .3, 0]],
    how: 'Loaded from A deck. The after block jammed and the outflow of a pump came near to filling her', who: 'Wheat q13189, Mackay q10800: a quarter of a mile'},
  13: {strip: h(0, 17), out: h(0, 34), deck: 'A', lower: h(1, 14), leave: h(1, 37), report: h(1, 35), sure: 4, stops: [{high: 3.2, secs: 24}], hold: 72, drift: [-6.6, 14, 50], way: [[-105, 70], [-130, 560]],
    how: 'Stopped over the outflow of the condensers and held off with oars. Afloat, it washed her aft under boat 15 with her falls still fast; they were cut', who: 'Barrett q2148 to 2176, Beesley, Lee q2553: a quarter to half a mile'},
  15: {strip: h(0, 17, 30), out: h(0, 36, 30), deck: 'A', lower: h(1, 16), leave: h(1, 38), report: h(1, 35), sure: 4, over: 13, hold: 30, way: [[-125, 60], [-150, 330]],
    how: 'Begun half a minute to a minute after 13, stopped by shouts about two feet over her', who: 'Barrett, Beesley; Hart q10010; Cavell q4336'},
  2: {strip: h(0, 9, 30), leave: h(1, 42), report: h(1, 45), sure: 3, hold: 40, way: [[40, 34], [-60, 32], [-134, 40], [-166, 8], [-150, -40], [-190, -190], [-240, -560]],
    how: 'Some trouble with the falls. Rowed aft along the port side and round the stern', who: 'Boxhall q15430 to 15467: about half a mile. The study moved her from 1.45, since she would else have had no time for it'},
  10: {strip: h(0, 18, 30), out: h(1, 37), leave: h(1, 50), report: h(1, 20), sure: 8, hold: 60, way: [[-20, 45], [-58, 186]],
    how: 'Swung out only when Murdoch came over to port; hung 2 1/2 feet or more off the edge of the deck. The report has her half an hour earlier: the largest difference', who: 'Evans and Buley, American inquiry; Burke; the study'},
  4: {strip: h(0, 15, 30), out: h(0, 21), deck: 'A', lower: h(0, 33), leave: h(1, 50), report: h(1, 55), sure: 5, hold: 30, way: [[30, 38], [-40, 48], [-112, 34], [-92, 120], [-84, 158]], rests: [[178, 420]],
    how: 'Lowered to A deck about 0.35 and waited there more than an hour behind the closed windows. Only some 20 feet to the sea; she went aft to an open door for more hands', who: 'Lightoller q13915 on, Hemming, Ranger, Mrs Ryerson'},
  C: {strip: h(1, 34), raise: h(1, 35, 30), hook: h(1, 41), out: h(1, 46), leave: h(2, 0), report: h(1, 40), sure: 5, hold: 30, falls: 1, rub: true, way: [[76, 40], [92, 140]],
    how: 'In the davits of boat 1. The list to port laid her against the side and her strake caught on the rivets all the way down; a good five minutes', who: 'Rowe, American inquiry; Woolner; Ismay q18554'},
  D: {strip: h(1, 43), raise: h(1, 44, 30), hook: h(1, 50), out: h(1, 55), leave: h(2, 5), report: h(2, 5), sure: 3, hold: 25, falls: 2, way: [[66, 60], [-30, 128], [-60, 134]],
    how: 'In the davits of boat 2. Ten to fifteen feet to the sea; two men jumped into her from A deck', who: 'Lucas q1549 to 1562: 100, then 150 yards; Woolner; Hardy'},
  A: {slide: h(2, 8), leave: h(2, 15), report: h(2, 20), sure: 3, roof: true, way: [[62, 40], [58, 75]],
    how: 'Slid from the roof bow first over planks and dragged to boat 1’s falls. The sea came over the deck before she could be hooked; she floated off upright, her sides not raised', who: 'Weikman, Mellors, Brown q10530 on; hooked on or not: they differ'},
  B: {slide: h(2, 10), leave: h(2, 15), report: h(2, 20), sure: 3, roof: true, over: true, way: [[64, 24], [60, 34]],
    how: 'Fell from the roof upside down on the port deck and floated off so. The fall of the first funnel threw her about 20 feet clear', who: 'Lightoller q14035 to 14054, Bride'},
};
// Metres a second: the study reckons 5 to 6 minutes at the least for 60 ft with a
// purchase of six parts, .05 to .06. Ends of the lowering are eased.
export const RAISING = 180, RATE = .06, HAUL = .25, PULL = .72, DRIFT = .02;
// The collapsible's from its own lines, for the boat (about 1.2 t, our estimate)
// and some 28 people in her: 3.2 t. With all 47 she would draw .39, and her deck
// is at .41. A, with water a foot deep in her (Abelseth), lay to her deck; B upside
// down, to the fender by the photograph, .26 from the top of the folded rail.
export const DRAUGHT = {lifeboat: .56, cutter: .48, collapsible: .32, A: .43, B: .26};
export const draught = b => DRAUGHT[b.id] ?? DRAUGHT[b.kind];
export const TURN = 27 / 60; // of the crank in a second (Pitman: out in about two minutes)

// --- the sea about her ------------------------------------------------------------
// The sea's own axes, seen from the ship. The page ties its views from outside to
// the sea in the same way (app/main.ts, afloat), about a point amidships.
const HEAD = 129.54, MID = 134;
export const LEVEL = {level: 10.35, trim: 0, list: 0};
export function water(p) {
  const l = Math.hypot(p.trim, p.list, 1), U = [-p.trim / l, -p.list / l, 1 / l], k = Math.hypot(1, U[0] / U[2]), X = [1 / k, 0, -U[0] / U[2] / k], Y = cross(U, X);
  return {U, X, Y, O: [MID, 0, p.level + p.trim * (MID - HEAD)], over: q => dot(sub(q, [MID, 0, p.level + p.trim * (MID - HEAD)]), U)};
}

// --- all boats ----------------------------------------------------------------------
// `list`: what berthData() in boats.mjs gives, one for each boat:
//   {id, side, kind, hooks: [x, z], size: [beam, depth, keel], rest: {p, turn, trim}, at: {boat, A},
//    skin: [[z, half breadth], ...], ends: [{o, turn, ring, eye, home, out, in, ways}]}
// `ways`: [[turns of the crank, x, z of the head, rise of the block], ...].
export function launch(list, poseAt) {
  const by = new Map(list.map(b => [String(b.id), b])), made = new Map(), P = t => poseAt(Math.max(0, t));
  const get = id => { const k = String(id); if (!made.has(k)) made.set(k, TIMES[k].roof ? floated(by.get(k), P) : hung(by.get(k), P, get, by)); return made.get(k); };
  return {has: id => by.has(String(id)), of: get, ids: [...by.keys()], boat: (id, t) => get(id).at(t), crank: (id, t) => crank(by.get(String(id)), t), end: 10302};
}

// The way of a table [[in, out...], ...] by straight lines.
function line(T, x, j = 1) { const n = T.length - 1; if (x <= T[0][0]) return T[0][j]; if (x >= T[n][0]) return T[n][j]; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (T[m][0] <= x) a = m; else b = m; } return mix(T[a][j], T[b][j], (x - T[a][0]) / (T[b][0] - T[a][0])); }

// Turns of the crank at both davits of a boat at a time: at home as at sea, then
// out; the cutters' again in for the collapsible beside them, and out with it.
export function crank(b, t) {
  const T = TIMES[b.id], e = b.ends[0]; let at = e.home;
  const go = (from, to) => { at = mix(at, to, soft((t - from) / Math.max(4, Math.abs(to - at) / TURN * 1.06))); };
  if (T.out) go(T.out, e.out);
  const next = b.id === 1 ? TIMES.C : b.id === 2 ? TIMES.D : null; if (next) { if (t > next.hook - 210) go(next.hook - 210, e.in); if (t > next.out) go(next.out, e.out); }
  return at;
}
// How long that takes from one place of the arm to another.
const cranked = (a, b) => Math.max(4, Math.abs(a - b) / TURN * 1.06);

// Head of the davit at so many turns, in the ship, and how much the block has risen.
const head = (e, turns) => { const x = line(e.ways, turns, 1), z = line(e.ways, turns, 2), c = Math.cos(e.turn), s = Math.sin(e.turn), y = e.eye[1]; return {p: [e.o[0] + x * c - y * s, e.o[1] + x * s + y * c, e.o[2] + z], rise: line(e.ways, turns, 3)}; };

// A boat, or a collapsible, that went down in her falls.
function hung(b, P, get, by) {
  const T = TIMES[b.id], [hx, hz] = b.hooks, [beam, depth, keel] = b.size, low = draught(b), gear = T.falls ? by.get(String(T.falls)) : b, ends = gear.ends, top = keel + depth, out = [0, b.side, 0];
  const turned = T.out ? T.out + cranked(T.falls ? ends[0].in : ends[0].home, ends[0].out) : 0, arms = t => ends.map(e => head(e, crank(gear, t)));
  const fast = ends[0].eye[2] - ends[0].ring[2]; // from the head to the ring with the fall fast, arms as at sea
  // The section of the boat that may touch the side: half breadth and height over
  // the foot of the keel, on the side toward the ship, a strake's thickness out.
  const edge = [[beam / 2 + .05, top], [beam / 2 + .05, top - .16], [beam / 2 * .97, keel + depth * .6], [beam / 2 * .80, keel + depth * .16]];
  // Hanging: from the middle of her two hooks `long` metres down from the middle of
  // the two heads, her bow `tilt` up. `free`: 0 on her chocks as drawn, 1 plumb.
  function hang(t, long, tilt, free, W, shift = 0) {
    const [f, a] = arms(t), m = mul(add(f.p, a.p), .5), U = free < 1 ? unit(add(mul([0, 0, 1], 1 - free), mul(W.U, free))) : W.U, d = sub(f.p, a.p), flat = unit(sub(d, mul(U, dot(d, U)))), c = Math.cos(tilt * RAD), s = Math.sin(tilt * RAD);
    const X = add(mul(flat, c), mul(U, s)), Y0 = unit(cross(U, flat)), Z = cross(X, Y0); let M = add(add(m, mul(U, -long)), mul(flat, shift)), push = 0;
    if (t >= turned && b.skin) { // she lies against the side where the list swings her in
      for (let i = 0; i < 3; i++) { const foot = sub(M, mul(Z, hz)); let need = 0; for (const [y, z] of edge) { const q = add(foot, add(mul(Y0, -b.side * y), mul(Z, z))); need = Math.max(need, line(b.skin, q[2]) + .08 - q[1] * b.side); } if (need <= 1e-5) break; push += need; M = add(M, mul(out, need)); }
      push *= 1;
    }
    return frame(M, X, Y0, Z, push);
  }
  const frame = (M, X, Y, Z, push = 0) => ({M: {X, Y, Z, o: sub(M, mul(Z, hz))}, rings: [add(M, mul(X, hx)), sub(M, mul(X, hx))], push});
  // Length at which her keel is `over` the sea, at that tilt.
  function reach(t, over, tilt, W, shift) { let L = 6; for (let i = 0; i < 6; i++) L += W.over(hang(t, L, tilt, 1, W, shift).M.o) - over; return L; }
  const level = (t, z) => { let L = fast; for (let i = 0; i < 5; i++) { const q = hang(t, L, 0, 1, water(P(t))).M; L += q.o[2] + q.Z[2] * top - z; } return L; }; // gunwale level with a deck
  // On her chocks as drawn; the collapsibles C and D where they were stowed.
  const rest = (() => { const {p, turn, trim} = b.rest, c = Math.cos(trim * RAD), s = Math.sin(trim * RAD), X = [Math.cos(turn) * c, Math.sin(turn) * c, s], Y = [-Math.sin(turn), Math.cos(turn), 0], Z = cross(X, Y); return frame(add(p, mul(Z, hz)), X, Y, Z); })();

  // --- on her way down, once and for all --------------------------------------------
  const go = [], lean = []; let t = T.leave, start = turned + 8, L0;
  const slow = T.falls ? 0 : 1, first = T.deck === 'A' ? b.at.A : b.at.boat;
  // Lengths before she leaves: fall fast, then down till one can step in.
  const by_ = (t0, from, to, rate = RATE) => { const n = Math.abs(to - from) / rate + 2; go.push([t0, from], [t0 + n, to]); return t0 + n; };
  const lift = t => { const [f, a] = arms(t); return fast - (f.rise + a.rise) / 2; };
  if (T.falls) { // taken by the falls at the deck, hoisted, and out
    const q = [hangs(T.hook + 45), hangs(T.out)]; let z = by_(T.hook + 45, q[0], q[1] - .75, .035); start = Math.max(z, turned) + 4; by_(start, q[1] - .75, L0 = level(start + 20, first));
    function hangs(t) { const [f, a] = arms(t), m = mul(add(f.p, a.p), .5); return m[2] - (b.rest.p[2] + hz); }
  } else {
    if (!T.out) start = h(0, 50) + (b.id === 2 ? 1500 : 0); const a = lift(start); let z = by_(start, a, level(start + 20, b.at.boat)); L0 = go.at(-1)[1];
    if (T.deck === 'A') { L0 = level(T.lower + 40, b.at.A); by_(T.lower, go.at(-1)[1], L0); } void z; void slow;
  }
  // Down. Half a metre a time does the rope run and is held again; the ends are
  // not paid out alike, so she tips a little one way and the other.
  let L = L0, v = 0, wait = 0; const stops = (T.stops ?? []).map(s => ({...s})), dt = .5, wave = u => .75 * Math.sin(u / 5.3 + b.hooks[0] * b.at.boat) + .55 * Math.sin(u / 2.9 + b.at.A * 3), steps = [];
  let tiltAt = 0, touch = 0; const under = T.over && T.over !== true ? get(T.over) : null;
  const told = (u, over) => { let q = null; const S = T.tilt; if (!S) return null; if (S[0][0] === 'high') { const H = S.map(s => [-s[1], s[2]]); return line(H, -over); } q = line(S, u); return q; };
  go.push([t, L]); lean.push([t, 0]);
  for (let i = 0; i < 6000; i++) {
    const W = water(P(t)), over = W.over(hang(t, L, tiltAt, 1, W).M.o), u = t - T.leave, s = stops[0];
    let held = wait > 0; if (held) wait -= dt;
    if (s && !held && (s.high !== undefined ? over <= s.high : L - L0 >= s.below)) { stops.shift(); wait = s.secs; held = true; steps.push([t, s.secs]); }
    // Over another boat: two feet clear of her gunwale until she is out from under.
    if (under && t < under.gone + 20 && over < 2.05 + .61) { held = true; if (!steps.some(q => q[2])) steps.push([t, 0, 1]); }
    v += clamp((held ? 0 : RATE * (1 + .35 * Math.sin(L * 2 * Math.PI / .8))) - v, -.03 * dt, .02 * dt); L += v * dt; t += dt;
    const near = soft(over / 1.2), base = told(u, over), want = T.drop ? -soft((3.2 - over) / 2.2) * Math.asin(T.drop / (2 * hx)) / RAD : (base ?? 0) + wave(L) * near * soft(u / 15) * (base === null || base === 0 ? 1 : .3);
    tiltAt += clamp(want - tiltAt, -.6 * dt, .6 * dt); go.push([t, L]); lean.push([t, tiltAt]);
    // Afloat when the lower end is: its keel as deep as she draws.
    const Wn = water(P(t)); if (Wn.over(hang(t, L, tiltAt, 1, Wn).M.o) <= -low + hx * Math.abs(Math.sin(tiltAt * RAD))) { touch = t; break; }
  }
  if (!touch) throw Error(`boat ${b.id} never reached the sea`);
  const gone = touch + T.hold, endTilt = tiltAt, drift = T.drift ? u => T.drift[0] * soft((u - T.drift[1]) / T.drift[2]) : () => 0;
  // Afloat her two ends come level: at once, or at the very end when the lever is thrown.
  const tilted = t => t <= touch ? line(lean, t) : T.drop ? t < gone ? endTilt : endTilt * fall(t - gone) : endTilt * (1 - soft((t - touch) / 4));
  const fall = u => { const T0 = Math.sqrt(2 * T.drop / 9.81), k = u / T0; return k < 1 ? 1 - k * k : -.35 * Math.sin((u - T0) * 2.6) * Math.exp(-(u - T0) / 1.6); };
  const bob = t => t <= touch ? 0 : .05 * Math.sin((t - touch) * 1.9) * Math.exp(-(t - touch) / 5) + (t > gone && T.drop ? -.30 * Math.sin(Math.max(0, t - gone - .55) * 2.6) * Math.exp(-Math.max(0, t - gone - .55) / 1.6) : 0);
  const over = t => -low + hx * Math.abs(Math.sin(tilted(t) * RAD)) + bob(t);
  const onFalls = t => { const W = water(P(t)), s = drift(t - touch); return hang(t, reach(t, over(t), tilted(t), W, s), tilted(t), 1, W, s); };

  // --- rowed away -----------------------------------------------------------------------
  const last = onFalls(gone), W0 = water(P(gone)), r0 = sub(last.M.o, W0.O), track = way([dot(r0, W0.X), dot(r0, W0.Y)], Math.atan2(dot(last.M.X, W0.Y), dot(last.M.X, W0.X)), b.side, T);
  const longs = last.rings.map((r, i) => len(sub(arms(gone)[i].p, r)));
  function at(time) {
    const cr = crank(gear, time), own = T.falls ? T.hook : T.out ?? h(0, 9), W = water(P(time)); let r;
    const phase = time < own ? 'rest' : time < touch ? 'falls' : time < gone ? 'afloat' : 'away';
    if (phase === 'rest') r = rest;
    else if (T.falls && time < T.hook + 45) { // carried by hand from where she lay to under the heads
      const to = hang(T.hook + 45, go[0][1], 0, 0, W), k = soft((time - T.hook) / 40), mixed = (p, q) => add(mul(p, 1 - k), mul(q, k)), X = unit(mixed(rest.M.X, to.M.X)), Z0 = [0, 0, 1], Y = unit(cross(Z0, X)), Z = cross(X, Y); r = frame(add(mixed(rest.M.o, to.M.o), mul(Z, hz)), X, Y, Z);
    } else if (phase === 'falls') {
      const free = soft((time - (T.falls ? T.hook + 45 : own)) / 14), L = !T.falls && time < start ? lift(time) : line(go, time), q = hang(time, L, time < T.leave ? 0 : tilted(time), free, W);
      if (free < 1 && !T.falls) { const k = free, m = (p, q) => add(mul(p, 1 - k), mul(q, k)), X = unit(m(rest.M.X, q.M.X)), Y1 = m(rest.M.Y, q.M.Y), Y = unit(sub(Y1, mul(X, dot(X, Y1)))), Z = cross(X, Y), lifted = lift(own) - L; r = frame(add(m(add(rest.M.o, [0, 0, 0]), q.M.o), mul(Z, hz)), X, Y, Z); void lifted; } else r = q;
    } else if (phase === 'afloat') r = onFalls(time);
    else { const q = track(time - gone), c = Math.cos(q.turn), s = Math.sin(q.turn), f = tilted(time) * RAD, roll = .7 * RAD * Math.sin(time * 1.15 + b.at.A) * soft((time - gone) / 8), H = add(mul(W.X, c), mul(W.Y, s)), X = add(mul(H, Math.cos(f)), mul(W.U, Math.sin(f))), Y0 = cross(W.U, H), Y = add(mul(Y0, Math.cos(roll)), mul(W.U, Math.sin(roll))), Z = cross(X, Y);
      const o = add(add(W.O, add(mul(W.X, q.p[0]), mul(W.Y, q.p[1]))), mul(W.U, over(time))); r = {M: {X, Y, Z, o}, rings: null, stroke: q.gone / (PULL * 2.6), rowed: q.gone, push: 0}; }
    // The falls: to her hooks, or by themselves, plumb.
    const heads = arms(time); let falls = null;
    if (!T.falls) falls = phase === 'rest' ? null : r.rings ? r.rings.map((q, i) => sub(q, heads[i].p)) : heads.map((_, i) => { const k = soft((time - gone) / 5), u = unit(add(mul(unit(sub(last.rings[i], arms(gone)[i].p)), 1 - k), mul(W.U, -k))); return mul(u, idle(time, longs[i])); });
    return {phase, M: r.M, push: r.push, stroke: r.stroke ?? 0, rowed: r.rowed ?? 0, crank: cr, falls: T.falls ? null : borrowed(time, falls, heads), heads, rings: r.rings, covered: time < T.strip, stripped: !T.falls && time >= T.strip, ...(T.raise && {raised: clamp((time - T.raise) / RAISING), slung: soft((time - T.hook - 30) / 12) * (1 - soft((time - gone) / 2))})}; // slung: the slings of a collapsible are up at the hooks of the falls
  }
  // Afterwards the falls hang as they were left; of boats 1 and 2 they are hauled up
  // for the collapsible.
  const next = b.id === 1 ? 'C' : b.id === 2 ? 'D' : null;
  const idle = (time, L) => next ? mix(L, 1.5, soft((time - gone - 40) / Math.max(20, (L - 1.5) / HAUL))) : L;
  const borrowed = (time, own, heads) => { if (!next || !by.has(next) || time < TIMES[next].hook) return own; const c = get(next), q = c.at(time); if (q.rings && time >= TIMES[next].hook + 45) return q.rings.map((r, i) => sub(r, heads[i].p)); if (time >= c.gone) return c.idle(time, heads); // before she is hooked on: the blocks come down to her
    const to = c.at(TIMES[next].hook + 45).rings, k = soft((time - TIMES[next].hook) / 45), U = water(P(time)).U; return heads.map((e, i) => add(mul(U, -1.5 * (1 - k)), mul(sub(to[i], e.p), k))); };
  const left = (time, heads) => heads.map((_, i) => { const k = soft((time - gone) / 5), u = unit(add(mul(unit(sub(last.rings[i], arms(gone)[i].p)), 1 - k), mul(water(P(time)).U, -k))); return mul(u, longs[i]); });
  // `first`: until then all is as by day. `home`: from the heads to her rings by day.
  const nextOut = next ? TIMES[next].out + cranked(ends[0].in, ends[0].out) : 0, home = () => { const H = ends.map(e => head(e, e.home)); return rest.rings.map((r, i) => sub(r, H[i].p)); };
  return {id: b.id, at, touch, gone, idle: left, start, home, first: Math.min(T.strip ?? Infinity, T.hook ?? Infinity) - 2, turning: t => T.out && t > T.out - 9 && t < turned + 1 || next && t > TIMES[next].hook - 219 && t < nextOut + 1, /* how far the handle of the crank is on its shaft: shipped in the seconds before it is first turned */ shipped: t => clamp((t - (T.out ?? (next ? TIMES[next].hook - 210 : Infinity)) + 8) / 6), own: T.falls ? T.hook : T.out ?? h(0, 9), halts: steps, busy: t => T.raise && t > T.strip - 1 && t < T.raise + RAISING + 2 || t > (T.falls ? T.hook : T.out ?? start) - 2 && (t < turned + 60 || t > start - 2 && t < start + 60 || T.lower && t > T.lower - 1 && t < T.lower + 90 || t > T.leave - 1 && t < gone + 150 || t > gone && track.rowing(t - gone) || next && t > TIMES[next].hook - 215 && t < get(next).gone + 10)};
}

// A and B, from the roof of the officers' quarters, floated off the deck.
function floated(b, P) {
  const T = TIMES[b.id], low = draught(b), [beam, depth, keel] = b.size, {p, turn} = b.rest, s = b.side, roof = p[2], deck = b.at.boat, rest = {X: [Math.cos(turn), Math.sin(turn), 0], Y: [-Math.sin(turn), Math.cos(turn), 0], Z: [0, 0, 1], o: p}, high = keel + depth;
  const to = b.lie, W = t => water(P(t)); // the place on deck where she came to lie: foot of the keel
  const wet = lift => { let a = 0, z = 10302; const q = [to[0], to[1], deck + lift]; if (W(z).over(q) > 0) return Infinity; for (let i = 0; i < 40; i++) { const m = (a + z) / 2; if (W(m).over(q) > 0) a = m; else z = m; } return z; };
  // She floats where she lies; clear of davits and bulwark when the sea is so much higher.
  const float = wet(low), clear = wet(low + 1.25), slide = Math.min(T.slide, float - 150);
  const pose = (o, up, fwd) => { const X = unit(fwd), Y = unit(cross(up, X)); return {X, Y, Z: cross(X, Y), o}; };
  const flat = (o, U, X0) => { const X = unit(sub(X0, mul(U, dot(X0, U)))), Y = cross(U, X); return T.over ? {X, Y: mul(Y, -1), Z: mul(U, -1), o: add(o, mul(U, high))} : {X, Y, Z: U, o}; }; // B: keel up
  let track = null; if (Number.isFinite(clear)) { const w = W(clear), q = sub(to, w.O); track = way([dot(q, w.X), dot(q, w.Y)], 0, s, {...T, slow: .45}); }
  function at(time) {
    let M, phase = 'rest';
    if (time < slide) M = rest;
    else if (time < slide + (T.over ? 3.2 : 26)) { // over the eave: A down her planks, B in a fall, turning over
      phase = 'slides'; const k = (time - slide) / (T.over ? 3.2 : 26);
      if (T.over) { const a = soft(k * 1.05) * Math.PI, drop = clamp((k - .35) / .65) ** 2, y = mix(p[1], to[1], soft(k)), c = Math.cos(a), n = Math.sin(a), Z = [0, s * n, c], X = [1, 0, 0], Y = cross(Z, X), mid = [mix(p[0], to[0], soft(k)), y, mix(roof + high / 2 + Math.sin(a) * beam / 2, deck + high / 2 + Math.sin(a) * beam / 2 * .6, drop)]; M = {X, Y, Z, o: sub(mid, mul(Z, high / 2))}; }
      else { const u = soft(k), q = add(mul(p, 1 - u), mul(to, u)), a = Math.sin(Math.PI * u) * .42, X = unit([1, s * .0, 0]), Z = [0, s * Math.sin(a), Math.cos(a)], Y = cross(Z, X); q[2] += Math.sin(Math.PI * u) * .55; M = {X, Y, Z, o: q}; }
    } else if (time < float) { phase = 'deck'; M = flat(to, [0, 0, 1], [1, 0, 0]); }
    else { const w = W(time), k = soft((time - float) / 20), U = unit(add(mul([0, 0, 1], 1 - k), mul(w.U, k))); phase = 'away';
      if (time < clear) { const o = add(to, mul(w.U, -w.over(to) - low)); M = flat(o, U, [1, 0, 0]); }
      else { const q = track(time - clear); M = flat(add(add(w.O, add(mul(w.X, q.p[0]), mul(w.Y, q.p[1]))), mul(w.U, -low)), w.U, add(mul(w.X, Math.cos(q.turn)), mul(w.Y, Math.sin(q.turn)))); } }
    return {phase, M, push: 0, stroke: 0, rowed: 0, falls: null, rings: null, stripped: false, covered: time < slide, raised: 0, slung: 0};
  }
  return {id: b.id, at, touch: float, gone: clear, start: slide, own: slide, first: slide - 2, turning: () => false, halts: [], busy: t => t > slide - 1 && t < slide + 30 || t > float - 1 && t < clear + 60 || track && t > clear && track.rowing(t - clear)};
}

// The way she is rowed, on the sea: shoved off sideways, then round to her course.
// Gives the place, the way her bow looks and how far she has come, `t` seconds on.
function way([x, y], turn, side, T) {
  const off = [x + .8, y + side * 2.8], v = T.slow ?? PULL, P = T.way.map(([a, b]) => [a, b * side]), pts = [off], shove = 24, step = .5;
  // Steered from point to point, never on a circle smaller than 9 m: the helm goes
  // over by degrees, and the first turn is away from the ship.
  { let q = off, a = turn, bend = 0; for (let i = 0, n = 0; i < P.length && n < 9000; n++) {
    const d = [P[i][0] - q[0], P[i][1] - q[1]], l = Math.hypot(...d); if (l < (i < P.length - 1 ? 9 : 2) || l < 24 && Math.cos(a) * d[0] + Math.sin(a) * d[1] < 0 && n > 60) { i++; continue; }
    let e = Math.atan2(d[1], d[0]) - a; e -= 2 * Math.PI * Math.round(e / (2 * Math.PI)); if (n < 60 && Math.abs(e) > 2.6) e = side * Math.abs(e);
    bend += clamp(clamp(e / 6, -1 / 9, 1 / 9) - bend, -.01, .01); a += bend * step; q = [q[0] + Math.cos(a) * step, q[1] + Math.sin(a) * step]; pts.push(q);
  } }
  const long = [0]; for (let i = 1; i < pts.length; i++) long.push(long[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const all = long.at(-1), X = pts.map((p, i) => [long[i], p[0], p[1]]), ease = 14;
  // How far at a time: gathers way, rests where she lay, then only drifts.
  const legs = []; { let s = 0, t = shove * .7; for (const [d, secs] of [...(T.rests ?? []), [all, Infinity]]) { const t1 = t + (Math.min(d, all) - s) / v + ease; legs.push({t, s, d: Math.min(d, all), t1, secs}); s = Math.min(d, all); t = t1 + secs; } }
  const run = (u, l) => { const D = l.d - l.s, q = u / (l.t1 - l.t); if (q >= 1) return l.d; const e = ease / (l.t1 - l.t), a = 1 / (1 - e), k = q < e ? q * q / (2 * e) : q > 1 - e ? 1 - e - (1 - q) ** 2 / (2 * e) : q - e / 2; return l.s + D * k * a; };
  return Object.assign(t => {
    let s = 0; for (const l of legs) if (t >= l.t) s = run(t - l.t, l); const end = legs.at(-1), more = t > end.t1 ? DRIFT * ((t - end.t1) - 20 * (1 - Math.exp(-(t - end.t1) / 20))) : 0;
    const k = soft(t / shove), at = [line(X, s, 1), line(X, s, 2)], e = .75, a = [line(X, Math.max(0, s - e), 1), line(X, Math.max(0, s - e), 2)], b = s < 1e-6 ? [a[0] + Math.cos(turn), a[1] + Math.sin(turn)] : [line(X, Math.min(all, s + e), 1), line(X, Math.min(all, s + e), 2)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / n, (b[1] - a[1]) / n];
    return {p: [at[0] + d[0] * more - (1 - k) * (off[0] - x), at[1] + d[1] * more - (1 - k) * (off[1] - y)], turn: Math.atan2(d[1], d[0]), gone: s + more};
  }, {rowing: t => t < shove || legs.some(l => t > l.t - 1 && t < l.t1 + 1)}); // is she under way, `t` seconds on
}

// --- what the page asks of a fall -----------------------------------------------------
// The way from the head to the ring, in the ship, as readings of its drives:
// degrees of list and trim, and the length.
export function fallTo(d, turn) {
  const c = Math.cos(turn), s = Math.sin(turn), x = d[0] * c + d[1] * s, y = -d[0] * s + d[1] * c, z = d[2], long = Math.hypot(x, y, z);
  return {trim: Math.asin(y / long) / RAD, list: Math.atan2(-x, -z) / RAD, long};
}
