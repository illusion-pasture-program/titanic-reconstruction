// Every photograph beside our ship, one examiner to each, and what he finds sent
// to the team that keeps that part of her.
//
//   node fresh/crew/photos.mjs list [open|done|<team>]    the register and how far each is
//   node fresh/crew/photos.mjs start <set>                make its file; says pictures, sizes, an old camera
//   node fresh/crew/photos.mjs look <set> <eye> <target> [fov]   ours from a guessed place, for finding marks
//   node fresh/crew/photos.mjs in <set> <u,v> ...         what stands at those dots of that guess: x, y, z
//   node fresh/crew/photos.mjs fit <set>                  solve the camera from its marks
//   node fresh/crew/photos.mjs draw <set>                 ours from the photographer's place, and the pair cut in tiles
//   node fresh/crew/photos.mjs at <set> <u,v> ...         what of ours stands at those dots of the PHOTOGRAPH
//   node fresh/crew/photos.mjs lights <set>               our side lights in this view, with x and the dot each falls on
//   node fresh/crew/photos.mjs plate <set>                ours as a plate of 1912 sees it, and what has too much light or too little
//   node fresh/crew/photos.mjs check <set>              is the file whole? draws the numbered boxes
//   node fresh/crew/photos.mjs teams [team]               all findings, sorted by team and part
//   node fresh/crew/photos.mjs state <set>#<n> <fixed|refused|open> "<why, and how it was seen>" --by <who>
//
// The register is fresh/crew/photos/register.txt, a file for each set is
// fresh/crew/photos/<set>.json. Pictures go to fresh/out/photos/<set>/. The
// package is fresh-whole, the newest whole ship with full light, unless PACK says another.
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const here = import.meta.dirname, dir = join(here, 'photos'), out = join(here, '../out/photos'), PACK = process.env.PACK ?? 'fresh-whole';
const CT = '../cleanTitanic2/evidence/video-every-picture/', REF = '../titanic-references/';
export const TEAMS = {
  hull: 'shell, plates, rivets, side lights, gangway doors, anchors, name, paint', stern: 'counter, rudder, screws, bossings, poop outside',
  steel: 'beams, girders, pillars, frames, deckheads as steel', bridge: 'bridge, wheelhouse, officers’ house, front of the houses, forecastle gear',
  decks: 'open decks, houses, windows, rails, benches, deck pipes and fans', boats: 'boats, davits, falls, chocks', funnels: 'funnels, casings, their pipes and stays',
  rigging: 'masts, stays, aerial, cranes, derricks, flags', stairs: 'staircases, domes, lifts', 'rooms-public': 'first-class public rooms, baths, gymnasium',
  cabins: 'first-class cabins and private promenades', 'rooms-second': 'second-class rooms', 'rooms-lower': 'third-class and crew rooms',
  plumbing: 'pipes, basins, baths, water closets', air: 'ducts, trunks, fans indoors, grilles and air mouths, pneumatic tubes', electric: 'lamps, switches, cables, dynamos, wireless', machinery: 'boilers, engines, watertight doors', working: 'passages, galleys, stores, lifts for stores',
  look: 'light, colour, grain and sharpness of the picture itself',
};
const KINDS = ['missing', 'extra', 'place', 'size', 'shape', 'count', 'colour', 'material', 'light'], SURE = ['certain', 'likely', 'unsure'];

export function fileOf(p) {
  if (/^st\d{4}$/.test(p)) { const f = readdirSync(CT + 'sources').find(n => n.startsWith(p + '__')); return f ? CT + 'sources/' + f : `${CT}stills/${p}.png`; }
  if (/^H\d+$/.test(p)) return `${REF}harland-wolff/${p}.jpg`;
  if (/^RMG-/.test(p)) return `${REF}greenwich/${p}.jpg`;
  return p;
}
// The three lists as one. A line `# into: <set> | <pictures> | <how the print compares>`
// adds to a set; a better print goes first, for the first gets the camera.
const LISTS = ['register.txt', 'more-stills.txt', 'more-library.txt'];
export function register() {
  const lines = LISTS.flatMap(f => existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8').split(/\r?\n/).filter(Boolean).map(l => [l, f]) : []), sets = [];
  for (const [l, list] of lines) if (l[0] !== '#') {
    const [set, ship, pics, what, teams] = l.split('|').map(s => s.trim());
    sets.push({set, ship: {T: 'Titanic', O: 'Olympic', S: 'saved or raised'}[ship], pictures: pics.split(' '), prints: [], what, teams: teams.split(' '), list});
  }
  for (const [l] of lines) if (l.startsWith('# into:')) {
    const [set, all, how = ''] = l.slice(7).split('|').map(s => s.trim()), r = sets.find(q => q.set === set); if (!r) throw Error(`# into: there is no set ${set}`);
    const pics = all.split(' ').filter(p => !r.pictures.includes(p));
    if (/worse print|no better print/.test(how)) r.prints.push(...pics.map(p => ({p, how}))); // another print of what is there: nothing new in it
    else if (/better print/.test(how) && !/part only/.test(how) && r.pictures.length === 1) r.pictures.unshift(...pics); else r.pictures.push(...pics);
  }
  return sets;
}
const path = set => join(dir, set + '.json');
export const read = set => { if (!existsSync(path(set))) throw Error(`${set} is not started: node fresh/crew/photos.mjs start ${set}`); return JSON.parse(readFileSync(path(set), 'utf8')); };
const save = p => writeFileSync(path(p.set), JSON.stringify(p, null, 1) + '\n');
const py = (...a) => execFileSync('python', [join(here, 'photos.py'), ...a], {encoding: 'utf8', maxBuffer: 1e8});
const folder = set => { const d = join(out, set); mkdirSync(d, {recursive: true}); return d; };
export const view = c => ({name: 'From the photographer’s place', eye: c.eye, forward: c.forward, up: c.up, focal: c.focal, size: c.size, crop: c.crop});

// What is wrong with a set's file. Used by `check` and by the test.
export function faults(p, r = register().find(q => q.set === p.set)) {
  const f = [], [w, h] = p.dots ?? [0, 0];
  if (!r) return ['is not in the register'];
  if (!['open', 'checked', 'no camera', 'nothing to compare'].includes(p.outcome)) f.push(`outcome ${p.outcome}`);
  if (p.outcome !== 'open' && !p.summary) f.push('no summary');
  if (p.sea !== undefined && p.sea !== null && !(p.sea >= 0 && p.sea < 20)) f.push('sea is neither metres over the keel nor null (she stood dry)');
  if (['no camera', 'nothing to compare'].includes(p.outcome) && !p.why) f.push('says no camera or nothing to compare, and not why');
  if (p.outcome === 'checked') {
    if (!p.camera) f.push('checked without a camera');
    const from = p.tiles?.[0] ? 0 : 1; // tiles are numbered 1 to 9; the first five reports counted from 0
    for (let k = 0; k < 9; k++) if (!p.tiles?.[k + from]) f.push(`tile ${k + 1} has no word on what was seen`);
    for (const q of r.pictures.slice(1)) if (!p.others?.[q]) f.push(`no word on ${q}`);
  }
  (p.findings ?? []).forEach((g, i) => {
    const at = `#${g.n ?? i + 1}: `, bad = t => f.push(at + t);
    if (g.n !== i + 1) bad('number out of order');
    if (!TEAMS[g.team]) bad(`team ${g.team}`);
    if (!KINDS.includes(g.kind)) bad(`kind ${g.kind}`);
    if (!SURE.includes(g.sure)) bad(`sure ${g.sure}`);
    for (const k of ['thing', 'photo', 'ours']) if (!(g[k]?.length > 3)) bad(`no ${k}`);
    if (!(g.box?.length === 4 && g.box[2] > 0 && g.box[3] > 0 && g.box[0] >= 0 && g.box[1] >= 0 && g.box[0] + g.box[2] <= w + 1 && g.box[1] + g.box[3] <= h + 1)) bad('box is not in the photograph');
    if (g.at && !(g.at.length === 3 && g.at.every(Number.isFinite))) bad('at is not x, y, z');
    if (!g.at && !g.noPlace) bad('neither at nor noPlace (why it has none)');
    if (g.state && g.state !== 'open' && !g.said) bad(`${g.state} without a word why`);
  });
  return f;
}
export const every = () => readdirSync(dir).filter(f => f.endsWith('.json')).map(f => JSON.parse(readFileSync(join(dir, f), 'utf8')));

async function solid() {
  const {Solid} = await import('../app/solid.ts'), at = join(here, '../../public', PACK), raw = n => { const b = readFileSync(join(at, n)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  const pack = JSON.parse(readFileSync(join(at, 'ship.json'), 'utf8'));
  return {pack, s: new Solid(pack, raw('geometry.bin'), raw('kinds.bin'), raw('spots.bin'))};
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
async function name(c, dots, past = 0) {
  const {pack, s} = await solid(), f = norm(c.forward), r = norm(cross(f, c.up)), u = cross(r, f);
  for (const q of dots) {
    const [x, y] = q.split(',').map(Number), way = norm(f.map((v, i) => v * c.focal + r[i] * (x - c.size[0] / 2) - u[i] * (y - c.size[1] / 2))), skip = past / way.reduce((n, v, i) => n + v * f[i], 0), from = c.eye.map((v, i) => v + way[i] * skip), hit = s.cast(from, way, 3000);
    if (!hit) { console.log(`${q}: sky or sea`); continue; }
    const p = pack.parts[hit.part], at = from.map((v, i) => +(v + way[i] * hit.t).toFixed(3)); hit.t += skip;
    console.log(`${q}: ${at.join(', ')}  ${p.id}${hit.kind ? ` object ${hit.kind}` : ''}  "${p.name}" ${p.status}, ${hit.t.toFixed(1)} m away; one dot is ${(hit.t / c.focal).toFixed(3)} m`);
  }
}
// The page saves under flat names of its own; each picture then goes to its set's folder.
// `sea` in the file of a set: how high the water stood on her when the picture was taken, in
// metres over the keel, for a ship launched light or lying at the quay. `null`: there was no
// water at her, she stood on the slip or in dock. Left out, she floats at 10.35 as ours does.
// The page knows one level for a dry ship, so its number is changed on the way to the card.
export const LOADED = 10.35, NONE = -60;
export const levelOf = p => p.sea === undefined ? LOADED : p.sea ?? NONE;
export async function camera(level) {
  if (level === LOADED) return (await import('../shots.mjs')).shots;
  const at = join(here, '..'), told = `(() => { const q = fresh.r.device.queue, old = q.writeBuffer.bind(q); q.writeBuffer = (b, o, d, ...a) => { if (d instanceof Float32Array && Math.abs(d[111] - 129.54) < .01 && Math.abs(d[108] - ${LOADED}) < .01) d[108] = ${level}; return old(b, o, d, ...a); }; return 1; })()`;
  // After every load of the page, for it loads itself anew when its code changes.
  const own = readFileSync(join(at, 'shots.mjs'), 'utf8').replaceAll('import.meta.dirname', JSON.stringify(at.replaceAll('\\', '/'))), word = 'w.stir(); return; }', text = own.replace(word, () => `await run(${JSON.stringify(told)}); ${word}`);
  if (text === own) throw Error('shots.mjs has changed: photos.mjs no longer finds the place where the page is ready, and cannot let the sea down');
  const copy = join(out, `shots-${process.pid}.mjs`); mkdirSync(out, {recursive: true}); writeFileSync(copy, text); try { return (await import(pathToFileURL(copy).href)).shots; } finally { rmSync(copy, {force: true}); }
}
async function take(set, as, job) {
  const shots = await camera(levelOf(read(set))), flat = `photo-${set}-${as}`, r = await shots(PACK, [{...job, as: flat, graded: 0}], {seconds: 300}); // a busy computer takes minutes over the first page
  for (const e of r.errors) console.log('page:', e.split('\n')[0]);
  renameSync(join(here, '../out', flat + '.png'), join(folder(set), as + '.png'));
}

async function main([what, set, ...a]) {
  if (what === 'list') {
    const n = {};
    for (const r of register()) {
      const p = existsSync(path(r.set)) ? read(r.set) : null, how = p?.outcome ?? 'not started', left = p?.findings?.filter(f => (f.state ?? 'open') === 'open').length;
      n[how] = (n[how] ?? 0) + 1;
      if (set && !(set === 'open' ? !p || how === 'open' : set === 'done' ? p && how !== 'open' : r.teams.includes(set))) continue;
      console.log(`${r.set} | ${r.ship} | ${r.pictures.length} | ${r.what} | ${how}${p?.findings ? `, ${p.findings.length} found, ${left} open` : ''}`);
    }
    console.log(n); return;
  }
  if (what === 'teams') {
    const all = every().flatMap(p => (p.findings ?? []).map(f => ({...f, set: p.set, ship: p.ship}))).filter(f => !set || f.team === set), by = Object.groupBy(all, f => f.team);
    for (const [t, l] of Object.entries(by)) {
      console.log(`\n${t}: ${l.length} found, ${l.filter(f => (f.state ?? 'open') === 'open').length} open`);
      if (!set) continue;
      for (const [part, m] of Object.entries(Object.groupBy(l, f => f.part ?? f.thing))) { console.log(`  ${part}`); for (const f of m) console.log(`    ${f.set}#${f.n} [${f.kind}, ${f.sure}, ${f.state ?? 'open'}] ${f.thing}: hers ${f.photo}; ours ${f.ours}${f.by ? `; off by ${f.by}` : ''}${f.at ? ` (at ${f.at.join(', ')})` : ''}`); }
    }
    return;
  }
  if (what === 'pair') { // pair <set> "<title>" "<credit>" ["<known differences; …>"]: an examined photograph becomes a pair for the review tour
    const file = join(here, 'compare.json'), all = JSON.parse(readFileSync(file, 'utf8')), p = read(set), c = p.camera, [title, credit, differs = ''] = a; if (!c?.rms || !title || !credit) throw Error('pair <set with a solved camera> "<title>" "<credit>" ["<difference; difference>"]');
    const one = {id: set, title, ship: p.ship, credit, file: p.file, camera: {eye: c.eye, forward: c.forward, up: c.up, focal: c.focal, size: c.size.map(v => +v.toFixed(1)), crop: c.crop, ...(p.past && {past: p.past})}, differs: differs.split(';').map(s => s.trim()).filter(Boolean), by: `photos/${set}.json, rms ${c.rms} of ${p.dots[0]} dots`}, i = all.pairs.findIndex(q => q.id === set);
    if (i < 0) all.pairs.push(one); else all.pairs[i] = one; writeFileSync(file, JSON.stringify(all, null, 1) + '\n'); console.log(`${set}: ${i < 0 ? 'added' : 'renewed'}. Now: node fresh/crew/compare.mjs photos`); return;
  }
  if (what === 'adopt') { // the examiners' cameras into compare.json, for every pair of the same picture
    const file = join(here, 'compare.json'), all = JSON.parse(readFileSync(file, 'utf8')), last = s => s.replaceAll('\\', '/').split('/').at(-1), done = every().filter(p => p.outcome === 'checked' && p.camera?.rms != null);
    for (const q of all.pairs) {
      const p = done.find(s => last(s.file) === last(q.file)); if (!p) continue;
      const old = q.camera, [, , w, h] = old.crop, c = p.camera, k = w / p.dots[0], moved = Math.hypot(...c.eye.map((v, i) => v - old.eye[i])), turned = Math.acos(Math.min(1, norm(c.forward).reduce((s, v, i) => s + v * norm(old.forward)[i], 0))) * 180 / Math.PI;
      q.camera = {eye: c.eye, forward: c.forward, up: c.up, focal: +(c.focal * k).toFixed(2), size: c.size.map(v => +(v * k).toFixed(1)), crop: [0, 0, w, h]}; if (p.past) q.camera.past = p.past; q.by = `photos/${p.set}.json, rms ${c.rms} of ${p.dots[0]} dots`;
      console.log(`${q.id}: eye moved ${moved.toFixed(2)} m, turned ${turned.toFixed(1)} degrees, lens ${((q.camera.focal / old.focal - 1) * 100).toFixed(1)} %`);
    }
    writeFileSync(file, JSON.stringify(all, null, 1) + '\n'); return;
  }
  if (what === 'state') {
    const [s, n] = set.split('#'), k = a.indexOf('--by'), who = k < 0 ? null : a.splice(k, 2)[1], [state, said] = a, p = read(s), f = p.findings.find(q => q.n === +n);
    if (!f || !['fixed', 'refused', 'open'].includes(state) || !said || !who) throw Error('state <set>#<n> <fixed|refused|open> "<why, and how it was seen>" --by <who>');
    Object.assign(f, {state, said, who}); save(p); console.log(`${set} ${state}`); return;
  }
  const r = register().find(q => q.set === set);
  if (!r) throw Error(set ? `${set} is not in the register` : readFileSync(import.meta.filename, 'utf8').split('\nimport')[0]);
  const file = fileOf(r.pictures[0]);
  if (what === 'start') {
    const size = JSON.parse(py('sizes', ...r.pictures.map(fileOf)));
    if (!existsSync(path(set))) {
      // The camera of the same file; of another print only when it has the same shape.
      const all = JSON.parse(readFileSync(join(here, 'compare.json'), 'utf8')).pairs, dots = size[0], old = all.find(q => q.file.split('/').at(-1) === file.split('/').at(-1)) ?? all.find(q => q.id === set && Math.abs(q.camera.crop[2] / q.camera.crop[3] / (dots[0] / dots[1]) - 1) < .002);
      let camera = null; if (old) { const c = old.camera, k = dots[0] / c.crop[2]; camera = {eye: c.eye, forward: c.forward, up: c.up, focal: c.focal * k, size: c.size.map(v => v * k), crop: [0, 0, ...dots], from: `compare.json ${old.id}`}; }
      save({set, ship: r.ship, what: r.what, picture: r.pictures[0], file, dots, outcome: 'open', start: {eye: null, target: null, fov: 60}, marks: [], camera, tiles: {}, others: {}, findings: [], summary: ''});
    }
    const p = read(set); folder(set); console.log(`${path(set)}\n${r.ship}: ${r.what}. Teams most concerned: ${r.teams.join(', ')}`); r.pictures.forEach((q, i) => console.log(`  ${q} ${size[i].join(' x ')} ${fileOf(q)}`)); console.log(p.camera ? `camera: ${p.camera.from ?? 'fitted'}` : 'no camera yet'); return;
  }
  const p = read(set), d = folder(set);
  if (what === 'look') {
    const [eye, target] = a.map(s => s.split(',').map(Number)), fov = +(a[2] ?? 60), [W, H] = p.dots, k = 1400 / Math.max(W, H), w = Math.round(W * k), h = Math.round(H * k);
    const c = {eye, forward: norm(target.map((v, i) => v - eye[i])), up: [0, 0, 1], focal: h / 2 / Math.tan(fov * Math.PI / 360), size: [w, h], crop: [0, 0, w, h]};
    p.guess = c; p.start = {eye, target, fov}; save(p);
    await take(set, 'look', {view: view(c), w, h}); console.log(`${join(d, 'look.png')} ${w} x ${h}. Dots of it: node fresh/crew/photos.mjs in ${set} u,v`); return;
  }
  if (what === 'in') return name(p.guess, a);
  if (what === 'fit') { process.stdout.write(py('fit', path(set))); return; }
  if (what === 'check') { // before the camera is asked for: a set may end without one
    const f = faults(p, r); for (const t of f) console.log(`! ${t}`);
    if (p.findings.length) process.stdout.write(py('boxes', path(set), d)); console.log(f.length ? `${f.length} to mend` : `whole: ${p.findings.length} findings`); process.exitCode = f.length ? 1 : 0; return;
  }
  if (!p.camera) throw Error('no camera yet: marks, then fit');
  if (what === 'at') return name(p.camera, a, p.past);
  if (what === 'lights') { // each side light of ours that this camera could see, and where it falls in the photograph
    const {plan} = await import('../ship/plan.mjs'), c = p.camera, f = norm(c.forward), r = norm(cross(f, c.up)), u = cross(r, f), dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2], row = {};
    for (const q of plan.ports) {
      const v = [q.x, q.y, q.z].map((x, i) => x - c.eye[i]), t = dot(v, f); if (t < 1 || Math.sign(c.eye[1] - q.y) !== Math.sign(q.y || 1)) continue;
      const at = [c.size[0] / 2 + c.focal * dot(v, r) / t, c.size[1] / 2 - c.focal * dot(v, u) / t]; if (at[0] < 0 || at[1] < 0 || at[0] > p.dots[0] || at[1] > p.dots[1]) continue;
      (row[`${q.d} ${q.y > 0 ? 'port' : 'starboard'}, ${q.row}`] ??= []).push([q.x, `${q.x.toFixed(2)} @ ${at.map(Math.round).join(',')}`]);
    }
    for (const [k, l] of Object.entries(row).sort()) console.log(`${k}: ${l.length}\n  ${l.sort((x, y) => x[0] - y[0]).map(q => q[1]).join('  ')}`); return;
  }
  if (what === 'draw') {
    // Ours is always drawn fine, however small the print is.
    const [W, H] = p.dots, k = 3000 / Math.max(W, H), w = Math.round(W * k), h = Math.round(H * k);
    await take(set, 'ours', {view: {...view(p.camera), ...(p.past && {past: p.past})}, w, h, change: p.render}); process.stdout.write(py('tiles', path(set), d)); return;
  }
  if (what === 'plate') { // crew/plate.mjs, which has more to choose from
    const {plate} = await import('./plate.mjs'); process.stdout.write(await plate(p, d, {pack: PACK, sea: levelOf(p)})); return;
  }
  throw Error(`what is ${what}?`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2)).then(() => process.exit(process.exitCode ?? 0), e => { console.error(e.message); process.exit(1); });
