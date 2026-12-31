// How wide each kind of berth is inside its boards, for the bedclothes:
//   node fresh/folk/berths.mjs [pack]      -> fresh/folk/berths.json
// survey.json has the berth's width by steps of 4 cm, a low board included. Here one berth of each kind and level
// is measured across by the centimetre: how high whatever is uppermost there stands over the mattress.
import {readFileSync, writeFileSync} from 'node:fs';
import {Ship, heights} from './places-geom.mjs';

const dir = new URL(`../../public/${process.argv[2] ?? 'fresh-v7'}/`, import.meta.url), read = n => { const b = readFileSync(new URL(n, dir)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const ship = new Ship(JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), read('geometry.bin'), read('kinds.bin'), read('spots.bin'));
export const keyOf = b => `${b.kind} ${b.wide} ${b.over.toFixed(1)}${b.two ? ' ' + b.q : ''}`;
const beds = Object.values(JSON.parse(readFileSync(new URL('../out/folk/survey.json', import.meta.url), 'utf8'))).flatMap(r => r.beds ?? []), first = new Map();
for (const b of beds) if (!first.has(keyOf(b))) first.set(keyOf(b), b);
const out = {};
for (const [key, b] of first) {
  const l = Math.hypot(b.head[0] - b.foot[0], b.head[1] - b.foot[1]), a = (b.head[0] - b.foot[0]) / l, c = (b.head[1] - b.foot[1]) / l, x = (b.head[0] + b.foot[0]) / 2, y = (b.head[1] + b.foot[1]) / 2;
  const L = ship.tris([x - 1.2, y - 1.2, b.z - .5], [x + 1.2, y + 1.2, b.z + .5]), own = n => n === b.n, side = k => {
    // At four places along him; the nearest board counts.
    let least = .6; const seen = [];
    for (const at of [-.45, -.15, .2, .5]) { let v = .1, was = null; for (; v < .6; v += .01) { const H = heights(L, x - a * at + k * c * v, y - c * at - k * a * v, own).filter(h => h > b.z - .3 && h < b.z + .45), h = H.length ? H.at(-1) - b.z : -1; if (was !== null && v > .19 && (h - was > .025 || h < -.12)) break; was = h; } seen.push(v); least = Math.min(least, v); }
    return [+(least - .01).toFixed(2), seen.map(v => v.toFixed(2)).join(' ')];
  };
  // Less than .2 is a fold of the quilt, not a board (the brass and oak beds): there the survey's width holds.
  const half = b.two ? b.wide * .27 : b.wide / 2, left = side(-1), right = side(1); out[key] = [left[0], right[0]].map(v => v < .2 ? +half.toFixed(2) : v); console.log(key.padEnd(58), left[0], right[0], ' ', left[1], '|', right[1]);
}
writeFileSync(new URL('berths.json', import.meta.url), JSON.stringify(out, null, 1));
