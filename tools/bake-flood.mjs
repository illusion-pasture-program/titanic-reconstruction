// Pre-bakes the standard historical sinking hydraulicRun() ('ship', isolateAt=Infinity)
// to public/flood-ship.bin tagged with the shared input hash so walk.html?flood=ship
// opens instantly without re-running floodWorker.js on every reload.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileWalk } from '../src/walk/assembly.js';
import { hydroHull } from '../src/ship/floodHydro.js';
import { floodLayout } from '../src/ship/floodDoors.js';
import { hydraulicInput, hydraulicRun } from '../src/ship/hydraulicRun.js';
import { hydraulicMap } from '../src/walk/hydraulicMap.js';
import { hashHydraulicInput, packFloodRun } from '../src/walk/floodCache.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public', 'flood-ship.bin');

async function main() {
  const t0 = performance.now();
  const spec = JSON.parse(readFileSync(join(ROOT, 'data', 'evidence', 'reconcile-spec.json'), 'utf8'));
  const { model, panels } = await compileWalk(spec);
  const hull = hydroHull({ layout: floodLayout(model, panels) });
  const map = hydraulicMap(model, panels, hull, 'ship');
  const input = hydraulicInput(hull, map);
  const hash = hashHydraulicInput(input, Infinity);

  console.log(`Solving historical sinking (hash=${hash})...`);
  const t1 = performance.now();
  const run = hydraulicRun(...input, { isolateAt: Infinity });
  const solveMs = Math.round(performance.now() - t1);

  const bytes = packFloodRun(run, hash);
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, bytes);

  const mb = (bytes.byteLength / (1024 * 1024)).toFixed(2);
  console.log(`Pre-baked ${OUT} (${mb} MB, ${run.frames.length} frames, solve ${solveMs}ms, total ${Math.round(performance.now() - t0)}ms)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
