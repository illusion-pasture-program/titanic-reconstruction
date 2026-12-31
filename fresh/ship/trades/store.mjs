// The swatches of the store: every material on the same board, ball and
// moulding, in two rooms. One has a window and the lamps of the ship, the other
// plain white lamps. Never part of the ship: see ../../store.mjs, which builds it.
import {place, add, mul} from '../core.mjs';
import {MATERIALS, CLASS, PREFIX} from '../palette/store.mjs';

export const CELL = .19, COLUMNS = 6, RACK = 1.36, DEEP = 3.2;
// What stands together. Neighbours of one kind must agree.
export const RACKS = {wood: ['wood'], metal: ['metal'], white: ['paint', 'fired', 'stone'], cloth: ['leather', 'cloth'], rest: ['cane', 'paper', 'rubber', 'floor', 'dust', 'glass']};
const shown = Object.keys(CLASS).filter(n => CLASS[n] !== 'light' && MATERIALS[PREFIX + n].kind !== 'glass');
export const LIST = Object.fromEntries(Object.entries(RACKS).map(([r, c]) => [r, c.flatMap(k => shown.filter(n => CLASS[n] === k))]));
// The same wall shows one stuff at each wear, 0 to 5.
LIST.wear = ['oak', 'brass-polished', 'gloss-white', 'steel-worn', 'leather-brown', 'linen-white'].flatMap(n => [0, 1, 2, 3, 4, 5].map(w => `${n}~${w}`));

const names = Object.keys(LIST), wide = names.length * RACK, HEIGHT = 2.75, middle = i => wide / 2 - (i + .5) * RACK;
const rowsOf = r => Math.ceil(LIST[r].length / COLUMNS);
// Middle of a cell on the wall: y to the right of whoever looks at it, z up.
export const cellAt = (r, n) => [middle(names.indexOf(r)) - ((COLUMNS - 1) / 2 - n % COLUMNS) * CELL, 2.08 - (Math.floor(n / COLUMNS) + .5) * CELL + (6 - rowsOf(r)) * -CELL / 2];
export const EYE = 2.2, SPAN = COLUMNS * CELL + .06; // the eye stands so far off, and its picture is so wide at the face of the boards

const frames = {lamps: place(138.7, -3.5, 22.473, Math.PI / 2), white: place(138.7, -9, 22.473, Math.PI / 2)};
const world = (f, p) => add(f.o, add(mul(f.X, p[0]), add(mul(f.Y, p[1]), mul(f.Z, p[2]))));
export const views = {}, probes = {};
for (const [room, f] of Object.entries(frames)) {
  for (const r of names) for (const [light, day, lamp] of room === 'lamps' ? [['lamp', 0, 1], ['day', 1, 0]] : [['white', 0, 1]]) {
    const y = middle(names.indexOf(r)), z = 2.08 - 3 * CELL;
    views[`${r}-${light}`] = {name: `${r}, ${light}`, group: 'Store', eye: world(f, [.02 + EYE, y, z]), target: world(f, [.02, y, z]), fov: 2 * Math.atan(SPAN / 2 / EYE) * 180 / Math.PI, day, lamp};
  }
  // One swatch at .35 m, to judge the figure.
  if (room === 'lamps') for (const r of names) LIST[r].forEach((n, i) => { const [y, z] = cellAt(r, i); views['near-' + n.replace('~', '-')] = {name: n, group: 'Store, near', eye: world(f, [.37, y + .06, z + .02]), target: world(f, [.02, y, z]), fov: 32, day: 0, lamp: 1, exposure: .65}; }); // the exposure of the racks, so that near pictures can be compared
  const a = world(f, [0, wide / 2, 0]), b = world(f, [DEEP, -wide / 2, HEIGHT]);
  probes['store-' + room] = {lo: a.map((v, i) => Math.min(v, b[i]) - .06), hi: a.map((v, i) => Math.max(v, b[i]) + .06), probe: world(f, [1.6, 0, 1.5])};
}

function swatch(g, name) {
  g.mat(PREFIX + name);
  const w = .172, h = .172;
  g.box([.004, -w / 2, -h / 2], [.020, w / 2, h / 2], {bevel: .0025, grain: 2, step: .06});
  // An ogee between two fillets, across the head.
  const ogee = Array.from({length: 11}, (_, i) => { const t = i / 10; return [.004 + .011 * (1 - Math.cos(Math.PI * t)) / 2 * 1.2, .030 - .022 * t]; });
  g.mould([[0, .034], [.004, .034], [.004, .030], ...ogee.slice(1), [.019, .008], [.019, .003], [.0165, 0], [0, 0]].reverse(), [[.020, w / 2, .045], [.020, -w / 2, .045]].reverse(), {up: [0, 0, 1], step: .05});
  const R = .034, n = 18;
  g.at(place(.020 + R + .002, 0, -.036), () => g.turn(Array.from({length: n + 1}, (_, i) => { const a = -Math.PI / 2 + i / n * Math.PI; return [Math.max(1e-5, R * Math.cos(a)), R * Math.sin(a)]; }), 32));
}

// The room: neutral grey, wall at x = 0, `W` wide and `d` deep. With `sky` it has
// a long skylight before the wall and lamps of the ship, else white lamps.
// Also used by ../../crew/lineup.mjs.
export function shell(g, {W, d = DEEP, h = HEIGHT, sky, lamps, power = 4}) {
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], N = v => mul(v, -1), y = W / 2, e = .1;
  const face = (o, du, dv, lu, lv, holes = []) => g.fill([[0, 0], [lu, 0], [lu, lv], [0, lv]], ([a, b]) => add(o, add(mul(du, a), mul(dv, b))), {holes, step: .3});
  // Light from above, and no window for the boards to mirror straight into the eye.
  const pane = sky ? [[.4, 1.1, W - .4, d - .3]] : [];
  g.mat('store/wall'); face([0, -y, 0], Y, Z, W, h); face([d, y, 0], N(Y), Z, W, h); face([0, y, 0], X, Z, d, h); face([d, -y, 0], N(X), Z, d, h); face([0, -y, h], Y, X, W, d, pane);
  g.mat('store/ground'); face([0, -y, 0], X, Y, d, W);
  g.mat('dark'); for (const q of [[[-e, -y - e, -e], Y, Z, W + 2 * e, h + 2 * e], [[-e, y + e, -e], X, Z, d + 2 * e, h + 2 * e], [[d + e, -y - e, -e], N(X), Z, d + 2 * e, h + 2 * e], [[-e, -y - e, -e], X, Y, d + 2 * e, W + 2 * e], [[d + e, -y - e, -e], Y, Z, W + 2 * e, h + 2 * e]]) face(...q);
  face([-e, -y - e, h + e], X, Y, d + 2 * e, W + 2 * e, pane.map(([a, b, c, t]) => [b + e, a + e, t + e, c + e]));
  for (const [a, b, c, t] of pane) { g.mat('store/wall'); for (const x of [b, t]) g.quad([x, a - y, h], [0, c - a, 0], [0, 0, e], {back: true}); for (const q of [a - y, c - y]) g.quad([b, q, h], [t - b, 0, 0], [0, 0, e], {back: true}); }
  for (const p of lamps) {
    g.mat('bulkhead'); g.at(place(...p), () => g.turn([[.001, -.035], [.025, -.025], [.035, 0], [.025, .025], [.001, .035]], 12));
    g.lamp(p, sky ? [1, .72, .42] : [.78, .78, .78], power, .05);
  }
}

export default function store(s) {
  const base = {evidence: 'crew/props/STORE.md: the swatches, not a place in the ship', status: 'inferred', region: 'store'};
  s.part({id: 'store', name: 'Swatches of the store', parent: 'ship', material: 'room', ...base});
  for (const [room, f] of Object.entries(frames)) {
    s.part({id: `store/${room}`, name: 'Room of the swatches', parent: 'store', material: 'store/wall', ...base}, g => g.at(f, () => shell(g, {W: wide, sky: room === 'lamps', lamps: names.map((_, i) => [1.25, middle(i) + .42, HEIGHT - .22])})));
    for (const r of names) s.part({id: `store/${room}/${r}`, name: `Swatches: ${r}`, parent: `store/${room}`, material: 'store/wall', ...base}, g => g.at(f, () => {
      LIST[r].forEach((n, i) => { const [y, z] = cellAt(r, i); g.at(place(0, y, z), () => swatch(g, n)); });
    }));
  }
}
