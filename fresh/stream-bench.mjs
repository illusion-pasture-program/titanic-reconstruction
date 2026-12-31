// Measures startup download bytes, time to first step (empty cache, optional 50 Mbit/s throttle),
// walking download & memory stability, and fault tolerance (missing room cell).
//
//   node fresh/stream-bench.mjs <pack> [--throttle 50] [--walk] [--fault] [--view boatdeck]
import {open, wait} from './shots.mjs';

const SITE = process.env.FRESH_SITE ?? 'http://localhost:5229';
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; };
const flag = k => { const i = args.indexOf('--' + k); return i >= 0 && !!args.splice(i, 1); };
const throttleMbps = +opt('throttle', '0');
const viewHash = opt('view', '');
const doWalk = flag('walk');
const doFault = flag('fault');
const pack = args[0] ?? 'fresh-prof';

const b = await open();
try {
  const {targetId} = await b.ask('Target.createTarget', {url: 'about:blank'});
  const {sessionId} = await b.ask('Target.attachToTarget', {targetId, flatten: true});
  await b.ask('Runtime.enable', {}, sessionId);
  await b.ask('Page.enable', {}, sessionId);
  await b.ask('Network.enable', {}, sessionId);
  await b.ask('Network.setCacheDisabled', {cacheDisabled: true}, sessionId);

  if (throttleMbps > 0) {
    // 50 Mbit/s = 6,250,000 bytes/s, 20 ms latency
    await b.ask('Network.emulateNetworkConditions', {
      offline: false,
      latency: 20,
      downloadThroughput: (throttleMbps * 1e6) / 8,
      uploadThroughput: (throttleMbps * 1e6) / 8,
    }, sessionId);
  }

  let totalBytes = 0, reqCount = 0;
  const byCategory = new Map();
  const reqUrls = new Map();
  const errors = [];

  b.hears.add(m => {
    if (m.method === 'Network.requestWillBeSent') {
      reqUrls.set(m.params.requestId, m.params.request.url);
    } else if (m.method === 'Network.loadingFinished') {
      const url = reqUrls.get(m.params.requestId) ?? '';
      const bytes = m.params.encodedDataLength || 0;
      totalBytes += bytes;
      reqCount++;
      let cat = 'other';
      if (/\/cells\//.test(url)) cat = 'cells';
      else if (/\/kinds\//.test(url)) cat = 'kinds';
      else if (/\/tex\//.test(url) || /tex-low/.test(url)) cat = 'tex';
      else if (/\/flood\//.test(url) || /berg\.bin|deck-ice\.bin/.test(url)) cat = 'flood/ice';
      else if (/cloth\.bin/.test(url)) cat = 'cloth';
      else if (/shell\.bin/.test(url)) cat = 'shell';
      else if (/stream\.json|ship\.json|meta\.json/.test(url)) cat = 'manifest';
      else if (/spots\.bin|ends\.bin|lamps\.bin|door-lit\.bin|hull\.json/.test(url)) cat = 'tables';
      else if (/geometry\.bin|light\.bin|kinds\.bin|kinds-light\.bin/.test(url)) cat = 'monolith';
      byCategory.set(cat, (byCategory.get(cat) ?? 0) + bytes);
    } else if (m.method === 'Runtime.exceptionThrown') {
      errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
    }
  });

  const run = async expr => {
    const r = await b.ask('Runtime.evaluate', {expression: expr, awaitPromise: true, returnByValue: true}, sessionId);
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };

  const t0 = performance.now();
  const url = `${SITE}/fresh.html?pack=${pack}${viewHash ? '#' + viewHash : ''}`;
  await b.ask('Page.navigate', {url}, sessionId);

  for (const until = Date.now() + 300000; ; await wait(50)) {
    const s = await run(`({ready: !!window.fresh?.ready, s: document.getElementById('status')?.textContent ?? ''})`).catch(() => ({ready: false, s: ''}));
    if (s.ready) break;
    if (/no WebGPU|missing|does not belong|error|invalid|must be/i.test(s.s)) throw Error(`Page error: ${s.s}`);
    if (Date.now() > until) throw Error(`Timeout waiting for ready. Status: ${s.s}`);
  }
  const tFirstStep = (performance.now() - t0) / 1000;
  const firstStepBytes = totalBytes;
  const firstStepReqs = reqCount;
  const firstStepCats = Object.fromEntries([...byCategory].map(([k, v]) => [k, +(v / 1e6).toFixed(2)]));

  console.log(`\n=== ${pack} (${throttleMbps ? throttleMbps + ' Mbit/s' : 'unthrottled'}, empty cache) ===`);
  console.log(`First step: ${tFirstStep.toFixed(2)} s | ${(firstStepBytes / 1e6).toFixed(2)} MB | ${firstStepReqs} requests`);
  if (!throttleMbps) {
    console.log(`Estimated transfer time at 50 Mbit/s (6.25 MB/s): ${(firstStepBytes / 6.25e6).toFixed(1)} s`);
  }
  console.log(`Breakdown (MB):`, JSON.stringify(firstStepCats));

  if (doWalk) {
    // Walk through major public rooms from Boat Deck -> Grand Staircase -> Dining Saloon ->
    // B-deck passage -> Lounge -> Smoking Room -> Boiler Room 6 -> Engine Room -> Boat Deck
    const waypoints = [
      'boatdeck', 'stairsBoat', 'stairs', 'stairsB', 'passage-aft',
      'dining-reception', 'dining', 'dining-middle',
      'room-f-third-no3-room-04', 'boiler-room-6', 'engines', 'boatdeck',
    ];
    const memSamples = [];
    for (let i = 0; i < waypoints.length; i++) {
      const wp = waypoints[i];
      await run(`(() => { if (fresh.views[${JSON.stringify(wp)}]) { fresh.go(${JSON.stringify(wp)}); } })()`);
      // Let streaming & rendering run for 2.5s per stop, simulating walking
      await wait(2500);
      const st = await run(`(() => {
        const mem = performance.memory ? +(performance.memory.usedJSHeapSize / 1e6).toFixed(1) : -1;
        const pool = fresh.r.streamStats ? fresh.r.streamStats() : null;
        return {mem, pool};
      })()`);
      memSamples.push({wp, totalMB: +(totalBytes / 1e6).toFixed(2), jsHeapMB: st.mem, ...st.pool});
    }
    console.log('\nWalk tour samples:');
    for (const s of memSamples) console.log(' ', JSON.stringify(s));
    console.log(`Total downloaded after tour: ${(totalBytes / 1e6).toFixed(2)} MB (${reqCount} requests)`);
    console.log('Breakdown (MB):', JSON.stringify(Object.fromEntries([...byCategory].map(([k, v]) => [k, +(v / 1e6).toFixed(2)]))));
  }

  if (doFault) {
    // Block cells via Fetch.enable and verify the walker stays on a floor (shell fallback)
    await b.ask('Fetch.enable', {patterns: [{urlPattern: '*cells/c*.bin.gz*'}]}, sessionId);
    let blockedCount = 0, blockedUrl = '';
    b.hears.add(m => {
      if (m.method === 'Fetch.requestPaused') {
        const u = m.params.request.url;
        if (blockedCount < 5) {
          blockedCount++;
          if (!blockedUrl) blockedUrl = u.split('/').pop().split('?')[0];
          void b.ask('Fetch.failRequest', {requestId: m.params.requestId, errorReason: 'Failed'}, sessionId);
        } else {
          void b.ask('Fetch.continueRequest', {requestId: m.params.requestId}, sessionId);
        }
      }
    });
    // Jump to a distant unvisited room whose cell isn't loaded yet, so its cell fetch fires and fails!
    await run(`(() => { const v = fresh.views['mail-stair'] ? 'mail-stair' : 'second-dining'; fresh.go(v); })()`);
    await wait(1500);
    const walkRes = await run(`(() => {
      const name = fresh.views['mail-stair'] ? 'mail-stair' : 'second-dining';
      const v = fresh.views[name];
      const ok = fresh.walker.place(v.eye);
      const startZ = fresh.walker.at[2];
      for (let i = 0; i < 60; i++) fresh.walker.step(1/60, [1.5, 0]);
      return {room: name, ok, startZ: +startZ.toFixed(3), endZ: +fresh.walker.at[2].toFixed(3), ground: fresh.walker.ground};
    })()`);
    console.log(`\nFault injection (blocked ${blockedCount} cells, first=${blockedUrl || 'none'}):`, JSON.stringify(walkRes));
  }

  if (errors.length) {
    console.error('\nPage errors:', errors.slice(0, 10));
  }
} finally {
  await b.close();
}
