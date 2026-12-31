// Wheels, worms, shafts, clutches and spindles under the deck, and the two machines made of them:
// the windlass gear of one side and a capstan with an engine of its own. Arrangement after Fig. 153
// (Mauretania, same maker) and the plan of C; measures: numbers.mjs.
import {WE, CE, W1, W2, W3, BV2, bevelR, HOLDER, FORE, LAY, FBEAR, WBEAR, WORM1, K1, K2, GAP, LOW, SIDEB, lowAt, mirrored} from './numbers.mjs';
import {LOOK, drawEngine, drawCrank, drawRods, pedestal} from './engine.mjs';
import {place, PI, TAU, aim, drum, studs, slab, box, lathe, shaftW, hex, ring, soft, CAST, OILED, FORGED, NUT, BRONZE, TEETH, BRASS} from '../steering/shapes.mjs';
import {drumBody} from './deck.mjs';
import {hollowTeeth} from './worm-wheel.mjs';

const TEAK = 'store/teak-worn', UPRIGHT = {X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [0, 0, 0], flip: false};
const alongU = (g, u, w, z, prof, n) => g.at(aim([u, w, z], [1, 0, 0]), () => g.turn(prof, n));
const shaftU = (g, w, z, r, a, b, n) => alongU(g, a, w, z, [[0, 0], [r - .004, 0], [r, .004], ...(b - a > 1.2 ? [[r, (b - a) / 2]] : []), [r, b - a - .004], [r - .004, b - a], [0, b - a]], n);
const collar = (r, R, c, t = .014) => [[r - .001, c - t], [R, c - t], [R, c + t], [r - .001, c + t]];
// Two flanges bolted together, where a shaft can be taken down; about 0 along the shaft.
const coupling = (r, R) => [[r - .001, -.078], [r + .024, -.073], [r + .028, -.033], [R, -.031], [R, -.001], [R - .004, 0], [R, .001], [R, .031], [r + .028, .033], [r + .024, .073], [r - .001, .078]];
const segs = ({far, near}) => far ? 10 : near ? 28 : 18;

// Worm wheel on its spindle: bronze rim on a cast body with windows, hub keyed, spindle from the
// step bearing on C up to `top`, where the drum over the deck takes hold of it.
function wheelOn(g, W, part, link, spec, [x, y, z], h, {far, near, n, windows, foot, top, r}) {
  g.mat(BRONZE); const {inner} = hollowTeeth(g, W, part, {link, rim: .034, far, near}), b = spec.width, R = inner + .001;
  g.at(mirrored(h), () => g.at(place(x, y, 0), () => {
    g.mat(CAST); const m = far ? 14 : near ? 72 : 48; g.turn([[R - .05, z - b * .42], [R, z - b * .42], [R, z + b * .42], [R - .05, z + b * .42], [R - .05, z - b * .42]], m);
    const hub = r + .085, a0 = hub + .03, a1 = R - .075, half = q => (PI / windows) * (.42 + .28 * (q - a0) / (a1 - a0)), pt = (q, t) => [q * Math.cos(t), q * Math.sin(t)];
    const holes = far ? [] : Array.from({length: windows}, (_, i) => { const c = (i + .5) / windows * TAU; return soft([pt(a0, c - half(a0)), pt(a1, c - half(a1)), pt(a1 * 1.02, c), pt(a1, c + half(a1)), pt(a0, c + half(a0))], [.02, .04, 0, .04, .02], near ? 4 : 2); });
    slab(g, ring(R - .045, m), z - .018, z + .018, {holes, step: 1});
    g.turn([[r, z - .12], [hub - .01, z - .12], [hub, z - .11], [hub + .015, z - .02], [hub + .015, z + .02], [hub, z + .11], [hub - .01, z + .12], [r, z + .12]], n);
    // A rib over every arm, above and below.
    if (!far) for (let i = 0; i < windows; i++) g.at(place(0, 0, z, i / windows * TAU), () => { for (const s of [1, -1]) g.at(UPRIGHT, () => slab(g, [[hub - .005, s * .016], [R - .048, s * .016], [R - .048, s * .045], [hub - .005, s * .10]], -.010, .010, {step: 1})); });
    g.mat(OILED); g.turn([[0, foot + .012], [r - .012, foot + .012], [r - .008, foot + .13], [r, foot + .135], [r, (foot + top) / 2], [r, top - .004], [r - .004, top], [0, top]], n);
    if (!far) { g.mat(NUT); g.at(place(r + .004, 0, z + .12), () => g.box([-.014, -.016, -.002], [.012, .016, .022], {step: 1})); g.turn([[r + .001, z + .124], [r + .05, z + .124], [r + .05, z + .148], [r + .001, z + .148]], n); }
  }));
}
// Step bearing on C.
function step(g, foot, r, {far, n}) {
  g.mat(CAST); g.turn([[.30, foot - .03], [.30, foot + .022], [.17, foot + .035], [.150, foot + .11], [r + .026, foot + .115]], far ? 10 : n + 4); if (!far) { g.mat(NUT); studs(g, .245, 8, .016, .02, foot + .024); }
  g.mat(BRONZE); g.turn([[r + .028, foot + .10], [r + .028, foot + .128], [r + .002, foot + .128]], n);
}
// Step bearing and, under the beams of B, the neck: a casting that goes up through the deck.
function bearings(g, [x, y], h, o) {
  const {far, near, n, foot, top, r} = o, neck = top - .45;
  g.at(mirrored(h), () => g.at(place(x, y, 0), () => {
    step(g, foot, r, o);
    g.mat(BRONZE); g.turn([[r + .002, neck - .02], [r + .030, neck - .02], [r + .030, neck], [r + .024, neck + .12]], n);
    g.mat(CAST); g.turn([[r + .030, neck], [r + .062, neck], [r + .070, neck + .01], [r + .070, neck + .08], [.165, neck + .13], [.165, top - .002]], far ? 10 : n + 4);
    if (!far) { g.mat(NUT); g.at(place(0, 0, neck, 0, {tilt: PI}), () => studs(g, r + .048, 6, .009, .012)); }
    if (near) { g.mat(BRASS); g.at(aim([r + .068, 0, neck + .05], [1, 0, 0]), () => g.turn([[.012, 0], [.012, .02], [.02, .022], [.02, .05], [0, .054]], 10)); }
  }));
}

// --- clutches. In a frame with z along the shaft: three claws from the face at z 0, pointing to `s`.
// The two halves of a clutch are drawn in frames of the same turn, so their claws stand gap to claw.
function claws(g, r0, R, s, {far}) {
  if (far) return; const m = 3, L = .030; g.mat(FORGED);
  for (let i = 0; i < m; i++) { const c = (i + (s > 0 ? 0 : .5)) / m * TAU, d = PI / m / 2 - .02, arc = q => Array.from({length: 5}, (_, k) => { const t = c + d * (k / 2 - 1); return [q * Math.cos(t), q * Math.sin(t)]; }); slab(g, [...arc(R), ...arc(r0).reverse()], s > 0 ? -.004 : -L, s > 0 ? L : .004, {step: 1}); }
}
// The sliding half: claws, a groove for the yoke, bored for the feather.
function dog(g, r, R, s, o) {
  const prof = [[r + .002, 0], [R, 0], [R, .036], [R - .018, .038], [R - .018, .066], [R, .068], [R, .10], [r + .002, .10]]; g.mat(FORGED); g.turn(s < 0 ? prof : prof.map(([q, z]) => [q, -z]).reverse(), o.n); claws(g, r + .006, R - .004, s, o);
}
// Yoke in the groove; its eye slides on a guide bar, and a hand lever stands on it. x toward the bar.
function yoke(g, R, o) {
  const a = R - .017; g.mat(FORGED); g.turn([[a, -.012], [R + .022, -.012], [R + .022, .012], [a, .012], [a, -.012]], o.n);
  if (!o.far) { g.mat(NUT); for (const s of [1, -1]) g.box([-.016, s * (R + .034) - .014, -.014], [.016, s * (R + .034) + .014, .014], {bevel: .002}); }
  g.mat(FORGED); g.box([R + .018, -.022, -.012], [.224, .022, .012], {bevel: .003});
}
const alongY = (x, y, z) => ({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [x, y, z], flip: false}), alongX = (x, y, z) => ({X: [0, -1, 0], Y: [0, 0, -1], Z: [1, 0, 0], o: [x, y, z], flip: false});
const lever = (g, x, y, z, {far}) => { if (far) return; g.mat(FORGED); g.box([x - .010, y - .011, z], [x + .010, y + .011, z + .60], {bevel: .003}); g.mat(BRASS); g.at(place(x, y, z + .58), () => g.turn([[.012, 0], [.020, .03], [.022, .12], [.012, .15], [0, .152]], 10)); };

// ---------------------------------------------------------------- windlass gear of one side
export const ENDS = {holder: 2.975, fore: 3.178, foot: [-.031, .136], r: [.115, .085]}; // floor of the forecastle and plate of C at the two spindles, over the plate of C at the worm shaft
export function drawWindlass(g, p) {
  const o = LOOK(p), {far, near, n} = o, h = p.with.side === 'port' ? 1 : -1, W = p.works, M = mirrored(h), move = (a, f) => p.move(a, f), {x, z, shaft: r} = WE, e = far ? 0 : .006, r1 = .062, r2 = .058;
  drawEngine(g, p, WE, h, {sole: [1.985, 3.46]});
  g.at(M, () => {
    // Bed under worm, clutch and bevels, bolted to that of the engine.
    g.mat(TEAK); box(g, [x - .19, .84, -.07], [x + .21, 1.98, -.01], 0); g.mat(CAST);
    for (const s of [1, -1]) box(g, [x + s * .165 - .055, .82, -.012], [x + s * .165 + .055, 1.985, .10], e);
    for (const y of [.93, ...WBEAR, 1.93]) box(g, [x - .12, y - .05, -.012], [x + .12, y + .05, .10], e);
    pedestal(g, x, .93, z, r1, {...o, w: .08}); for (const y of WBEAR) pedestal(g, x, y, z, .076, {...o, w: .055, slim: true});
    // First bearing of the shaft to the capstan; from there on every bearing has a block of its own, as high as the deck asks.
    box(g, [x + .20, LAY - .17, -.012], [x + .78, LAY + .15, .06], e); pedestal(g, x + .42, LAY, z, r2, {...o, foot: .06, axis: 'x'});
    for (const [i, u] of FBEAR.entries()) { const f = [.026, .06, .12, .15][i], [a, b] = i ? [.10, .21] : [.06, .15]; g.mat(TEAK); box(g, [u - a + .01, LAY - b + .01, f - .10], [u + a - .01, LAY + b - .01, f + .001], 0); g.mat(CAST); box(g, [u - a, LAY - b, f], [u + a, LAY + b, f + .045], e); pedestal(g, u, LAY, z, r2, {...o, foot: f + .045, axis: 'x', slim: !i, w: i > 1 ? .09 : .07}); if (i && !far) { g.mat(NUT); for (const s of [1, -1]) for (const q of [1, -1]) hex(g, [u + q * .07, LAY + s * .185, f + .045], [0, 0, 1], .013, .016); } }
    // Guide bars of the two yokes.
    const y1 = K1.y + GAP + .052, u2 = K2.x - GAP - .052; g.mat(CAST); for (const y of [y1 - .075, y1 + .045]) box(g, [x + .182, y - .008, .09], [x + .220, y + .008, z + .03], e / 2); for (const u of [u2 - .045, u2 + .075]) box(g, [u - .008, LAY - .220, .05], [u + .008, LAY - .182, z + .03], e / 2);
    g.mat(OILED); shaftW(g, x + .200, z, .012, y1 - .09, y1 + .06, 8); shaftU(g, LAY - .200, z, .012, u2 - .06, u2 + .09, 8);
  });
  for (const [k, q, foot, top, rr] of [['wheel', [0, HOLDER.y], ENDS.foot[0], ENDS.holder, ENDS.r[0]], ['drum', [FORE.x, FORE.y], ENDS.foot[1], ENDS.fore, ENDS.r[1]]]) {
    bearings(g, q, h, {...o, foot, top, r: rr});
    move(k, () => wheelOn(g, W, k, k === 'wheel' ? 'worm and wheel of the cable holder' : 'worm and wheel of the capstan', k === 'wheel' ? W1 : W2, [...q, z], h, {...o, windows: k === 'wheel' ? 8 : 6, foot, top, r: rr}));
  }
  move('crank', () => {
    drawCrank(g, p, WE, h);
    g.mat(TEETH); const b = W.teeth(g, 'crank', {link: 'bevels to the capstan', rim: .02, far, points: far ? 3 : 5});
    g.at(M, () => {
      const y = LAY - bevelR[1]; g.mat(CAST); lathe(g, x, z, [[r1, y - .078], [r1 + .05, y - .078], [r1 + .06, y - .04], [b.inner - .004, y - .022], [b.inner - .012, y + .012], [r1 + .03, y + .020], [r1 + .02, y + .03], [r1, y + .03]], n);
      g.mat(OILED); shaftW(g, x, z, r1, WE.ends[0], 1.80, n); shaftW(g, x, z, r, 1.80, WE.from + .01, n); if (!far) lathe(g, x, z, collar(r1, .098, .87, .010), n);
    });
  });
  move('worm', () => {
    g.mat(FORGED); W.thread(g, 'worm', {link: 'worm and wheel of the cable holder', from: h > 0 ? WORM1[0] : -WORM1[1], to: h > 0 ? WORM1[1] : -WORM1[0], segments: segs(o), far});
    g.at(M, () => { g.mat(FORGED); lathe(g, x, z, [[r1 + .001, HOLDER.y - .122], [.075, HOLDER.y - .122], [.075, HOLDER.y + .275], [r1 + .001, HOLDER.y + .275]], n); lathe(g, x, z, [[.074, K1.y - .042], [.116, K1.y - .042], [.116, K1.y], [r1 + .001, K1.y]], n); g.at(alongY(x, K1.y, z), () => claws(g, .076, .112, 1, o)); });
  });
  move('claw', () => g.at(M, () => g.at(alongY(x, K1.y + GAP, z), () => dog(g, r, .116, -1, o))));
  move('yoke', () => g.at(M, () => { const y = K1.y + GAP + .052; g.at(alongY(x, y, z), () => yoke(g, .116, o)); lever(g, x + .200, y, z + .012, o); }));
  move('stub', () => {
    g.mat(TEETH); const b = W.teeth(g, 'stub', {link: 'bevels to the capstan', rim: .018, far, points: far ? 3 : 5});
    g.at(M, () => { const u = x + bevelR[0]; g.mat(CAST); alongU(g, u, LAY, z, [[r2, -.026], [b.inner * .70, -.024], [b.inner - .006, -.008], [b.inner - .008, .012], [.10, .03], [.09, .085], [r2, .085]], n); g.mat(OILED); shaftU(g, LAY, z, r2, u - .032, K2.x - .004, n); if (!far) alongU(g, x + .482, LAY, z, collar(r2, .09, 0), n); });
  });
  move('claw2', () => g.at(M, () => g.at(alongX(K2.x - GAP, LAY, z), () => dog(g, r2, .112, 1, o))));
  move('yoke2', () => g.at(M, () => { const u = K2.x - GAP - .052; g.at(alongX(u, LAY, z), () => yoke(g, .112, o)); lever(g, u, LAY - .200, z + .012, o); }));
  move('fore', () => {
    g.mat(FORGED); W.thread(g, 'fore', {link: 'worm and wheel of the capstan', from: -.27, to: .27, segments: segs(o) + 4, far});
    g.at(M, () => {
      g.mat(OILED); shaftU(g, LAY, z, r2, K2.x + .001, FORE.x - .18, n); shaftU(g, LAY, z, r2, FORE.x + .18, FORE.x + .50, n);
      g.mat(FORGED); alongU(g, K2.x, LAY, z, [[0, 0], [.112, 0], [.112, .045], [.08, .05], [.075, .072], [r2 - .001, .072]], n); g.at(alongX(K2.x, LAY, z), () => claws(g, .066, .108, -1, o));
      for (const s of [1, -1]) alongU(g, FORE.x + s * .30, LAY, z, collar(r2, .11, 0, .02), n); // they take the thrust of the worm
      const c = FBEAR[1] + .34; g.mat(FORGED); alongU(g, c, LAY, z, coupling(r2, .135), n); if (!far) { g.mat(NUT); for (const s of [1, -1]) g.at(aim([c + s * .031, LAY, z], [s, 0, 0]), () => studs(g, .112, 6, .011, .016)); }
    });
  });
  drawRods(g, p, WE, h, move);
}

// ---------------------------------------------------------- capstan with its own engine
export const DECKLET = .86; // height of the frame on which a lower drum stands
export function drawCapstanGear(g, p) {
  const o = LOOK(p), {far, near, n} = o, {h, also, rise} = p.with, W = p.works, M = mirrored(h), move = (a, f) => p.move(a, f), {x, z, shaft: r} = CE, e = far ? 0 : .006, foot = -.02, [lx, ly] = also ? lowAt(also) : [], rr = .085, rs = .05;
  drawEngine(g, p, CE, h, {sole: [.56, 2.0]});
  const bed = (a, b) => { g.mat(TEAK); box(g, [x - .19, a + .02, -.07], [x + .19, b, -.01], 0); g.mat(CAST); for (const s of [1, -1]) box(g, [x + s * .150 - .05, a, -.012], [x + s * .150 + .05, b, .10], e); }, across = (y, R) => { g.mat(CAST); box(g, [x - .11, y - .05, -.012], [x + .11, y + .05, .10], e); pedestal(g, x, y, z, R, {...o, w: .08, slim: true}); };
  g.at(M, () => {
    bed(-.38, .57); for (const y of [-.29, .29]) across(y, r);
    if (also === 'fore') for (const u of SIDEB) { g.mat(TEAK); box(g, [u - .08, LOW.y0 - .16, -.07], [u + .08, LOW.y0 + .16, .001], 0); g.mat(CAST); box(g, [u - .09, LOW.y0 - .168, 0], [u + .09, LOW.y0 + .168, .045], e); pedestal(g, u, LOW.y0, z, rs, {...o, foot: .045, axis: 'x', slim: true}); }
    if (also === 'middle') { bed(ly - .40, ly + .40); bed(2.52, 2.72); for (const y of [2.62, ly - .32, ly + .32]) across(y, rs); }
    if (also) { // the lower drum stands on a frame over its wheel: four legs and a plate
      const top = DECKLET; g.mat(CAST); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const q = [lx + a * (also === 'fore' ? .60 : .42), ly + b * (also === 'fore' ? .42 : .60)]; box(g, [q[0] - .035, q[1] - .035, -.02], [q[0] + .035, q[1] + .035, top - .10], e); box(g, [q[0] - .08, q[1] - .08, -.05], [q[0] + .08, q[1] + .08, .012], e); }
      g.at(place(lx, ly, 0), () => {
        const s = .66; g.mat(CAST); slab(g, soft([[-s, -s], [s, -s], [s, s], [-s, s]], .08, far ? 1 : 4), top - .10, top - .03, {holes: [ring(rr + .03, n)]}); g.turn([[rr + .002, top - .15], [.15, top - .15], [.15, top - .098]], n);
        g.mat(BRONZE); g.turn([[rr + .030, top - .03], [rr + .030, top - .012], [rr + .002, top - .012], [rr + .002, top - .15]], n); step(g, foot, rr, o);
      });
    }
  });
  bearings(g, [0, 0], h, {...o, foot, top: rise, r: rr});
  move('drum', () => wheelOn(g, W, 'drum', 'worm and wheel', W3, [0, 0, z], h, {...o, windows: 6, foot, top: rise, r: rr}));
  move('crank', () => {
    drawCrank(g, p, CE, h); g.mat(FORGED); W.thread(g, 'crank', {link: 'worm and wheel', from: -.20, to: .20, segments: segs(o), far});
    g.at(M, () => {
      g.mat(OILED); shaftW(g, x, z, r, also === 'fore' ? LOW.y0 + .055 : CE.ends[0] - .03, -.15, n); shaftW(g, x, z, r, .15, CE.from + .01, n); for (const y of [-.222, .222]) lathe(g, x, z, collar(r, r + .042, y, .012), n);
      g.mat(FORGED); lathe(g, x, z, coupling(r, .125).map(([q, y]) => [q, y + .467]), n); if (!far) { g.mat(NUT); for (const s of [1, -1]) g.at(aim([x, .467 + s * .031, z], [0, s, 0]), () => studs(g, .104, 6, .010, .014)); }
    });
    if (also === 'fore') { g.mat(TEETH); const b = W.teeth(g, 'crank', {link: 'bevels to the lower drum', rim: .016, far, points: far ? 3 : 5}); g.at(M, () => { g.mat(CAST); lathe(g, x, z, bevelHub(LOW.y0, b.inner, r), n); }); }
    if (also === 'middle') g.at(M, () => { g.mat(OILED); shaftW(g, x, z, rs, 1.98, 2.326, n); });
  });
  if (also === 'fore') move('side', () => {
    g.mat(TEETH); const b = W.teeth(g, 'side', {link: 'bevels to the lower drum', rim: .016, far, points: far ? 3 : 5}); g.mat(FORGED); W.thread(g, 'side', {link: 'worm and wheel of the lower drum', from: -.20, to: .20, segments: segs(o), far});
    g.at(M, () => { g.mat(CAST); alongU(g, x, LOW.y0, z, bevelHub(0, b.inner, rs), n); g.mat(OILED); shaftU(g, LOW.y0, z, rs, x + .066, lx - .15, n); shaftU(g, LOW.y0, z, rs, lx + .15, lx + .40, n); for (const s of [1, -1]) alongU(g, lx + s * .245, LOW.y0, z, collar(rs, .095, 0), n); });
  });
  if (also === 'middle') {
    move('claw', () => g.at(M, () => g.at(alongY(x, 2.33 - GAP, z), () => dog(g, rs, .112, 1, o))));
    move('long', () => {
      g.mat(FORGED); W.thread(g, 'long', {link: 'worm and wheel of the lower drum', from: -.20, to: .20, segments: segs(o), far});
      g.at(M, () => {
        g.mat(OILED); shaftW(g, x, z, rs, 2.335, ly - .15, n); shaftW(g, x, z, rs, ly + .15, ly + .40, n); for (const s of [1, -1]) lathe(g, x, z, collar(rs, .095, ly + s * .245), n);
        g.mat(FORGED); lathe(g, x, z, [[0, 2.33], [.112, 2.33], [.112, 2.38], [.08, 2.385], [.075, 2.42], [rs - .001, 2.42]], n); g.at(alongY(x, 2.33, z), () => claws(g, .066, .108, -1, o));
      });
    });
  }
  if (also) move('low', () => { wheelOn(g, W, 'low', 'worm and wheel of the lower drum', W3, [lx, ly, z], h, {...o, windows: 6, foot, top: DECKLET + .40, r: rr}); g.at(M, () => g.at(place(lx, ly, DECKLET), () => drumBody(g, {...o, scale: .85}))); });
  drawRods(g, p, CE, h, move);
}
// Body of a small bevel wheel along its shaft, from the apex at y0.
const bevelHub = (y0, inner, r) => { const R = BV2.teeth[0] * BV2.module / 2; return [[r - .001, .066], [inner * .66, .068], [inner - .006, R - .012], [inner - .008, R + .010], [r + .035, R + .016], [r + .030, R + .055], [r - .001, R + .055]].map(([a, b]) => [a, y0 + b]); };
