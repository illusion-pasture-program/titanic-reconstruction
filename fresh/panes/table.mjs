// The owner's question in one table: for each kind of glass, when it begins to leak and when it breaks.
//
//   node fresh/panes/table.mjs [weak|middle|strong] [seconds the load is held, 60]
import {KINDS, CASES, RHO, G, PSI, gone, leaks} from './glass.mjs';

// The size that stands for each kind: the commonest, or the one that matters most.
export const SIZES = {
  'light-small': {w: .253, h: .253, round: true}, 'light-large': {w: .431, h: .431, round: true}, 'light-oval': {w: .38, h: .507}, 'light-tall': {w: .572, h: .70}, 'screen-a': {w: .77, h: .942}, 'side-b': {w: .70, h: .85},
  'house-cast': {w: .49, h: 1.06}, 'hall': {w: .72, h: 1.105}, 'room': {w: .88, h: 1.57}, 'bridge': {w: .69, h: .89}, 'inner': {w: .45, h: .90}, 'leaded': {w: .5, h: 1}, 'skylight': {w: .54, h: .66}, 'dome': {w: .3, h: .3},
};
if (import.meta.filename === process.argv[1]) {
  const c = CASES[process.argv[2] ?? 'middle'], secs = +(process.argv[3] ?? 60); console.log(`${process.argv[2] ?? 'middle'}: ${c.says}; load held ${secs} s\nkind | clear size m | glass mm | leaks l/min at 1 m | 1 in 10 | half | 9 in 10 broken: m of sea water (lb/sq in), even over the pane`);
  for (const [k, q] of Object.entries(SIZES)) { const f = p => { const h = gone(p, k, q, c, secs); return `${h.toFixed(h < 10 ? 2 : 0)} (${(h * RHO * G / PSI).toFixed(h < 10 ? 1 : 0)})`; }; console.log(`${KINDS[k].says} | ${q.round ? q.w.toFixed(2) + ' round' : q.w.toFixed(2) + ' x ' + q.h.toFixed(2)} | ${KINDS[k].t[c.thick]} | ${leaks(k, q, 1).toFixed(leaks(k, q, 1) < 10 ? 1 : 0)} | ${f(.1)} | ${f(.5)} | ${f(.9)}`); }
}
