// The whole starboard side from Stuart's place, 10 April 1912, in six windows:
//
//   node fresh/crew/look/side.mjs <pack> <prefix-> [window,window]
//   python fresh/crew/look/side.py <prefix->
//
// The camera is that of #1751 fitted again by architect, from marks not read in Stuart
// before: stem at her known length, lights of D, E and F from the plans, masts,
// funnels, water at her recorded draught (ship upright), the front level athwart.
// Counter and lights of C are left out and serve as the check: the knuckle falls
// within a pixel, the hull below it 4 to 8 too far out (10 to 16 before). Known fault:
// amidships it has things up to .35 m too far forward (both joints .15). Each window looks along its own middle; side.py then lays
// it on Stuart's plate by the true projection (#1816), so that x may be measured.
import {shots} from '../../shots.mjs';
import {stuart} from '../../ship/readings.mjs';
import {writeFileSync} from 'node:fs';

const [pack = 'fresh', pre = 'side-', only] = process.argv.slice(2);
const {eye, forward: f, up: u, focal: F, size: [sx, sy]} = stuart, mx = sx / 2, my = sy / 2; // the one camera, ship/readings.mjs
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => a.map(v => v / Math.hypot(...a)), r = unit(cross(f, u));
const wins = {a: [420, 2150, 760, 460], b: [1060, 2090, 760, 460], c: [1700, 2030, 760, 460], d: [2340, 1980, 760, 460], e: [2980, 1900, 760, 520], f: [4330, 2050, 760, 520]}, note = {};
const list = Object.entries(wins).filter(([n]) => !only || only.split(',').includes(n)).map(([n, [cx, cy, w, h]]) => {
  const d = unit(f.map((v, i) => v + r[i] * (cx - mx) / F - u[i] * (cy - my) / F)), side = unit(cross(d, [0, 0, 1])), top = cross(side, d), W = Math.round(w * 2.5), H = Math.round(h * 2.5), fov = 2 * Math.atan(h * .625 / F / Math.hypot(1, (cx - mx) / F, (cy - my) / F) * 1.03);
  // What side.py needs: both cameras' axes, in one place of the eye.
  note[n] = {w, h, cx, cy, W, H, focal: H / 2 / Math.tan(fov / 2), axes: [side, top, d], stuart: {axes: [r, u, unit(f)], focal: F, middle: [mx, my]}};
  return {as: pre + n, view: {eye, target: eye.map((v, i) => v + 100 * d[i]), fov: fov * 180 / Math.PI}, w: W, h: H, graded: 0};
});
writeFileSync(new URL(`../../out/${pre}wins.json`, import.meta.url), JSON.stringify(note));
const o = await shots(pack, list, {say: console.log}); for (const e of o.errors) console.log('page:', e); process.exit(0);
