// The light of things that repeat, kept from build to build.
//
// A chair is lit by itself under an even sky, so its light depends on nothing
// but its own shape and surfaces and on the baker. Until 23 December every draft
// worked it out anew for every thing on board: 7 million points, minutes of a
// graphics card that nine makers share. Now each shape is lit once.
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, utimesSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

// Things stand 60 m apart in a square. In one long line the last of them stood
// 163 km out, where a number of 32 bits is good to 1.5 cm only: its shape was
// crumpled before the light saw it.
export const spotOf = (i, count) => { const w = Math.ceil(Math.sqrt(count)); return [(i % w) * 60, Math.floor(i / w) * 60, 0]; };

// The points and triangles of every part, as [from, to) and a list of points.
export function pieces(s) {
  const all = s.parts.map(() => ({from: Infinity, to: 0, idx: []}));
  for (let i = 0; i < s.vpart.length; i++) { const p = all[s.vpart[i]]; if (i < p.from) p.from = i; if (i + 1 > p.to) p.to = i + 1; }
  for (let t = 0; t < s.idx.length; t++) all[s.vpart[s.idx[t]]].idx.push(s.idx[t]);
  let end = 0; for (const p of all) if (p.to) { if (p.from < end) throw Error('The points of two parts lie mixed; their light cannot be kept apart.'); end = p.to; }
  return all;
}

// One name for everything the light of a piece depends on. `surfaces[m]` is what
// the baker is told of material m; `baker` stands for the program and its rays.
export function nameOf(s, piece, surfaces, baker) {
  const h = createHash('sha256').update(baker), {from, to, idx} = piece;
  h.update(Float32Array.from(s.pos.slice(from * 3, to * 3))); h.update(Float32Array.from(s.nrm.slice(from * 3, to * 3)));
  h.update(Uint32Array.from(idx, i => i - from));
  let last = -1, run = 0; for (let i = from; i <= to; i++) { const m = i < to ? s.vmat[i] : -2; if (m !== last) { if (run) h.update(`${run} ${surfaces[last]};`); last = m; run = 0; } run++; }
  return h.digest('hex').slice(0, 32);
}

export class Kept {
  constructor(dir) { this.dir = dir; mkdirSync(dir, {recursive: true}); }
  get(name) { const f = join(this.dir, name); if (!existsSync(f)) return null; const now = new Date(); try { utimesSync(f, now, now); } catch { /* another build has it open */ } return readFileSync(f); }
  put(name, light) { const f = join(this.dir, name), own = `${f}.${process.pid}`; writeFileSync(own, light); renameSync(own, f); }
  // What no build has asked for in so many days goes.
  tidy(days = 3) { const old = Date.now() - days * 864e5; let n = 0; for (const f of readdirSync(this.dir)) { const p = join(this.dir, f); try { if (statSync(p).mtimeMs < old) { rmSync(p); n++; } } catch { /* gone already */ } } return n; }
}
