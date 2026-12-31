// Does anything of the film's light reach a picture taken without it? Today's
// renderer draws each view twice in one page: as it is, and with every place
// where the film's light enters the shaders cut out of their text. Grey for
// photographs, neutral by day, at sunset and at night, and the night she sank.
//
//   node fresh/crew/look/same.mjs [--pack fresh-architect]
//   node fresh/crew/look/same.mjs --keep              pictures of the code as it is, kept
//   node fresh/crew/look/same.mjs --against           the code as it is now against those
//
// The first form needs no older copy and does not go stale. For a change of your
// own to the plain picture use --keep before it and --against after it (kept in
// fresh/out/look/kept/).
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {page} from './page.mjs';
import {HAZE} from '../../ship/daylight.mjs';

const i = process.argv.indexOf('--pack'), pack = i < 0 ? 'fresh' : process.argv[i + 1], keep = process.argv.includes('--keep'), against = process.argv.includes('--against');
const LIST = [['stuart', {grey: true}], ['stairs', {grey: true, exposure: .7}], ['stokehold', {grey: true, exposure: 9}], ['dining', {exposure: .6}], ['boatdeck', {exposure: 1}], ['boatdeck', {exposure: 5, day: .12}], ['boatdeck', {exposure: 9, day: .004}], ['room-boat-wheelhouse', {exposure: 3}], ['stairs', {}], ['boatdeck', {exposure: 9, day: .004}, 6000], ['stokehold', {exposure: 9, day: .004}, 1500]];
const DIR = fileURLToPath(new URL('../../out/look/kept/', import.meta.url)); mkdirSync(DIR, {recursive: true});
const b = await page(`http://localhost:5229/fresh.html?pack=${pack}`); let bad = 0;
try {
  console.log(await b.run(`(async () => {
    const {Renderer, cameraFor} = await import('/fresh/app/renderer.ts'), make = GPUDevice.prototype.createShaderModule; let cuts = 0;
    if (!${keep || against}) GPUDevice.prototype.createShaderModule = function (d) {
      let code = d.code; const cut = (a, to) => { const was = code; code = code.replaceAll(a, to); if (code !== was) cuts++; };
      for (const n of ['dayTint', 'lampTint', 'skyTint']) { cut('F.' + n + '.rgb', 'vec3f(1.0)'); cut('F.' + n + '.w', n === 'skyTint' ? '0.0' : '1.0'); }
      for (const n of ['x', 'y', 'z', 'w']) cut('F.extra.' + n, '0.0'); cut('F.more.x', '0.0'); cut('F.low.w', '0.0'); cut('F.low.rgb', 'vec3f(0.0)'); cut('U.grade.x > 0.0', 'false');
      return make.call(this, {...d, code}); };
    const bare = new Renderer(); await bare.start(document.createElement('canvas'), '/${pack}/', () => {}); GPUDevice.prototype.createShaderModule = make;
    window.pictureOf = async (which, name, change, at) => {
      if (!fresh.views[name]) return null; const v = {...fresh.views[name], ...change}, r = which === 'bare' ? bare : fresh.r, was = {...r.look}, wet = r.flooding, time = r.time; r.time = 0; r.flooding = !!at;
      if (at) { if (!r.flood) { r.flooding = false; return null; } r.flood.seek(at); }
      Object.assign(r.look, {auto: v.exposure === undefined, exposure: v.exposure ?? 1, day: v.day ?? 1, lamp: v.lamp ?? 1, grey: v.grey ?? false, contrast: v.contrast ?? 1.08, haze: v.haze ?? ${HAZE}, grade: v.grey ? 1 : 0, mood: ''});
      const p = await r.picture(cameraFor(v, 1280, 720), 1280, 720, 1), sun = r.sun.dir.every((x, k) => Math.abs(x - r.pack.daylight.sun[k] / Math.hypot(...r.pack.daylight.sun)) < 1e-4 || Math.abs(x - r.pack.daylight.sun[k]) < 1e-4); Object.assign(r.look, was); r.flooding = wet; r.time = time;
      const m = await createImageBitmap(p), c = new OffscreenCanvas(m.width, m.height).getContext('2d'); c.drawImage(m, 0, 0); return {png: p, data: c.getImageData(0, 0, m.width, m.height).data, sun};
    };
    window.differ = (a, q) => { let n = 0, most = 0; for (let k = 0; k < a.length; k++) { const e = Math.abs(a[k] - q[k]); if (e) { n++; most = Math.max(most, e); } } return !n ? 'same' : most < 2 ? 'same to the last digit (' + n + ' values by 1)' : n + ' values differ, by up to ' + most; };
    window.text = png => new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(png); });
    return ${keep || against} ? 'the code as it is' : cuts + ' places cut out';
  })()`));
  for (const [n, [view, change, at]] of LIST.entries()) {
    const file = DIR + `${pack}-${n}.png`, ask = `${JSON.stringify(view)}, ${JSON.stringify(change)}, ${at ?? 0}`; let a;
    if (keep) { const s = await b.run(`(async () => { const p = await pictureOf('own', ${ask}); return p && text(p.png); })()`); if (s) writeFileSync(file, Buffer.from(s, 'base64')); a = s ? 'kept' : 'no such view or no water'; }
    else if (against) a = !existsSync(file) ? 'nothing kept' : await b.run(`(async () => { const p = await pictureOf('own', ${ask}), m = await createImageBitmap(await (await fetch('data:image/png;base64,${readFileSync(file).toString('base64')}')).blob()), c = new OffscreenCanvas(m.width, m.height).getContext('2d'); c.drawImage(m, 0, 0); return p ? differ(p.data, c.getImageData(0, 0, m.width, m.height).data) : 'no such view or no water'; })()`);
    else a = await b.run(`(async () => { const p = await pictureOf('own', ${ask}), q = await pictureOf('bare', ${ask}); return !p ? 'no such view or no water' : differ(p.data, q.data) + (p.sun ? '' : '; the sun of the FILM differ'); })()`);
    if (/differ/.test(a)) bad++; console.log(a.padEnd(12), view, JSON.stringify(change), at ? `sinking, ${at} s` : '');
  }
} finally { if (b.logs.length) { bad++; console.log([...new Set(b.logs)].slice(0, 4).join('\n')); } await b.close(); }
process.exitCode = bad ? 1 : 0;
