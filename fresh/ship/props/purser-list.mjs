// The printed list of the first class with cabins, folded once, as it lay in the enquiry office.
// Size and the place of every word come from the genuine second proof (Huntington Library, ephJHK
// 01408), whose text is in app/papers/data/cabin-list.json: page one is set here line for line.
// Axes: x toward the reader (the foot of the page), y across, z up.
import {readFileSync} from 'node:fs';
import {breadth, setType} from './_type.mjs';

const LIST = JSON.parse(readFileSync(new URL('../../app/papers/data/cabin-list.json', import.meta.url), 'utf8'));
const [W, H] = LIST.page.mm.map(v => v / 1000), S = LIST.page.px /* dots to a millimetre */, STEP = LIST.page.pitch, LETTER = 12.6 /* breadth of a letter in the picture, on average */;
// The head of page one: text, left end, right end, line, height of a small letter, all in dots of the picture.
const HEAD = [['SECOND PROOF.', 172, 507, 301, 22], ['First Class Passenger List', 259, 1022, 397, 28], ['per', 617, 668, 460, 14], ['ROYAL AND U.S. MAIL', 448, 835, 508, 22], ['S.S. “Titanic,”', 460, 832, 583, 34], ['From SOUTHAMPTON and CHERBOURG', 296, 988, 653, 20], ['to NEW YORK', 516, 770, 705, 20], ['(Via QUEENSTOWN).', 470, 820, 767, 20], ['Wednesday, 10th April, 1912.', 450, 846, 827, 16], ['Captain, E. J. Smith, R.D. (Commr. R.N.R.).', 340, 949, 906, 14], ['Surgeon, W. F. N. O’Loughlin.', 172, 588, 946, 14], ['Asst. Surgeon, J. E. Simpson.', 172, 569, 977, 14], ['Pursers', 765, 863, 960, 14], ['H. W. McElroy.', 897, 1115, 945, 14], ['R. L. Barker.', 897, 1075, 975, 14], ['Chief Steward, A. Latimer.', 465, 828, 1005, 14]];
// In the head each line fills its own length; below it all are of one size, set to the edge it had. `y` is the middle of the small letters.
function lines() {
  const p = LIST.pages[0], out = [], small = LETTER / S / (breadth('the quick brown fox and lazy dog', 1) / 32), run = (text, x, y, em, end) => { text = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/"/g, '’’').replace(/'/g, '’'); out.push({text, cut: 'R', em, x: (x - p.box[0]) / S - (end ? breadth(text, em) : 0), y: (y - p.box[1]) / S + em * .21, track: 0}); };
  for (const [t, a, b, y] of HEAD) run(t, a, y, (b - a) / S / breadth(t, 1));
  for (const c of p.columns) for (const part of c.parts) { let y = part.first; for (const g of part.groups) { g.cabins.forEach((v, i) => run(v, c.cabin, y + i * STEP, small)); for (const l of g.lines) { const t = l.replace(/^[>+]/, ''); if (l[0] === '>') run(t, c.right, y, small, true); else run(t, c.name + (l[0] === '+' ? 60 : 0), y, small); y += STEP; } } }
  return out;
}
const PAGE = {id: 'purser-list', w: W * 1000, h: H * 1000, paper: 'cream', page: () => ({runs: lines(), rules: [], w: W * 1000, h: H * 1000})};

export default {
  name: 'purser-list', label: 'First class passenger list with cabins',
  evidence: 'First Class Passenger List, S.S. Titanic, 10th April 1912, Second Proof: Huntington Library, ephJHK 01408, all four pages seen', status: 'measured',
  note: 'Size by the ruler in the picture, words in their places; the type is ours. That a copy lay in this office is inferred.',
  mount: 'table', budget: 700, wear: 1, material: 'store/paper-cream', options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: .9, budget: 2100}, far: {with: {form: 'far'}, at: 2.5, budget: 140}},
  joints: {}, look: [0, 0, 0], photos: [{file: 'found/purser/second_proof_p1.jpg', crop: [80, 95, 1230, 1770], note: 'Page one', light: 'day'}], moving: {},
  draw(g, p) {
    const {form} = p.with, far = form === 'far', rise = u => .0006 + .0035 * u * u, n = far ? 1 : 5; g.step = 1; g.mat('store/paper-cream');
    // The lower leaf lies flat; the upper one stands off it a little toward the open side.
    const leaf = up => { const at = k => { const u = k / n; return [-W / 2 + W * u, up ? .0006 + rise(u) : .0004]; }; g.loft([-H / 2, H / 2].map(x => Array.from({length: n + 1}, (_, k) => { const [y, z] = at(k); return [x, y, z]; })), {both: true, uv: (i, j) => [i * H, j / n * W]}); };
    leaf(false); leaf(true); g.at({X: [0, 0, 1], Y: [0, 1, 0], Z: [-1, 0, 0], o: [H / 2, 0, .0010], flip: false}, () => setType(g, p, PAGE, {form, rise}));
  },
};
