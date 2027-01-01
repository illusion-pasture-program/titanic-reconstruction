// Puts a streamed package on the website's store, with wrangler's own sign-in:
//
//   node fresh/upload.mjs <folder under public/> [--also fresh-people/folk/places.json,...]
//
// Give each new ship a folder of its own (fresh-stream-2, -3): nobody then meets half of two ships,
// and the page is turned to it by VITE_DEFAULT_PACK when all of it is there. What lies there already,
// byte for byte, is not sent again, so a broken run is begun anew with the same words.
// At the end every file is asked for from the outside and compared.
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {readdirSync, readFileSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';

const SITE = 'https://assets.opentitanic.org/', BUCKET = 'opentitanic-assets', WRANGLER = '../cloudFlaretest/node_modules/wrangler/bin/wrangler.js', AT_ONCE = 8;
const root = join(import.meta.dirname, '../public'), [name] = process.argv.slice(2), i = process.argv.indexOf('--also'), also = i < 0 ? [] : process.argv[i + 1].split(',');
if (!/^fresh-stream[\w-]*$/.test(name ?? '')) { console.error('node fresh/upload.mjs <fresh-stream-n> [--also a,b]'); process.exit(2); }

const files = [...readdirSync(join(root, name), {recursive: true, withFileTypes: true}).filter(e => e.isFile()).map(e => relative(root, join(e.parentPath, e.name)).replaceAll('\\', '/')), ...also];
const late = f => /stream\.json\.gz$/.test(f); // the list of contents goes last
const md5 = f => createHash('md5').update(readFileSync(join(root, f))).digest('hex');
const there = async f => { const r = await fetch(SITE + f + '?look=' + Date.now(), {method: 'HEAD'}); return r.ok && (r.headers.get('etag') ?? '').replace(/^W\/|"/g, '') === md5(f); };
const put = f => new Promise((yes, no) => execFile(process.execPath, [WRANGLER, 'r2', 'object', 'put', `${BUCKET}/${f}`, '--remote', '--file', join(root, f),
  '--content-type', f.endsWith('.json') ? 'application/json' : 'application/octet-stream', '--cache-control', late(f) ? 'no-cache' : 'public, max-age=31536000, immutable'],
{timeout: 240000, windowsHide: true}, (e, out, err) => e ? no(Error(`${f}: ${(err || out || e.message).slice(-300)}`)) : yes()));
async function all(list, n, work) { let k = 0; await Promise.all(Array.from({length: n}, async () => { while (k < list.length) await work(list[k++]); })); }

const t0 = Date.now(), need = []; await all(files, 24, async f => { if (!await there(f)) need.push(f); });
console.log(`${files.length} files, ${(files.reduce((s, f) => s + statSync(join(root, f)).size, 0) / 1e6).toFixed(0)} MB; to send: ${need.length}`);
let done = 0; const bad = [];
const send = async f => { for (let go = 1; ; go++) try { await put(f); break; } catch (e) { if (go === 3) { bad.push(e.message); break; } } if (++done % 50 === 0) console.log(`${done} of ${need.length} after ${Math.round((Date.now() - t0) / 1000)} s`); };
await all(need.filter(f => !late(f)), AT_ONCE, send);
if (!bad.length) await all(need.filter(late), 1, send);
const wrong = []; await all(files, 24, async f => { if (!await there(f)) wrong.push(f); });
console.log(`sent ${done} in ${Math.round((Date.now() - t0) / 1000)} s; not there or not the same: ${wrong.length}`);
if (bad.length || wrong.length) { console.error([...bad, ...wrong].slice(0, 20).join('\n')); process.exit(1); }
