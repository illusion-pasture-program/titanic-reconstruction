// Points of the ship by which a photograph of an open deck can be placed.
//   node fresh/crew/tools/decks-model.mjs [boat|A|B|C|D] [xa xb]    walls with openings, posts, houses, davits near there
import {plan, deckZ, deckHalf, JOINTS} from '../../ship/plan.mjs';
import {A_POSTS, B_WINDOWS} from '../../ship/side.mjs';
import {edgeHalf} from '../../ship/sheets.mjs';
const [d = 'A', a = 40, b = 220] = process.argv.slice(2), lo = +a, hi = +b, r = v => typeof v === 'number' ? +v.toFixed(3) : v;
console.log('deck z', [lo, (lo + hi) / 2, hi].map(x => `${x}: ${r(deckZ(d, x))} half ${r(deckHalf(d, x))} edge ${r(edgeHalf(x))}`).join(' | '), 'joints', JOINTS.at.map(r));
if (d === 'A') console.log('posts', A_POSTS.filter(x => x >= lo && x <= hi).map(r).join(' '));
if (d === 'B') console.log('B windows', B_WINDOWS.filter(w => w.x >= lo && w.x <= hi).map(w => r(w.x)).join(' '));
const H = plan.houses[d];
for (const w of H.walls) {
  const [p, q] = [w.p, w.q]; if (Math.max(p[0], q[0]) < lo || Math.min(p[0], q[0]) > hi) continue;
  const o = w.opening; console.log(`${w.room ?? ''} (${p.map(r)}) (${q.map(r)}) rise ${r(w.rise ?? 0)}${o ? ` OPEN ${o.type ?? o.kind ?? ''} ${r(o.start)}..${r(o.end)} sill ${r(o.sill ?? 0)} h ${r(o.height ?? 0)}` : ''}`);
}
