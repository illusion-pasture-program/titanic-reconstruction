// A white card just inside every window of a deck, at noon: what daylight gives
// it, against the lamps there.
//
//   node fresh/bake/tools/cards.mjs <pack> [deck A] [x0 x1] [--exe program] [--least 1]
//
// The card stands .5 m in from the pane, at the middle of its height, and faces
// it. The baker lights a box about each card (BAKE_BOX) and nothing is written:
// it works on a copy of the pack's bake folder. "day over lamps" is what the
// eye would compare: at 1 the daylight on the card is as strong as the lamps.
// Below `--least` the window is DARK and the program ends with 1. FULL: neither
// day nor lamp, so the card is inside something, such as a wardrobe that stands
// right at the window; its light says nothing.
import {copyFileSync, mkdirSync, readFileSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {plan, deckZ} from '../../ship/plan.mjs';
import {place, watched} from '../../shots.mjs';

const root = join(import.meta.dirname, '../../..'), args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; };
const exe = opt('exe', join(root, 'fresh/bake/target/release/fresh-bake.exe')), least = +opt('least', 1), [pack, deck = 'A', x0 = -1e9, x1 = 1e9] = args;
const cards = [], seen = new Set();
for (const w of plan.houses[deck].walls) {
  const o = w.opening; if (o?.type !== 'window' || Math.abs(w.p[1] - w.q[1]) > .02 || Math.abs(w.p[1]) < 6) continue;
  const x = (w.p[0] + w.q[0]) / 2, y = w.p[1], k = Math.sign(y), key = x.toFixed(2) + y.toFixed(2); if (x < +x0 || x > +x1 || seen.has(key)) continue; seen.add(key);
  // A little to the side of the bar down its middle.
  cards.push({room: w.room, x: x + .1, y: y - k * .5, k, z: deckZ(deck, x) + (o.sill ?? .98) + (o.height ?? 1.19) / 2});
}
if (!cards.length) { console.error('No window there.'); process.exit(2); }
const dir = join(tmpdir(), `fresh-cards-${process.pid}`), from = join(root, 'public', pack, 'bake'); mkdirSync(dir);
try {
  for (const f of ['bake.txt', 'geometry.bin']) copyFileSync(join(from, f), join(dir, f));
  const env = {...process.env, BAKE_BOX: cards.map(c => [c.x - .4, c.y - .4, c.z - 1.6, c.x + .4, c.y + .4, c.z + 1.6]).flat().join(' '), BAKE_CARDS: cards.map(c => [c.x, c.y, c.z, 0, c.k, 0]).flat().join(' ')};
  const mine = () => place('bake', 4, console.log); let free = await mine(); const r = await watched(exe, [dir, '96'], {env, low: true, echo: false, again: async () => { free(); free = await mine(); }}); free();
  if (r.status !== 0) { console.error(r.out); process.exit(r.status ?? 1); }
  const got = [...r.out.matchAll(/day ([\d.]+) lamp ([\d.]+) day over lamps ([\d.]+)/g)]; let low = 0;
  cards.forEach((c, i) => { const [, day, lamp, over] = got[i], held = +day || +lamp; if (held && +over < least) low++; console.log(`${!held ? 'FULL ' : +over < least ? 'DARK ' : '     '}${c.room.padEnd(44)} x ${c.x.toFixed(1)} y ${c.y.toFixed(1)}  day ${(+day).toFixed(5)}  lamps ${(+lamp).toFixed(3)}  day over lamps ${over}`); });
  console.log(`${cards.length} windows, ${low} under ${least}`); process.exitCode = low ? 1 : 0;
} finally { rmSync(dir, {recursive: true, force: true}); }
