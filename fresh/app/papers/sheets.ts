// The papers of the purser's office as sheets: each knows its size in millimetres, its pages, how
// one page is laid out and what can be looked up on it. Print is set in Old Standard (type/OFL.txt);
// what the clerks wrote is written by ../hand. Where a genuine sheet was read, places come from its
// picture. Nothing here knows what became of anybody.
import cabins from './data/cabin-list.json';
import outward from './data/outward-3.json';
import people from './data/people.json';

import {layer, paint, type Entry} from '../hand/index';

export type Kind = 'genuine' | 'ours';
export interface Line { key: string; page: number; said: string; name: string; cabins: string[]; record?: {ref?: string; name?: string; cabin?: string; basis?: string; why?: string}; note?: string }
export interface Sheet {
  id: string; title: string; kind: Kind; about: string; source: string;
  size: [number, number]; pages: number; lines: Line[];
  // Puts page `n` into `el`. Lengths there are calc(var(--mm) * n), so growing costs nothing but the ink.
  draw(n: number, el: HTMLElement, mm: number, stop: AbortSignal): void;
}

const make = (to: HTMLElement, cls: string, says = '', css = '') => { const e = document.createElement('span'); e.className = cls; e.textContent = says; e.style.cssText = css; to.append(e); return e; };
const mm = (v: number) => `calc(var(--mm) * ${+v.toFixed(3)})`;
const pen = document.createElement('canvas').getContext('2d')!;
// Letters set to a length that was measured on the genuine sheet: the difference goes between them.
function fitted(to: HTMLElement, says: string, x0: number, x1: number, y: number, size: number, cls = '', wide = 1) {
  const caps = cls.includes('sc'); pen.font = `${cls.includes('it') ? 'italic ' : ''}${cls.includes('bold') ? 'bold ' : ''}100px "Old Standard"`; if (cls.includes('gothic')) pen.font = '800 100px "Arial Black", "Helvetica Neue", Arial, sans-serif'; (pen as any).fontVariantCaps = caps ? 'small-caps' : 'normal';
  const own = pen.measureText(says).width / 100 * size * wide, more = (x1 - x0 - own) / Math.max(1, says.length - 1) / wide; (pen as any).fontVariantCaps = 'normal';
  return make(to, `p ${cls}`, says, `left:${mm(x0)};top:${mm(y)};font-size:${mm(size)};letter-spacing:${mm(more)};${wide === 1 ? '' : `transform:translateY(-50%) scaleX(${wide});transform-origin:0 50%;`}`);
}

// --- the first class list with cabins, second proof ------------------------------------------
type Group = {cabins: string[]; brace?: boolean; lines: string[]};
type Part = {letter?: string; y?: number; first: number; groups: Group[]};
const S = cabins.page.px, STEP = cabins.page.pitch;   // the body type is .body in papers.css, by the height of its capitals and the length of its lines on the sheet
const joined = (lines: string[]) => lines.reduce<{name: string; servant: boolean; at: number[]}[]>((out, l, i) => {
  if (l[0] === '>') { const last = out[out.length - 1]; last.name = last.name.endsWith('-') ? last.name.slice(0, -1) + l.slice(1) : `${last.name} ${l.slice(1)}`; last.at.push(i); }
  else out.push({name: l.replace(/^\+/, ''), servant: l[0] === '+', at: [i]}); return out;
}, []);
function cabinList(): Sheet {
  const lines: Line[] = [], first = people.first as unknown as Record<string, Line['record']>;
  const each = (page: number, f: (c: (typeof cabins.pages)[number]['columns'][number], g: Group, y: number, key: string) => void) => {
    cabins.pages[page].columns.forEach((c, ci) => (c.parts as Part[]).forEach((p, pi) => { let y = p.first; p.groups.forEach((g, gi) => { f(c, g, y, `${page}.${ci}.${pi}.${gi}`); y += g.lines.length * STEP; }); }));
  };
  cabins.pages.forEach((_, page) => each(page, (_c, g, _y, key) => { let of = ''; for (const [i, n] of joined(g.lines).entries()) {
    if (n.servant) { lines[lines.length - 1].said += ` ${n.name}`; void of; continue; }
    of = n.name; lines.push({key: `${key}.${i}`, page, said: n.name, name: n.name, cabins: g.cabins, record: first[n.name]});
  } }));
  return {id: 'cabin-list', title: 'First class, with cabins', kind: 'genuine', about: cabins.aboard, source: cabins.source, size: cabins.page.mm as [number, number], pages: cabins.pages.length, lines,
    draw(n, el) {
      const page = cabins.pages[n], [ox, oy] = page.box, X = (x: number) => (x - ox) / S, Y = (y: number) => (y - oy) / S; el.classList.add('print'); make(el, 'fold');
      if ((page as any).head) {
        const t = (s: string, a: number, b: number, y: number, px: number, cls = '', wide = 1) => fitted(el, s, X(a), X(b), Y(y), px / S, cls, wide);
        t('SECOND PROOF.', 172, 507, 301, 32, 'gothic', 1.25); make(el, 'rule', '', `left:${mm(X(169))};top:${mm(Y(320))};width:${mm(338 / S)};height:${mm(.42)}`);
        t('First Class Passenger List', 259, 1022, 397, 55, 'sc'); t('per', 617, 668, 460, 37, 'sc'); t('ROYAL AND U.S. MAIL', 448, 835, 508, 35);
        t('S.S. “ Titanic,”', 460, 832, 583, 57); t('From SOUTHAMPTON and CHERBOURG', 296, 988, 653, 35, 'sc'); t('to NEW YORK', 516, 770, 705, 35, 'sc'); t('(Via QUEENSTOWN).', 470, 820, 767, 35);
        t('Wednesday, 10th April, 1912.', 450, 846, 827, 34, 'it'); t('Captain, E. J. Smith, R.D. (Commr. R.N.R.).', 340, 949, 906, 29);
        t('Surgeon, W. F. N. O’Loughlin.', 172, 588, 946, 29); t('Asst. Surgeon, J. E. Simpson.', 172, 569, 977, 29); t('Pursers', 765, 863, 960, 29); brace(el, X(873), Y(931), Y(990)); t('H. W. McElroy.', 897, 1115, 945, 29); t('R. L. Barker.', 897, 1075, 975, 29);
        t('Chief Steward, A. Latimer.', 465, 828, 1005, 29);
      }
      for (const c of page.columns) for (const p of c.parts as Part[]) if (p.letter && p.y) make(el, 'p letter', p.letter, `left:${mm(X((c.cabin + c.right) / 2) - 5)};width:${mm(10)};top:${mm(Y(p.y))}`);
      each(n, (c, g, y, key) => {
        const names = joined(g.lines); let last = g.lines.length - 1; while (last > 0 && g.lines[last][0] === '>') last--;
        const mid = g.brace ? y + last * STEP / 2 : y, top = mid - (g.brace ? (g.cabins.length - 1) * STEP / 2 : 0);
        g.cabins.forEach((v, i) => make(el, 'p body', v, `left:${mm(X(c.cabin))};top:${mm(Y(top + i * STEP))}`)); if (g.brace) brace(el, X(c.name) - 2.0, Y(y - 14), Y(y + last * STEP + 14));
        let who: HTMLElement | null = null;
        for (const [i, nm] of names.entries()) for (const at of nm.at) {
          const l = g.lines[at], row = Y(y + at * STEP), says = l.replace(/^[>+]/, ''), e = make(el, 'p body' + (l[0] === '>' ? ' end' : ''), says, l[0] === '>' ? `right:${mm(cabins.page.mm[0] - X(c.right))};top:${mm(row)}` : `left:${mm(X(c.name) + (l[0] === '+' ? 7.1 : 0))};top:${mm(row)}`);
          if (!nm.servant) { e.dataset.key = `${key}.${i}`; who = e; } else if (who) e.dataset.key = who.dataset.key!;
        }
      });
    }};
}
// A printer's brace: thin at the ends, thick in the arms, its point toward the cabins.
function brace(to: HTMLElement, x: number, y0: number, y1: number) {
  const h = y1 - y0, m = h / 2, s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `0 0 2 ${h.toFixed(2)}`); s.setAttribute('class', 'p brace'); s.style.cssText = `left:${mm(x)};top:${mm(y0)};width:${mm(2)};height:${mm(h)};transform:none`; s.setAttribute('aria-hidden', 'true');
  const arm = (a: number, b: number) => `M1.45 ${a}C.9 ${a} .72 ${a + (b - a) * .12} .76 ${a + (b - a) * .4}C.8 ${a + (b - a) * .7} .8 ${a + (b - a) * .9} .3 ${b}C.98 ${a + (b - a) * .92} 1.0 ${a + (b - a) * .7} .98 ${a + (b - a) * .4}C.95 ${a + (b - a) * .14} 1.05 ${a + (b - a) * .05} 1.45 ${a}Z`;
  s.innerHTML = `<path d="${arm(0, m)}${arm(h, m)}" fill="currentColor"/>`; to.append(s);
}

// --- what is written by hand -----------------------------------------------------------------
// Ink on a canvas at the sharpness of the screen, the words themselves over it, unseen, for
// search, copying and screen readers.
function ink(el: HTMLElement, name: string, entries: Entry[], size: [number, number], scale: number, stop: AbortSignal, keys: (string | undefined)[] = []) {
  const k = scale * Math.min(3, devicePixelRatio || 1), c = document.createElement('canvas'); c.width = Math.round(size[0] * k); c.height = Math.round(size[1] * k); c.className = 'ink'; el.append(c);
  const g = c.getContext('2d')!; g.scale(k, k); void paint(g, name, entries, {stop, ms: 6});
  const text = layer(entries, scale); text.element.classList.add('words'); el.append(text.element); text.element.querySelectorAll<HTMLElement>('span, s').forEach((e, i) => { if (keys[i]) e.dataset.key = keys[i]; const w = entries[i].width; if (w && keys[i]) e.style.minWidth = `${w * scale * (entries[i].align ? .5 : 1)}px`; });
}
const rule = (el: HTMLElement, x: number, y: number, w: number, h: number, colour: string) => make(el, 'rule', '', `left:${mm(x)};top:${mm(y)};width:${mm(w)};height:${mm(h)};background:${colour}`);
const RED = '#c2473f', BLUE = '#456a9c', FAINT = '#9fb2c6';

// The sheet of the outward list: 13 inches by 17, by the usual form of the Board of Trade, places by the picture.
function outwardSheet(): Sheet {
  const K = 330 / outward.px[0], W = 330, H = outward.px[1] * K, refs = outward.refs as Record<string, string>, named = people.names as Record<string, string>;
  const rows = outward.rows as [string, string, string, string, string, number, number, string][];
  let sur = ''; const lines: Line[] = rows.map((r, i) => { const same = /\s+″$/.test(r[1]), said = same ? r[1].replace(/\s+″$/, ` ${sur}`) : r[1]; if (!same) sur = r[1].split(' ').at(-1)!; const ref = r[7] || refs[r[1]];
    return {key: String(i), page: 0, said, name: said, cabins: [], record: ref ? {ref, name: named[ref]} : undefined, note: r[6] ? 'Struck out on the sheet.' : undefined}; });
  return {id: 'outward-3', title: 'Outward list, Queenstown', kind: 'genuine', about: outward.aboard, source: outward.source, size: [W, H], pages: 1, lines,
    draw(_n, el, scale, stop) {
      el.classList.add('form'); const X = (x: number) => x * K, t = (s: string, a: number, b: number, y: number, px: number, cls = '') => fitted(el, s, X(a), X(b), X(y), px * K, cls), small = (s: string, x: number, y: number, px: number, w: number, cls = '') => make(el, 'p small ' + cls, s, `left:${mm(X(x - w / 2))};width:${mm(X(w))};top:${mm(X(y))};font-size:${mm(px * K)}`);
      t('Name of Ship', 52, 186, 104, 23, 'it bold'); t('Date of Departure', 441, 622, 104, 23, 'it bold'); t('191', 798, 831, 107, 23, 'bold'); t('Where bound', 904, 1032, 107, 23, 'it bold'); t('Port of Departure', 121, 300, 146, 23, 'it bold'); t('Steamship Line', 659, 812, 146, 23, 'it bold');
      for (const [a, b, y] of [[190, 408, 113], [626, 794, 113], [833, 880, 113], [1036, 1198, 116], [303, 620, 154], [816, 1130, 154], [974, 1200, 204]]) make(el, 'dots', '', `left:${mm(X(a))};top:${mm(X(y))};width:${mm(X(b - a))}`);
      rule(el, X(482), X(165), X(320), .4, '#26241f'); t('NAMES AND DESCRIPTIONS OF', 50, 373, 196, 20, 'bold'); t('BRITISH', 386, 503, 193, 29, 'bold'); rule(el, X(386), X(206), X(117), .5, '#26241f'); t('PASSENGERS EMBARKED AT THE PORT OF', 517, 972, 196, 20, 'bold');
      rule(el, 0, X(227), W, .5, RED); rule(el, 0, X(386), W, .5, RED);
      const top = X(228), tall = H - top; for (const [x, w, c, y] of [[102, .5, BLUE], [131, .5, RED], [398, .8, RED], [429, .4, RED], [454, .4, RED], [480, .7, BLUE], [527, .7, BLUE], [625, .7, BLUE], [761, .8, BLUE], [786, .4, RED, 340], [813, .4, BLUE, 300], [839, .4, RED, 340], [863, .4, BLUE, 268], [890, .4, RED, 340], [917, .4, BLUE, 268], [944, .4, RED, 340], [970, .8, BLUE], [999, .4, RED, 300], [1026, .4, RED, 300], [1052, .4, RED, 300], [1077, .5, BLUE, 300], [1106, .4, BLUE, 300], [1132, .8, BLUE]] as [number, number, string, number?][]) rule(el, X(x), y ? X(y) : top, w, y ? H - X(y) : tall, c);
      for (const [s, x] of [['(1)', 60], ['(2)', 250], ['(3)', 498], ['(4)', 568], ['(5)', 689], ['(6)', 866], ['(7)', 1051], ['(8)', 1188]] as [string, number][]) small(s, x, 236, 10, 40);
      small('Contract Ticket Number.', 59, 307, 13, 80); small('NAMES OF PASSENGERS.', 252, 306, 14, 110); small('CLASS.', 499, 290, 12, 46); small('(Whether 1st, 2nd or 3rd)', 499, 326, 9, 44); small('Port at which Passengers have contracted to Land.', 569, 308, 13.5, 90); small('Profession, Occupation, or Calling of Passengers.', 690, 286, 13.5, 120); small('In the case of First Class Passengers this column need not be filled up.', 690, 344, 9.5, 124);
      small('AGES OF PASSENGERS,', 866, 246, 12, 190); small('Except for First Class Passengers state the age last birthday.', 866, 259, 8.2, 170); small('Adults of 12 years and upwards.', 812, 281, 10.5, 96); small('Accompanied by husband or wife.', 785, 319, 8, 44); small('Not accompanied by husband or wife.', 838, 319, 8, 44); small('Children between 1 and 12.', 889, 307, 10.5, 50); small('Infants.', 944, 309, 10, 50);
      small('Country of last Permanent Residence.†', 1051, 272, 13.5, 140); small('Country of Intended Future Permanent Residence.†', 1185, 312, 13.5, 76);
      for (const [s, x] of [['Adults.', 412], ['Children.', 440], ['Infants.', 465], ['Males.', 774], ['Females.', 797], ['Males.', 824], ['Females.', 848], ['Males.', 874], ['Females.', 902], ['Males.', 929], ['Females.', 955], ['England.', 988], ['Wales.', 1013], ['Scotland.', 1040], ['Ireland.', 1065], ['British Possessions.', 1091], ['Foreign Countries.', 1119]] as [string, number][]) make(el, 'up', s, `left:${mm(X(x))};top:${mm(X(380))};font-size:${mm(X(x > 970 ? 10.5 : 9))}`);
      t('† By Permanent Residence is to be understood residence for a year or more.', 715, 1152, 1578, 13); t(outward.head.stamp, 1134, 1148, 25, 26, 'bold');
      const e: Entry[] = [], keys: (string | undefined)[] = [], put = (text: string, x: number, y: number, o: Partial<Entry> = {}, key?: string) => { e.push({text, x: X(x), y: X(y), hand: 'office', ink: 'violet', size: 2.6, ...o} as Entry); keys.push(key); }, h = outward.head;
      put(h.number, 278, 50, {size: 4}); put(h.ship, 210, 110, {width: X(180)}); put(h.date, 632, 110, {width: X(150)}); put(h.year, 836, 110); put(h.bound, 1050, 112, {width: X(140)}); put(h.port, 335, 151, {width: X(210)}); put(h.line, 838, 151, {width: X(170)}); put(h.embarked, 1000, 201, {width: X(170)});
      rows.forEach((r, i) => {
        const [ticket, name, calling, sex, age, y, struck] = r; put(ticket, 4, y, {width: X(90), align: 'right', size: 2.3}, String(i));
        if (!struck || r[7] === '790') put('✓', 104, y + 2, {size: 3.4, ink: 'black'}); put(name, 142, y, {width: X(240)}, String(i)); put('1', 410, y, {size: 2.2});
        put(i ? '′' : h.class, i ? 502 : 484, y, {width: X(42)}); put(i ? '′' : h.land, i ? 575 : 534, y, {width: X(90)}); put(calling, calling === '′' ? 690 : 632, y, {width: X(124)}); put(age, sex === 'm' ? 815 : 841, y, {width: X(24), size: 2.1}); put('′', 1064, y);
        if (!i) put(h.residence, 1140, y, {width: X(80)});
      });
      put(String(outward.sums.all), 398, 1530, {size: 2.6}); put(String(outward.sums.m), 814, 1530, {size: 2.4}); put(String(outward.sums.f), 840, 1530, {size: 2.4});
      ink(el, 'outward-3', e, [W, H], scale, stop, keys);
      for (const r of rows) if (r[6]) rule(el, X(4), X(r[5] - 7), X(935), .3, '#4a3f52');
      const x = make(el, 'cross', '×', `left:${mm(X(1064))};top:${mm(X(388))};font-size:${mm(9)}`); x.setAttribute('aria-hidden', 'true');
    }};
}

// --- the books of our own making --------------------------------------------------------------
// The names in the spelling of the company as the Senate printed them; who goes where; the cabin only if it is documented.
type Row = [name: string, to: string, cabin: string, ref: string];
type Section = {title: string; source: string; rows: Row[]};
function book(id: 'second' | 'third', title: string, about: string): Sheet {
  const W = 203, H = 330, TOP = 44, GAP = 8.1, N = 33, across = id === 'second' ? 2 : 1, named = people.names as Record<string, string>, wide = (W - 20) / across;
  const pages: {part: Section; from: number}[] = []; for (const part of people.books[id] as unknown as Section[]) for (let i = 0; i < part.rows.length; i += N * across) pages.push({part, from: i});
  const lines: Line[] = pages.flatMap(({part, from}, page) => part.rows.slice(from, from + N * across).map((r, i): Line => ({key: `${page}.${i}`, page, said: r[0], name: r[0], cabins: r[2] ? [r[2]] : [], record: r[3] ? {ref: r[3], name: named[r[3]]} : undefined, note: r[2] ? undefined : 'No cabin is documented, so none is written.'})));
  return {id, title, kind: 'ours', about, source: `United States Senate, report on the loss of the Titanic, 1912, lists given by the White Star Line; titanicinquiry.org, ${[...new Set((people.books[id] as unknown as Section[]).map(p => p.source))].join(', ')}.`, size: [W, H], pages: pages.length, lines,
    draw(n, el, scale, stop) {
      el.classList.add('book'); const {part, from} = pages[n], e: Entry[] = [], keys: (string | undefined)[] = [], put = (text: string, x: number, y: number, o: Partial<Entry> = {}, key?: string) => { e.push({text, x, y, hand: 'office', ink: 'blueblack', size: 2.3, ...o} as Entry); keys.push(key); };
      for (let i = 0; i <= N; i++) rule(el, 0, TOP + i * GAP, W, .16, FAINT); rule(el, 0, TOP - 12, W, .3, RED); rule(el, 0, TOP - .8, W, .3, RED);
      put(id === 'second' ? 'Second Class' : 'Third Class', 14, 17, {size: 3.3}); put('R.M.S. "Titanic"', 118, 17, {size: 3.3, width: 72}); if (id === 'third') put(part.title, 14, 27, {size: 2.4, width: 160}); put(String(n + 1), 188, 27, {size: 2.6});
      for (let c = 0; c < across; c++) { const x = 10 + c * wide; rule(el, x + wide - 24, TOP - 12, .3, H - TOP + 12, RED); if (c) rule(el, x - .6, TOP - 12, .3, H - TOP + 12, RED); if (id === 'third') rule(el, x + 68, TOP - 12, .3, H - TOP + 12, RED);
        make(el, 'p head', 'Name.', `left:${mm(x + 4)};top:${mm(TOP - 6.2)}`); if (id === 'third') make(el, 'p head', 'Going to', `left:${mm(x + 72)};top:${mm(TOP - 6.2)}`); make(el, 'p head', 'Cabin.', `left:${mm(x + wide - 20)};top:${mm(TOP - 6.2)}`); }
      part.rows.slice(from, from + N * across).forEach((r, i) => { const x = 10 + Math.floor(i / N) * wide, y = TOP + (i % N + 1) * GAP - 1.5, key = `${n}.${i}`; put(r[0], x + 3, y, {width: id === 'third' ? 63 : wide - 29}, key); const to = r[1].replace(/^Going to /, ''); if (to) put(to, x + (to === '″' ? 86 : 71), y, {width: wide - 98, size: 2}); if (r[2]) put(r[2], x + wide - 21, y, {width: 18}); });
      ink(el, `${id}-${n}`, e, [W, H], scale, stop, keys);
    }};
}

// --- forms ------------------------------------------------------------------------------------
// The receipt for the Restaurant, printed for Titanic and never filled in. Places by the picture.
function receipt(): Sheet {
  const K = 178 / 960, X = (x: number) => (x - 65) * K, Y = (y: number) => (y - 108) * K;
  return {id: 'receipt', title: 'Receipt, Restaurant', kind: 'genuine', about: 'A blank of the purser’s office. Who took meals in the Restaurant had money back on the passage and signed for it here. Its size is inferred.', source: 'Printed for Titanic, unused; Guernsey’s, sale of 20 July 2019, seen in the picture of the lot.', size: [178, 520 * K], pages: 1, lines: [],
    draw(_n, el) {
      el.classList.add('slip'); const t = (s: string, a: number, b: number, y: number, px: number, cls = '', wide = 1) => fitted(el, s, X(a), X(b), Y(y), px * K, cls, wide), dots = (a: number, b: number, y: number) => make(el, 'dots', '', `left:${mm(X(a))};top:${mm(Y(y))};width:${mm((b - a) * K)}`);
      t('WHITE STAR LINE.', 343, 755, 176, 30, 'bold', 1.3); t('No.', 859, 890, 175, 22, 'it'); rule(el, X(437), Y(208), 220 * K, .4, '#26231f'); t('R.M.S.  “TITANIC”', 398, 702, 247, 27, 'gothic');
      t('Voyage No.', 266, 368, 310, 23, 'it'); dots(370, 498, 317); dots(544, 802, 317); t('191', 803, 836, 310, 23, 'it'); t('Name of Passenger', 264, 438, 362, 23, 'it'); dots(440, 905, 368); t('No. of Ticket', 264, 382, 412, 23, 'it'); dots(384, 562, 419); t('No. of Persons', 597, 727, 412, 23, 'it'); dots(729, 908, 419);
      t('Received', 264, 374, 472, 29, 'black'); t('from the Purser the sum of £', 386, 750, 474, 28, 'it'); dots(756, 964, 484); t('rebate for taking meals in the Restaurant.', 210, 720, 524, 28, 'it'); t('Passenger’s Signature', 417, 621, 587, 23, 'it'); dots(622, 964, 595);
      make(el, 'holes', '', `left:${mm(X(166) - .5)};top:0;width:${mm(1)};height:100%`);
    }};
}
// The label of the purser's safe: one half went on the thing, the other to its owner. Only a
// description of the genuine one is known to us, so the words are its own and the setting ours.
function label(): Sheet {
  const W = 145, H = 75, half = W / 2;
  return {id: 'label', title: 'Label of the safe', kind: 'genuine', about: 'One half was tied to what was handed in, the other was its owner’s receipt. Words, number, colour and size as the sale describes them; how they were set is inferred, no picture was found.', source: 'Label no. 2900 of Titanic, both halves together; Christie’s, lot 1486687, read in the description.', size: [W, H], pages: 1, lines: [],
    draw(_n, el) {
      el.classList.add('tag'); const t = (s: string, x: number, y: number, size: number, cls = '') => { const e = make(el, 'p ' + cls, s, `left:${mm(x)};top:${mm(y)};font-size:${mm(size)}`); e.style.transform = 'translate(-50%,-50%)'; };
      for (const c of [half / 2, half * 1.5]) { make(el, 'eye', '', `left:${mm(c)};top:${mm(9)};width:${mm(5)};height:${mm(5)}`); t('McCorquodale & Co. Limited.', c, 16, 1.9); t('White Star Line', c, 25, 5, 'bold'); t('R.M.S. “TITANIC.”', c, 33, 4.1, 'bold'); t('2900', c, c < half ? 52 : 43, 7.5); }
      ['The property will be deposited in the Purser’s safe.', 'The Company will not be liable to passengers for', 'the loss of money, jewels, or ornaments, by theft', 'or otherwise, if not so deposited.'].forEach((s, i) => t(s, half * 1.5, 54 + i * 4, 2.75));
      make(el, 'holes', '', `left:${mm(half - .5)};top:0;width:${mm(1)};height:100%`);
    }};
}
// The rates for messages, as a card at the counter: our own making, the figures the company's.
function rates(): Sheet {
  const W = 200, H = 150;
  return {id: 'rates', title: 'Marconi rates', kind: 'ours', about: 'A card of our own making. Whether one hung at the counter is not known; the rates are those the company gave its passengers.', source: 'White Star Line, information for passengers, 1911 (Canopic).', size: [W, H], pages: 1, lines: [],
    draw(_n, el) {
      const t = (s: string, x: number, y: number, size: number, cls = '', mid = false) => { const e = make(el, 'p ' + cls, s, `left:${mm(x)};top:${mm(y)};font-size:${mm(size)}`); if (mid) e.style.transform = 'translate(-50%,-50%)'; };
      for (const d of [6, 7.4]) make(el, 'edge', '', `inset:${mm(d)};border-width:${mm(d === 6 ? .7 : .2)}`);
      t('WHITE STAR LINE.', W / 2, 22, 9, 'bold', true); rule(el, 80, 31, 40, .35, '#26231f'); t('Marconi Telegrams', W / 2, 42, 9, 'it', true);      t('Ten words', 122, 66, 4.2, 'it'); t('Each word more', 151, 66, 4.2, 'it'); rule(el, 20, 71, 160, .2, '#26231f');
      ([['By Seagate, Sagaponack or Cape Cod', '8s. 4d.', '6d.'], ['By Siasconset or Cape Race', '12s. 6d.', '9d.']] as const).forEach(([a, b, c], i) => { const y = 81 + i * 13; t(a, 21, y, 5.2); t(b, 124, y, 5.2); t(c, 160, y, 5.2); }); rule(el, 20, 103, 160, .2, '#26231f');
      t('Address and signature are not charged for.', W / 2, 113, 4.6, '', true); t('Messages are taken at this office.', W / 2, 125, 5.4, 'bold', true);
    }};
}
// A page of the cash book. The printed lines are those of Olympic's for the voyage begun a week
// before; what Titanic's office took in is not known, so no sum stands here.
const CASH: [string, number, number?][] = [['Cash', 79], ['Charity Account – 1st Class', 109], ['2nd Class', 124, 234], ['Cash and Security Account', 170, 170], ['Chairs', 182], ['Rugs', 197], ['Turkish Baths', 211], ['Swimming Baths', 226], ['Typewriting', 240], ['Clothes pressing', 254], ['Racquets', 268], ['Baggage, Southampton', 283], ['Cherbourg', 298, 197], ['Dogs', 313], ['Passenger account', 327], ['Restaurant to Saloon', 341], ['Channel Passengers', 356], ['Rail Tickets', 370], ['Bicycles', 384], ['Dining Room Guests', 398],
  ['Wine sales', 499], ['Chocolate', 527], ['Post Cards', 542], ['Restaurant', 556], ['Racquet Balls', 570], ['Alcohol Turkish Bath', 584], ['Marconi account', 599], ['Marconi Service', 613], ['Stamp sales', 628], ['Cash Returned', 643]];
function cash(): Sheet {
  const K = 203 / 457, X = (x: number) => (x - 88) * K, Y = (y: number) => (y - 22) * K, H = 726 * K;
  return {id: 'cash', title: 'Cash book, first page', kind: 'ours', about: 'A page of our own making on the printed form of Olympic. What Titanic’s office took in is not known, so the sums are left open.', source: 'Form: cash book of the purser of Olympic, voyage 10, April 1912; H. Aldridge & Son, 2023, lot 217, two pages seen.', size: [203, H], pages: 1, lines: [],
    draw(_n, el, scale, stop) {
      el.classList.add('book'); const t = (s: string, x: number, y: number, size: number, cls = '') => make(el, 'p ' + cls, s, `left:${mm(X(x))};top:${mm(Y(y))};font-size:${mm(size)}`), down = Y(748) - Y(75);
      t('Voyage', 218, 45, 6.6); t('WEST.', 314, 66, 2.9, 'bold'); t('EAST.', 395, 66, 2.9, 'bold'); t('Dr.', 499, 48, 7, 'black'); for (const y of [73, 75]) rule(el, 0, Y(y), 203, .2, RED);
      for (const [x, w] of [[137, .25], [151, .25], [157, .4], [285, .5], [327, .2], [345, .2], [366, .5], [409, .2], [427, .2], [447, .5], [492, .2], [512, .2], [530, .4]]) rule(el, X(x), Y(75), w, down, RED); for (const [a, b, y] of [[285, 366, 163], [447, 530, 90], [447, 530, 167], [447, 530, 405], [447, 530, 428]]) rule(el, X(a), Y(y), (b - a) * K, .3, BLUE);
      for (const [s, y, x = 162] of CASH) t(s, x, y, 3.1, /^(Charity|Cash and)/.test(s) ? 'bold' : ''); for (const [x, y] of [[175, 124], [203, 124], [175, 298]]) t('″', x, y, 3.1);
      ink(el, 'cash', [{text: '1', x: X(290), y: Y(52), hand: 'office', ink: 'blueblack', size: 3.4}, {text: 'Apl.', x: X(104), y: Y(84), hand: 'office', ink: 'blueblack', size: 2.3}, {text: '10', x: X(139), y: Y(84), hand: 'office', ink: 'blueblack', size: 2}] as Entry[], [203, H], scale, stop, []);
    }};
}

const all: Record<string, () => Sheet> = {
  'cabin-list': cabinList, 'outward-3': outwardSheet, receipt, label, rates, cash,
  second: () => book('second', 'Second class, names', 'A book of our own making. A printed list for the second class was aboard; how the office kept its names by cabin is not known.'),
  third: () => book('third', 'Third class, names', 'A book of our own making. The office must have known these names; the sheets it had are lost. The report of 1912 spells them as the company gave them.'),
};
const made = new Map<string, Sheet>();
export const ids = Object.keys(all);
export function sheet(id: string): Sheet { let s = made.get(id); if (!s) made.set(id, s = all[id]()); return s; }

// What was asked: a cabin (C 101), a deck (deck C, or one letter), or part of a name.
const bare = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
export function look(s: Sheet, asked: string): Line[] {
  const q = bare(asked), cabin = /^(?:deck |cabin )?([a-g]) ?(\d{1,3})?$/.exec(q); if (!q) return [];
  if (cabin) return s.lines.filter(l => [...l.cabins].some(c => { const m = /^([A-G]) ?(\d+)/.exec(c); return m && m[1].toLowerCase() === cabin[1] && (!cabin[2] || m[2] === cabin[2]); }));
  const words = q.split(/\s+/); return s.lines.filter(l => { const t = bare(`${l.said} ${l.record?.name ?? ''}`).split(/\s+/); return words.every(w => t.some(v => v.startsWith(w))); });
}
