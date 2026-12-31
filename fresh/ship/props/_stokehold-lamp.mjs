// What the two lamps of the boiler rooms have in common: jar, guard and collar
// of the guarded lamp of the passages (passage-wall-lamp.mjs, measured on H1528)
// under an iron cap that is screwed on half-inch gas barrel, and the round cast
// box the barrel comes out of. Evidence and sizes: crew/props/stokehold-lamps.md.
//
// Millimetres here. z = 0 of the lamp itself is the foot of the collar.
import {place} from '../core.mjs';
import {JAR, CAGE, COLLAR} from './passage-wall-lamp.mjs';

const TAU = Math.PI * 2;
export const mm = a => typeof a === 'number' ? a / 1000 : a.map(mm);
export const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
export const IRON = 'store/white-sooted', DUST = 'store/coal-dust', GLASS = 'store/glass-blown', LIT = 'store/lamp-filament', DISH = 'store/enamelled-iron';

export const PIPE = 10.7;                                         // half-inch gas barrel, .84 in outside
export const BOX = {r: 47.5, deep: 46, boss: 78};                  // cast box; boss: how far out the conduit is taken in
export const CAP = 52;                                            // foot of the collar to the top of its socket
export const WIRE_AT = 62;                                        // middle of the glowing wire below the foot of the collar
const DISH_OF = {r: 152, deep: 30};

export const SIDES = {
  near: {body: 40, jar: 36, arc: 8, wire: 8, bend: 9, ring: 40, pipe: 16, bulb: 24, elbow: 8, thread: 5, small: true, close: true},
  plain: {body: 18, jar: 16, arc: 4, wire: 4, bend: 4, ring: 18, pipe: 8, bulb: 10, elbow: 4, thread: 3, small: true},
  far: {body: 8, jar: 8, arc: 2, wire: 3, bend: 2, ring: 8, pipe: 5, bulb: 6, elbow: 2, thread: 0},
};
export const FORMS = {near: {with: {form: 'near'}, at: 1.2}, far: {with: {form: 'far'}, at: 8}};
export const PHOTOS = [
  {file: 'found/stokehold-lamps/58-AquitaniaStokeholdUnderCoalBurningConditions.jpg', crop: [560, 0, 840, 210], note: 'Aquitania, fired by coal: lamp on a stem from a round box', light: 'lamp'},
  {file: 'found/stokehold-lamps/59-AquitaniaStokeholdAsAnOilBurner.jpg', crop: [250, 40, 440, 200], note: 'Aquitania, later: jars in four bars, two of them on long stems', light: 'lamp'},
  {file: 'found/passage-wall-lamp/olympic-h1528-commons-4865.jpg', crop: [3780, 60, 4200, 420], note: 'Olympic 1911: the jar and guard', light: 'lamp'},
  {file: 'found/passage-wall-lamp/johnson-1911-p52-fig27-watertight-fittings.jpg', crop: [180, 780, 1300, 1700], note: 'Ship’s fittings of 1911', light: 'day'}];

export const at = (g, x, y, z, draw) => g.at(place(mm(x), mm(y), mm(z)), draw);
// Turned about x, from the wall outward.
export const outward = (g, draw) => g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [0, 0, 0]}, draw);
const spin = (g, line, k) => g.turn(mm(line), k);
// The same for a low cone, its stuff laid on it from above and not wound round.
const flat = (g, line, k) => { const rows = mm(line).map(([r, z]) => range(0, TAU, k).slice(0, -1).map(t => [r * Math.cos(t), r * Math.sin(t), z])); g.loft(rows, {closeU: true, uv: (i, j) => rows[i][j % k].slice(0, 2)}); };

// The cast box, its back on z = 0, its lid at z = deep, with two lugs along y
// and a boss along `way` (degrees in its own plane) for the conduit.
export function box(g, n, way) {
  const {r, deep, boss} = BOX, a = way / 360 * TAU; g.mat(IRON);
  spin(g, n.small ? [[r + 1, 0], [r, 4], [r, deep - 11], [r + 2.5, deep - 10], [r + 2.5, deep - 3], [r, deep], [16, deep], [15, deep + 7], [PIPE, deep + 8]] : [[r + 1, 0], [r + 1, deep], [PIPE, deep + 4]], n.body);
  g.tube([[(r - 6) * Math.cos(a), (r - 6) * Math.sin(a), 22], [boss * Math.cos(a), boss * Math.sin(a), 22]].map(mm), mm(15), n.pipe, {caps: true});
  if (!n.small) return;
  for (const s of [-1, 1]) {
    // A lug with its bolt.
    const e = [[-13, r - 6], [-13, r + 11], [-8, r + 18], [8, r + 18], [13, r + 11], [13, r - 6]].map(([x, y]) => [x, y * s]), o = s > 0 ? [...e].reverse() : e;
    g.loft([0, 8].map(z => o.map(([x, y]) => mm([x, y, z]))), {closeU: false});
    for (let i = 1; i < 5; i++) g.tri(...[o[0], o[i], o[i + 1]].map(([x, y]) => g.vertex(mm([x, y, 8]), [0, 0, 1], mm([x, y]))));
    at(g, 0, s * (r + 9), 8, () => spin(g, [[7.5, 0], [7.5, 5], [6, 6.2], [.2, 6.2]], n.close ? 6 : 5));
    // The screws of the lid.
    if (n.close) at(g, s * 33, 0, deep, () => { g.turn(mm([[5, 0], [4.4, 1.6], [.2, 2.4]]), 12); });
  }
}

// Dust on the upper side of a level pipe from x0 to x1, and on the upper rim of
// a box on a wall.
export function dusty(g, n, r, x0, x1, wide = 48) {
  g.mat(DUST); const k = n.close ? 8 : 4, rows = [x0, x1].map(x => range(-wide, wide, k).map(q => { const t = q / 360 * TAU, h = r + 1.1 * Math.cos(q / wide * Math.PI / 2) + .15; return mm([x, h * Math.sin(t), h * Math.cos(t)]); }));
  g.loft(rows, {flip: false});
}

// Cap, collar, guard, jar and bulb. `top` is where the barrel enters the socket.
export function lamp(g, n, {bulb: kind, dish = false}) {
  const {r, high} = COLLAR; g.mat(IRON);
  if (dish) return open(g, n, kind);
  // Socket and collar in iron; the slope between them lies under coal dust.
  spin(g, n.small ? [[r - 2, high], [16, high + 12], [15.5, high + 13], [15.5, CAP - 2], [14, CAP], [PIPE, CAP]] : [[r - 2, high], [15.5, high + 12], [15.5, CAP]], n.body);
  spin(g, n.small ? [[JAR.r - 2, 3], [JAR.r + .6, 0], [r - 1.5, 0], [r, 1.5], [r, high - 1.5], [r - 1.5, high], [r - 6, high]] : [[JAR.r - 4, .5], [r, 0], [r, high], [r - 6, high]], n.body);
  g.mat(DUST); flat(g, n.small ? [[r - 3, high + .4], [r - 6, high + 2.6], [17, high + 13]] : [[r - 3, high + .6], [16, high + 13]], n.body);
  if (n.small) { g.mat(IRON); spin(g, [[13, 9], [JAR.r - 2, 9]], n.jar); holder(g, n); }
  guard(g, n); bulb(g, n, kind, 1);
  g.mat(GLASS); const well = (R, deep, round) => [...range(0, 1, n.arc).map(v => { const t = v * TAU / 4; return [Math.max(.2, R * Math.sin(t)), -deep + round * (1 - Math.cos(t))]; }), [R, -deep * .42], [R, 3]];
  g.turn(mm(well(JAR.r, JAR.deep, JAR.round)), n.jar);
  if (n.small) g.turn(mm(well(JAR.r - JAR.wall, JAR.deep - JAR.wall * 1.4, JAR.round - JAR.wall * .4)).reverse(), n.jar);
}
function holder(g, n) { spin(g, [[11.2, -4], [14.2, -4], [14.6, -2.5], [14.6, 9]], n.close ? 20 : 10); }

// Two bars bent to a U, one passing under the other, and a ring outside them.
function guard(g, n) {
  const {r, wire, deep, round, ring, ringAt} = CAGE; g.mat(IRON);
  for (const [a, low] of [[TAU / 4, 0], [0, wire * .9]]) {
    const arc = range(-1, 1, n.bend * 2).map(v => { const t = v * TAU / 4; return [r * Math.sin(t), -(deep + low - round) - round * Math.cos(t)]; });
    g.tube([[-r, 2], ...arc, [r, 2]].map(([u, z]) => mm([u * Math.cos(a), u * Math.sin(a), z])), mm(wire / 2), n.wire);
  }
  const rows = range(0, TAU, n.ring).map(t => Array.from({length: n.wire}, (_, j) => { const q = j / n.wire * TAU, b = ring + wire / 2 * Math.cos(q); return mm([b * Math.cos(t), b * Math.sin(t), -ringAt + wire / 2 * Math.sin(q)]); }));
  g.loft(rows, {closeU: true, flip: true});
}

// A bare bulb under a flat enamelled dish, as over the middle of the alley.
function open(g, n, kind) {
  const {r, deep} = DISH_OF, k = n.close ? 48 : n.small ? 24 : 12;
  spin(g, n.small ? [[17, 0], [18, 20], [15.5, 24], [15.5, CAP - 2], [PIPE, CAP]] : [[17, 0], [15.5, CAP]], n.body);
  const under = n.small ? [[r, 0], [r - 4, 1], [104, 12], [60, 21], [17, deep - 5]] : [[r, 0], [60, 21], [17, deep - 5]];
  g.mat(DISH); flat(g, under.map(([a, z]) => [a, z - 4]).reverse(), k);
  g.turn(mm([[r, -4], [r + 2, -2.5], [r + 1, -.5]]), k);
  g.mat(DUST); flat(g, under.map(([a, z], i) => [i ? a : a + 1, z - .5]), k);
  g.mat(IRON); if (n.small) holder(g, n);
  bulb(g, n, kind, 1.5);
}

// A clear bulb and the wire in it, `s` times the common size. Tantalum: one
// long wire laced between hooks on a glass rod; carbon: one loop. The wire is
// drawn as thick as it looks when it glows.
function bulb(g, n, kind, s) {
  const mid = WIRE_AT * s, S = v => v * s; g.mat(LIT);
  if (!n.small) { g.turn(mm([[.2, -mid - S(16)], [S(15), -mid - S(11)], [S(15), -mid + S(11)], [.2, -mid + S(16)]]), n.bulb); return; }
  const w = n.close ? .6 : 1.1;
  if (kind === 'carbon') {
    const k = n.close ? 40 : 20;
    g.tube(range(0, 1, k).map(v => { const q = v * 2 - 1, e = (Math.abs(q) - .4) / .6, t = Math.min(1, Math.max(0, (v - .3) / .4)) * TAU; return v < .3 || v > .7 ? mm([Math.sign(q) * S(8 - 4 * e), Math.sign(q) * 1.2, -mid + S(-2 + 46 * e)]) : mm([S(-8 * Math.cos(t)), -1.2 + 2.4 * t / TAU, -mid - S(2 + 8 * Math.sin(t))]); }), mm(w), n.thread);
  } else {
    const H = S(14), R = S(15), down = 12, hook = (i, z) => { const t = i / down * TAU; return [R * Math.cos(t), R * Math.sin(t), z]; }, line = [];
    for (let i = 0; i < down; i++) { line.push(hook(i, -mid - H)); if (i < down - 1) line.push(hook(i + .55, -mid + H)); }
    for (let i = 1; i < line.length; i++) g.tube(mm([line[i - 1], line[i]]), mm(w), n.thread);
    if (n.close) {
      g.mat('store/steel-turned');
      for (const [m, z, up] of [[down - 1, -mid + H, -1], [down, -mid - H, 1]]) for (let i = 0; i < m; i++) { const [x, y] = hook(i + (up < 0 ? .55 : 0), z); g.tube(mm([[x * .12, y * .12, z + up * 5], [x * .5, y * .5, z + up * 3.5], [x, y, z]]), mm(.3), 3); }
      g.mat(GLASS); g.tube(mm([[0, 0, -4], [0, 0, -mid - H + 3]]), mm(1.6), 6);
    }
  }
  g.mat(GLASS); const tip = -mid - S(30);
  const glass = [[.2, tip - 5], [1.6, tip - 1.5], [S(6), tip + S(.4)], [S(13.5), tip + S(3.4)], [S(20.5), tip + S(8.8)], [S(25.4), tip + S(17)], [S(27.5), tip + S(29)], [S(25.5), tip + S(43)], [S(19), tip + S(62)], [Math.min(13, S(13)), tip + S(80)], [11, -4]];
  g.turn(mm(n.close ? glass : glass.filter((_, i) => i !== 1 && i !== 2 && i !== 4)), n.bulb, {crease: 60});
}
