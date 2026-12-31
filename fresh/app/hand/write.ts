// The writer: text, hand and place on the paper to lines of ink.
//
// Lengths are millimetres on the paper, y downward, `y` is the ruled line the
// words stand on. Nothing here is by chance twice: the same page name, place
// and text always give the same writing, and moving on gives another.
import {chance, knots, outline, seedOf, trace, type Knot, type Nib} from './pen.ts';

export interface Form {
  k: string;          // way of the pen, see pen.ts
  adv: number;        // room it takes
  high?: boolean;     // leaves from the top, as o, v and w do
  join?: boolean;     // a capital that runs into the next letter
  stop?: boolean;     // the pen leaves the paper after it
  bold?: number;      // pressed harder all along: ticks
  more?: string[];    // further strokes of the same letter
  late?: string[];    // strokes added when the word is done: dots and bars
}
type Set = Record<string, Form[]>;
export interface Hand {
  name: string;
  slant: number;      // degrees from upright
  figSlant?: number;  // the same for figures and signs
  gap: number; space: number;
  wide?: number;      // breadth of letters against the drawing
  figSize?: number;   // size of figures against the drawing
  figGap?: number;    // room between figures
  nib: Nib;
  jitter: number;     // how far a place of the pen strays
  drift: number;      // how far size and line wander
  lift: number;       // chance that the pen is lifted within a word
  fade: number;       // how much a long word sinks toward its end
  size: number;       // his usual height of a small letter, mm
  low: Set; last: Set; caps: Set; figs: Set; signs: Set;
  first?: Set;        // small letters that open a word
  after?: Set;        // those that follow a letter ending at the top (o, r, v, w)
  rhythm?: number;    // how far letters open and crowd as the pace changes
  lean?: number;      // degrees by which words differ in slope
  climb?: number;     // rise of a line in its length
  loops?: number; tails?: number; // reach of loops above and tails below
  figWide?: number;
  tip?: number;       // how full the line is where the pen is set down, of 1
  curl?: string;      // letters after which a last d turns its head back (its first form)
  haste?: number;   // how much wilder his worst lines are than his neat ones
  margin?: number;   // how far the first letter strays from its place
  tall?: number;      // height of capitals against the drawing
  capWide?: number;   // and their breadth, beside that of all letters
  pencil?: boolean;
}
export type Ink = 'blueblack' | 'violet' | 'black' | 'red' | 'pencil';
export interface Order {
  x: number; y: number;
  hand: Hand;
  size?: number;                          // height of a small letter, mm
  width?: number;                         // room he has; long names are squeezed
  align?: 'left' | 'right' | 'centre';
  ink?: Ink;
  page?: string;                          // name of the paper: part of the seed
  seed?: number | string;                 // to tell two equal entries at one place apart
  strike?: boolean | 'wavy';
  underline?: boolean | 'double';
  over?: string;                          // what stood there first, written over
  insert?: [number, string];              // words put in above, after that many words
  accents?: 'clerk' | 'keep';            // a clerk leaves foreign marks out
}
export interface Line { at: Float32Array; full: [number, number]; press?: [number, number]; // breadth without pressure and what full pressure adds, mm: for the pencil
 box: [number, number, number, number] }
export interface Writing { text: string; lines: Line[]; ink: Ink; width: number; missing: string[] }

// Foreign letters as the clerks of 1912 put them down. Titanic's survivors on
// Carpathia's list: Lundstrom, Penasco, Lulic; no mark is written on any name.
const PLAIN: Record<string, string> = {ø: 'o', Ø: 'O', æ: 'ae', Æ: 'Ae', œ: 'oe', ß: 'ss', ð: 'd', Ð: 'D', þ: 'th', Þ: 'Th', ł: 'l', Ł: 'L', đ: 'd', Đ: 'D', ı: 'i', '’': "'", '‘': "'", ʼ: "'", ʿ: "'", ʾ: "'", '“': '"', '”': '"', '—': '–', '½': '^{1}/_{2}', '¼': '^{1}/_{4}', '¾': '^{3}/_{4}'};
export function clerk(text: string, accents: 'clerk' | 'keep' = 'clerk'): string {
  let t = [...text].map(c => PLAIN[c] ?? c).join('').normalize('NFD');
  if (accents === 'clerk') t = t.replace(/[\u0300-\u036f]/g, '');
  // Arabic letters stand in our data beside the same name in ours.
  return t.replace(/[\u0600-\u06ff\ufb50-\ufdff\ufe70-\ufeff]+/g, '').replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').trim();
}

// Marks over and under, for `accents: 'keep'`. Placed over a letter 1 high.
const MARKS: Record<string, string[]> = {
  '\u0301': ['.42 1.62 .2 1.3'], '\u0300': ['.1 1.62 .32 1.32'], '\u0302': ['.02 1.3 .24 1.62! .44 1.32'], '\u0303': ['-.02 1.34 .16 1.5 .34 1.38 .54 1.54'],
  '\u0304': ['.0 1.42 .5 1.48'], '\u0306': ['.04 1.6 .24 1.36 .46 1.62'], '\u0307': ['.24 1.5 .27 1.45'], '\u0308': ['.1 1.52 .12 1.44', '.4 1.54 .42 1.46'],
  '\u030a': ['.24 1.36 .12 1.5 .26 1.64 .36 1.48 .22 1.36'], '\u030c': ['.04 1.62 .22 1.34! .46 1.64'], '\u0323': ['.24 -.34 .27 -.4'], '\u0327': ['.24 0 .32 -.2 .14 -.38'], '\u0328': ['.3 0 .16 -.22 .36 -.34'],
};
// Raised ends, underlined by a short stroke or two dots.
const RAISED = /(^|[\s("])(M(?=rs?\b)|D(?=r\b)|M(?=c[A-Z])|S(?=t\s)|Cap(?=t\b)|N(?=o\.?\s?\d)|\d(?=(?:st|nd|rd|th)\b))(st|nd|rd|th|rs?|c|t|o)/g;

interface Token { c: string; at: number; lift: number; small: number; marks: string[] }
function tokens(text: string): Token[] {
  const out: Token[] = [], t = text.replace(RAISED, (_, a, b, c) => `${a}${b}^{${c}}`);
  let up = 0, small = 1;
  for (let i = 0; i < t.length; i++) {
    if ((t[i] === '^' || t[i] === '_') && t[i + 1] === '{') { up = t[i] === '^' ? 1.2 : -.35; small = up > 0 ? .46 : .62; i++; continue; }
    if (t[i] === '}' && small < 1) { up = 0; small = 1; continue; }
    if (/[\u0300-\u036f]/.test(t[i])) { out.at(-1)?.marks.push(t[i]); continue; }
    out.push({c: t[i], at: i, lift: up, small, marks: []});
  }
  return out;
}

const cache = new Map<string, Knot[]>();
const way = (s: string) => { let k = cache.get(s); if (!k) cache.set(s, k = knots(s)); return k; };
const ROUND = /[acdgqo]/, TALL = /[bhklf]/;

// How full the pen is on this line of this page. He dips every few lines, and
// the ink runs lighter until then.
let dips: {page?: string; c: () => number; at: number[]} = {c: () => 0, at: [0]};
function filled(page: string, row: number, x: number): number {
  if (dips.page !== page) { const c = chance(seedOf(page, 'dips')); dips = {page, c, at: [-c() * 3]}; }
  const here = row + x / 420, {at, c} = dips; while (at.at(-1)! <= here) at.push(at.at(-1)! + .7 + 2.1 * c());
  let i = at.length - 1; while (i > 1 && at[i - 1] > here) i--;
  const gone = Math.max(0, (here - at[i - 1]) / (at[i] - at[i - 1])); return 1 - .38 * gone ** 1.4;
}

export function writing(text: string, o: Order): Writing {
  const size = o.size ?? o.hand.size, page = o.page ?? '', plain = clerk(text, o.accents), list = tokens(plain), missing: string[] = [];
  const c = chance(seedOf(page, o.seed ?? '', Math.round(o.x), Math.round(o.y * 2), text, o.hand.name));
  // Some lines he writes with care, others he throws down.
  const haste = .7 + (o.hand.haste ?? .4) * c() ** 1.6, {jitter, drift, fade, rhythm: beat = .1, lift} = o.hand, h: Hand = {...o.hand, jitter: jitter * haste, drift: drift * haste, fade: fade * haste, rhythm: beat * haste, lift: lift}, sway = c.near() * 1.6, slope = (d: number) => Math.tan(d * Math.PI / 180), lean = slope(h.slant + sway);
  const used: Record<string, number> = {}, tops: boolean[] = [];
  // Choose the forms.
  const forms = list.map((t, i) => {
    const before = list[i - 1], after = list[i + 1], letter = (u?: Token) => !!u && /[a-z]/.test(u.c) && u.lift === t.lift, low = /[a-z]/.test(t.c);
    const from = t.c === ' ' ? undefined : low ? (tops[i - 1] && letter(before) ? h.after?.[t.c] : undefined) ?? (!letter(after) && before && letter(before) ? h.last[t.c] : !letter(before) && letter(after) ? h.first?.[t.c] : undefined) ?? h.low[t.c] : h.caps[t.c] ?? h.figs[t.c] ?? h.signs[t.c];
    if (!from) { if (t.c !== ' ') missing.push(t.c); return null; }
    let n = Math.floor(c() ** 1.35 * from.length); if (used[t.c] === n && c() < .55) n = (n + 1) % from.length; if (h.curl && from === h.last.d) n = h.curl.includes(before!.c) ? 0 : 1; used[t.c] = n; tops[i] = low && !!from[n].high;
    return from[n];
  });
  // Room for each, then squeeze.
  // Every word has its own slope, size and pace. Within it the hand speeds up
  // and slows down: letters open out where it runs, then crowd or fly at the end.
  const rhythm = h.rhythm ?? .1, spread = [...plain.matchAll(/\S+/g)].length;
  const words = Array.from({length: spread + 1}, () => ({slope: c.near() * (h.lean ?? 1.5), size: 1 + c.near() * h.drift * .9, end: c.near() * 1.5 - .15, base: c.near() * h.drift * 1.3}));
  const word: number[] = [], pace: number[] = []; let at = 0, going = 0;
  list.forEach((t, i) => {
    if (t.c === ' ') { if (list[i - 1] && list[i - 1].c !== ' ') at++; going = 0; word[i] = at; pace[i] = 1; return; }
    word[i] = Math.min(at, spread); let a = i, b = i; while (a > 0 && list[a - 1].c !== ' ') a--; while (b < list.length - 1 && list[b + 1].c !== ' ') b++;
    const p = b > a ? (i - a) / (b - a) : 0; going = going * .55 + c.near() * rhythm;
    pace[i] = /[a-z]/.test(t.c) ? Math.min(1.4, Math.max(/[aeo]/.test(t.c) ? .95 : .92, 1 + (going + rhythm * words[word[i]].end * p * p) * (/[nmruwve]/.test(t.c) ? 1.35 : .85))) : 1;
  });
  let mood = 1 + c.near() * h.drift * 1.6;
  const apart = (s: string) => /[a-zA-Z]/.test(s) ? h.gap : /\d/.test(s) ? h.figGap ?? .06 : .06;
  const wide = list.map((t, i) => {
    if (t.c === ' ') { mood = 1 + c.near() * h.drift * 1.6; return h.space * (list[i - 1]?.c === ' ' ? .7 : 1 + c.near() * .22) + Math.max(0, -.25 - Math.min(0, ...[forms[i + 1]?.k ?? '', ...forms[i + 1]?.more ?? []].flatMap(s => s ? way(s).map(q => q.x) : []))); }
    // A raised end sits close over its figure or capital.
    const close = t.lift === 0 && list[i + 1]?.lift > .5 ? -.3 : 0;
    return forms[i] ? (forms[i]!.adv + apart(t.c) + close) * t.small * mood * pace[i] * (/\d/.test(t.c) ? (h.figSize ?? 1) * (h.figWide ?? 1) : (h.wide ?? 1) * (/[A-Z]/.test(t.c) ? h.capWide ?? 1 : 1)) * (1 + c.near() * (.05 + h.jitter)) + (t.lift > .5 && !(list[i + 1]?.lift > .5) ? .28 : 0) : 0;
  });
  const length = wide.reduce((a, b) => a + b, 0), natural = length * size, room = o.width && o.width > 0 ? o.width : Infinity;
  let sx = 1, s = size; if (natural > room) { sx = Math.max(.7, room / natural); s = size * Math.max(.6, Math.min(1, room / (natural * sx))); }
  // No one begins at a ruler's edge.
  const width = length * sx * s, x0 = o.x + c.near() * (h.margin ?? .2) * s + (o.align === 'right' ? (room < Infinity ? room : 0) - width : o.align === 'centre' ? ((room < Infinity ? room : 0) - width) / 2 : 0);
  const row = Math.round(o.y / (size * 2.7)), tilt = -(h.climb ?? 0) * (1 + c.near() * .7) + c.near() * .005, wave = [c() * 6.3, .05 + c() * .05, c.near() * h.drift * .5];

  const lines: Line[] = []; let cx = 0, base = c.near() * h.drift, tallness = 1 + c.near() * h.drift;
  let path: Knot[] = [], late: {k: Knot[]; from?: number; to?: number}[] = [], open = false;
  const lay = (k: Knot[], ends?: {from?: number; to?: number}, small = 1, bold = 1) => {
    if (k.length < 2) return;
    const w = trace(k, bold !== 1 ? {...h.nib, hair: h.nib.hair * bold} : small < 1 ? {...h.nib, hair: h.nib.hair * .8, shade: h.nib.shade * .6} : sx < 1 ? {...h.nib, hair: h.nib.hair * sx, shade: h.nib.shade * sx} : h.nib, {from: h.tip, ...ends}), n = w.length / 3; let a = 1e9, b = 1e9, d = -1e9, e = -1e9;
    for (let i = 0; i < n; i++) {
      const X = x0 + w[3 * i] * s, u = X - o.x, Y = o.y - w[3 * i + 1] * s + u * tilt + Math.sin(wave[0] + u * wave[1]) * wave[2] * s, r = w[3 * i + 2] * s;
      w[3 * i] = X; w[3 * i + 1] = Y; w[3 * i + 2] = r; a = Math.min(a, X - r); b = Math.min(b, Y - r); d = Math.max(d, X + r); e = Math.max(e, Y + r);
    }
    lines.push({at: w, full: [filled(page, row, w[0]) + c.near() * .07, filled(page, row, w[3 * n - 3]) + c.near() * .12], box: [a, b, d, e], press: h.pencil ? [h.nib.hair * s, h.nib.shade * s] : undefined});
  };
  const shut = (to?: number, bold = 1) => { lay(path, {to}, 1, bold); path = []; open = false; };
  const done = () => { shut(); for (const l of late) lay(l.k, l); late = []; };

  let run = 0; const lengthOfWord = (i: number) => { let a = i, b = i; while (a > 0 && list[a - 1].c !== ' ') a--; while (b < list.length - 1 && list[b + 1].c !== ' ') b++; return b - a + 1; };
  list.forEach((t, i) => {
    const f = forms[i];
    if (t.c === ' ') { done(); cx += wide[i] * sx; run = 0; base = base * .6 + c.near() * h.drift * .7; return; }
    if (!f) return;
    const low = /[a-z]/.test(t.c), cap = /[A-Z]/.test(t.c), many = lengthOfWord(i), sink = low ? 1 - h.fade * Math.max(0, many - 3) / many * run / Math.max(1, many - 1) : 1;
    base += c.near() * h.drift * .35; base *= .86; tallness += (1 - tallness) * .3 + c.near() * h.drift * .5;
    const w = words[word[i]], hy = tallness * sink * t.small * w.size * (low ? 1 - .3 * (pace[i] - 1) : 1) * (cap ? (h.tall ?? 1) * (1 + c.near() * h.drift) : /\d/.test(t.c) ? h.figSize ?? 1 : 1) * (1 + c.near() * h.jitter), hx = (wide[i] - (t.lift > .5 && !(list[i + 1]?.lift > .5) ? .28 : 0)) / (f.adv + apart(t.c)) * sx, tip = slope((low || cap ? h.slant : h.figSlant ?? h.slant) + sway + w.slope) + c.near() * .035 * (1 + h.jitter * 8), up = t.lift + base + w.base, stray = h.jitter * t.small;
    // Loops and tails reach into the rows above and below.
    const loop = h.loops ?? 1, tail = (h.tails ?? 1) * (1 + c.near() * h.drift), far = (y: number) => y < 0 ? y * tail : low && y > 1.3 ? 1.3 + (y - 1.3) * loop : y;
    // Now and then the pen gives too much ink, or almost none.
    const luck = c(), press = luck < .025 ? 1.7 : luck > .96 ? .45 : 1 + c.near() * .2;
    const put = (k: Knot[]): Knot[] => { const px = c.near() * stray, py = c.near() * stray; return k.map(q => { const X = q.x * hx, Y = far(q.y) * hy; return {x: cx + X + (Y + up) * tip + (px + c.near() * stray) * .8, y: Y + up + (py * Math.min(1, Math.abs(q.y)) + c.near() * stray * (q.y ? .9 : .5)), p: q.p * press * (1 + c.near() * .16), sharp: q.sharp}; }); };
    let k = way(f.k);
    const joined = open && low && t.lift === list[i - 1]?.lift && !(c() < h.lift);
    if (!joined) {
      if (open) shut(.3);
      if (low && ROUND.test(t.c)) { const j = k.findIndex(q => q.sharp); if (j > 0 && j < 3) k = k.slice(j); }
      else if (low && TALL.test(t.c)) k = [{x: -.02, y: .62, p: 1, sharp: false}, ...k];
      else if (low && /[iumnrtwypjvxs]/.test(t.c) && c() < .6) k = [{x: -.24, y: .5 + .2 * c(), p: 1, sharp: false}, ...k];
    }
    // Joined on, the stroke that comes in is the one that went out: no second dip.
    // An e needs it for its eye, only not so low.
    if (joined && !k[0].sharp && k[0].y < .5 && k.length > 4) k = t.c === 'e' ? [{...k[0], y: tops[i - 1] ? .6 : .38}, ...k.slice(1)] : k.slice(1);
    path.push(...put(k)); open = low ? !f.stop : !!f.join && t.lift === 0 && /[a-z]/.test(list[i + 1]?.c ?? '');
    if (!open) shut(cap || !low ? .7 : undefined, f.bold);
    for (const m of f.more ?? []) lay(put(way(m)), {to: .6}, t.small);
    const marks = t.marks.flatMap(m => MARKS[m] ?? (missing.push(m), [])), dot = /[ij]/.test(t.c) && marks.length && !t.marks.every(m => m === '\u0323');
    if (!dot) for (const m of f.late ?? []) late.push({k: put(way(m)), from: .95, to: .6});
    for (const m of marks) { const over = cap && !/^\S+ -/.test(m) ? 1.15 : 0; late.push({k: put(way(m)).map(q => ({...q, x: q.x + over * tip, y: q.y + over})), from: .95, to: .6}); }
    // A raised end gets its small stroke beneath.
    if (t.lift > .5 && !(list[i + 1]?.lift > .5) && /[a-z]/.test(t.c)) { let j = i, back = 0; while (j > 0 && list[j].lift > .5) back += wide[j--]; const y = .84 + c.near() * .06, X = cx + y * lean; late.push({k: [{x: X - (back - wide[i]) * sx + .02, y, p: 1, sharp: false}, {x: X + wide[i] * sx * .8, y: y + .05, p: 1, sharp: false}]}); }
    cx += wide[i] * sx; if (low) run++;
  });
  done();
  // Struck out, underlined.
  const rule = (y: number, wavy = false) => {
    const L = width / s, k: Knot[] = [], n = wavy ? Math.max(4, Math.round(L / 1.1)) : Math.max(2, Math.round(L / 5));
    for (let i = 0; i <= n; i++) k.push({x: -.3 + (L + .9) * i / n + y * lean * .4, y: y + c.near() * .06 + (wavy ? (i % 2 ? .22 : -.22) : 0), p: 1, sharp: false});
    lay(k, {from: 1.1, to: .7});
  };
  // He mends a word by writing over it, pressing harder.
  if (o.over) { const first = writing(o.over, {...o, over: undefined, insert: undefined, strike: false, underline: false, seed: 'first'}); for (const l of lines) l.full = [1.1, 1.05]; lines.unshift(...first.lines); }
  // Forgotten words go in above, with a small mark on the line.
  if (o.insert) {
    let n = 0, x = 0; for (let i = 0; i < list.length && n < o.insert[0]; i++) { x += wide[i] * sx; if (list[i].c === ' ' && list[i - 1]?.c !== ' ') n++; } if (n < o.insert[0]) x += .2; x -= h.space * .5;
    lay([{x: x - .3, y: -.35, p: 1, sharp: false}, {x: x + .05, y: .25, p: 1, sharp: true}, {x: x + .3, y: -.4, p: 1, sharp: false}]);
    const above = writing(o.insert[1], {...o, over: undefined, insert: undefined, strike: false, underline: false, width: undefined, align: 'left', seed: 'above', size: s * .7, x: x0 + (x + .3) * s, y: o.y - 1.5 * s}); lines.push(...above.lines); missing.push(...above.missing);
  }
  if (o.strike) rule(.5, o.strike === 'wavy');
  if (o.underline) { rule(-.42); if (o.underline === 'double') rule(-.66); }
  return {text, lines, ink: o.ink ?? (h.pencil ? 'pencil' : 'blueblack'), width, missing};
}

// A stroke of the same pen through given places, in mm: a line across the
// sheet, a brace, a ring round a figure. `wavy` for the red line of the lists.
export function stroke(at: [number, number][], o: {page?: string; seed?: number | string; ink?: Ink; wide?: number; wavy?: number; sharp?: boolean} = {}): Writing {
  const c = chance(seedOf(o.page ?? '', 'stroke', o.seed ?? '', at[0][0], at[0][1])), k: Knot[] = [];
  at.forEach(([x, y], i) => {
    if (i && o.wavy) { const [a, b] = at[i - 1], n = Math.max(1, Math.round(Math.hypot(x - a, y - b) / 3.2)); for (let j = 1; j < n; j++) k.push({x: a + (x - a) * j / n + c.near() * .4, y: -(b + (y - b) * j / n) + (j % 2 ? 1 : -1) * o.wavy * (.6 + .5 * c()), p: 1, sharp: false}); }
    k.push({x: x + c.near() * .08, y: -y + c.near() * .12, p: 1, sharp: !!o.sharp});
  });
  const w = o.wide ?? .3, line = trace(k, {hair: w, shade: w * .5, tight: 1, even: .8}, {from: 1.1, to: .7}); let a = 1e9, b = 1e9, d = -1e9, e = -1e9;
  for (let i = 0; i < line.length; i += 3) { line[i + 1] = -line[i + 1]; line[i + 2] *= 1 + c.near() * .06; a = Math.min(a, line[i]); d = Math.max(d, line[i]); b = Math.min(b, line[i + 1]); e = Math.max(e, line[i + 1]); }
  return {text: '', lines: [{at: line, full: [.95, .75 + .2 * c()], box: [a - w, b - w, d + w, e + w]}], ink: o.ink ?? 'blueblack', width: d - a, missing: []};
}

// Iron gall ink some days old; the copying ink of the lists; red for the
// office's corrections; soft pencil.
const INKS: Record<Ink, [string, number]> = {blueblack: ['32,37,58', .94], violet: ['88,72,118', .86], black: ['30,27,28', .94], red: ['164,34,38', .9], pencil: ['62,62,66', .82]};
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

// The tooth of the paper, 256 places of .05 mm each way: how hard the lead has
// to press to reach the ground there.
const TOOTH = 256; let tooth: Float32Array | undefined;
function paper(): Float32Array {
  if (tooth) return tooth;
  const n = TOOTH, c = chance(1912), a = Float32Array.from({length: n * n}, c), b = new Float32Array(n * n), w = (i: number) => (i + n) % n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) s += a[w(y + j) * n + w(x + i)] * (i && j ? .07 : i || j ? .12 : .24); b[y * n + x] = Math.max(0, Math.min(1, .5 + (s - .5) * 2.4)); }
  return tooth = b;
}
// A line of soft lead. It has no edge: it is darkest in the middle and where
// the hand presses, and takes only on the high places of the paper elsewhere.
let field: OffscreenCanvas | undefined;
function lead(ctx: Ctx, l: Line, fine: number) {
  const k = Math.min(24, fine), [a, b, d, e] = l.box, x0 = a - .2, y0 = b - .2, W = Math.ceil((d - a + .4) * k) + 2, H = Math.ceil((e - b + .4) * k) + 2, n = l.at.length / 3, t = paper(); if (W < 1 || H < 1) return;
  if (!field || field.width < W || field.height < H) field = new OffscreenCanvas(Math.max(W, field?.width ?? 0), Math.max(H, field?.height ?? 0));
  const g = field.getContext('2d', {willReadFrequently: true})!; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); g.globalCompositeOperation = 'lighten'; g.lineCap = 'round';
  // Pressure is written as brightness; the brightest stroke at a place counts.
  for (const [wide, much] of [[1.45, .5], [1.05, .78], [.6, 1]]) for (let i = 1; i < n; i++) {
    const r = l.at[3 * i + 2], p = l.press ? Math.max(0, Math.min(1.3, (2 * r - l.press[0]) / l.press[1])) : .6, v = Math.round(255 * much * Math.min(1, (.4 + .34 * p) * (.7 + .3 * l.full[0])));
    g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = Math.max(1 / k, 2 * r * wide); g.beginPath(); g.moveTo(l.at[3 * i - 3], l.at[3 * i - 2]); g.lineTo(l.at[3 * i], l.at[3 * i + 1]); g.stroke();
  }
  const I = g.getImageData(0, 0, W, H), D = I.data, step = 20 / k, ox = x0 * 20, oy = y0 * 20;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = 4 * (y * W + x), v = D[i] / 255; if (!v) { D[i + 3] = 0; continue; }
    const need = t[(Math.floor(oy + y * step) & 255) * TOOTH + (Math.floor(ox + x * step) & 255)], got = Math.max(0, Math.min(1, .5 + (v * 1.15 - need) * 1.1));
    D[i] = 66; D[i + 1] = 66; D[i + 2] = 70; D[i + 3] = 255 * got * (.18 + .66 * v);
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(I, 0, 0); ctx.drawImage(field, 0, 0, W - 2, H - 2, x0, y0, (W - 2) / k, (H - 2) / k); // the clear rim keeps older strokes from showing at the edge
}

// Paints a writing on a canvas whose unit is the millimetre, with nothing but
// ink: the paper shows through. As sharp as the canvas is fine.
export function draw(ctx: Ctx, w: Writing) {
  const m = ctx.getTransform(), fine = Math.hypot(m.a, m.b), [rgb, most] = INKS[w.ink], close = fine > 9;
  for (const l of w.lines) {
    if (w.ink === 'pencil') { lead(ctx, l, fine); continue; }
    const path = new Path2D(), n = l.at.length; outline(path, l.at);
    // Where the pen moves on, the ink thins from left to right.
    const g = ctx.createLinearGradient(l.at[0], 0, l.at[n - 3] === l.at[0] ? l.at[0] + .01 : l.at[n - 3], 0), a = (f: number) => (most * Math.max(.35, Math.min(1, f))).toFixed(3);
    g.addColorStop(0, `rgba(${rgb},${a(l.full[0])})`); g.addColorStop(1, `rgba(${rgb},${a(l.full[1])})`);
    if (close) { const soft = new Path2D(); outline(soft, l.at, .035); ctx.fillStyle = `rgba(${rgb},.16)`; ctx.fill(soft); }
    ctx.fillStyle = g; ctx.fill(path);
  }
}
