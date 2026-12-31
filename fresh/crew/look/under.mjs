// Which comparisons with photographs moved when a line of the shader changed for
// every picture? Each is drawn from the photographer's place with the old line
// put back in the page, and as it is now, grey and without the grade, at one
// exposure. under.py sets both against the photograph. The changes:
//   polish   the shine under a polish was counted twice (#1343)
//   mirrors  mirrors too sharp close to where their picture was taken (#1186),
//            and black dashes at the rim of thin strips (#1193)
//   relief   all drawn relief was turned inside out (#1443)
//
//   node fresh/crew/look/under.mjs [polish|mirrors|relief]     numbers, and fresh/out/stage3/look-under.jpg
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {page} from './page.mjs';
import {HAZE} from '../../ship/daylight.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url)), LINES = {
  polish: [['let under = 1.0 - min(coat, 1.0) * (1.0 - metal);', 'let under = 1.0;']],
  mirrors: [['blur += clamp(log2(far / max(length(q), 0.05)), 0.0, 3.0) * smoothstep(0.02, 0.2, rough);', ''], ['day = max(day, vec3f(0.0)); lit = max(lit, vec3f(0.0));', '']],
  relief: [['let c1 = cross(gn, dp2); let c2 = cross(dp1, gn);', 'let c1 = cross(dp2, gn); let c2 = cross(gn, dp1);']],
}, which = process.argv[2] ?? 'polish', SWAP = LINES[which];
for (const [now] of SWAP) if (!readFileSync(root + 'fresh/app/scene.wgsl', 'utf8').includes(now)) throw Error('this line has changed, nothing could be compared: ' + now);
const evidence = n => { const p = JSON.parse(readFileSync(`${root}fresh/out/props/${n}/photos.json`, 'utf8'))[0]; return {photo: p.path, crop: p.crop}; };
const cases = [{name: 'b58', pack: 'fresh-first', view: 'first-b58-photo', photo: '../titanic-references/harland-wolff/H1728.jpg'},
  ...['chair-arm-b58', 'washstand-second', 'bead-bowl', 'boiler-room-telegraph'].map(n => ({name: n, pack: 'fresh-prop-' + n, view: 'photo', ...evidence(n)})),
  // Rau's camera is not on record, so these two are held against themselves only.
  {name: 'stairs', pack: 'fresh', view: 'stairs'}, {name: 'smoking', pack: 'fresh', eye: [78, 5.75, 26.7], target: [73.2, -2, 26.5], fov: 44}];
let b; const done = [];
for (const c of cases) {
  if (!existsSync(`${root}public/${c.pack}/ship.json`)) { console.log('left out', c.name, 'no', c.pack); continue; }
  const v = c.view ? JSON.parse(readFileSync(`${root}public/${c.pack}/ship.json`, 'utf8')).views[c.view] : {name: c.name, eye: c.eye, target: c.target, fov: c.fov}, size = v.crop ? [v.crop[2], v.crop[3]] : [1200, 900], k = Math.min(1200 / size[0], 900 / size[1]), W = Math.round(size[0] * k), H = Math.round(size[1] * k);
  try {
    if (b) await b.go(`http://localhost:5229/fresh.html?pack=${c.pack}`); else b = await page(`http://localhost:5229/fresh.html?pack=${c.pack}`);
    const out = await b.run(`(async () => {
      const {Renderer, cameraFor} = await import('/fresh/app/renderer.ts'), make = GPUDevice.prototype.createShaderModule, v = ${JSON.stringify(v)}, out = []; let exposure = v.exposure;
      for (const old of [true, false]) {
        GPUDevice.prototype.createShaderModule = function (d) { return make.call(this, {...d, code: old ? ${JSON.stringify(SWAP)}.reduce((s, [a, z]) => s.replace(a, z), d.code) : d.code}); };
        const r = new Renderer(); await r.start(document.createElement('canvas'), '/${c.pack}/', () => {}); GPUDevice.prototype.createShaderModule = make;
        Object.assign(r.look, {auto: exposure === undefined, exposure: exposure ?? 1, day: v.day ?? 1, lamp: v.lamp ?? 1, grey: true, contrast: v.contrast ?? 1.08, haze: v.haze ?? ${HAZE}, grade: 0, mood: ''});
        const pic = await r.picture(cameraFor(v, ${W}, ${H}), ${W}, ${H}, 2); exposure ??= r.taken.exposure;
        out.push(await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(pic); })); r.device.destroy();
      }
      return {out, exposure};
    })()`);
    out.out.forEach((s, i) => writeFileSync(`${root}fresh/out/look-under-${c.name}-${i ? 'now' : 'old'}.png`, Buffer.from(s, 'base64'))); done.push(c); console.log(c.name, 'drawn, exposure', (+out.exposure).toFixed(3));
  } catch (e) { console.log('left out', c.name, String(e.message).split('\n')[0]); }
}
if (b?.logs.length) console.log([...new Set(b.logs)].slice(0, 3).join('\n'));
await b?.close();
writeFileSync(root + 'fresh/out/look/under.json', JSON.stringify(done)); execFileSync('python', [fileURLToPath(new URL('under.py', import.meta.url))], {stdio: 'inherit'});
