// Opens the page out of sight in a browser of its own (Edge without a window)
// and runs a script in it. Speaks to it over a pipe, so no port is opened, and
// closes it at the end.
//
//   import {page} from './page.mjs';
//   const p = await page('http://localhost:5229/fresh.html'); await p.run('fresh.shot("lounge")'); p.close();
import {spawn} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const EDGE = process.env.EDGE ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

export async function page(url, ready = 'window.fresh?.ready === true', wait = 90) {
  const home = mkdtempSync(join(tmpdir(), 'fresh-look-'));
  const child = spawn(EDGE, ['--headless=new', '--remote-debugging-pipe', '--no-first-run', '--disable-extensions', '--enable-features=WebGPU', '--enable-unsafe-webgpu', '--force-high-performance-gpu', '--window-size=1920,1080', '--user-data-dir=' + home, 'about:blank'], {stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe']});
  const waiting = new Map(), logs = []; let id = 0, rest = Buffer.alloc(0);
  child.stdio[4].on('data', d => {
    rest = Buffer.concat([rest, d]);
    for (let i; (i = rest.indexOf(0)) >= 0;) {
      const m = JSON.parse(rest.subarray(0, i).toString()); rest = rest.subarray(i + 1);
      if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w.fail(Error(m.error.message)) : w.done(m.result); }
      else if (m.method === 'Runtime.consoleAPICalled' && /error|warning/.test(m.params.type)) logs.push(m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 1500));
      else if (m.method === 'Runtime.exceptionThrown') logs.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    }
  });
  const gone = new Promise((_, fail) => child.on('exit', c => fail(Error('the browser closed, ' + c)))); gone.catch(() => {});
  const send = (method, params = {}, sessionId) => Promise.race([gone, new Promise((done, fail) => { waiting.set(++id, {done, fail}); child.stdio[3].write(JSON.stringify({id, method, params, sessionId}) + '\0'); })]);
  const {targetInfos} = await send('Target.getTargets'), {sessionId} = await send('Target.attachToTarget', {targetId: targetInfos.find(t => t.type === 'page').targetId, flatten: true});
  await send('Runtime.enable', {}, sessionId); await send('Page.enable', {}, sessionId);
  // Somebody else may be writing code while a long run goes on: this page keeps
  // what it was opened with, and does not load itself anew.
  await send('Page.addScriptToEvaluateOnNewDocument', {source: 'window.WebSocket = class extends EventTarget { readyState = 0; send() {} close() {} };'}, sessionId);
  const run = async code => {
    const r = await send('Runtime.evaluate', {expression: `(async () => (${code}))()`, awaitPromise: true, returnByValue: true}, sessionId);
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const go = async to => {
    await send('Page.navigate', {url: to}, sessionId);
    for (let i = 0; i < wait * 4; i++) { await new Promise(r => setTimeout(r, 250)); if (await run(ready).catch(() => false)) return; }
    throw Error('the page did not start: ' + await run('document.getElementById("status")?.textContent').catch(() => '') + ' ' + logs.join('\n'));
  };
  const close = () => new Promise(done => {
    child.once('exit', () => setTimeout(() => { try { rmSync(home, {recursive: true, force: true, maxRetries: 16, retryDelay: 200}); } catch { console.log(`left behind: ${home}`); } done(); }, 300));
    send('Browser.close').catch(() => {});
  });
  try { await go(url); } catch (e) { await close(); throw e; }
  return {run, go, close, logs};
}
