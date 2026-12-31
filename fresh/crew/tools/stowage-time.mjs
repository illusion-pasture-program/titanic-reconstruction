// What the goods cost on this card: the same view without the stacks, with them, and
// with less of them, in turns, so that what other pages do on the card falls on all alike.
// 1920x1080, milliseconds of the card's own clock, the middle of all rounds. Battens and
// marks stay in every one.
//
//   node fresh/crew/tools/stowage-time.mjs [--pack fresh-stowage] [--views a,b] [--rounds 7] [--far 7]
//
// all: as the page draws them.  room: only those of the eye's own room.
// far: the plain form from 7 m on.  both: the two together.  noise: none against none.
// The last lines say in which pass the time goes.
import {page} from '../look/page.mjs';
import {readFileSync} from 'node:fs';
import {inside, roomOf} from '../../ship/plan.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const pack = arg('pack', 'fresh-stowage'), rounds = +arg('rounds', 7), farAt = +arg('far', 7), ship = JSON.parse(readFileSync(new URL(`../../../public/${pack}/ship.json`, import.meta.url), 'utf8'));
const views = arg('views', Object.keys(ship.views).filter(v => /^(cargo|store)-/.test(v)).join(',')).split(',');
const rooms = [...new Set(ship.parts.map(p => /^stowage\/([^/]+)\//.exec(p.id)?.[1]).filter(Boolean))];
const roomAt = ([x, y, z]) => rooms.find(r => { const o = roomOf(r), f = o.floor(x); return inside(o.ring, x, y) && z > f && z < f + 6.5; }) ?? '';
const mid = l => [...l].sort((a, b) => a - b)[l.length >> 1], n2 = v => +v.toFixed(2);
const b = await page('http://localhost:5229/fresh-save' /* opens no file of the server */, 'document.readyState === "complete"');
try {
  await b.run(`import('/fresh/crew/tools/speed-measure.mjs').then(async m => { window.m = m; const o = await m.open('${pack}'), r = m.state.r, was = m.state.was.choose, K = r.pack.kinds.list, A = r.forms.at, P = r.pack.parts;
    const U = new Uint32Array(A.buffer), own = s => /^stowage\\/([^/]+)\\//.exec(P[(w => w & 0x1fff | w >>> 14 & 0xe000)(U[s.first * 20 + 7]) /* app/bits.ts */]?.id ?? '')?.[1];
    const mine = s => s.kind.startsWith('prop/stow@'), px = new Map(Object.entries(K).filter(([k, v]) => k.startsWith('prop/stow@') && v.forms?.far).map(([k, v]) => [v.forms.far, v.forms.far.px]));
    window.how = (kind, room) => {
      for (const [f, p] of px) f.px = kind === 'far' || kind === 'both' ? p * 15 / ${farAt} : p;
      r.choose = cam => { const c = was.call(r, cam), stands = c.stands.filter(s => !mine(s) || kind !== 'none' && kind !== 'noise' && (kind === 'all' || kind === 'far' || own(s) === room));
        const runs = r.forms.pick(stands.filter(mine), cam); window.seen = {stacks: runs.reduce((n, q) => n + q.count, 0), calls: runs.length, triangles: runs.reduce((n, q) => n + q.count * K[q.kind].ranges.reduce((m, g) => m + g.count / 3, 0), 0)}; return {...c, stands}; }; };
    return o.clock; })`);
  const table = {}, passes = {};
  for (const v of views) {
    const room = roomAt(ship.views[v].eye), got = {none: [], noise: [], all: [], room: [], far: [], both: []}, seen = {};
    for (let i = 0; i < rounds; i++) for (const k of Object.keys(got)) { got[k].push(await b.run(`(how('${k}', '${room}'), m.run('${v}', {frames: 24}))`)); seen[k] = await b.run('window.seen'); }
    const more = (k, q) => n2(mid(got[k].map((g, i) => g[q] - got.none[i][q])));
    table[v] = {card: n2(mid(got.all.map(q => q.gpu))), all: more('all', 'gpu'), room: more('room', 'gpu'), far: more('far', 'gpu'), both: more('both', 'gpu'), noise: more('noise', 'gpu'), 'processor all': more('all', 'cpu'), 'both ': more('both', 'cpu'), 'triangles all': seen.all.triangles, 'room ': seen.room.triangles, ' both': seen.both.triangles, 'calls all': seen.all.calls, ' room': seen.room.calls};
    passes[v] = Object.fromEntries(Object.keys(got.all[0].passes).map(p => [p, n2(mid(got.all.map((g, i) => (g.passes[p] ?? 0) - (got.none[i].passes[p] ?? 0))))]).filter(([, t]) => Math.abs(t) > .03));
  }
  console.table(table); console.table(passes);
} finally { if (b.logs.length) console.log(b.logs.slice(0, 4).join('\n')); await b.close(); }
