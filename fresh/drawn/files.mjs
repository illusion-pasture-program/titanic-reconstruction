// Files as the store of drawn ships and the tests write them down: `f|<path>` the
// contents, `d|<path>` the names in a folder, `e|<path>` only whether it is there.
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import fs from 'node:fs';

// Taken before trace.mjs puts its ears on them.
export const real = {...fs};
const ROOT = join(import.meta.dirname, '../..').replaceAll('\\', '/'), TMP = fs.realpathSync(tmpdir()).replaceAll('\\', '/').toLowerCase();
export const sha = b => createHash('sha1').update(b).digest('hex').slice(0, 16);

// The sum of a value, by what it says: v8.serialize writes the same number in two ways, by how it is held.
export const print = v => { const met = new Map(); return sha(JSON.stringify(v, (k, x) => { if (typeof x === 'number' && !Number.isFinite(x)) return String(x); if (!x || typeof x !== 'object') return typeof x === 'function' ? 'function' : x; if (met.has(x)) return `see ${met.get(x)}`; met.set(x, met.size); return x instanceof Map ? ['Map', ...x] : x instanceof Set ? ['Set', ...x] : x; }) ?? ''); };

// From the root of the tree. '' if it is no business of ours.
export function short(p) {
  if (p instanceof URL || typeof p === 'string' && p.startsWith('file:')) p = fileURLToPath(p); if (typeof p !== 'string') return '';
  p = resolve(p).replaceAll('\\', '/'); const low = p.toLowerCase();
  if (low.startsWith(TMP) || low.includes('/node_modules/') || low.includes('/temp/') || low.includes('/program files')) return '';
  return low.startsWith(ROOT.toLowerCase() + '/') ? p.slice(ROOT.length + 1) : p;
}
export const full = p => /^[a-z]:|^\//i.test(p) ? p : `${ROOT}/${p}`;
export const names = list => sha([...list].sort().join('\n'));

// What the note says today. A file is read once in a process, unless it changed.
const kept = new Map();
export function now(key) {
  const p = full(key.slice(2));
  if (key[0] === 'e') return real.existsSync(p) ? '+' : '-';
  try {
    if (key[0] === 'd') return names(real.readdirSync(p));
    const s = real.statSync(p), mark = `${s.mtimeMs} ${s.ctimeMs} ${s.size}`, had = kept.get(p); if (had?.mark === mark) return had.sha;
    const got = sha(real.readFileSync(p)); kept.set(p, {mark, sha: got}); return got;
  } catch { return '-'; }
}
// The first note that is no longer true, or nothing.
export const changed = notes => { for (const [k, v] of Object.entries(notes)) if (now(k) !== v) return k; };
