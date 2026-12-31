// The inside of the open navigating bridge: front wall, end screens, boarded ceiling with its beams,
// two pillars and a folding table. Called by trades/bridge-gear.mjs.
//
// Olympic, "Navigation Bridge" (cBridge.jpg), measured with the camera fitted to it (out/bridge-gear/ray3.py):
//   dark frames .07 broad round the windows; a white rail 1.08 to .98 over the floor; under it in every bay
//   a dark sunk panel, .98 to .13, with a pale round disc .20 across in the middle, .55 up. What the discs
//   are is not known. White posts between the bays, two of them stouter, each with a beam running aft from it.
//   A black pillar, .08 thick, 2.4 abaft the telegraphs and 1.2 from the middle; only one is in the picture.
// Olympic, H1633, March 1912: the starboard screen from inside. Upright painted boards .12 broad, dark window
//   frame, dark table folded down; ceiling of narrow boards fore and aft over beams that run athwart.
// Ours: Titanic's windows, nine at .90, so posts and beams follow those. Inferred: that a second pillar stands
// to starboard, the depth of the beams, and that they lie at the frames of the ship.
import {place} from '../core.mjs';
import {plank as box} from '../props/_lower.mjs';
import {mitred} from '../fittings.mjs';
import {roomOf, deckZ} from '../plan.mjs';
import {FORE_OUT, ROOF, z} from './places.mjs';

export const INNER = 202 - .04, HALF = 4.08 - .04, SCREEN = 200; // faces inside: front.mjs, plates .04 thick; the screens end at x 200
export const BEAMS = [77, 78, 79].map(n => 198.43 + (n - 76) * .9144), GIRDERS = [1.35, -1.35], DEEP = .115, GIRDER = .155, SKIN = .012;
export const PILLAR = 199.2, TABLE = {x: 200.10, long: 1.16, high: .90, drop: .66};
const WHITE = 'store/enamel-white', DARK = 'store/teak-dark', WOOD = 'store/mahogany', BLACK = 'store/black-paint';

// From p to q with the room to the left: x along, y into the room, z up from the floor.
const along = (g, p, q, draw) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; g.at({X: [...e, (deckZ('boat', q[0]) - deckZ('boat', p[0])) / l], Y: [-e[1], e[0], 0], Z: [0, 0, 1], o: [...p, z(p[0])], flip: false}, () => draw(l)); };
// A frame round an opening, mitred, `w` broad, `t` proud of the wall.
const frame = (g, o, w, t) => { g.mat(DARK); mitred(g, o.a, o.lo, o.b, o.hi, w, 0, t, {b: .004}); };

export function front(g) {
  const w = roomOf('navigation-bridge').walls.find(w => w.p[0] === 202 && w.q[0] === 202), off = 4.08 - HALF, ops = w.openings.map(o => ({a: o.a - off, b: o.b - off, lo: o.lo, hi: o.hi}));
  along(g, [INNER, -HALF], [INNER, HALF], l => {
    // Measured in cBridge.jpg with the camera of the telegraphs: outer edge of the dark frames .71 broad, from 1.15 to 2.01;
    // white below them to 1.05; discs at .62. So the frame lies in the opening (.74 broad, head at 2.00, on Titanic) and not round it.
    const F = .07, sill = 1.15, rail = 1.05, foot = .13, P = .022;
    for (const o of ops) frame(g, {a: o.a + F, b: o.b - F, lo: sill + F, hi: o.hi + .01 - F}, F, .026);
    g.mat(WHITE); box(g, 0, 0, rail, l, P + .006, sill, .003); box(g, 0, 0, 0, l, P + .006, foot, .003);
    // Posts from foot to ceiling, each to the edges of the frames beside it; those under a beam stand out.
    for (const o of ops) box(g, o.a, 0, o.hi + .01, o.b, P, ROOF - SKIN, .003); // over the windows
    const edges = [0, ...ops.flatMap(o => [o.a, o.b]), l];
    for (let i = 0; i < edges.length; i += 2) { const a = edges[i], b = edges[i + 1], y = (a + b) / 2 - HALF, stout = GIRDERS.some(v => Math.abs(v - y) < .06); if (b - a < .005) continue;
      for (const [z0, z1] of [[foot, rail], [sill, ROOF - SKIN]]) box(g, a, 0, z0, b, P, z1, .003);
      if (stout) box(g, (a + b) / 2 - .045, P, foot, (a + b) / 2 + .045, P + .035, ROOF - SKIN - GIRDER, .004); }
    for (const o of ops) {
      const m = (o.a + o.b) / 2, a = o.a, b = o.b; g.mat(DARK); g.box([a, 0, foot], [b, .004, rail], {step: 2, skip: '-y-x+x-z+z'});
      g.mat('store/ivory-paint'); g.at({X: [0, 0, 1], Y: [1, 0, 0], Z: [0, 1, 0], o: [m, .004, .62], flip: false}, () => g.turn([[.100, 0], [.100, .004], [.096, .006], [0, .006]], 28));
    }
  });
}

// The two end screens. `lining` is that of the wheelhouse, here painted.
export function screens(g, lining) {
  for (const s of [-1, 1]) {
    const w = roomOf('navigation-bridge').walls.find(w => w.p[1] === w.q[1] && Math.sign(w.p[1]) === s), o = w.openings[0], x = [o.a, o.b].map(v => s < 0 ? w.p[0] + v : w.p[0] - v).sort((a, b) => a - b);
    const p = s < 0 ? [SCREEN, -HALF] : [INNER, HALF], q = s < 0 ? [INNER, -HALF] : [SCREEN, HALF], a = s < 0 ? x[0] - SCREEN : INNER - x[1], hole = {a, b: a + x[1] - x[0], lo: o.lo, hi: o.hi};
    along(g, p, q, l => { lining(g, l, ROOF - SKIN, [hole], {mat: WHITE, trim: WHITE}); frame(g, hole, .05, .030); });
  }
}

// Boards fore and aft, a V between them, seen from below; then the beams.
export function ceiling(g) {
  const n = Math.round(2 * HALF / .12), w = 2 * HALF / n, top = x => z(x) + ROOF - .002, V = .005; g.mat(WHITE);
  for (let i = 0; i < n; i++) {
    const a = -HALF + i * w, b = a + w, X = [FORE_OUT, FORE_OUT + .06, ...BEAMS.flatMap((x, k) => [((k ? BEAMS[k - 1] : FORE_OUT) + x) / 2, x - .07, x + .07]), (BEAMS.at(-1) + INNER) / 2, INNER - .06, INNER];
    // Light is kept at the vertices: with those of the ends alone, which stand in the walls, the boards were black.
    g.loft([[a, 0], [a + V, SKIN - .002], [b - V, SKIN - .002], [b, 0]].map(([y, d]) => X.map(x => [x, y, top(x) - d])), {creaseRow: [1, 2], flip: true, uv: (r, c) => [i * .31 + [0, .1, .9, 1][r] * w, X[c] - X[0]]});
  }
  const under = x => z(x) + ROOF - SKIN;
  // They end 3 mm under the boards: let in, the light at their upper corners was that of the inside of the wood, and a black line ran along each.
  // Without a top: its face, dark too, showed as a hairline.
  for (const x of BEAMS) g.box([x - .05, -HALF, under(x) - DEEP], [x + .05, HALF, under(x - .05) - .001], {step: .3, skip: '+z-y+y'});
  for (const y of GIRDERS) g.at({X: [1, 0, (z(INNER) - z(FORE_OUT)) / (INNER - FORE_OUT)], Y: [0, 1, 0], Z: [0, 0, 1], o: [FORE_OUT, y, under(FORE_OUT)], flip: false}, () => g.box([0, -.055, -GIRDER], [INNER - FORE_OUT, .055, -.001], {step: .3, skip: '+z-x+x'}));
}

export function pillars(g, far = false) {
  for (const y of GIRDERS) { const h = ROOF - SKIN - GIRDER; g.at(place(PILLAR, y, z(PILLAR)), () => { g.mat(BLACK); g.turn([[.040, .016], [.040, h - .016]], far ? 10 : 24); for (const v of [0, h - .018]) { g.box([-.085, -.085, v], [.085, .085, v + .018], {bevel: .004}); } for (const a of [-1, 1]) for (const b of [-1, 1]) g.at(place(a * .062, b * .062, .018), () => g.turn([[.013, 0], [.013, .009], [.010, .011], [0, .011]], 6)); }); }
}

// Folded down at the starboard screen, as in H1633: a leaf on hinges under a fixed ledge, and its two legs.
export function table(g) {
  const {x, long, high, drop} = TABLE; g.at(place(x, -HALF + .028, z(x + long / 2)), () => {
    g.mat(WOOD); g.box([0, -.012, high - .03], [long, .10, high], {bevel: .008}); g.box([.004, .068, high - .035 - drop], [long - .004, .096, high - .036], {bevel: .008});
    for (const u of [.16, long - .20]) g.box([u, .030, 0], [u + .04, .062, high - .034], {bevel: .004});
    g.mat('store/brass-dull'); for (const u of [.10, long / 2, long - .10]) g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [u - .03, .098, high - .033], flip: false}, () => g.turn([[0, 0], [.006, 0], [.006, .06], [0, .06]], 10));
  });
}
