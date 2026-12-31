// Sets print in real type for whatever carries it: notices, cards, labels, forms.
//
// `layout(doc)` breaks the lines and gives each word its place in millimetres from the upper left
// corner of the sheet. `setType(g, p, doc, …)` lays it on paper: near by, one small face a letter
// from the sheet of letters (paper-print.py); from the middle of the room the headings stay letters
// and a line of text is one face with running type on it; from afar a block of lines is one face.
// Paper is x out of the sheet, y to the right of its reader, z up, the origin at the middle of its
// foot; whoever lays it on a table or round a post turns it with g.at or gives `bend`.
import {readFileSync} from 'node:fs';
import {addMaterial} from '../core.mjs';

const T = JSON.parse(readFileSync(new URL('./paper-print.json', import.meta.url), 'utf8')), EM = 36, SMALL = 18, LEAD = 1.22, FLY = .00025;
export const PAPERS = {white: [1, 1, 1], cream: [.90, .855, .76], buff: [.80, .69, .50], blue: [.62, .72, .80]};
const SIGN = (cut, c) => { const s = T.cuts[cut].signs[c]; if (!s) throw Error(`the sheet of letters has no ${c} (${cut})`); return s; };
const joined = text => [...text.replaceAll('ffi', 'ﬃ').replaceAll('ff', 'ﬀ').replaceAll('fi', 'ﬁ').replaceAll('fl', 'ﬂ')];
export const breadth = (text, em, cut = 'R', track = 0) => joined(text).reduce((n, c) => n + (c === ' ' ? T.cuts[cut].space : SIGN(cut, c)[4]) * em / EM + track, 0);

// *bold* and _italic_ inside a line of text.
const words = (text, cut) => { let now = cut; const out = []; for (const w of text.split(/\s+/)) { if (!w) continue; const bits = []; for (const b of w.split(/([*_])/)) { if (b === '*') now = now === 'B' ? cut : 'B'; else if (b === '_') now = now === 'I' ? cut : 'I'; else if (b) bits.push([b, now]); } if (bits.length) out.push(bits); } return out; };

// What a document is made of, one after the other:
//   ['c', text, em, cut]           a line in the middle; set closer if it is too long
//   ['p', text, em]                a paragraph, both edges straight
//   ['l', text, em, cut]           a line from the left
//   ['r', length]  ['s', height]   a rule in the middle; room
//   ['t', [[x, text, cut, 'r'], …], em]   a row of a table, x as a share of the breadth; 'r': ends there, 'm': its middle
//   ['f', [[x, text, x1], …], em]  a row of a form: words, then a dotted line as far as x1
// `fit`: the sizes may be changed together so that the sheet is full, never over.
export function layout(doc) {
  const {w, h, margin: M = Math.min(w, h) * .085} = doc, wide = w - 2 * M;
  const go = k => {
    const runs = [], rules = [...(doc.rules ?? [])]; let y = M; const put = (text, cut, em, x, base, track = 0, space = 0) => runs.push({text, cut, em, x, y: base, track, space});
    for (const [what, ...a] of doc.text) {
      if (what === 's') { y += a[0] * k; continue; }
      if (what === 'r') { rules.push([w / 2 - a[0] / 2, w / 2 + a[0] / 2, y + 1.2 * k, .35]); y += 2.6 * k; continue; }
      const em = a[1] * k, cut = a[2] ?? 'R';
      if (what === 'c' || what === 'l') { let e = em, l = breadth(a[0], e, cut); if (l > wide) { e *= wide / l; l = wide; } y += e * .80; put(a[0], cut, e, what === 'c' ? (w - l) / 2 : M, y); y += em * (LEAD - .80); continue; }
      if (what === 't') {
        // The columns stay where they are; a row that would run together is set smaller.
        const left = ([x, text, c = 'R', end], e) => M + x * wide - (end ? breadth(text, e, c) * (end === 'r' ? 1 : .5) : 0), runsIn = e => a[0].some((q, i) => i && left(a[0][i - 1], e) + breadth(a[0][i - 1][1], e, a[0][i - 1][2]) > left(q, e) - .35 * e); let e = em; while (e > 1.5 && runsIn(e)) e *= .97;
        y += em * .80; for (const q of a[0]) put(q[1], q[2] ?? 'R', e, left(q, e), y); y += em * (LEAD - .80) + .4 * k; continue;
      }
      if (what === 'f') { y += em * .95; for (const [x, text, to] of a[0]) { put(text, 'I', em, M + x * wide, y); if (to) rules.push([M + x * wide + breadth(text, em, 'I') + em * .2, M + to * wide, y + em * .08, .2, true]); } y += em * .65; continue; }
      if (what !== 'p') throw Error(`${what} is no part of a document`);
      const W = words(a[0], 'R'), gap = T.cuts.R.space * em / EM, len = b => b.reduce((n, [s, c]) => n + breadth(s, em, c), 0), lines = [[]]; let n = 0;
      for (const b of W) { const l = len(b); if (lines.at(-1).length && n + gap + l > wide) { lines.push([]); n = 0; } n += (lines.at(-1).length ? gap : 0) + l; lines.at(-1).push([b, l]); }
      for (const [i, L] of lines.entries()) { y += em * .80; const free = wide - L.reduce((s, [, l]) => s + l, 0), sp = i < lines.length - 1 && L.length > 1 ? free / (L.length - 1) : gap; let x = M; for (const [b, l] of L) { let u = x; for (const [s, c] of b) { put(s, c, em, u, y); u += breadth(s, em, c); } x += l + sp; } y += em * (LEAD - .80); }
      y += em * .35;
    }
    return {runs, rules, end: y, w, h};
  };
  let page = go(1); const room = h - M; if (doc.fit === false) { if (page.end > room + .5) throw Error(`${doc.id}: the text is ${(page.end - room).toFixed(1)} mm too long`); return page; }
  let lo = .4, hi = doc.most ?? 2.3; for (let i = 0; i < 18; i++) { const k = (lo + hi) / 2; if (go(k).end <= room) lo = k; else hi = k; } page = go(lo); if (page.end > room + .5) throw Error(`${doc.id}: the text does not go on its sheet`);
  const down = Math.max(0, room - page.end) / 2; for (const r of page.runs) r.y += down; page.rules = page.rules.map(([a, b, y, ...q]) => [a, b, y + down, ...q]); return page;
}
const pages = new Map(); export const pageOf = doc => { if (!pages.has(doc.id)) pages.set(doc.id, doc.page?.() ?? layout(doc)); /* `page`: places read off a genuine sheet */ return pages.get(doc.id); };

// `form`: near, plain or far. `paper`: false where the thing itself is the paper. `bend`:
// radius, for a sheet round a post. `rise`: how far a sheet stands up at a share of its breadth. `dots`: writing lines as dots, else as one thin line.
export function setType(g, p, doc, {form = 'plain', paper = true, bend = 0, rise, dots: dotted = form === 'near'} = {}) {
  const page = pageOf(doc), {w, h} = page, s = p.sheet('type', 'paper-print'), tint = PAPERS[doc.paper ?? 'white'], mat = `${s.mat}/${doc.paper ?? 'white'}`, was = g.material; if (!tint) throw Error(`no paper called ${doc.paper}`);
  addMaterial(mat, {...s.material, tint, known: 'Printed paper: Old Standard (OFL) after the type of the time. Colour of the paper inferred'}); g.mat(mat);
  const point = (x, y, out) => { const u = (x - w / 2) / 1000, z = (h - y) / 1000; if (rise) out += rise(x / w); if (!bend) return [[out, u, z], [1, 0, 0]]; const a = u / bend, c = Math.cos(a), n = Math.sin(a); return [[(bend + out) * c - bend, (bend + out) * n, z], [c, n, 0]]; };
  // A face from x0, y0 (upper left) to x1, y1 in millimetres, with a box of the sheet in dots from its upper left.
  const face = (x0, y0, x1, y1, [a, b, c, d], out, n = 1) => { for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n, X0 = x0 + (x1 - x0) * u0, X1 = x0 + (x1 - x0) * u1, A = a + (c - a) * u0, C = a + (c - a) * u1, v = [[X0, y1, A, d], [X1, y1, C, d], [X1, y0, C, b], [X0, y0, A, b]].map(([x, y, q, r]) => { const [pos, nor] = point(x, y, out); return g.vertex(pos, nor, s.uv(q, T.h - r)); }); g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); } };
  const B = [T.blank[0], T.blank[1], T.blank[0] + 1, T.blank[1] + 1], many = l => bend ? Math.max(1, Math.ceil(l / 1000 / bend / .06)) /* at .2 the flat pieces dipped into the post by a millimetre, and the wood stood through the card */ : rise ? Math.max(1, Math.round(l / w * 5)) : 1; if (paper) face(0, 0, w, h, B, 0, many(w));
  const letters = r => { const k = r.em / EM; let x = r.x, i = 0; for (const c of joined(r.text)) { if (c === ' ') { x += T.cuts[r.cut].space * k + r.track; continue; } const [sx, sy, sw, before, adv] = SIGN(r.cut, c), low = /[gjpqyQ,;()[\]/]/.test(c) || r.cut === 'I' && /[fJﬀﬁﬂﬃ]/.test(c) ? T.low : 2; face(x - before * k, r.y - T.up * k, x + (sw - before) * k, r.y + low * k, [sx, sy, sx + sw, sy + T.up + low], FLY * (1 + i++ % 2 * .4)); x += adv * k + r.track; } };
  const running = (x0, x1, y, em, n) => { const k = em / SMALL, [rx, ry, rw, rh] = T.rows[n % T.rows.length], l = Math.min(rw, (x1 - x0) / k), from = rx + (rw - l) * ((n * .37) % 1); face(x0, y - 17 * k, x1, y + 7 * k, [from, ry, from + l, ry + rh], FLY, many(x1 - x0)); };
  if (form === 'near') for (const r of page.runs) letters(r);
  else {
    // Few letters are all drawn; of many only what is larger than the running text.
    const count = r => [...r.text].filter(c => c !== ' ').length, all = page.runs.reduce((n, r) => n + count(r), 0), body = (() => { let n = 0; for (const r of [...page.runs].sort((a, b) => a.em - b.em)) if ((n += count(r)) >= all / 2) return r.em; })(), big = r => form === 'plain' && (all < 260 || r.em > body * 1.18), rows = new Map(); for (const r of page.runs) if (big(r)) letters(r); else { const k = r.y.toFixed(2); (rows.get(k) ?? rows.set(k, []).get(k)).push(r); }
    // Words of one row that stand close are one line; a table keeps its columns.
    const L = []; for (const R of rows.values()) { let at = null; for (const r of R.sort((a, b) => a.x - b.x)) { const e = r.x + breadth(r.text, r.em, r.cut, r.track); if (at && r.x - at.x1 < r.em * 1.2) at.x1 = e; else L.push(at = {x0: r.x, x1: e, y: r.y, em: r.em}); } }
    if (form === 'plain') L.forEach((l, i) => running(l.x0, l.x1, l.y, l.em, i));
    else { L.sort((a, b) => a.y - b.y || a.x0 - b.x0); const blocks = []; for (const l of L) { const b = blocks.findLast(b => Math.abs(b.x0 - l.x0) < l.em * 3 && l.y - b.y1 < l.em * 3); if (b) { b.y1 = l.y; b.x1 = Math.max(b.x1, l.x1); b.n++; } else blocks.push({x0: l.x0, x1: l.x1, y0: l.y - l.em * .72, y1: l.y, n: 1, em: l.em}); } for (const [i, b] of blocks.entries()) { const [rx, ry, rw, rh] = T.rows[i % T.rows.length]; face(b.x0, b.y0, b.x1, b.y1 + b.em * .2, [rx, ry, rx + rw, ry + rh], FLY, many(b.x1 - b.x0)); } }
  }
  if (form !== 'far') { const I = SIGN('B', '—'), ink = [I[0] + I[2] * .4, I[1] + T.up - .283 * EM, I[0] + I[2] * .6, I[1] + T.up - .283 * EM + .01]; g.mat('store/ink-black'); for (const [a, b, y, t, dots] of page.rules) { if (!dots) face(a, y - t / 2, b, y + t / 2, ink, FLY, many(b - a)); else if (dotted) for (let x = a, k = 0; x < b - .3 && k < 60; k++) { const step = Math.max(1.5, (b - a) / 60); face(x, y - t / 2, x + step * .35, y + t / 2, ink, FLY); x += step; } else face(a, y - t / 4, b, y + t / 4, ink, FLY, many(b - a)); } for (const [a, b, c, d, t] of doc.frames ?? []) for (const q of [[a, b, c, b + t], [a, d - t, c, d], [a, b, a + t, d], [c - t, b, c, d]]) face(...q, ink, FLY, many(q[2] - q[0])); }
  g.material = was; return page;
}
