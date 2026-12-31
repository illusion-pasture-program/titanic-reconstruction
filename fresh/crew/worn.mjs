// Do the masks of wear leave alone what is not worn? Today's renderer draws each
// view three times in one page: with every stuff at no wear, the same with the
// lines of wear cut out of the shader, and as the package is. The first two must
// be equal in every pixel. The third tells whether wear is there at all, and
// whether it changes the brightness of the whole.
//
//   node fresh/crew/worn.mjs [--pack fresh-second] [view ...]
//
// It needs no older copy of the shader, so it holds whatever others change.
import {page} from './look/page.mjs';

const i = process.argv.indexOf('--pack'), pack = i < 0 ? 'fresh' : process.argv[i + 1];
const asked = process.argv.slice(2).filter((a, k, l) => !a.startsWith('--') && l[k - 1] !== '--pack');
const b = await page(`http://localhost:5229/fresh.html?pack=${pack}`); let bad = 0, seen = 0;
try {
  console.log(await b.run(`(async () => {
    const {Renderer, cameraFor} = await import('/fresh/app/renderer.ts'), make = GPUDevice.prototype.createShaderModule, get = window.fetch; let cuts = 0;
    // The page's own renderer carries a mood and a sun of its own: not for this.
    const start = async () => { const r = new Renderer(); await r.start(document.createElement('canvas'), '/${pack}/', () => {}); return r; }, own = await start();
    // The package with every stuff at no wear. The mask stays where it is.
    window.fetch = async (u, ...a) => { const r = await get(u, ...a); if (!String(u.url ?? u).includes('ship.json')) return r; const s = await r.json(); for (const m of s.materials) if (m.wear) m.wear = 0; return new Response(JSON.stringify(s), {headers: {'content-type': 'application/json'}}); };
    const plain = await start();
    GPUDevice.prototype.createShaderModule = function (d) {
      let c = d.code; const at = c.indexOf('  var worn = '), end = c.indexOf('  let albedo = m.tint * tex.rgb;', at);
      if (at > 0 && end > 0) { cuts++; c = c.slice(0, at) + '  let coat = m.coat;\\n' + c.slice(end); if (/\\bworn\\b/.test(c)) throw Error('lines of wear are left'); }
      return make.call(this, {...d, code: c}); };
    const cut = await start(); GPUDevice.prototype.createShaderModule = make; window.fetch = get; if (!cuts) throw Error('the lines of wear were not found in the shader');
    const draw = async (r, v) => {
      const was = {...r.look}, time = r.time; r.time = 0;
      Object.assign(r.look, {auto: false, exposure: v.exposure ?? .6, day: v.day ?? 1, lamp: v.lamp ?? 1, grey: false, grade: 0});
      const m = await createImageBitmap(await r.picture(cameraFor(v, 1280, 720), 1280, 720, 1)); Object.assign(r.look, was); r.time = time;
      const c = new OffscreenCanvas(m.width, m.height).getContext('2d'); c.drawImage(m, 0, 0); return c.getImageData(0, 0, m.width, m.height).data;
    };
    window.worn = async name => {
      const v = fresh.views[name]; if (!v) return null; const [p, q, w] = [await draw(plain, v), await draw(cut, v), await draw(own, v)]; let n = 0, most = 0, k = 0, a = 0, z = 0;
      for (let j = 0; j < p.length; j++) { if (p[j] !== q[j]) { n++; most = Math.max(most, Math.abs(p[j] - q[j])); } if (p[j] !== w[j]) k++; if (j % 4 < 3) { a += p[j]; z += w[j]; } }
      return {n, most, worn: k / p.length, light: z / a - 1};
    };
    window.names = Object.keys(fresh.views);
    return cuts + ' shader cut; the mask is ' + (fresh.r.pack.textures[0] === 'storeWear' ? '' : 'NOT ') + 'in this package';
  })()`));
  const all = await b.run('names'), list = asked.length ? asked : [...new Set([...all.slice(0, 4), ...['stuart', 'stairs', 'stokehold', 'dining', 'boatdeck', 'room-boat-wheelhouse'].filter(n => all.includes(n))])];
  for (const n of list) {
    const r = await b.run(`worn(${JSON.stringify(n)})`); if (!r) { console.log('no such view', n); continue; } seen++;
    if (r.n) bad++; console.log((r.n ? `NOT equal: ${r.n} values, by up to ${r.most}` : 'equal without wear').padEnd(24), `wear changes ${(r.worn * 100).toFixed(1)} % of the values and the light of the whole by ${(r.light * 100).toFixed(2)} %`, n);
  }
} finally { if (b.logs.length) { bad++; console.log([...new Set(b.logs)].slice(0, 4).join('\n')); } await b.close(); }
process.exitCode = bad || !seen ? 1 : 0;
