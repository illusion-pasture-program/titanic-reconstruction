// Our picture as a plate of 1912 would have seen it, so that like is compared
// with like. Such a plate is blind to red and nearly so to orange, sees blue as
// white, and was printed hard. What is left between the two pictures after that
// is ours: light, paint, haze.
//
//   node fresh/crew/plate.mjs <set> [--haze 6e-5] [--day 1] [--set '{"lamp": 0}'] [--paint '{"black": {"rough": 0.4}}'] [--as name]
//   node fresh/crew/photos.mjs plate <set>             the same
//
// 1. Draws ours from the photographer's place and keeps the light itself, red,
//    green and blue apart, before exposure and curve (contact shade and the glow of
//    the lens are in it).
// 2. Asks, for a net of places, what stuff and part of ours stands there. A place
//    counts only if the same stuff lies all round it, so that an edge a few dots
//    off does no harm.
// 3. plate.py finds kind of plate, exposure, hardness, how strong the sun was that day
//    and the greys of the scan's black and white from KNOWN stuffs, prints ours with
//    them, and says for every stuff by how many times its light differs from hers
//    (x .5: hers has half).
//
// In the set's file, all optional: "tone": {"sun": [x, y, z], where the sun stood if her
// shadows show it; "plate": "ordinary"; "known": "white|buff", stuffs to judge by, a
// pattern; "not": "lounge", parts and stuffs that must not judge}. Light that the sun
// throws back from decks and walls stays as baked, with our sun: near a sunlit deck do
// not trust less than a third of a stop.
//
// Pictures and table: fresh/out/photos/<set>/plate.jpg, plate.json. The package is
// fresh-photos unless PACK says another; APP=/fresh/out/... draws with a copy of the page.
import {execFileSync} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {page} from './look/page.mjs';
import {place} from '../shots.mjs';
import {HAZE} from '../ship/daylight.mjs';

const here = import.meta.dirname;
export const APP = process.env.APP ?? '/fresh/app/', LOG = [-14, 4]; // stops held by the 256 steps of a dot

// A page with a renderer of its own whose last step writes the logarithm of the
// light in place of the print. `draw(view, w, h, look, sea)` gives a PNG and the exposure.
// Tries other paints on a pack without building it: {"rivetsBlack": {"rough": 0.448}}.
// Things wear one of six grades of a store paint, name~0 to name~5: a trial on the
// plain name goes to all of them, and one that finds no paint at all is an error.
export const painted = paint => `(() => { const P = ${JSON.stringify(paint)}, old = window.fetch; window.fetch = async (u, ...r) => { const a = await old(u, ...r); if (!/ship\\.json/.test(String(u.url ?? u))) return a; const j = await a.json(), plain = n => n.replace(/~\\d+$/, ''); for (const n in P) if (!j.materials.some(m => m.name === n || plain(m.name) === n)) throw Error('no paint ' + n + ' in this pack'); for (const m of j.materials) Object.assign(m, P[plain(m.name)], P[m.name]); return new Response(JSON.stringify(j), {headers: {'content-type': 'application/json'}}); }; return 1; })()`;
// `first` is run in the page before the pack is loaded: such a trial, for one.
export async function bare(pack, say = console.log, first = '') {
  const free = await place('page', 3, say), b = await page('http://localhost:5229/fresh-save', 'document.readyState === "complete"').catch(e => { free(); throw e; });
  const close = async () => { await b.close(); free(); };
  try {
    if (first) await b.run(first);
    await b.run(`(async () => {
      const {Renderer, cameraFor} = await import('${APP}renderer.ts'), make = GPUDevice.prototype.createShaderModule; let cut = 0;
      GPUDevice.prototype.createShaderModule = function (d) {
        const swap = (s, a, z) => { if (!s.includes(a)) return s; cut++; return s.replace(a, () => z); };
        let code = swap(d.code, 'sum += agx(c * U.look.x);', 'sum += c;');
        code = swap(code, 'c = clamp((c - 0.5) * U.near.w + 0.5, vec3f(0.0), vec3f(1.0));', 'return vec4f(clamp((log2(max(c, vec3f(1e-9))) - (${LOG[0]}.0)) / ${LOG[1] - LOG[0]}.0, vec3f(0.0), vec3f(1.0)) + (hash(f.clip.xy) - 0.5) / 255.0, 1.0);');
        return make.call(this, {...d, code}); };
      window.raw = new Renderer(); await raw.start(document.createElement('canvas'), '/${pack}/', () => {}); GPUDevice.prototype.createShaderModule = make;
      if (cut !== 2) throw Error('post.wgsl has changed: plate.mjs no longer finds the print');
      window.camOf = cameraFor; window.level = 10.35; const q = raw.device.queue, old = q.writeBuffer.bind(q);
      q.writeBuffer = (b, o, d, ...a) => { if (d instanceof Float32Array && Math.abs(d[111] - 129.54) < .01) d[108] = window.level; return old(b, o, d, ...a); }; return 1; })()`);
  } catch (e) { await close(); throw e; }
  const draw = (view, w, h, look = {}, sea = 10.35, sun = {}) => b.run(`(async () => { const v = ${JSON.stringify(view)}, L = ${JSON.stringify(look)}, D = raw.pack.daylight, S = ${JSON.stringify(sun)}; window.level = ${sea};
    window.noon ??= {sun: D.sun, sunColor: D.sunColor}; D.sun = S.from ?? noon.sun; D.sunColor = S.off ? [0, 0, 0] : noon.sunColor;
    Object.assign(raw.look, {auto: v.exposure === undefined && L.exposure === undefined, exposure: v.exposure ?? 1, day: 1, lamp: 1, grey: false, contrast: 1, haze: ${HAZE}, shade: .8, glow: .05, grade: 0, mood: '', ...L});
    const p = await raw.picture(camOf(v, ${w}, ${h}), ${w}, ${h}, 2);
    return {png: await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(p); }), unit: raw.taken.unit, exposure: raw.taken.exposure, day: raw.look.day, lamp: raw.look.lamp}; })()`);
  // What stands at dots of a picture of w x h, from the same data as is drawn.
  const what = (c, w, h, dots, past = 0) => b.run(`(() => { const c = ${JSON.stringify(c)}, D = ${JSON.stringify(dots)}, V = raw.solid, n = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const f = n(c.forward), r = n(x(f, c.up)), u = x(r, f), k = c.crop[2] / ${w}, sun = n(raw.pack.daylight.sun /* where the last picture had it */);
    return D.map(([i, j]) => { const X = c.crop[0] + i * k - c.size[0] / 2, Y = c.crop[1] + j * k - c.size[1] / 2, way = n(f.map((v, q) => v * c.focal + r[q] * X - u[q] * Y)), skip = ${past} / way.reduce((s, v, q) => s + v * f[q], 0), from = c.eye.map((v, q) => v + way[q] * skip), h = V.cast(from, way, 3000);
      const wet = way[2] < -.0004 ? (from[2] - window.level) / -way[2] : Infinity; if (!h || h.t > wet) return wet < Infinity && window.level > 0 ? ['sea', 'sea', 0, 0] : ['sky', 'sky', 0, 0]; const m = V.material(h.kind), id = raw.pack.parts[h.part].id, at = from.map((v, q) => v + way[q] * (h.t - .02)), open = at[2] > 24 || Math.abs(at[1]) > 13.5 ? !V.cast(at, sun, 300) : false; return [m, id, +(h.t + skip).toFixed(2), open ? 1 : 0]; }); })()`);
  return {draw, what, close, run: b.run, logs: b.logs};
}

export async function plate(p, dir, {look = {}, as = 'plate', pack = process.env.PACK ?? 'fresh-photos', sea = 10.35, wide = 1500, step = 5, paint} = {}) {
  const c = p.camera, [W, H] = p.dots, k = Math.min(1, wide / Math.max(W, H)), w = Math.round(W * k), h = Math.round(H * k), b = await bare(pack, console.log, paint && painted(paint));
  mkdirSync(dir, {recursive: true});
  try {
    const view = {name: '', eye: c.eye, forward: c.forward, up: c.up, focal: c.focal, size: c.size, crop: c.crop, ...(p.past && {past: p.past})};
    const from = p.tone?.sun, r = await b.draw(view, w, h, {...p.render, ...look}, sea, {from}), dots = [];
    // Once more without the sun: how strong it was that day is found by the fit.
    const s = await b.draw(view, w, h, {...p.render, ...look, exposure: r.exposure}, sea, {from, off: true}); writeFileSync(join(dir, `${as}-shade.png`), Buffer.from(s.png, 'base64'));
    const half = step >> 1; for (let j = half; j < h; j += step) for (let i = half; i < w; i += step) dots.push([i, j]);
    const what = await b.what(c, w, h, dots, p.past), names = [...new Set(what.flatMap(q => [q[0], q[1]]))], n = new Map(names.map((s, i) => [s, i]));
    writeFileSync(join(dir, `${as}-light.png`), Buffer.from(r.png, 'base64'));
    writeFileSync(join(dir, `${as}-net.json`), JSON.stringify({set: p.set, file: p.file, w, h, step, across: Math.ceil((w - half) / step), log: LOG, unit: r.unit, unitShade: s.unit, exposure: r.exposure, look: {haze: HAZE, ...p.render, ...look}, tone: p.tone, names, net: what.map(q => [n.get(q[0]), n.get(q[1]), q[2], q[3]])}));
  } finally { for (const t of [...new Set(b.logs)].filter(t => /GPU|rror/.test(t)).slice(0, 3)) console.log('page:', t.slice(0, 400)); await b.close(); }
  return execFileSync('python', [join(here, 'plate.py'), dir, as], {encoding: 'utf8', maxBuffer: 1e8});
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2), opt = k => { const i = a.indexOf('--' + k); return i < 0 ? undefined : a.splice(i, 2)[1]; }, haze = opt('haze'), day = opt('day'), set = opt('set'), as = opt('as'), paint = opt('paint');
  const {read, levelOf} = await import('./photos.mjs'), p = read(a[0]); if (!p.camera) throw Error(`${a[0]} has no camera`);
  process.stdout.write(await plate(p, join(here, '../out/photos', p.set), {as, paint: paint && JSON.parse(paint), sea: levelOf(p), look: {...(haze !== undefined && {haze: +haze}), ...(day !== undefined && {day: +day}), ...(set && JSON.parse(set))}})); process.exit(0);
}
