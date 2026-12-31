// Foot of the forward grand staircase on E deck, and the oak stair that goes on
// down to the baths on F.
//
// Plate IV (E) and Plate V (F) of The Shipbuilder, 1911, draw it: a flight goes
// down forward on the port side of the one from D, to a landing under the port
// side flight, and turns there to starboard between two walls. The opening in
// the plan data is 1.74 wide there; the 1935 list gives the stair 1.78. The
// list has the lobby in oak, 8 ft high with fluted pilasters, a cupboard under
// the stair, and cork treads on the oak stair below.
import {place, mix} from '../core.mjs';
import {deckZ} from '../plan.mjs';
import {range} from './stairs-sculpt.mjs';
import {OLY, T, COVER as PALE, inWall, raised, oakWall, oakDoor, beam} from './stairs-parts.mjs';

export const HIGH = 2.44;                       // panelling, 8 ft
const PLATES = 'Shipbuilder 1911, Plates IV and V';
// Upper flight and landing between AFT, FORE and the two walls; lower flight
// from TURN to starboard.
const HEAD = 161.11, AFT = 163.30, FORE = 165.08, INNER = 1.375, OUTER = 2.972, TURN = 1.16;
const N1 = 9, N2 = 10, G2 = .27, COVER = 0, CUT = {lo: -1.83, x0: 161.05, x1: 165.66};
export const DOOR = {a: 159.08, b: 159.88, h: 2.02};   // to the working passage, agreed with `passage` (#1106)
const zE = x => deckZ('E', x), zF = deckZ('F', 164.2), TOP = zE(HEAD), RISE = (TOP - zF) / (N1 + N2);
export const down = {rise: RISE, landing: TOP - N1 * RISE, foot: TURN - (N2 - 1) * G2, start: [HEAD, (INNER + OUTER) / 2], turn: [(AFT + FORE) / 2, (INNER + OUTER) / 2]};

export function lobby(s, k, P, {tile, sale, bulb}) {
  const Q = P + '/lobby', land = down.landing, under = k.land - .30, base = HEAD + .06;
  s.part({id: Q, name: 'E deck lobby at the foot of the stair', parent: P, material: 'stairsFloor', evidence: `${PLATES}; tiles as on the decks above`, status: 'inferred'}, g => {
    g.step = .4; const f = ([x, y]) => [x, y, zE(x) + .006], lay = (a, b, c, d) => g.fill([[a, b], [c, b], [c, d], [a, d]], f, {uv: tile});
    lay(158.60, -3.20, HEAD, 2.97); lay(158.68, -5.84, 160.48, -3.20); lay(HEAD, -3.18, 165.63, CUT.lo);
    // Floor over the part of the opening that the stair does not use.
    lay(HEAD, CUT.lo, AFT, INNER); lay(AFT, CUT.lo, 165.63, COVER);
    g.mat('white'); const low = z => ([x, y]) => [x, y, zE(x) - z];
    g.fill([[CUT.x0, CUT.lo], [AFT, CUT.lo], [AFT, INNER], [CUT.x0, INNER]], low(.105), {flip: true}); g.fill([[AFT, CUT.lo], [CUT.x1, CUT.lo], [CUT.x1, COVER], [AFT, COVER]], low(.105), {flip: true});
  });
  s.part({id: Q + '/walls', name: 'Oak panelling of the lobby', parent: Q, material: 'stairsOak', evidence: `${sale} 3535: “panelling … with fluted pilasters … 8 ft. high”; walls from ${PLATES}`, ...OLY, note: 'No picture of this lobby was found. The panels follow those of A deck.'}, g => {
    g.step = .35; const wall = (p, q, o = {}) => inWall(g, p, q, zE((p[0] + q[0]) / 2), l => oakWall(g, l, HIGH, {bay: .95, ...o}));
    wall([158.54, 2.97], [158.54, -3.24]); wall([158.62, -3.24], [158.62, -5.84], {strips: [false, true]});
    wall([160.54, -5.84], [160.54, -3.18], {strips: [true, false]}); wall([160.54, -3.24], [165.63, -3.24]);
    const from = 165.63, hole = {a: from - DOOR.b, b: from - DOOR.a, lo: 0, hi: DOOR.h};
    inWall(g, [from, 3.03], [158.54, 3.03], zE(160), l => { oakWall(g, l, HIGH, {bay: .95, holes: [hole], keep: [{a: 0, b: from - HEAD + .1, lo: 0, hi: .95, own: true}]}); g.at(place((hole.a + hole.b) / 2, 0, 0), () => oakDoor(g, hole.b - hole.a, DOOR.h)); });
    // The two after walls differ by .08: a pilaster covers the step.
    g.mat('stairsOak'); g.box([158.56, -3.30, zE(158.6)], [158.70, -3.17, zE(158.6) + HIGH - .13], {step: .4});
    // Up from the panelling to the floor of D, along the edge of the well.
    // It starts a little below the top of the panelling, which is level (from x 160).
    g.mat('stairsOak'); g.panel([161.3, 2.972], [165.63, 2.972], zE(160) + HIGH - .02, k.top + .04, {step: .5});
    // Closed under the floor of D, between this and the wall of the passage.
    { const at = x => deckZ('D', x) - .03; g.quad([161.3, 2.974, at(161.3)], [4.33, 0, at(165.63) - at(161.3)], [0, .12, 0], {step: .5}); }
    beam(g, [160.50, -5.74], [158.66, -5.74], zE(159.5) + HIGH, {w: .20, d: .16});
  });
  s.part({id: Q + '/passage-side', name: 'Wall of the working passage', parent: Q + '/walls', material: 'white', evidence: `${PLATES}: a wall with one door between the first-class stair and the working passage`, status: 'sister', ship: 'Olympic', note: 'The lining and the door case on this side belong to the passage.'}, g => {
    g.step = .6; const p = 169.07; g.panel([p, 3.07], [158.54, 3.07], zE(163), zE(163) + 2.66, {openings: [{a: p - DOOR.b, b: p - DOOR.a, lo: 0, hi: DOOR.h}]});
    // Other face of the door.
    inWall(g, [158.54, 3.03], [p, 3.03], zE(159.5), () => { const a = DOOR.a - 158.54 + .006, b = DOOR.b - 158.54 - .006, y = .032; g.leaf([a, y], [b, y], '', () => { g.mat('stairsWhite'); g.quad([b, y, .008], [a - b, 0, 0], [0, 0, DOOR.h - .016], {step: .4}); raised(g, a + .11, .22, b - .11, .82, y, {oak: 'stairsWhite', bold: .7}); raised(g, a + .11, .96, b - .11, 1.88, y, {oak: 'stairsWhite', bold: .7}); }); });
  });
  s.part({id: Q + '/ceiling', name: 'White ceiling of the lobby', parent: Q, material: 'stairsPlaster', evidence: `${sale} 3535 and 3536: a white ceiling, 8 ft up`, ...OLY}, g => {
    g.step = .4; const up = ([x, y]) => [x, y, zE(x) + HIGH], x1 = k.foot + .20;
    g.fill([[158.60, -3.20], [x1, -3.20], [x1, 2.97], [158.60, 2.97]], up, {flip: true}); g.fill([[158.68, -5.84], [160.48, -5.84], [160.48, -3.20], [158.68, -3.20]], up, {flip: true});
    for (const [x, y, q] of [[159.90, -1.05, 1.35], [159.90, 1.05, 1.35], [159.55, -4.5, 1], [159.9, -2.75, 1], [159.9, 2.4, 1]]) bulb(g, x, y, zE(x) + HIGH, q);
  });
  s.part({id: Q + '/cupboard', name: 'Cupboard under the stair', parent: Q, material: 'stairsOak', evidence: `${sale} 3535: “the cupboard under stairs”`, ...OLY, note: 'Its door and how it is divided are inferred.'}, g => {
    // Raking side under the string: nosing line less the depth of the string.
    g.step = .35; const rise = k.zs[1] - k.zs[0], go = k.front[1][0][0] - k.front[0][0][0], z = x => k.zs[0] + (x - k.foot) / go * rise - .33, x0 = k.foot + (.33 - rise + .02) / rise * go, x1 = k.x0;
    for (const e of [-1, 1]) {
      const y = e * (k.w + .055 + .012), ring = [[x0, zE(x0)], [x1, zE(x1)], [x1, z(x1)], [x0, z(x0)]];
      g.fill(ring, ([x, v]) => [x, y, v], {flip: e > 0});
      g.fill(ring, ([x, v]) => [x, y - e * .02, v], {flip: e < 0});
    }
    // Curb between the string and the edge of the opening beside it.
    g.box([HEAD - .03, k.w + .05, TOP], [AFT, INNER + .006, TOP + .035], {bevel: .008, skip: '-z', step: .5});
    // Door in the high end, to starboard, and the return under the landing.
    const Y = -(k.w + .067); inWall(g, [x1 + .02, Y], [x0, Y], 0, l => { void l; const h = z(162.98) - .06 - zE(163); g.at(place(x1 + .02 - 163.36, 0, zE(163.3)), () => { raised(g, -.34, .10, .34, h - .04, 0); g.mat('stairsGilt'); g.turn([[0, 0]], 3); }); });
    g.panel([x1, Y], [165.63, Y], zE(164), under, {step: .4}); inWall(g, [165.63, Y], [x1, Y], zE(164), l => { raised(g, .10, .16, l / 2 - .05, under - zE(164) - .10, 0); raised(g, l / 2 + .05, .16, l - .10, under - zE(164) - .10, 0); });
  });

  // The stair to F.
  const D = P + '/down';
  s.part({id: D, name: 'Stair from E to F deck', parent: P, material: 'stairsOak', evidence: `${PLATES}; ${sale} 3536: oak stairs with inset cork treads, “return end staircase to plunge bath”; British inquiry, question 19867`, ...OLY, note: `${N1 + N2} steps of ${(RISE * 1000).toFixed(0)} mm: the number is inferred. The sliding gate at its head in the list is not drawn.`}, g => {
    g.step = .4; const lip = .028, prof = (lo, hi) => [[0, lo], [0, hi - .062], [.012, hi - .054], [.014, hi - .040], [lip, hi - .036], [lip, hi - .006], [lip * .7, hi], [-.045, hi]];
    const step = (lo, hi, at) => { g.mat('stairsOak'); g.loft(prof(lo, hi).map(([o, z]) => range(0, 1, 5).map(t => at(o, t, z))), {creaseRow: [1, 3, 4], uv: (a, b) => [a * .03 + lo, b * .33]}); };
    const G1 = (AFT - HEAD) / (N1 - 1), top = (p, u, v) => { g.mat(PALE); g.quad(p, u, v, {uv: (a, b) => [a, b]}); };
    for (let i = 0; i < N1; i++) {
      const x = HEAD + (i ? G1 * i : .004), hi = TOP - RISE * i, lo = hi - RISE; step(lo, hi, (o, t, z) => [x + o, mix(INNER, OUTER, t), z]);
      if (i < N1 - 1) top([x, INNER, lo], [G1 - .045, 0, 0], [0, OUTER - INNER, 0]);
    }
    g.mat(PALE); g.fill([[AFT, TURN + .045], [FORE, TURN + .045], [FORE, OUTER], [AFT, OUTER]], ([x, y]) => [x, y, land]);
    for (let j = 0; j < N2; j++) {
      const y = TURN - G2 * j, hi = land - RISE * j, lo = hi - RISE; step(lo, hi, (o, t, z) => [mix(AFT, FORE, t), y - o, z]);
      if (j < N2 - 1) top([AFT, y - G2 + .045, lo], [FORE - AFT, 0, 0], [0, G2 - .045, 0]);
    }
  });
  s.part({id: D + '/walls', name: 'Oak walls of the stair to F', parent: D, material: 'stairsOak', evidence: `${sale} 3536: “similar panelling (as on [E] deck) to return end staircase”; walls from ${PLATES}`, ...OLY}, g => {
    g.step = .5; const END = -1.95, cap = zE(164) - .105;
    const flat = (ring, lift, flip) => g.fill(ring, lift, {flip, step: .2, rows: [TOP - .04, cap - .04, under - .04, cap + .04]});
    // Port side; the side toward the stair from D; the after wall; the forward one.
    // Each ends a little below the steps: what lies lower is never seen, and
    // points there would throw a stain on the wall.
    const dip = RISE + .06, low = land - .06;
    flat([[HEAD, TOP - dip], [AFT, land - .06], [FORE, low], [FORE, TOP + .01], [HEAD, TOP + .01]], ([x, z]) => [x, OUTER, z], false);
    flat([[HEAD, TOP - dip], [AFT + .012, land - .06], [AFT + .012, TOP + .01], [HEAD, TOP + .01]], ([x, z]) => [x, INNER, z], true);   // meets the after wall
    flat([[END, zF], [down.foot, zF], [TURN, land - dip], [TURN, low], [INNER, low], [INNER, under], [COVER, under], [COVER, cap], [END, cap]], ([y, z]) => [AFT + .012, y, z], false);
    flat([[END, zF], [down.foot, zF], [TURN, land - dip], [TURN, low], [OUTER, low], [OUTER, k.top - .42], [k.w, under], [COVER, under], [COVER, cap], [END, cap]], ([y, z]) => [FORE, y, z], true);
    flat([[AFT, cap], [FORE, cap], [FORE, under], [AFT, under]], ([x, z]) => [x, COVER, z], true);
    // Panels that rake with the steps: a frame of moulding on the wall. `n` is
    // the way the wall faces, z0 and z1 the lower edge at the two ends.
    const frame = (p, q, z0, z1, h, n) => {
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]), e = .09 / d, at = (t, up) => [mix(p[0], q[0], t), mix(p[1], q[1], t), mix(z0, z1, t) + up], ring = [at(e, 0), at(e, h), at(1 - e, h), at(1 - e, 0)];
      const right = (q[0] - p[0]) * n[1] - (q[1] - p[1]) * n[0] > 0;
      g.mould([[.022, .001], [.010, .012], [0, .019], [-.012, .013], [-.022, .004], [-.024, 0]], right ? [...ring].reverse() : ring, {closed: true, up: [n[0], n[1], 0], step: .5});
    };
    const rake = (a, b, za, zb, m, n) => { for (let i = 0; i < m; i++) { const P = t => [mix(a[0], b[0], t), mix(a[1], b[1], t)], Z = t => mix(za, zb, t), u = i / m, v = (i + 1) / m; frame(P(u), P(v), Z(u) + .34, Z(v) + .34, .50, n); frame(P(u), P(v), Z(u) + .98, Z(v) + .98, .98, n); } };
    rake([HEAD + .1, OUTER], [AFT, OUTER], TOP - .05, land + .06, 2, [0, -1]);
    for (const [x, n] of [[FORE, -1], [AFT + .012, 1]]) rake([x, TURN - .05], [x, down.foot], land + .02, zF + .10, 2, [n, 0]);
    // Skirting that follows the steps.
    const board = [[.022, -.12], [.022, .16], [.014, .18], [0, .19]], a = land + RISE * .9, b = TOP + RISE * .2;
    g.mould(board, [[HEAD, OUTER, b], [AFT, OUTER, a - RISE * .5]], {step: .5}); g.mould(board, [[AFT, INNER, a - RISE * .5], [HEAD, INNER, b]], {step: .5});
    g.mould(board, [[FORE, TURN, land], [FORE, down.foot - .05, zF + RISE * .6]], {step: .5}); g.mould(board, [[AFT + .012, down.foot - .05, zF + RISE * .6], [AFT + .012, TURN, land]], {step: .5});
    g.mould(board, [[AFT, OUTER, land], [FORE, OUTER, land]], {step: .5}); g.mould(board, [[FORE, OUTER, land], [FORE, TURN, land]], {step: .5});
    inWall(g, [FORE + T, TURN], [FORE + T, OUTER], land, l => { raised(g, .12, .34, l / 2 - .05, 2.2, T); raised(g, l / 2 + .05, .34, l - .10, 2.2, T); });
    // Hand rails on brackets.
    const rail = (p, n) => { g.mat('stairsOak'); g.tube(p, .025, 8, {caps: true}); for (const t of [.08, .5, .92]) { const i = Math.min(p.length - 2, Math.floor(t * (p.length - 1))), q = t * (p.length - 1) - i, v = [0, 1, 2].map(c => mix(p[i][c], p[i + 1][c], q)); g.mat('stairsGilt'); g.tube([[v[0], v[1], v[2] - .02], [v[0] + n[0] * .03, v[1] + n[1] * .03, v[2] - .055], [v[0] + n[0] * .075, v[1] + n[1] * .075, v[2] - .055]], .008, 6); } };
    rail([[base, OUTER - .075, TOP + .86], [(base + AFT) / 2, OUTER - .075, (TOP + land) / 2 + .92], [AFT - .05, OUTER - .075, land + .98]], [0, 1]);
    rail([[FORE - .075, TURN - .02, land + .86], [FORE - .075, (TURN + down.foot) / 2, (land + zF) / 2 + .92], [FORE - .075, down.foot + .02, zF + RISE + .86]], [1, 0]);
    // White on the sides that face F deck.
    g.mat('white'); g.panel([FORE + .045, END], [FORE + .045, 3.07], zF, cap, {step: .6}); g.panel([FORE + .045, 3.07], [CUT.x0, 3.07], zF, cap, {step: .6});
    g.box([FORE - .004, END - .02, zF], [FORE + .049, END + .01, cap], {bevel: .006});
    bulb(g, (AFT + FORE) / 2, -1.0, cap - .004, .92);
  });
}
