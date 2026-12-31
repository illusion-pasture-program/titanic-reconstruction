// What the look of the film costs on this card: the same views without and with
// it, in turns, at 1920x1080. Milliseconds of the card's own clock.
//
//   node fresh/crew/look/cost.mjs [--pack fresh] [--views boatdeck,stairs]
import {page} from './page.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const pack = arg('pack', 'fresh'), views = arg('views', 'boatdeck,stairs,saloon,passageE,boilers,engines,outside').split(',');
const b = await page('http://localhost:5229/fresh-save' /* no file: an open one could not be replaced, #1419 */, 'document.readyState === "complete"');
try {
  const o = await b.run(`import('/fresh/crew/tools/speed-measure.mjs').then(async m => { window.m = m; const o = await m.open('${pack}'); return {info: o.info, clock: o.clock}; })`);
  console.log(JSON.stringify(o));
  for (const v of views) {
    const got = {0: [], 1: []};
    for (const g of [0, 1, 0, 1]) got[g].push(await b.run(`(m.state.r.look.grade = ${g}, m.run('${v}'))`));
    const least = (g, k) => Math.min(...got[g].map(q => q[k])), p = got[1][0].passes, q = got[0][0].passes;
    console.log(v.padEnd(9), 'card', least(0, 'gpu').toFixed(2), '->', least(1, 'gpu').toFixed(2), 'more', (least(1, 'gpu') - least(0, 'gpu')).toFixed(2), '| processor', least(0, 'cpu').toFixed(2), '->', least(1, 'cpu').toFixed(2), '|', Object.keys(p).filter(k => Math.abs(p[k] - (q[k] ?? 0)) > .02).map(k => `${k} ${q[k] ?? 0} -> ${p[k]}`).join(', '));
  }
} finally { if (b.logs.length) console.log(b.logs.slice(0, 4).join('\n')); await b.close(); }
