// Her black side prints black, not navy blue, and nothing else moves (trueDark in fresh/app/post.wgsl).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const text = f => readFileSync(new URL('../fresh/app/' + f, import.meta.url), 'utf8'), post = text('post.wgsl');
const body = post.slice(post.indexOf('fn trueDark('), post.indexOf('\n}', post.indexOf('fn trueDark(')));
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, W = [.2126, .7152, .0722], lum = c => c.reduce((s, v, i) => s + v * W[i], 0);
// The numbers are read from the shader, so that a change there is judged here.
const low = +body.match(/smoothstep\(([\d.]+) \* top, top, y\)/)?.[1], [cool, blue] = [...body.matchAll(/smoothstep\(([\d.]+), ([\d.]+), lean\)/g)].map(m => [+m[1], +m[2]]);
const FILM = +post.match(/trueDark\(printed\(c, f\.clip\.xy\), light, U\.lens\.w, ([\d.]+)\)/)?.[1], PLAIN = +post.match(/c = trueDark\(c, light, 1\.0, ([\d.]+)\)/)?.[1];
const at = (print, light, top) => {
  const o = print.map(v => v / 255), y = lum(o), lean = light[2] / light[0], k = (1 - smooth(low * top, top, y)) * smooth(...cool, lean) * (1 - smooth(...blue, lean)), q = light.map(v => v ** (1 / 2.2)), l = lum(q);
  return o.map((v, i) => 255 * (v + (q[i] * y / l - v) * k));
};

test('both prints use it, each with its own limit', () => { assert.ok(low > 0 && cool && blue); assert.ok(FILM > 0 && PLAIN > FILM); });

// Prints as measured in stern, bow-port and stuart; the light has blue 1.66, 1.72 and 1.33 times red there.
test('black plate under the sky is black with a breath of blue', () => {
  for (const [print, light] of [[[11, 19, 28], [.0118, .0155, .0196]], [[12, 21, 31], [.0122, .0161, .021]], [[36, 41, 47], [.03, .035, .04]]]) {
    const o = at(print, light, PLAIN); assert.ok(o[2] / o[0] < 1.4 && o[2] >= o[0], `${o.map(Math.round)}`); assert.ok(Math.abs(lum(o) - lum(print)) < 1, 'its lightness moved');
  }
});
// The prints are measured; the light beside each is chosen, and only gives the lean to blue.
test('white paint, sea, wood and the ensign stay as they were', () => {
  for (const [what, print, light, top] of [['white in shade, film', [39, 61, 78], [.12, .15, .167], FILM], ['sea, film', [53, 70, 73], [.12, .15, .167], FILM], ['white in shade', [116, 131, 138], [.12, .15, .167], PLAIN], ['sea', [118, 130, 137], [.22, .25, .28], PLAIN], ['mahogany', [52, 30, 18], [.03, .014, .008], PLAIN], ['ensign', [6, 20, 74], [.004, .012, .09], PLAIN]])
    at(print, light, top).forEach((v, i) => assert.ok(Math.abs(v - print[i]) < 1.5, `${what}: ${print} -> ${at(print, light, top).map(Math.round)}`));
});
test('only the outside by day and dusk asks for it in the look of the film', () => {
  const moods = text('moods.ts'); assert.equal([...moods.matchAll(/deep: 1\b/g)].length, 2); assert.match(moods, /grain: \.011, deep: 0/); assert.match(text('renderer.ts'), /m\.deep \* g\], 52\)/);
});
// A black that takes no light glinted in the sun: gaps under plates and the panes of the doors stood brown (shell-side#12).
test('stuff without a skin has next to no glint of the sun', () => assert.match(text('scene.wgsl'), /c \+= ggx\([^\n]*sunNow \* \(1\.0 - 0\.85 \* nap\)/));
