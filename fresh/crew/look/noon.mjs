// Lamps against daylight at noon (#1304), the number LAMPS of ship/daylight.mjs.
// Two facts: B-58 was photographed by its two windows with no lamp burning
// (H1728), and a public room with windows is a daylit room though its lamps are
// lit. And one thing that must not happen: that a room without daylight changes.
//
//   node fresh/crew/look/noon.mjs        numbers, and fresh/out/stage3/look-noon.jpg
//
// Brightness is told in cd/m2: one unit of daylight is 20,000.
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {page} from './page.mjs';
import {HAZE} from '../../ship/daylight.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url)), dir = root + 'fresh/out/look/', L = {both: {day: 1, lamp: 1}, day: {day: 1, lamp: 0}, lamps: {day: 0, lamp: 1}};
const cases = [{pack: 'fresh-first', view: 'first-b58-photo', as: 'b58', name: 'B-58', grey: true}, {pack: 'fresh', view: 'gymnasium', as: 'gym', name: 'gymnasium'}, {pack: 'fresh', view: 'restaurant-main', as: 'restaurant', name: 'restaurant'}, {pack: 'fresh', view: 'lounge', as: 'lounge', name: 'lounge'}];
const inner = ['stokehold', 'engines', 'post-office', 'mail-room', 'electric-open', 'turbine', 'second-galley', 'room-g-vegetables'];
let b, pack; const go = async p => { if (p === pack) return; if (b) await b.go(`http://localhost:5229/fresh.html?pack=${p}`); else b = await page(`http://localhost:5229/fresh.html?pack=${p}`); pack = p;
  await b.run(`(async () => { window.cam = (await import('/fresh/app/renderer.ts')).cameraFor; window.take = async (n, look, w = 960, h = 600) => { const r = fresh.r, was = {...r.look}, v = fresh.views[n];
    Object.assign(r.look, {auto: true, grey: false, contrast: v.contrast ?? 1.08, haze: v.haze ?? ${HAZE}, grade: 0, mood: '', ...look}); const p = await r.picture(cam(v, w, h), w, h, 2), mean = r.taken.mean; Object.assign(r.look, was);
    const m = await createImageBitmap(p), c = new OffscreenCanvas(w, h).getContext('2d'); c.drawImage(m, 0, 0); window.last = c.getImageData(0, 0, w, h).data;
    return {mean, png: await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(p); })}; }; return 1; })()`); };
let bad = 0; const names = [];
try {
  for (const c of cases) {
    await go(c.pack); const got = {}; if (!await b.run(`!!fresh.views[${JSON.stringify(c.view)}]`)) { console.log('no view', c.view); continue; }
    const size = await b.run(`fresh.views[${JSON.stringify(c.view)}].size ?? null`), w = 960, h = size ? Math.round(960 * size[1] / size[0]) : 600;
    for (const [k, look] of Object.entries(L)) { const r = await b.run(`take(${JSON.stringify(c.view)}, ${JSON.stringify({...look, grey: !!c.grey})}, ${w}, ${h})`); got[k] = r.mean; const f = `look-noon-${c.as}-${k}.png`; writeFileSync(dir + f, Buffer.from(r.png, 'base64')); names.push(f); }
    const times = got.day / got.lamps; if (times < 2) bad++; console.log(c.name.padEnd(12), 'by day', (got.day * 2e4).toFixed(1), 'by its lamps', (got.lamps * 1.25e-4 * 2e4).toFixed(2), 'cd/m2: daylight is', (times / 1.25e-4).toFixed(0), 'times the lamps');
  }
  await go('fresh');
  // An inner room drawn at noon and with no day at all. Daylight that shows is a leak or a way in.
  for (const n of inner) console.log(n.padEnd(18), await b.run(`(async () => { if (!fresh.views[${JSON.stringify(n)}]) return 'no such view'; const q = await take(${JSON.stringify(n)}, {day: 1, lamp: 1}), a = last, s = await take(${JSON.stringify(n)}, {day: 0, lamp: 1}), z = last; let sum = 0, over = 0; for (let i = 0; i < a.length; i += 4) { const e = Math.max(...[0, 1, 2].map(k => Math.abs(a[i + k] - z[i + k]))); sum += e; if (e > 8) over++; } return 'at noon against no day: change ' + (sum / a.length * 4).toFixed(2) + ' of 255, over 8 in ' + (over / a.length * 400).toFixed(1) + ' %, brightness x ' + (q.mean / s.mean / ${7.85 / (Math.PI * 2e4)}).toFixed(3); })()`));
} finally { if (b?.logs.length) { bad++; console.log([...new Set(b.logs)].slice(0, 3).join('\n')); } await b?.close(); }
console.log(execFileSync('python', [fileURLToPath(new URL('noon.py', import.meta.url)), ...names], {encoding: 'utf8'}));
process.exitCode = bad ? 1 : 0;
void readFileSync;
