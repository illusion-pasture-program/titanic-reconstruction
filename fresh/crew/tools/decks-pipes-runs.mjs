// The pipes, ducts, cables and drains in the open: under the boat deck, along A and
// under the edge of A over B. What each was, from where and to where, as entries of
// RULES.md section 5, joined to the lists of the other systems.
//
//   node fresh/crew/tools/decks-pipes-runs.mjs           writes crew/runs/decks-pipes.json
//   node fresh/crew/tools/decks-pipes-runs.mjs --check   only says what is wrong
//
// What was read and what is reasoned:
//   * st0399 (Titanic, port): three lagged pipes come aft under the boat deck. The big and
//     the small one turn in at the recess by the lounge; the big one runs on aft behind the
//     slim posts and is lost at x 98; the outer one turns in near x 102. The fresh tanks
//     stand on the deck right above: cold and drinking at x 98.3, heated at x 101.6. So they
//     are the gravity mains from these tanks: the biggest cold, the outer heated, the small
//     drinking water. Which water stood in which tank is itself inferred (plumbing-fresh).
//   * To starboard Olympic has one big pipe and no box (H1541, P3616; Bob Read draws Titanic
//     so). There stands one tank, of sanitary salt water, and at the forward end of the pipe
//     the gentlemen's lavatory. Both pictures end its course along the edge about x 113, with a
//     pale band athwart: there it goes in under the beams, in sight and in one size (inferred).
//   * Forward they turn in at frame 70F (Read), the cross passage between the cabins A 10 and
//     A 6. Aft two slim pipes go on beside the box (st0312): one in near x 84 (seen there; Read
//     has 62A), one at 81A (Read).
//   * The box is a ventilating trunk (Read, by its form and the sleeve at the joint). Its
//     after end lies abreast of the fan room on A.
//   * The down pipes at the posts turn out through the plating at the foot (st0399, 8A):
//     they drain the boat deck. A riser to a hydrant would come up through the deck.
//   * The fire main along the overhang of A is marked on the builder's plan as wash deck and
//     fire main, port and starboard; ends after Read's drawing.
import {writeFileSync} from './runs-lock.mjs';
import {pathToFileURL} from 'node:url';
import {deckZ, UNDER} from '../../ship/plan.mjs';
import {DECK} from '../../ship/section.mjs';
import {FRAMES, between, middle, nearest, sectionUnder} from '../../ship/steel.mjs';
import {edgeHalf, half} from '../../ship/sheets.mjs';
import {FRONT_LAMPS} from '../../ship/side.mjs';
import {aRow, COWLS} from '../../ship/topside.mjs';
import {AFT_HOUSE, ENTRY, PORCH_GEAR} from '../../ship/trades/deck-walls.mjs';
import {SCUPPERS, scupperFace} from '../../ship/houses.mjs';
import {BOX, PIPES, LINES, DOWN, RAIN, WALL_LAMP, innerRow, under} from '../../ship/trades/deck-a.mjs';
import {entryOf, lineOf} from '../../ship/networks.mjs';
import {passes, work} from '../../ship/systems.mjs';

const r4 = v => Math.round(v * 1e4) / 1e4, at = n => FRAMES.find(f => f.name === n).x, pipe = id => PIPES.find(p => p.id === id);
const plate = x => deckZ('boat', x) - DECK, zA = x => deckZ('A', x), SIDES = [['p', 1], ['s', -1]];
const has = id => { try { entryOf(id); return true; } catch { return false; } }, lost = [];
// Where each main branches from the outlet of its tank, close by the tank: a place on the
// pipe that leads down to the other decks, clear of the beams. It follows that pipe when the
// list of the fresh water is changed: `far` metres along its first leg, or, if that leg runs
// along the ship, at the place in its bay nearest to there.
const branchOf = (id, far) => {
  const [a, b] = lineOf(id).path, L = Math.hypot(...b.map((v, i) => v - a[i])), p = a.map((v, i) => v + (b[i] - v) * Math.min(.5, far / L)), {x, off} = nearest(p[0]);
  if (Math.abs(b[0] - a[0]) > .5 && Math.abs(off) < .30) p[0] = x + .31 * Math.sign(b[0] - a[0]);
  return p;
};
export const TANKS = {cold: branchOf('fresh/cold/down', .31), drink: branchOf('fresh/drink/down', .1), hot: branchOf('fresh/hot/down', .31), salt: branchOf('salt/cold/down', .47)};
const READ = 'Bob Read, Underside of the Boat Deck and its plan (titanic-references/found/deck-pipes)';
const HOLMS = 'A. C. Holms, Practical Shipbuilding, 1917: scuppers of the weather deck of passenger ships led down in galvanized pipes of 4 or 5 in and out through the side';

export function runs() {
  const out = [];
  const add = e => {
    const q = {...e};
    if (q.path) {
      q.path = q.path.map(p => p.map(r4));
      // A point in the middle of a straight says nothing, and rounding can make it look like a turn.
      q.path = q.path.filter((p, i, P) => { if (!i || i === P.length - 1) return true; const u = P[i - 1].map((v, k) => p[k] - v), v = P[i + 1].map((w, k) => w - p[k]), c = [0, 1, 2].map(k => u[(k + 1) % 3] * v[(k + 2) % 3] - u[(k + 2) % 3] * v[(k + 1) % 3]); return Math.hypot(...c) > 1e-6 * Math.hypot(...u) * Math.hypot(...v); });
      q.hold ??= {by: 'strap hanger on the beam', every: 2.743, dir: [0, 0, 1], reach: .3};
      const more = passes(work(q)).filter(c => !c.open).map(c => ({what: c.name, at: c.p.map(r4), by: c.name === 'shell' ? 'flanged piece' : 'flanged deck piece'}));
      if (more.length || q.through) q.through = [...q.through ?? [], ...more];
    } else { q.at = q.at.map(r4); if (q.joints) q.joints = Object.fromEntries(Object.entries(q.joints).map(([k, p]) => [k, p.map(r4)])); }
    out.push(q); return q;
  };
  // A run along the ship at the depth `drop` under the beams, following the sheer.
  const lane = (a, b, y, drop) => { const [p, q] = [Math.min(a, b), Math.max(a, b)], l = [p, ...between(p + .5, q - .5).filter((_, i) => i % 2 === 0).map(f => f.x), q].map(x => [x, y, under(x) - drop]); return a < b ? l : l.reverse(); };
  const mid = (...a) => lane(...a).slice(1, -1);
  // The nearest place on one of these runs.
  const placed = (id, p) => { const w = work(out.find(e => e.id === id)); let best = {off: 9}; for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], d = w.line[i].map((v, k) => v - a[k]), l2 = d.reduce((s, v) => s + v * v, 0), t = Math.max(0, Math.min(1, d.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / l2)), q = a.map((v, k) => v + d[k] * t), off = Math.hypot(...q.map((v, k) => v - p[k])); if (off < best.off) best = {off, q}; } return best.q; };
  const water = (id, name, {note = '', ...e}) => add({id, sys: id.split('/')[0], what: 'main', fails: ['cut', 'wet'], status: 'inferred', evidence: `st0399 (Titanic) for course and size; ${READ} for the forward ends`, note: `${name}. ${note}`.trim(), ...e});
  const tap = (id, p, from, note) => add({id, sys: id.split('/')[0], what: 'tap', at: p, from: [from], fails: [], status: 'inferred', evidence: 'No source; the end of a pipe that is seen to turn in here', note});

  // --- port: cold, drinking and heated water from the tanks to the forward houses
  const [I, S, O] = ['inner', 'small', 'outer'].map(pipe), T = TANKS, C = .150, D = .090, up = .0785; // C, D: how deep they pass under the leads by the houses
  // The big pipe goes up at once at its turn, and none is seen under the beams between there
  // and the recess (st0399), while the small one's crossing is seen: so it passes between two
  // beams, with thinner lagging, and comes down again behind the posts. Three runs, by size.
  // This is the port side only: see the salt water main for the other.
  const bigOne = (k, [tank, over, main], names, start, end, tail, e) => {
    const x = I.from, hi = plate(x) - .115, h = plate(x) - up, a = 9.62, b = I.y - .5, slim = .140;
    water(tank, names[0], {...e, from: [start], to: [over], size: 2 * I.r, bore: .127, bend: .22, note: 'In the recess it runs behind the posts, y 9.2: seen. Lagged against frost.', path: [T[tail.tank], [T[tail.tank][0], T[tail.tank][1], under(T[tail.tank][0]) - C], [T[tail.tank][0], k * 9.2, under(T[tail.tank][0]) - C], ...mid(T[tail.tank][0], x, k * 9.2, C), [x, k * 9.2, under(x) - C], [x, k * a, hi]]});
    water(over, names[1], {...e, from: [tank], to: [main], size: slim, bore: .127, bend: .145, note: 'Between two beams, so with thinner lagging: inferred, because no pipe is seen to cross under them.', path: [[x, k * a, hi], [x, k * (a + .25), h], [x, k * (b - .25), h], [x, k * b, hi]]});
    water(main, names[2], {...e, from: [over], to: [end], size: 2 * I.r, bore: .127, bend: .22, note: tail.note, path: [[x, k * b, hi], [x, k * I.y, under(x) - I.drop], ...mid(x, I.to, k * I.y, I.drop), [I.to, k * I.y, under(I.to) - I.drop], tail.at]});
  };
  bigOne(1, ['fresh/decks/cold-tank', 'fresh/decks/cold-over', 'fresh/decks/cold'], ['Cold washing water from the tank to the recess', 'Cold washing water over the beams’ edge, out to the promenade', 'Cold washing water along the promenade to the forward house'], 'fresh/cold/down', 'fresh/decks/cold-in', {tank: 'cold', at: [I.to, 4.9, under(I.to) - C], note: 'Lagged against frost.'}, {});
  const w152 = lineOf('fresh/cold/wash-W152').path.find(p => p[2] > 28), zc = under(I.to) - C;
  water('fresh/decks/cold-in', 'Its end in the house, on to the riser of the cabins and officers', {what: 'branch', from: ['fresh/decks/cold'], to: ['fresh/cold/wash-W152'], size: .060, bore: .038, bend: .06, evidence: 'No source', note: 'The other risers of the house hang on the same main below; only this one is joined here.', path: [[I.to, 4.9, zc], [I.to, w152[1], zc], [w152[0], w152[1], zc]]});
  water('fresh/decks/drink', 'Drinking water from the tank to the forward pantry', {from: ['fresh/drink/down'], to: ['fresh/decks/drink-in'], size: 2 * S.r, bore: .051, bend: .115, note: 'Its way through the recess, inboard of the big pipe, is inferred.',
    path: [T.drink, [T.drink[0], T.drink[1], under(T.drink[0]) - D], [T.drink[0], 8.98, under(T.drink[0]) - D], ...mid(T.drink[0], S.from, 8.98, D), [S.from, 8.98, under(S.from) - D], [S.from, S.y, under(S.from) - S.drop], ...mid(S.from, S.to, S.y, S.drop), [S.to, S.y, under(S.to) - S.drop], [S.to, 4.9, under(S.to) - D]]});
  const pantry = [195.6, -1.5, zA(195.6) + 1.1];
  water('fresh/decks/drink-in', 'Its end in the house', {what: 'branch', from: ['fresh/decks/drink'], to: ['fresh/decks/tap/fore-pantry'], size: .034, bore: .025, bend: .05, evidence: 'No source', path: [[S.to, 4.9, under(S.to) - D], [S.to, 3.7, under(S.to) - D], [pantry[0], 3.7, under(pantry[0]) - D], [pantry[0], pantry[1], under(pantry[0]) - D], pantry]});
  tap('fresh/decks/tap/fore-pantry', pantry, 'fresh/decks/drink-in', 'Drinking water in the forward pantry of A.');
  // The heated pipe lies outboard of the trunk and passes over it between two beams.
  const slender = .140, h0 = plate(O.from) - up, h1 = plate(O.to) - up, step = O.y - .5;
  water('fresh/decks/hot-tank', 'Heated water from the tank out to the promenade', {from: ['fresh/hot/down'], to: ['fresh/decks/hot'], size: slender, bore: .076, bend: .145, note: 'Between two beams, over the trunk, so with thinner lagging.', path: [T.hot, [O.from, T.hot[1], T.hot[2]], [O.from, T.hot[1], h0], [O.from, step, h0]]});
  water('fresh/decks/hot', 'Heated water to the forward house', {from: ['fresh/decks/hot-tank'], to: ['fresh/decks/hot-over'], size: 2 * O.r, bore: .076, bend: .16, note: 'It turns in over the trunk at both ends.', path: [[O.from, step, h0], [O.from, O.y, under(O.from) - O.drop], ...mid(O.from, O.to, O.y, O.drop), [O.to, O.y, under(O.to) - O.drop], [O.to, step, h1]]});
  const w161 = lineOf('fresh/hot/wash-W161').path.at(-1);
  water('fresh/decks/hot-over', 'Heated water over the trunk into the house', {from: ['fresh/decks/hot'], to: ['fresh/decks/hot-in'], size: slender, bore: .076, path: [[O.to, step, h1], [O.to, 4.9, h1]]});
  water('fresh/decks/hot-in', 'Its end in the house, on to the riser of the cabins', {what: 'branch', from: ['fresh/decks/hot-over'], to: ['fresh/hot/wash-W161'], size: .060, bore: .038, bend: .06, evidence: 'No source', path: [[O.to, 4.9, h1], [O.to, 4.6, h1], [w161[0] + .25, 4.6, h1], [w161[0] + .25, 4.6, w161[2]], [w161[0], 4.6, w161[2]], w161]}); // clear of the cold riser W152, down beside the waste of the cabin above, clear of beam 69F

  // --- port: two slim pipes aft from the recess, up between two beams over the header
  const slim = (id, name, from, tee, y, turn, rest, to, note) => {
    const [y0, d0] = from === 'fresh/decks/cold-tank' ? [9.2, C] : [8.98, D], {r, drop} = LINES.slim, over = plate(tee) - .045;
    water(id, name, {what: 'branch', from: [from], to: [to], size: 2 * r, bore: .032, bend: .075, evidence: `st0399 and st0312 (Titanic): two slim pipes beside the box, one turning in near x 84; ${READ} for where the other turns in`, note, path: [placed(from, [tee, y0, under(tee) - d0]), [tee, y0, over], [tee, y, over], [tee, y, under(tee) - drop], ...lane(tee, turn, y, drop).slice(1), ...rest]});
  };
  const tin = LINES.slim.turn, bar = [65.9, 2.6, zA(65.9) + 1.1], locker = [55.75, 4.0, zA(55.75) + 1.0], d = LINES.slim.drop + .03;
  slim('fresh/decks/drink-aft', 'Drinking water aft to the bar of the smoking room', 'fresh/decks/drink', 99.95, LINES.slim.drink, tin, [[tin, 4.0, under(tin) - d], [bar[0], 4.0, under(bar[0]) - d], [bar[0], bar[1], under(bar[0]) - d], bar], 'fresh/decks/tap/bar', 'That it goes on to the bar is inferred.');
  tap('fresh/decks/tap/bar', bar, 'fresh/decks/drink-aft', 'Drinking water in the bar of the smoking room.');
  slim('fresh/decks/cold-aft', 'Cold washing water aft to the locker by the second-class entrance', 'fresh/decks/cold-tank', 100.30, LINES.slim.cold, locker[0], [[locker[0], locker[1], under(locker[0]) - d], locker], 'fresh/decks/tap/locker', 'A cleaner’s tap is inferred from the room at its end.');
  tap('fresh/decks/tap/locker', locker, 'fresh/decks/cold-aft', 'Water for cleaning, in the locker by the after fan room.');

  // --- starboard: one pipe
  const WC = 'salt/cold/to/A/a-fore-gents-lavatory/wc-4', wc = entryOf(WC).path.at(-1);
  // Whole and of one size from the tank to the forward house. It was once carried in between two
  // beams with thinner lagging, as the port main is; but that is read from st0399, where none is
  // seen to cross, and says nothing of this side. There the thin piece was hidden by the beams
  // and the pipe looked cut off on both sides of them.
  { const x = I.from, t = T.salt;
    water('salt/decks/sanitary', 'Sanitary salt water from the tank, out over the recess and along the promenade to the forward lavatory', {from: ['salt/cold/down'], to: ['salt/decks/sanitary-in'], size: 2 * I.r, bore: .127, bend: .22,
      evidence: `H1541 and P3616 (Olympic, starboard): one big lagged pipe and no other, no box, which ends its course along the walk about x 113, before the recess; ${READ} draws Titanic so, turning in athwart in the open`,
      note: 'That it crosses in sight under the beams is inferred: P3616 has a pale level band athwart there, which may be the pipe or the head of the recess. Its way behind the posts is after the port side. No photograph of Titanic shows her starboard deckhead so near. The tank above its after end and the lavatory at its forward end are in the plan. Lagged against frost.',
      path: [t, [t[0], t[1], under(t[0]) - C], [t[0], -9.2, under(t[0]) - C], ...mid(t[0], x, -9.2, C), [x, -9.2, under(x) - C], [x, -I.y, under(x) - C], ...mid(x, I.to, -I.y, I.drop), [I.to, -I.y, under(I.to) - I.drop], [I.to, -1.4, zc]]}); }
  water('salt/decks/sanitary-in', 'Its end in the lavatory', {what: 'branch', from: ['salt/decks/sanitary'], to: [WC], size: .060, bore: .038, bend: .06, evidence: 'No source', path: [[I.to, -1.4, zc], [I.to, wc[1], zc], [wc[0], wc[1], zc], wc]});

  // --- port: the ventilating trunk
  const shaft = lineOf('air/duct/v-aft/side/p').path[0], by = (BOX.lo + BOX.hi) / 2, hang = BOX.deep / 2 + .001, low = hang + .035;
  add({id: 'air/decks/trunk', sys: 'air', what: 'duct', from: ['air/duct/v-aft/side/p'], to: ['air/decks/louvre-fore'], size: [BOX.hi - BOX.lo, BOX.deep - .002], side: [0, 1, 0], bend: .19, fails: ['cut'], status: 'inferred', evidence: `st0399 and st0312 (Titanic) for box and course; ${READ}: a ventilating trunk, from 81A to 70F, port only`, note: 'That it belongs to the shaft of the after fan room is inferred from its after end, abreast of that room. Which way the air went, and openings between the ends, are not known.', hold: {by: 'angle on the beam', every: 1.829, dir: [0, 0, 1], reach: .05},
    path: [[shaft[0], shaft[1], under(BOX.from) - low], [BOX.from, shaft[1], under(BOX.from) - low], [BOX.from, by, under(BOX.from) - hang], ...mid(BOX.from, BOX.to, by, hang), [BOX.to, by, under(BOX.to) - hang], [BOX.to, 5.2, under(BOX.to) - low]]});
  add({id: 'air/decks/louvre-fore', sys: 'air', what: 'louvre', at: [BOX.to, 5.2, under(BOX.to) - low], from: ['air/decks/trunk'], fails: [], status: 'inferred', evidence: 'No source', note: 'Opening at the end of the trunk, over the cabins A 6 and A 8.'});

  // --- lamps of the promenade: the dark run feeds the outer row, the pale one the inner
  const clip = {by: 'clip', every: .914, dir: [0, 0, 1], reach: .1}, wire = {sys: 'el', what: 'conduit', fails: ['cut', 'wet'], status: 'inferred', hold: clip};
  const LEAD = `st0374 and st0339 (Titanic): a lamp under the boat deck has its lead athwart from the wall; ${READ}`;
  const boards = {p: ['A-L-K-p', 'A-K-J-p', 'A-J-H-p', 'A-H-G-p', 'A-G-F-p', 'A-F-E-p', 'A-E-D-p'], s: ['A-M-L-s', 'A-L-K-s', 'A-J-H-s', 'A-G-F-s', 'A-F-E-s', 'A-E-D-s']};
  // The boards of the lamps by the recess, and the line inside the house their leads take.
  const GAP = {p: {plain: 'A-K-J-p', em: 'A-L-K-p', w: 4.6}, s: {plain: 'A-J-H-s', em: 'A-J-H-s', w: -5.6}};
  const LOW = {'A-F-E-p': 7.2}; // to here under the beams, below the pipes of the closet on the deck above
  // The way out of a board; some have the emergency board standing at theirs.
  const outOf = id => { const e = entryOf(id), o = e.joints?.out ?? e.at, em = id.replace('el/box', 'el/em/box'); return em !== id && has(em) && Math.hypot(...entryOf(em).at.map((v, i) => v - o[i])) < .02 ? e.at : o; };
  for (const [name, what, lamps, L, kind] of [['lamps', 'outer row of lamps', aRow(0, 200), LINES.dark, 'el/box/'], ['lamps-em', 'inner row of lamps, from the emergency boards', innerRow(), LINES.pale, 'el/em/box/']]) for (const [s, k] of SIDES) {
    const plain = name === 'lamps', Y = k * Math.abs(lamps[0][1]), X = lamps.filter(l => l[1] * k > 0).map(l => l[0]), here = X.filter(x => x > LINES.aft - 2 && x < LINES.fore), z = x => under(x) - L.r - .003, up = x => plate(x) - .03, id = `el/decks/${s}/${name}`;
    // Two stretches with none between them (st0399, st0312). Where one ends in sight, the
    // lead of the nearest board comes to it through the wall.
    const ends = [{end: 'aft', y: k * L.aft.y, a: Math.max(LINES.aft, here[0]), b: L.aft.to, met: L.aft.to}, {end: 'fore', y: k * L.fore.y, a: L.fore.from, b: here.at(-1), met: L.fore.from}], near = x => ends.find(e => x > e.a - 2 && x <= e.b && (e.end === 'aft' || x >= e.a));
    const leads = boards[s].map(b => kind + b).filter(has).filter(b => !(plain && b.endsWith(GAP[s].plain) && s === 'p')).map(b => { const p = outOf(b), run = ends[p[0] > 100 ? 1 : 0], x = Math.min(run.b - 1, Math.max(run.a + 1, p[0])), f = nearest(x), o = b.replace('/em/', '/'), twin = !plain && has(o) && Math.abs(outOf(o)[0] - p[0]) < .05 ? .1 : 0; return {b, p, run, x: (Math.abs(f.off) < .12 ? f.x + .2 * (Math.sign(f.off) || 1) : x) + twin, low: LOW[b.split('/').at(-1)]}; }); // straight up at the board, or beside the beam that stands there
    for (const e of ends) { const l = leads.filter(l => l.run === e).sort((a, b) => Math.abs(a.p[0] - e.met) - Math.abs(b.p[0] - e.met))[0]; l.x = e.met; l.met = true; }
    for (const e of ends) {
      const {a, b, y} = e, on = here.filter(x => x >= a && x <= b), V = [...new Set([a, ...on, ...between(a + .4, b - .4).filter(f => !on.some(x => Math.abs(x - f.x) < .3)).map(f => f.x), b])].sort((p, q) => p - q);
      add({...wire, id: `${id}/${e.end}`, from: leads.flatMap((l, i) => l.run === e ? [`${id}/lead-${i + 1}`] : []), size: 2 * L.r, evidence: plain ? 'st0399, st0312 and st0374 (Titanic), H1541 (Olympic): a dark run in lengths with a pale clip on each beam' : 'st0399 and st0312 (Titanic): a thin pale run', note: `Electric leads to the ${what}. Inferred: it passes close by them${plain ? '' : ', and there are two runs for two rows. A separate emergency circuit is recorded (Shipbuilder 1911 p0304), not where it ran on deck'}. ${e.end === 'aft' ? 'Seen from x 73 forward to its end' : 'Its after end is seen'}.${s === 's' ? ' Starboard after Olympic.' : ''}`, path: V.map(x => [x, y, z(x)])});
    }
    const deep = l => l.met && !plain ? .09 : .06; // the two that meet the ends of both runs come from boards side by side
    leads.forEach(({b, p, x, low, run: {y, end}, ...l}, i) => add({...wire, id: `${id}/lead-${i + 1}`, from: [b], to: [`${id}/${end}`], size: .020, bend: .03, evidence: LEAD, note: 'Athwart between two beams, in the bay of its board.', path: [p, [p[0], p[1], under(p[0]) - deep(l)], ...l.met && !plain ? [[p[0], p[1] - k * .08, under(p[0]) - deep(l)], [x, p[1] - k * .08, under(x) - deep(l)], [x, p[1] - k * .08, up(x)]] /* inboard of its neighbour, which rises from the board beside */ : [[x, p[1], under(x) - deep(l)]], ...l.met && !plain ? [] : low ? [[x, p[1] + k * .1, under(x) - .06], [x, p[1] + k * .1, under(x) - .20], [x, k * low, under(x) - .20], [x, k * low, up(x)]] : [[x, p[1], up(x)]], [x, y, up(x)], [x, y, z(x)]].filter((q, j, a) => !j || Math.hypot(...q.map((v, n) => v - a[j - 1][n])) > .001)}));
    // Lamps between the two stretches: each its own lead, bundled inside the house along `w`,
    // where st0399 shows none on deck; then athwart between two beams.
    const gap = here.filter(x => !near(x)); let one;
    gap.forEach((x, i) => {
      const n = `${id}/lamp-${Math.round(x)}`, board = kind + GAP[s][plain ? 'plain' : 'em'], j = leads.findIndex(l => l.b === board), p = outOf(board), w = GAP[s].w - k * (.03 * i + (plain ? 0 : .4)), h = under(p[0]) - .13 - .03 * i;
      const path = [...!i && j < 0 ? [p] : [], [p[0], p[1], h], [p[0], w, h], [x, w, h], [x, w, up(x)], [x, Y, up(x)]]; one ??= n + '/lead';
      add({...wire, id: n + '/lead', from: [j >= 0 ? `${id}/lead-${j + 1}` : i ? one : board], to: [n], size: .016, bend: .03, evidence: LEAD, path});
      add({id: n, sys: 'el', what: 'lamp', at: [x, Y, up(x)], from: [n + '/lead'], fails: ['wet'], status: 'inferred', evidence: 'The lamp: upper/a-lamps, deck-a/lamps-inner', note: 'Its lead comes in at the side of the base.'});
    });
    for (const x of X.filter(x => !gap.includes(x))) {
      const {a: first, y, end} = near(x) ?? {}, n = `${id}/lamp-${Math.round(x)}`, own = !here.includes(x), at = x > LINES.fore ? 'A-E-D' : 'A-N-M', em = !plain && has(`el/em/box/${at}-${s}`), box = `el/${em ? 'em/' : ''}box/${at}-${s}`; let path; // no emergency board there: the ordinary one
      if (own && !has(box)) { lost.push(`${n}: no board ${box}, so the lamp has no feed`); continue; }
      let from = own ? box : `${id}/${end}`;
      if (own && x > LINES.fore) { // a branch of the lead that rises from the same board
        const i = leads.findIndex(l => l.b === box), {p} = leads[i], z = under(p[0]) - .42, w = p[1] + k * .45; from = `${id}/lead-${i + 1}`; path = [[p[0], p[1], z], [p[0], w, z], [x, w, z], [x, w, up(x)], [x, Y, up(x)]];
      } else if (own && !plain && !em) { // likewise, of the lead to the last lamp of the outer row
        from = `el/decks/${s}/lamps/lamp-57/lead`; const q = placed(from, [56.2, outOf(box)[1] + k * .35, under(56.2) - .03]), z = q[2] - .1, w = q[1] - k * .1; path = [q, [q[0], q[1], z], [q[0], w, z], [x, w, z], [x, w, up(x)], [x, Y, up(x)]]; // inboard of the lead it leaves
      } else if (own) { const p = outOf(box), a = p[0] - (em ? .2 : 0), w = p[1] + k * (em ? -.1 : .35) /* outside the wall of the locker the board hangs in; the other inboard of that lead's riser */, d = em ? .26 /* under the ventilating trunk */ : .03; path = [p, ...em ? [[a, p[1], p[2]]] : [], [a, p[1], under(a) - d], [a, w, under(a) - d], [x, w, under(x) - d], [x, w, up(x)], [x, Y, up(x)]].filter((q, j, a) => !j || Math.hypot(...q.map((v, n) => v - a[j - 1][n])) > .001); }
      else path = [...x < first ? [[first, y, z(first)]] : [], [x, y, z(x)], [x, y, up(x)], [x, Y, up(x)]];
      add({...wire, id: n + '/lead', from: [from], to: [n], size: .016, bend: .03, evidence: LEAD, path});
      add({id: n, sys: 'el', what: 'lamp', at: [x, Y, up(x)], from: [n + '/lead'], fails: ['wet'], status: 'inferred', evidence: 'The lamp: upper/a-lamps, deck-a/lamps-inner', note: 'Its lead comes in at the side of the base.'});
    }
  }
  // The lamp by the wall between two bays: a short branch of the dark run beside it.
  for (const [s, k] of SIDES) {
    const run = `el/decks/${s}/lamps/aft`, {x, y} = WALL_LAMP, id = `el/decks/${s}/lamp-wall`, up = plate(x) - .03, q = placed(run, [x, k * LINES.dark.aft.y, under(x) - LINES.dark.r - .003]);
    add({...wire, id: id + '/lead', from: [run], to: [id], size: .016, bend: .03, evidence: 'No source: the run passes .35 from the lamp', path: [q, [x, q[1], up], [x, k * y, up]]});
    add({id, sys: 'el', what: 'lamp', at: [x, k * y, up], from: [id + '/lead'], fails: ['wet'], status: 'inferred', evidence: 'st0312 (Titanic, port)', note: s === 's' ? 'Starboard mirrored.' : undefined});
  }
  // The three lamps before the front wall. Those amidships and to starboard are branches of the lead to port.
  for (const [s, y] of FRONT_LAMPS.y) {
    const X = FRONT_LAMPS.x, b = outOf('el/box/A-D-C-p'), z = x => plate(x) - .022, deep = under(b[0]) - .06, id = `el/decks/${s}/front-lamp`, root = [b[0], b[1] + .2, deep], turn = b[0] + .12;
    add({...wire, id: id + '/lead', from: [s === 'p' ? 'el/box/A-D-C-p' : 'el/decks/p/front-lamp/lead'], to: [id], size: .025, bend: .04, evidence: 'st0339 (Titanic, starboard): the lead from the wall to the lamp is seen; behind the wall no source', path: [...{p: [b, [b[0], b[1], deep], [b[0], y, deep]], s: [root, [turn, root[1], deep], [turn, y, deep]], m: [[b[0], y, deep]]}[s], [199.12, y, deep], [199.12, y, z(199.12)], [X, y, z(X)]], through: [{what: 'front wall of A', at: [199.32, y, r4(z(199.32))], by: 'hole with a bush'}]});
    add({id, sys: 'el', what: 'lamp', at: [X, y, z(X)], from: [id + '/lead'], fails: ['wet'], status: 'inferred', evidence: s === 'p' ? 'st0339 (Titanic) shows the one to starboard; port mirrored' : 'st0339 (Titanic)'});
  }

  // --- rain water
  for (const [s, k] of SIDES) {
    const rain = {sys: 'waste', what: 'drain', from: ['open air'], fall: .02, fails: ['cut'], status: 'inferred'};
    for (const n of DOWN) { const x = at(n) + RAIN.off(n), e = edgeHalf(x), y = e - RAIN.in, z = zA(x); add({...rain, id: `waste/decks/${s}/rain-${n}`, to: ['sea'], size: 2 * RAIN.r, bore: .025, bend: RAIN.bend, evidence: 'st0399 and st0312 (Titanic, port): slim dark pipes by the posts, the foot at 8A turned out through the plating; H1541 (Olympic, starboard)', note: 'Rain water from the edge of the boat deck: inferred from the foot. They are far slimmer than the 4 or 5 in of Holms. Read takes such pipes for supplies to hydrants on the boat deck; the foot speaks against it here.', hold: {by: 'clip on the plating', at: [2.4], dir: [0, k, 0], reach: .1}, path: [[x, k * y, deckZ('boat', x) + .004], [x, k * y, z + RAIN.foot + .05], [x, k * (e + .02), z + RAIN.foot]]}); }
    add({...rain, id: `waste/decks/${s}/after-end`, to: ['open air'], size: .08, bore: .07, evidence: `st0374 (Titanic, starboard): a dark down pipe at the after end of A; ${HOLMS}`, note: 'Rain water from the after end of the boat deck on to A, whose scuppers carry it away. Port mirrored.', hold: {by: 'strap on the beam', at: [.3], dir: [1, 0, 0], reach: .1}, path: [[51.4, k * 9.92, deckZ('boat', 51.4) + .004], [51.4, k * 9.92, zA(51.4) + .03]]});
    SCUPPERS.forEach(({d: deck, x, w, h, up: v}, i) => { const z = deckZ(deck, x) + v, y = scupperFace(deck, x, z); add({...rain, id: `waste/decks/${s}/scupper-${deck}-${i + 1}`, what: 'scupper', to: ['sea'], size: [w, h], side: [1, 0, 0], fails: [], evidence: 'st0386 (Titanic, starboard) for the opening', note: 'An opening in the plating, no pipe: water from the deck goes straight out.', hold: {by: 'riveted to the plating', at: [.03], dir: [0, 0, -1], reach: .1}, path: [[x, k * (y - .04), z + .001], [x, k * (y + .02), z - .001]]}); });
  }

  // --- the after decks (measured by deck-walls: PORCH_GEAR, AFT_HOUSE, ENTRY)
  // The fan in the starboard porch before the poop stands right over the third-class
  // lavatories and baths of D (x 17.6 to 21), and one of the cowls of the poop 1.4 m from the
  // head of its trunk. So it draws the air of those rooms and sends it up through the cowl.
  {
    const {fan: N} = PORCH_GEAR, zC = deckZ('C', N.x), ty = (N.trunk.y0 + N.trunk.y1) / 2, {x: cx, y: cy} = COWLS.find(c => c.kind === 'poop-cowl-side' && c.y < 0), zB = x => deckZ('B', x), over = zB(N.x) - UNDER - sectionUnder('B', N.x + .5).deep - (N.trunk.y1 - N.trunk.y0) / 2 - .01; // under the beams
    const head = [N.x, ty, zC + .60], inlet = [N.x - .25, N.y, zC + .05], motor = [N.x + .45, N.y + .06, zC + .80], grille = [inlet[0], -7.2, zC - .48] /* under the beams */, note = 'Which rooms it served is inferred from what lies under it. st0257 shows none to port.', air = {sys: 'air', fails: ['cut'], status: 'inferred', hold: {by: 'strap', every: 1.2, dir: [0, 0, 1], reach: .3}};
    add({id: 'air/decks/poop/grille', sys: 'air', what: 'grille', at: grille, from: ['open air'], fails: [], status: 'inferred', evidence: 'No source', note: 'In the ceiling of the starboard third-class baths on D. It draws the air of the room.'});
    add({...air, id: 'air/decks/poop/suction', framed: true /* its fan is seen; the beam under the inlet is cut */, what: 'duct', from: ['air/decks/poop/grille'], to: ['air/decks/poop/fan'], size: .25, bend: .26, evidence: 'No source', note: 'Hidden by the bed of the fan.', path: [grille, [grille[0], grille[1] + .35, grille[2] - .025] /* under the carling beside the fan */, [inlet[0], N.y, grille[2] - .025], inlet]});
    add({id: 'air/decks/poop/fan', sys: 'air', what: 'fan', at: [N.x, N.y, zC], joints: {in: inlet, out: head, el: motor}, from: ['air/decks/poop/suction'], needs: ['el/decks/poop-fan'], fails: ['wet'], status: 'inferred', evidence: 'st0402 (Titanic) for the fan; H1526 (Olympic) for its kind', note, part: 'deck-walls/porch-fan'});
    add({...air, id: 'air/decks/poop/trunk', what: 'duct', from: ['air/decks/poop/fan'], to: ['open air'], size: [2 * N.trunk.half, N.trunk.y1 - N.trunk.y0], side: [1, 0, 0], bend: .23, evidence: 'st0402 (Titanic): trunk from the inboard side of the fan up to B; the cowl on the poop', note: 'Its way along under B to the cowl is inferred. The cowl stands over a beam: that is cut and ends on carlings.', framed: true, path: [head, [N.x, ty, over], [N.x, cy, over], [cx, cy, over], [cx, cy, zB(cx) + .03]]});
    const b = outOf('el/box/C-P-O-s'), v = 22.23; // under the trunk of its fan, and under the two cables of the board
    add({...wire, id: 'el/decks/poop-fan', from: ['el/box/C-P-O-s'], to: ['air/decks/poop/fan'], size: .020, bend: .03, evidence: 'No source; the board stands beside it', path: [b, [b[0], b[1], v], [motor[0], b[1], v], [motor[0], motor[1], v], motor]});
  }
  // The lamps on the after second-class house of B, beside a board of the same wall.
  for (const [s, k] of SIDES) {
    const {y: wall, lamp: L} = AFT_HOUSE, b = outOf('el/box/B-O-N-p'), z = deckZ('B', L.x) + L.h, v = b[2] + .14, y = k * (wall - .16), id = `el/decks/${s}/after-house-lamp`, port = 'el/decks/p/after-house-lamp/lead'; // to starboard a branch of the lead to port
    add({...wire, id: id + '/lead', from: [k > 0 ? 'el/box/B-O-N-p' : port], to: [id], size: .020, bend: .03, evidence: 'No source; the board stands beside them', path: [...k > 0 ? [b, [b[0], b[1], v], [L.x, y, v]] : [placed(port, [b[0], y, v])], [L.x, y, z], [L.x, k * (wall + .049), z]]});
    add({id, sys: 'el', what: 'lamp', at: [L.x, k * (wall + .049), z], from: [id + '/lead'], fails: ['wet'], status: 'inferred', evidence: 'st0402, st0257 (Titanic) for the lamp', part: 'deck-walls/aft-house-lamps'});
    // The rain pipe down the screen of the second-class porch.
    const E = ENTRY, x = E.screen - .045, top = deckZ('boat', 58) + E.under, Y = d => k * (E.edge - d);
    add({id: `waste/decks/${s}/porch`, sys: 'waste', what: 'drain', from: ['open air'], to: ['open air'], size: .048, bore: .038, bend: .06, fall: .02, fails: ['cut'], status: 'sister', ship: 'Olympic', evidence: 'Rau, Olympic: down pipe at the porch of the second-class entrance', note: 'Rain water from the roof of the porch on to the boat deck.', hold: {by: 'clip on the screen', every: 1, dir: [1, 0, 0], reach: .05}, path: [[x, Y(.19), top + .01], [x, Y(.185), top - .06], [x, Y(.115), top - .36], [x, Y(.115), deckZ('boat', E.screen) - .003]]}); // it stands on the planks
  }

  // The wash deck and fire main, port and starboard, is known by a quotation of the builder's pumping
  // plan. It was entered here under the edge of A, over B, joined to the risers salt/fire/up-60 and
  // up-196. Three photographs show no pipe there (structure/edge-a.mjs), so it is out: its course
  // between the risers is unresolved.
  // Round the openings of the deck ladders amidships (plan.runs amid-0 and amid-1, x 112.03 to
  // 114.42, y 5.65 and -6.72): athwart abaft them, or forward outboard of them.
  const round = (id, n, way) => { const e = out.find(e => e.id === `el/decks/${id}/lead`); e.path.splice(1, n, ...way.map(([x, y, z]) => [x, y, z ?? e.path[0][2]])); };
  for (const [k, y] of [[94, -5.6], [101, -5.57], [108, -5.54]]) round(`s/lamps/lamp-${k}`, 1, [[113.6, -8.29], [111.53, -8.29], [111.53, -8.13], [111.3, -8.13], [111.3, y]]); // outboard past the leads of the emergency lamps (x 111.6), then square through the end wall of the house, midway between its corner (y -8.34) and its door (y -7.925)
  for (const [k, y] of [[85, -5.2], [92, -5.17], [99, -5.14], [107, -5.11]]) round(`s/lamps-em/lamp-${k}`, 1, [[111.6, -8.24], [111.6, y]]);
  round('s/lamps/lamp-116', 3, [[113.6, -8.34], [115.672, -8.34], [115.672, -8.34, 27.85]]);
  round('s/lamps-em/lamp-114', 3, [[113, -8.44], [113.843, -8.44], [113.843, -8.44, 27.8457]]);
  { const e = out.find(e => e.id === 'el/decks/p/lamps-em/lamp-114/lead'); e.path.splice(2, 2, [111.55, 4.08, e.path[1][2]], [111.55, 4.08, 27.44], [111.55, 7, 27.44], [113.843, 7, 27.44], [113.843, 7, 27.8457]); }
  // Inside the house they dip under the big main that goes athwart there from its tank.
  for (const [s, main] of [['p', 'fresh/decks/cold-tank'], ['s', 'salt/decks/sanitary']]) {
    const [a, b] = out.find(e => e.id === main).path.slice(1, 3), X = a[0], [lo, hi] = [Math.abs(a[1]), Math.abs(b[1])];
    for (const e of out) if (e.id.startsWith(`el/decks/${s}/lamps`) && /\/lamp-\d+\/lead$/.test(e.id)) e.path = e.path.flatMap((q, i, P) => {
      const p = P[i - 1]; if (!i || p[1] !== q[1] || Math.abs(q[1]) < lo || Math.abs(q[1]) > hi || (p[0] - X) * (q[0] - X) >= 0) return [q];
      const d = Math.sign(q[0] - p[0]) * .22, u = Math.abs(q[0] - X) > .3 ? X + d : null; if (Math.abs(q[2] - a[2]) > .12) return [q];
      return [[X - d, q[1], p[2]], [X - d, q[1], p[2] - .15], ...u === null ? [[q[0], q[1], q[2] - .15], q] : [[u, q[1], q[2] - .15], [u, q[1], q[2]], q]];
    });
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const {LISTS, listOf, RUNS_AT} = await import('../../ship/networks.mjs'), {resolve} = await import('../../ship/systems.mjs'), mine = runs(), ids = new Set(mine.map(e => e.id));
  const all = [...LISTS.filter(n => n !== 'decks-pipes').flatMap(n => [...listOf(n).values()]), ...mine], own = resolve(all).faults.filter(f => ids.has(f.slice(0, f.indexOf(': '))));
  if (!process.argv.includes('--check')) writeFileSync(new URL('decks-pipes.json', RUNS_AT), '[\n' + mine.map(e => JSON.stringify(e)).join(',\n') + '\n]\n');
  for (const f of [...lost, ...own]) console.log(f);
  console.log(`${mine.length} entries, ${own.length} faults`); if (own.length) process.exitCode = 1;
}
