// A flat lining under all runs in the first-class passages, with the cornice of the walls under it.
//
// Inferred. No photograph of a first-class passage of Olympic or Titanic is known. The likeness is
// Aquitania's first-class corridor of 1914 (RMG G10930, Bedford Lemere): a flat closed ceiling, a
// thin moulding along each side of it, and no beam, pipe or cable seen. The lead's word on #3521: a
// similar ship's photograph goes before the film, which has cased beams there.
//
//   linedAt(d, x, y)   height of the lining over the floor, or null
//
// The lead has accepted the form and the 2.25 m (25 December). Since 26 December it stands on B and C: what hangs
// lower than it is boxed, or, where that would leave a slit, makes the ceiling itself lower, down to 2.12
// (passage-trunks.mjs). What hangs lower than that still comes through; tests/fresh-passage-sight.test.js keeps the
// metres. FRESH_LINING=off leaves it out.
import {newOn} from './passage-decks.mjs';
export const EVIDENCE = 'RMG G10930, Aquitania, first-class corridor, 1914', TRIAL = [{d: 'C', x0: 120, x1: 140, y0: 6.98, y1: 8.43, h: 2.25}];
// Every first-class passage of these decks, whose breadth bare-steel.mjs knows. What hangs lower
// than the lining there is cased in: passage-trunks.mjs.
const PASSAGES = ['B', 'C'].map(d => ({d, x0: 20, x1: 235, y0: -15, y1: 15, h: 2.25, every: true}));
export const LINED = process.env.FRESH_LINING === 'trial' ? TRIAL : process.env.FRESH_LINING === 'off' ? [] : PASSAGES.filter(p => !newOn(p.d)) /* the owner's verdict of 26 December withdrew it: it goes deck by deck, where the new passages come (passage-decks.mjs) */;
export const everyWay = d => LINED.some(l => l.d === d && l.every);
// Where a cross passage opens into a lined one, one stretch of deck reaches over both. It is cut here
// at the edges of the lining: [{R, a, b}] across the ship at x, as bare-steel.mjs has them.
export const cutAtLining = (d, x, s) => {
  const l = s.R === null && LINED.find(l => l.d === d && x > l.x0 && x < l.x1 && l.y0 < s.b && l.y1 > s.a); if (!l) return [s];
  const Y = [s.a, ...[l.y0, l.y1].filter(y => y > s.a + .08 && y < s.b - .08), s.b]; return Y.slice(1).map((b, i) => ({R: null, a: Y[i], b}));
};
export const linedAt =(d, x, y) => LINED.find(l => l.d === d && x > l.x0 && x < l.x1 && y > l.y0 && y < l.y1)?.h ?? null;
