// The edge of a single leaf where its knob belongs, a or b, in the frame it is drawn in, at `y`.
// The page hangs a leaf by its place in the ship (first-doors.mjs, app/doors.ts), whichever way round
// its maker drew it. The makers put the knob always at b, and on some hundred leaves that was the edge
// with the hinges. A file of its own: first-doors.mjs is read by plan.mjs before core.mjs is ready.
import {through} from './core.mjs';
import {hingeAt} from './first-doors.mjs';
export function freeEdge(g, a, b, y) {
  const [p, q] = [a, b].map(x => { let w = [x, y, 0]; for (let i = g.stack.length - 1; i >= 0; i--) w = through(g.stack[i], w); return w; }); return hingeAt(p, q, p[2]) ? a : b;
}
