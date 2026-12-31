// Writes the form of the hull and every opening of its side as plain numbers, for
// the Python tools of `shell`: node fresh/crew/tools/shell-form.mjs <out.json>
import {writeFileSync} from 'node:fs';
import {plan, half, deckZ, aftEnd, foreEnd, frameX} from '../../ship/plan.mjs';
import {keelAt, topAt} from '../../ship/sheets.mjs';
import {C_LIGHTS, aWindows, B_WINDOWS, A_POSTS} from '../../ship/side.mjs';
const xs = Array.from({length: 1101}, (_, i) => -8 + i * .25), zs = Array.from({length: 281}, (_, i) => i * .1);
const r = v => Math.round(v * 1e4) / 1e4, safe = f => { try { const v = f(); return Number.isFinite(v) ? r(v) : null; } catch { return null; } };
const decks = {}; for (const d of ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat']) decks[d] = xs.map(x => safe(() => deckZ(d, x)));
const frames = {}; for (let n = 1; n <= 157; n++) for (const s of ['A', 'F']) { const v = safe(() => frameX(n + s)); if (v !== null) frames[n + s] = v; }
const out = {xs, zs, half: zs.map(z => xs.map(x => safe(() => half(x, z)) ?? 0)), keel: xs.map(x => safe(() => keelAt(x))), top: xs.map(x => safe(() => topAt(x))),
  aftEnd: zs.map(z => safe(() => aftEnd(z))), foreEnd: zs.map(z => safe(() => foreEnd(z))), decks, frames,
  C: {...C_LIGHTS, mid: undefined, midAt: xs.map(x => safe(() => C_LIGHTS.mid(x)))}, A: aWindows(), B: B_WINDOWS, posts: A_POSTS, ports: plan.ports, gangways: plan.gangways, moorings: plan.moorings, tackle: plan.groundTackle};
writeFileSync(process.argv[2], JSON.stringify(out));
console.log(out.ports.length, 'side lights');
