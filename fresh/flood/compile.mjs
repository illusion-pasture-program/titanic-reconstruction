// Compiles the slicer (Rust) and the water solver (CUDA, needs an NVIDIA card,
// its toolkit and the Visual Studio C++ tools).
import {spawnSync} from 'node:child_process';
import {readdirSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const run = (cmd, args) => { const r = spawnSync(cmd, args, {stdio: 'inherit', cwd: here}); if (r.status !== 0) { console.error(cmd + ' failed'); process.exit(1); } };
if (process.argv[2] !== 'cuda') run('cargo', ['build', '--release', '--quiet', '--manifest-path', join(here, 'Cargo.toml')]);
const root = 'C:/Program Files/Microsoft Visual Studio/2022';
const cl = ['Community', 'Professional', 'Enterprise', 'BuildTools'].map(e => `${root}/${e}/VC/Tools/MSVC`).filter(existsSync).flatMap(p => readdirSync(p).map(v => `${p}/${v}/bin/Hostx64/x64`)).filter(existsSync).at(-1);
if (!cl) { console.error('No Visual Studio C++ compiler found'); process.exit(1); }
for (const name of ['water']) run('nvcc', ['-O3', '-arch=native', '-std=c++17', '-allow-unsupported-compiler', '-ccbin', cl, '-o', join(here, `target/${name}.exe`), join(here, `${name}.cu`)]);
console.log('compiled');
