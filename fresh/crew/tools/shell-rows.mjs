// The level lines of our side as numbers, for laying over photographs (shell-rows.py):
//
//   node fresh/crew/tools/shell-rows.mjs <lines.json>
//
// x forward of the after perpendicular, z up from the keel, every half metre. The rows are
// asked of the same functions that draw them, so what is compared is what is built.
import {writeFileSync} from 'node:fs';
import {foot, tall} from '../../ship/plating.mjs';
import {ALONG, ACROSS} from '../../ship/structure/rivets.mjs';
import {colour} from '../../ship/hull.mjs';
import {plan, deckZ} from '../../ship/plan.mjs';
import {lightOf} from '../../ship/structure/lights.mjs';

const r = v => Number.isFinite(v) ? Math.round(v * 1e4) / 1e4 : null, xs = Array.from({length: 511}, (_, i) => i / 2), line = f => xs.map(x => { try { return r(f(x)); } catch { return null; } });
const lines = {'deck B': line(x => deckZ('B', x)), 'deck C': line(x => deckZ('C', x)), 'deck D': line(x => deckZ('D', x)), paint: line(colour), 'foot Y': line(x => foot('Y', x)), 'top Y': line(x => foot('Y', x) + tall('Y', x)), 'foot X': line(x => foot('X', x)), 'foot V': line(x => foot('V', x))};
// Every field of rows along the ship: strake, number of rows, lowest edge, reach.
const rows = ALONG.map(([k, n, at, [a, b]]) => ({strake: k, n, pitch: ACROSS, x: [a, b], z: xs.map(x => x >= a && x <= b ? r(at(x)) : null)}));
const lights = plan.ports.filter(p => 'CDE'.includes(p.d)).map(p => { const l = lightOf(p); return {id: p.id, d: p.d, side: Math.sign(p.y), x: p.x, read: p.read ?? p.x, z: p.z, w: l.d ?? l.w, h: l.d ?? l.h, kind: p.kind}; });
writeFileSync(process.argv[2], JSON.stringify({xs, lines, rows, lights})); process.exit(0);
