// The table of side lights of E, F and G for each side, from the photographs.
//
//   node fresh/crew/tools/shell-ports-table.mjs     writes crew/runs/shell-ports.json
//
// Every place below was read in strips laid flat along the row (crew/tools/shell-ports.py) or
// in the readings of the examiners (crew/runs/shell-ports-read.json), and stands in the middle
// of a frame space. `sets` are the photographs whose own reading falls on that space. What no
// photograph of its own side shows is taken over from the other side and says so.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {MIDDLES} from '../../ship/port-frames.mjs';
const here = f => new URL('../runs/' + f, import.meta.url), {read} = JSON.parse(readFileSync(here('shell-ports-read.json'), 'utf8'));
const nums = s => s.trim().split(/\s+/).map(Number), mid = x => MIDDLES.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a);

const E = nums(`7.89 9.94 11.35 12.88 14.40 15.93 17.45 18.97 20.50 22.06 23.74 25.41 27.09 28.80 30.63 32.46 34.29 35.20 37.03 37.95 39.78 40.69 42.52 43.43
  48.01 49.84 51.66 53.49 55.32 56.24 58.98 59.89 62.64 65.38 67.21 68.12 69.95 71.78 72.69 74.52 75.44 77.27 79.10 80.92 83.67 86.41 89.15 90.98 93.73 95.56 98.30 99.21 100.13 101.96 102.87 103.78
  105.61 106.53 108.36 110.19 112.01 112.93 114.76 116.59 117.50 119.33 122.07 123.90 125.73 127.56 130.30 132.13 133.96 136.70 138.53 141.28 143.10 144.93 146.76 149.50 151.33 153.16 154.99 156.82 158.65 159.56
  162.31 163.22 165.96 166.88 169.62 171.45 174.19 176.94 177.85 180.59 182.42 184.25 186.08 188.82 192.48 193.40 195.22 197.05 197.97 199.80 201.63 203.45 205.28 208.94 210.77 212.60 214.43 217.06 218.73 221.25 222.92
  224.60 225.44 227.12 228.68 229.44 230.96 232.37 233.74 235.80 237.86 239.92 241.29 243.34 244.72 245.97 247.80`);
const F = nums(`7.89 9.94 11.35 12.88 14.40 15.93 17.45 18.97 20.50 22.06 23.74 25.41 27.09 28.80 29.72 31.55 32.46 34.29 36.12 37.95 39.78 41.61 43.43 46.18 48.01 49.84 52.58 54.41 58.06 59.89 61.72 65.38 67.21 69.04 71.78 73.61 75.44 77.27 78.18 80.01
  81.84 83.67 85.50 86.41 87.33 89.15 90.98 92.81 93.73 95.56 96.47 98.30 99.21 101.04 101.96 105.61 107.44 109.27 111.10 113.84 115.67 117.50 119.33 122.07 123.90 126.64 129.39 131.22 132.13 137.62 139.45 141.28 143.10 144.93 146.76 148.59 150.42 153.16
  154.99 156.82 158.65 162.31 163.22 165.96 167.79 169.62 171.45 173.28 180.59 186.08 187.00 188.82 190.65 192.48 193.40 196.14 197.97 199.80 201.63 206.20 207.11 208.03 209.86 210.77 213.51 215.34 217.06 219.57 221.25 222.92
  224.60 226.28 227.91 229.44 230.96 232.37 233.74 235.80 237.86 239.92 241.97 244.03`);
const G = nums(`7.89 9.26 12.88 15.16 16.69 18.97 20.50 22.06 23.74 25.41 27.09 29.72 31.55 32.46 34.29 36.12 37.95 40.69 42.52 43.43
  200.71 202.54 203.45 206.20 208.03 209.86 211.68 213.51 215.34 217.89 219.57 221.25 222.92 224.60 226.28 227.91 229.44 230.96 232.37 233.74 235.80 237.86 239.92 241.97 244.03`);
// Coaling ports. Where the deck plan has its square and shell-port a spot at the same frame
// space, both agree; `plan` alone where nothing is seen. Forward of 152 the plan had them up to
// 2.7 m out: h1712 (Titanic) gives 163.7 168.6 175.4 183.0 185.0 194.5 198.6 and Olympic H1502
// 183.3 185.0 189.7 194.25 198.85. Four squares forward of 200 are not seen in h1712, but the
// F deck of Plate V has coal shoots up to 213 (board #2436), so they stay, as inferred. The
// last word on these doors is pool-corner's (board #2437): rigging plan, Plate V and H1501.
// He read them there box by box (CS), set right by the bulkheads: 20 a side and 175.108 to port
// alone (board #2441); all nine of h1712 and both of st0406 fall on them. The spots of shell-port
// at 113.8, 126.6, 129.3 and 132.0 are none of these, so they are round lights.
const PLATE_V = [106.528, 112.014, 114.757, 120.244, 128.474, 133.046, 140.361, 147.676, 151.334, 204.369, 208.941, 212.599], SEEN_DOORS = [155.906, 164.135, 168.707, 183.338, 185.166, 194.310, 198.883];
const COAL = {plan: PLATE_V, port: [...SEEN_DOORS, 175.108], sister: [189.738]};
// Starboard. E from 64 to 204 is what E deck, sheets 2 and 4, draw, and what stuart (73 to 205)
// and shell-side (99 to 177) show light for light.
const E_STAR = nums(`64.47 66.29 68.12 69.95 71.78 72.69 74.52 76.35 77.27 79.10 80.92 82.75 84.58 86.41 88.24 89.15 90.98 92.81 94.64 96.47 98.30 99.21 101.96 103.78 105.61 107.44 109.27 110.19 112.01 113.84 118.41 120.24 122.07 123.90 124.82 126.64 128.47
  130.30 132.13 133.05 134.87 136.70 138.53 140.36 141.28 143.10 144.93 146.76 148.59 149.50 151.33 153.16 154.99 156.82 157.73 159.56 161.39 163.22 165.05 166.88 168.71 170.54 172.37 173.28 175.11 176.94 178.77 180.59 181.51 183.34 185.17 187.00
  188.82 189.74 191.57 193.40 195.22 197.05 197.97 199.80 201.63 203.45 205.28 208.94 210.77 212.60 214.43 217.06 217.89 219.57 221.25`);
const F_STAR = nums('131.22 132.13 133.96 135.79 137.62 139.45 141.28 143.10 144.93 146.76 148.59 150.42 153.16 154.99 156.82 158.65 160.48 162.31 163.22 165.05 166.88 167.79 169.62 171.45 173.28 175.11 176.94 180.59 182.42 184.25 188.82 190.65 193.40 196.14 197.97 199.80 201.63 202.54');
// 178 to 190 is too faint in stuart. There to starboard lie the swimming bath and its rooms, to
// port cabins of the third class: so the lights are those of the deck plan and not port's.
const PLAN_STAR = [180.59, 182.42, 184.25, 188.82];
const COAL_STAR ={plan: [...PLATE_V, 164.135, 183.338, 185.166, 189.738, 194.310, 198.883], star: [155.906, 168.707]};
// What a strip showed me on starboard, set by set, as frame spaces.
const SEEN = {
  E: {stuart: nums('77.27 79.10 82.75 84.58 86.41 88.24 89.15 90.98 92.81 94.64 96.47 118.41 120.24 122.07 123.90 124.82 126.64 128.47 130.30 132.13 133.05 134.87 136.70 138.53 140.36 141.28 143.10 146.76 148.59 151.33 153.16 154.99 156.82 157.73 159.56 161.39 163.22 165.05 166.88 168.71 170.54 172.37 173.28 175.11 176.94 178.77 180.59 181.51 183.34 185.17 187.00 188.82 189.74 191.57 193.40 195.22 197.05 197.97 199.80 201.63 203.45 205.28 208.94 210.77 212.60 214.43 217.06 217.89 219.57 221.25 225.44 227.12 230.96 233.74 239.92 241.29'),
    'shell-side': nums('118.41 120.24 122.07 123.90 124.82 126.64 128.47 130.30 132.13 133.05 134.87 136.70 138.53 140.36 141.28 143.10 144.93 146.76 148.59 149.50 151.33 153.16 154.99 156.82 157.73 159.56 161.39 163.22 165.05 166.88 168.71 170.54 172.37 173.28 175.11')},
  F: {stuart: nums('156.82 158.65 160.48 162.31 165.05 166.88 171.45 173.28 175.11 176.94 190.65 193.40 196.14 197.97 199.80 201.63 202.54 207.11 208.03 209.86 210.77 213.51 217.06 219.57 226.28 227.91')},
  G: {stuart: nums('200.71 202.54 206.20 208.03')},
};
const STRIP = {E: {'shell-port': nums('98.30 99.21 100.13 101.96 102.87 103.78')}, F: {'shell-port': nums('81.84 83.67 85.50 86.41 87.33 89.15 90.98 92.81 93.73 95.56 96.47 98.30 99.21 101.04 101.96 105.61 107.44 109.27 111.10 113.84 115.67 117.50 119.33 122.07 123.90 126.64 129.39 131.22 132.13'), 'shell-quarter': nums('83.67 85.50 86.41 87.33 89.15 90.98 92.81 93.73 95.56 96.47 98.30')}, G: {h1712: [200.71]}};

// Readings of a set lie up to .9 off by its camera, slowly along the ship; a set reads a light
// when, after its own running median error against the table is taken out, it lies within .32.
const SETS = (side, row, list) => {
  const by = new Map(list.map(x => [x, new Set()]));
  for (const [name, r] of Object.entries(read[side][row] ?? {})) {
    if (side === 'starboard' && name === 'h1721') { // by order: its camera is up to a metre out aft
      for (const x of list.filter(x => x < 44 && x > (row === 'G' ? 14 : 9)).slice(0, r.x.length)) by.get(x).add(name); continue; }
    const near = x => list.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a); let err = r.x.map(() => 0);
    for (let t = 0; t < 6; t++) { const off = r.x.map((x, i) => x - near(x - err[i])); err = r.x.map(x => { const w = r.x.map((q, i) => [off[i], Math.exp(-(((q - x) / 12) ** 2))]), s = w.reduce((a, b) => a + b[1], 0); return w.reduce((a, b) => a + b[0] * b[1], 0) / s; }); }
    r.x.forEach((x, i) => { const n = near(x - err[i]); if (Math.abs(x - err[i] - n) < .32) by.get(n).add(name); });
  }
  for (const [name, X] of Object.entries((side === 'port' ? STRIP : SEEN)[row] ?? {})) for (const x of X) by.get(mid(x))?.add(name);
  return by;
};
const OLYMPIC = new Set(['white-bow', 'white-stern', 'shell-olympic-port']), DRAWN = 'White Star Line, E deck, sheets 2 and 4', out = {port: {}, starboard: {}};
const rows = (side, row, list, boxes = {}) => {
  const box = new Map(Object.entries(boxes).flatMap(([k, X]) => X.map(x => [mid(x), k]))), all = [...new Set([...list.map(mid), ...box.keys()])].sort((a, b) => a - b), sets = SETS(side, row, all);
  out[side][row] = all.map(x => { const s = [...sets.get(x)], own = s.some(n => !OLYMPIC.has(n)), k = box.get(x), drawn = side === 'starboard' && row === 'E' && E_STAR.some(q => Math.abs(q - x) < .05);
    const status = k ? (k === 'port' || k === 'star' ? 'photograph' : k === 'sister' ? 'sister' : 'maker') : own ? 'photograph' : drawn ? 'measured' : s.length ? 'sister' : 'inferred';
    const evidence = k === 'plan' ? 'Plate V, F deck, box CS; not seen in a photograph' : k === 'port' ? 'h1712' : k === 'sister' ? 'H1502, Olympic' : k === 'star' ? 'shell-side' : own || s.length ? undefined : drawn ? DRAWN : side === 'starboard' && row === 'F' && PLAN_STAR.some(q => Math.abs(q - x) < .05) ? 'deck plan of F; too faint in stuart' : side === 'starboard' ? 'taken over from port' : 'inferred';
    return {x: Math.round(x * 1e4) / 1e4, ...(k ? {kind: 'box'} : {}), sets: s, status, ...(evidence ? {evidence} : {})}; });
};
const outside = (L, a, b) => L.filter(x => x < a || x > b);
rows('port', 'E', E); rows('port', 'F', F, COAL); rows('port', 'G', G);
rows('starboard', 'E', [...outside(E, 63.5, 222), ...E_STAR]); rows('starboard', 'F', [...outside(F, 130, 205), ...F_STAR], COAL_STAR); rows('starboard', 'G', G);
const unseen = {
  port: {E: ['5 to 7: hidden by the counter shade in every set'], F: ['102.5 to 105: a ladder and stains in shell-port', '133 to 137: nothing seen', '175 to 180 and 182 to 185: only doors seen'], G: ['44 to 200: no row is known there']},
  starboard: {E: ['44 to 64: taken over from port', '222 to 248: stuart shows six; the rest taken over from port'], F: ['44 to 129: taken over from port', '147 to 155: hidden by the shroud of the tender in shell-side', '178 to 190: too faint in stuart'], G: ['forward of 208: taken over from port']}};
let about = 'Side lights of E, F and G of Titanic, each side from its own photographs. x is the middle of a frame space; plan.mjs reads this table in place of the rows of the deck plan. Written by crew/tools/shell-ports-table.mjs: change it there. `sets` are the sets of crew/photos that read the light; `heights` the middle of a light over the line of the row that stood in the plan, by x.';
const old = (() => { try { return JSON.parse(readFileSync(here('shell-ports.json'), 'utf8')); } catch { return {}; } })();
writeFileSync(here('shell-ports.json'), JSON.stringify({about, heights: old.heights ?? {}, unseen, rows: out}, null, 1).replace(/\{\s+"x"[^}]*\}/g, m => m.replace(/\s+/g, ' ')) + '\n');
for (const side of ['port', 'starboard']) for (const row of 'EFG') { const R = out[side][row], n = s => R.filter(q => q.status === s).length; console.log(side, row, R.length, 'photograph', n('photograph'), 'sister', n('sister'), 'drawn', n('measured'), 'inferred', n('inferred'), 'by two sets', R.filter(q => q.sets.length > 1).length, '| not read:', R.filter(q => !q.sets.length && !q.kind).map(q => q.x.toFixed(1)).join(' ')); }
for (const side of ['port', 'starboard']) for (const row of 'EFG') { const X = out[side][row].map(q => q.x); X.slice(1).forEach((x, i) => { if (x - X[i] < .5) console.log('TOO NEAR', side, row, X[i], x); }); }
