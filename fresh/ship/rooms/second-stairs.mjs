// Stairs of the second and third classes, and the second-class lift.
//
// Arrangement: NARA 5722336 deck plans, as traced in plan.cuts and
// plan.stairHouses. Every tread is a level step and the last lies flush with
// the landing or deck it reaches. Style: The Shipbuilder 1911, Fig. 112.
import {plan, deckZ, above, itemsIn, sheetOf, THIRD_ENTRANCE as WELL} from '../plan.mjs';
import {girderIn} from '../overhead.mjs';
import {stairRails} from './third-entrance.mjs';
import {place, mix, range, SB, OLY, fig, pan, rowOf, run, onIt, wallFrame, wallFace, ionic, fluted, SKIRT, THIN, RAIL} from './second-parts.mjs';

const PLAN = `NARA 5722336 down to C deck; ${SB}, Plates IV and V, below it`, from = d => ({...sheetOf(d), evidence: `${sheetOf(d).evidence}; style: ${fig(112)}`});
const HAND = [[-.036, 0], [-.044, .014], [-.040, .034], [-.022, .052], [0, .057], [.022, .052], [.040, .034], [.044, .014], [.036, 0], [.022, -.012], [-.022, -.012], [-.036, 0]];

// Rail of the oak stairs: .09 broad, round on top, three fillets on its side (RMG 20500).
const half = [[.026, -.004], [.026, .006], [.033, .008], [.033, .015], [.038, .017], [.038, .024], [.044, .028], [.045, .042], [.038, .056], [.022, .066]], ROUND = [...half.map(([a, b]) => [-a, b]), [0, .070], ...[...half].reverse(), [-.026, -.004]];
// A baluster `h` high, square to `b` and from `t` up: a block with cut shoulders, a plain
// cylinder, rings, a ball, and only then the vase, which thins upward to a double
// ring (RMG 20500). It was a plain vase straight from the lower block.
function turned(g, h, b, t) {
  g.box([-.029, -.029, -.05], [.029, .029, b - .012], {skip: '-z+z', step: .5}); g.box([-.029, -.029, t + .008], [.029, .029, h + .04], {skip: '+z', step: .5});
  const q = v => b + (t - b) * v, sq = (r, z) => Array.from({length: 4}, (_, i) => [r * Math.cos(Math.PI / 4 + i * Math.PI / 2), r * Math.sin(Math.PI / 4 + i * Math.PI / 2), z]), R = .029 * Math.SQRT2;
  g.loft([sq(R, b - .012), sq(.022, b)], {closeU: true}); g.loft([sq(.022, t), sq(R, t + .008)], {closeU: true});
  g.turn([[.019, 0], [.022, .01], [.017, .03], [.017, .22], [.023, .235], [.018, .255], [.023, .27], [.015, .29], [.020, .33], [.0245, .365], [.020, .40], [.013, .42], [.020, .435], [.024, .47], [.029, .525], [.028, .575], [.019, .72], [.0125, .86], [.013, .875], [.020, .89], [.013, .91], [.019, .93], [.014, .95], [.019, 1]].map(([r, v]) => [r * 1.14, q(v)]), 10);
}

export function kinds(s) {
  const H = {evidence: `${fig(112)}, second-class staircase and entrance`, ...OLY};
  s.kind('second/baluster', {...H, material: 'secondOak', note: 'Turned vase baluster. Profile read from Fig. 112.'}, g => {
    // .66 m between the string and the rail.
    turned(g, .66, .105, .555);
  });
  s.kind('second/balusterLevel', {...H, evidence: `RMG 20500; ${H.evidence}`, material: 'secondOak', note: 'The same baluster, .88 high, of the level rails.'}, g => turned(g, .88, .19, .745));
  s.kind('second/newel', {...H, material: 'secondOakDark', solid: true, note: 'Square panelled newel with a moulded cap.'}, g => {
    const w = .088, h = 1.02;
    g.box([-w - .014, -w - .014, 0], [w + .014, w + .014, .14], {bevel: .008, skip: '-z'}); g.box([-w, -w, .14], [w, w, h - .05], {skip: '-z+z'});
    for (let k = 0; k < 4; k++) g.at(place(0, 0, 0, k * Math.PI / 2), () => g.at(place(0, w, 0), () => { pan(g, -w + .022, .20, w - .022, .66, {wood: 'secondOakDark', field: 'secondOak', raise: .006}); pan(g, -w + .022, .72, w - .022, .92, {wood: 'secondOakDark', field: 'secondOak', raise: .006}); }));
    g.mat('secondOakDark'); g.box([-w - .012, -w - .012, h - .05], [w + .012, w + .012, h - .025], {bevel: .006}); g.box([-w - .026, -w - .026, h - .025], [w + .026, w + .026, h], {bevel: .009});
  });
  s.kind('second/finial', {...H, material: 'secondOakDark', note: 'Low turned cap where no column stands on the newel. Form inferred.'}, g => g.turn([[.075, 0], [.08, .012], [.05, .025], [.04, .04], [.066, .07], [.07, .095], [.05, .125], [.015, .14], [0, .142]], 16));
  s.kind('second/hallColumn', {...H, material: 'secondOakDark', solid: true, note: 'Round shaft and Ionic capital that stands on a newel. 1.62 m high; scaled to the deck.'}, g => {
    g.turn([[.098, 0], [.098, .025], [.086, .035], [.094, .055], [.078, .075], [.070, .09], [.071, .5], [.060, 1.40]], 20); ionic(g, .060, 1.40, .22); g.box([-.115, -.115, 1.60], [.115, .115, 1.63], {bevel: .004});
  });
  s.kind('second/gate', {evidence: `${PLAN}; lift named in ${SB}, p. 95`, status: 'inferred', material: 'bronze', note: 'Folding lattice gate of a lift. Pattern inferred. Faces +y, 1.10 m wide.'}, g => {
    for (const x of range(-.55, .55, 12)) g.box([x - .006, -.006, .02], [x + .006, .006, 2.0], {step: 1.2});
    for (const z of range(.12, 1.72, 8)) for (const x of range(-.55, .55 - 1.1 / 6, 5)) for (const f of [0, 1]) g.tube([[x, .008 - f * .016, z + (f ? .2 : 0)], [x + 1.1 / 6, .008 - f * .016, z + (f ? 0 : .2)]], .0042, 4);
    g.box([-.55, -.012, 0], [.55, .012, .02], {}); g.box([-.55, -.012, 2.0], [.55, .012, 2.03], {}); g.box([.47, -.016, .95], [.50, .035, 1.12], {bevel: .006});
  });
  s.kind('second/ironBaluster', {evidence: `${PLAN}; plain iron work usual in the third class`, status: 'inferred', material: 'secondWhite', note: 'Round iron bar with a collar.'}, g => { g.turn([[.026, 0], [.026, .01], [.011, .018], [.011, .36], [.018, .375], [.011, .39], [.011, .84]], 7); });
}

// Straight flight along x, ya to yb wide. `sides` lists what stands on each
// edge: 'rail' (open balustrade), 'wall' (handrail on the wall) or nothing.
export function flight(g, {x0, z0, x1, z1, ya, yb, n, wood = 'secondOak', field = 'secondOakField', tread = 'lino', soffit = 'white', sides = {}, spandrel, third = false, nose = 'brass', strip = .04, under = false, from = false, short = false, down = .20}) {
  // `short`: the last riser stands at the edge of the landing itself, with no tread before it.
  const L = x1 - x0, S = Math.sign(L), rise = (z1 - z0) / n, go = Math.abs(L) / (short ? n - 1 : n), slope = rise / go, w = yb - ya, zt = z1 - z0 - (short ? rise * .4 : 0);
  // Local frame: x climbs, y to the left of the climb, z up.
  const m = S > 0 ? {X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [x0, ya, z0], flip: false} : {X: [-1, 0, 0], Y: [0, -1, 0], Z: [0, 0, 1], o: [x0, yb, z0], flip: false};
  const left = S > 0 ? yb : ya, right = S > 0 ? ya : yb;
  g.at(m, () => {
    for (let i = 0; i < n; i++) {
      const x = i * go, z = (i + 1) * rise, last = i === n - 1;
      g.mat(tread); g.quad([x - .018, .03, z + (last ? .004 : 0)], [(short && last ? .03 : go) + .018, 0, 0], [0, w - .06, 0], {step: .5});
      g.mat(nose); g.quad([x - .018, .03, z + .0045], [strip, 0, 0], [0, w - .06, 0], {step: .6}); g.quad([x - .018, .03, z - .024], [0, 0, .0285], [0, w - .06, 0], {step: .6});
      g.mat(wood); g.quad([x - .018, .03, z - .024], [0, w - .06, 0], [.018, 0, 0], {step: .6});
      // The last riser of a short flight stands before the edge of the deck, not in its plane.
      g.quad([x - (short && last ? .004 : 0), .03, z - rise], [0, 0, rise - .024], [0, w - .06, 0], {step: .6});
    }
    // Closed strings.
    // Their top runs with the nosings as the rail does, and level over the last .6 of a tread. Drawn
    // straight to the landing it sank away from the rail, and the balusters hung over it, by up to .083.
    const l = Math.abs(L), t = .04, up = .085, bend = Math.min(l, (zt - rise * .6) / slope), over = x => Math.min(x * slope + rise * .6, zt) + up;
    g.mat(wood);
    for (const y of [0, w - t]) {
      const c = [[0, 0], [0, over(0)], [l, zt + up], [l, zt - down], [down / slope * .9, 0]].filter((p, i) => i !== 4 || p[0] < l), crest = [c[1], ...bend < l - .01 ? [[bend, zt + up]] : [], c[2]];
      for (const e of [0, 1]) g.fill([c[0], ...crest, ...c.slice(3)], ([u, v]) => [u, y + e * t, v], {step: .5, flip: e === 1, uv: ([u, v]) => [v, u]});
      g.loft(crest.map(p => [[p[0], y + t, p[1]], [p[0], y, p[1]]]), {flip: false}); g.loft([c[4] ?? c[0], c[3]].map(p => [[p[0], y, p[1]], [p[0], y + t, p[1]]]), {});
      g.loft([[l, 0, zt - down], [l, 0, zt + up]].map(p => [[l, y, p[2]], [l, y + t, p[2]]]), {flip: false});
    }
    g.mat(soffit); const a = down / slope * .9;
    // Between the strings: over their undersides it lay in one plane with them, white on oak.
    const inner = short ? 0 : t;
    g.quad([a, t, 0], [0, w - 2 * t, 0], [l - a, 0, zt - down], {step: .4}); g.quad([l + (short ? .014 : 0), inner, zt - down], [0, w - 2 * inner, 0], [0, 0, z1 - z0 - zt + down - .03], {back: true});
    // A flight that starts from a landing: its soffit goes on down to that of the
    // landing, under the first step, where one could look in from below.
    if (from) { g.quad([0, 0, -.14], [0, w, 0], [a, 0, .14], {step: .4}); for (const e of [0, 1]) g.fill([[0, -.14], [a, 0], [0, 0]], ([u, v]) => [u, e * w, v], {step: .4, flip: e === 1}); }
    // Rails. The frame below climbs with the stair.
    const rake = (y, draw) => g.at({X: [1, 0, slope], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, y, rise * .6], flip: false}, draw);
    for (const [side, y] of [['left', w - t / 2], ['right', t / 2]]) {
      const k = sides[side]; if (!k) continue;
      if (k === 'rail') {
        // Where the guard of the deck above stands over the same edge, the rail
        // of the flight ends below that deck.
        const l = Math.abs(L) - (under ? (up + .72 + rise * .6 + .10) / slope : 0);
        rake(y, () => {
          g.mat(third ? 'secondTeak' : 'secondOakDark'); g.mould(third ? HAND : ROUND, [[.0, 0, up + .69 + (third ? .13 : 0)], [l, 0, up + .69 + (third ? .13 : 0)]], {step: .6});
          if (!third) { g.mat(wood); g.mould([[-.034, 0], [-.034, .018], [-.024, .026], [.024, .026], [.034, .018], [.034, 0], [-.034, 0]], [[0, 0, up], ...bend < l - .01 ? [[bend, 0, up]] : [], [l, 0, over(l) - rise * .6 - slope * l]], {step: .6}); }
        });
        // Eleven to a flight of 2 m (RMG 20500); they stood .135 apart.
        const c = Math.round(l / (third ? .2 : .176)); for (let i = 0; i < c; i++) { const x = (i + .5) / c * l, foot = over(x), more = x * slope + rise * .6 + up - foot; g.put(third ? 'second/ironBaluster' : 'second/baluster', x, y, foot + (third ? -.02 : .025), 0, more > .002 ? {scale: [1, 1, 1 + more / (third ? .84 : .69)]} : {}); }
      } else {
        const e = side === 'left' ? -1 : 1, yy = side === 'left' ? w : 0;
        rake(yy + e * .085, () => { g.mat(third ? 'secondTeak' : 'secondOakDark'); g.mould(HAND.map(([a, b]) => [a * .75, b * .75]), [[.05, 0, up + .74], [l - .05, 0, up + .74]], {step: .6}); g.mat('brass'); for (const x of range(.25, l - .25, 2)) g.tube([[x, -e * .085, up + .66], [x, -e * .03, up + .67], [x, 0, up + .735]], .008, 6); });
      }
    }
    // Panelling below an open string, down to the floor.
    if (spandrel) {
      const y = spandrel === 'left' ? w : 0, q = [[down / slope * .9, 0], [l, 0], [l, z1 - z0 - down]], f = spandrel === 'left';
      g.mat(wood); g.fill(q, ([u, v]) => [u, y - (f ? .012 : -.012), v], {step: .4, flip: f, uv: ([u, v]) => [v, u]});
      const A = down / slope * .9, i = .11, r = (l - A), h = z1 - z0 - down, P = [[A + i * 2.6, .15], [l - i, .15], [l - i, h - i * 1.7]];
      if (P[2][1] > .3) g.at(f ? {X: [-1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, y - .012, 0], flip: false, r} : {X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, 1], o: [0, y + .012, 0], flip: false}, () => {
        // Both frames look out from the stair.
        void 0;
      });
      const d = f ? 1 : -1, path = P.map(p => [p[0], y - d * .012, p[1]]);
      if (P[2][1] > .3) { g.mould([[0, 0], [.004, .014], [.014, .018], [.022, .008], [.022, 0]].map(([a, b]) => f ? [a, b] : [-a, b]), path, {closed: true, up: [0, d, 0]}); g.mat(field); g.fill(P.map(([a, b]) => [mix(a, (P[0][0] + 2 * P[1][0]) / 3, .16), mix(b, (P[2][1] + .3) / 3, .16)]), ([u, v]) => [u, y - d * .004, v], {step: .4, flip: f, uv: ([u, v]) => [v, u]}); }
      g.mat(wood); const [low, high] = [y - d * .016, y + d * .012].sort((p, q) => p - q); g.box([A + .12, low, 0], [l, high, .13], {bevel: .006});
    }
  });
  void left; void right;
}

// Level balustrade from a to b, foot at za and zb.
const ogee = t => t * t * (3 - 2 * t);
export function level(g, a, b, za, zb, {third = false, ends = true, sweep = [false, false]} = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .2) return;
  g.at({X: [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (zb - za) / L], Y: [-(b[1] - a[1]) / L, (b[0] - a[0]) / L, 0], Z: [0, 0, 1], o: [a[0], a[1], za], flip: false}, () => {
    const n = Math.max(2, Math.round(L / (third ? .16 : .203)));   // ten to 2 m (RMG 20500)
    if (third) { g.mat('secondTeak'); g.mould(HAND, [[0, 0, .93], [L, 0, .93]], {step: .6}); g.mat('secondWhite'); g.box([0, -.025, 0], [L, .025, .08], {skip: '-z', step: .6}); for (let i = 0; i < n; i++) g.put('second/ironBaluster', (i + .5) / n * L, 0, .08, 0); }
    // On a plinth .05 high, the top of the rail 1.00 over the floor. `sweep` gives the
    // ends at which it goes up .09 to the block of a newel in an ogee.
    else {
      g.mat('secondOak'); g.box([0, -.05, 0], [L, .05, .05], {bevel: .008, skip: '-z', step: .6}); g.mat('secondOakDark');
      const up = x => .93 + (sweep[0] && x < .34 ? .09 * ogee(1 - x / .34) : 0) + (sweep[1] && L - x < .34 ? .09 * ogee(1 - (L - x) / .34) : 0), xs = [...new Set([0, L, ...sweep[0] ? range(0, .34, 9) : [], ...sweep[1] ? range(L - .34, L, 9) : []].map(v => +v.toFixed(4)))].sort((p, q) => p - q);
      g.mould(ROUND, xs.map(x => [x, 0, up(x)]), {step: .6}); for (let i = 0; i < n; i++) { const x = (i + .5) / n * L; g.put('second/balusterLevel', x, 0, .05, 0, up(x) > .94 ? {scale: [1, 1, (up(x) - .05) / .88]} : {}); }
    }
  });
  void ends;
}
const newel = (g, x, y, z, up = 0) => { g.put('second/newel', x, y, z, 0); if (up) g.put('second/hallColumn', x, y, z + 1.02, 0, {scale: [1, 1, (up - 1.02) / 1.63]}); else g.put('second/finial', x, y, z + 1.02, 0); };

// --- the main stair, from RMG 20500 (Olympic, B deck) ---------------------------------
// Nine risers of .165 to the half landing, 1.47 over the floor; treads .25; the first
// nosing at 59.41, the edge of the landing at 61.42. The casing of the lift, the beams
// and the ends of the opening agree with Titanic's plan within .1. It had seven of .188 to a
// landing midway between the decks. The other decks take the same rise as near as
// their height lets them, with the odd riser below the landing.
export const MAIN = {foot: 59.41, land: 61.42, head: 59.6, newel: 59.35, post: [61.37, 61.53], Y: 3.05, lift: .92, end: 61.878};
export function mainRise(d) {
  const z0 = deckZ(d, 59.6), z1 = deckZ(above(d), 59.6), n = Math.round((z1 - z0) / .1625), low = Math.ceil(n / 2), rise = (z1 - z0) / n;
  return {z0, z1, n, low, high: n - low, rise, land: z0 + low * rise, H: z1 - z0};
}
// A turned post from the floor up to the girder: square block, spiral barrel between
// rings, a block with a sunk shield where the rails meet, fluted shaft, Ionic capital.
function columnNewel(g, x, y, z, top) {
  g.at(place(x, y, z), () => {
    const box = (r, a, b) => { g.mat('secondOak'); g.box([-r, -r, a], [r, r, b], {bevel: .012, step: .4, ...a ? {} : {skip: '-z'}}); };
    box(.078, 0, .355); box(.065, 1.005, 1.135);
    g.turn([[.052, .35], [.070, .362], [.074, .385], [.066, .405], [.058, .415], [.070, .435], [.072, .455], [.056, .478], [.052, .49], [.064, .52], [.068, .56], [.062, .605], [.050, .622], [.062, .632], [.062, .646], [.054, .655]], 20);
    // Barrel with spiral flutes.
    const N = 48, zs = range(.655, .855, 10); g.loft(zs.map(h => Array.from({length: N}, (_, j) => { const t = j / N * 2 * Math.PI, k = .058 - .005 * Math.abs(Math.cos(3 * (t + (h - .655) * 7))) ** 3; return [k * Math.cos(t), k * Math.sin(t), h]; })), {closeU: true, uv: (i, j) => [j / N * .36, zs[i]]});
    const knurl = (a, b, r) => { const M = 56, hs = range(0, 1, 6); g.loft(hs.map(v => Array.from({length: M}, (_, j) => { const t = j / M * 2 * Math.PI, k = r - .012 + .012 * Math.sin(Math.PI * Math.min(1, v * .9 + .05)) + (j % 4 < 2 ? .003 : -.002) * Math.sin(Math.PI * v); return [k * Math.cos(t), k * Math.sin(t), mix(a, b, v)]; })), {closeU: true, uv: (i, j) => [j / M * .4, a + hs[i] * (b - a)]}); };
    g.turn([[.054, .855], [.064, .864], [.064, .880], [.056, .890], [.058, .915], [.056, .925]], 20); knurl(.925, .985, .068); g.turn([[.056, .985], [.050, .995], [.050, 1.01]], 20);
    // The shield: a round-headed sinking on each face.
    for (let k = 0; k < 4; k++) g.at(place(0, 0, 0, k * Math.PI / 2), () => g.mould([[.006, 0], [.005, .003], [0, .002], [-.004, .004], [-.006, 0]], [[-.042, .065, 1.022], [.042, .065, 1.022], [.042, .065, 1.092], ...range(0, Math.PI, 6).map(q => [.028 * Math.cos(q), .065, 1.092 + .026 * Math.sin(q)]), [-.042, .065, 1.092]], {closed: true, up: [0, 1, 0]}));
    g.turn([[.050, 1.13], [.050, 1.165], [.058, 1.175]], 20); knurl(1.175, 1.245, .070); g.turn([[.058, 1.245], [.052, 1.255], [.066, 1.268], [.066, 1.282], [.054, 1.295], [.052, 1.31]], 20);
    fluted(g, .052, .046, 1.30, top - .17, 14); g.turn([[.046, top - .175], [.053, top - .165], [.053, top - .15], [.046, top - .14]], 18);
    // The scrolls stand cornerwise.
    g.at(place(0, 0, 0, Math.PI / 4), () => ionic(g, .050, top - .185, .165)); g.box([-.095, -.095, top - .024], [.095, .095, top], {bevel: .006});
  });
}
// The rail over a flight and what stands under it, `c` from its first nosing. `ends`:
// where it begins and ends, and how far over the slope it goes up to a newel there.
function openSide(g, {o, dir, y, z, rise, slope, up = .085, down = .285, ends: [[c0, lift0], [c1, lift1]], len}) {
  const e = Math.sign(y), line = c => z + .6 * rise + slope * c, P = (c, off, h) => [o + dir * c, y, h], ease = .34;
  const at = c => line(c) + up + .69 + lift0 * ogee(Math.max(0, 1 - (c - c0) / ease)) + lift1 * ogee(Math.max(0, 1 - (c1 - c) / ease));
  const cs = [...new Set([c0, c1, ...lift0 ? range(c0, c0 + ease, 9) : [], ...lift1 ? range(c1 - ease, c1, 9) : [], (c0 + c1) / 2].map(v => +v.toFixed(4)))].sort((a, b) => a - b);
  g.mat('secondOakDark'); g.mould(ROUND, cs.map(c => P(c, 0, at(c))), {step: .5});
  g.mat('secondOak'); g.mould([[-.036, 0], [-.036, .014], [-.026, .024], [.026, .024], [.036, .014], [.036, 0], [-.036, 0]], [0, len].map(c => P(c, 0, line(c) + up)), {step: .6});
  const n = Math.round(len / .183); for (let i = 0; i < n; i++) { const c = (i + .5) / n * len, h = at(c) - line(c) - up; g.put('second/baluster', ...P(c, 0, line(c) + up + .012), 0, h > .70 ? {scale: [1, 1, h / .69]} : {}); }
  // One long sunk panel in the face of the string.
  const face = y + e * .021, lo = c => line(c) - down + .075, hi = c => line(c) + .018, q = [[.42, lo], [len - .14, lo], [len - .14, hi], [.42, hi]].map(([c, f]) => [o + dir * c, face, f(c)]);
  g.mould([[.024, 0], [.022, .009], [.010, .013], [.002, .006], [-.006, 0]], q, {closed: true, up: [0, e, 0], step: .6});
}
// Panelling of the lift that climbs with the stair: two rows of small panels under a
// raked rail, a second hand rail close to the wall, and over them tall panels, narrow
// and broad by turns, with raked feet. The wall goes from floor to floor without a break.
const RAKED = [[.42, .70], [.75, 1.36], [1.41, 1.68], [1.73, 2.13], [2.20, 2.44]];
function rakedWall(g, side, R, last) {
  const {z0, z1, land, rise, H} = R, low = side < 0, run1 = MAIN.land - MAIN.foot, run2 = MAIN.land - MAIN.head, slope = low ? rise / (run1 / (R.low - 1)) : rise / (run2 / (R.high - 1));
  const L = low ? c => Math.min(land, z0 + .6 * rise + slope * c) : c => land + Math.max(0, .6 * rise + slope * c), o = low ? MAIN.foot : MAIN.land, dir = low ? 1 : -1;
  const [ca, cb] = low ? [MAIN.head - MAIN.foot, MAIN.end - MAIN.foot] : [MAIN.land - MAIN.end, run2], kink = low ? (land - z0) / slope - .6 * rise / slope : -.6 * rise / slope;
  const cells = low ? RAKED : RAKED.map(([a, b]) => [run2 + ca + .46 + .19 - b, run2 + ca + .46 + .19 - a]).filter(([, b]) => b > ca + .1).map(([a, b]) => [Math.max(a, ca + .03), b]).flatMap(([a, b]) => a < kink - .08 && b > kink + .08 ? [[a, kink - .03], [kink + .03, b]] : [[a, b]]);
  // Its face looks along +y, and x runs against the climb.
  g.at({X: [-dir, 0, 0], Y: [0, side, 0], Z: [0, 0, 1], o: [o, side * MAIN.lift, 0], flip: false}, () => {
    const poly = (a, b, lo, hi) => {
      const c = [[b, lo(b)], [b, hi(b)], [a, hi(a)], [a, lo(a)]], i = Math.min(.04, (b - a) * .16), d = [[b - i, lo(b - i) + i], [b - i, hi(b - i) - i], [a + i, hi(a + i) - i], [a + i, lo(a + i) + i]], at = ([u, v], y) => [-u, y, v];
      if (Math.min(hi(a) - lo(a), hi(b) - lo(b)) < .10) return;
      g.mat('secondOak'); g.mould([[.018, 0], [.018, .010], [.008, .015], [-.004, .008], [-.010, 0]], c.map(p => at(p, 0)), {closed: true, up: [0, 1, 0], step: 1.2});
      g.mat('secondOakField'); g.fill([d[3], d[0], d[1], d[2]], p => at(p, .009), {step: .4, uv: hi(a) - lo(a) > (b - a) * .6 ? ([u, v]) => [u, v] : ([u, v]) => [v, u]});
      // The grain of the bevels runs along them, as in `pan`.
      for (let k = 0; k < 4; k++) { const m = (k + 1) % 4, l = Math.hypot(c[m][0] - c[k][0], c[m][1] - c[k][1]); g.loft([[at(c[k], .001), at(c[m], .001)], [at(d[k], .009), at(d[m], .009)]], {uv: (r, n) => [r * i + k * .13 + a * 1.7, n * l]}); }
    };
    g.mat('secondOak'); g.fill([[ca, z0], [cb, z0], [cb, z1], [ca, z1]], ([c, v]) => [-c, 0, v], {step: .5});
    for (const [a, b] of cells) {
      for (const [p, q] of b - a > .5 ? [[a, (a + b) / 2 - .02], [(a + b) / 2 + .02, b]] : [[a, b]]) { poly(p, q, c => L(c) + .15, c => L(c) + .42); poly(p, q, c => L(c) + .48, c => L(c) + .80); }
      poly(a, b, c => L(c) + 1.03, last ? () => z1 - .30 : c => Math.max(L(c) + 1.03, L(c) + H - .45));
    }
    const cs = [ca, kink, cb].filter((c, i) => i !== 1 || c > ca + .02 && c < cb - .02).sort((a, b) => a - b), path = (h, y) => cs.map(c => [-c, y, L(c) + h]);
    g.mat('secondOak'); g.mould(RAIL, path(.92, 0), {step: .9});
    // The hand rail, level for a hand's breadth at both ends.
    const a = low ? .24 : Math.max(kink, ca) + .06, b = low ? kink - .06 : cb - .06, z = c => L(c) + .90; g.mat('secondOakDark');
    g.mould(ROUND.map(([u, v]) => [u * .75, v * .75]), [[-(a - .10), .072, z(a) - .012], [-a - .03, .072, z(a) + .006], [-(a + .09), .072, z(a + .09)], [-(b - .09), .072, z(b - .09)], [-b + .03, .072, z(b) - .006], [-(b + .08), .072, z(b) + .012]], {step: .5});
    g.mat('secondOak'); for (const c of [a + .2, (a + b) / 2, b - .2]) g.box([-c - .018, 0, z(c) - .05], [-c + .018, .085, z(c) + .012], {bevel: .008});
    // Plain pilaster at the after end.
    const [p, q] = low ? [ca, ca + .17] : [cb - .17, cb]; g.box([-q, 0, z0], [-p, .022, z1], {bevel: .004, step: .5, skip: '-y-z+z'});
  });
}
function mainDeck(g, {d, isOpen, x2, girder}) {
  const R = mainRise(d), {z0, z1, land, rise} = R, {Y, lift, foot, head} = MAIN, look = {tread: 'stairsTreadDark', nose: 'stairsNosing', strip: .022, down: .285, short: true, sides: isOpen ? {} : {right: 'wall'}};
  flight(g, {...look, x0: foot, z0, x1: MAIN.land, z1: land, ya: -Y, yb: -lift, n: R.low}); flight(g, {...look, x0: MAIN.land, z0: land, x1: head, z1, ya: lift, yb: Y, n: R.high, from: true});
  // The landing goes round the forward end of the lift.
  for (const [a, b, c, e] of [[MAIN.land, -Y, MAIN.end, -lift], [MAIN.end, -Y, x2, Y], [MAIN.land, lift, MAIN.end, Y]]) { g.mat('stairsTreadDark'); g.quad([a, b, land + .004], [c - a, 0, 0], [0, e - b, 0], {step: .35, uv: (u, v) => [v, u]}); g.mat('white'); g.quad([a, b, land - .14], [0, e - b, 0], [c - a, 0, 0], {step: .4}); }
  if (!isOpen) return;
  for (const e of [-1, 1]) {
    // The well is open below the string: a level rail stands outboard of the flight, on
    // the floor, from the newel to the end post.
    columnNewel(g, MAIN.newel, e * (Y + .01), z0, girder); level(g, [MAIN.newel + .075, e * (Y + .055)], [MAIN.post[0], e * (Y + .055)], z0, z0, {sweep: [true, false]});
    const [p, q] = MAIN.post, zf = deckZ(d, q), top = zf + deckRoom(d), y = [e * (Y - .05), e * (Y + .11)].sort((a, b) => a - b);
    g.mat('secondOak'); g.box([p, y[0], zf], [q, y[1], top], {bevel: .012, step: .5, skip: '-z+z'}); const w = [e * (Y - .042), e * (Y + .06)].sort((a, b) => a - b); g.box([q, w[0], zf], [MAIN.end, w[1], top], {step: .5, skip: '-z+z'});
    const oak = {wood: 'secondOak', field: 'secondOakField'}, F = (o, X, Yy, draw) => g.at({X, Y: Yy, Z: [0, 0, 1], o, flip: false}, draw);
    const out = e < 0 ? {o: [q, -(Y + .11), zf], X: [-1, 0, 0], Y: [0, -1, 0]} : {o: [p, Y + .11, zf], X: [1, 0, 0], Y: [0, 1, 0]};
    F(out.o, out.X, out.Y, () => { pan(g, .035, .20, .125, .84, oak); pan(g, .035, 1.02, .125, top - zf - .30, oak); });
    F([p, y[0], zf], [0, 1, 0], [-1, 0, 0], () => { pan(g, .035, 1.10, .125, top - zf - .30, oak); });
    const side = e < 0 ? {o: [MAIN.end, w[0], zf], X: [-1, 0, 0], Y: [0, -1, 0]} : {o: [q, w[1], zf], X: [1, 0, 0], Y: [0, 1, 0]}, l = MAIN.end - q;
    F(side.o, side.X, side.Y, () => { const W = {L: l, h: top - zf, holes: []}; g.mat('secondOak'); run(g, W, SKIRT, 0); run(g, W, RAIL, .93); pan(g, .05, .22, l - .05, .82, oak); pan(g, .05, 1.04, l - .05, top - zf - .32, oak); });
  }
  const low = rise / ((MAIN.land - foot) / (R.low - 1)), high = rise / ((MAIN.land - head) / (R.high - 1));
  openSide(g, {o: foot, dir: 1, y: -(Y - .02), z: z0, rise, slope: low, ends: [[MAIN.newel + .06 - foot, .10], [MAIN.post[0] - foot, 0]], len: MAIN.post[0] - foot});
  openSide(g, {o: MAIN.land, dir: -1, y: Y - .02, z: land, rise, slope: high, ends: [[MAIN.land - MAIN.post[0], 0], [MAIN.land - MAIN.newel - .06, .11]], len: MAIN.land - head});
}
const deckRoom = d => deckZ(above(d), 61) - deckZ(d, 61) - .1;   // up to the ceiling
// The newel stands under the cased girder of the hall, which is as deep as the steel in it. On
// the other decks the list has no girder in line with the stair and .20 is a guess.
const underGirder = d => { const id = {B: 'b-second-main', C: 'c-second-entrance'}[d]; return id ? girderIn(id, 3.14, deckRoom(d)) : .20; };

// Oak lining of the stair where no room is claimed round it.
export function shaft(g, W, {lo = 0} = {}) {
  onIt(g, W, () => {
    wallFace(g, W, 'secondOak', {lo});
    g.mat('secondOak'); if (!lo) run(g, W, SKIRT, 0); run(g, W, RAIL, lo + .95);
    rowOf(g, W, lo + .22, lo + .84, {w: .62, wood: 'secondOak', field: 'secondOakField'});
    rowOf(g, W, lo + 1.06, W.h - .36, {w: .62, wood: 'secondOak', field: 'secondOakField'});
    g.mat('secondOak'); run(g, W, THIN, W.h - .28);
  });
}

// Stairs that turn at a half landing, with an open or filled middle.
function uStair(s, {id, name, note, x0, x1, x2, Y, m, decks, landing, n = 8, top, open = [], unclaimed = [], parent, main = false}) {
  const dir = Math.sign(x1 - x0), xa = Math.min(x1, x2), xb = Math.max(x1, x2);
  for (const [i, d] of decks.entries()) {
    const up = above(d), z0 = deckZ(d, x0), zl = landing?.[i], z1 = deckZ(up, x0), isOpen = open.includes(d);
    s.part({id: `${id}-${d}`, name: `${name} · ${d} to ${up}`, parent, material: 'secondOak', ...from(d), note}, g => {
      if (main) { mainDeck(g, {d, isOpen, x2, girder: deckRoom(d) - underGirder(d)}); g.lamp([(x1 + x2) / 2, 0, Math.min(z1, mainRise(d).land + 2.3) - .15 < z1 - .3 ? mainRise(d).land + 2.2 : z1 - .4], [1, .74, .45], 5, .08); return; }
      const N = v => Math.max(6, Math.round(v / .185));
      // Up on the starboard side, then on from the landing on the port side.
      const wallSide = dir > 0 ? 'right' : 'left', wellSide = dir > 0 ? 'left' : 'right';
      const well = m > .5 && dir < 0;
      flight(g, {x0, z0, x1, z1: zl, ya: -Y, yb: -m, n: N(zl - z0), sides: {[wallSide]: isOpen ? 'rail' : 'wall', [wellSide]: well ? 'rail' : 'wall'}, spandrel: isOpen ? wallSide : i === 0 && well ? wellSide : undefined});
      flight(g, {x0: x1, z0: zl, x1: x0, z1, ya: m, yb: Y, n: N(z1 - zl), from: true, under: isOpen && open.includes(up), sides: {[wallSide]: isOpen ? 'rail' : 'wall', [wellSide]: well ? 'rail' : 'wall'}});
      // Half landing.
      g.mat('secondHall'); g.quad([xa, -Y, zl + .004], [xb - xa, 0, 0], [0, 2 * Y, 0], {step: .35, uv: (u, v) => [v, u]});
      g.mat('white'); g.quad([xa, -Y, zl - .14], [0, 2 * Y, 0], [xb - xa, 0, 0], {step: .4});
      g.mat('secondOak'); const e = x1;
      for (const [a, b] of well ? [[-Y, Y]] : [[-Y, -m], [m, Y]]) g.quad([e, dir > 0 ? b : a, zl - .14], [0, dir > 0 ? a - b : b - a, 0], [0, 0, .142], {step: .5, uv: (u, v) => [v, u]});
      if (well) level(g, [x1, m], [x1, -m], zl, zl);
      if (isOpen && well) for (const e of [-1, 1]) {
        // Outer edges of the landing, clear of the walls.
        const y = e * Y; g.mat('secondOak'); g.box([xa, y - .03, zl - .20], [xb, y + .03, zl + .02], {bevel: .006, step: .6}); level(g, [xb, y], [xa, y], zl + .004, zl + .004);
        newel(g, xb - .02, y, zl);
      }
      // Newels at the ends of the flights.
      const in0 = x0 - dir * .10;
      if (isOpen) for (const y of [-Y, Y]) newel(g, in0 + dir * .02, y, z0, 2.62);
      else if (well) for (const y of [-m, m]) newel(g, in0 + dir * .02, y - Math.sign(y) * .02, z0);
      if (well) for (const y of [-m, m]) newel(g, x1 - dir * .02, y - Math.sign(y) * .02, zl);
      if (isOpen) { level(g, [x0, Y], [x1, Y], z0, deckZ(d, x1)); if (id.includes('aft')) { level(g, [x1, Y], [x2 + .1, Y], deckZ(d, x1), deckZ(d, x2)); level(g, [x2 + .1, -Y], [x1, -Y], deckZ(d, x2), deckZ(d, x1)); } }
      if (well && !unclaimed.includes(d)) level(g, [x0, m], [x0, -m], z0, z0);
      if (well && unclaimed.includes(d)) level(g, [x0, m], [x0, -m], z0, z0);
      g.lamp([(x1 + x2) / 2, 0, Math.min(z1, zl + 2.3) - .15 < z1 - .3 ? zl + 2.2 : z1 - .4], [1, .74, .45], 5, .08);
    });
    if (unclaimed.includes(d)) s.part({id: `${id}-${d}-walls`, name: `${name} · lining on ${d}`, parent, material: 'secondOak', evidence: from(d).evidence, status: 'inferred', note: 'The plan gives the enclosure. The panelling is carried down from the halls above.'}, g => {
      // The watertight bulkhead forward of the main stair ends below D deck.
      const h = z1 - z0 - .02, far = x2 - dir * (dir > 0 ? .25 : .045), y = Y - .0;
      const go = dir > 0 ? [[[x0, -y], [far, -y]], [[far, -y], [far, y]], [[far, y], [x0, y]]] : [[[far, -y], [x0, -y]], [[x0, y], [far, y]], [[far, y], [far, -y]]];
      for (const [p, q] of go) shaft(g, wallFrame(p, q, deckZ(d, p[0]), deckZ(d, q[0]), h));
      // White backs towards the passages, and oak ends at the entry.
      const T = .07;
      for (const [p, q] of go) {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l * T, -(q[0] - p[0]) / l * T], a = [q[0] + n[0], q[1] + n[1]], b = [p[0] + n[0], p[1] + n[1]];
        onIt(g, wallFrame(a, b, deckZ(d, a[0]), deckZ(d, b[0]), h - .02), W => wallFace(g, W, 'steelWhite'));
      }
      g.mat('secondOak'); const zz = deckZ(d, x0);
      for (const e of [-1, 1]) g.box([x0 - .05, Math.min(e * (Y - .06), e * (Y + T + .01)), zz], [x0 + .05, Math.max(e * (Y - .06), e * (Y + T + .01)), zz + h - .03], {bevel: .008, step: .7});
    });
    // Oak round the edge of the opening in the deck above.
    s.part({id: `${id}-${d}-edge`, name: `${name} · edge of the opening in ${up}`, parent, material: 'secondOak', evidence: sheetOf(up).evidence, status: 'inferred', note: 'The opening is on the plan. Its finish is inferred.'}, g => {
      // Clear of the strings along the sides; under the ceiling at the head.
      g.mat('secondOak'); const e = .046, f = x2 - dir * e, y = Y - e, at = x => deckZ(up, x) - .004;
      for (const [p, q] of [[[x0, -y], [f, -y]], [[f, -y], [f, y]], [[f, y], [x0, y]]]) g.quad([p[0], p[1], at(p[0]) - .34], [q[0] - p[0], q[1] - p[1], at(q[0]) - at(p[0])], [0, 0, .34], {step: .17, back: dir > 0, uv: (s, t) => [t, s]});
      const h = x0 - dir * .012; g.box([Math.min(h, h - dir * .03), -Y, at(h) - .37], [Math.max(h, h - dir * .03), Y, at(h) - .10], {bevel: .006, step: .4, skip: '+z'});
      g.mat('secondOak'); for (const s of [-1, 1]) g.quad([x0, s * (Y - e), at(x0)], [f - x0, 0, at(f) - at(x0)], [0, s * e, 0], {step: .4, uv: (s, t) => [t, s]});
    });
  }
  // Guard at the top, where the last flight arrives beside an open well.
  s.part({id: `${id}-top`, name: `${name} · balustrade at the head`, parent, material: 'secondOak', evidence: `${PLAN}; style: ${fig(112)}`, status: 'inferred', note: 'The plan shows the opening. Its guard is inferred from the balustrade below.'}, g => {
    const z = deckZ(top, x0), x = x0 - dir * .06;
    newel(g, x, -Y + .10, z); newel(g, x, -m - (m > .95 ? 0 : 0), z); level(g, [x, -m - .09], [x, -Y + .19], z, z);
    if (dir < 0) { newel(g, x, m, z); level(g, [x, m - .09], [x, -m + .09], z, z); }
  });
}

export function draw(s, root) {
  const cuts = d => plan.cuts.filter(c => c.deck === d && c.kind === 'stairs'); void cuts; void itemsIn;
  uStair(s, {id: 'second-stairs-main', name: 'Second-class main stairs', parent: root, x0: 59.6, x1: 61.88, x2: 64.01, Y: 3.05, m: .92, decks: ['F', 'E', 'D', 'C', 'B', 'A'], main: true, top: 'boat', open: ['C', 'B'], unclaimed: ['F', 'E'],
    note: 'Two flights to a deck, either side of the lift, as on the plans of Titanic. Steps, landing, rails, newel, string and end post of B deck from RMG 20500, Olympic; the other decks repeat them with the rise that fits their height.'});
  uStair(s, {id: 'second-stairs-aft', name: 'Second-class after stairs', parent: root, x0: 39.66, x1: 37.79, x2: 35.46, Y: 2.94, m: .95, decks: ['F', 'E', 'D', 'C'], landing: [12.78, 15.45, 18.51, 21.35], top: 'B', open: ['C'], unclaimed: ['F', 'E', 'D'],
    note: 'Two flights to a deck round an open well, as on the plans. No picture of these stairs was found, so the joinery follows the main stairs. The number of steps is worked out from the rise.'});

  // --- lift -------------------------------------------------------------------------
  const lift = ['F', 'E', 'D', 'C', 'B', 'A', 'boat'];
  s.part({id: 'second-lift', name: 'Second-class lift', parent: root, material: 'secondOak', evidence: `${PLAN}; ${SB}, p. 95`, ...OLY, note: 'Place and size from the plan. Doors, gates and car are inferred.'}, g => {
    for (const d of lift) {
      const z = deckZ(d, 59.6), h = d === 'boat' ? 2.84 : deckZ(above(d), 59.6) - z, clear = d === 'boat' ? 2.84 : h - .02, X0 = 59.6, X1 = 61.88, y = .92;
      // The front stands .004 before the edge of each deck: it lay in the plane of the edge.
      const front = wallFrame([X0 - .004, -y], [X0 - .004, y], z, z, clear, {holes: [{a: y - .56, b: y + .56, lo: 0, hi: 2.04}]});
      onIt(g, front, W => {
        wallFace(g, W, 'secondOak'); g.mat('secondOak'); run(g, W, SKIRT, 0); run(g, W, THIN, .95);
        rowOf(g, W, .2, .86, {w: .4, wood: 'secondOak', field: 'secondOakField', stile: .03}); rowOf(g, W, 1.04, 2.0, {w: .4, wood: 'secondOak', field: 'secondOakField', stile: .03});
        g.mat('secondOak'); g.mould([[0, 0], [0, .03], [-.03, .045], [-.07, .035], [-.085, .02], [-.085, 0]],[[y - .56, 0, 0], [y - .56, 0, 2.04], [y + .56, 0, 2.04], [y + .56, 0, 0]].reverse(), {up: [0, 1, 0]});
        g.box([y - .70, 0, 2.13], [y + .70, .07, 2.18], {bevel: .008}); pan(g, y - .5, 2.24, y + .5, W.h - .16, {wood: 'secondOak', field: 'secondOakField'});
        g.put('second/gate', y, -.03, 0, 0);
        g.mat('brass'); g.box([y + .66, 0, 1.12], [y + .74, .010, 1.26], {bevel: .003});
        // Car, or the dark of the shaft.
        const car = d === 'D', w = car ? 'secondOakField' : 'dark', D = car ? 1.75 : 1.2, k = .82;
        g.mat(w); g.quad([y - k, -.06, 0], [0, -D, 0], [0, 0, 2.3]); g.quad([y + k, -.06 - D, 0], [0, D, 0], [0, 0, 2.3]); g.quad([y + k, -.06 - D, 0], [-2 * k, 0, 0], [0, 0, 2.3]);
        g.quad([y - k, -.06, 2.3], [0, -D, 0], [2 * k, 0, 0]); g.mat(car ? 'secondHall' : 'dark'); g.quad([y - k, -.06 - D, 0], [2 * k, 0, 0], [0, D, 0]);
        if (car) { g.at(place(y, -.06 - D, 0), () => { for (const a of [-1, 0, 1]) { pan(g, a * .52 - .22, .15, a * .52 + .22, .85, {wood: 'secondOak', field: 'secondOakField'}); pan(g, a * .52 - .22, 1.0, a * .52 + .22, 2.0, {wood: 'secondOak', field: 'mirror', raise: .001}); } }); g.lamp([y, -.9, 2.1], [1, .74, .45], 3, .05); g.put('second/bowl', y, -.9, 2.3, 0); }
      });
      if (d !== 'boat') for (const e of [-1, 1]) rakedWall(g, e, mainRise(d), d === 'A');
      for (const [p, q] of [...d === 'boat' ? [[[X0, y], [X1, y]], [[X1, -y], [X0, -y]]] : [], [[X1, y], [X1, -y]]]) onIt(g, wallFrame(p, q, z, z, clear), W => {
        wallFace(g, W, 'secondOak'); g.mat('secondOak'); run(g, W, THIN, .95); rowOf(g, W, .2, .86, {w: .56, wood: 'secondOak', field: 'secondOakField'}); rowOf(g, W, 1.04, W.h - .3, {w: .56, wood: 'secondOak', field: 'secondOakField'});
      });
    }
  });

  // --- the narrow run from G to F aft ---------------------------------------------------
  // cabins.mjs draws the steps of this run; here is the guard round its opening.
  s.part({id: 'second-stairs-g', name: 'Second-class stairs · guard over G to F', parent: root, material: 'secondWhite', evidence: sheetOf('F').evidence, status: 'inferred', note: 'The opening is on the plan. Its rail is inferred.'}, g => {
    const z = deckZ('F', 38.9); for (const y of [1.36, 2.59]) level(g, [37.49, y], [40.33, y], z, z, {third: true});
  });

  // --- third class -------------------------------------------------------------------------
  const T = {wood: 'secondWhite', field: 'secondWhite', tread: 'secondTeak', third: true, soffit: 'secondWhite'};
  const third = (id, name, note, draw) => s.part({id, name, parent: root, material: 'secondWhite', evidence: PLAN, ...OLY, note}, draw);
  third('second-stairs-third-aft', 'Third-class after stairs', 'One broad flight to each deck, as on the plans, split by a middle rail. Foot aft, head forward. The top flight with its five handrails by RMG 20508, Olympic; rails and finish below it inferred.', g => {
    // The last one, from G to F, is narrow: its opening is 1.29 m wide.
    { const z0 = deckZ('G', 15.05), z1 = deckZ('F', 18.46); flight(g, {...T, x0: 15.05, z0, x1: 18.46, z1, ya: -.60, yb: .60, n: Math.round((z1 - z0) / .195), sides: {right: 'rail', left: 'rail'}}); }
    // Its guard starts where the flight above it leaves room for a rail.
    for (const y of [-.67, .67]) level(g, [16.5, y], [18.46, y], deckZ('F', 16.5), deckZ('F', 18.46), {third: true});
    for (const d of ['F', 'E', 'D']) {
      const up = above(d), z0 = deckZ(d, 15.05), z1 = deckZ(up, 18.5), n = Math.round((z1 - z0) / .195);
      // The top one by RMG 20508: steeper, so that one passes under the lid of the well, and in
      // four parts between five handrails (third-entrance.mjs).
      if (d === 'D') { const F = {x0: WELL.foot, z0: deckZ(d, WELL.foot), x1: 18.5, z1}; flight(g, {...T, ...F, ya: -2.70, yb: 2.70, n}); stairRails(g, F); continue; }
      flight(g, {...T, x0: 15.05, z0, x1: 18.5, z1, ya: -2.44, yb: -.02, n, sides: {right: 'rail', left: 'rail'}}); flight(g, {...T, x0: 15.05, z0, x1: 18.5, z1, ya: .02, yb: 2.44, n, sides: {left: 'rail', right: 'wall'}});
    }
    // The guard on C is that of the photograph and stands in third-entrance.mjs.
    for (const [d, a] of [['D', WELL.foot], ['E', 15.05]]) for (const y of [-2.75, 2.75]) level(g, [a, y], [18.5, y], deckZ(d, a), deckZ(d, 18.5), {third: true});
  });
  third('second-stairs-third-fore', 'Third-class forward stairs', 'Pairs of flights in the covered space on D. Openings and direction from the plans. Rails and finish inferred.', g => {
    for (const e of [-1, 1]) { const ya = e < 0 ? -7 : 4.62, z0 = deckZ('D', 225.92), z1 = deckZ('C', 222.43); flight(g, {...T, x0: 225.92, z0, x1: 222.43, z1, ya: ya + .06, yb: ya + 2.32, n: Math.round((z1 - z0) / .195), sides: {left: 'rail', right: 'rail'}}); }
    // On down the starboard side to G, where the opening is narrower.
    for (const [d, xf, xh, ya, yb] of [['E', 225.92, 222.43, -6.94, -4.68], ['F', 225.92, 222.43, -6.94, -4.68], ['G', 225.72, 222.70, -5.82, -4.67]]) {
      const up = above(d), z0 = deckZ(d, xf), z1 = deckZ(up, xh); flight(g, {...T, x0: xf, z0, x1: xh, z1, ya, yb, n: Math.round((z1 - z0) / .195), sides: {left: 'rail', right: 'rail'}});
      const end = d === 'G' ? 224.4 : xf; for (const y of [ya - .06, yb + .06]) level(g, [xh, y], [end, y], deckZ(up, xh), deckZ(up, end), {third: true});
    }
    // cabins.mjs draws the four flights from E at x 207 to 210; here are their guards.
    for (const e of [-1, 1]) for (const y of [5.21, 6.43, 7.65]) level(g, [207.5, e * y], [210.14, e * y], deckZ('D', 207.5), deckZ('D', 210.14), {third: true});
    for (const e of [-1, 1]) level(g, [207.5, e * 5.21], [207.5, e * 7.65], deckZ('D', 207.5), deckZ('D', 207.5), {third: true});
  });
}
