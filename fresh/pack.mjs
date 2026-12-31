// Packs the surface pictures for the graphics card (BC7, fresh/pack).
//
//   node fresh/pack.mjs [name ...] [--check] [--force] [--report] [--out <folder>]
//
// Only pictures that changed are packed. In a build script:
//
//   import {packTextures} from './pack.mjs'; packTextures();
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const here = import.meta.dirname, exe = join(here, 'pack/target/release', process.platform === 'win32' ? 'fresh-pack.exe' : 'fresh-pack');

export function packTextures(...args) {
  const run = (cmd, list) => { const r = spawnSync(cmd, list, {stdio: 'inherit'}); if (r.error) throw r.error; if (r.status) throw Error(`${cmd} failed`); };
  run('cargo', ['build', '--release', '--quiet', '--locked', '--manifest-path', join(here, 'pack/Cargo.toml')]);
  run(exe, [join(here, '../public/fresh/tex'), ...args]);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) try { packTextures(...process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(1); }
