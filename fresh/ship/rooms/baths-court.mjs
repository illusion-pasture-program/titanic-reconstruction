// Racquet court, post office and mail room.
//
// The court follows The Shipbuilder's Fig. 89 (Olympic). No picture of the
// post office or the mail room is known: they are the plan's rooms and racks.
import {roomOf, itemsIn, plan, deckZ, UNDER} from '../plan.mjs';
import {between} from '../steel.mjs';
import {railing} from '../fittings.mjs';
import {place, mix, range, TAU, inRoom, outline, walls, slab, flat, bar, rail, field, drum, rod, lie, along, onWall} from './baths-lib.mjs';
import {plainRoom} from './baths-turkish.mjs';
import {backFace, backFrame, farSide} from '../door-back.mjs';
import {clearNear} from '../lamp-air.mjs';

export const courtRooms = ['g-squash', 'g-post-office', 'orlop-mail'];
const X0 = 200.254, X1 = 209.382, B = 3.048, Z = plan.houses.G.court.z, TOP = 14.66, FIG = 'The Shipbuilder 1911, Fig. 89';
export const courtViews = () => {
  const v = (id, name, e, t, fov) => { const f = roomOf(id).floor; return {name, group: id === 'orlop-mail' ? 'Machinery and holds' : 'E, F and G decks', eye: [e[0], e[1], f(e[0]) + e[2]], target: [t[0], t[1], f(t[0]) + t[2]], fov}; };
  return {
    'squash': {name: 'Racquet court (Fig. 89)', group: 'E, F and G decks', eye: [208.7, -2.5, Z + 1.95], target: [202.3, 1.4, Z + 2.25], fov: 62},
    'squash-front': {name: 'Racquet court, front wall', group: 'E, F and G decks', eye: [200.7, 1.2, Z + 1.7], target: [209.3, -.3, Z + 1.9], fov: 66},
    'post-office': v('g-post-office', 'Post office', [204.4, -10.7, 1.6], [201.0, -6.2, .95], 70),
    'mail-room': v('orlop-mail', 'Mail room', [203, -5.12, 1.6], [205.9, -4.34, 1.2], 74), // in the way to the stair: where it stood before, the sacks now lie
    'mail-stair': v('orlop-mail', 'Mail room, stair to the post office', [202.0, -1.2, 1.6], [205.9, -5.4, 1.1], 62),
  };
};

export function court(s) {
  s.part({id: 'baths/court', name: 'Racquet court', parent: 'baths', material: 'bathsCourt', evidence: 'The Shipbuilder 1911, Plate V, class of 1911; The Shipbuilder 1911, “30 ft long and 20 ft wide”', status: 'sister', ship: 'Olympic'});
  const part = (id, name, material, note, draw) => s.part({id: 'baths/court/' + id, name, parent: 'baths/court', material, evidence: FIG, status: 'sister', ship: 'Olympic', note}, g => { g.step = .45; draw(g); });
  const e = .05, a = X0 + e, b = X1 - e, w = B - e, side = (g, p, q, draw) => g.at(onWall(p, q, 0, Z), () => draw(Math.hypot(q[0] - p[0], q[1] - p[1])));
  const H = TOP - Z, D = [b - 202.109, b - 201.303], G = {a: w - 2.99 + .0, b: w + .06, lo: 13.22 - Z, hi: 14.56 - Z};
  // After wall runs from port to starboard: s = w - y.
  G.a = w + .06; G.b = w + 2.99;
  part('walls', 'Plain walls', 'bathsCourt', 'Level overhead inferred.', g => {
    side(g, [a, -w], [b, -w], L => slab(g, .002, .002, L - .002, H - .002)); side(g, [b, -w], [b, w], L => slab(g, .002, .002, L - .002, H - .002));
    side(g, [b, w], [a, w], L => slab(g, .002, .002, L - .002, H - .002, 0, {holes: [[D[0], .005, D[1], 1.96]]}));
    side(g, [a, w], [a, -w], L => slab(g, .002, .002, L - .002, H - .002, 0, {holes: [[G.a, G.lo, Math.min(G.b, L - .01), G.hi]]}));
    // Overhead, with a sunk panel of light.
    const P = [203.6, -1.0, 206.2, .9]; g.fill([[a + .005, -w + .005], [b - .005, -w + .005], [b - .005, w - .005], [a + .005, w - .005]], ([x, y]) => [x, y, TOP], {flip: true, holes: [P]});
    for (const [p, q] of [[[P[0], P[1]], [P[2], P[1]]], [[P[2], P[1]], [P[2], P[3]]], [[P[2], P[3]], [P[0], P[3]]], [[P[0], P[3]], [P[0], P[1]]]]) g.at(onWall(p, q, 0, TOP), () => slab(g, 0, 0, Math.hypot(q[0] - p[0], q[1] - p[1]), .16));
    g.mat('bathsBulb'); g.fill([[P[0], P[1]], [P[2], P[1]], [P[2], P[3]], [P[0], P[3]]], ([x, y]) => [x, y, TOP + .15], {flip: true});
    g.mat('white'); for (const x of range(P[0], P[2], 4)) g.box([x - .018, P[1], TOP + .02], [x + .018, P[3], TOP + .06], {}); for (const y of range(P[1], P[3], 3)) g.box([P[0], y - .018, TOP + .02], [P[2], y + .018, TOP + .06], {});
    for (const x of [204.2, 205.6]) for (const y of [-.6, .5]) g.lamp([x, y, TOP - .02], [1, .88, .70], 9, .25);
  });
  // The court rises through F, where passages run along it and a stair comes up: there its walls show their other
  // side. White plate, inferred. The after end is bulkhead D.
  part('outside', 'Outer side of the walls on F', 'steelWhite', 'No picture is known; plain white plate inferred.', g => {
    const W = B + .012, F = x => deckZ('F', x) + .004, z = Math.min(F(X0), F(X1)), top = deckZ('E', (X0 + X1) / 2) - UNDER;
    for (const [p, q] of [[[X1, -W], [X0 + .05, -W]], [[X0 + .05, W], [X1, W]], [[X1 + .012, W], [X1 + .012, -W]]]) g.at(onWall(p, q, 0, z), () => slab(g, 0, 0, Math.hypot(q[0] - p[0], q[1] - p[1]), top - z));
  });
  part('floor', 'Dark floor and its lines', 'bathsCourtFloor', 'Raised timber floor. Places of the lines are read by eye from the drawing.', g => {
    g.fill([[a + .005, -w + .005], [b - .005, -w + .005], [b - .005, w - .005], [a + .005, w - .005]], ([x, y]) => [x, y, Z], {uv: ([x, y]) => [y, x]});
    g.mat('bathsLine'); const line = (x0, y0, x1, y1) => g.fill([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], ([x, y]) => [x, y, Z + .002], {step: .6}); const short = X0 + 4.1; line(short - .022, -w + .01, short + .022, w - .01); line(a + .01, -.022, short, .022);
  });
  part('front', 'Board and line on the front wall', 'bathsTin', 'Edges of both show at the right of the drawing.', g => side(g, [b, -w], [b, w], L => { g.box([.01, 0, .005], [L - .01, .022, .46], {bevel: .004, skip: '-y'}); g.box([.01, 0, 1.90], [L - .01, .004, 1.955], {skip: '-y'}); }));
  part('side-lines', 'Lines round the walls', 'bathsGymWhite', 'A thin line crosses the after wall in the drawing.', g => { g.mat('steelGrey'); side(g, [a, w], [a, -w], L => g.box([.01, 0, 2.28], [L - .01, .002, 2.30], {skip: '-y'})); });
  part('door', 'Flush door', 'bathsCourt', '', g => side(g, [b, w], [a, w], () => {
    const leaf = draw => g.leaf([D[0] + .006, 0], [D[1] - .006, 0], '', draw);
    const far = farSide(g, (D[0] + D[1]) / 2, -e); backFrame(g, far, D[0], D[1], 1.96, -e, -.012); // the side to the berths
    leaf(() => { slab(g, D[0] + .006, .012, D[1] - .006, 1.95, -.004); backFace(g, far, D[0] + .006, D[1] - .006, 1.956, -e, {to: -.006}); }); g.mat('dark'); for (const x of [D[0], D[1] - .006]) slab(g, x, .005, x + .006, 1.96, -.012); slab(g, D[0], 1.95, D[1], 1.96, -.012); slab(g, D[0], .005, D[1], .012, -.012);
    leaf(() => { g.mat('brass'); g.box([D[0] + .06, -.004, .96], [D[0] + .20, .0, 1.10], {}); g.at(lie(D[0] + .13, .004, 1.03), () => g.turn([[.03, -.004], [.035, 0], [.03, .003]].reverse(), 16)); });
    void field;
  }));
  part('gallery', 'Window of the spectators’ gallery', 'white', 'Glass and netting closed off just behind the wall. The gallery beyond belongs to the deck above.', g => side(g, [a, w], [a, -w], L => {
    const p = G.a, q = Math.min(G.b, L - .01), n = 5; g.mat('dark'); slab(g, p, G.lo, q, G.hi, -.045);
    g.mat('bathsFigured'); g.mat('white'); for (const [u0, v0, u1, v1] of [[p, G.lo, q, G.lo + .05], [p, G.hi - .05, q, G.hi], [p, G.lo, p + .04, G.hi], [q - .04, G.lo, q, G.hi]]) g.box([u0, -.04, v0], [u1, .012, v1], {bevel: .004});
    for (let i = 1; i < n; i++) { const x = mix(p, q, i / n); g.box([x - .018, -.04, G.lo], [x + .018, .006, G.hi], {bevel: .003}); }
    g.mat('steelGrey'); const W = q - p, V = G.hi - G.lo, P = .085; for (const k of [1, -1]) for (let c = -V; c < W; c += P) { const s0 = Math.max(0, c), s1 = Math.min(W, c + V); if (s1 - s0 < .01) continue; rod(g, [p + s0, -.02, k > 0 ? G.lo + s0 - c : G.hi - s0 + c], [p + s1, -.02, k > 0 ? G.lo + s1 - c : G.hi - s1 + c], .0016, 3); }
    g.mat('glass'); g.fill([[p, G.lo], [q, G.lo], [q, G.hi], [p, G.hi]], ([u, v]) => [u, -.012, v], {flip: true});
  }));
  mail(s);
}

// --- mail -----------------------------------------------------------------------------
function sack(g, x, y, z, r, h, {turn = 0, lean = 0, lie: flatOn = false, mat = 'bathsSack'} = {}) {
  const M = 20, prof = [[.02, 0], [.86, .008], [1.02, .07], [1.10, .22], [1.08, .42], [.98, .60], [.80, .74], [.56, .84], [.33, .90], [.27, .925], [.36, .96], [.46, 1.0], [.30, .985], [.01, .96]];
  const draw = () => { g.mat(mat); g.loft(prof.map(([k, t], i) => range(0, M - 1, M - 1).map(j => { const q = j / M * TAU, fold = 1 + (i > 5 ? .12 : i > 3 ? .05 : .02) * Math.sin(q * 9 + turn * 7) + .055 * Math.sin(q * 2 + turn * 5 + i * .45) + .035 * Math.sin(q * 3 + turn * 11 - i * .6), sq = 1 - .07 * Math.cos(4 * q); return [r * k * fold * sq * Math.cos(q), r * .82 * k * fold * sq * Math.sin(q), h * t]; })), {closeU: true}); g.mat('rope'); g.tube(range(0, TAU, 12).map(q => [r * .29 * Math.cos(q), r * .24 * Math.sin(q), h * .925]), .008, 5); };
  if (flatOn) g.at({X: [Math.cos(turn), Math.sin(turn), 0], Y: [0, 0, -1].map((v, i) => i === 2 ? 1 : 0), Z: [Math.sin(turn), -Math.cos(turn), 0], o: [x, y, z + r * .8], flip: false}, draw); else g.at(place(x, y, z, turn, {tilt: lean}), draw);
}
function mail(s) {
  const P = {status: 'inferred', solid: true};
  for (const [name, seed] of [['a', 0], ['b', 1], ['c', 2]]) s.kind('baths/mailbags-' + name, {...P, evidence: 'The Shipbuilder 1911, Plate V: mail stowage', material: 'bathsSack', note: 'Heap of sacks. Number and look inferred.'}, g => {
    const R = i => ((Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1 + 1) % 1;
    for (let i = 0; i < 6; i++) { const x = -.39 + (i % 3) * .39, y = -.165 + (i > 2 ? .33 : 0); sack(g, x + (R(i) - .5) * .05, y + (R(i + 9) - .5) * .04, 0, .185 + R(i + 3) * .03, .60 + R(i + 5) * .16, {turn: R(i) * 6, lean: (R(i + 2) - .5) * .30, mat: (i + seed) % 5 === 4 ? 'bathsSackBlue' : i % 3 === seed ? 'mailBag' : 'bathsSack'}); }
    for (let i = 0; i < 2; i++) sack(g, -.30 + i * .54 + seed * .03, .34 - seed * .05, .50 + i * .05, .20, .68, {turn: (R(i + 20) - .5) * .5, lie: true, mat: i === seed % 2 ? 'mailBag' : 'bathsSack'});
  });
  s.kind('baths/sorting-rack', {...P, evidence: 'The Shipbuilder 1911, Plate V, class of 1911', material: 'pine', note: 'The plan outlines each rack. Pigeon holes, table and letters inferred.'}, g => {
    // Front to +y, back at -y.
    const L = 1.853, B2 = .747, H = 1.953, a = -L / 2, back = -B2 / 2, front = back + .30, z0 = .86, n = 12, m = 7, dx = (L - .04) / n, dz = (H - z0 - .05) / m;
    g.box([a, back, 0], [a + .025, front, H], {}); g.box([-a - .025, back, 0], [-a, front, H], {}); g.quad([-a, back + .006, 0], [-L, 0, 0], [0, 0, H], {step: .4}); g.quad([a, back, 0], [L, 0, 0], [0, 0, H], {step: .4}); g.box([a, back, H - .025], [-a, front + .01, H], {bevel: .003});
    for (let i = 1; i < n; i++) g.box([a + .02 + i * dx - .005, back + .006, z0], [a + .02 + i * dx + .005, front, H - .03], {skip: '-y'}); for (let k = 0; k <= m; k++) g.box([a + .02, back + .006, z0 + k * dz - .005], [-a - .02, front, z0 + k * dz + .005], {skip: '-y'});
    // Sloping-front table with a ledge under the holes.
    g.box([a, back, z0 - .06], [-a, B2 / 2, z0 - .02], {bevel: .006, step: .4}); g.box([a, B2 / 2 - .018, z0 - .02], [-a, B2 / 2, z0 + .02], {bevel: .004}); g.box([a + .03, back + .02, z0 - .16], [-a - .03, B2 / 2 - .03, z0 - .06], {}); for (const x of [a + .05, -a - .05]) g.box([x - .03, B2 / 2 - .09, 0], [x + .03, B2 / 2 - .03, z0 - .06], {bevel: .004}); g.box([a + .03, back + .02, .16], [-a - .03, B2 / 2 - .05, .185], {});
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
      const h = (i * 7 + k * 11 + i * k) % 9, x = a + .02 + (i + .5) * dx, z = z0 + k * dz + .006; g.mat('bathsPaper'); g.box([x - .03, front, z0 + k * dz - .0055], [x + .03, front + .0015, z0 + k * dz + .0055 + .009], {skip: '-y'});
      if (h > 6) continue; g.mat(h % 4 === 1 ? 'bathsPaperBlue' : 'bathsPaper'); g.box([x - dx * .40, back + .03, z], [x + dx * (.30 + h * .015), front - .02 - h * .008, z + .012 + h * .014], {bevel: .002}); if (h > 3) { g.mat('bathsPaper'); g.box([x - dx * .36, back + .05, z + .013 + h * .014], [x + dx * .34, front - .05, z + .022 + h * .014], {}); }
    }
    g.mat('bathsPaper'); for (const [x, y, t, h] of [[-.55, .20, .1, .05], [-.2, .24, -.2, .03], [.3, .19, .3, .07], [.62, .23, -.1, .04]]) g.at(place(x, y, z0 - .019, t), () => { g.box([-.075, -.05, 0], [.075, .05, h], {bevel: .002}); g.mat('rope'); g.box([-.077, -.004, -.0], [.077, .004, h + .0015], {}); g.mat('bathsPaper'); });
  });
  s.kind('baths/mail-table', {...P, evidence: 'The Shipbuilder 1911, Plate V, class of 1911', material: 'pine', note: 'Form and contents inferred.'}, g => {
    const L = 2.31, W = .742, Z1 = .80; g.box([-L / 2, -W / 2, Z1 - .04], [L / 2, W / 2, Z1], {bevel: .006, step: .4}); g.box([-L / 2 + .06, -W / 2 + .06, Z1 - .15], [L / 2 - .06, W / 2 - .06, Z1 - .04], {}); for (const x of [-L / 2 + .09, L / 2 - .09]) for (const y of [-W / 2 + .09, W / 2 - .09]) g.box([x - .035, y - .035, 0], [x + .035, y + .035, Z1 - .15], {bevel: .005}); g.box([-L / 2 + .09, -.02, .14], [L / 2 - .09, .02, .18], {}); for (const x of [-L / 2 + .09, L / 2 - .09]) g.box([x - .018, -W / 2 + .09, .135], [x + .018, W / 2 - .09, .185], {});
    g.mat('bathsPaper'); for (let i = 0; i < 9; i++) { const x = -.9 + i * .22, h = .02 + (i * 5 % 7) * .014; g.at(place(x, (i * 3 % 5 - 2) * .08, Z1, i * 1.7), () => { g.mat(i % 4 === 2 ? 'bathsPaperBlue' : 'bathsPaper'); g.box([-.08, -.055, 0], [.08, .055, h], {bevel: .002}); }); }
    g.mat('iron'); g.at(place(.95, .18, Z1), () => { g.turn([[0, 0], [.04, 0], [.04, .012], [.012, .02], [.012, .06], [0, .06]], 14); g.mat('mahogany'); g.turn([[.012, .06], [.02, .09], [.012, .13], [0, .135]], 12); }); g.mat('bathsSack'); sack(g, -.85, -.16, Z1, .14, .34, {turn: 1});
  });
  const heap = (g, i) => { const k = 'abc'[Math.round(Math.abs(i.x * 3.7 + i.y * 5.3)) % 3]; g.put('baths/mailbags-' + k, i.x, i.y, .004, i.angle + (Math.round(i.x * 7) % 2 ? Math.PI : 0)); };
  const fit = {sorting: 'baths/sorting-rack', staffTable: 'baths/mail-table', mailbags: heap};
  s.part({id: 'baths/mail', name: 'Post office and mail room', parent: 'baths', material: 'white', evidence: 'The Shipbuilder 1911, Plate V, class of 1911', status: 'sister', ship: 'Olympic'});
  const well = [203.924, -5.715, 206.284, -4.645];
  plainRoom(s, 'g-post-office', 'baths/mail', {name: 'Post office', rows: [1.97, 2.0], ev: 'The Shipbuilder 1911, Plate V, class of 1911', bare: true, c: 2.29, floor: 'scrubbed', fit, power: 1.5, lamps: [[201.9, -10.6], [204, -10.2], [202.3, -8.2], [204.4, -7.6], [207.4, -5.7], [202.6, -4.6]]});
  plainRoom(s, 'orlop-mail', 'baths/mail', {name: 'Mail room', ev: 'The Shipbuilder 1911, Plate V, class of 1911', bare: true, c: 2.25, floor: 'scrubbed', fit, power: 1.7, holes: [well], lamps: [[202.2, -1.6], [206.6, -1.6], [203.2, -6.6], [207.6, -4.2], [207.4, -7.4], [211.6, -4.4], [211.8, -7.6], [214.6, -5.8], [203.6, -9.4]]});
  for (const [id, key, c] of [['g-post-office', 'post-office', 2.29], ['orlop-mail', 'orlop-mail', 2.25]]) s.part({id: 'baths/mail/steel-' + key, name: 'Beams and frames', parent: 'baths/mail', material: 'white', evidence: 'Frames spaced as in st0280', status: 'inferred', note: 'Depth and spacing inferred.'}, g => inRoom(g, id, r => {
    g.step = .5; const o = outline(walls(id));
    for (const {x} of between(r.box[0] + .05, r.box[2] - .1)) for (const [y0, y1] of spans(o, x)) {
      const cuts = id === 'orlop-mail' && x > well[0] - .1 && x < well[2] + .1 ? [[y0, well[1] - .03], [well[3] + .03, y1]] : [[y0, y1]];
      for (const [p, q] of cuts) if (q - p > .1) bar(g, [[-.006, 0], [-.006, -.13], [-.045, -.135], [-.045, -.145], [.045, -.145], [.045, -.135], [.006, -.13], [.006, 0]], [x, p, c], [x, q, c], {step: .5});
      if (y0 < -8.4) { g.box([x - .006, y0 + .03, 0], [x + .006, y0 + .15, c - .02], {step: .5}); g.box([x - .045, y0 + .14, 0], [x + .045, y0 + .152, c - .13], {step: .5}); }
    }
  }));
  s.part({id: 'baths/mail/stair', name: 'Stair between the mail room and the post office', parent: 'baths/mail', material: 'steelGrey', evidence: 'The Shipbuilder 1911, Plate V, class of 1911', status: 'sister', ship: 'Olympic', note: 'Rise worked out from the two decks. Form inferred.'}, g => {
    const run = (Array.isArray(plan.runs) ? plan.runs : Object.values(plan.runs)).find(r => r.id === 'mail-o'), f = run.c.flights[0], top = run.c.top, [a, lo, b, hi] = well;
    g.step = .4; f.treads.forEach(t => { const x = t.polygon.map(p => p[0]), y = t.polygon.map(p => p[1]); g.mat('scrubbed'); g.box([Math.min(...x) - .03, Math.min(...y) + .05, t.z - .035], [Math.max(...x), Math.max(...y) - .05, t.z], {bevel: .004}); g.mat('brass'); g.box([Math.min(...x) - .031, Math.min(...y) + .08, t.z - .012], [Math.min(...x) + .012, Math.max(...y) - .08, t.z + .002], {}); });
    g.mat('steelGrey'); const slope = (f.hi - f.lo) / (b - a), z = x => f.lo + slope * (x - a);
    for (const y of [lo + .03, hi - .05]) { g.box([a, y, f.lo], [a + .02, y + .02, f.lo + .2], {}); for (const [p, u, v, e] of [[y, -.14, .20, 1], [y + .02, -.14, .20, -1]]) g.fill([[a, z(a) + .02], [b, z(b) + u], [b, z(b) + .04], [b - .14, z(b) + .04], [a, z(a) + v]], ([x, h]) => [x, p, h], {flip: e < 0, step: .5}); }
    g.mat('brass'); for (const y of [lo + .04, hi - .04]) { g.tube([[a + .04, y, f.lo + .12], [a + .04, y, f.lo + 1.0], [a + .10, y, z(a + .10) + 1.0], [b - .45, y, z(b - .45) + 1.0]], .017, 8); rod(g, [a + 1.0, y, z(a + 1) + .1], [a + 1.0, y, z(a + 1) + 1.0], .012); }
    // The sides of the opening, up to the deck above, and the little lobby over it.
    g.mat('white'); const c = x => roomOf('orlop-mail').floor(x) + 2.25, G = x => roomOf('g-post-office').floor(x);
    const wall = (p, q, y0, y1) => g.at(onWall(p, q, 0, 0), () => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), at = s => mix(p[0], q[0], s / L); g.fill([[0, y0(at(0))], [L, y0(at(L))], [L, y1(at(L))], [0, y1(at(0))]], ([u, v]) => [u, 0, v], {flip: true, step: .4}); });
    const head = x => G(x) + 2.29, y2 = -4.536; wall([a, lo + .002], [b, lo + .002], c, G); wall([b, hi - .002], [a, hi - .002], c, G); wall([a + .002, hi], [a + .002, lo], c, G); wall([b - .002, lo], [b - .002, hi], c, x => G(x) - .006);
    wall([a + .05, lo + .05], [b, lo + .05], G, head); wall([b, y2], [a + .05, y2], G, head); wall([a + .05, y2], [a + .05, lo + .05], G, head);
    g.fill([[a, lo], [b, lo], [b, y2], [a, y2]], ([x, y]) => [x, y, head(x)], {flip: true, step: .4}); g.mat('scrubbed'); g.fill([[a, hi], [b, hi], [b, y2], [a, y2]], ([x, y]) => [x, y, G(x) + .004], {step: .4});
    const [lx, ly] = clearNear(205.4, -5.1, head(205.4), .3); g.put('baths/plain-lamp', lx, ly, head(lx)); g.lamp([lx, ly, head(lx) - .16], [1, .80, .55], 1.9, .05);
    void top; void railing; void rail; void drum; void flat; void along; void itemsIn;
  });
}
// Lengths of a line across the ship that lie inside a ring.
function spans(ring, x) { const ys = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; if ((p[0] > x) !== (q[0] > x)) ys.push(p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])); }); ys.sort((a, b) => a - b); return range(0, ys.length / 2 - 1, Math.max(1, ys.length / 2 - 1)).slice(0, ys.length / 2).map(i => [ys[2 * i], ys[2 * i + 1]]); }
