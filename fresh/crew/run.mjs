// Proactive watchdog runner: eliminates sleep-polling by detecting both completion
// and hangs (output silence + 0 CPU progress, or wall-clock cap), emitting compact
// milestone lines and registering live state in fresh/out/jobs/ for /fresh-status.
//
//   node fresh/crew/run.mjs [--max 600] [--idle 120] [--heartbeat 30] [--name label] -- <cmd> [args...]
import {execFileSync, spawn} from 'node:child_process';
import {mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const JOBS_DIR = join(ROOT, 'fresh/out/jobs');

const argv = process.argv.slice(2);
let maxS = 900, idleS = 180, hbS = 30, name = '';
let split = argv.indexOf('--');
const opts = split >= 0 ? argv.slice(0, split) : [];
const cmdArgs = split >= 0 ? argv.slice(split + 1) : argv;

for (let i = 0; i < opts.length; i++) {
  if (opts[i] === '--max') maxS = +opts[++i] || maxS;
  else if (opts[i] === '--idle') idleS = +opts[++i] || idleS;
  else if (opts[i] === '--heartbeat') hbS = +opts[++i] || hbS;
  else if (opts[i] === '--name') name = opts[++i] ?? '';
}
if (!cmdArgs.length) {
  console.error('usage: node fresh/crew/run.mjs [--max 900] [--idle 180] [--heartbeat 30] [--name label] -- <cmd> [args...]');
  process.exit(2);
}

const label = name || cmdArgs.join(' ').slice(0, 80);
mkdirSync(JOBS_DIR, {recursive: true});
const jobFile = join(JOBS_DIR, `job-${process.pid}.json`);

function procStats(pid) {
  if (process.platform !== 'win32') return {cpu_s: -1, mb: 0};
  try {
    // Sum CPU and RSS for the child and any descendants
    const ps = `$p=@(Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -eq ${pid} -or $_.ParentProcessId -eq ${pid} }); if($p.Count -eq 0){'0 0'}else{ $c=(($p|ForEach-Object{$_.KernelModeTime+$_.UserModeTime})|Measure-Object -Sum).Sum/1e7; $m=(($p|ForEach-Object{$_.WorkingSetSize})|Measure-Object -Sum).Sum/1MB; "{0:F2} {1:F0}" -f $c,$m }`;
    const out = execFileSync('powershell.exe', ['-NoProfile', '-Command', ps], {encoding: 'utf8', timeout: 3000}).trim().split(/\s+/);
    return {cpu_s: parseFloat(out[0]) || 0, mb: parseInt(out[1], 10) || 0};
  } catch { return {cpu_s: -1, mb: 0}; }
}

function killTree(pid) {
  try {
    if (process.platform === 'win32') execFileSync('taskkill', ['/F', '/T', '/PID', String(pid)], {stdio: 'ignore'});
    else process.kill(-pid, 'SIGKILL');
  } catch { /* already gone */ }
}

const startMs = Date.now();
let lastOutMs = startMs, lastCpuMs = startMs, lastCpu = 0, lastMb = 0;
const tail = [];
const pushTail = chunk => {
  lastOutMs = Date.now();
  const lines = chunk.toString('utf8').split(/\r?\n/);
  for (const l of lines) if (l) { tail.push(l); if (tail.length > 25) tail.shift(); }
};

const child = spawn(cmdArgs[0], cmdArgs.slice(1), {
  cwd: process.cwd(),
  stdio: ['ignore', 'pipe', 'pipe'],
  windowsHide: true,
});

const writeJob = (state, extra = {}) => {
  try {
    writeFileSync(jobFile, JSON.stringify({
      pid: process.pid, child_pid: child.pid, name: label, cmd: cmdArgs.join(' '),
      state, started: new Date(startMs).toISOString(), elapsed_s: Math.round((Date.now() - startMs) / 1000),
      cpu_s: +lastCpu.toFixed(1), mb: lastMb, silent_s: Math.round((Date.now() - lastOutMs) / 1000),
      max_s: maxS, idle_s: idleS, tail: tail.slice(-5), ...extra,
    }));
  } catch { /* ignore */ }
};

console.log(`[START pid=${child.pid} max=${maxS}s idle=${idleS}s] ${label}`);
writeJob('running');

child.stdout.on('data', d => { process.stdout.write(d); pushTail(d); });
child.stderr.on('data', d => { process.stderr.write(d); pushTail(d); });

let killedReason = null;
let lastHbMs = startMs;
const timer = setInterval(() => {
  const now = Date.now(), elapsed = (now - startMs) / 1000, silent = (now - lastOutMs) / 1000;
  const st = procStats(child.pid);
  if (st.cpu_s >= 0) {
    if (st.cpu_s > lastCpu + 0.2) lastCpuMs = now;
    lastCpu = st.cpu_s;
    lastMb = st.mb;
  }
  const cpuIdle = (now - lastCpuMs) / 1000;
  writeJob('running');

  if (elapsed >= maxS) {
    killedReason = `wall-clock cap ${maxS}s exceeded (cpu=${lastCpu.toFixed(1)}s, rss=${lastMb}MB)`;
    killTree(child.pid);
    return;
  }
  if (silent >= idleS && (st.cpu_s < 0 || cpuIdle >= idleS)) {
    killedReason = `hung: ${Math.round(silent)}s silent and ${Math.round(cpuIdle)}s with 0 CPU progress`;
    killTree(child.pid);
    return;
  }
  if ((now - lastHbMs) / 1000 >= hbS) {
    lastHbMs = now;
    console.log(`[ALIVE ${Math.round(elapsed)}s cpu=${lastCpu.toFixed(1)}s rss=${lastMb}MB silent=${Math.round(silent)}s] ${label}`);
  }
}, 5000);
timer.unref();

child.on('exit', (code, sig) => {
  clearInterval(timer);
  const elapsed = ((Date.now() - startMs) / 1000).toFixed(1);
  if (killedReason) {
    console.error(`[HUNG ${elapsed}s] ${killedReason}`);
    if (tail.length) console.error(`[LAST OUTPUT]\n${tail.slice(-15).join('\n')}`);
    writeJob('hung', {reason: killedReason});
    try { rmSync(jobFile, {force: true}); } catch { /* ignore */ }
    process.exit(124);
  }
  console.log(`[DONE exit=${code ?? sig} in ${elapsed}s cpu=${lastCpu.toFixed(1)}s rss=${lastMb}MB] ${label}`);
  try { rmSync(jobFile, {force: true}); } catch { /* ignore */ }
  process.exit(code ?? 1);
});
