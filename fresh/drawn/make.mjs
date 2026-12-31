// Draws one ship for the store and writes down what it was drawn from. Called by
// store.mjs, with trace.mjs listening:
//   node --import ./fresh/drawn/trace.mjs fresh/drawn/make.mjs <name> '{"only": ["hull"]}'
// Ends with 3 if a file changed meanwhile.
import {trace} from './trace.mjs';
import {changed, print} from './files.mjs';

globalThis.freshDrawing = globalThis.freshPlaced = 1;
const [name, asked] = process.argv.slice(2), how = JSON.parse(asked);
const {MATERIALS, Ship} = await import('../ship/core.mjs'),{MODULES, assemble} = await import('../ship/modules.mjs'), {loadProps} = await import('../ship/props.mjs'), {besides, keep, pack} = await import('./store.mjs');
const chosen = Object.keys(MODULES).filter(n => (!how.only || how.only.includes(n)) && !how.without?.includes(n));
for (const n of chosen) await MODULES[n]();
const HUB = 'fresh/ship/modules.mjs', PROPS = 'fresh/ship/props.mjs', TOOLS = ['fresh/ship/materials.mjs', 'fresh/ship/palette/store.mjs', PROPS, 'fresh/drawn/store.mjs', 'fresh/shots.mjs'];

// What modules let others read may be filled while they draw. It is kept too.
const ship = new Ship(); ship.props = await loadProps();
const KNOWN = new Set(['MATERIALS', 'TEXTURES', 'claimed', 'freshTrace']), loose = [...trace.files.keys()].filter(k => /^f\|fresh\/ship\/.*\.mjs$/.test(k)).map(k => k.slice(2));
const look = async () => { const out = new Map(); for (const f of loose) { let ns; try { ns = await import(new URL('../../' + f, import.meta.url).href); } catch { continue; } for (const [k, v] of Object.entries(ns)) if (!KNOWN.has(k) && typeof v !== 'function') { const s = print(v); out.set(`${f} ${k}`, [s, v, f, k]); } } return out; };
const before = await look(), result = await assemble(ship, how), after = await look(), memory = [], again = [];
// A list that was empty is put back as it is. What was there before, such as the plan,
// others hold by its parts: it must be changed again in the same way, and compared.
const empty = new Set([[], {}, new Map(), new Set()].map(print));
for (const [k, [s, v, f, n]] of after) if (before.get(k)?.[0] !== s && !memory.some(m => m[2] === v)) { if (!v || typeof v !== 'object') { console.error(`${k} is changed by drawing and cannot be put back`); process.exit(4); } if (empty.has(before.get(k)?.[0])) memory.push([f, n, v]); else again.push([f, n, s]); }

const p = ship.props, stands = [...new Set([...p.stands.keys(), ...[...p.found.values()].filter(e => !e.def).map(e => e.name).filter(n => trace.asked.has(n))])];
const used = new Set([...p.made.keys()].map(k => k.slice(5).split(/[@!]/)[0])), sheets = [...new Set([...p.made.entries()].filter(([, v]) => v.sheets?.length).map(([k]) => k.slice(5).split(/[@!]/)[0]))];
const textures = [...new Set([...p.made.values()].flatMap(v => (v.materials ?? []).map(m => MATERIALS[m].tex)))].sort();
// A sheet that could not be drawn is no fault of the files: nothing to keep.
const sick = [...p.found.values()].find(e => e.error && used.has(e.name) && /props\.py|sheet|surface/.test(e.error.message)); if (sick) { console.error(`${sick.name}: ${sick.error.message}`); process.exit(4); }
// The colours of the materials are no part of a ship, so what they are read from is left out.
const own = f => f.replace(/^fresh\/ship\/props\/|\.mjs$/g, '');
const {notes, odd, via} = trace.reach([...chosenFiles(), HUB, 'fresh/ship/core.mjs', 'fresh/drawn/make.mjs', 'fresh/drawn/trace.mjs', 'fresh/drawn/store.mjs'], {mute: new Set(TOOLS), skip: (by, to) => by === 'fresh/drawn/make.mjs' || by === 'fresh/ship/materials.mjs' || by === PROPS && /^fresh\/ship\/props\//.test(to) && !used.has(own(to)) && !stands.includes(own(to)) || to === 'fresh/shots.mjs'});
function chosenFiles() { return [...trace.edges.get(HUB) ?? []]; }
if (odd.length) { console.error(`it runs other programs: ${odd.join('; ')}`); process.exit(4); }
if (Object.keys(notes).length < 10) { console.error('hardly anything was traced'); process.exit(4); }
const m = {notes, via, plan: before.get('fresh/ship/plan.mjs plan')[0], memory: memory.map(q => `${q[0]} ${q[1]}`), again, used: {stands, sheets, textures}, props: [...used].sort(), secs: +process.uptime().toFixed(1), at: new Date().toISOString()}; m.besides = besides(await loadProps(), m.used);
const bytes = pack(ship, result, memory); if (changed(notes)) { console.error(`${changed(notes)} changed meanwhile`); process.exit(3); }
if (Object.entries(m.besides).some(([k, v]) => k.startsWith('sheet ') && v === 'old')) { console.error('a drawn sheet changed meanwhile'); process.exit(3); }
keep(name, bytes, m);
console.log(`${name}: ${Object.keys(notes).length} files, ${used.size} objects, ${(bytes.length / 1e6).toFixed(0)} MB, ${m.secs} s${memory.length ? ', with ' + memory.map(q => q[1]).join(' ') : ''}`);
