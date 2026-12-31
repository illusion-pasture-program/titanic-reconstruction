// Whether she is under way in what the page shows. Before the blow she always is, by day and
// in the evening: 22 1/4 knots and all her fires lit (way.ts, smoke.ts), and with that come
// her wake, the wave at her bow, the smoke of the first three funnels, her flags and her
// motion in the sea (motion.ts). After the blow the night itself says how fast she still
// goes, when she stands and which fires burn; `knots` is then not asked.
//
// Two exceptions. A photographer's own camera shows her as she lay for him. And whoever opens
// the page may say otherwise: ?knots=0&smoke=0, or a speed.
import {FULL_KNOTS} from './way.ts';

export interface Asked { knots: number | null; smoke: boolean | null }
export function asked(q: URLSearchParams): Asked {
  const k = q.get('knots'), s = q.get('smoke');
  return {knots: k === null ? null : Math.max(0, Math.min(24, +k || 0)), smoke: s === null ? null : s === '1'};
}
export function underWay(a: Asked, view: {focal?: number; size?: unknown} | null): {knots: number; smoke: boolean} {
  const posed = !!(view?.focal && view.size); return {knots: a.knots ?? (posed ? 0 : FULL_KNOTS), smoke: a.smoke ?? !posed};
}
