// Repeated things of the saloon and reception room. Each is drawn once about
// its own origin, its front to +x and its foot at z = 0.
import {place, mix} from '../core.mjs';
import {picture} from '../joinery.mjs';
import {spider} from '../spider.mjs';
import {range, GIRDER} from './dining-walls.mjs';

const SB = 'The Shipbuilder 1911, ', P2 = SB + 'Plate II', F77 = SB + 'Fig. 77';
const OLY = {status: 'sister', ship: 'Olympic'}, TAU = 2 * Math.PI;
const circle = (r, n, z = 0) => range(0, n - 1, n - 1).map(i => [r * Math.cos(i / n * TAU), r * Math.sin(i / n * TAU), z]);
export const TOP = .755;

export function kinds(s) {
  // The baker stands a plain block in for each solid thing. Chairs reach under
  // tables, so only their seats and the tables' feet are solid. Otherwise the
  // blocks would swallow the points at which their neighbours read the light.
  s.kind('dining/chair-seat', {material: 'diningOak', evidence: P2, ...OLY, solid: true, label: 'Seat of an oak dining chair'}, g => { g.mat('diningOak'); g.box([-.20, -.21, .37], [.20, .21, .425], {step: 1}); });
  s.kind('dining/cane-seat', {material: 'wicker', evidence: F77, ...OLY, solid: true, label: 'Seat of a cane chair'}, g => { g.mat('wicker'); g.box([-.17, -.20, .24], [.20, .20, .31], {step: 1}); });
  s.kind('dining/settee-seat', {material: 'receptionDamask', evidence: F77, ...OLY, solid: true, label: 'Seat of a Chesterfield'}, g => { g.mat('receptionDamask'); g.box([-.16, -.70, .15], [.25, .70, .32], {step: 1}); });
  s.kind('dining/chair', {material: 'diningOak', evidence: P2, ...OLY, label: 'Oak dining chair', note: 'Turnings of the legs and the hue of the leather are inferred.'}, chair);
  s.kind('dining/setting', {material: 'china', evidence: P2, ...OLY, label: 'Place setting'}, setting);
  s.kind('dining/bowl', {material: 'bronze', evidence: P2, ...OLY, label: 'Ceiling lamp'}, g => bowl(g, .29, 16));
  s.kind('dining/bowl-small', {material: 'bronze', evidence: 'Harland & Wolff H1544: .39 across and .19 deep', ...OLY, label: 'Ceiling lamp of the saloon'}, g => g.at(place(0, 0, 0, 0, {scale: .66}), () => bowl(g, .29, 12)));
  s.kind('dining/lantern',{material: 'bronze', evidence: 'Harland & Wolff H1545', ...OLY, label: 'Small lantern of the bays', note: 'Dark holder and a cone of cut glass, .18 across and .22 deep.'}, lantern);
  s.kind('dining/post', {material: 'jacobean', evidence: `${P2}; photograph st0377`, status: 'photograph', label: 'Column with its brackets', solid: false}, post);
  s.kind('dining/table-lamp', {material: 'silver', evidence: P2, ...OLY, label: 'Table lamp'}, tableLamp);
  s.kind('dining/bracket', {material: 'gilt', evidence: P2, ...OLY, label: 'Wall lamp'}, wallLamp);
  s.kind('dining/reception-post', {material: 'jacobean', evidence: F77, ...OLY, label: 'Reception room column'}, receptionPost);
  s.kind('dining/cane-chair', {material: 'wicker', evidence: F77, ...OLY, label: 'Cane chair'}, cane);
  s.kind('dining/settee', {material: 'receptionDamask', evidence: F77 + '; text p. 70', ...OLY, label: 'Chesterfield'}, settee);
  s.kind('dining/tea-table', {material: 'wicker', evidence: F77, ...OLY, solid: true, label: 'Tea table'}, g => tea(g, false));
  s.kind('dining/tea-table-laid', {material: 'wicker', evidence: F77, ...OLY, solid: true, label: 'Tea table with a service'}, g => tea(g, true));
  s.kind('dining/palm', {material: 'leaf', evidence: 'Marks on the White Star Line plan of 1912; species and pot inferred', status: 'inferred', label: 'Palm in a pot'}, palm);
}

// Chair with a padded back whose head rises in the middle, scrolled arms and
// turned legs tied by stretchers.
function chair(g) {
  const w = .50, h = w / 2, sx = -.20, fx = .20, b = {bevel: .005, step: 1}, seat = .425;
  const lean = z => sx - Math.max(0, z - .40) * .17;
  const leg = (x, y, front) => g.at(place(x, y, 0), () => {
    g.mat('diningOak');
    if (front) {
      g.turn([[.016, 0], [.020, .012], [.021, .03], [.013, .045], [.013, .055]], 7);
      g.box([-.019, -.019, .055], [.019, .019, .125], b);
      g.turn([[.012, .125], [.020, .14], [.012, .155], [.014, .175], [.024, .235], [.015, .295], [.012, .305], [.020, .318], [.013, .33]], 7);
      g.box([-.020, -.020, .33], [.020, .020, seat], b);
    } else g.box([-.019, -.019, 0], [.019, .019, seat], b);
  });
  for (const e of [-1, 1]) {
    leg(fx, e * (h - .025), true); leg(sx, e * (h - .025), false);
    // Back post: square, a turned length over the seat, then up the side.
    g.mat('diningOak');
    g.at(place(sx, e * (h - .025), seat), () => g.turn([[.019, 0], [.012, .02], [.020, .06], [.013, .10], [.019, .115]], 7));
    g.loft([.54, .86].map(z => { const x = lean(z); return [[x - .019, e * (h - .025) - .019, z], [x + .019, e * (h - .025) - .019, z], [x + .019, e * (h - .025) + .019, z], [x - .019, e * (h - .025) + .019, z]]; }), {closeU: true, creaseCol: [0, 1, 2, 3, 4], creaseRow: [0, 1]});
    // Arm, from the post forward and down into a scroll.
    const y = e * (h - .022), arm = [[lean(.67) + .01, .672], [-.12, .668], [-.03, .645], [.07, .638], [.15, .652], [.205, .662]];
    g.loft(arm.map(([x, z], i) => { const t = .017 + .004 * (i / 5), u = .019; return [[x, y - u, z - t], [x, y - u * .8, z + t], [x, y + u * .8, z + t], [x, y + u, z - t]]; }), {closeU: true, creaseCol: [0, 1, 2, 3, 4], flip: true});
    g.at(place(.212, y, .640), () => { const r = k => range(0, 9, 9).map(i => [.031 * Math.cos(i / 10 * TAU), k * .023, .031 * Math.sin(i / 10 * TAU)]); g.loft([r(-1), r(1)], {closeU: true, flip: true}); for (const k of [-1, 1]) g.loft([r(k), r(k).map(p => [p[0] * .45, p[1] + k * .004, p[2] * .45]), r(k).map(p => [0, p[1], 0])], {closeU: true, flip: k > 0}); });
    // Turned support of the arm.
    g.at(place(.145, y, seat), () => g.turn([[.018, 0], [.012, .025], [.022, .09], [.012, .15], [.018, .17], [.016, .215]], 7));
    g.box([sx, y - .013, .078], [fx, y + .013, .104], b);
  }
  g.box([-.013, -h + .03, .078], [.013, h - .03, .104], b); g.box([fx - .012, -h + .03, .345], [fx + .012, h - .03, .385], b);
  g.box([sx - .02, -h + .02, .37], [fx + .02, h - .02, seat], b);
  // Seat: leather over a crown.
  g.mat('diningHide');
  const ring = [[-.215, -h + .045], [-.165, -h + .045], [-.165, -h], [.225, -h], [.245, -h + .03], [.245, h - .03], [.225, h], [-.165, h], [-.165, h - .045], [-.215, h - .045]], at = (k, z) => ring.map(([x, y]) => [.02 + (x - .02) * k, y * k, z]);
  g.loft([at(.985, .40), at(1, .415), at(1, .455), at(.97, .475), at(.80, .490), at(.45, .500), at(.02, .502)], {closeU: true, creaseRow: [1]});
  // Back: two padded faces and an edge between them.
  const N = 12, head = y => { const t = Math.abs(y) / (h - .004); return .905 + (t < .74 ? .036 * Math.cos(t / .74 * Math.PI) ** 1 : -.036 + .020 * (t - .74) / .26); };
  const row = (z0, o, puff) => range(0, N, N).map(i => { const y = mix(-h + .004, h - .004, i / N), z = mix(.565, head(y), z0); return [lean(z) + o + puff * Math.sin(i / N * Math.PI) ** .5 * Math.sin(z0 * Math.PI) ** .5, y, z]; });
  const front = range(0, 1, 5).map(t => row(t, .030, .022)), rear = range(0, 1, 5).map(t => row(t, -.034, -.008));
  g.loft(front); g.loft(rear, {flip: true});
  g.loft([rear.at(-1), front.at(-1)], {flip: true}); g.loft([rear[0], front[0]]);
  for (const i of [0, N]) g.loft(range(0, 5, 5).map(k => [rear[k][i], front[k][i]]), {flip: i > 0});
  // Bright nails round the outside of the back.
  g.mat('brass');
  const nail = p => { const r = .0055; const o = g.vertex([p[0] - .004, p[1], p[2]], [-1, 0, 0], [0, 0]), v = [[0, r], [r, 0], [0, -r], [-r, 0]].map(([y, z]) => g.vertex([p[0], p[1] + y, p[2] + z], [-.8, y * 90, z * 90].map(q => q / Math.hypot(.8, r * 90)), [0, 0])); v.forEach((a, i) => g.tri(o, a, v[(i + 1) % 4])); };
  for (let i = 0; i <= 18; i++) { const y = mix(-h + .018, h - .018, i / 18); nail([lean(head(y)) - .036, y, head(y) - .016]); }
  for (let i = 0; i < 10; i++) for (const e of [-1, 1]) { const z = mix(.58, .85, i / 9); nail([lean(z) - .036, e * (h - .018), z]); }
}

// Plate and napkin before a diner who looks toward +x. Origin on the cloth,
// at the middle of the plate.
function setting(g) {
  g.mat('china');
  g.turn([[.065, .001], [.120, .012], [.124, .016], [.120, .017], [.085, .009], [0, .008]], 22);
  g.mat('linen');
  // Napkin folded into a mitre: two peaks with a fold between.
  // Its two sides stand a little apart, or each would shade the other.
  const n = 14, wall = (t, k = 0) => range(0, n - 1, n - 1).map(i => { const a = i / n * TAU, r = .047 * (1 - .18 * t) - k; return [r * .8 * Math.cos(a), r * Math.sin(a), .010 + t * (.075 + .058 * Math.abs(Math.sin(a)) ** 2.2)]; });
  g.loft(range(0, 1, 4).map(t => wall(t)), {closeU: true}); g.loft([.5, 1].map(t => wall(t, .005)), {closeU: true, flip: true});
  g.mat('silver');
  for (const [y, k, l] of [[-.158, 0, .20], [-.182, 0, .18], [.158, 1, .21], [.182, 1, .20], [.205, 2, .17]]) g.at(place(-.10, y, .002), () => {
    g.box([0, -.0045, 0], [l * .62, .0045, .0045], {step: 1, skip: '-z'});
    if (k === 1) g.box([l * .60, -.008, 0], [l, .007, .003], {step: 1, skip: '-z'});
    else if (k === 2) g.at(place(l * .85, 0, .002), () => g.turn([[.017, .004], [.012, .001], [0, 0]].reverse(), 8));
    else for (const q of [-.007, -.0025, .002]) g.box([l * .62, q, .001], [l, q + .0028, .004], {step: 1, skip: '-z'});
  });
  g.mat('glass');
  const goblet = (x, y, r, h) => g.at(place(x, y, .001), () => g.turn([[r * .85, 0], [r * .8, .003], [.004, .008], [.0035, h * .45], [r * .7, h * .56], [r, h * .74], [r * .88, h]], 9));
  goblet(.125, .115, .034, .145); goblet(.09, .185, .028, .125);
  g.at(place(.155, .19, .001), () => g.turn([[.026, 0], [.031, .09], [.030, .09], [.024, .006], [0, .005]], 9));
}

// Cloth on a table: square, round or oval. `l` along x, `w` along y.
export function cloth(g, l, w, round = false, drop = .46) {
  const big = Math.max(l, w), n = round ? 72 : 16, pts = [];
  if (round) for (let i = 0; i < n; i++) { const a = i / n * TAU; pts.push({x: l / 2 * Math.cos(a), y: w / 2 * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a), f: .5 + .5 * Math.cos(a * Math.round(6 + big * 4)), c: 0}); }
  else for (const [sx, sy, a0] of [[1, -1, -Math.PI / 2], [1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI]]) {
    for (let i = 0; i <= 6; i++) { const a = a0 + i / 6 * Math.PI / 2, r = .018; pts.push({x: sx * (l / 2 - r) + r * Math.cos(a), y: sy * (w / 2 - r) + r * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a), f: 0, c: 1 - Math.abs(i / 3 - 1)}); }
    // Points along the next side.
    const q = pts.at(-1), e = sx > 0 && sy < 0 ? [0, w] : sx > 0 ? [-l, 0] : sy > 0 ? [0, -w] : [l, 0];
    for (const t of [.08, .2, .5, .8, .92]) pts.push({x: q.x + e[0] * t * .96, y: q.y + e[1] * t * .96, nx: q.nx, ny: q.ny, f: t < .1 || t > .9 ? -.55 : t < .3 || t > .7 ? .25 : 0, c: 0});
  }
  const ring = (z, o, k) => pts.map(p => { const out = o + k * (.026 * p.f + .055 * p.c) + (round ? 0 : 0); return [p.x + p.nx * out, p.y + p.ny * out, z - k * .075 * p.c]; });
  g.mat('linen');
  g.loft([ring(TOP - drop, .012, 1), ring(TOP - drop * .66, .010, .75), ring(TOP - drop * .33, .008, .42), ring(TOP - .03, .004, .06), ring(TOP - .008, .003, 0), ring(TOP, -.004, 0)], {closeU: true});
  g.fill(round ? pts.map(p => [p.x, p.y]) : pts.map(p => [p.x, p.y]), ([x, y]) => [x, y, TOP], {step: .22});
  // The inner side, and a turned pillar beneath.
  g.loft([ring(TOP - drop, .008, 1), ring(TOP - drop * .5, .004, .6), ring(TOP - .03, 0, 0)], {closeU: true, flip: true});
}
export function foot(g, l, w, round = false) {
  g.mat('diningOak');
  const legs = Math.max(l, w) > 1.7 ? [-l * .28, l * .28] : [0];
  const k = round ? [.345, .345] : [.48, .46]; g.box([-l * k[0], -w * k[1], TOP - .034], [l * k[0], w * k[1], TOP - .006], {skip: '+z'}); // the board the cloth lies on
  for (const x of legs) g.at(place(x, 0, 0), () => { g.turn([[.05, .05], [.075, .10], [.045, .16], [.06, .34], [.04, .60], [.10, TOP - .03]], 10); for (let i = 0; i < 4; i++) g.at(place(0, 0, 0, i * Math.PI / 2 + Math.PI / 4), () => g.box([0, -.03, 0], [Math.min(l, w) * .36, .03, .055], {bevel: .01, step: 1})); });
}

function tableLamp(g) {
  g.mat('silver');
  g.turn([[.075, 0], [.075, .008], [.045, .018], [.022, .035], [.030, .055], [.016, .075], [.011, .15], [.018, .165], [.008, .18], [.007, .28]], 14); spider(g, .254, .143);
  g.mat('diningShade');
  const n = 40, r = (k, z) => range(0, n - 1, n - 1).map(i => { const a = i / n * TAU, q = k * (1 + (i % 2 ? .035 : -.035)); return [q * Math.cos(a), q * Math.sin(a), z]; });
  g.loft([r(.142, .238), r(.146, .252), r(.115, .335), r(.078, .405), r(.082, .418)], {closeU: true, both: true});
}

// Eight-sided bowl of reeded glass in a pierced metal rim, on the ceiling.
// Origin at the ceiling.
export function bowl(g, r = .29, n = 16) {
  const oct = (k, z) => range(0, 31, 31).map(i => {const a = i / 32 * TAU, q = ((a + Math.PI / 8) % (Math.PI / 4)) - Math.PI / 8, c = Math.cos(Math.PI / 8) / Math.cos(q); return [k * c * Math.cos(a), k * c * Math.sin(a), z]; });
  g.mat('bronze');
  g.loft([oct(r * 1.02, -.085), oct(r * 1.05, -.075), oct(r * .98, -.05), oct(r * 1.06, -.022), oct(r * 1.04, -.008), oct(r * .8, 0)], {closeU: true, creaseRow: [1, 2, 3]});
  g.loft([oct(r * .94, -.082), oct(r * 1.02, -.085)], {closeU: true});
  for (let i = 0; i < n * 2; i++) { const a = i / n / 2 * TAU, q = ((a + Math.PI / 8) % (Math.PI / 4)) - Math.PI / 8, k = r * 1.03 * Math.cos(Math.PI / 8) / Math.cos(q); g.at(place(k * Math.cos(a), k * Math.sin(a), -.060, a), () => g.turn([[0, -.014], [.012, -.004], [.012, .004], [0, .014]], 5)); }
  g.mat('diningBowl');
  // Reeds run down the glass and gather at the drop.
  const reed = (k, z) => { const o = oct(k, z), out = []; for (let i = 0; i < 32; i++) { const p = o[i], q = o[(i + 1) % 32]; out.push(p, [(p[0] + q[0]) / 2 * .965, (p[1] + q[1]) / 2 * .965, z]); } return out; };
  g.loft([[0, -.235], [.32, -.222], [.62, -.190], [.86, -.140], [.945, -.082]].map(([k, z]) => reed(r * k + .001, z)), {closeU: true});
  g.mat('bronze'); g.at(place(0, 0, -.232), () => g.turn([[0, -.062], [.010, -.05], [.018, -.035], [.008, -.022], [.026, -.004], [.02, .006]], 8));
}
function lantern(g) {
  g.mat('bronze'); g.turn([[.080, -.098], [.090, -.092], [.088, -.078], [.066, -.060], [.050, -.034], [.056, -.016], [.062, 0]], 14);
  g.mat('diningBowl'); g.turn([[0, -.222], [.040, -.220], [.054, -.205], [.070, -.150], [.082, -.094]], 14);
}
// Lamp on a wall: x out of the wall. A cut-glass globe under a scrolled arm.
function wallLamp(g) {
  g.mat('gilt');
  g.loft([[.050, 0], [.046, .012], [.022, .020], [.001, .022]].map(([r, x]) => range(0, 13, 13).map(i => [x, -r * Math.cos(i / 14 * TAU), 1.8 * r * Math.sin(i / 14 * TAU)])), {closeU: true, flip: true});
  for (const e of [-1, 1]) {
    g.mat('gilt');
    g.tube(range(0, 1, 9).map(t => [.02 + .10 * Math.sin(t * 1.6), e * .085 * t, .07 * Math.sin(t * Math.PI) - .01 * t]), .0065, 6);
    g.at(place(.12, e * .085, -.02), () => { g.turn([[.024, -.026], [.028, -.012], [.012, .006], [.004, .014]], 9); g.mat('diningBowl'); g.turn([[0, -.125], [.020, -.120], [.040, -.092], [.042, -.062], [.026, -.028]], 11); });
  }
}

// Square column with a bead at each corner, and the brackets that spring from
// its cap to the girder. The girder runs along x, its soffit at GIRDER.
function post(g) {
  // .146 through, .175 across its rounded corners: H1544 (20.5 and 15.5 dots) and st0377 (43) both ask for it.
  const h = .073;
  const sect = (k, d = .036) => { const p = []; for (const [sx, sy, a] of [[1, -1, -Math.PI / 2], [1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI]]) { const c = [sx * (k - d), sy * (k - d)]; const u = a0 => [c[0] + d * Math.cos(a0), c[1] + d * Math.sin(a0)]; const q = (m, t) => m === 0 ? [sx * (k - d * (a === 0 || a === Math.PI ? 1 : 1)), 0] : 0; void q; p.push(...[0, .25, .5, .75, 1].map(t => u(a + t * Math.PI / 2))); const v = u(a + Math.PI / 2), e = [Math.cos(a + Math.PI / 2), Math.sin(a + Math.PI / 2)], s = [Math.cos(a + Math.PI), Math.sin(a + Math.PI)]; p.push([v[0] + s[0] * .006 - e[0] * .007, v[1] + s[1] * .006 - e[1] * .007], [v[0] + s[0] * (2 * k - 2 * d - .006) - e[0] * .007, v[1] + s[1] * (2 * k - 2 * d - .006) - e[1] * .007]); } return p; };
  g.mat('jacobean');
  const N = sect(h).length, crease = range(0, N, N).filter(i => i % 7 > 3);
  g.loft([.14, .7, 1.4, 1.97].map(z => sect(h).map(p => [...p, z])), {closeU: true, creaseCol: crease});
  const square = (r, z) => [[r, -r, z], [r, r, z], [-r, r, z], [-r, -r, z]];
  const turned = rows => g.loft(rows.map(([r, z]) => square(r, z)), {closeU: true, creaseCol: [0, 1, 2, 3, 4], creaseRow: range(0, rows.length - 1, rows.length - 1)});
  turned([[h + .022, 0], [h + .022, .10], [h + .012, .125], [h, .145]]);
  turned([[h, 1.955], [h + .012, 1.965], [h + .012, 1.985], [h + .002, 1.995], [h + .002, 2.03], [h + .022, 2.06], [h + .036, 2.085], [h + .036, 2.115], [0, 2.115]]);
  // Upright over the cap, as thick as the face of the girder is wide.
  const t = .098, F = t - .004;
  g.loft([2.115, GIRDER].map(z => [[.070, -t, z], [.070, t, z], [-.070, t, z], [-.070, -t, z]]), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
  // Carved scroll on each face, from 2.61 over the floor to 2.36, and under it a strip with a drop at 2.18.
  for (const e of [-1, 1]) {
    const row = ([z, w, o]) => [[w, e > 0 ? F : -o, z], [w, e > 0 ? o : -F, z], [-w, e > 0 ? o : -F, z], [-w, e > 0 ? F : -o, z]];
    const scroll = [[-.062, .016, F + .002], [-.060, .020, .118], [-.045, .027, .137], [-.020, .025, .131], [.010, .023, .146], [.045, .027, .165], [.085, .030, .176], [.125, .029, .170], [.150, .026, .160], [.152, .042, .182], [.168, .044, .194], [.186, .044, .194], [.190, .040, .188], [.190, .040, F]];
    g.loft(scroll.map(([u, w, o]) => row([GIRDER + u, w, o])), {closeU: true, creaseCol: [0, 1, 2, 3, 4], creaseRow: [8, 9, 10, 11, 12]});
    for (const q of [-1, 1]) g.tube([[-.040, .134], [0, .143], [.045, .164], [.085, .175], [.125, .169]].map(([u, o]) => [q * .021, e * o, GIRDER + u]), .005, 5);
    g.loft([2.195, GIRDER - .058].map(z => row([z, .009, .108])), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
    g.at(place(0, e * .106, 2.18), () => g.turn([[0, -.018], [.010, -.013], [.0145, 0], [.010, .012], [0, .018]], 8));
  }
  const R = GIRDER - 2.115, y0 = 2.115, B = .045, arc = range(0, 1, 10).map(k => { const a = Math.PI - k * Math.PI / 2; return [.070 + R + (R + 0) * Math.cos(a), y0 + R * Math.sin(a)]; });
  for (const e of [-1, 1]) {
    const m = arc.map(([x, z]) => [e * x, z]), cx = e * .070;
    g.loft(m.map(([x, z]) => [[x, -t, z], [x, t, z]]), {flip: e < 0});
    for (const f of [-1, 1]) {
      const n = [0, f, 0], v = p => g.vertex([p[0], f * t, p[1]], n, p), o = v([cx, GIRDER + .03]), r = [...m, [e * (.070 + R), GIRDER + .03]].map(v);
      for (let i = 1; i < r.length; i++) (f * e > 0) ? g.tri(o, r[i], r[i - 1]) : g.tri(o, r[i - 1], r[i]);
      // The raised border of the girder comes down round the haunch to the cap, in one face with it.
      g.tube(m.map(([x, z], i) => { const a = Math.PI - i / 10 * Math.PI / 2; return [x + e * B * Math.cos(a), f * (t + .001), z + B * Math.sin(a)]; }), .007, 6);
    }
  }
}
// Panelled pedestal, square shaft and spread cap under the flat beam.
function receptionPost(g) {
  g.mat('jacobean');
  const square = (r, z) => [[r, -r, z], [r, r, z], [-r, r, z], [-r, -r, z]];
  const solid = rows => g.loft(rows.map(([r, z]) => square(r, z)), {closeU: true, creaseCol: [0, 1, 2, 3, 4], creaseRow: range(0, rows.length - 1, rows.length - 1)});
  solid([[.155, 0], [.155, .16], [.140, .19], [.128, .20], [.128, .80], [.140, .815], [.150, .84], [.175, .865], [.175, .895], [.145, .915], [.145, .94], [.122, .97], [.115, 1.0], [.115, 1.38], [.130, 1.395], [.135, 1.415], [.110, 1.43], [.105, 1.45]]);
  solid([[.105, 1.45], [.095, GIRDER - .21], [.108, GIRDER - .20], [.108, GIRDER - .185], [.097, GIRDER - .175], [.097, GIRDER - .12], [.120, GIRDER - .09], [.150, GIRDER - .05], [.158, GIRDER - .04], [.158, GIRDER], [0, GIRDER]]);
  for (let i = 0; i < 4; i++) g.at(place(0, 0, 0, i * Math.PI / 2), () => {
    const sunk = [[.012, 0], [.008, .007], [0, .004], [-.005, 0], [.012, 0]];
    picture(g, -.085, .26, .085, .74, .128, sunk); picture(g, -.075, 1.05, .075, 1.33, .115, sunk); picture(g, -.062, 1.55, .062, GIRDER - .29, .099, sunk);
  });
}

// Cane chair with a sprung back and arms in one sweep, dark cushions.
function cane(g) {
  const w = .60, d = .58, N = 26, half = N / 2, seat = .36;
  const plan = i => { const t = (i - half) / half, a = Math.min(1, Math.abs(t) / .62) * Math.PI / 2, k = Math.max(0, (Math.abs(t) - .62) / .38); return [-d / 2 + .20 - .20 * Math.cos(a) ** .8 + k * (d - .24), Math.sign(t) * w / 2 * Math.sin(a) ** .8]; };
  const P = range(0, N, N).map(plan), out = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const head = P.map((_, i) => { const t = Math.abs(i - half) / half; return .66 + .27 * Math.cos(Math.min(1, t * 1.25) * Math.PI / 2) ** 1.3 - .02 * Math.max(0, t - .8) * 5; });
  const lean = (i, z) => .10 * Math.max(0, z - seat) / .5 * Math.cos(Math.min(1, Math.abs(i - half) / half) * Math.PI / 2);
  const wrap = (o, z0, rows) => range(0, 1, rows).map(t => P.map((p, i) => { const z = mix(z0, head[i], t), q = o + lean(i, z); return [p[0] + out[i][0] * q, p[1] + out[i][1] * q, z]; }));
  g.mat('wicker');
  g.loft(wrap(.012, .20, 5), {flip: true}); g.loft(wrap(-.012, .30, 5));
  const line = (z, o = .014) => P.map((p, i) => [p[0] + out[i][0] * (o + lean(i, z)), p[1] + out[i][1] * (o + lean(i, z)), z]);
  g.tube(P.map((p, i) => { const q = lean(i, head[i]); return [p[0] + out[i][0] * q, p[1] + out[i][1] * q, head[i]]; }), .024, 8, {caps: true});
  for (const z of [.205, .315, .50]) g.tube(line(z), .009, 5);
  const front = [[P[0][0], P[0][1]], ...range(1, 5, 4).map(k => [d / 2 - .03 + .035 * Math.sin(k / 6 * Math.PI), mix(P[0][1], P[N][1], k / 6)]), [P[N][0], P[N][1]]];
  g.loft([.20, .325].map(z => front.map(p => [...p, z])));
  for (const z of [.205, .325]) g.tube(front.map(p => [...p, z]), .012, 6);
  // Legs bound in cane, with curved stays.
  for (const [x, y] of [[d / 2 - .035, -w / 2 + .015], [d / 2 - .035, w / 2 - .015], [-d / 2 + .09, -w / 2 + .10], [-d / 2 + .09, w / 2 - .10]]) {
    g.tube([[x, y, .60 * (x > 0 ? 1.08 : .5)], [x, y, .20], [x + Math.sign(x) * .012, y + Math.sign(y) * .012, 0]], .016, 7, {caps: true});
    g.tube(range(0, 1, 5).map(t => [x - Math.sign(x) * .11 * t, y - .0 * t, .10 + .095 * Math.sin(t * Math.PI / 2)]), .008, 5); g.tube(range(0, 1, 5).map(t => [x, y - Math.sign(y) * .11 * t, .10 + .095 * Math.sin(t * Math.PI / 2)]), .008, 5);
  }
  g.mat('receptionCushion');
  const ring = [...P.map((p, i) => [p[0] - out[i][0] * .03, p[1] - out[i][1] * .03]), ...front.slice(1, -1).reverse()], c = [.0, 0], at = (k, z) => ring.map(p => [mix(c[0], p[0], k), mix(c[1], p[1], k), z]);
  g.loft([at(.97, .325), at(1, .345), at(1, .405), at(.95, .432), at(.6, .448), at(.02, .452)], {closeU: true, flip: true});
  // Back pad.
  const pad = range(0, 1, 5).map(t => range(half - 6, half + 6, 12).map(i => { const z = mix(.46, head[Math.round(i)] - .07, t), j = Math.round(i), q = -.018 - .035 * Math.sin(t * Math.PI) ** .5 * Math.sin((i - half + 6) / 12 * Math.PI) ** .5 + lean(j, z); return [P[j][0] + out[j][0] * q, P[j][1] + out[j][1] * q, z]; }));
  g.loft(pad);
}

// Chesterfield in a flowered damask, on short carved feet.
function settee(g) {
  const w = 1.52, h = w / 2, b = {bevel: .03, step: .5};
  g.mat('receptionDamask');
  g.box([-.24, -h + .05, .13], [.27, h - .05, .33], {bevel: .02, step: .5});
  for (const y of [-1, 1]) g.box([-.16, y > 0 ? .006 : -h + .13, .33], [.30, y > 0 ? h - .13 : -.006, .47], b);
  // Rolled back and arms.
  const roll = [[.0, .30], [.045, .55], [.035, .68], [.075, .755], [.055, .83], [-.02, .855], [-.095, .82], [-.105, .74], [-.075, .66], [-.085, .30]];
  g.loft(range(-h + .10, h - .10, 6).map(y => roll.map(([x, z]) => [x - .20, y, z])), {flip: true});
  for (const e of [-1, 1]) {
    const arm = [[-.065, .13], [-.065, .50], [-.085, .56], [-.065, .635], [0, .665], [.075, .64], [.095, .57], [.065, .50], [.065, .13]];
    const rows = range(-.27, .29, 4).map(x => arm.map(([y, z]) => [x, e * (h - .085) + y, z]));
    g.loft(rows, {flip: true});
    for (const x of [-.27, .29]) { const f = x > 0 ? 1 : -1, c = g.vertex([x + f * .012, e * (h - .085), .56], [f, 0, 0], [0, .5]), v = arm.map(([y, z]) => g.vertex([x, e * (h - .085) + y, z], [f, 0, 0], [y, z])); for (let i = 1; i < v.length; i++) f > 0 ? g.tri(c, v[i], v[i - 1]) : g.tri(c, v[i - 1], v[i]); f > 0 ? g.tri(c, v[0], v.at(-1)) : g.tri(c, v.at(-1), v[0]); }
    g.loft([[-.30, .30], [-.30, .80]].map(([x, z]) => [[x + .015, e * (h - .10), z], [x + .13, e * (h - .10), z]]), {both: true});
  }
  g.mat('receptionCushion');
  g.at(place(-.04, .42, .56, .2, {tilt: -.35}), () => { const N = 14, r = (k, x) => range(0, N - 1, N - 1).map(i => { const a = i / N * TAU, q = k / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** .75; return [x, .20 * q * Math.cos(a), .19 * q * Math.sin(a)]; }); g.loft([r(.02, -.08), r(.6, -.065), r(1, 0), r(.6, .065), r(.02, .08)], {closeU: true}); });
  g.mat('mahogany');
  for (const x of [-.21, .25]) for (const y of [-h + .09, 0, h - .09]) g.at(place(x, y, 0), () => g.turn([[.018, 0], [.026, .015], [.016, .05], [.034, .10], [.030, .135]], 8));
}

function tea(g, laid) {
  const r = .30, z = .70;
  g.mat('china'); g.fill(circle(r - .012, 28).map(p => [p[0], p[1]]), ([x, y]) => [x, y, z], {step: .3});
  g.mat('mahoganyDark'); g.mould([[-.012, -.012], [.006, -.012], [.012, 0], [.006, .012], [-.010, .012], [-.012, -.012]], circle(r, 28, z), {closed: true});
  g.mat('wicker');
  g.loft([[r - .02, z - .15], [r - .015, z - .012]].map(([k, v]) => circle(k, 28, v)), {closeU: true}); g.loft([[r - .03, z - .15], [r - .025, z - .012]].map(([k, v]) => circle(k, 28, v)), {closeU: true, flip: true});
  g.tube([...circle(r - .02, 28, z - .15), circle(r - .02, 28, z - .15)[0]], .009, 5);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3; g.tube([[(r - .02) * Math.cos(a), (r - .02) * Math.sin(a), z - .02], [(r - .03) * Math.cos(a), (r - .03) * Math.sin(a), .3], [r * Math.cos(a), r * Math.sin(a), 0]], .014, 7, {caps: true}); }
  g.loft([[.02, .215], [r - .05, .215]].map(([k, v]) => circle(k, 20, v)), {closeU: true, both: true});
  if (!laid) return;
  g.at(place(-.03, .04, z + .003), () => {
    g.mat('silver'); g.turn([[.10, 0], [.155, .004], [.165, .016], [.158, .012], [.10, .006], [0, .005]], 22);
    g.mat('china');
    g.at(place(-.05, .02, .008), () => { g.turn([[.032, 0], [.05, .02], [.058, .05], [.045, .085], [.026, .098], [.028, .102], [.012, .116], [.006, .13], [0, .134]], 14); g.tube([[.05, 0, .04], [.085, 0, .07], [.10, 0, .10]], t => .012 - .006 * t, 7); g.tube(range(0, 1, 8).map(t => [-.048 - .036 * Math.sin(t * Math.PI), 0, .03 + .055 * t]), .005, 5); });
    for (const [x, y] of [[.07, .06], [.05, -.07]]) g.at(place(x, y, .006), () => { g.turn([[.02, 0], [.058, .008], [.06, .011], [.02, .006], [0, .005]], 14); g.turn([[.018, .008], [.034, .03], [.04, .052], [.037, .052], [.028, .028], [0, .018]], 12); });
  });
  g.mat('book'); g.at(place(.16, -.14, z + .002, .5), () => g.box([-.055, -.075, 0], [.055, .075, .012], {bevel: .002}));
}

// Kentia palm in a glazed pot.
function palm(g) {
  g.mat('china'); g.turn([[.10, 0], [.115, .015], [.10, .05], [.135, .17], [.150, .27], [.165, .30], [.165, .325], [.145, .325], [.14, .29]], 18);
  g.mat('terracotta'); g.at(place(0, 0, .29), () => g.turn([[.142, 0], [0, .012]], 14));
  for (let i = 0; i < 13; i++) {
    const a = i * 2.39996, up = .35 + .65 * ((i * .618) % 1), L = .62 + .30 * ((i * .37) % 1), n = 13;
    const at = t => { const r = L * (.10 * t + .85 * t * t * (1.1 - .35 * up)), z = .30 + (1.05 * up + .42) * Math.sin(t * (1.45 + .35 * (1 - up))) * .95; return [r * Math.cos(a), r * Math.sin(a), z]; };
    g.mat('leaf'); g.tube(range(0, 1, 9).map(at), t => .0075 * (1 - .75 * t), 5);
    for (let k = 3; k <= n; k++) for (const e of [-1, 1]) {
      const t = k / n, p = at(t), q = at(Math.min(1, t + .02)), v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], s = [-Math.sin(a) * e, Math.cos(a) * e, 0], l = Math.hypot(...v) || 1, len = .26 * Math.sin(Math.min(1, .28 + t * .85) * Math.PI) ** .7 + .05;
      const dir = u => [s[0] * .8 * u + v[0] / l * .62 * u, s[1] * .8 * u + v[1] / l * .62 * u, v[2] / l * .4 * u - .55 * u * u];
      g.loft([0, .35, .7, 1].map(u => { const c = dir(u * len / .26).map((x, j) => p[j] + x * .26), h = .013 * Math.sin((u * .86 + .14) * Math.PI); return [[c[0] - v[0] / l * h, c[1] - v[1] / l * h, c[2] - v[2] / l * h], [c[0] + v[0] / l * h, c[1] + v[1] / l * h, c[2] + v[2] / l * h]]; }), {both: true});
    }
  }
}

// Grand piano. Keys to -x, tail to +x; 1.45 wide and 1.9 long at most.
export function piano(g) {
  const w = .72, out = [[-.62, -w], [.55, -w], [.80, -w + .10], [.92, -w + .33], [.86, -w + .60], [.62, -w + .82], [.34, -w + 1.0], [.12, -w + 1.18], [-.06, w - .06], [-.20, w], [-.62, w]];
  const curve = []; for (let i = 0; i < out.length; i++) { const p = out[i], q = out[(i + 1) % out.length]; curve.push(p); if (i > 0 && i < 9) curve.push([(p[0] + q[0]) / 2 * 1.01, (p[1] + q[1]) / 2 * 1.005]); }
  g.mat('mahoganyDark');
  g.loft([.62, .93].map(z => curve.map(p => [...p, z])), {closeU: true, creaseCol: [0, 1, curve.length - 1, curve.length - 2]});
  g.fill(curve, ([x, y]) => [x, y, .62], {step: .4, flip: true});
  g.mould([[-.02, 0], [.012, 0], [.020, .010], [.012, .022], [-.02, .022], [-.02, 0]], curve.map(p => [...p, .93]), {closed: true});
  g.fill(curve, ([x, y]) => [x, y, .952], {step: .3});
  // Keyboard on its bed, cheeks and fall.
  g.box([-.86, -w, .60], [-.62, w, .68], {bevel: .008}); for (const e of [-1, 1]) g.box([-.86, e > 0 ? w - .08 : -w, .68], [-.60, e > 0 ? w : -w + .08, .80], {bevel: .015});
  g.mat('china'); g.box([-.845, -w + .085, .68], [-.70, w - .085, .705], {bevel: .003});
  g.mat('dark'); for (let i = 0; i < 51; i++) if (![2, 6].includes(i % 7)) g.box([-.795, -w + .115 + i * .0243, .705], [-.70, -w + .127 + i * .0243, .716], {step: 1});
  g.mat('mahoganyDark'); g.box([-.70, -w + .08, .70], [-.67, w - .08, .84], {bevel: .008});
  g.box([-.50, -.34, .95], [-.485, .34, 1.13], {bevel: .006}); g.mat('linen'); g.at(place(-.515, 0, .96, 0, {tilt: .12}), () => g.box([0, -.20, 0], [.006, .20, .14]));
  g.mat('mahoganyDark');
  for (const [x, y] of [[-.68, -w + .10], [-.68, w - .10], [.62, -w + .28]]) g.at(place(x, y, 0), () => { g.turn([[.025, .03], [.04, .06], [.03, .12], [.055, .36], [.035, .50], [.06, .54], [.055, .62]], 12); g.mat('brass'); g.turn([[0, 0], [.02, .005], [.02, .03], [.03, .04]], 8); g.mat('mahoganyDark'); });
  g.box([-.52, -.10, .05], [-.46, .10, .10], {bevel: .01}); for (const y of [-.07, .07]) g.tube([[-.49, y, .08], [-.49, y * .8, .62]], .012, 6);
  g.mat('brass'); for (const y of [-.05, .05]) g.box([-.60, y - .012, .06], [-.50, y + .012, .072], {bevel: .003});
  g.at(place(-1.22, 0, 0), () => { g.mat('mahoganyDark'); g.turn([[.13, .02], [.10, .06], [.03, .10], [.035, .30], [.05, .42]], 12); g.mat('receptionCushion'); g.turn([[.05, .42], [.17, .43], [.18, .46], [.16, .49], [0, .50]], 18); });
}
