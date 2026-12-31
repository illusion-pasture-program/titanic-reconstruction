// Shows the clerks' hands without the ship: packs fresh/app/hand for a browser
// without a window, runs a sheet of samples in it and saves the picture.
//
//   node fresh/crew/tools/hand-show.mjs <sheet.mjs> <out.png>
//
// A sheet is a module whose default export is the text of a function body that
// has `hand` (all of fresh/app/hand/index.ts) and `arg`, and returns a canvas.
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {page} from '../look/page.mjs';

export async function open() {
  // HAND_FROM: an earlier state of the folder, to compare with.
  const entry = process.env.HAND_FROM ? resolve(process.env.HAND_FROM, 'index.ts') : fileURLToPath(new URL('../../app/hand/index.ts', import.meta.url));
  const r = await build({entryPoints: [entry], bundle: true, write: false, format: 'iife', globalName: 'hand', target: 'es2022', logLevel: 'error'});
  const p = await page('about:blank', 'true');
  await p.run(`(0, eval)(${JSON.stringify(r.outputFiles[0].text + '\n;window.hand = hand;')}), 1`);
  return p;
}
// Runs a sheet and gives the picture's bytes.
export async function picture(p, body, arg = {}) {
  const b = await p.run(`(async () => { const arg = ${JSON.stringify(arg)}, made = await (async (hand, arg) => { ${body} })(window.hand, arg), c = made instanceof HTMLCanvasElement || made instanceof OffscreenCanvas ? made : null; if (!c) return JSON.stringify(made); const blob = c.convertToBlob ? await c.convertToBlob() : await new Promise(d => c.toBlob(d)); const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return 'png:' + btoa(s); })()`);
  return b.startsWith('png:') ? Buffer.from(b.slice(4), 'base64') : b;
}
export const asData = f => `data:image/${/png$/i.test(f) ? 'png' : 'jpeg'};base64,` + readFileSync(f).toString('base64');

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [sheet, out] = process.argv.slice(2), m = await import(pathToFileURL(resolve(sheet)).href), p = await open();
  try { const b = await picture(p, m.default, m.arg?.() ?? {}); if (Buffer.isBuffer(b)) { writeFileSync(out, b); console.log(out, b.length); } else console.log(b); }
  finally { if (p.logs.length) console.log(p.logs.join('\n')); await p.close(); }
}
