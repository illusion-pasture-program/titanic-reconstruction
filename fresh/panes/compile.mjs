// Compiles the solver that knows panes, beside the one the ship runs with, until the lead lets it in.
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url)), root = 'C:/Program Files/Microsoft Visual Studio/2022'; mkdirSync(here + 'target', {recursive: true});
const cl = ['Community', 'Professional', 'Enterprise', 'BuildTools'].map(e => `${root}/${e}/VC/Tools/MSVC`).filter(existsSync).flatMap(p => readdirSync(p).map(v => `${p}/${v}/bin/Hostx64/x64`)).filter(existsSync).at(-1);
process.exit(spawnSync('nvcc', ['-O3', '-std=c++17', '-allow-unsupported-compiler', '-ccbin', cl, '-o', here + 'target/water.exe', here + 'water.cu'], {stdio: 'inherit', cwd: here}).status);
