// Two cold risers of plumbing-fresh a little farther aft, clear of the beams as the working passage
// on E draws them (trades/passage-kit.mjs, beam(): a flange .045 to both sides of the frame).
// Of the channels in the steel list they were clear already by 33 and 36 mm.
//
//   FRESH_RUNS=<copy of crew/runs> node fresh/crew/tools/passage-branches-runs.mjs
//
// On a copy only. What hangs on them joins at their last point, which stays. Run twice it changes nothing.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {isLive, writeFileSync} from './runs-lock.mjs';

const dir = process.env.FRESH_RUNS; if (!dir || isLive(join(dir, 'x.json'))) { console.error('Name a copy: FRESH_RUNS=<folder>'); process.exit(2); }
//             riser                  x was    x now: frame 48F 172.822, frame 74F 196.597, less .045 and the pipe
const MOVED = {'fresh/cold/soil-S83': [172.765, 172.750], 'fresh/cold/wash-W178': [196.55, 196.533]};
const file = join(dir, 'plumbing-fresh.json'), L = readFileSync(file, 'utf8').split('\n'); let n = 0;
for (const [id, [was, now]] of Object.entries(MOVED)) {
  const i = L.findIndex(l => l.startsWith(`{"id":"${id}",`)); if (i < 0) throw Error('no ' + id);
  const e = JSON.parse(L[i].replace(/,\s*$/, '')), at = p => { if (Math.abs(p[0] - was) < 1e-6) { p[0] = now; n++; } };
  e.path.forEach(at); for (const t of e.through ?? []) if (t.at) at(t.at); L[i] = JSON.stringify(e) + (/,\s*$/.test(L[i]) ? ',' : '');
}
if (n) writeFileSync(file, L.join('\n')); console.log(`${n} points moved`);
