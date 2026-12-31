// The skeleton as lines for steel-plane.py over: red is runs/hull.json, green is what the photographs give.
//   node steel-lines.mjs <deck overhead> <out.json> x0 x1 y0 y1 [shift of the red in x] [posts: a frame that carries one] [boat|pool]
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {deckZ} from '../../ship/plan.mjs'; import {edgeHalf} from '../../ship/sheets.mjs';
const [deck, out, ...n] = process.argv.slice(2), [x0, x1, y0, y1, dx = 0, post = NaN] = n.map(Number), kind = n[6] ?? 'boat';
const F = Object.entries(JSON.parse(readFileSync(new URL('../../ship/frames.json', import.meta.url))).x).map(([name, x]) => ({name, x})).sort((a, b) => a.x - b.x);
const RED = [40, 40, 255], GREEN = [60, 220, 60], L = [], line = (p, c, t, w = 2, at = .5) => L.push({p, c, t, w, at});
const H = JSON.parse(readFileSync(new URL('../runs/hull.json', import.meta.url))).runs, inX = x => x > x0 && x < x1, deep = kind === 'boat' ? .152 : .254, u = kind === 'boat' ? 0 : -.02;
for (const r of H) {
  const p = r.path, mid = (p[0][1] + p[1][1]) / 2;
  if (r.what === 'beam' && r.id.startsWith(`steel/beam/${deck}/`) && inX(p[0][0] + dx)) {
    const a = Math.max(y0, Math.min(p[0][1], p[1][1])), b = Math.min(y1, Math.max(p[0][1], p[1][1])), z = deckZ(deck, p[0][0]) + u;
    if (b > a) { line([[p[0][0] + dx, a, z - deep], [p[0][0] + dx, b, z - deep]], RED, r.id.split('/')[3].split('-')[0], 2, .3); }
  }
  if (kind === 'pool' && r.what === 'girder' && r.id.startsWith(`steel/girder/${deck}/`) && mid > y0 && mid < y1) for (const h of [.254, .554]) line(p.filter(q => inX(q[0])).map(q => [q[0], q[1], deckZ(deck, q[0]) + u - h]), RED, h > .3 ? 'girder .30 deep, hull.json' : '');
  if (kind === 'pool' && r.what === 'pillar' && r.id.startsWith('steel/pillar/F/') && inX(p[0][0]) && p[0][1] > y0 && p[0][1] < y1) line(p, RED, 'pillar, hull.json', 2, .3);
}
if (kind === 'boat') {
  const i0 = F.findIndex(f => Math.abs(f.x - post) < .01);
  F.forEach((f, i) => { if (i0 < 0 || (i - i0) % 3 || !inX(f.x + dx)) return; const s = Math.sign(y0 + y1), y = s * (edgeHalf(f.x) - .06), z = deckZ('A', f.x) + 1.07, t = deckZ('boat', f.x) - .152, x = f.x + dx;
    line([[x, y, z], [x, y, t]], GREEN, 'post ' + f.name, 3, .35); line([0, .25, .5, .75, 1].map(k => { const a = k * Math.PI / 2; return [x, y - s * (.05 + .20 * (1 - Math.cos(a))), t - .18 * (1 - Math.sin(a))]; }), GREEN, '', 3); });
} else {
  for (const nme of ['49F', '51F', '53F', '55F', '57F']) { const x = F.find(f => f.name === nme).x; line([[x, -8.163, deckZ('F', x)], [x, -8.163, deckZ(deck, x) + u - .254 - .14]], GREEN, 'pillar ' + nme, 3, .4); }
  for (const h of [.254, .394]) line([[x0, -8.163, deckZ(deck, x0) + u - h], [x1, -8.163, deckZ(deck, x1) + u - h]], GREEN, h > .3 ? 'girder .14 deep, read' : '', 3, .7);
}
writeFileSync(out, JSON.stringify(L)); console.log(L.length, 'lines');
