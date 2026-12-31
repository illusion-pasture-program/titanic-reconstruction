// Where to stand to see a room. The build stores one place for each room, for
// the deck plan and the search box. It also prints places for the page:
//   node fresh/eyes.mjs cabin-c-102 d-galley
import {plan, roomOf, itemsIn, inside} from './ship/plan.mjs';

const TURNS = 24;
// Rooms whose walls are thicker than the plan knows. The oak front of the enquiry office is half a metre
// deep, and the best place by the plan lay inside its forward shutter. x, y, k: which of the TURNS, t: how far.
const STAND = {'c-enquiry-office': {x: 159.775, y: -13.042, k: 9, t: 4.3}};
export function eyeFor(id) {
  const r = roomOf(id), [x0, y0, x1, y1] = r.box;
  const items = itemsIn(id).map(i => ({x: i.x, y: i.y, c: Math.cos(i.angle ?? 0), s: Math.sin(i.angle ?? 0), l: (i.length ?? 1) / 2, b: (i.breadth ?? 1) / 2, h: i.height ?? 1}));
  const clear = (x, y, gap, high) => !items.some(i => { if (i.h < high) return false; const dx = x - i.x, dy = y - i.y; return Math.abs(dx * i.c + dy * i.s) < i.l + gap && Math.abs(dy * i.c - dx * i.s) < i.b + gap; });
  // Not over a hole in the deck, nor in a coal shoot: a cabin forward on F had its place there, and one fell to the hold.
  const holes = plan.cuts.filter(c => c.deck === r.d && c.a < x1 && c.b > x0 && c.lo < y1 && c.hi > y0), whole = (x, y, gap) => !holes.some(c => x > c.a - gap && x < c.b + gap && y > c.lo - gap && y < c.hi + gap && (c.name?.startsWith('coal shoot') || !c.outline || inside(c.outline, x, y) || [[gap, 0], [-gap, 0], [0, gap], [0, -gap]].some(([a, b]) => inside(c.outline, x + a, y + b))));
  const free = (x, y, gap, high) => whole(x, y, gap) && inside(r.ring, x, y) && [[gap, 0], [-gap, 0], [0, gap], [0, -gap]].every(([a, b]) => inside(r.ring, x + a, y + b)) && clear(x, y, gap, high);
  let spots = [];
  for (const [gap, high] of [[.35, .5], [.3, 1.2], [.2, 1.2], [.12, 1.5]]) {
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) { const x = x0 + (x1 - x0) * (i + .5) / 13, y = y0 + (y1 - y0) * (j + .5) / 13; if (free(x, y, gap, high)) spots.push([x, y]); }
    if (spots.length) break;
  }
  if (!spots.length) spots = [r.mid];
  // How far one sees each way, over the low things and up to the tall ones.
  let best = null;
  for (const [x, y] of spots) {
    const far = Array.from({length: TURNS}, (_, k) => {
      const c = Math.cos(k / TURNS * 2 * Math.PI), s = Math.sin(k / TURNS * 2 * Math.PI); let t = .3;
      while (t < 11 && inside(r.ring, x + c * t, y + s * t) && clear(x + c * t, y + s * t, .05, 1.3)) t += .35;
      return t;
    });
    for (let k = 0; k < TURNS; k++) {
      let score = 0; for (let j = -2; j <= 2; j++) score += Math.min(9, far[(k + j + TURNS) % TURNS]) * (j ? 1 : 1.5);
      if (!best || score > best.score) best = {score, x, y, k, t: far[k]};
    }
  }
  if (STAND[id]) best = {...best, ...STAND[id]};
  const a = best.k / TURNS * 2 * Math.PI, z = r.floor(best.x), d = Math.max(2, best.t);
  const tall = Math.min(1.62, r.height - .25);
  return {name: r.name, eye: [best.x, best.y, z + tall], target: [best.x + Math.cos(a) * d, best.y + Math.sin(a) * d, z + Math.min(1.15, tall - .2)], fov: 78};
}
// Is this room nothing but a shaft: is even its best standing point over a hole in its deck? The page puts nobody
// into one (app/beside.ts). A stair hall has its landing and is none. A closed casing counts as one: it has no door.
export function shaftOf(id, [x, y] = eyeFor(id).eye) {
  const {d, purpose} = roomOf(id);
  return purpose === 'casing' || plan.cuts.some(c => c.deck === d && (c.outline ? inside(c.outline, x, y) : x > c.a && x < c.b && y > c.lo && y < c.hi));
}
if (process.argv[1]?.endsWith('eyes.mjs')) {
  const round = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'number' ? +x.toFixed(3) : x));
  console.log(JSON.stringify(process.argv.slice(2).map(id => [id, round(eyeFor(id))])));
}
