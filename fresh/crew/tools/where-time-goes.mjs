// Where the time of a build or a test goes:
//   node fresh/crew/tools/where-time-goes.mjs [module,module]
// Draws the ship (or the modules named) once, without writing anything, and
// says how long each module, each object and each check took.
import {Ship} from '../../ship/core.mjs';
import {assemble} from '../../ship/modules.mjs';
import {Props} from '../../ship/props.mjs';
import {check} from '../../ship/rules.mjs';

const only = process.argv[2]?.split(','), S = () => performance.now() / 1000, objects = {};
const plain = Props.prototype.draw;
let deep = 0;
Props.prototype.draw = function (ship, d, key, ...rest) { const t = S(); deep++; try { return plain.call(this, ship, d, key, ...rest); } finally { deep--; if (!deep) { const o = objects[d.name] ??= {s: 0, forms: 0}; o.s += S() - t; o.forms++; } } };
const ship = new Ship(), rows = []; let last = S(); const began = last;
await assemble(ship, {only, each: n => { const t = S(); rows.push([n, t - last]); last = t; }});
const drawn = S(); rows.push(['finish and finer', drawn - last]);
const faults = check(ship).length, checked = S();
const table = (title, list, n) => { console.log(`\n${title}`); for (const [k, v, more = ''] of list.sort((a, b) => b[1] - a[1]).slice(0, n)) console.log(`${v.toFixed(1).padStart(7)} s  ${k} ${more}`); };
table('Modules (with the objects first asked for there)', rows, 14);
table('Objects', Object.entries(objects).map(([k, o]) => [k, o.s, `${o.forms} forms`]), 20);
console.log(`\nAll objects ${Object.values(objects).reduce((n, o) => n + o.s, 0).toFixed(1)} s, drawing ${(drawn - began).toFixed(1)} s, check ${(checked - drawn).toFixed(1)} s, ${faults} faults, memory ${(process.memoryUsage().rss / 1e9).toFixed(1)} GB`);
