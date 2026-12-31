// Writes a buffer of any size. Node writes no more than 2 GB in one go and throws beyond it: the ship for
// the light baker had 2.12 GB on 26 December, 24 MB under that, and the next draft ended there.
import {closeSync, openSync, writeSync} from 'node:fs';
export function write(path, b, most = 2 ** 30) {
  const f = openSync(path, 'w'); try { for (let at = 0; at < b.length;) at += writeSync(f, b, at, Math.min(most, b.length - at)); } finally { closeSync(f); }
}
