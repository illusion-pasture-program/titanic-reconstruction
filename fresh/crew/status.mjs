// Live visibility into titanic-engine-fresh tests, builds, draw locks, and worker processes.
//
//   node fresh/crew/status.mjs          prints a concise status summary
//   http://localhost:5229/fresh-status  auto-refreshing dashboard
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {hasRust} from './fast.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const TESTS_DIR = join(ROOT, 'fresh/out/tests');
const DRAWN_DIR = join(ROOT, 'fresh/out/drawn');
const JOBS_DIR = join(ROOT, 'fresh/out/jobs');
const PUBLIC_DIR = join(ROOT, 'public');

const alive = pid => { if (!pid) return false; try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };

function listProcesses() {
  if (process.platform !== 'win32') return [];
  try {
    const ps = `Get-CimInstance Win32_Process -Filter "Name='node.exe' OR Name='fresh-fast.exe' OR Name='python.exe'" | Where-Object { $_.CommandLine -match 'titanic-engine-fresh|fresh-fast' } | Select-Object ProcessId,Name,@{N='mb';E={[math]::Round($_.WorkingSetSize/1MB)}},@{N='cpu_s';E={[math]::Round(($_.KernelModeTime+$_.UserModeTime)/1e7,1)}},CommandLine | ConvertTo-Json -Compress`;
    const raw = execFileSync('powershell.exe', ['-NoProfile', '-Command', ps], {encoding: 'utf8', timeout: 4000}).trim();
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return (Array.isArray(arr) ? arr : [arr]).map(p => ({
      pid: p.ProcessId, name: p.Name, mb: p.mb ?? 0, cpu_s: p.cpu_s ?? 0,
      cmd: String(p.CommandLine ?? '').replace(/\s+/g, ' ').slice(0, 180),
    }));
  } catch { return []; }
}

export function snapshot() {
  const now = Date.now();
  // 1. Active / recent test runs (run-<pid>.txt)
  const runs = [];
  if (existsSync(TESTS_DIR)) {
    for (const f of readdirSync(TESTS_DIR)) {
      const m = /^run-(\d+)\.txt$/.exec(f);
      if (!m) continue;
      const p = join(TESTS_DIR, f), st = statSync(p), pid = +m[1];
      const text = readFileSync(p, 'utf8').trim().split('\n');
      const isAlive = alive(pid);
      if (!isAlive && now - st.mtimeMs > 3600_000) continue;
      runs.push({
        pid, alive: isAlive, age_s: Math.round((now - st.mtimeMs) / 1000),
        args: text[0] ?? '', summary: text[1] ?? '',
        in_flight: text.filter(l => l.startsWith('...  ')),
        bad: text.filter(l => l.startsWith('BAD ')),
      });
    }
  }
  runs.sort((a, b) => Number(b.alive) - Number(a.alive) || a.age_s - b.age_s);

  // 2. Active / stale builds (public/fresh-*/unfinished.txt)
  const builds = [];
  if (existsSync(PUBLIC_DIR)) {
    for (const d of readdirSync(PUBLIC_DIR)) {
      if (!d.startsWith('fresh')) continue;
      const u = join(PUBLIC_DIR, d, 'unfinished.txt');
      if (!existsSync(u)) continue;
      const lines = readFileSync(u, 'utf8').trim().split('\n'), pid = +lines[0] || 0;
      builds.push({pack: d, pid, alive: alive(pid), info: lines[1] ?? '', age_s: Math.round((now - statSync(u).mtimeMs) / 1000)});
    }
  }

  // 3. Draw cache locks (fresh/out/drawn/*.busy)
  const draws = [];
  if (existsSync(DRAWN_DIR)) {
    for (const f of readdirSync(DRAWN_DIR)) {
      if (!f.endsWith('.busy')) continue;
      const p = join(DRAWN_DIR, f), pid = +(readFileSync(p, 'utf8').trim()) || 0;
      draws.push({name: f.slice(0, -5), pid, alive: alive(pid), age_s: Math.round((now - statSync(p).mtimeMs) / 1000)});
    }
  }

  // 3b. Watched jobs (fresh/out/jobs/job-*.json from fresh/crew/run.mjs)
  const jobs = [];
  if (existsSync(JOBS_DIR)) {
    for (const f of readdirSync(JOBS_DIR)) {
      if (!f.endsWith('.json')) continue;
      try {
        const j = JSON.parse(readFileSync(join(JOBS_DIR, f), 'utf8'));
        jobs.push({...j, alive: alive(j.child_pid || j.pid)});
      } catch { /* ignore */ }
    }
  }

  // 4. Cached test summary
  const slowest = [];
  let cachedCount = 0, cachedSecs = 0;
  if (existsSync(TESTS_DIR)) {
    for (const f of readdirSync(TESTS_DIR)) {
      if (!f.startsWith('fresh-') || !f.endsWith('.json')) continue;
      try {
        const d = JSON.parse(readFileSync(join(TESTS_DIR, f), 'utf8'));
        cachedCount++; cachedSecs += d.secs ?? 0;
        slowest.push({name: f.slice(0, -5), secs: d.secs ?? 0, drawn: d.drawn ?? 0, gb: d.gb ?? 0, ok: d.ok});
      } catch { /* ignore */ }
    }
  }
  slowest.sort((a, b) => b.secs - a.secs);

  return {
    at: new Date().toISOString(),
    rust_enabled: hasRust(),
    processes: listProcesses(),
    runs,
    jobs,
    builds,
    draws,
    tests_summary: {count: cachedCount, total_min: +(cachedSecs / 60).toFixed(1), slowest: slowest.slice(0, 12)},
  };
}

export function renderHtml() {
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>Titanic Fresh — Live Status</title>
<style>
  body { font: 13px/1.45 ui-monospace, SFMono-Regular, Consolas, monospace; background: #0d1117; color: #e6edf3; margin: 20px; }
  h1 { font-size: 16px; margin: 0 0 12px; display: flex; align-items: center; gap: 12px; }
  h2 { font-size: 13px; text-transform: uppercase; letter-spacing: .06em; color: #8b949e; margin: 18px 0 6px; border-bottom: 1px solid #21262d; padding-bottom: 4px; }
  .pill { padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 600; }
  .ok { background: #1f4d2e; color: #56d364; } .warn { background: #4d3800; color: #e3b341; } .bad { background: #5c191e; color: #ff7b72; }
  table { border-collapse: collapse; width: 100%; max-width: 1100px; }
  th, td { text-align: left; padding: 4px 8px; border-bottom: 1px solid #21262d; vertical-align: top; }
  th { color: #8b949e; font-weight: 600; }
  pre { margin: 4px 0 0; white-space: pre-wrap; color: #c9d1d9; }
  .muted { color: #6e7681; }
</style></head><body>
<h1>Titanic Fresh — Live Status <span id="rust" class="pill"></span> <span id="at" class="muted"></span></h1>
<div id="app">Loading…</div>
<script>
const esc = s => String(s).replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
async function tick() {
  try {
    const d = await (await fetch('/fresh-status.json', {cache: 'no-store'})).json();
    const r = document.getElementById('rust');
    r.textContent = d.rust_enabled ? 'RUST ON' : 'RUST OFF';
    r.className = 'pill ' + (d.rust_enabled ? 'ok' : 'warn');
    document.getElementById('at').textContent = new Date(d.at).toLocaleTimeString();
    let html = '';
    html += '<h2>Processes (' + d.processes.length + ')</h2>';
    if (d.processes.length) {
      html += '<table><tr><th>PID</th><th>Name</th><th>RAM</th><th>CPU</th><th>Command</th></tr>' +
        d.processes.map(p => '<tr><td>'+p.pid+'</td><td>'+esc(p.name)+'</td><td>'+p.mb+' MB</td><td>'+p.cpu_s+'s</td><td>'+esc(p.cmd)+'</td></tr>').join('') + '</table>';
    } else html += '<div class="muted">No active titanic-engine-fresh worker processes.</div>';

    html += '<h2>Test Runs (' + d.runs.length + ')</h2>';
    if (d.runs.length) {
      html += d.runs.map(x => '<div style="margin-bottom:8px"><span class="pill '+(x.alive?'ok':'muted')+'">'+(x.alive?'RUNNING':'DONE')+' PID '+x.pid+'</span> <b>'+esc(x.args)+'</b> — '+esc(x.summary)+
        (x.in_flight.length ? '<pre>'+esc(x.in_flight.join('\\n'))+'</pre>' : '') +
        (x.bad.length ? '<pre style="color:#ff7b72">'+esc(x.bad.join('\\n'))+'</pre>' : '') + '</div>').join('');
    } else html += '<div class="muted">No active or recent test runs via fresh/crew/tests.mjs.</div>';

    html += '<h2>Watched Jobs (' + (d.jobs?.length ?? 0) + ')</h2>';
    if (d.jobs?.length) {
      html += '<table><tr><th>PID</th><th>Job</th><th>Elapsed</th><th>CPU</th><th>RAM</th><th>Silent</th><th>State</th></tr>' +
        d.jobs.map(j => '<tr><td>'+j.child_pid+'</td><td>'+esc(j.name)+'</td><td>'+j.elapsed_s+'s / '+j.max_s+'s</td><td>'+j.cpu_s+'s</td><td>'+j.mb+' MB</td><td>'+j.silent_s+'s / '+j.idle_s+'s</td><td><span class="pill '+(j.alive?'ok':'warn')+'">'+(j.alive?'ALIVE':'STALE')+'</span></td></tr>').join('') + '</table>';
    } else html += '<div class="muted">No active jobs under fresh/crew/run.mjs.</div>';

    html += '<h2>Builds &amp; Draw Locks</h2>';
    if (d.builds.length || d.draws.length) {
      html += '<table><tr><th>Kind</th><th>Target</th><th>PID</th><th>State</th><th>Age</th></tr>' +
        d.builds.map(b => '<tr><td>build</td><td>'+esc(b.pack)+'</td><td>'+b.pid+'</td><td>'+(b.alive?'<span class="pill ok">ALIVE</span>':'<span class="pill warn">STALE</span>')+' '+esc(b.info)+'</td><td>'+b.age_s+'s</td></tr>').join('') +
        d.draws.map(b => '<tr><td>draw</td><td>'+esc(b.name)+'</td><td>'+b.pid+'</td><td>'+(b.alive?'<span class="pill ok">ALIVE</span>':'<span class="pill warn">STALE</span>')+'</td><td>'+b.age_s+'s</td></tr>').join('') + '</table>';
    } else html += '<div class="muted">No active builds or draw locks.</div>';

    html += '<h2>Slowest Cached Tests (' + d.tests_summary.count + ' total, ' + d.tests_summary.total_min + ' min sum)</h2>';
    html += '<table><tr><th>Test</th><th>Work</th><th>Draw</th><th>RAM</th><th>Status</th></tr>' +
      d.tests_summary.slowest.map(t => '<tr><td>'+esc(t.name)+'</td><td>'+t.secs+'s</td><td>'+t.drawn+'s</td><td>'+t.gb+' GB</td><td>'+(t.ok?'ok':'BAD')+'</td></tr>').join('') + '</table>';
    document.getElementById('app').innerHTML = html;
  } catch (e) { document.getElementById('app').textContent = 'Error: ' + e; }
}
tick(); setInterval(tick, 3000);
</script></body></html>`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const s = snapshot();
  console.log(`Status @ ${s.at} | Rust: ${s.rust_enabled ? 'ON' : 'OFF'}`);
  console.log(`Processes (${s.processes.length}):`);
  for (const p of s.processes) console.log(`  PID ${p.pid} ${p.name} ${p.mb}MB ${p.cpu_s}s | ${p.cmd}`);
  console.log(`Test runs (${s.runs.length}):`);
  for (const r of s.runs) console.log(`  [${r.alive ? 'RUNNING' : 'DONE'} PID ${r.pid}] ${r.args} — ${r.summary}`);
  console.log(`Builds (${s.builds.length}), Draw locks (${s.draws.length})`);
}
