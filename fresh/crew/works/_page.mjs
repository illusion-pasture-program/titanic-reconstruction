// Tries the machines in the running page, out of sight.
//
//   node fresh/crew/works/_page.mjs same             the plain ship, with and without the lines for machines in the shaders
//   node fresh/crew/works/_page.mjs try door-drive   pictures, by hand, by the clock, and the cost, in public/fresh-mechanisms (first: _draft.mjs)
import {page} from '../look/page.mjs';

const [what = 'same', name = 'door-drive'] = process.argv.slice(2), pack = what === 'same' ? 'fresh' : 'fresh-mechanisms';
const b = await page(`http://localhost:5229/fresh.html?pack=${pack}`); let bad = 0;
const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok  ' : 'NO  ') + t); };
try {
  if (what === 'same') {
    // Two renderers in one page: as it is, and with the branch for parts of
    // machines cut out. Both draw the same view; a third drawing shows how much
    // one and the same renderer differs from itself.
    console.log(await b.run(`(async () => {
      const {Renderer, cameraFor} = await import('/fresh/app/renderer.ts'), make = GPUDevice.prototype.createShaderModule; let cuts = 0;
      GPUDevice.prototype.createShaderModule = function (d) { const code = d.code.replaceAll('leaf >= 0x20000u', 'false'); if (code !== d.code) cuts++; return make.call(this, {...d, code}); };
      const bare = new Renderer(); await bare.start(document.createElement('canvas'), '/${pack}/', () => {}); GPUDevice.prototype.createShaderModule = make;
      window.draw = async (r, name, change) => {
        const v = {...fresh.views[name], ...change}, was = {...r.look}; r.time = 0;
        Object.assign(r.look, {auto: false, exposure: v.exposure ?? 1, day: v.day ?? 1, lamp: v.lamp ?? 1, grey: false, contrast: 1.08, haze: .0002, grade: 0, mood: ''});
        const m = await createImageBitmap(await r.picture(cameraFor(v, 1280, 720), 1280, 720, 1)), c = new OffscreenCanvas(1280, 720).getContext('2d'); c.drawImage(m, 0, 0); Object.assign(r.look, was); return c.getImageData(0, 0, 1280, 720).data; };
      window.apart = (p, q) => { let n = 0, most = 0; for (let i = 0; i < p.length; i++) { const e = Math.abs(p[i] - q[i]); if (e) { n++; most = Math.max(most, e); } } return [n, most]; };
      window.bare = bare; return cuts + ' shaders cut; machines in the ship: ' + fresh.r.works.list.length; })()`));
    for (const [v, c] of [['stairs', {exposure: .7}], ['stokehold', {exposure: 9}], ['dining', {exposure: .6}], ['boatdeck', {exposure: 1}], ['boatdeck', {exposure: 9, day: .004}]]) {
      const [x, self] = await b.run(`(async () => { const a = await draw(fresh.r, '${v}', ${JSON.stringify(c)}), q = await draw(bare, '${v}', ${JSON.stringify(c)}), a2 = await draw(fresh.r, '${v}', ${JSON.stringify(c)}); return [apart(a, q), apart(a, a2)]; })()`);
      say(x[0] <= self[0] * 1.5 + 20, `${v} ${JSON.stringify(c)}: with and without differ in ${x[0]} values, by up to ${x[1]}; the same code twice: ${self[0]}, up to ${self[1]}`);
    }
  } else {
    const kind = 'prop/' + name, all = await b.run(`fresh.r.works.list.map(m => ({n: m.n, kind: m.kind, away: m.away, night: m.night.length, drives: Object.values(m.W.drives).map(d => ({name: d.name, from: d.from, to: d.to, law: !!d.law, secs: d.secs})), parts: m.W.names.length}))`);
    say(all.length > 0 && all.every(m => m.kind === kind || m.kind.startsWith(kind + '!')), `${all.length} machines of ${all[0]?.parts} parts, drives ${all[0]?.drives.map(d => d.name).join(', ')}`);
    say(all.every(m => !m.away), 'all begin at rest');
    // Pictures at places of each drive.
    for (const d of all[0].drives) for (const [i, k] of [0, .5, 1].entries()) console.log('     ' + await b.run(`fresh.shot('works', 1280, 720, 1, 'works-page-${name}-${d.name}-${i}', {works: ['${kind}', '${d.name}', ${d.from + (d.to - d.from) * k}]})`));
    say(await b.run('fresh.r.works.list.every(m => !m.away)'), 'after the pictures all stand at rest again');
    // Under the sun: the shadow must go with the arm.
    if (process.argv[4] === 'open') for (const [i, k] of [0, .5, 1].entries()) { const d = all[0].drives[0]; console.log('     ' + await b.run(`fresh.shot('works', 1280, 720, 1, 'works-page-${name}-sun-${i}', {day: 1, exposure: 1, works: ['${kind}', '${d.name}', ${d.from + (d.to - d.from) * k}]})`)); }
    // By hand: before the third machine, holding G, letting go, then B. The page
    // draws by itself; what is drawn is what the frames take.
    const hand = await b.run(`(async () => {
      const w = fresh.r.works, m = w.list[2], eye = [m.at[0] + 1.6, m.at[1], m.at[2]], key = (t, code) => window.dispatchEvent(new KeyboardEvent(t, {code})), rest = ms => new Promise(r => setTimeout(r, ms)), rows = [];
      fresh.set(eye, m.at); await rest(400); const near = w.near(eye, [-1, 0, 0]) === m, o = m.value; const put = w.put.bind(w); let n = 0; w.put = (...a) => { put(...a); n++; };
      key('keydown', 'KeyG'); await rest(1500); key('keyup', 'KeyG'); await rest(100); const a = m.value, others = w.list.filter(x => x !== m && x.away).length, went = n;
      key('keydown', 'KeyH'); await rest(700); key('keyup', 'KeyH'); await rest(100); const back = m.value; const label = document.getElementById('status')?.textContent; rows.push(near, o, a, back, went, others, label);
      key('keydown', 'KeyB'); key('keyup', 'KeyB'); await rest(200); rows.push(m.drive, m.falling > 0, m.value); await rest(2500); rows.push(m.value, m.falling); w.put = put; return rows; })()`);
    say(hand[0] && hand[2] !== hand[1] && Math.abs(hand[3] - hand[1]) < Math.abs(hand[2] - hand[1]) && hand[5] === 0, `by hand: from ${hand[1].toFixed(2)} to ${hand[2].toFixed(2)} with G in 1.5 s, back to ${hand[3].toFixed(2)} with H; ${hand[4]} steps; others moved: ${hand[5]}. "${hand[6]}"`);
    console.log(`     B: drive ${hand[7]}, goes by itself: ${hand[8]}, ${hand[9].toFixed(3)} then ${hand[10].toFixed(3)} 2.5 s later`);
    // By the clock.
    if (all[0].night) { const s = await b.run(`(() => { const w = fresh.r.works, out = []; for (const t of [0, 5, 14, 20, 26, 28, 60, 1300, 1600, 2500, 8000]) { w.night(t, () => Infinity); const m = w.list[0]; out.push([t, Object.fromEntries(Object.entries(m.v).filter(([k, v]) => Math.abs(v) > 1e-6).map(([k, v]) => [k, +v.toFixed(3)]))]); } w.night(null, () => Infinity); return {out, rest: w.list.every(m => !m.away)}; })()`); for (const [t, v] of s.out) console.log(`     ${String(t).padStart(5)} s after 23:40  ${JSON.stringify(v)}`); say(s.rest, 'and back at rest when the night is switched off'); }
    // On the card: whole frames, drawn one after the other, with every machine
    // at rest, moved but still, and moving. The passes of the card in full.
    const card = await b.run(`(async () => {
      const r = fresh.r, w = r.works, {cameraFor} = await import('/fresh/app/renderer.ts'), cam = cameraFor(fresh.views.works, 1920, 1080), D = w.list[0].W.drives.main, out = {}, tex = r.device.createTexture({size: [1920, 1080], format: 'rgba8unorm', usage: 16});
      const put = x => { for (const m of w.list) w.put(m, m.W.at(x)); }, mid = x => D.from + (D.to - D.from) * x, N = 40, set = {rest: () => put(D.rest), away: () => put(mid(.4)), going: i => put(mid(.3 + i * .005))};
      for (const k of ['rest', 'away', 'going', 'rest', 'away', 'going', 'rest', 'away', 'going']) { let sum = 0; for (let i = 0; i < N; i++) { set[k](i); await r.device.queue.onSubmittedWorkDone(); const t = performance.now(); r.render(cam, 1920, 1080, 1, tex.createView(), false); await r.device.queue.onSubmittedWorkDone(); sum += performance.now() - t; } out[k] = Math.min(out[k] ?? 1e9, sum / N); }
      put(D.rest); return out; })()`).catch(e => ({no: e.message.split('\n')[0]}));
    console.log(card.no ? '     no frames timed: ' + card.no : `     a whole frame, best of three rounds: at rest ${card.rest.toFixed(2)} ms, moved ${card.away.toFixed(2)} ms, moving ${card.going.toFixed(2)} ms`);
    // What it costs: the same view, all at rest, all moved but still, all moving.
    const cost = await b.run(`(async () => {
      const r = fresh.r, w = r.works, {cameraFor} = await import('/fresh/app/renderer.ts'), cam = cameraFor(fresh.views.works, 1920, 1080), D = w.list[0].W.drives.main, tex = r.device.createTexture({size: [1920, 1080], format: navigator.gpu.getPreferredCanvasFormat(), usage: 16});      const times = {}, N = 60, put = x => { for (const m of w.list) w.put(m, w.list[0].W.at(x)); };
      const lap = async go => { await r.device.queue.onSubmittedWorkDone(); let cpu = 0; const t = performance.now(); for (let i = 0; i < N; i++) { const q = performance.now(); go(i); for (const row of r.doors.changed) r.device.queue.writeBuffer(r.swing, row * 16, r.doors.table, row * 4, 4); r.doors.changed.clear(); cpu += performance.now() - q; await r.device.queue.onSubmittedWorkDone(); } return [(performance.now() - t) / N, cpu / N]; };
      const mid = x => D.from + (D.to - D.from) * x; let rows = 0;
      put(D.rest); times.rest = await lap(() => {}); put(mid(.4)); times.away = await lap(() => {}); times.going = await lap(i => { w.wrote = 0; put(mid(.3 + i * .005)); rows = w.wrote; }); put(D.rest); await lap(() => {});
      return {times, rows, n: w.list.length, table: r.doors.table.byteLength}; })()`);
    console.log(`     working out and sending the places of ${cost.n} machines, all moving at once: ${cost.times.going[1].toFixed(3)} ms a frame of the processor, ${cost.rows} rows (${cost.rows * 16} bytes); at rest ${cost.times.rest[1].toFixed(3)} ms. The whole table: ${cost.table} bytes`);
  }
} catch (e) { bad++; console.error(e.message); } finally { const l = [...new Set(b.logs)]; say(!l.length, 'the page says no errors' + (l.length ? ', but: ' + l.slice(0, 4).join('\n') : '')); await b.close(); }
process.exitCode = bad ? 1 : 0;
