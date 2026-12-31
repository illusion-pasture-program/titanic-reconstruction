// Furniture and stores for every room that has no module of its own.
//
// Each drawing fills a box L long (local x), B deep (y) and H high (z), about
// its middle, foot at z = 0. Cases, beds and sofas have their backs at -y and
// open towards +y. Chairs face +x. Sizes are the averages of the plan symbols,
// and each one set down is stretched to its own symbol.
import {place} from './core.mjs';
import {listOf} from './networks.mjs';
import {sanitary} from './sanitary.mjs';

const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);

const SURVEY = 'Place and size from the deck plan symbols; ';
const box = (g, x0, y0, z0, x1, y1, z1, bevel = .008) => g.box([x0, y0, z0], [x1, y1, z1], {bevel});
const legs = (g, L, B, h, t = .045, k = .02) => { for (const x of [-1, 1]) for (const y of [-1, 1]) box(g, x * (L / 2 - k) - (x > 0 ? t : 0), y * (B / 2 - k) - (y > 0 ? t : 0), 0, x * (L / 2 - k) + (x > 0 ? 0 : t), y * (B / 2 - k) + (y > 0 ? 0 : t), h, .006); };
const knob = (g, x, y, z, r = .014) => { g.mat('brass'); g.at(place(x, y, z), () => g.tube([[0, -.004, 0], [0, .012, 0], [0, .026, 0]], t => t < .4 ? r * .5 : r, 6, {caps: true})); };
// Doors or drawer fronts on the front of a case.
const fronts = (g, L, y, z0, z1, n, rows = 1, handle = 'right') => {
  const m = ['x', g.material];
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
    const a = -L / 2 + L * i / n + .018, b = -L / 2 + L * (i + 1) / n - .018, lo = z0 + (z1 - z0) * j / rows + .014, hi = z0 + (z1 - z0) * (j + 1) / rows - .014;
    g.material = m[1]; box(g, a, y - .004, lo, b, y + .012, hi, .006);
    if (hi - lo > .4 && b - a > .2) { const f = .055; box(g, a + f, y + .006, lo + f, b - f, y + .018, hi - f, .008); }
    knob(g, handle === 'mid' ? (a + b) / 2 : i % 2 ? a + .035 : b - .035, y + .014, (lo + hi) / 2);
  }
  g.material = m[1];
};
const pillow = (g, x, y, z, l, w) => { g.mat('linen'); box(g, x - l / 2, y - w / 2, z, x + l / 2, y + w / 2, z + .11, .045); };
const mattress = (g, x0, x1, y0, y1, z, cover) => {
  g.mat('linen'); box(g, x0, y0, z, x1, y1, z + .13, .035);
  g.mat(cover); box(g, x0 + .46, y0 - .012, z + .01, x1 + .004, y1 + .012, z + .155, .03);
  g.mat('linen'); box(g, x0 + .38, y0 - .008, z + .1, x0 + .56, y1 + .008, z + .162, .02);
  pillow(g, x0 + .21, (y0 + y1) / 2, z + .12, .34, (y1 - y0) * .82);
};
const seatFrame = (g, L, B, z, wood) => { g.mat(wood); box(g, -L / 2, -B / 2, z - .07, L / 2, B / 2, z, .01); };

// A chair facing +x.
function chair(g, L, B, H, {wood = 'mahogany', cover = null, arms = false, back = 'slats', foot = 'legs', buttons = false} = {}) {
  const z = .44, f = L / 2, w = B / 2, t = .036;
  if (foot === 'swivel') { g.mat('iron'); g.turn([[0, 0], [.17, 0], [.17, .02], [.06, .05], [.035, .1], [.03, z - .1], [.09, z - .06], [0, z - .06]], 12); }
  else for (const y of [-1, 1]) {
    g.mat(wood);
    g.tube([[f - .05, y * (w - .04), z - .05], [f - .035, y * (w - .035), .22], [f - .03, y * (w - .03), 0]], k => .021 - k * .006, 6);
    g.tube([[-f + .06, y * (w - .05), z - .05], [-f + .03, y * (w - .045), .2], [-f + .005, y * (w - .04), 0]], k => .021 - k * .005, 6);
  }
  seatFrame(g, L - .04, B - .03, z - .02, wood);
  if (cover) { g.mat(cover); box(g, -f + .035, -w + .03, z - .025, f - .02, w - .03, z + .055, .032); } else { g.mat(wood); box(g, -f + .02, -w + .015, z - .02, f - .015, w - .015, z + .012, .01); }
  // Back, raked a little.
  const rake = v => -f + .045 - (v - z) * .13;
  g.mat(wood);
  for (const y of [-1, 1]) g.tube([[rake(z) , y * (w - .05), z - .06], [rake(z + .2), y * (w - .045), z + .22], [rake(H), y * (w - .05), H - .02]], .02, 6);
  g.tube(range(-1, 1, 6).map(k => [rake(H) - .012 * (1 - k * k), k * (w - .03), H - .035 + .03 * (1 - k * k)]), .026, 6, {caps: true});
  if (back === 'slats') for (const y of range(-1, 1, 4)) g.tube([[rake(z), y * (w - .1), z], [rake(H), y * (w - .1), H - .04]], .009, 5);
  if (back === 'splat') { const x = rake((z + H) / 2); g.at(place(x, 0, z + .02, 0, {tilt: -.13}), () => box(g, -.008, -.075, 0, .008, .075, H - z - .07, .005)); }
  if (back === 'cover') { g.mat(cover ?? 'cloth'); const n = 5; g.loft(range(0, 1, n).map(u => [[.0, -1], [.045, -.7], [.055, 0], [.045, .7], [.0, 1]].map(([o, y]) => { const v = z + .09 + u * (H - z - .15); return [rake(v) + .008 + o * Math.sin(Math.PI * Math.min(1, Math.max(.12, u * .84 + .08))), y * (w - .065), v]; })), {both: true}); }
  if (back === 'cane') { g.mat('wicker'); g.quad([rake(z + .06), -w + .06, z + .06], [0, 2 * w - .12, 0], [rake(H) - rake(z + .06), 0, H - z - .1], {step: 9}); g.quad([rake(z + .06), -w + .06, z + .06], [0, 2 * w - .12, 0], [rake(H) - rake(z + .06), 0, H - z - .1], {step: 9, back: true}); }
  if (arms) for (const y of [-1, 1]) { g.mat(wood); g.tube([[rake(z + .24), y * (w - .03), z + .25], [0, y * (w - .012), z + .235], [f - .1, y * (w - .015), z + .215], [f - .07, y * (w - .03), z]], .019, 6); }
  void buttons; void t;
}
// Wicker chair, rounded back running into the arms.
function basketChair(g, L, B, H) {
  const z = .4, w = B / 2, f = L / 2; g.mat('wicker');
  legs(g, L * .86, B * .86, z, .04, 0);
  box(g, -f + .03, -w + .03, z - .06, f - .01, w - .03, z + .02, .02);
  const top = a => z + .2 + (H - z - .2) * Math.max(0, Math.cos(a)) ** .7;
  const ring = range(-1.75, 1.75, 14);
  g.loft([0, .5, 1].map(u => ring.map(a => [-Math.cos(a) * (f - .02) * (1 + .06 * u) + .02, Math.sin(a) * (w - .02) * (1 + .04 * u), z - .04 + (top(a) - z + .04) * u])), {both: true});
  g.tube(ring.map(a => [-Math.cos(a) * (f - .02) * 1.06 + .02, Math.sin(a) * (w - .02) * 1.04, top(a)]), .022, 6, {caps: true});
  g.mat('velvetGreen'); box(g, -f + .07, -w + .07, z + .01, f - .05, w - .07, z + .075, .03);
}
// Upholstered seat for several. Back at -y.
function sofa(g, L, B, H, {cover, wood = 'mahogany', arms = true}) {
  const z = .43, h = B / 2, l = L / 2;
  g.mat(wood); for (const x of [-l + .07, l - .07]) for (const y of [-h + .06, h - .06]) g.at(place(x, y, 0), () => g.turn([[0, 0], [.018, 0], [.03, .05], [.022, .12], [.034, .16]], 8));
  box(g, -l + .02, -h + .02, .15, l - .02, h - .02, .22, .01);
  g.mat(cover); box(g, -l + .02, -h + .03, .21, l - .02, h - .015, z - .06, .02);
  const n = Math.max(1, Math.round(L / .62)), a = arms ? .11 : .015;
  for (let i = 0; i < n; i++) { const x0 = -l + a + (L - 2 * a) * i / n, x1 = -l + a + (L - 2 * a) * (i + 1) / n; box(g, x0 + .004, -h + .14, z - .07, x1 - .004, h - .01, z + .045, .035); box(g, x0 + .004, -h + .055, z, x1 - .004, -h + .2, H - .06, .05); }
  if (arms) for (const x of [-1, 1]) box(g, x > 0 ? l - .11 : -l, -h + .03, .22, x > 0 ? l : -l + .11, h - .03, z + .2, .045);
  g.mat(wood); box(g, -l + .02, -h, .2, l - .02, -h + .05, H, .012);
}
function table(g, L, B, H, {wood = 'mahogany', top = wood, foot = 'legs', round = false, cloth = false} = {}) {
  g.mat(top);
  if (round) { g.at(place(0, 0, 0, 0), () => g.loft([[.0, H], [1, H], [1.0, H - .012], [.98, H - .03], [.0, H - .03]].reverse().map(([r, z]) => Array.from({length: 28}, (_, i) => { const t = i / 28 * 2 * Math.PI; return [r * L / 2 * Math.cos(t), r * B / 2 * Math.sin(t), z]; })), {closeU: true, creaseRow: [1, 3]})); }
  else box(g, -L / 2, -B / 2, H - .032, L / 2, B / 2, H, .01);
  g.mat(wood);
  if (foot === 'legs') { if (!round) box(g, -L / 2 + .05, -B / 2 + .05, H - .12, L / 2 - .05, B / 2 - .05, H - .03, .004); legs(g, round ? L * .72 : L, round ? B * .72 : B, H - .03, .05, .05); }
  if (foot === 'pillar') { const n = Math.max(1, Math.round(L / 2.2)); for (let i = 0; i < n; i++) g.at(place(-L / 2 + L * (i + .5) / n, 0, 0), () => { g.turn([[0, 0], [.2, 0], [.2, .025], [.07, .07], [.04, .14], [.055, .3], [.035, .42], [.05, H - .1], [.13, H - .035]], 14); }); }
  if (foot === 'trestle') { const n = Math.max(2, Math.round(L / 1.7)); for (let i = 0; i < n; i++) { const x = -L / 2 + .3 + (L - .6) * i / (n - 1); box(g, x - .03, -B / 2 + .1, 0, x + .03, B / 2 - .1, .05); box(g, x - .03, -.05, .05, x + .03, .05, H - .03); box(g, x - .03, -B / 2 + .08, H - .08, x + .03, B / 2 - .08, H - .03); } }
  if (cloth) {
    g.mat('linen'); const d = .24, R = Array.from({length: 48}, (_, i) => i);
    const edge = (i, out) => { const t = i / 48 * 4, s = Math.floor(t), u = t - s, c = [[1, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]], p = c[s], q = c[s + 1], a = round ? i / 48 * 2 * Math.PI : 0; return round ? [Math.cos(a) * (L / 2 + out), Math.sin(a) * (B / 2 + out)] : [(p[0] + (q[0] - p[0]) * u) * (L / 2 + out), (p[1] + (q[1] - p[1]) * u) * (B / 2 + out)]; };
    g.loft([R.map(i => [...edge(i, .012 + .012 * Math.sin(i * 1.9)), H - d]), R.map(i => [...edge(i, .008), H - .02]), R.map(i => [...edge(i, .002), H + .006]), R.map(i => [...edge(i, -Math.min(L / 8, B / 4)) /* past the middle of a long table the cloth turned over */, H + .008]), R.map(() => [0, 0, H + .008])], {closeU: true, creaseRow: [2]});
  }
}
// Plates, glasses and a cruet along a table.
function places(g, L, B, H, n, both = true) {
  for (let i = 0; i < n; i++) for (const y of both ? [-1, 1] : [0]) { const x = -L / 2 + L * (i + .5) / n; g.mat('china'); g.at(place(x, y * (B / 2 - .16), H), () => g.turn([[0, .004], [.07, .004], [.12, .018], [.122, .014], [.07, 0]].reverse(), 14)); g.at(place(x + .16, y * (B / 2 - .3), H), () => g.turn([[0, 0], [.03, 0], [.006, .012], [.006, .06], [.032, .09], [.03, .14]], 8)); }
}
const crate = (g, x0, y0, z0, x1, y1, z1, mat = 'pine') => { g.mat(mat); box(g, x0, y0, z0, x1, y1, z1, .01); const n = Math.max(2, Math.round((z1 - z0) / .14)); for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n + .012, b = z0 + (z1 - z0) * (i + 1) / n - .012; box(g, x0 - .012, y0 - .012, a, x1 + .012, y1 + .012, b, .006); } };
const sack = (g, x, y, z, l, w, h, turn = 0, mat = 'sacking') => { g.mat(mat); g.at(place(x, y, z, turn), () => g.loft([-1, -.8, -.35, .1, .5, .85, 1].map((u, k) => Array.from({length: 10}, (_, i) => { const t = i / 10 * 2 * Math.PI, r = Math.sqrt(Math.max(.03, 1 - u ** 4)) * (1 + .05 * Math.sin(i * 2.3 + k)); return [u * l / 2, Math.cos(t) * w / 2 * r, h / 2 + Math.sin(t) * h / 2 * r]; })), {closeU: true})); };
const rack = (g, L, B, H, n, mat = 'scrubbed') => { g.mat(mat); for (const x of [-L / 2, L / 2 - .04]) for (const y of [-B / 2, B / 2 - .04]) box(g, x, y, 0, x + .04, y + .04, H, .004); const at = []; for (let i = 0; i < n; i++) { const z = .12 + (H - .2) * i / (n - 1); at.push(z + .025); box(g, -L / 2, -B / 2, z, L / 2, B / 2, z + .025, .004); } return at; };
const jars = (g, L, z, y, n, r, h, mats) => { for (let i = 0; i < n; i++) { g.mat(mats[i % mats.length]); g.at(place(-L / 2 + L * (i + .5) / n, y, z), () => g.turn([[0, 0], [r, 0], [r, h * .7], [r * .6, h * .85], [r * .62, h], [0, h]], 8)); } };

// kind -> [L, B, H, drawing, material, solid, note]
const T = {};
const add = (names, L, B, H, material, draw, note, solid = true) => { for (const n of [names].flat()) T[n] = {L, B, H, material, draw, note, solid}; };

for (const [name, taps] of [['wash', true], ['washByHand', false]]) add(name, .65, .48, 1.65, 'mahogany', (g, L, B, H) => {
  box(g, -L / 2, -B / 2, .05, L / 2, B / 2 - .05, .8); box(g, -L / 2 + .02, -B / 2, 0, L / 2 - .02, B / 2 - .09, .06, .003);
  fronts(g, L, B / 2 - .05, .08, .66, 2);
  g.mat('marble'); box(g, -L / 2 - .01, -B / 2, .8, L / 2 + .01, B / 2, .83);
  box(g, -L / 2, -B / 2, .83, L / 2, -B / 2 + .02, .98, .004);
  g.mat('enamel'); g.at(place(0, .02, .832), () => g.turn([[0, -.004], [.1, .0], [.155, .012], [.175, .016], [.18, .004]].reverse(), 18));
  if (taps) { g.mat('brass'); for (const x of [-.09, .09]) g.tube([[x, -.15, .83], [x, -.15, .93], [x, -.06, .92]], .009, 6); }
  g.mat('mahogany'); box(g, -L / 2 + .03, -B / 2, .99, L / 2 - .03, -B / 2 + .035, H, .008);
  g.mat('mirror'); g.quad([L / 2 - .08, -B / 2 + .037, 1.04], [-(L - .16), 0, 0], [0, 0, H - 1.09], {step: 9});
  g.mat('mahogany'); box(g, -L / 2 + .04, -B / 2 + .02, .985, L / 2 - .04, -B / 2 + .13, 1.0, .004);
  g.mat('glass'); for (const x of [-.13, .13]) g.at(place(x, -B / 2 + .08, 1.0), () => g.turn([[0, 0], [.028, 0], [.033, .09]], 8));
}, 'cabinet basin with mirror, after The Shipbuilder 1911');
const twoTier = (post, frame, cover) => (g, L, B, H) => {
  const y0 = -B / 2 + .02, y1 = B / 2 - .02; g.mat(post);
  for (const x of [-L / 2 + .025, L / 2 - .025]) for (const y of [y0 + .02, y1 - .02]) g.tube([[x, y, 0], [x, y, H - .06]], .02, 6, {caps: true});
  for (const z of [.36, 1.22]) { g.mat(frame); box(g, -L / 2 + .02, y0, z, L / 2 - .02, y1, z + .05, .006); for (const y of [y0 - .004, y1 - .012]) box(g, -L / 2 + .02, y, z + .03, L / 2 - .02, y + .016, z + .2, .005); for (const x of [-L / 2 + .02, L / 2 - .036]) box(g, x, y0, z + .03, x + .016, y1, z + .3, .005); mattress(g, -L / 2 + .05, L / 2 - .05, y0 + .02, y1 - .02, z + .05, cover); }
};
add('cot', 1.83, .61, 1.97, 'steelWhite', twoTier('steelWhite', 'steelWhite', 'blanket'), 'two-tier iron berths');
add('steerage', 1.9, .62, 1.97, 'steelWhite', twoTier('steelWhite', 'scrubbed', 'blanket'), 'two-tier berths, after photographs of Olympic third class');
add('bunk', 1.94, .73, 1.97, 'mahogany', (g, L, B, H) => {
  const y0 = -B / 2, y1 = B / 2; for (const x of [-L / 2, L / 2 - .045]) { g.mat('mahogany'); box(g, x, y0, 0, x + .045, y1, 1.55, .012); }
  for (const z of [.3, 1.22]) { g.mat('mahogany'); box(g, -L / 2 + .04, y1 - .03, z, L / 2 - .04, y1, z + .27, .01); box(g, -L / 2 + .04, y0, z, L / 2 - .04, y1 - .02, z + .04, .004); mattress(g, -L / 2 + .06, L / 2 - .06, y0 + .02, y1 - .04, z + .12, 'quilt'); }
  g.mat('mahogany'); box(g, -L / 2 + .06, y1 - .02, .06, L / 2 - .06, y1 - .005, .29, .008);
  g.mat('brass'); g.tube([[-L / 2 + .02, y1 - .03, H - .04], [L / 2 - .02, y1 - .03, H - .04]], .011, 6);
  g.mat('linen'); for (const x of [-L / 2 + .15, L / 2 - .15]) g.loft([H - .04, 1.55, 1.05].map(z => range(-.13, .13, 9).map((u, i) => [x + u, y1 - .03 + (i % 2 ? .018 : -.018), z])), {both: true});
}, 'two mahogany berths with curtains');
const bedstead = (g, L, B, H, wood) => {
  const y0 = -B / 2 + .02, y1 = B / 2 - .02; g.mat(wood);
  for (const [x, h] of [[-L / 2, H], [L / 2 - .05, H * .76]]) {
    if (wood === 'brass') { for (const y of [y0, y1]) g.at(place(x + .025, y + (y < 0 ? .02 : -.02), 0), () => g.turn([[0, 0], [.024, 0], [.02, h * .92], [.032, h * .95], [.02, h], [0, h + .01]], 8)); for (const z of [h * .5, h * .92]) g.tube([[x + .025, y0 + .02, z], [x + .025, y1 - .02, z]], .014, 6); for (const y of range(y0 + .02, y1 - .02, 7).slice(1, -1)) g.tube([[x + .025, y, h * .5], [x + .025, y, h * .92]], .008, 5); }
    else { box(g, x, y0, .1, x + .05, y1, h - .03, .014); g.tube([[x + .025, y0 - .01, h - .02], [x + .025, y1 + .01, h - .02]], .03, 8, {caps: true}); for (const y of [y0, y1 - .06]) box(g, x - .004, y, 0, x + .054, y + .06, h - .02, .01); box(g, x - .006, y0 + .12, .5, x + .056, y1 - .12, h - .12, .01); }
  }
  g.mat(wood); for (const y of [y0, y1 - .025]) box(g, -L / 2 + .04, y, .24, L / 2 - .04, y + .025, .42, .008);
  mattress(g, -L / 2 + .05, L / 2 - .05, y0 + .02, y1 - .02, .38, 'quilt'); g.mat('quilt'); box(g, -L / 2 + .55, y0 - .012, .3, L / 2 - .05, y1 + .012, .48, .02);
};
add('bed', 1.97, .84, 1.08, 'mahogany', (g, L, B, H) => bedstead(g, L, B, H, 'mahogany'), 'bedstead as shown in photographs of Olympic staterooms');
add('berth', 1.94, .72, 1.06, 'mahogany', (g, L, B, H) => bedstead(g, L, B, H, 'mahogany'), 'single berth');
add('bedstead', 1.97, 1.22, 1.12, 'brass', (g, L, B, H) => bedstead(g, L, B, H, 'brass'), 'cot bed 4 ft wide, brass, The Shipbuilder 1911');
add('singleRack', 1.91, .62, .92, 'steelWhite', (g, L, B, H) => { g.mat('steelWhite'); legs(g, L, B, H * .8, .035); box(g, -L / 2, -B / 2, .34, L / 2, B / 2, .38); mattress(g, -L / 2 + .04, L / 2 - .04, -B / 2 + .03, B / 2 - .03, .38, 'blanket'); }, 'single iron berth');
add('sofaBerth', 1.95, .7, .98, 'velvetGreen', (g, L, B, H) => sofa(g, L, B, H, {cover: 'velvetGreen'}), 'sofa that makes a berth');
add('wardrobe', .79, .52, 1.98, 'mahogany', (g, L, B, H) => {
  box(g, -L / 2, -B / 2, .06, L / 2, B / 2 - .03, H - .06); box(g, -L / 2 + .02, -B / 2, 0, L / 2 - .02, B / 2 - .06, .07, .003); fronts(g, L, B / 2 - .03, .1, .42, 1, 1, 'mid'); fronts(g, L, B / 2 - .03, .43, H - .1, 1);
  g.mould([[0, -.07], [.012, -.06], [.03, -.03], [.045, -.022], [.045, 0], [0, 0]], [[-L / 2, -B / 2, H], [-L / 2, B / 2 - .03, H], [L / 2, B / 2 - .03, H], [L / 2, -B / 2, H]].reverse()); g.quad([-L / 2, -B / 2, H], [L, 0, 0], [0, B - .03, 0], {step: 9});
  g.mat('mirror'); g.quad([L / 2 - .13, B / 2 - .010, .62], [-(L - .26), 0, 0], [0, 0, H - .9], {step: 9});
}, 'wardrobe with mirror');
add('wc', .48, .74, .88, 'enamel', (g, L, B, H) => {
  const ring = (rx, ry, y, z) => Array.from({length: 18}, (_, i) => { const t = i / 18 * 2 * Math.PI; return [rx * Math.cos(t), y + ry * Math.sin(t), z]; });
  g.loft([ring(.12, .17, .06, 0), ring(.1, .14, .05, .1), ring(.13, .17, .07, .26), ring(.19, .25, .09, .38), ring(.19, .25, .09, .4), ring(.13, .19, .09, .4), ring(.08, .1, .07, .26)], {closeU: true, creaseRow: [3, 4, 5]});
  g.mat('mahogany'); g.loft([ring(.195, .255, .09, .4), ring(.2, .26, .09, .412), ring(.195, .255, .09, .43), ring(.135, .185, .09, .43), ring(.13, .18, .09, .4)], {closeU: true});
  g.at(place(0, -.14, .43, 0), () => box(g, -.19, -.03, 0, .19, .0, H - .44, .012));
  g.mat('brass'); g.tube([[0, -.09, .3], [0, -B / 2 + .06, .3], [0, -B / 2 + .04, .33], [0, -B / 2 + .04, H - .03], [0, -B / 2 - .01, H]], .016, 6); // from the wall into the pan
}, 'pan with mahogany seat');
add(['cabinet', 'dresser'], 1.09, .51, 1.17, 'mahogany', (g, L, B, H) => {
  g.mat('mahoganyDark'); box(g, -L / 2 + .02, -B / 2, 0, L / 2 - .02, B / 2 - .06, .054, .004); g.mat('mahogany'); box(g, -L / 2, -B / 2, .05, L / 2, B / 2 - .03, .86); fronts(g, L, B / 2 - .03, .08, .62, 2); fronts(g, L, B / 2 - .03, .64, .84, 2, 1, 'mid'); g.mat('mahoganyDark'); box(g, -L / 2 - .012, -B / 2, .86, L / 2 + .012, B / 2, .89);
  g.mat('mahogany'); box(g, -L / 2 + .02, -B / 2, .89, L / 2 - .02, -B / 2 + .03, H, .01); jars(g, L * .7, .89, -.1, 5, .032, .14, ['china', 'glass']);
}, 'case of drawers and cupboards');
add(['shelves', 'pantry', 'books', 'cafeStand', 'sorting'], 1.24, .5, 1.85, 'pine', (g, L, B, H) => {
  const z = rack(g, L, B, H, 5, 'pine'); g.mat('pine'); box(g, -L / 2, -B / 2, 0, L / 2, -B / 2 + .015, H, .002);
  z.slice(0, 4).forEach((v, i) => { if (i % 2) jars(g, L * .92, v, .02, 7, .055, .2, ['china', 'china', 'copper']); else { g.mat('linen'); for (let k = 0; k < 3; k++) box(g, -L / 2 + .06 + k * L / 3, -B / 2 + .05, v, -L / 2 - .04 + (k + 1) * L / 3, B / 2 - .06, v + .12 + .05 * ((k + i) % 2), .02); } });
}, 'open shelves; the contents are invented');
add('boxes', 1.15, .73, .95, 'pine', (g, L, B, H) => { crate(g, -L / 2 + .02, -B / 2 + .02, 0, 0, B / 2 - .02, H * .55); crate(g, .03, -B / 2 + .02, 0, L / 2 - .02, B / 2 - .04, H * .48); crate(g, -L / 2 + .1, -B / 2 + .05, H * .56, .12, B / 2 - .08, H); crate(g, .18, -B / 2 + .06, H * .49, L / 2 - .08, B / 2 - .1, H * .86); }, 'cases; the contents are invented');
add(['desk', 'writing', 'chart', 'counter', 'wireless'], 1.32, .97, 1.19, 'mahogany', (g, L, B, H) => {
  const h = .76; for (const x of [-L / 2, L / 2 - .4]) { g.mat('mahogany'); box(g, x + .015, -B / 2 + .035, 0, x + .385, B / 2 - .08, .034, .004); box(g, x, -B / 2 + .02, .03, x + .4, B / 2 - .06, h - .03); g.at(place(x + .2, 0, 0), () => fronts(g, .4, B / 2 - .06, .06, h - .05, 1, 4, 'mid')); }
  g.mat('mahogany'); box(g, -L / 2 - .01, -B / 2, h - .03, L / 2 + .01, B / 2, h); g.mat('leather'); g.quad([-L / 2 + .12, -B / 2 + .3, h + .002], [L - .24, 0, 0], [0, B - .4, 0], {step: 9});
  g.mat('mahogany'); box(g, -L / 2, -B / 2, h, L / 2, -B / 2 + .24, H, .01); fronts(g, L, -B / 2 + .24, h + .02, H - .02, 4, 2, 'mid'); g.mat('linen'); box(g, -.12, .06, h, .1, .34, h + .008, .002); g.mat('brass'); g.at(place(.28, -.05, h), () => g.turn([[0, 0], [.05, 0], [.05, .02], [.015, .03], [.03, .07]], 8));
}, 'pedestal desk');
add('bath', 1.62, .66, .74, 'enamel', (g, L, B, H) => {
  const ring = (k, z) => Array.from({length: 28}, (_, i) => { const t = i / 28 * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), e = .55; return [Math.sign(c) * Math.abs(c) ** e * (L / 2 - k), Math.sign(s) * Math.abs(s) ** e * (B / 2 - k), z]; }), h = H * .86;
  g.loft([ring(.12, .1), ring(.05, .22), ring(.03, h - .05), ring(0, h - .03), ring(0, h), ring(.05, h), ring(.065, h - .06), ring(.1, .3), ring(.16, .2), ring(.33, .19)], {closeU: true, creaseRow: [3, 5]});
  g.quad([-L / 2 + .33, -.02, .19], [L - .66, 0, 0], [0, .04, 0], {step: 9}); g.mat('enamel'); for (const x of [-L / 2 + .3, L / 2 - .3]) box(g, x - .04, -B / 2 + .12, 0, x + .04, B / 2 - .12, .14);
  g.mat('brass'); for (const y of [-.08, .08]) g.tube([[-L / 2 + .02, y, .35], [-L / 2 - .01, y, H], [-L / 2 + .12, y, H - .02]], .014, 6);
}, 'enamelled bath');
add(['toiletTable', 'salonStand'], .87, .46, 1.86, 'mahogany', (g, L, B, H) => {
  const h = .76; legs(g, L, B, h, .04, .01); box(g, -L / 2, -B / 2, h - .16, L / 2, B / 2 - .02, h - .02); fronts(g, L, B / 2 - .02, h - .15, h - .03, 2, 1, 'mid'); g.mat('mahoganyDark'); box(g, -L / 2 - .012, -B / 2, h - .02, L / 2 + .012, B / 2, h);
  g.mat('mahogany'); for (const x of [-L / 2 + .06, L / 2 - .09]) box(g, x, -B / 2 + .02, h, x + .03, -B / 2 + .05, H - .2, .006); const r = range(0, Math.PI, 12), F = (k, y) => [[-L / 2 + .12 + k, y, h + .1 + k], [L / 2 - .12 - k, y, h + .1 + k], ...r.map(t => [Math.cos(t) * (L / 2 - .12 - k), y, H - .28 + Math.sin(t) * (.26 - k)])];
  g.loft([F(-.03, -B / 2 + .03), F(-.03, -B / 2 + .055), F(.01, -B / 2 + .055)], {closeU: true, creaseRow: [1], flip: true, both: true}); g.mat('mirror'); const m = F(.0, -B / 2 + .048), c = g.vertex([0, -B / 2 + .048, H - .5], [0, 1, 0], [.5, .5]), v = m.map(p => g.vertex(p, [0, 1, 0], [p[0], p[2]])); v.forEach((a, i) => g.tri(c, v[(i + 1) % v.length], a));
  jars(g, L * .6, h, .05, 4, .025, .1, ['glass', 'china']);
}, 'dressing table with mirror');
add('settee', 1.73, .71, .98, 'velvetRed', (g, L, B, H) => sofa(g, L, B, H, {cover: 'velvetRed'}), 'sofa. Colour is a guess');
add(['sofa', 'suiteBench', 'suiteSofa', 'silk', 'palmSofa'], 1.55, .6, .98, 'velvetRose', (g, L, B, H) => sofa(g, L, B, H, {cover: 'velvetRose'}), 'sofa. Colour is a guess');
add(['settle', 'divan', 'slats', 'plinth', 'gymBench'], 1.92, .61, .99, 'oak', (g, L, B, H) => sofa(g, L, B, H, {cover: 'leatherBrown', wood: 'oak', arms: false}), 'wall settee');
add('spindle', .48, .48, .9, 'oak', (g, L, B, H) => chair(g, L, B, H, {wood: 'oak', back: 'slats'}), 'plain wooden chair, after the photograph of Olympic third-class dining saloon');
add(['swivel', 'fixed'], .46, .44, .92, 'mahogany', (g, L, B, H) => chair(g, L, B, H, {foot: 'swivel', cover: 'leatherRed', back: 'splat'}), 'revolving chair');
add(['rose', 'carmine', 'salonChair', 'shieldChair', 'suiteSideChair', 'host'], .52, .52, .94, 'mahogany', (g, L, B, H) => chair(g, L, B, H, {cover: 'velvetRose', back: 'cover'}), 'upholstered chair');
add(['saloon', 'cane'], .55, .54, .92, 'mahogany', (g, L, B, H) => chair(g, L, B, H, {cover: 'velvetGreen', back: 'cane', arms: true}), 'arm chair with cane back');
add(['morocco', 'armchair'], .64, .62, .94, 'oak', (g, L, B, H) => chair(g, L, B, H, {wood: 'oak', cover: 'leatherBrown', back: 'cover', arms: true}), 'leather arm chair');
add(['palmChair', 'wickerSide', 'wickerArm', 'recliner'], .54, .51, .88, 'wicker', basketChair, 'wicker chair');
add(['cards', 'tea', 'low', 'table', 'promTable'], .68, .66, .78, 'mahogany', (g, L, B, H) => table(g, L, B, H, {}), 'small table');
add(['palmTea', 'cafe', 'cafeRound', 'round', 'oval', 'parlourTable'], .9, .9, .8, 'mahogany', (g, L, B, H) => table(g, L, B, H, {round: true, foot: 'pillar'}), 'round table');
add(['cover2', 'cover3', 'cover4', 'cover5', 'cover6', 'square4', 'pair', 'four', 'six', 'eight'], .9, .8, .82, 'linen', (g, L, B, H) => { table(g, L, B, H * .92, {cloth: true, foot: 'legs'}); places(g, L, B, H * .92, 1); }, 'dining table with cloth');
add(['mess', 'staffTable'], 2.5, .95, .8, 'pine', (g, L, B, H) => { table(g, L, B, H, {wood: 'pine', foot: 'trestle'}); g.mat('scrubbed'); }, 'scrubbed mess table');
add(['refectory9', 'refectory11'], 5.8, .76, .8, 'pine', (g, L, B, H) => { table(g, L, B, H, {wood: 'oak', top: 'linen', foot: 'trestle'}); places(g, L, B, H, 9); }, 'long table laid for a meal');
add(['service5', 'service6', 'service7', 'service8', 'service10', 'serviceHead'], 4.6, .88, .8, 'linen', (g, L, B, H) => { table(g, L, B, H, {cloth: true, foot: 'pillar'}); places(g, L, B, H, 7); }, 'long table with cloth, after the photograph of Olympic second-class saloon');
add(['worktop', 'block', 'tools'], 2.1, .8, .92, 'scrubbed', (g, L, B, H) => { g.mat('scrubbed'); box(g, -L / 2, -B / 2, H - .07, L / 2, B / 2, H); g.mat('steelWhite'); legs(g, L, B, H - .07, .06); box(g, -L / 2 + .04, -B / 2 + .04, .22, L / 2 - .04, B / 2 - .04, .25, .004); jars(g, L * .7, .25, 0, 5, .11, .22, ['copper', 'enamel', 'copper']); }, 'work table');
add('sink', 1.77, .84, 1.31, 'enamel', (g, L, B, H) => { g.mat('enamel'); box(g, -L / 2, -B / 2, .55, L / 2, B / 2, .62, .01); for (const [a, b] of [[-L / 2, -L / 2 + .05], [-.025, .025], [L / 2 - .05, L / 2]]) box(g, a, -B / 2, .6, b, B / 2, .9); for (const y of [-B / 2, B / 2 - .05]) box(g, -L / 2, y, .6, L / 2, y + .05, .9); g.mat('steelWhite'); legs(g, L, B, .56, .05); g.mat('brass'); for (const x of [-L / 4, L / 4]) g.tube([[x, -B / 2 + .02, .9], [x, -B / 2 + .02, H - .1], [x, -B / 2 + .2, H - .05], [x, -B / 2 + .24, H - .16]], .015, 6); }, 'double sink');
add('luggage', 1.26, .69, 1.17, 'trunkHide', (g, L, B, H) => { const trunk = (x, y, z, l, w, h, m) => { g.mat(m); box(g, x - l / 2, y - w / 2, z, x + l / 2, y + w / 2, z + h, .015); g.mat('brass'); for (const k of [-.33, .33]) box(g, x + k * l - .02, y - w / 2 - .006, z, x + k * l + .02, y + w / 2 + .006, z + h + .006, .003); }; trunk(0, 0, 0, L * .96, B * .92, H * .48, 'trunkHide'); trunk(-.2, .02, H * .49, L * .6, B * .8, H * .3, 'leatherBrown'); trunk(.36, 0, H * .49, L * .34, B * .7, H * .36, 'canvas'); trunk(-.24, 0, H * .79, L * .44, B * .6, H * .2, 'trunkHide'); }, 'trunks; invented');
add('mailbags', 1.17, .67, 1.12, 'mailBag', (g, L, B, H) => { for (const [x, y, z, t] of [[-.3, -.14, 0, .1], [-.28, .16, 0, -.1], [.28, -.13, 0, .05], [.3, .17, 0, -.12], [-.1, 0, .3, .2], [.25, .02, .32, -.2], [-.3, -.04, .56, .1], [.1, .03, .62, .4]]) sack(g, x * L * .9, y, z * H, .58, .34, .36, t, 'mailBag'); }, 'mail sacks; number invented');
add(['sacks', 'fuel'], 1.23, .76, .89, 'sacking', (g, L, B, H) => { for (const [x, y, z, t] of [[-.27, -.18, 0, .1], [-.27, .19, 0, 0], [.27, -.18, 0, 0], [.27, .18, 0, .1], [-.2, 0, .3, .3], [.24, .02, .3, 1.5], [0, 0, .58, .1]]) sack(g, x * L, y, z * H, .64, .38, .3, t); }, 'sacks');
add(['tubs', 'oilCell'], 1.29, .76, 1.2, 'pine', (g, L, B, H) => { for (const [x, y, z] of [[-.32, 0, 0], [.32, 0, 0], [-.3, .01, .48], [.3, 0, .48]]) { g.mat('pine'); g.at(place(x * L * .8, y, z * H), () => { g.turn([[0, 0], [.23, 0], [.27, H * .24], [.24, H * .48], [0, H * .48]], 14); g.mat('iron'); for (const h of [.08, .4]) g.turn([[.245 + (h > .2 ? .005 : 0), h * H], [.262, h * H], [.262, h * H + .03], [.245, h * H + .03]], 14); }); } }, 'casks');
add(['basket', 'produce'], 1.3, .66, 1.1, 'basket', (g, L, B, H) => { const z = rack(g, L, B, H, 3); for (const v of z.slice(0, 3)) for (const x of [-.25, .25]) { g.mat('basket'); g.at(place(x * L, 0, v), () => g.turn([[0, 0], [.2, 0], [.27, .16], [.28, .18], [.24, .17]], 14)); g.mat('fruit'); g.at(place(x * L, 0, v + .1), () => g.turn([[.24, 0], [.17, .07], [0, .1]], 12)); } }, 'baskets of fruit and vegetables');
add(['provisions', 'bottles'], 1.6, .56, 1.85, 'scrubbed', (g, L, B, H) => { const z = rack(g, L, B, H, 6); z.slice(0, 5).forEach((v, i) => { for (const y of [-.12, .1]) jars(g, L * .94, v, y, 12, .045, .24, i % 2 ? ['enamel', 'copper', 'china'] : ['velvetGreen', 'leatherBrown']); }); }, 'racks of bottles and tins');
add('hanging', 1.85, .73, 1.89, 'galvanised', (g, L, B, H) => { g.mat('galvanised'); for (const y of [-.2, .2]) { g.tube([[-L / 2, y, H], [L / 2, y, H]], .018, 6); for (const x of [-L / 2 + .02, L / 2 - .02]) g.tube([[x, y, 0], [x, y, H]], .02, 6); } for (let i = 0; i < 5; i++) for (const y of [-.2, .2]) { g.mat('galvanised'); g.tube([[-L / 2 + L * (i + .5) / 5, y, H - .13], [-L / 2 + L * (i + .5) / 5, y, H]], .005, 4); g.mat('meat'); g.at(place(-L / 2 + L * (i + .5) / 5, y, H - 1.0), () => g.turn([[0, 0], [.09, .05], [.13, .25], [.1, .6], [.04, .86], [0, .9]], 9)); } }, 'hung meat');
add(['ventilator', 'apparatus', 'condenserBank', 'alternator', 'dynamo', 'roaster', 'controller'], 1.45, .95, 1.6, 'steelGrey', (g, L, B, H) => {
  g.mat('steelGrey'); box(g, -L / 2, -B / 2, 0, L / 2, B / 2, .14, .02); const r = Math.min(H * .42, L * .36); g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [-L * .1, B * .22, .14 + r], flip: false}, () => g.turn([[0, 0], [r, 0], [r, B * .44], [r * .4, B * .46], [r * .36, B * .5], [0, B * .5]], 22)); box(g, L * .05, -B * .2, .14 + r, L / 2, B * .2, H, .02);
  g.mat('iron'); g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [L * .32, B / 2 - .02, .42], flip: false}, () => g.turn([[0, 0], [.17, 0], [.19, .04], [.19, .3], [.06, .34], [0, .34]], 16));
}, 'fan or motor set, simplified');
add(['feeder', 'powerBank'], .52, .43, 2.15, 'steelGrey', (g, L, B, H) => { g.mat('marble'); box(g, -L / 2 + .01, -.02, .2, L / 2 - .01, .02, H); g.mat('iron'); for (const x of [-L / 2, L / 2 - .04]) box(g, x, -B / 2, 0, x + .04, B / 2 - .15, H); for (const z of [1.75, 1.5]) { g.mat('brass'); g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [0, .05, z], flip: false}, () => g.turn([[0, 0], [.09, 0], [.09, .03]], 16)); } for (const x of [-.12, 0, .12]) { g.mat('copper'); box(g, x - .015, .02, .7, x + .015, .07, 1.2, .003); g.mat('dark'); g.tube([[x, .06, 1.2], [x, .13, 1.28]], .012, 6, {caps: true}); } }, 'switchboard panel');
add('tank', 1.92, 1.47, 2, 'steelGrey', (g, L, B, H) => { box(g, -L / 2, -B / 2, .12, L / 2, B / 2, H, .03); g.mat('iron'); for (const z of [.7, 1.4]) box(g, -L / 2 - .02, -B / 2 - .02, z, L / 2 + .02, B / 2 + .02, z + .05, .006); legs(g, L, B, .14, .12); }, 'riveted tank');
add('strongbox', .83, .68, 1.45, 'winePaint', (g, L, B, H) => { box(g, -L / 2 + .03, -B / 2 + .03, 0, L / 2 - .03, B / 2 - .07, .064, .004); box(g, -L / 2, -B / 2, .06, L / 2, B / 2 - .04, H, .02); box(g, -L / 2 + .05, B / 2 - .05, .12, L / 2 - .05, B / 2 - .01, H - .06, .014); knob(g, .12, B / 2 - .01, H * .55, .04); }, 'safe');
add(['oven', 'range9', 'range10', 'grill'], 1.55, 1.05, 1.75, 'iron', (g, L, B, H) => { const h = Math.min(.9, H * .6); g.mat('iron'); box(g, -L / 2, -B / 2, 0, L / 2, B / 2, h, .012); g.mat('steelBright'); box(g, -L / 2 - .01, -B / 2 - .01, h, L / 2 + .01, B / 2 + .01, h + .03, .006); g.mat('iron'); fronts(g, L, B / 2, .1, h - .06, 3); box(g, -L / 2, -B / 2, h, L / 2, -B / 2 + .3, H, .012); g.mat('steelBright'); g.tube([[-L / 2 + .05, B / 2 + .07, h - .03], [L / 2 - .05, B / 2 + .07, h - .03]], .016, 6); for (const x of [-L / 2 + .1, L / 2 - .1]) g.tube([[x, B / 2 - .01, h - .03], [x, B / 2 + .07, h - .03]], .01, 5); g.mat('copper'); for (const x of [-.3, 0, .3]) g.at(place(x * L, .15, h + .03), () => g.turn([[0, 0], [.13, 0], [.14, .16], [.125, .16]], 14)); }, 'cooking range');
add('boilerPot', .95, .93, 1.45, 'copper', (g, L, B, H) => { g.turn([[0, .14], [.36, .14], [.42, .3], [.42, .85], [.44, .87], [.44, .9], [.3, 1.02], [.05, 1.08], [0, 1.08]], 22); g.mat('iron'); for (const t of [0, 2.1, 4.2]) g.tube([[.36 * Math.cos(t), .36 * Math.sin(t), 0], [.36 * Math.cos(t), .36 * Math.sin(t), .2]], .03, 6); g.tube([[0, -B / 2 + .03, .3], [0, -B / 2 + .03, H]], .03, 8); }, 'steam boiler');
add('iceCans', 1.72, .94, 1, 'galvanised', (g, L, B, H) => { for (let i = 0; i < 5; i++) for (const y of [-.24, .24]) box(g, -L / 2 + L * i / 5 + .02, y - .2, 0, -L / 2 + L * (i + 1) / 5 - .02, y + .2, H, .012); }, 'ice cans');
add('ironPost', .19, .19, 2.2, 'steelWhite', (g, L, B, H) => g.turn([[0, 0], [L / 2, 0], [L / 2, .03], [.06, .08], [.055, H - .12], [L / 2 * .9, H - .02], [L / 2, H]], 14), 'iron pillar');
add(['pier', 'arabesque', 'fluted'], .37, .37, 2.06, 'oak', (g, L, B, H) => { box(g, -L / 2, -B / 2, 0, L / 2, B / 2, .16, .012); box(g, -L / 2 + .02, -B / 2 + .02, .16, L / 2 - .02, B / 2 - .02, H - .16, .012); box(g, -L / 2, -B / 2, H - .16, L / 2, B / 2, H, .02); }, 'cased pillar');
add(['plant', 'posy'], .6, .6, 1.6, 'leaf', (g, L, B, H) => { g.mat('terracotta'); g.turn([[0, 0], [.13, 0], [.18, .3], [.2, .33], [.16, .33]], 14); g.mat('leaf'); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = L * (.32 + .18 * (i % 3) / 2), h = H * (.62 + .38 * ((i * 7) % 5) / 5), c = Math.cos(a), s = Math.sin(a), P = [[0, .3, .008], [.35, h * .8, .03], [.7, h, .035], [1, h * .86, .004]]; g.loft([-1, 1].map(k => P.map(([u, z, w]) => [c * r * u - s * w * k, s * r * u + c * w * k, z])), {both: true}); } }, 'potted palm', false);
add('lathe', 2.49, .99, 1.45, 'steelGrey', (g, L, B, H) => { for (const x of [-L / 2 + .1, L / 2 - .4]) box(g, x, -.2, 0, x + .3, .2, .75, .02); box(g, -L / 2 + .05, -.16, .75, L / 2 - .05, .16, .86, .01); box(g, -L / 2 + .05, -.2, .86, -L / 2 + .55, .2, H - .2, .03); box(g, L / 2 - .5, -.12, .86, L / 2 - .25, .12, 1.15, .02); g.mat('steelBright'); g.tube([[-L / 2 + .5, 0, 1.03], [L / 2 - .5, 0, 1.03]], .04, 10); }, 'lathe');
add('deckchairs', 1.88, .66, 1.46, 'teakTrim', (g, L, B, H) => { for (let i = 0; i < 9; i++) box(g, -L / 2, -B / 2 + .03, .02 + i * H / 9, L / 2, B / 2 - .03, .02 + (i + .72) * H / 9, .02); for (const x of [-L * .3, L * .3]) box(g, x - .03, -B / 2 + .05, 0, x + .03, B / 2 - .05, H * .96, .004); }, 'folded deck chairs, on battens');
add('buffet', 1.56, .61, 2.3, 'mahogany', (g, L, B, H) => { T.cabinet.draw(g, L, B, 1.1); g.mat('mahogany'); for (const x of [-L / 2 + .03, L / 2 - .08]) box(g, x, -B / 2, .89, x + .05, -B / 2 + .1, H); box(g, -L / 2, -B / 2, H - .1, L / 2, -B / 2 + .14, H, .02); g.mat('mirror'); g.quad([L / 2 - .1, -B / 2 + .035, 1.0], [-(L - .2), 0, 0], [0, 0, H - 1.15], {step: 9}); }, 'sideboard with mirror');
add(['hearth', 'parlourHearth'], 2.38, .62, 2.5, 'marble', (g, L, B, H) => { for (const x of [-L / 2, L / 2 - .4]) box(g, x, -B / 2, 0, x + .4, B / 2 - .2, 1.15, .015); box(g, -L / 2 - .04, -B / 2, 1.15, L / 2 + .04, B / 2 - .1, 1.28, .02); g.mat('soot'); g.quad([L / 2 - .4, -B / 2 + .02, 0], [-(L - .8), 0, 0], [0, 0, 1.15], {step: 9}); g.mat('mahogany'); box(g, -L / 2 + .1, -B / 2, 1.28, L / 2 - .1, -B / 2 + .1, H, .02); g.mat('mirror'); g.quad([L / 2 - .3, -B / 2 + .103, 1.4], [-(L - .6), 0, 0], [0, 0, H - 1.55], {step: 9}); }, 'fireplace');
add('case', 1, .6, 1, 'steelWhite', (g, L, B, H) => { box(g, -L / 2, -B / 2, .05, L / 2, B / 2, H, .015); fronts(g, L, B / 2, .1, H - .06, 2); }, 'shape not known, shown as a plain case');

// Most basins were filled by hand from a can: no pipe comes to them, and BL24990/053, a cabin of
// Olympic's third class, shows one without a tap. A basin has taps only where a tap of the
// network stands (crew/runs/plumbing-fresh.json). Row 16 of briefs/ledger.md.
let TAPS = null;
export const tapped = (x, y, z) => (TAPS ??= [...listOf('plumbing-fresh').values()].filter(e => e.id.startsWith('fresh/tap/') && e.at)).some(({at}) => Math.hypot(at[0] - x, at[1] - y) < .5 && at[2] > z - .1 && at[2] < z + 1.7);
// Declare the drawing for a plan symbol the first time it is wanted.
export function furnish(s, i, z, turn = i.angle ?? 0) {
  if (i.kind === 'cable') return; // the plan's sign for the cable in the chain locker: cargo.mjs lays the cable itself there
  if (sanitary(s, i, z)) return; // basins, baths, closets, sinks: sanitary.mjs
  if (i.kind === 'wash' && !tapped(i.x, i.y, z)) i = {...i, kind: 'washByHand'};
  const t = T[i.kind] ?? T.case, id = 'furnish/' + (T[i.kind] ? i.kind : 'case');
  if (!s.kinds?.byId.has('kind/' + id)) s.kind(id, {label: T[i.kind] ? i.kind.replace(/([A-Z])/g, ' $1').replace(/\d+$/, '').toLowerCase().replace(/^./, c => c.toUpperCase()) : 'Fitting', material: t.material, evidence: SURVEY + t.note, status: 'inferred', solid: t.solid}, g => { g.step = 9; t.draw(g, t.L, t.B, t.H); });
  const f = (v, k) => v ? Math.min(2.2, Math.max(.45, v / k)) : 1;
  // Table symbols carry the height of what stood on them. Keep tables low.
  const tall = t.H < .85 && i.height > 1 ? 1 : f(i.height, t.H);
  s.put(id, i.x, i.y, z, turn, {scale: [f(i.length, t.L), f(i.breadth, t.B), tall]});
}
export const drawn = Object.keys(T);
