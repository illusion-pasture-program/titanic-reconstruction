// How much of a dark wood's lightness is shine, how much the curve? The same
// view with nothing changed, without its polish, and without any mirroring at
// all (the shader is changed in the page only), plain picture, one exposure.
//
//   node fresh/crew/look/shine.mjs [--view wood-white] [--grade 1] [--mood smoking]
//
// Pictures: fresh/out/look-shine-<0..2>.png
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {page} from './page.mjs';
import {agx, cie} from './card.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const root = fileURLToPath(new URL('../../../', import.meta.url)), pack = JSON.parse(readFileSync(root + 'public/fresh-store/ship.json', 'utf8')), view = arg('view', Object.keys(pack.views).find(k => /wood.*white|white.*wood/.test(k)) ?? 'wood-day'), grade = +arg('grade', 0);
console.log('views:', Object.keys(pack.views).join(' '), '\nused:', view);
const b = await page('http://localhost:5229/fresh.html?pack=fresh-store');
try {
  const out = await b.run(`(async () => {
    const {Renderer, cameraFor} = await import('/fresh/app/renderer.ts'), make = GPUDevice.prototype.createShaderModule, v = fresh.views['${view}'], out = [];
    const COAT = [/let coat|var coat = m\\.coat;/, 'var coat = 0.0 * m.coat;'], cuts = [s => s, s => s.replace('var coat = m.coat;', 'var coat = 0.0;').replace(/lc \\* coat;/g, 'lc * 0.0;'),
      s => s.replace('var coat = m.coat;', 'var coat = 0.0;').replace(/lc \\* coat;/g, 'lc * 0.0;').replace('c += around(f.p, r, rough, indoors, day + lit)', 'c += 0.0 * around(f.p, r, rough, indoors, day + lit)').replace('* lc * (1.0 + F.extra.w);', '* lc * 0.0;').replace('c += ggx(n, v, F.sun.xyz, max(rough, 0.12), f0)', 'c += 0.0 * ggx(n, v, F.sun.xyz, max(rough, 0.12), f0)')];
    let exposure; const told = [];
    for (const [i, cut] of cuts.entries()) {
      GPUDevice.prototype.createShaderModule = function (d) { const code = cut(d.code); if (i && d.code.includes('fn shade') && code === d.code) throw Error('the shader has changed: nothing was cut'); return make.call(this, {...d, code}); };
      const r = new Renderer(); await r.start(document.createElement('canvas'), '/fresh-store/', () => {}); GPUDevice.prototype.createShaderModule = make;
      Object.assign(r.look, {auto: exposure === undefined, exposure: exposure ?? 1, day: v.day ?? 1, lamp: v.lamp ?? 1, grey: false, contrast: 1.0, haze: 0, shade: 0, glow: 0, grade: ${grade}, mood: '${arg('mood', '')}'});
      const pic = await r.picture(cameraFor(v, 1600, 900), 1600, 900, 2); exposure ??= r.taken.exposure; told.push(r.taken.exposure);
      out.push(await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(pic); })); r.device.destroy();
    }
    return {out, told};
  })()`);
  out.out.forEach((s, i) => writeFileSync(root + `fresh/out/look-shine-${i}.png`, Buffer.from(s, 'base64'))); console.log('exposures', out.told.join(' '));
} finally { if (b.logs.length) console.log([...new Set(b.logs)].slice(0, 3).join('\n')); await b.close(); }
// What the curve alone makes of paint: white paint (L 90) held at the L it has in the picture.
const lin = L => { const f = (L + 16) / 116; return f > 6 / 29 ? f ** 3 : (f - 16 / 116) / 7.787; };
for (const want of [75, 85]) { let a = -8, c = 6; for (let i = 0; i < 40; i++) { const e = (a + c) / 2; cie(agx([1, 1, 1].map(() => lin(90) * 2 ** e)))[0] < want ? a = e : c = e; } console.log(`curve alone, white paint shown at L ${want}:`, [16, 22, 27, 35, 50, 63, 80].map(L => `${L} -> ${cie(agx([1, 1, 1].map(() => lin(L) * 2 ** a)))[0].toFixed(0)}`).join('  ')); }
