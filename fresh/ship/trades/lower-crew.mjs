// A room of the crew for six men. The quartermasters' room is the one that
// Olympic's sale list gives complete. No picture of a crew room of either ship
// is known: berths after iron tube berths by the same builders, the rest drawn
// from the words and sizes of the list.
//
// The pattern reads the berths from the plan and is told where the rest goes.
import {place, sub} from '../core.mjs';
import {itemsIn, deckOn} from '../plan.mjs';
import {CREW, TUBES, guess, range, both, box, surface, pillow, slab, rim, turned, knob, handed, picture, shape, walls, floor, steelwork, lights, beamsOf, crossing} from './lower-kit.mjs';

const LONG = 1.905, WIDE = .62;
const LIVED = guess('The men who lived here; no picture or list names their things'), GUARD = {evidence: 'Harland & Wolff H1528 (Olympic): round block, jar glass, upright cage on the beam of a machinery space', status: 'sister', ship: 'Olympic', note: 'That a sleeping room had this form is inferred; the sale list speaks only of ceiling lights.'};

// Two berths of tube, about their middle, heads at -x.
function bunks(g) {
  g.step = 9; const L = LONG / 2, W = WIDE / 2, r = .0165, H = 1.58;
  for (const x of [-L + r, L - r]) for (const y of [-W + r, W - r]) { g.mat('galvanised'); g.tube([[x, y, .006], [x, y, H]], r, 8); g.at(place(x, y, 0), () => { g.turn([[.036, 0], [.036, .006], [.021, .014], [.018, .03]], 10); g.turn([[.012, H - .004], [.022, H + .002], [.022, H + .008], [.014, H + .013], [.023, H + .026], [.018, H + .044], [.0005, H + .05]], 9); for (const z of [.42, 1.18]) g.turn([[.017, z - .035], [.024, z - .028], [.024, z + .028], [.017, z + .035]], 8); }); }
  for (const [z, up] of [[.42, 0], [1.18, 1]]) {
    g.mat('galvanised');
    // Angle irons at the sides, rails at head and foot with two flat bars.
    both(k => { const y = k * (W - r); g.box([-L + r, y - .003, z - .022], [L - r, y + .003, z + .022], {bevel: 0}); g.box([-L + r, k > 0 ? y - .035 : y, z - .022], [L - r, k > 0 ? y : y + .035, z - .017], {bevel: 0}); });
    for (const x of [-L + r, L - r]) { g.tube([[x, -W + r, z + .26], [x, W - r, z + .26]], .011, 7); g.tube([[x, -W + r, z], [x, W - r, z]], .011, 7); for (const y of [-.1, .1]) g.box([x - .002, y - .012, z], [x + .002, y + .012, z + .26], {bevel: 0}); }
    // Lee rail in front, bowed down where a man climbs in.
    for (const k of up ? [-1, 1] : []) g.tube([[-L + r, k * (W - r), z + .26], [-.30, k * (W - r), z + .26], [-.18, k * (W - r), z + .14], [.0, k * (W - r), z + .02]], .008, 6);
    // Spring mattress: wire mesh hung on short chains.
    for (const y of range(-W + .07, W - .07, 7)) g.tube([[-L + .06, y, z - .012], [0, y, z - .028], [L - .06, y, z - .012]], .0028, 4); for (const x of range(-L + .08, L - .08, 13)) g.tube([[x, -W + .03, z - .012], [x, 0, z - .026], [x, W - .03, z - .012]], .0024, 4);
    g.mat('sacking'); surface(g, 'sacking', (s, t) => [s - L + .04, W - .03 - t, z - .008], 2 * L - .08, 2 * W - .06, 3, 2);
    g.mat('linen'); box(g, -L + .045, -W + .026, z, L - .045, W - .026, z + .10, .035);
    // One blanket is drawn up, the other thrown back as its man left it.
    if (up) surface(g, 'blanket', (s, t) => { const x = -.44 + s, y = W - .018 - t, e = Math.max(0, 1 - t / .05) ** 2 + Math.max(0, 1 - (.584 - t) / .05) ** 2; return [x, y, z + .115 + .009 * Math.sin(x * 9) * Math.sin(y * 8 + 1) - .07 * e]; }, L + .40, .584, 9, 8, {flip: true});
    else { surface(g, 'blanket', (s, t) => { const x = -.02 + s, y = W - .018 - t, e = Math.max(0, 1 - t / .05) ** 2 + Math.max(0, 1 - (.584 - t) / .05) ** 2, f = Math.exp(-((s - .10 - .12 * (t / .584)) ** 2) / .006); return [x, y, z + .118 + .045 * f + .012 * Math.sin(x * 8 + y * 6) * Math.sin(y * 11) - .07 * e]; }, L - .02, .584, 14, 9, {flip: true}); g.mat('linen'); surface(g, 'linen', (s, t) => { const y = W - .03 - t; return [-.44 + s, y, z + .110 + .006 * Math.sin(s * 22 + y * 9)]; }, .50, .56, 7, 5, {flip: true}); }
    pillow(g, 'linen', -L + .23, .01 - .02 * up, z + .085, .34, .50, .10, .5);
  }
}

// Lockers: a carcass of `cols` with three doors one over another. Front +x.
// 3 ft 7 for six doors is twice 1 ft 9 for three, so the doors stand in threes.
const lockers = cols => g => {
  g.step = 9; const w = .272 * cols * 2, d = .40, h = 1.83; g.mat('lowerGrey');
  box(g, 0, -w / 2, .07, d - .018, w / 2, h - .02, .003); box(g, .02, -w / 2 + .01, 0, d - .04, w / 2 - .01, .07, 0); box(g, 0, -w / 2 - .012, h - .02, d + .008, w / 2 + .012, h, .005);
  for (let i = 0; i < cols; i++) for (let j = 0; j < 3; j++) {
    const a = -w / 2 + w * i / cols + .012, b = -w / 2 + w * (i + 1) / cols - .012, lo = .085 + .572 * j, hi = lo + .555; g.mat('lowerGrey'); box(g, d - .018, a, lo, d, b, hi, .003); rim(g, d, a + .055, lo + .055, b - .055, hi - .055, .014, .007);
    for (const k of [.10, .45]) { g.mat('brass'); box(g, d - .010, a - .009, lo + k - .025, d + .003, a + .009, lo + k + .025, .001); }
    // Air holes, a hasp, and now and then a padlock.
    g.mat('dark'); for (const k of [-1, 0, 1]) turned(g, d + .0006, (a + b) / 2 + k * .035, hi - .028, [[.008, 0], [.0005, .0004]], 7);
    g.mat('brass'); box(g, d, b - .075, lo + .28, d + .004, b - .010, lo + .302, .001); turned(g, d + .003, b - .028, lo + .291, [[.008, 0], [.006, .012], [.0005, .013]], 7);
    if ((i * 2 + j) % 3 === 0) { box(g, d + .006, b - .044, lo + .238, d + .018, b - .012, lo + .272, .004); g.mat('steelBright'); g.tube(range(0, Math.PI, 5).map(t => [d + .012, b - .028 + .011 * Math.cos(t), lo + .272 + .016 * Math.sin(t)]), .0028, 5); }
    g.mat('china'); turned(g, d, a + .032, hi - .028, [[.013, 0], [.012, .002], [.0005, .0025]], 10);
  }
};
const chest = g => { g.step = 9; const w = 1.07, d = .47, h = .84; g.mat('lowerGrey'); box(g, 0, -w / 2, .06, d - .016, w / 2, h - .022, .003); box(g, 0, -w / 2 + .02, 0, d - .05, w / 2 - .02, .06, 0); box(g, 0, -w / 2 - .012, h - .022, d + .012, w / 2 + .012, h, .006); for (let j = 0; j < 3; j++) { const lo = .075 + j * .248; g.mat('lowerGrey'); box(g, d - .016, -w / 2 + .02, lo, d, w / 2 - .02, lo + .236, .004); both(k => knob(g, d, k * .30, lo + .125, .017, 'lowerBase')); g.mat('brass'); box(g, d, -.012, lo + .17, d + .002, .012, lo + .20, 0); } };
const table = g => { g.step = 9; const w = 1.37 / 2, b = .29, h = .745; g.mat('scrubbed'); for (const k of [-1, 0, 1]) box(g, -b + (k + 1) * 2 * b / 3 + .001, -w, h - .028, -b + (k + 2) * 2 * b / 3 - .001, w, h, .003); g.mat('lowerGrey'); for (const x of [-1, 1]) { box(g, x * (b - .05) - .011, -w + .06, h - .125, x * (b - .05) + .011, w - .06, h - .028, .002); for (const y of [-1, 1]) box(g, x * (b - .05) - .027, y * (w - .07) - .027, 0, x * (b - .05) + .027, y * (w - .07) + .027, h - .028, .004); } both(k => box(g, -b + .06, k * (w - .07) - .011, h - .125, b - .06, k * (w - .07) + .011, h - .028, .002)); for (const x of [-b - .004, b - .008]) box(g, x, -w, h - .028, x + .012, w, h + .018, .003); };
const form = g => { g.step = 9; const w = .62, h = .445; g.mat('scrubbed'); box(g, -.125, -w, h - .032, .125, w, h, .006); both(k => { g.at(place(0, k * (w - .13), 0), () => slab(g, [[-.115, 0], [-.055, 0], [0, .07], [.055, 0], [.115, 0], [.10, h - .032], [-.10, h - .032]], [0, -.014, 0], [1, 0, 0], [0, 0, 1], [0, .028, 0])); }); box(g, -.012, -w + .12, h - .10, .012, w - .12, h - .032, .002); };

function things(s) {
  handed(s, 'crew-bunks', {label: 'Two iron berths', material: 'galvanised', solid: false, ...TUBES, note: 'Tube, angle sides, chain and wire bottoms: the words are those of Olympic’s list, the form that of other ships of the builders. Blankets red by guess.'}, bunks);
  s.kind('lower/lockers-6', {label: 'Lockers for six', material: 'lowerGrey', solid: true, ...CREW, note: '3 ft 7. Height, depth and the order of the doors inferred.'}, lockers(2));
  s.kind('lower/lockers-3', {label: 'Lockers for three', material: 'lowerGrey', solid: true, ...CREW, note: '1 ft 9. Height, depth and the order of the doors inferred.'}, lockers(1));
  s.kind('lower/chest', {label: 'Chest of three drawers', material: 'lowerGrey', solid: true, ...CREW, note: '3 ft 6. Height and depth inferred.'}, chest);
  s.kind('lower/crew-table', {label: 'Table', material: 'scrubbed', solid: false, ...CREW, note: '4 ft 6. The list says painted; a scrubbed top is inferred. Breadth inferred.'}, table);
  s.kind('lower/form', {label: 'Deal form', material: 'scrubbed', solid: false, ...CREW, note: 'Length inferred.'}, form);
  s.kind('lower/bracket', {label: 'Two-tier bracket', material: 'mahogany', ...CREW, note: 'Form inferred.'}, g => { g.step = 9; g.mat('mahogany'); for (const z of [0, .24]) box(g, 0, -.26, z, .13, .26, z + .014, .004); both(k => slab(g, [[0, -.05], [.03, -.03], [.115, 0], [.12, .02], [.06, .10], [.10, .22], [.11, .255], [.03, .30], [0, .34]], [0, k * .245 - .007, 0], [1, 0, 0], [0, 0, 1], [0, .014, 0])); });
  s.kind('lower/guarded-lamp', {label: 'Lamp in a cage', material: 'galvanised', ...GUARD}, g => { g.step = 9; g.mat('lowerPaint'); g.turn([[.045, -.040], [.060, -.034], [.066, -.012], [.066, 0]], 14); g.mat('galvanised'); g.turn([[.040, -.058], [.050, -.054], [.050, -.040]], 14); g.mat('bulkhead'); g.turn([[.0005, -.178], [.022, -.175], [.036, -.160], [.040, -.130], [.038, -.056]], 12); g.mat('galvanised'); for (let i = 0; i < 6; i++) { const t = i / 6 * 2 * Math.PI, P = (r, z) => [r * Math.cos(t), r * Math.sin(t), z]; g.tube([P(.049, -.05), P(.053, -.10), P(.050, -.165), P(.026, -.192), P(.006, -.197)], .0028, 4); } for (const [r, z] of [[.054, -.10], [.050, -.158]]) g.tube(range(0, 2 * Math.PI, 12).map(t => [r * Math.cos(t), r * Math.sin(t), z]), .0026, 4); });
  s.kind('lower/lifebelt', {label: 'Life belt', material: 'lifeRing', evidence: 'Sale list of Olympic, 1935, lot 2209: six dozen life jackets beside the stewards’ cabins; cork belts in canvas of 1912', status: 'sister', ship: 'Olympic', note: 'Folded flat; its stowage over the berths is inferred.'}, g => { g.step = 9; g.mat('lifeRing'); for (const z of [0, .062]) for (const x of [-.105, .105]) for (const y of range(-.135, .135, 3)) box(g, x - .098, y - .043, z, x + .098, y + .043, z + .058, .016); g.mat('canvas'); for (const x of [-.17, .17]) g.tube([[x, -.18, .06], [x, -.19, .12], [x, 0, .124], [x, .19, .12], [x, .18, .03]], .005, 5); });
  // What six men leave about. Few things, and none that says more than we know.
  s.kind('lower/jacket', {label: 'Blue jacket on a hook', material: 'lowerNavy', ...LIVED}, g => { g.step = 9; surface(g, 'lowerNavy', (s, t) => { const v = t / .80, a = s / .92 * 2 * Math.PI, w = .055 + .15 * (1 - v) ** .55 + .02 * (1 - v), d = .030 + .045 * (1 - v) ** .7, f = 1 + .10 * Math.sin(a * 6 + v * 3) * (1.1 - v); return [.075 + d * Math.cos(a) * f, w * Math.sin(a), -.72 + t]; }, .92, .80, 26, 8); both(k => g.tube([[.07, k * .10, -.05], [.085, k * .185, -.16], [.10, k * .21, -.36], [.105, k * .20, -.55]], t => .046 - .012 * t, 8, {caps: true})); g.mat('brass'); for (const z of [-.18, -.29, -.40]) turned(g, .148, .018, z, [[.009, 0], [.007, .004], [.0005, .005]], 7); });
  s.kind('lower/oilskin', {label: 'Oilskin on a hook', material: 'lowerOil', ...LIVED}, g => { g.step = 9; surface(g, 'lowerOil', (s, t) => { const v = t / 1.05, a = s / 1.1 * 2 * Math.PI, w = .045 + .17 * (1 - v) ** .6 + .04 * (1 - v), d = .028 + .05 * (1 - v) ** .7, f = 1 + .13 * Math.sin(a * 5 + v * 2) * (1.1 - v); return [.080 + d * Math.cos(a) * f, w * Math.sin(a), -.96 + t]; }, 1.1, 1.05, 24, 8); });
  s.kind('lower/cap', {label: 'Seaman’s cap', material: 'lowerNavy', ...LIVED, note: 'No ribbon is lettered.'}, g => { g.step = 9; g.mat('lowerNavy'); g.turn([[.088, 0], [.090, .034], [.128, .052], [.130, .062], [.09, .072], [.0005, .070]], 16); g.mat('lowerBase'); g.turn([[.0895, .006], [.0915, .010], [.0915, .028], [.0895, .032]], 16); });
  s.kind('lower/boots', {label: 'Pair of sea boots', material: 'lowerBoot', ...LIVED}, g => { g.step = 9; for (const [y, t] of [[-.065, .12], [.07, -.2]]) g.at(place(0, y, 0, t), () => { g.mat('lowerBoot'); const row = (x, w, l, z) => Array.from({length: 12}, (_, i) => { const a = i / 12 * 2 * Math.PI; return [x + l * Math.cos(a), w * Math.sin(a), z]; }); g.loft([row(.055, .046, .145, 0), row(.055, .049, .150, .022), row(.050, .046, .140, .055), row(.020, .044, .100, .095), row(-.028, .044, .060, .14), row(-.030, .046, .058, .24), row(-.032, .054, .064, .36), row(-.032, .049, .058, .36), row(-.03, .036, .042, .25)], {closeU: true, creaseRow: [1, 6, 7]}); }); });
  s.kind('lower/mug', {label: 'Enamel mug', material: 'enamel', ...LIVED}, g => { g.step = 9; g.mat('enamel'); g.turn([[.0005, .001], [.036, .001], [.039, .006], [.040, .082], [.042, .086], [.038, .085], [.036, .010], [.0005, .009]], 14); g.tube([[.038, 0, .070], [.066, 0, .066], [.068, 0, .030], [.039, 0, .020]], .0045, 6); g.mat('lowerNavy'); g.turn([[.0402, .0815], [.0425, .0865], [.0385, .0862]], 14); });
  s.kind('lower/cards', {label: 'Cards and a pipe', material: 'linen', ...LIVED}, g => { g.step = 9; g.mat('linen'); box(g, -.032, -.045, 0, .032, .045, .014, .001); for (const [x, y, t] of [[.12, .03, .3], [.15, .09, .7], [.10, -.08, -.2], [-.12, .10, 1.2]]) g.at(place(x, y, .0005, t), () => g.box([-.032, -.045, 0], [.032, .045, .0008], {bevel: 0})); g.mat('mahogany'); g.at(place(-.13, -.10, .017), () => { g.turn([[.0005, -.016], [.014, -.012], [.017, .006], [.015, .024], [.011, .024], [.009, .002], [.0005, .001]], 10); g.mat('lowerBoot'); g.tube([[.012, 0, -.006], [.05, .01, -.004], [.10, .03, .002], [.125, .042, .003]], t => .0055 - .002 * t, 6, {caps: true}); }); });
  s.kind('lower/kitbag', {label: 'Kit bag', material: 'canvas', ...LIVED}, g => { g.step = 9; const row = (r, z, k = .06) => Array.from({length: 14}, (_, i) => { const a = i / 14 * 2 * Math.PI; return [r * (1 + k * Math.sin(3 * a + z * 9)) * Math.cos(a), r * (1 + k * Math.cos(2 * a + z * 5)) * Math.sin(a), z]; }); g.mat('canvas'); g.loft([row(.13, .0), row(.165, .03), row(.17, .25), row(.155, .48), row(.115, .60), row(.04, .655, .2), row(.06, .70, .25), row(.005, .69)], {closeU: true}); g.mat('rope'); g.at(place(0, 0, .655), () => g.turn([[.040, -.008], [.048, 0], [.040, .008]], 10)); });
  // The door: two panels, painted. About the middle of the opening, on the floor.
  s.kind('lower/crew-door', {label: 'White two-panel door', material: 'lowerPaint', evidence: 'Sale list of Olympic, 1935, lots 2187 to 2199 and 2635 to 2638: painted two-panel doors', status: 'sister', ship: 'Olympic', note: 'Mouldings, lock and plate inferred. Width .72 from the plan.'}, g => {
    g.step = 9; const h = .36, H = 2.02, F = .064; g.mat('lowerPaint'); both(k => box(g, k > 0 ? h - .018 : -h - .055, -F, 0, k > 0 ? h + .055 : -h + .018, F, H + .05, .006)); box(g, -h + .018, -F, H - .018, h - .018, F, H + .05, .006);
    g.leaf([-h + .021, 0], [h - .021, 0], '', () => {
      const a = -h + .021, b = h - .021, t = .019, st = .095; g.mat('lowerPaint'); box(g, a, -t, .01, a + st, t, H - .021, .003); box(g, b - st, -t, .01, b, t, H - .021, .003); for (const [u, v] of [[.01, .23], [.90, 1.05], [H - .135, H - .021]]) box(g, a + st, -t, u, b - st, t, v, 0);
      for (const [u, v] of [[.23, .90], [1.05, H - .135]]) { box(g, a + st, -.007, u, b - st, .007, v, 0); for (const k of [1, -1]) g.at(place(0, 0, 0, k * Math.PI / 2), () => rim(g, t - .010, k > 0 ? -b + st : a + st, u, k > 0 ? -a - st : b - st, v, .020, .010)); }
      both(k => { g.mat('brass'); const x = b - .05; g.tube([[x, k * t, .98], [x, k * (t + .022), .98], [x, k * (t + .036), .98], [x, k * (t + .062), .98]], u => u < .4 ? .009 : u < .9 ? .025 : .012, 10, {caps: true}); box(g, x - .024, k > 0 ? t : -t - .003, .885, x + .024, k > 0 ? t + .003 : -t, 1.035, .001); g.mat('dark'); g.box([x - .003, k > 0 ? t + .003 : -t - .0036, .915], [x + .003, k > 0 ? t + .0036 : -t - .003, .935], {bevel: 0}); g.mat('brass'); box(g, a + .20, k > 0 ? t : -t - .0025, .02, b - .02, k > 0 ? t + .0025 : -t, .02, 0); });
    });
  });
}

// Which walls carry what. `s` is measured along the wall, seen from the room,
// from its left end; `e` is the number of the wall.
export const CREW_ROOMS = {
  'e-quartermasters-quarters': {men: 6, door: 0, steel: [], put: [
    ['lockers-6', {e: 3, s: 1.05}], ['lockers-3', {e: 0, s: .30}], ['chest', {e: 0, s: 1.16}], ['chest', {e: 4, s: 2.32}], ['crew-table', {e: 4, s: .85, out: .33}], ['form', {e: 4, s: .85, out: .82}], ['form', {e: 4, s: 2.32, out: .74}], ['form', {e: 0, s: 1.16, out: .66}],
    ['mirrors', {e: 4, s: 2.32, z: 1.50}], ['mirrors', {e: 0, s: 1.16, z: 1.50}], ['bracket', {e: 4, s: .52, z: 1.45}],
    ['crewhook', {e: 3, s: 1.76, z: 1.72}], ['crewhook', {e: 3, s: 2.12, z: 1.72}], ['crewhook', {e: 5, s: 4.05, z: 1.72}], ['crewhook', {e: 5, s: 3.83, z: 1.72}], ['jacket', {e: 3, s: 2.12, z: 1.70}], ['oilskin', {e: 5, s: 4.05, z: 1.70}],
    ['mug', {e: 4, s: 1.20, out: .30, z: .745}], ['mug', {e: 4, s: .52, out: .42, z: .745, turn: 1.2}], ['cards', {e: 4, s: .85, out: .36, z: .745, turn: .4}], ['cap', {e: 4, s: 2.62, out: .22, z: .84}], ['cap', {e: 3, s: 1.28, out: .20, z: 1.83}], ['boots', {e: 3, s: 2.08, out: .20, z: 0}], ['kitbag', {e: 5, s: 4.55, out: .22, z: 0}], ['lifebelts', {bunk: 1}], ['lifebelts', {bunk: 2}]]},
  'e-forward-staff-unnumbered-six-berth-room': {men: 6, door: 0, steel: [], put: [
    ['lockers-6', {e: 2, s: 1.27}], ['lockers-3', {e: 0, s: .32}], ['chest', {e: 3, s: .56, narrow: .8}], ['mirrors', {e: 0, s: 1.1, z: 1.55}], ['crewhook', {e: 1, s: 3.20, z: 1.72}], ['crewhook', {e: 0, s: 1.55, z: 1.72}], ['jacket', {e: 0, s: 1.55, z: 1.70}], ['form', {e: 0, s: 1.25, out: .15}], ['cap', {e: 0, s: .32, out: .2, z: 1.83}], ['lifebelts', {bunk: 0}]]},
};
export function before(s) {
  things(s);
  s.kind('lower/mirrors', {label: 'Framed mirror', material: 'mahogany', ...CREW, note: 'Size inferred.'}, g => { g.step = 9; const w = .16, h = .22; g.mat('mahogany'); for (const [a, b, c, d] of [[-w, -h, w, -h + .028], [-w, h - .028, w, h], [-w, -h + .028, -w + .028, h - .028], [w - .028, -h + .028, w, h - .028]]) box(g, 0, a, b, .018, c, d, .004); g.mat('mirror'); g.quad([.010, -w + .028, -h + .028], [0, 2 * w - .056, 0], [0, 0, 2 * h - .056], {step: 9}); });
  s.kind('lower/crewhook', {label: 'Brass double hook', material: 'brass', evidence: 'Sale list of Olympic, 1935, lots 2195 and 2628: brass double hooks throughout the cabins of the crew', status: 'sister', ship: 'Olympic'}, g => { g.step = 9; g.mat('brass'); slab(g, [[-.012, -.035], [.012, -.035], [.016, 0], [.012, .035], [-.012, .035], [-.016, 0]], [0, 0, 0], [0, 1, 0], [0, 0, 1], [.004, 0, 0]); g.tube([[.004, 0, .012], [.03, 0, .016], [.056, 0, .042], [.060, 0, .064]], .005, 6, {caps: true}); g.tube([[.004, 0, -.016], [.026, 0, -.026], [.038, 0, -.012]], .0045, 6, {caps: true}); });
}
export function crew(s, id, o) {
  const R = shape(id), d = R.r.d, parent = `cabins/${d}/${id}`, base = 'lower/' + id, part = (name, title, more, draw) => s.part({id: `${base}/${name}`, name: title, parent, region: 'lower', ...CREW, ...more}, draw);
  part('walls', 'Painted matchboard', {material: 'lowerBoards', evidence: 'Sale list of Olympic, 1935, lot 2630: painted matchboard partitions forming the cabins of the petty officers', note: 'Boards of .11 with a bead: H1313, Rotterdam. White is inferred.'}, g => walls(g, R, {style: b => o.steel.includes(b.i) ? 'steel' : 'boards', foot: .10, cornice: 0, base: 'lowerGrey'}));
  part('floor', 'Deck covering', {material: 'cement', evidence: 'The Shipbuilder 1911: Litosilo in the rooms of the crew', note: 'Bare. Its colour is not known.'}, g => floor(g, R, 'cement'));
  part('deckhead', 'Beams and rivets overhead', {material: 'deckhead', evidence: 'RMG 20503, Olympic E 89, for the steel of the same deck', note: 'Stations by the frame table; depth by section.mjs.'}, g => steelwork(g, R));
  part('side', 'Side light and its casing', {material: 'lowerPaint', note: 'Form of the casing inferred.'}, g => lights(g, R));
  const beds = itemsIn(id).filter(i => i.kind === 'steerage'), world = ({e, s: at, z = 0, out = 0}) => { const {b, s} = R.wall(e, at); return {b, p: b.at(s, z, out + .002), t: Math.atan2(b.n[1], b.n[0])}; };
  part('berths', 'Berths for six men', {material: 'galvanised', ...TUBES}, g => { for (const i of beds) g.put('lower/crew-bunks', i.x, i.y, R.floor(i.x) + .004, i.angle, {scale: [i.length / LONG, i.breadth / WIDE, 1]}); });
  const LIVE = /jacket|oilskin|cap|boots|mug|cards|kitbag/;
  const set = (g, [name, w]) => {
    // Belts lie on two battens under the beams, over the feet of a berth.
    if (name === 'lifebelts') { const i = beds[w.bunk], c = Math.cos(i.angle), n = Math.sin(i.angle), z = R.floor(i.x) + R.steel - .17, P = (x, y) => [i.x + c * x - n * y, i.y + n * x + c * y]; for (const x of [.24, .74]) g.put('lower/lifebelt', ...P(x, 0), z, i.angle + Math.PI / 2 * (x > .5)); g.at(place(i.x, i.y, z, i.angle), () => { g.mat('lowerPaint'); for (const y of [-.12, .12]) g.box([.06, y - .02, -.018], [.93, y + .02, 0], {bevel: .002}); g.mat('galvanised'); for (const x of [.08, .90]) for (const y of [-.17, .17]) g.tube([[x, y, .17], [x, y, -.022], [x, y * .5, -.022]], .005, 5); }); return; }
    const {p, t} = world(w); g.put('lower/' + name, ...p, t + (w.turn ?? 0), {scale: [1, w.narrow ?? 1, 1]});
  };
  part('furniture', 'Lockers, chests, table and forms', {material: 'lowerGrey', note: 'What stood in the room by the list; where it stood is inferred.'}, g => { for (const q of o.put) if (!LIVE.test(q[0])) set(g, q); });
  part('things', 'What the men left about', {material: 'lowerNavy', ...LIVED}, g => { for (const q of o.put) if (LIVE.test(q[0])) set(g, q); });
  // The doors that the plan gives this room.
  for (const [i, w] of R.r.walls.flatMap(w => w.openings.filter(q => q.type === 'door').map(q => [w, q])).entries()) {
    const [wall, q] = w, m = (q.a + q.b) / 2, e = [(wall.q[0] - wall.p[0]) / wall.length, (wall.q[1] - wall.p[1]) / wall.length], x = wall.p[0] + e[0] * m, y = wall.p[1] + e[1] * m, z = deckOn(d, x, R.r.mid[0]);
    part(i ? 'door-' + (i + 1) : 'door', 'Two-panel door', {material: 'lowerPaint', evidence: 'Sale list of Olympic, 1935: painted two-panel doors to the cabins of the crew'}, g => {
      g.put('lower/crew-door', x, y, z, Math.atan2(e[1], e[0]), {scale: [(q.b - q.a) / .72, 1, (q.hi - q.lo) / 2.02]});
      // The words of the Act over the door, on the side of the gangway.
      if (i === o.door) { const n = [e[1], -e[0]], l = .70, h = .055, c = [x + n[0] * .056, y + n[1] * .056, z + 2.13]; picture(g, 'certificate', [c[0] - e[0] * l / 2, c[1] - e[1] * l / 2, c[2]], [e[0] * l, e[1] * l, 0], [0, 0, h], {turned: true}); }
    });
  }
  const xs = beamsOf(R), mid = R.r.mid, x = xs.reduce((a, b) => Math.abs(b - mid[0]) < Math.abs(a - mid[0]) ? b : a, 1e9), c = crossing(R, x), y = o.lampY ?? (c[0] + c.at(-1)) / 2;
  part('lamp', 'Lamp in a cage', {material: 'galvanised', ...GUARD}, g => { const z = R.floor(x) + R.steel; g.put('lower/guarded-lamp', x + .045, y, z, 0); g.lamp([x + .045, y, z - .12], [1, .72, .42], 1.4, .04, {joint: [x + .045, y, z]}); });
}
void sub;
