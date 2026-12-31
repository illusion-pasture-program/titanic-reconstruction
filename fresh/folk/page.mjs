// Runs something in a page of the ship with everybody aboard, in a browser of its own (shots.mjs), and prints
// what it returns. `L` there is look.mjs, `p` the people (folk.ts), `r` the renderer:
//   node fresh/folk/page.mjs "L.one(1426, 'folk-one')"        or a file:  node fresh/folk/page.mjs try.js
//   PACK=fresh-v7  QUERY=&t=600
// Loading takes longer than most questions. So one page can stay open and be asked again and again:
//   node fresh/folk/page.mjs --stay <folder>     every <name>.js put there is run, its answer is <name>.txt;
//                                                 `reload.js` loads the page anew, `stop.js` ends it (as do 20 min of silence)
import {existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {open, place, wait} from '../shots.mjs';

const stay = process.argv[2] === '--stay' && process.argv[3], what = process.argv[2], pack = process.env.PACK ?? 'fresh-v7', site = process.env.FRESH_SITE ?? 'http://localhost:5229'; let began = Date.now();
const free = await place('page', 3, console.log), b = await open(); let errors = [];
const since = () => ((Date.now() - began) / 1000).toFixed(1) + ' s', said = () => { const e = [...new Set(errors)].slice(0, 6).map(e => 'The page: ' + e.slice(0, 900)); errors = []; return e; };
try {
  const {targetId} = await b.ask('Target.createTarget', {url: 'about:blank'}), {sessionId} = await b.ask('Target.attachToTarget', {targetId, flatten: true});
  b.hears.add(m => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' ')); });
  await b.ask('Runtime.enable', {}, sessionId); await b.ask('Page.enable', {}, sessionId);
  const run = async t => { const r = await b.ask('Runtime.evaluate', {expression: t, awaitPromise: true, returnByValue: true}, sessionId); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  const load = async () => {
    began = Date.now(); await b.ask('Page.navigate', {url: `${site}/fresh.html?pack=${pack}&folk${process.env.QUERY ?? ''}`}, sessionId); const steps = []; let last = '';
    for (;;) { await wait(150); const s = await Promise.race([run(`({ready: !!window.fresh?.ready, s: document.getElementById('stage')?.textContent?.replace(/[0-9]+ %/, '') ?? ''})`).catch(() => ({s: ''})), wait(5000).then(() => ({s: last}))]); /* a question put while the page changes may never be answered */ if (s.s !== last) { last = s.s; steps.push(`${since()} ${last}`); } if (s.ready) break; if (Date.now() - began > 180000) throw Error('the page did not get ready: ' + last); }
    console.log(`ready after ${since()} (${steps.join('; ')})`);
  };
  const ask = async (text, seconds) => JSON.stringify(await Promise.race([run(`(async () => { while (!window.fresh?.ready) await new Promise(r => setTimeout(r, 200)); /* it loads itself anew when its code changes */ const L = await import('/fresh/folk/look.mjs?${Date.now()}'), r = fresh.r, p = r.people; ${text} })()`), wait(seconds * 1000).then(() => { throw Error(`no answer in ${seconds} s`); })]), null, 1) ?? 'nothing';
  await load(); for (const e of said()) console.error(e);
  if (stay) {
    mkdirSync(stay, {recursive: true});
    for (let last = Date.now(); Date.now() - last < 1200000; await wait(200)) {
      const f = readdirSync(stay).find(n => n.endsWith('.js')); if (!f) continue; last = began = Date.now(); const name = f.slice(0, -3), text = readFileSync(join(stay, f), 'utf8'); rmSync(join(stay, f)); if (name === 'stop') break;
      let out; try { out = name === 'reload' ? (await load(), `loaded in ${since()}`) : await ask(text, 100); } catch (e) { out = e.message; } writeFileSync(join(stay, name + '.part'), [out, ...said(), since()].join('\n') + '\n'); renameSync(join(stay, name + '.part'), join(stay, name + '.txt'));
    }
  } else console.log(await ask(existsSync(what) ? readFileSync(what, 'utf8') : `return ${what}`, 240));
} catch (e) { console.error(e.message); process.exitCode = 1; } finally { for (const e of said()) console.error(e); await b.close(); free(); console.log(`ended after ${since()}`); }
process.exit();
