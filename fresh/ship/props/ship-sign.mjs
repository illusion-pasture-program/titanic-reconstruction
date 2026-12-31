// Every sign of the ship: lit box, brass plate, enamelled plate, board of cabin
// numbers, painted words, loose brass letters, small board at a class limit, framed
// notice. Page: crew/props/ship-sign.md. Words and places are not here: signs-rule.mjs.
//
// Axes: x out of the wall or towards the reader, y to the reader's RIGHT, z up. Origin
// on the wall behind the middle of the sign; of a lit box, the middle of the box, and it
// hangs on stems `hang` long over its top. A box is read from both sides.
//
// The letters of all signs but the loose and the painted ones lie on one small sheet
// (ship-sign.py). A line of them is cut into upright strips, one for each letter, so that
// nothing lies on anything and nothing can flicker.
import {readFileSync} from 'node:fs';
import {addMaterial, place} from '../core.mjs';
import {setType} from './_type.mjs';
import {paper} from './_papers.mjs';

const L = JSON.parse(readFileSync(new URL('./ship-sign-letters.json', import.meta.url), 'utf8'));
const PI = Math.PI, CELL = [20, 26], CAP = 20, FOOT = 3, COLS = 12, FULL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&’-.snr', FEW = 'ABCDEFG0123456789TO-', SMALL = {s: 'ST', n: 'ND', r: 'RD'};
// Rows of the sheet, breadth of a stroke and the gap after it in heights of a letter, from Rau's sign.
// White: heavy, close, hardly a gap between two words, as on the boxes of Rau 1911 and H1580.
const SETS = {white: {row: 0, weight: .215, gap: .085, space: .19, signs: FULL}, brass: {row: 4, weight: .19, gap: .24, space: .42, signs: FULL}, board: {row: 8, weight: .15, gap: .14, space: .34, signs: FEW}};
// 1ST CLASS: the raised letters are one sign of the sheet.
export const spell = t => [...t.toUpperCase().replace(/\b1ST\b/g, '1s').replace(/\b2ND\b/g, '2n').replace(/\b3RD\b/g, '3r')];
const middle = c => SMALL[c] ? (L[SMALL[c][0]][0] + L[SMALL[c][1]][0] + .30) * .44 : L[c]?.[0];
export const known = t => spell(t).every(c => c === ' ' || middle(c) !== undefined);
const adv = (c, S) => c === ' ' ? S.space : middle(c) + S.weight + S.gap;
// Length of a line in heights of its letters.
const TALL = 1.35, isTall = t => /^[A-G] DECK E/.test(t);
export const length = (t, set = 'white') => spell(t).reduce((n, c) => n + adv(c, SETS[set]), -SETS[set].gap) + (set === 'white' && isTall(t) ? (TALL - 1) * (middle(t[0]) + SETS.white.weight) : 0);

// Sizes in metres, from the photographs named in crew/props/ship-sign.md.
// Two lit boxes. In a hall: RMG 20500 through its fitted camera (crew/photos/rmg-20500.json);
// both boxes there are about .35 long whatever they say, and the words are spaced to fill .84
// to .9 of it. The letter of the deck before DECK ELEVATOR is 1.35 times as high (TALL). On the open deck, `open`: H1580, the larger case; its letters are .046 high and
// narrower than ours, so ours are kept to .040 to stay in its .50.
export const BOX = {rim: .011, stem: .0065, hall: {cap: .034, high: .112, deep: .11, long: .35, fill: .90}, open: {cap: .040, high: .17, deep: .17, long: .50, fill: .92}};
export const caseOf = ({open}) => open ? BOX.open : BOX.hall;
export const PLATE = {cap: .0205, high: .062, end: .034, thick: .0045};
// 'C' DECK in a dark moulded frame, RMG 20667 (Aquitania): plate 2.25 letters high, the frame
// .45 of a letter broad. The size itself is not known; .034 is inferred.
export const DECK = {cap: .034, plate: 2.25, end: .022, frame: .0155};
const quoted = t => t.replace(/^([A-G]) /, '’$1’ ');
export const BOARD = {cap: .030, line: .050, pad: .030, frame: .020};
// The height of the loose letters is inferred, .043 to .054: brief, section 3. The gaps are
// those of Titanic's panel, .23 between the letters; between its C and D there is no wider one.
export const LOOSE = {cap: .050, gap: .24, space: .10, line: 1.62, thick: .0042};
export const PAINTED = {cap: .026};
export const BAR = {wide: .35, high: .34, thick: .016};
export const NOTICE = {wide: .26, high: .36, frame: .022};
// How far off a sign can be read: a metre for each 4 mm of its letters, by lamplight.
export const readable = ({kind, open}) => ({box: caseOf({open}).cap, plate: PLATE.cap, deck: DECK.cap, enamel: .024, board: BOARD.cap, letters: LOOSE.cap, painted: PAINTED.cap, bar: .03, notice: .004}[kind]) / .004;
// Breadth and height of a sign.
export function sizeOf({kind, text = '', lines, open}) {
  const T = lines ?? [text], most = (set, cap) => Math.max(...T.map(t => length(t, set))) * cap;
  if (kind === 'box') { const B = caseOf({open}); return {w: Math.max(B.long, most('white', B.cap) / B.fill), h: B.high}; }
  if (kind === 'plate') return {w: most('brass', PLATE.cap) + 2 * PLATE.end, h: PLATE.high};
  if (kind === 'deck') return {w: length(quoted(T[0]), 'brass') * DECK.cap + 2 * (DECK.end + DECK.frame), h: DECK.plate * DECK.cap + 2 * DECK.frame};
  if (kind === 'enamel') return {w: most('white', .024) + .036, h: .046};
  if (kind === 'board') return {w: most('board', BOARD.cap) + 2 * (BOARD.pad + BOARD.frame), h: T.length * BOARD.line + .024 + 2 * BOARD.frame};
  if (kind === 'letters') return {w: Math.max(...T.map(looseLong)) * LOOSE.cap, h: LOOSE.cap * (T.length > 1 ? 1 + LOOSE.line * (T.length - 1) : sizeIn(T[0], 0))};
  if (kind === 'painted') return {w: most('white', PAINTED.cap), h: PAINTED.cap * (1.6 * T.length - .6)};
  if (kind === 'bar') return {w: BAR.wide, h: BAR.high};
  if (kind === 'notice') return {w: NOTICE.wide, h: NOTICE.high};
  throw Error(`no sign of the kind ${kind}`);
}

// The loose letters. C, D and E are traced from Titanic's own; the rest are put together from
// their parts and inferred: ship-sign-loose.py. The letter of the deck, standing alone, is a size
// larger, as on Titanic's panel and in B DECK ELEVATOR of RMG 20500.
const CUT = JSON.parse(readFileSync(new URL('./ship-sign-loose.json', import.meta.url), 'utf8')), LETTER = CUT.letters;
export const LOOSE_SIGNS = Object.keys(LETTER);
const sizeIn = (t, i) => i === 0 && t[1] === ' ' ? CUT.taller : 1;
const looseLong = t => [...t].reduce((n, c, i) => n + (c === ' ' ? LOOSE.space : LETTER[c].wide * sizeIn(t, i) + LOOSE.gap), -LOOSE.gap);

export default {
  name: 'ship-sign', label: 'Sign',
  evidence: 'Titanic: brass letters C DEC[K] raised from the wreck. Olympic: Rau, boat deck 1911 (2ND CLASS ENTRANCE); H1580 (1ST CLASS ENTRANCE); RMG 20500 (SMOKING ROOM, B DECK ELEVATOR); H1528 (HOIST); RMG 20508 (plate over a door); PROM DECK on a panel of the after stair. Sale of 1935, lots 355, 2608, 3207: boards of cabin numbers. crew/briefs/signs.md',
  status: 'sister', ship: 'Olympic',
  note: 'Form and letters after the photographs. Words and places carry a status of their own on each sign.',
  mount: 'wall', budget: 700, wear: 1, material: 'store/brass-satin',
  options: {form: 'plain', kind: 'box', text: '2ND CLASS ENTRANCE', lines: null, hang: .12, flat: false, dark: true, open: false},
  // A box is read across a hall, a plate from the door. Beyond 14 m only its body is left.
  forms: {near: {with: {form: 'near'}, at: 1.5, budget: 2400}, far: {with: {form: 'far'}, at: 14, budget: 200}},
  look: [0, 0, 0],
  photos: [
    {kinds: ['letters'], file: 'found/signs/cdeck.jpg', note: 'Titanic, raised from the wreck', light: 'lamp'},
    {kinds: ['letters'], file: 'found/survivors/ro_promdeck.jpg', note: 'Olympic, marks of PROM DECK on a panel', light: 'lamp'},
    {kinds: ['box'], file: 'greenwich/RMG-20500.jpg', crop: [166, 343, 294, 440], note: 'Olympic, B deck: RMG 20500', light: 'lamp'},
    {kinds: ['box'], file: 'harland-wolff/H1580.jpg', crop: [864, 167, 1080, 272], note: 'Olympic, A deck: H1580', light: 'lamp'},
    {kinds: ['plate'], file: 'found/passage-wall-lamp/olympic-h1528-commons-4865.jpg', crop: [1289, 607, 1630, 792], note: 'Olympic, HOIST: H1528', light: 'lamp'},
    {kinds: ['plate'], file: 'greenwich/RMG-20508.jpg', crop: [138, 418, 208, 456], note: 'Olympic, [...] GENERAL ROOM: RMG 20508', light: 'lamp'},
    {kinds: ['deck'], file: 'greenwich/RMG-20667.jpg', crop: [198, 390, 262, 464], note: 'Aquitania, C DECK in its frame: RMG 20667', light: 'lamp'}],
  // What is known of each kind by itself. Boards are proved by the sale of 1935; how one looked is not.
  statusOf: {letters: 'photograph (Titanic, C D E traced; the other letters inferred; height inferred, 43 to 54 mm)', box: 'sister (Olympic, photographed)', plate: 'sister (Olympic, photographed)', deck: 'similar (Aquitania, photographed); size inferred', enamel: 'similar', board: 'INFERRED form: known only from words in the sale list of 1935', painted: 'INFERRED', bar: 'sister (Olympic, Rau): board seen, words not read', notice: 'sister (Olympic, H1603): frame seen, words not read. The words here are composed by us from the law and the inquiry (props/_papers.mjs), not a surviving text'},

  draw(g, p) {
    const o = p.with, S = sizeOf(o), T = o.lines ?? [o.text], near = o.form === 'near', far = o.form === 'far';
    const go = () => ({box, plate, deck: deckPlate, enamel, board, letters: loose, painted, bar, notice})[o.kind](g, p, S, T, {near, far, ...o});
    // Let into the deck: its back down, its head away from the reader.
    if (o.flat) g.at({X: [0, 0, 1], Y: [0, 1, 0], Z: [-1, 0, 0], o: [0, 0, 0], flip: false}, go); else go();
  },
};

// The sheet as the last drawn object had it. trades/signs.mjs draws plates and boards straight
// into the ship with it, so that they cost no draw call of their own.
let last = null; export const sheetNow = () => last;
const pen = (p, set) => { const s = last = p.sheet('set'), S = SETS[set], blank = S.row * COLS + (set === 'board' ? 22 : 45), mat = set === 'brass' ? `${s.mat}/brass` : s.mat;
  if (set === 'brass') addMaterial(mat, {...s.material, rough: .2, known: 'Brass 70/30 of the store, letters cut and filled with black: H1528, Olympic'});
  const uv = (i, x, y) => s.uv(i % COLS * CELL[0] + x, Math.floor(i / COLS) * CELL[1] + y); return {...S, mat, material: s.material, uv, blank: uv(blank, 10, 13), cell: c => S.row * COLS + S.signs.indexOf(c)}; };
// A line of letters `cap` high on the band from z0 to z1, y0 to y1, at x; what is not letter is
// ground. `turned`: seen from behind, for the other face of a box.
function row(g, P, text, cap, x, y0, y1, z0, z1, turned = false) {
  const k = cap / CAP, tall = P.row === 0 && isTall(text), wide = (c, i) => (adv(c, P) + (tall && i === 0 ? (TALL - 1) * (adv(c, P) - P.gap) : 0)) * cap, all = spell(text).reduce((n, c, i) => n + wide(c, i), 0) - P.gap * cap, f = (z0 + z1) / 2 - cap / 2, lo = f - 2.5 * k, hi = f + CAP * k + 2.5 * k, s = turned ? -1 : 1;
  const put = (a, b, c, d, uv) => { if (b - a < 1e-6 || d - c < 1e-6) return; g.quad([x, s * a, c], [0, s * (b - a), 0], [0, 0, d - c], {step: 9, uv: (u, v) => uv ? uv(u * 1, v) : P.blank}); };
  let u = (y0 + y1) / 2 - all / 2, left = y0;
  if (tall) {
    // The letter of the deck in a column of its own, larger, about the same middle.
    const c = text[0], q = k * TALL, m = (z0 + z1) / 2, a = m - CAP * q / 2 - 2.5 * q, b = a + (CAP + 5) * q, i = P.cell(c), ink = Math.min((middle(c) + P.weight + .06) * cap * TALL, CELL[0] * q * .98), from = CELL[0] / 2 - ink / q / 2, e = u + wide(c, 0);
    if (a < z0 || b > z1 || u + ink > e) throw Error(`no room for the tall letter of ${text}`);
    put(y0, e, z0, a); put(y0, e, b, z1); put(y0, u, a, b); put(u, u + ink, a, b, (v, w) => P.uv(i, from + v / q, FOOT - 2.5 + w / q)); put(u + ink, e, a, b); left = u = e;
  }
  put(left, y1, z0, lo); put(left, y1, hi, z1); if (!tall) put(y0, u, lo, hi);
  for (const c of spell(text).slice(tall ? 1 : 0)) {
    const w = adv(c, P) * cap; if (c === ' ') { put(u, u + w, lo, hi); u += w; continue; }
    const i = P.cell(c); if (i < P.row * COLS) throw Error(`the sheet has no ${c} for ${text}`);
    const ink = Math.min((middle(c) + P.weight + .06) * cap, CELL[0] * k * .98), from = CELL[0] / 2 - ink / k / 2;
    put(u, u + ink, lo, hi, (a, b) => P.uv(i, from + a / k, FOOT - 2.5 + b / k)); const rest = Math.min(u + w, y1); put(u + ink, rest, lo, hi); u += w;
  }
  put(Math.min(u, y1), y1, lo, hi);
}

function box(g, p, S, T, {near, far, hang, open}) {
  const B = caseOf({open}), P = pen(p, 'white'), w = S.w / 2, h = S.h / 2, d = B.deep / 2, r = BOX.rim, lit = `${P.mat}/lit`;
  // Words spaced to .82 of the case (SMOKING ROOM, RMG 20500), a short one no wider than a third of a letter's height more.
  // Between two words of a hall box .43 of a letter is free (RMG 20500), on the open deck hardly more than between letters (H1580).
  const words = open ? 0 : .13; P.space += words;
  const all = (length(T[0]) + words * (T[0].split(' ').length - 1)) * B.cap, more = Math.max(0, Math.min(.33, (S.w * .82 - all) / B.cap / (spell(T[0]).length - 1))); P.gap += more; P.space += more;
  addMaterial(lit, {...P.material, tint: [1.05, .93, .74], kind: 'lamp', glow: 1, known: 'White glass with a lamp behind, black letters on it: Rau 1911, RMG 20500, Olympic. Colour of the light: LOOK.md'});
  g.step = 9; g.mat('store/grey-paint'); const bev = near ? {bevel: .003} : {};
  // Case: top, foot and ends, and the rim that holds the glass on both sides.
  g.box([-d, -w, h - r], [d, w, h], bev); g.box([-d, -w, -h], [d, w, -h + r], bev); for (const s of [-1, 1]) g.box([-d, s > 0 ? w - r : -w, -h + r], [d, s > 0 ? w : -w + r, h - r], {skip: '-z+z'});
  g.mat(lit); for (const t of [false, true]) row(g, P, T[0], B.cap, t ? -d + .005 : d - .005, -w + r, w - r, -h + r, h - r, t);
  g.lamp([0, 0, 0], [1, .74, .46], .9, .03, {joint: [0, w * .55, h + hang]});
  if (far) return;
  g.mat('store/brass-dull'); const n = near ? 14 : 6;
  for (const s of [-1, 1]) g.at(place(0, s * w * .55, h), () => { g.turn([[BOX.stem, hang - .004], [BOX.stem, .006], [.016, .006], [.018, 0]].reverse(), n); g.turn([[.019, hang - .012], [.032, hang - .006], [.032, hang]], n); });
  // Knob under the door of the case, and one on its end: RMG 20500.
  const knob = [[0, .016], [.006, .015], [.008, .009], [.004, .005], [.004, 0]].reverse();
  g.at({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [0, 0, -h], flip: false}, () => g.turn(knob, n)); g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [0, -w, 0], flip: false}, () => g.turn(knob, n));
}

function outline(w, h, c, e) { const a = w - e, b = h - e, k = Math.max(.002, c - e * .45); return [[-a, -b + k], [-a + k, -b], [a - k, -b], [a, -b + k], [a, b - k], [a - k, b], [-a + k, b], [-a, b - k]]; }
function plate(g, p, S, T, {near, far}) {
  const P = pen(p, 'brass'), w = S.w / 2, h = S.h / 2, x = PLATE.thick, c = .020, band = PLATE.cap * .64, inner = w - PLATE.end + .006; g.step = 9;
  if (far) { g.mat(P.mat); row(g, P, T[0], PLATE.cap, x, -inner, inner, -band, band); g.mat('store/brass-polished'); g.quad([x, -w, band], [0, 2 * w, 0], [0, 0, h - band]); g.quad([x, -w, -h], [0, 2 * w, 0], [0, 0, h - band]); for (const s of [-1, 1]) g.quad([x, s > 0 ? inner : -w, -band], [0, w - inner, 0], [0, 0, 2 * band]); return; }
  const R = outline(w, h, c, 0);
  // It laps over the rest by a hair, or the wall shines through the joint.
  g.mat(P.mat); row(g, P, T[0], PLATE.cap, x + .0001, -inner - .0004, inner + .0004, -band - .0004, band + .0004);
  // The rest of the face round the band of letters: the same bare piece of the sheet, or the band shines otherwise than its rim.
  const lift = d => ([y, z]) => [d, y, z], bare = {uv: () => P.blank};
  g.fill([[-inner, band], [inner, band], [inner, h], [-inner, h]], lift(x), bare); g.fill([[-inner, -h], [inner, -h], [inner, -band], [-inner, -band]], lift(x), bare);
  for (const s of [1, -1]) { const e = [[inner, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [inner, h]].map(([y, z]) => [s * y, z]); g.fill(s > 0 ? e : e.reverse(), lift(x), bare); }
  g.mat('store/brass-polished');
  // Its sides, and the edge rubbed round by years of cloths, which catches the light.
  const E = outline(w + .0012, h + .0012, c, 0); g.loft([[E, 0], [E, x - .0014], [R, x]].map(([l, d]) => [...l, l[0]].map(([y, z]) => [d, y, z])), {creaseCol: [...R.keys()]});
  // A dark line follows the edge.
  g.mat('store/ink-black'); const a = outline(w, h, c, .0055), b = outline(w, h, c, .0075), top = x + .0004;
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, v = [a[i], a[j], b[j], b[i]].map(([y, z]) => g.vertex([top, y, z], [1, 0, 0], [y, z])); g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); }
  for (const s of [-1, 1]) screw(g, x, s * (w - .0165), 0, near);
}
function screw(g, x, y, z, near, r = .0042) {
  g.mat('store/brass-dull'); g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [x, y, z], flip: false}, () => g.turn([[r, .0001], [r * .8, .0009], [0, .0012]], near ? 14 : 6));
  if (near) { g.mat('store/ink-black'); const t = y * 37 + z * 11, a = [Math.cos(t), Math.sin(t)], b = [-a[1] * .0005, a[0] * .0005], v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => g.vertex([x + .0014, y + a[0] * i * r * .82 + b[0] * j, z + a[1] * i * r * .82 + b[1] * j], [1, 0, 0], [0, 0])); g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); }
}
function enamel(g, p, S, T, {near, far}) {
  const P = pen(p, 'white'), w = S.w / 2, h = S.h / 2, x = .0022; g.step = 9; g.mat(P.mat); row(g, P, T[0], .024, x, -w, w, -h, h); if (far) return;
  g.mat('store/enamelled-iron'); g.box([0, -w, -h], [x - .0001, w, h], {skip: '+x-x'}); for (const s of [-1, 1]) screw(g, x, s * (w - .007), 0, near, .003);
}
function board(g, p, S, T, {far}) {
  const P = pen(p, 'board'), w = S.w / 2, h = S.h / 2, f = BOARD.frame; g.step = 9; g.mat(P.mat);
  const x = .008; T.forEach((t, i) => { const z1 = h - f - .012 - i * BOARD.line, z0 = z1 - BOARD.line; row(g, P, t, BOARD.cap, x, -w + f, w - f, i === T.length - 1 ? z0 - .012 : z0, i ? z1 : z1 + .012); });
  g.mat('store/mahogany'); const line = far ? [[0, 0], [.016, 0], [x, f]] : [[0, 0], [.012, 0], [.017, .004], [.017, .009], [.013, .014], [.011, f], [x, f]];
  const ring = e => [[-w + e, -h + e], [w - e, -h + e], [w - e, h - e], [-w + e, h - e], [-w + e, -h + e]]; g.loft(line.map(([d, e]) => ring(e).map(([y, z]) => [d, y, z])), {creaseCol: [0, 1, 2, 3, 4], both: true});
}
function deckPlate(g, p, S, T, {far}) {
  const P = pen(p, 'brass'), w = S.w / 2, h = S.h / 2, f = DECK.frame, x = .007; g.step = 9; g.mat(P.mat); row(g, P, quoted(T[0]), DECK.cap, x, -w + f, w - f, -h + f, h - f);
  // Two rolls with a hollow between, dark wood; the inner one falls to the plate.
  g.mat('store/mahogany'); const line = far ? [[0, 0], [.017, .003], [x, f]] : [[0, 0], [.014, 0], [.0175, .002], [.0175, .005], [.012, .0075], [.012, .009], [.0145, .0105], [.0135, .013], [x, f]];
  const ring = e => [[-w + e, -h + e], [w - e, -h + e], [w - e, h - e], [-w + e, h - e], [-w + e, -h + e]]; g.loft(line.map(([d, e]) => ring(e).map(([y, z]) => [d, y, z])), {creaseCol: [0, 1, 2, 3, 4], both: true});
}
// Words painted on the wall itself: strokes, no ground.
function strokes(g, text, cap, x, z, weight = .13) {
  const S = {weight, gap: .16, space: .36}, at = (u, v) => [x, u, z + v]; let u = -spell(text).reduce((n, c) => n + adv(c, S), -S.gap) * cap / 2;
  const flat = s => s.flatMap(q => q[0] === 'a' ? Array.from({length: 7}, (_, i) => { const t = PI * (q[5] + (q[6] - q[5]) * i / 6); return [q[1] + q[3] * Math.cos(t), q[2] + q[4] * Math.sin(t)]; }) : [q]), r = weight / 2, n = [1, 0, 0];
  const one = (c, U, H, Z) => { for (const s of L[c][1]) { const q = flat(s); for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue; const e = [(b[0] - a[0]) / l * r, (b[1] - a[1]) / l * r], Q = (m, s1, s2) => g.vertex(at(U + (m[0] + r + e[0] * s1 - e[1] * s2) * H, Z + (r + m[1] * (1 - weight) + e[1] * s1 + e[0] * s2) * H), n, [0, 0]);
    const v = [Q(a, -.6, -1), Q(b, .6, -1), Q(b, .6, 1), Q(a, -.6, 1)]; g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); } } };
  for (const c of spell(text)) { if (SMALL[c]) { one(SMALL[c][0], u, cap * .44, cap * .56); one(SMALL[c][1], u + (L[SMALL[c][0]][0] + .30) * .44 * cap, cap * .44, cap * .56); } else if (c !== ' ') one(c, u, cap, 0); u += adv(c, S) * cap; }
}
function painted(g, p, S, T, {far}) {
  g.mat('store/black-paint');
  // From far off a line of such letters is a thin grey stroke.
  if (far) { g.step = 9; T.forEach((t, i) => { const l = length(t) * PAINTED.cap * .92; g.quad([.0007, -l / 2, S.h / 2 - PAINTED.cap * (.62 + 1.6 * i)], [0, l, 0], [0, 0, PAINTED.cap * .24]); }); return; }
  T.forEach((t, i) => strokes(g, t, PAINTED.cap, .0007, S.h / 2 - PAINTED.cap * (1 + 1.6 * i)));
}
function bar(g, p, S, T, {near, far}) {
  const w = S.w / 2, h = S.h / 2, x = BAR.thick; g.step = 9; g.mat('store/black-paint'); g.box([0, -w, -h], [x, w, h], near ? {bevel: .003} : {}); if (far) return;
  g.mat('store/gloss-white'); const most = Math.max(...T.map(t => length(t, 'white'))), cap = Math.min(.048, (S.w - .05) / most / 1.08), n = T.length; T.forEach((t, i) => strokes(g, t, cap, x + .0008, ((n - 1) / 2 - i) * cap * 1.75 - cap / 2, .16));
}
function loose(g, p, S, T, {near, far}) {
  const d = LOOSE.thick; g.step = 9; g.mat('store/brass-polished');
  T.forEach((text, row) => {
    let u = -looseLong(text) / 2 * LOOSE.cap; const z0 = S.h / 2 - LOOSE.cap * (sizeIn(text, 0) / 2 + LOOSE.line * row);
    [...text].forEach((c, i) => {
      if (c === ' ') { u += LOOSE.space * LOOSE.cap; return; }
      const G = LETTER[c]; if (!G) throw Error(`no loose letter ${c}`);
      const k = LOOSE.cap * sizeIn(text, i), at = ([y, z]) => [u + y * k, z0 + (z - .5) * k];
      for (const f of G.face) g.fill(f.map(at), ([y, z]) => [d, y, z]);
      if (!far) for (const e of G.edge) {
        // The side of the letter, and close by the edge taken off with a file, which shines.
        const q = e.map(at), n = q.length, out = q.map((b, j) => { const a = q[(j + n - 1) % n], c = q[(j + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [b[0] + (c[1] - a[1]) / l * .0005, b[1] - (c[0] - a[0]) / l * .0005]; }), V = (l, x) => l.map(([y, z]) => [x, y, z]);
        g.loft(near ? [V(out, 0), V(out, d - .0006), V(q, d)] : [V(q, 0), V(q, d)], {closeU: true, creaseRow: [1]});
      }
      if (!far) for (const s of G.screws) { screw(g, d, ...at(s), near, .0019); g.mat('store/brass-polished'); }
      u += (G.wide * sizeIn(text, i) + LOOSE.gap) * LOOSE.cap;
    });
  });
}
// The papers of the law behind glass, set in type: their words and sources are in _papers.mjs.
const LAW = {'ABSTRACT OF THE ACT': 'abstract', 'AGREEMENT WITH THE CREW': 'agreement', 'PASSENGER CERTIFICATE': 'certificate'};
function notice(g, p, S, T, {near, far}) {
  const w = S.w / 2, h = S.h / 2, f = NOTICE.frame; g.step = 9; g.mat('store/mahogany'); const line = [[0, 0], [.014, 0], [.018, .006], [.014, .015], [.006, f]], ring = e => [[-w + e, -h + e], [w - e, -h + e], [w - e, h - e], [-w + e, h - e], [-w + e, -h + e]];
  g.loft((far ? [line[0], line[2], line[4]] : line).map(([d, e]) => ring(e).map(([y, z]) => [d, y, z])), {creaseCol: [0, 1, 2, 3, 4], both: true});
  const doc = LAW[T[0]]; if (!doc) throw Error(`no paper for the notice ${T[0]}`);
  g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [.006, 0, -h + f], flip: false}, () => setType(g, p, paper(doc), {form: near ? 'near' : far ? 'far' : 'plain'}));
}
