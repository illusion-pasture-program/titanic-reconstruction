// Do things read on photographs of Titanic stand in step with the frames?
//   node fresh/crew/tools/steel-phase.mjs
// Side lights must lie midway between two frames, so they show how far the reading
// itself slips along the ship. That slip is then taken off the posts of A and B.
import {readFileSync} from 'node:fs';
import {FRAMES, nearest, middle} from '../../ship/steel.mjs';
import * as side from '../../ship/side.mjs';
import {plan} from '../../ship/plan.mjs';
const f2 = v => (v >= 0 ? '+' : '') + v.toFixed(2), rms = a => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length), mean = a => a.reduce((s, v) => s + v, 0) / a.length;
const step = x => { const i = FRAMES.findIndex(f => f.x > x); return FRAMES[i].x - FRAMES[i - 1].x; };
// Circular mean of the offset from mid-frame, in a window: no choice of frame needed.
function slip(xs, at, wide = 14) {
  const near = xs.filter(x => Math.abs(x - at) < wide); if (near.length < 4) return null;
  let c = 0, s = 0; for (const x of near) { const t = 2 * Math.PI * (x - middle(x)) / step(x); c += Math.cos(t); s += Math.sin(t); }
  return {by: Math.atan2(s, c) / (2 * Math.PI) * .9144, sure: Math.hypot(c, s) / near.length, n: near.length};
}
const L = side.C_LIGHTS, big = L.large, ports = plan.ports.map(p => p.x ?? p.at?.[0]).filter(Number.isFinite);
console.log('large lights of C, offset from mid-frame: rms', rms(big.map(x => x - middle(x))).toFixed(3), '(by chance .264)');
for (let x = 40; x < 200; x += 12) { const a = slip(big, x), b = slip([...L.tall, ...big], x); console.log('x', x, 'slip', a ? f2(a.by) + ' sure ' + a.sure.toFixed(2) + ' n ' + a.n : '-', '| with tall', b ? f2(b.by) + ' ' + b.sure.toFixed(2) : '-'); }
console.log('posts of A, as read and with the slip taken off:');
for (const x of side.A_POSTS) { const s = slip(big, x, 16), y = s ? x - s.by : x, n = nearest(y); console.log(x.toFixed(2), nearest(x).name, f2(nearest(x).off), '| slip', s ? f2(s.by) + ' (' + s.sure.toFixed(2) + ')' : '-', '->', n.name, f2(n.off)); }
const W = plan.weather; console.log('windows of A, pitch', W.pitch, W.windows.map(w => { const n = nearest(w.x); return n.name + f2(n.off); }).join(' '));
for (const e of W.ends ?? []) console.log('posts of B', (e.posts ?? []).map(x => x.toFixed(2) + ' ' + nearest(x).name + f2(nearest(x).off)).join(' '));
console.log(Object.keys(W), Object.keys(side).join(' '));
void readFileSync;
