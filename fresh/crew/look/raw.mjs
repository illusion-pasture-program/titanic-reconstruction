// Pictures as they stand just before the print (curve, colour, grain: printed()
// in post.wgsl), so that a change of the print is tried on the very same pixels,
// without the card. Used by print.py.
//
//   node fresh/crew/look/raw.mjs [--pack fresh-lead-dawn]
//
// Pictures and the mood of each: fresh/out/look/raw/.
import {mkdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {page} from './page.mjs';
import {HAZE} from '../../ship/daylight.mjs';

const at = process.argv.indexOf('--pack'), pack = at < 0 ? 'fresh-lead-dawn' : process.argv[at + 1], out = fileURLToPath(new URL('../../out/look/raw/', import.meta.url));
// name, view of the pack or camera, hour
const NIGHT = .004, LIST = [
  ['table', {eye: [139.55, 10.75, 23.95], target: [138.2, 11.9, 23.15], fov: 52}, NIGHT],
  ['beam', {eye: [70.2, -5.6, 27.0], target: [70.2, -8.4, 28.3], fov: 60}, 1], ['beam-night', {eye: [70.2, -5.6, 27.0], target: [70.2, -8.4, 28.3], fov: 60}, NIGHT],
  ['b58', 'first-b58', NIGHT], ['b58-day', 'first-b58', 1], ['smoking', 'smoking', NIGHT], ['bay', 'bay', NIGHT], ['second', 'lower-second', NIGHT],
  ['stairs', 'stairs', .12], ['stairs-day', 'stairs', 1], ['stokehold', 'stokehold', NIGHT], ['boiler-room-6', 'boiler-room-6', NIGHT], ['crew', 'passage-aft', NIGHT],
  ['boatdeck', 'boatdeck', 1], ['promenade', 'promenade', 1], ['saloon', 'dining-bay', NIGHT], ['cabin-a', 'room-cabin-a-23', NIGHT], ['engines', 'engines', NIGHT],
];
mkdirSync(out, {recursive: true});
const b = await page(`http://localhost:5229/fresh.html?pack=${pack}`), moods = {};
try {
  await b.run(`(async () => {
    const {Renderer, cameraFor} = await import('/fresh/app/renderer.ts'), make = GPUDevice.prototype.createShaderModule; let cut = 0;
    GPUDevice.prototype.createShaderModule = function (d) { const code = d.code.replace('return vec4f(printed(c, f.clip.xy), 1.0);', () => (cut++, 'return vec4f(c, 1.0);')); return make.call(this, {...d, code}); };
    window.raw = new Renderer(); await raw.start(document.createElement('canvas'), '/${pack}/', () => {}); GPUDevice.prototype.createShaderModule = make;
    if (!cut) throw Error('post.wgsl has changed: the print was not found'); window.camOf = cameraFor; return 1; })()`);
  for (const [name, view, day] of LIST) {
    const r = await b.run(`(async () => { const v = {...(${typeof view === 'string' ? `fresh.views[${JSON.stringify(view)}]` : JSON.stringify(view)})}; if (!v.eye) return null;
      Object.assign(raw.look, {auto: true, exposure: 1, day: ${day}, lamp: v.lamp ?? 1, grey: false, contrast: v.contrast ?? 1.08, haze: v.haze ?? ${HAZE}, grade: 1, mood: v.mood ?? ''});
      const p = await raw.picture(camOf(v, 1280, 720), 1280, 720, 2);
      return {png: await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(p); }), mood: raw.mood}; })()`);
    if (!r) { console.log('no view', name); continue; }
    writeFileSync(`${out}${name}.png`, Buffer.from(r.png, 'base64')); moods[name] = r.mood; console.log(name, 'slope', r.mood.slope, 'turn', r.mood.turn);
  }
} finally { if (b.logs.length) console.log([...new Set(b.logs)].slice(0, 4).join('\n')); await b.close(); }
writeFileSync(out + 'moods.json', JSON.stringify(moods));
