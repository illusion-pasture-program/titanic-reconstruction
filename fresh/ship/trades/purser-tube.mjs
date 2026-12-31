// The pneumatic tubes from the partition of the operators' bedroom to the enquiry office on C,
// with their clamps, sleeves, deck collars, casings, both ends, the pump and its pipe and cable.
// The line is ship/purser-tube.mjs; the mouths in the wireless room are drawn by trades/marconi.mjs.
import {add, len, mix3, mul, place, sub, unit} from '../core.mjs';
import {listOf} from '../networks.mjs';
import {deckZ, headAt} from '../plan.mjs';
import {ORIGIN} from '../props/purser-tube-way.mjs';
import {ALONG, CASES, DOWN, FOOT, GAP, HOUSE, LOW, OUT, PARTITION, PUMP, SIZE, TUBES, between, curve, downward, runs} from '../purser-tube.mjs';

// Out of reach nobody rubs it: brown brass, its couplings a little brighter.
const B = 'store/brass-dull', R = SIZE / 2, NET = ['signal/message-tube/1', 'signal/message-tube/2'];
const SEEN = 'P. Stephenson from film of the wreck, 2001 (Encyclopedia Titanica, thread 17039)', IN = {status: 'inferred', parent: 'purser', net: NET, material: B};
const axis = (o, d) => { const Z = unit(d), h = Math.abs(Z[2]) > .9 ? [1, 0, 0] : [0, 0, 1], X = unit(sub(h, mul(Z, h[0] * Z[0] + h[1] * Z[1] + h[2] * Z[2]))), Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]]; return {X, Y, Z, o, flip: false}; };

// Both tubes over one stretch: the brass, a sleeve over each joint, and at every clamp a strap
// round each with a bar to what carries it. `hang(p)`: from there to the steel or the wall.
function pair(g, lines, {every = 1.5, joint = 2.44, hang, sides = 16, bare = false}) {
  // Light is worked out at the rings, and the ends of a straight run lie in walls and decks: rings between.
  const fine = l => l.flatMap((p, i) => { if (!i) return [p]; const o = l[i - 1], n = Math.ceil(len(sub(p, o)) / .5); return Array.from({length: n}, (_, k) => mix3(o, p, (k + 1) / n)); });
  for (const l of lines) g.tube(fine(l), R, sides, {caps: false}); if (bare) return;
  const at = (l, m) => { for (let i = 1; i < l.length; i++) { const d = len(sub(l[i], l[i - 1])); if (m <= d || i === l.length - 1) return {p: mix3(l[i - 1], l[i], Math.min(1, m / d)), d: unit(sub(l[i], l[i - 1])), straight: d > .2}; m -= d; } }, long = l => l.reduce((s, p, i) => i ? s + len(sub(p, l[i - 1])) : 0, 0);
  const near = (l, p) => { let best = null; for (let i = 1; i < l.length; i++) { const e = sub(l[i], l[i - 1]), k = e[0] ** 2 + e[1] ** 2 + e[2] ** 2, q = sub(p, l[i - 1]), t = Math.max(0, Math.min(1, (e[0] * q[0] + e[1] * q[1] + e[2] * q[2]) / k)), c = add(l[i - 1], mul(e, t)), off = len(sub(c, p)); if (!best || off < best.off) best = {off, p: c, d: unit(e)}; } return best; };
  const ring = (q, r, h) => g.at(axis(q.p, q.d), () => g.turn([[R - .001, -h], [r, -h + .001], [r, h - .001], [R - .001, h]], sides));
  // A bend is a piece of its own, let into a coupling at each end: a thick sleeve between two beads.
  const coupling = (p, d) => g.at(axis(p, d), () => g.turn([[R - .001, -.036], [R + .004, -.036], [R + .0075, -.033], [R + .0075, -.026], [R + .004, -.023], [R + .004, .023], [R + .0075, .026], [R + .0075, .033], [R + .004, .036], [R - .001, .036]], sides)), joints = [];
  g.mat('store/brass-satin'); for (const l of lines) for (let i = 1; i < l.length - 1; i++) { const a = sub(l[i], l[i - 1]), b = sub(l[i + 1], l[i]), bent = len(sub(unit(a), unit(b))) > .02; for (const [d, out, k] of [[a, -1, i - 1], [b, 1, i + 1]]) if (bent && len(d) > .12) { const p = add(l[i], mul(unit(d), out * .036)); joints.push(p); coupling(p, unit(d)); void k; } }
  const L = long(lines[0]), N = Math.max(1, Math.round(L / every)), clamps = Array.from({length: N}, (_, i) => (i + .5) * L / N);
  for (const m of clamps) { const a = at(lines[0], m); if (!a.straight) continue; const b = near(lines[1], a.p), both = [a, b].sort((p, q) => q.p[2] - p.p[2]); for (const q of both) ring(q, R + .003, .011);
    const [u, v] = both, bar = (p, q) => { const d = sub(q, p), l = len(d); if (l < .01) return; g.at(axis(p, d), () => g.box([-.010, -.002, 0], [.010, .002, l], {bevel: 0})); }; bar(add(u.p, mul(unit(sub(v.p, u.p)), R)), sub(v.p, mul(unit(sub(v.p, u.p)), R)));
    for (const q of Math.abs(u.p[2] - v.p[2]) > .05 && Math.abs(u.d[2]) < .5 ? [u] : [u, v]) { const e = hang(q.p); bar(add(q.p, mul(unit(sub(e, q.p)), R)), e); } }
  for (let m = joint * .8; m < L; m += joint) { const a = at(lines[0], m); if (!a.straight || clamps.some(c => Math.abs(c - m) < .1) || joints.some(j => len(sub(j, a.p)) < .25)) continue; for (const q of [a, near(lines[1], a.p)]) ring(q, R + .0045, .040); }
}
const up = deck => p => [p[0], p[1], headAt(deck, p[0]) - .02], back = x => p => [x, p[1], p[2]];
const collars = g => { for (const i of [0, 1]) { g.at(place(HOUSE, DOWN - GAP * i, deckZ('boat', HOUSE)), () => g.turn([[.050, 0], [.050, .006], [R + .006, .008], [R + .004, .030], [R, .032]], 16)); } };

export function tubeWay(ship) {
  // Each stretch belongs to the rooms of its own deck.
  const deckOf = {boat: 'boat', pump: 'boat', A: 'A', B: 'B', C: 'C', end: 'C'}, s = {part: (o, draw) => ship.part({region: 'cabins-' + deckOf[o.id.split('-').at(-1)], ...o}, draw)};
  const lines = [downward(0), downward(1)], cut = (a, b) => lines.map(l => between(l, a, b)), z = d => deckZ(d, HOUSE), all = runs(), one = id => all.find(e => e.id === id);
  s.part({...IN, id: 'purser/tube-boat', name: 'Pneumatic tubes in the officers’ passage and the lift gear house', evidence: SEEN, note: 'Reported from film of the wreck: into the starboard passage and side by side there. The report then leads them out into the entrance, along its forward wall; here they go through the gear house instead, so that nothing lies open in the hall. That way, heights, bends of .60 and clamps are inferred.'}, g => { g.step = .5; g.mat(B); pair(g, cut([1, PARTITION], [2, z('boat')]), {hang: p => p[2] < 30.6 ? back(165.965)(p) : up('boat')(p), sides: 18}); collars(g); });
  // Down past A and B: behind the panelling at the back of the starboard lift, clear of its car.
  for (const [deck, next] of [['A', 'boat'], ['B', 'A']]) s.part({...IN, id: `purser/tube-${deck}`, name: `Pneumatic tubes in the lift shaft past ${deck} deck`, evidence: `${SEEN}: down behind the panelling`, note: 'On the after wall of the shaft of the starboard first-class lift. Which wall they stood behind is not known.'}, g => { g.step = .8; g.mat(B); pair(g, cut([2, z(next) - .012], [2, z(deck)]), {hang: back(165.703), sides: 8, joint: 9}); });
  const OVER = 'British inquiry, questions 16644 to 16647: to the enquiry office on C', FRONT = CASES[0].boxes[1][0][0];
  s.part({...IN, id: 'purser/tube-C', name: 'Pneumatic tubes over C deck', evidence: OVER, note: 'Way inferred: out of the lift shaft between two beams, over the bathroom beside cabin C 39 and the corner of that cabin, over the short passage; cased from end to end.'}, g => { g.step = .8; g.mat(B); pair(g, cut([2, z('B') - .012], [0, FRONT]), {hang: up('C'), sides: 8, joint: 9}); });
  s.part({...IN, id: 'purser/tube-office-C', name: 'Pneumatic tubes in the enquiry office', evidence: OVER, note: 'Way inferred: along behind the front of the offices.'}, g => { g.step = .5; g.mat(B); pair(g, cut([0, FRONT], null), {hang: p => p[2] < LOW - GAP - .05 ? [p[0], ALONG + .11, p[2]] : up('C')(p), sides: 18}); });
  // Where they come out of the panelling: an oak board, scribed over its mouldings, and a brass collar round each. Without them the
  // tubes seemed to end in the air before the wall (note 177). Inferred.
  s.part({...IN, id: 'purser/tube-collars-C', name: 'Board and collars where the tubes enter the office', evidence: OVER, note: 'Form inferred.'}, g => {
    const face = 163.540, back = 163.584, z = LOW - GAP / 2; g.mat('store/oak'); g.box([face, ALONG - .080, z - .135], [back, ALONG + .080, z + .135], {bevel: .005, skip: '+x'});
    g.mat('store/brass-satin'); for (const i of [0, 1]) g.at(axis([face, ALONG, LOW - GAP * i], [-1, 0, 0]), () => g.turn([[.054, -.001], [.054, .004], [R + .008, .009], [R + .004, .022], [R - .001, .023]], 20));
  });
  // Casings wherever passengers come: like the beam cases in the passages, white in the bathroom and cabin.
  for (const c of CASES) s.part({id: 'purser/tube-case-' + c.id, name: c.name, parent: 'purser', material: c.material, status: 'inferred', evidence: SEEN + ': behind the panelling', note: `Under the ceiling, in ${c.where}. Form inferred.`}, g => { g.step = .6; g.mat(c.material); for (const [lo, hi] of c.boxes) g.box(lo, hi, {bevel: .004}); });
  // The office end, with its basket and a shelf.
  s.part({id: 'purser/tube-end', name: 'Ends of the pneumatic tubes behind the counter', parent: 'purser', material: 'store/oak-plain', status: 'inferred', net: NET, evidence: 'British inquiry, questions 16644 to 16647', note: 'Place inferred: on the pier between the wide and the forward arch, at the hand of the clerk who takes the messages in.'}, g => {
    const {wall: w, floor: f, shelf: top} = OUT, q = -Math.PI / 2, a = FOOT.x - .25, b = FOOT.x + .42; g.step = .5; g.mat('store/oak-plain'); g.box([a, w - .27, top - .022], [b, w, top], {bevel: .004}); for (const x of [a + .05, b - .09]) { const ring = [[0, 0], [-.22, 0], [-.22, -.03], [-.03, -.20], [0, -.20]]; for (const e of [0, .022]) g.fill(ring, ([y, h]) => [x + e, w + y, top - .022 + h], {flip: e === 0}); g.loft([...ring, ring[0]].map(([y, h]) => [0, .022].map(e => [x + e, w + y, top - .022 + h])), {both: true}); }
    g.put('prop/purser-tube-terminal', FOOT.x, w, FOOT.z, q); g.put('prop/marconi-basket', FOOT.x - .115, w - .13, top, q);
    // The next carrier to go up stands beside the bell, with its machine.
    g.put('prop/purser-tube-way', ...ORIGIN[1], 0, {with: {way: 1}});
    for (const [x, y, t] of [[.29, -.14, 2.1], [.36, -.08, 1.2]]) g.put('prop/purser-tube-carrier', FOOT.x + x, w + y, top, t);
  });
  // The carrier that goes down stands ready under the bell mouth, on the desk of the wireless room.
  if (ship.parts.some(p => p.id === 'marconi')) ship.part({id: 'purser/tube-send', name: 'Carrier for the enquiry office', parent: 'marconi', material: B, status: 'inferred', net: NET, evidence: 'st0378 (Titanic): the bell mouth', note: 'The plate shows no carrier. Form after shop tubes.'}, g => g.put('prop/purser-tube-way', ...ORIGIN[0], 0, {with: {way: 0}}));
  s.part({id: 'purser/tube-pump', name: 'Air pump of the pneumatic tubes, with its pipe', parent: 'purser', material: B, status: 'sister', ship: 'Olympic', net: ['signal/message-tube/air', 'signal/message-tube/pump', 'el/signal/message-tube'], evidence: '1935 sale of Olympic, lot 3650; ' + SEEN, note: 'In the lift gear house, behind the after wall of the wireless room. The exact place, bore and cable are inferred.'}, g => {
    g.step = .5; g.put('prop/purser-tube-blower', PUMP.x, PUMP.y, PUMP.z); const air = one('signal/message-tube/air'), l = curve(air), p = air.path[0]; g.mat(B); g.tube(l, air.size / 2, 14); g.at(axis([p[0] - R - .012, p[1], p[2]], [1, 0, 0]), () => g.turn([[.026, -.012], [.034, -.010], [.034, .004], [.030, .014]], 16)); g.at(axis([169.965, p[1], p[2]], [-1, 0, 0]), () => g.turn([[.055, 0], [.055, .005], [.028, .007]], 16));
    g.mat('store/iron-japanned'); const c = one('el/signal/message-tube'); g.tube(curve(c, Math.PI / 12), c.size / 2, 6); void TUBES;
  });
  // The fuse box of the wireless room, on the forward wall of an officer's cabin: the pump's cable
  // begins there. With the two cables that feed it, from the deck up.
  const FEED = ['el/feeder/cable/wireless', 'el/em/cable/wireless'];
  s.part({id: 'purser/tube-supply-pump', name: 'Fuse box of the wireless room, with its cables', parent: 'purser', material: 'store/black-paint-cast', status: 'inferred', net: ['el/box/wireless', ...FEED], evidence: 'The Shipbuilder 1911, p. 0304 and Fig. 127: fuse boxes, .8 high; place by the runs of electrical', note: 'Room and place inferred.'}, g => {
    const list = listOf('electrical'), [x, y, top] = list.get('el/box/wireless').at, z = top + .04 /* the cables end inside it */, wall = 171.71, f = x - .055; g.mat('store/black-paint-cast'); g.box([f, y - .475, z - .8], [wall, y + .475, z], {bevel: .008, step: .4}); g.box([f - .012, y - .445, z - .77], [f, y + .445, z - .03], {bevel: .004, step: .4});
    g.mat('store/brass-satin'); for (const e of [-.26, .26]) g.box([f - .020, y + e - .012, z - .43], [f - .012, y + e + .012, z - .37], {step: 1});
    g.mat('store/iron-japanned'); for (const id of FEED) { const e = list.get(id); g.tube(between(curve(e, Math.PI / 12), [2, deckZ('boat', 171.4) - .012], null), e.size / 2, 8); }
  });
}
