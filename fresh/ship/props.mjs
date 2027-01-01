// The objects of the ship, each made by one maker in one file of its own:
// props/<name>.mjs. How to write one: crew/PROPS.md, "The bench and the list".
//
// A room says g.put('prop/<name>', x, y, z, turn). The object is drawn the
// first time anybody asks for it, in a ship of its own, checked, and only then
// copied in. So one that fails harms nobody: a plain stand-in is set down in
// its place, as for one that nobody has made yet, and the build says so.
//
// A file whose name begins with _ is no object, but something several share.
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Ship, MATERIALS, addMaterial, add, mul, unit, cross} from './core.mjs';
import {TEXTURES} from './materials.mjs';
import {check} from './rules.mjs';
import {Works, WORKS, through} from './works.mjs';

const here = import.meta.dirname, TEX =join(here, '../../public/fresh/tex');
// The bench changes these before anything is built.
export const SETTINGS = {
  dir: process.env.FRESH_PROPS ?? join(here, 'props'),
  list: join(here, '../crew/props/list.json'),
  sheets: 'shared', // or 'own': the object's drawings on a sheet of its own
  mesh: false,      // true: make() also returns the triangles, for the propmaster's gate
};
// Triangles of the near and the far form, in budgets of the object.
export const FORMS = {near: 3, far: .2};
export const MOUNTS =['floor', 'table', 'wall', 'ceiling'];
const NAME = /^[a-z][a-z0-9-]*$/;
export const USUAL = JSON.stringify(SETTINGS);
const json = path => existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
export const meansNow = () => json(join(TEX, 'means.json')) ?? {};

// Why a surface cannot be used, or nothing. A picture that is there but has no
// mean colour was drawn: then the writing of means.json went wrong.
export function lacking(tex, means, dir = TEX) {
  if (TEXTURES.includes(tex) && means[tex]) return;
  if (!existsSync(join(dir, tex + '.color.png'))) return `the surface ${tex} does not exist. Has its script been run?`;
  if (!TEXTURES.includes(tex)) return `the surface ${tex} is drawn, but no palette lists it in its textures`;
  return `the surface ${tex} is drawn, but its mean colour is not in public/fresh/tex/means.json: that file was not written. Run its script again and read what it says`;
}

// Reads every object. A file that cannot be read is kept as a broken one.
export async function loadProps({dir = SETTINGS.dir, list = SETTINGS.list, only} = {}) {
  if (globalThis.freshTrace) globalThis.freshTrace.loads++;
  const found = new Map(), wanted = typeof list === 'string' ? json(list)?.objects ?? [] : list;
  // A trial of objects others are at work on: a folder whose files stand in for
  // those of the same name, for one build only. Their drawn sheets stay.
  const trial = process.env.FRESH_TRIAL, files = d => existsSync(d) ? readdirSync(d).filter(f => f.endsWith('.mjs') && !/^[_.]/.test(f)) : [], instead = trial ? files(trial) : [];
  for (const f of [...new Set([...files(dir), ...instead])].sort()) {
    const name = f.slice(0, -4); if (only && !only.includes(name)) continue;
    try {
      const def = (await import(pathToFileURL(join(instead.includes(f) ? trial : dir, f)).href)).default;
      const no = proper(def, name); if (no) throw Error(no);
      found.set(name, {name, def});
    } catch (e) { found.set(name, {name, error: e}); }
  }
  return new Props(found, new Map(wanted.map(o => [o.name, o])));
}

// The works of an object. Where its options decide how it hangs together, such as the
// angle of a crank or the hand of an engine, `works` is a function of them.
export const worksOf = (d, options) => typeof d.works === 'function' ? d.works({...d.options, ...options}) : d.works;

// What a file must say for itself. Returns what is wrong, or nothing.
export function proper(d, name) {
  if (!d || typeof d !== 'object') return 'the file must `export default {...}`';
  if (!NAME.test(name)) return 'the name may have small letters, figures and dashes only';
  if (d.name !== name) return `it calls itself ${d.name}, but the file is ${name}.mjs`;
  for (const k of ['label', 'evidence', 'status', 'mount']) if (!d[k]) return `it does not say its ${k}`;
  if (!MOUNTS.includes(d.mount)) return `mount is one of ${MOUNTS.join(', ')}, not ${d.mount}`;
  if (!(d.budget > 0)) return 'it has no budget in triangles';
  if (typeof d.draw !== 'function') return 'it has no draw(g, p)';
  const point = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
  if (d.works && d.moving) return 'it has both `works` and `moving`: parts that are linked all belong in `works`';
  if (d.works && !(worksOf(d) instanceof Works)) return '`works` must be made by works() of ship/works.mjs';
  for (const [k, m] of Object.entries(d.moving ?? {})) {
    if (!['turn', 'slide'].includes(m.how)) return `moving part ${k}: how is 'turn' or 'slide'`;
    if (!point(m.axis) || !Math.hypot(...m.axis)) return `moving part ${k} has no axis`;
    if (m.how === 'turn' && !point(m.at)) return `moving part ${k} turns, so it needs a point on its axis: at`;
    if (![m.from, m.to, m.rest].every(Number.isFinite) || m.from === m.to) return `moving part ${k} needs from, to and rest: degrees for a turn, metres for a slide`;
    if (m.rest < Math.min(m.from, m.to) || m.rest > Math.max(m.from, m.to)) return `moving part ${k} rests outside its travel`;
  }
  for (const [k, v] of Object.entries(d.joints ?? {})) if (!point(v)) return `joint ${k} is not a point`;
  for (const [k, m] of Object.entries(d.materials ?? {})) if (!m.known) return `material ${k} does not say how its colour is known`;
  for (const [k, f] of Object.entries(d.forms ?? {})) {
    if (!(k in FORMS)) return `forms are near and far, not ${k}`;
    if (!(f?.at > 0)) return `the ${k} form does not say at what distance it begins: at`;
    if (!f.with || !Object.keys(f.with).length) return `the ${k} form does not say which options it has: with`;
    for (const o of Object.keys(f.with)) if (!(o in (d.options ?? {}))) return `the ${k} form asks for an option ${o} that is not in \`options\``;
  }
  if (d.forms?.near && d.forms.far && d.forms.near.at * 1.5 > d.forms.far.at) return 'the far form must begin at least half as far again as the near one ends';
  if (d.as && typeof d.as !== 'object') return '`as` is a list of older kinds, or {kind: {at, turn}}';
}

// A turn about any axis through a point, or a slide along one.
function motion(m, k) {
  const v = m.from + (m.to - m.from) * k, a = unit(m.axis);
  if (m.how === 'slide') return {X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: mul(a, v), flip: false};
  const c = Math.cos(v * Math.PI / 180), s = Math.sin(v * Math.PI / 180), col = e => add(add(mul(e, c), mul(cross(a, e), s)), mul(a, (a[0] * e[0] + a[1] * e[1] + a[2] * e[2]) * (1 - c)));
  const [X, Y, Z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(col), p = m.at;
  return {X, Y, Z, o: p.map((q, i) => q - X[i] * p[0] - Y[i] * p[1] - Z[i] * p[2]), flip: false};
}

// The box a works needs on all its ways, so that it is not left out of a
// picture when an arm reaches farther than it did at rest.
function sweep(W, t, rec) {
  const lo = [...rec.lo], hi = [...rec.hi], box = W.names.map(() => null);
  t.vleaf.forEach((l, i) => { if (l < WORKS) return; const b = box[l - WORKS] ??= [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]; for (let k = 0; k < 3; k++) { const v = t.pos[i * 3 + k]; if (v < b[0][k]) b[0][k] = v; if (v > b[1][k]) b[1][k] = v; } });
  for (const d of Object.values(W.drives)) for (let i = 0; i <= 12; i++) {
    const pose = W.pose(W.at(d.from + (d.to - d.from) * i / 12, {drive: d.name, time: d.law ? d.secs * i / 12 : undefined}));
    W.names.forEach((n, j) => { if (box[j]) for (let c = 0; c < 8; c++) through(pose[n], [0, 1, 2].map(k => box[j][c >> k & 1][k])).forEach((v, k) => { if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }); });
  }
  return {lo: lo.map(v => +v.toFixed(3)), hi: hi.map(v => +v.toFixed(3))};
}

// Copies the drawing of one ship into the part now being drawn in another.
export function append(g, t, from = 0, to = t.idx.length) {
  const at = new Map(), leaf = new Map(), stay = [g.material, g.swing];
  for (let i = from; i < to; i++) {
    const v = t.idx[i];
    if (!at.has(v)) {
      const l = t.vleaf[v];
      if (l >= WORKS) leaf.set(l, l); else if (l && !leaf.has(l)) { const q = t.leaves[l - 1]; g.leaves.push({...q, part: g.current.index}); leaf.set(l, g.leaves.length); }
      g.material = t.vmat[v]; g.swing = l ? leaf.get(l) : 0;
      at.set(v, g.vertex(t.pos.slice(v * 3, v * 3 + 3), t.nrm.slice(v * 3, v * 3 + 3), t.uv.slice(v * 2, v * 2 + 2)));
    }
    g.idx.push(at.get(v));
  }
  [g.material, g.swing] = stay;
  return at;
}

export class Props {
  constructor(found, wanted) {
    this.found = found; this.wanted = wanted;
    this.made = new Map();    // kind name -> what came of it
    this.stands = new Map();  // name -> {why, kind, sets: []}
    this.uses = [];           // every one set down, in order
    this.alias = new Map();   // older kind -> {name, at, turn}
    this.warnings = [];
    for (const {name, def} of found.values()) for (const [k, v] of Array.isArray(def?.as) ? def.as.map(k => [k, {}]) : Object.entries(def?.as ?? {})) {
      const had = this.alias.get(k);
      if (had) this.warnings.push(`${k} is replaced by two objects, ${had.name} and ${name}. ${had.name} keeps it`); else this.alias.set(k, {name, at: v.at ?? [0, 0, 0], turn: v.turn ?? 0});
    }
  }
  // An older kind that an object replaces everywhere is not drawn any more,
  // unless the object turns out broken: then the older one must be there.
  replaces(kind, ship) { const a = this.alias.get(kind); return !!a && !this.make(ship, a.name, {}).error; }

  // What to set down when somebody asks for `name`: nothing, if it is no object.
  of(ship, name, more) {
    const old = this.alias.get(name);
    if (!old && !name.startsWith('prop/')) return null;
    const id = old ? old.name : name.slice(5), got = this.make(ship, id, more);
    if (old && got.error) return null;
    if (got.kind) return {name: id, kind: got.kind, lamps: got.lamps, holds: this.found.get(id).def.holds, old};
    return {name: id, stand: true, ...this.standIn(ship, id, got.error, more.stand)};
  }

  make(ship, name, {pose = {}, with: options = {}} = {}) {
    const e = this.found.get(name); globalThis.freshTrace?.want(name);
    if (!e) return {error: null};
    if (e.error) return {error: e.error};
    const d = e.def, say = o => Object.keys(o).sort().map(k => `${k}=${o[k]}`).join(',');
    // Of a works the pose names a drive and how far it has gone, 0 to 1.
    const movers = d.works ? worksOf(d, options).drives : d.moving;
    if (typeof pose === 'string') pose = Object.fromEntries((d.works ? ['main'] : Object.keys(d.moving ?? {})).map(k => [k, pose === 'from' ? 0 : 1]));
    const key = `prop/${name}` + (Object.keys(options).length ? '@' + say(options) : '') + (Object.keys(pose).length ? '!' + say(pose) : '');
    if (this.made.has(key)) return this.made.get(key);
    let out;
    try {
      for (const k of Object.keys(options)) if (!(k in (d.options ?? {}))) throw Error(`it has no option ${k}`);
      for (const k of Object.keys(pose)) if (!movers?.[k]) throw Error(`it has no moving part ${k}`);
      out = this.draw(ship, d, key, pose, {...d.options, ...options});
      if (d.forms) this.other(ship, d, out, name, pose, options);
    } catch (error) { out = {error}; e.error ??= error; }
    this.made.set(key, out);
    return out;
  }

  // The near and far forms: the same object drawn with other options. The page
  // picks by the size on its screen; `at` is that distance in metres on a
  // screen 1080 high with a view of 60 degrees.
  other(ship, d, out, name, pose, options) {
    const say = o => JSON.stringify(Object.entries({...d.options, ...o}).sort()), size = Math.hypot(...out.size), forms = {};
    for (const [which, f] of Object.entries(d.forms)) {
      const now = {...options, ...f.with}; if (say(now) === say(options)) continue;
      const {forms: _, ...plain} = d, most = f.budget ?? Math.round(d.budget * FORMS[which]);
      const key = `prop/${name}@${Object.keys(now).sort().map(k => `${k}=${now[k]}`).join(',')}${Object.keys(pose).length ? '!' + Object.keys(pose).sort().map(k => `${k}=${pose[k]}`).join(',') : ''}`;
      if (!this.made.has(key)) this.made.set(key, {...this.draw(ship, {...plain, budget: most}, key, pose, {...d.options, ...now}), form: which});
      forms[which] = {kind: key, px: +(size * 935.3 / (f.atFor?.(now) ?? f.at)).toFixed(1)}; // atFor: another distance for some of its options
    }
    if (Object.keys(forms).length) out.rec.forms = forms;
  }

  // Drawn by itself first. Only a sound one is copied to the kinds of the ship.
  draw(ship, d, key, pose, options) {
    const own = {}, used = new Set();
    for (const [k, m] of Object.entries(d.materials ?? {})) { own[k] = `prop/${d.name}/${k}`; addMaterial(own[k], m); }
    // A material of the store has a form for each degree of wear: store/x~3.
    const worn = n => { const w = `${n}~${d.wear}`; return n.startsWith('store/') && !n.includes('~') && w in MATERIALS ? w : n; };
    const t = new Ship(), pick = n => own[n] ?? worn(n), plain = t.mat, moving = [], sheets = new Set();
    t.mat = n => { used.add(pick(n)); return plain.call(t, pick(n)); };
    // `of`: an object whose sheet others draw from too, as all print does from the type of `paper-print`.
    const sheet = (piece, of = d.name) => { const s = sheetOf(of, piece); if (of !== d.name) { addMaterial(s.mat, s.material); return s; } addMaterial(s.mat, s.material); sheets.add(piece); return s; };
    // Parts of a works stand as at rest and carry their number, by which the page
    // moves them. Set down in a pose, they are drawn there and stay.
    const W = worksOf(d, options), still =Object.keys(pose).length > 0; let v = W?.rest;
    if (W) for (const [k, q] of Object.entries(pose)) { const D = W.drives[k]; v = W.at(D.from + (D.to - D.from) * q, {drive: k, start: v, time: D.law ? D.secs * q : undefined}); }
    let opens = null;
    const p = {
      with: options, name: d.name, wear: d.wear, sheet, works: W,
      // A door that works, which the page opens by its `main` drive for whoever
      // walks at it: the two edges of its leaf, at the foot (app/works.ts, pass).
      opens: (a, b) => { if (!W) throw Error('opens() is for a door with `works`; one without is a g.leaf'); opens = [a, b]; },
      // Draws a part that moves, where its pose has it.
      move: (name, draw) => {
        if (W) {
          const j = W.names.indexOf(name), from = t.pos.length / 3, was = t.swing; if (j < 0) throw Error(`${name} is no part of its works`);
          t.swing = still ? 0 : WORKS + j; try { t.at(W.place(v, name), draw); } finally { t.swing = was; }
          moving.push({name, points: [from, t.pos.length / 3]}); return;
        }
        const m = d.moving?.[name]; if (!m) throw Error(`moving part ${name} is not in \`moving\``);
        const from = t.pos.length / 3, k = pose[name] ?? (m.rest - m.from) / (m.to - m.from);
        t.at(motion(m, k), draw); moving.push({name, ...m, now: m.from + (m.to - m.from) * k, points: [from, t.pos.length / 3]});
      },
      // One piece of the drawn sheet on a flat face: `o` its lower left corner,
      // `du` along its foot and `dv` up. The whole piece, or a box of it in mm.
      face: (piece, o, du, dv, {box, step} = {}) => {
        const s = sheet(piece), [a, b, c, e] = box ?? [0, 0, s.w, s.h], lu = Math.hypot(...du), lv = Math.hypot(...dv), was = t.material;
        t.mat(s.mat); t.quad(o, du, dv, {...(step && {step}), uv: (x, y) => s.uv(a + (c - a) * x / lu, b + (e - b) * y / lv)}); t.material = was;
      },
    };
    t.part({id: 'kind/object', parent: 'ship', material: pick(d.material ?? 'white'), evidence: d.evidence, status: d.status, ship: d.ship ?? 'Titanic'}, g => d.draw(g, p));
    if (t.stack.length) throw Error('at() was left open');
    const tris = t.idx.length / 3; if (!tris) throw Error('it draws nothing');
    const bad = check(t).filter(f => /^kind\/object/.test(f)); if (bad.length) throw Error(bad.join('; '));
    if (t.placed.length) throw Error('an object cannot `put` another inside its drawing; name it in `holds`');
    for (const k of Object.keys(d.moving ?? {})) if (!moving.some(m => m.name === k)) throw Error(`moving part ${k} is never drawn: p.move('${k}', () => ...)`);
    for (const k of W?.names ?? []) if (!W.parts[k].hidden && !moving.some(m => m.name === k)) throw Error(`the part ${k} of its works is never drawn: p.move('${k}', () => ...)`);
    const list = Object.values(MATERIALS), means = json(join(TEX, 'means.json')) ?? {};
    for (const m of new Set(t.vmat)) { const no = lacking(list[m].tex, means); if (no) throw Error(no); }
    ship.kinds ??= new Ship();
    const {label, evidence, status, ship: whose = 'Titanic', note, joints, solid = false} = d;
    const rec = ship.kinds.part({id: 'kind/' + key, name: label, parent: 'ship', material: pick(d.material ?? 'white'), evidence, status, ship: whose, note}, g => {
      const at = append(g, t);
      // Points nobody uses are left behind, so the numbers of a moving part shift.
      if (!W) for (const m of moving) { const v = [...at].filter(([a]) => a >= m.points[0] && a < m.points[1]).map(([, b]) => b); m.points = [Math.min(...v), Math.max(...v) + 1]; }
    });
    Object.assign(rec, {kind: key, solid, vertices: ship.kinds.pos.length / 3, prop: d.name, foot: d.foot ?? [rec.lo[0], rec.lo[1], rec.hi[0], rec.hi[1]].map(v => +v.toFixed(4))});
    if (W && !still) { rec.works = W; rec.sweep = sweep(W, t, rec); if (opens) rec.opens = opens; }
    if (joints) rec.joints = joints; if (moving.length && !W) rec.moving = moving; if (d.options) rec.options = options;
    const lamps = t.lamps.map(({part, ...l}) => ({...l, ...(!l.joint && joints?.wire && {joint: joints.wire})})), mine = [...used].filter(m => m.startsWith('prop/') && !m.includes('/~'));
    if (tris > d.budget * 1.05) this.warnings.push(`${key} has ${tris} triangles and a budget of ${d.budget}`);
    if (mine.length) this.warnings.push(`${key} has materials of its own, not from the store: ${mine.map(m => m.split('/').at(-1)).join(', ')}`);
    const called = Object.keys(MATERIALS); // once: asked anew for every point, it took nine tenths of a test
    return {kind: key, lamps, tris, size: rec.hi.map((v, i) => v - rec.lo[i]), lo: rec.lo, hi: rec.hi, materials: [...new Set(t.vmat)].map(m => called[m]), sheets: [...sheets], rec, ...(SETTINGS.mesh && {mesh: {pos: t.pos, nrm: t.nrm, uv: t.uv, idx: t.idx, mat: t.vmat.map(m => called[m]), ...(W && {leaf: t.vleaf.map(l => l >= WORKS ? l - WORKS + 1 : 0)})}})};
  }

  // Something plain, of the size the list gives, or the older kind that the
  // room names. `stand` may be 'first/bed', or {kind, size, mount, lamp}.
  standIn(ship, name, error, stand) {
    const w = this.wanted.get(name) ?? {}, s = typeof stand === 'string' ? {kind: stand} : stand ?? {}, why = error ? 'broken' : 'waiting';
    const size = s.size ?? w.size ?? [.3, .3, .3], mount = s.mount ?? w.mount ?? 'floor', lamp = s.lamp ?? w.lamp;
    let kind = s.kind && ship.kinds?.byId.has('kind/' + s.kind) ? s.kind : null;
    if (s.kind && !kind) this.warnings.push(`the stand-in ${s.kind} for ${name} has not been drawn, so a block stands there`);
    if (!kind) {
      kind = `prop/${name}#${size.join('x')}${mount[0]}`;
      addMaterial('prop/stand-in', {tint: [.55, .30, .34], tex: 'plain', size: 1, rough: .8, known: 'A stand-in, not a colour of the ship'});
      ship.kind(kind, {label: `STAND-IN: ${w.label ?? name}`, material: 'prop/stand-in', evidence: error ? `The object is broken: ${error.message}` : w.evidence || 'No maker has begun it', status: 'unresolved', solid: mount === 'floor'}, g => {
        const [x, y, z] = size, lo = {floor: [-x / 2, -y / 2, 0], table: [-x / 2, -y / 2, 0], wall: [0, -y / 2, -z / 2], ceiling: [-x / 2, -y / 2, -z]}[mount];
        g.box(lo, add(lo, size), {bevel: Math.min(.004, ...size.map(v => v / 8))});
      });
    }
    const e = this.stands.get(name) ?? {why, error, sets: []}; this.stands.set(name, e);
    return {kind, lamps: lamp ? [{p: lamp.at, color: lamp.color ?? [1, .72, .42], power: lamp.power ?? 3, radius: lamp.radius ?? .04}] : [], entry: e};
  }

  // Called when one has been set down: its lamps light the room, and what it
  // carries is set down with it.
  // `night`: what is done to it that night, [{t: seconds after 23:40, drive, to}].
  settle(ship, set, got, more = {}) {
    if (more.night) set.night = [...more.night].sort((a, b) => a.t - b.t);
    this.uses.push({set, name: got.name, stand: !!got.stand, part: ship.current.id});
    got.entry?.sets.push({set, part: ship.current.id});
    const c = Math.cos(set.turn), s = Math.sin(set.turn), world = q => { const [x, y, z] = q.map((v, i) => v * set.scale[i]); return [set.p[0] + x * c - y * s, set.p[1] + x * s + y * c, set.p[2] + z]; };
    const lit = more.lamp === false ? [] : got.lamps.map(l => ({...l, p: world(l.p), ...(l.joint && {joint: world(l.joint)}), power: l.power * (more.power ?? 1), part: ship.current.id}));
    // An older room lights its lamps by itself: see finish().
    if (got.old) { if (lit.length) (this.later ??= []).push({set, lit, part: ship.current.id, lo: got.kind}); } else ship.lamps.push(...lit);
    for (const h of got.holds ?? []) {
      const deep = this.deep = (this.deep ?? 0) + 1; if (deep > 6) { this.deep = 0; throw Error(`${got.name} holds something that holds it`); }
      const stack = ship.stack; ship.stack = [];
      try { ship.put('prop/' + h.prop, ...world(h.at), set.turn + (h.turn ?? 0), {scale: set.scale, with: h.with, pose: h.pose}); } finally { ship.stack = stack; this.deep--; }
    }
  }

  // Where an object replaces an older kind, the room still calls a lamp of its
  // own beside it. That one gives way to the lamps of the object, so that the
  // room is not lit twice.
  finish(ship) {
    const there = new Set(ship.placed);
    this.uses = this.uses.filter(u => there.has(u.set));
    for (const e of this.stands.values()) e.sets = e.sets.filter(u => there.has(u.set));
    const later = (this.later ?? []).filter(l => there.has(l.set)); if (!later.length) return;
    const near = 0.25, own = new Map();
    ship.lamps.forEach((l, i) => {
      let best = null, gap = near;
      for (const a of later) if (a.part === l.part) {
        const k = ship.kinds.byId.get('kind/' + a.set.kind), c = Math.cos(a.set.turn), s = Math.sin(a.set.turn), d = l.p.map((v, j) => v - a.set.p[j]), q = [d[0] * c + d[1] * s, -d[0] * s + d[1] * c, d[2]];
        const out = Math.hypot(...q.map((v, j) => Math.max(k.lo[j] * a.set.scale[j] - v, 0, v - k.hi[j] * a.set.scale[j]))); if (out < gap) { gap = out; best = a; }
      }
      if (best) own.set(best, [...own.get(best) ?? [], i]);
    });
    const gone = new Map(); for (const a of later) (own.get(a) ?? []).forEach((i, n) => gone.set(i, n ? [] : a.lit.map(l => ({...l, ...(ship.lamps[i].feed && {feed: ship.lamps[i].feed})}))));
    ship.lamps = [...ship.lamps.flatMap((l, i) => gone.get(i) ?? [l]), ...later.filter(a => !own.has(a)).flatMap(a => a.lit)];
  }

  // What the build says, and keeps in fresh/out/props/<pack>.json.
  report() {
    const count = {}, where = {}; for (const u of this.uses) { count[u.name] = (count[u.name] ?? 0) + 1; (where[u.name] ??= new Set()).add(u.part); }
    const row = n => ({name: n, places: count[n] ?? 0, in: [...where[n] ?? []]});
    return {
      made: [...this.found.values()].filter(e => !e.error && count[e.name]).map(e => ({...row(e.name), triangles: Math.max(0, ...[...this.made].filter(([, v]) => !v.form).filter(([k]) => k === 'prop/' + e.name || k.startsWith(`prop/${e.name}@`) || k.startsWith(`prop/${e.name}!`)).map(([, v]) => v.tris ?? 0))})),
      unused: [...this.found.values()].filter(e => !e.error && !count[e.name]).map(e => e.name),
      broken: [...this.found.values()].filter(e => e.error).map(e => ({...row(e.name), error: String(e.error.stack ?? e.error).split('\n').slice(0, 4).join('\n')})),
      stands: [...this.stands].filter(([, e]) => e.sets.length).map(([n, e]) => ({...row(n), why: e.why, listed: this.wanted.has(n)})),
      warnings: this.warnings,
    };
  }
}

// --- the drawn sheets ------------------------------------------------------
// props.py draws them and says where each piece lies. For the ship they lie on
// shared sheets; on the bench each object has one of its own, so that makers
// at work beside each other never wait and never move each other's pieces.
let shared = null; const laid = new Set();
const fits = (all, name) => all?.places?.[name] && all.files?.[name]?.every(([p, t, n]) => { const s = statSync(p, {throwIfNoEntry: false}); return s && s.size === n && Math.abs(s.mtimeMs - t) < 2; });
// Where the pieces of these objects lie today; 'old' where a drawing has changed since.
export function sheetsNow(names) { const all = names.length ? json(join(TEX, 'props.json')) : null; return names.map(n => fits(all, n) ? JSON.stringify(all.places[n]) : 'old'); }
function sheetOf(name, piece) {
  const own = SETTINGS.sheets === 'own', file = own ? `prop-${name}.json` : 'props.json';
  if (!own && !laid.has(name)) {
    laid.add(name); shared ??= json(join(TEX, file));
    // Python takes a second to start, so it is asked only when a file of this drawing has changed.
    if (!fits(shared, name)) {
      const r = spawnSync('python', [join(here, '../props.py'), 'shared', name], {encoding: 'utf8', env: {...process.env, FRESH_PROPS: SETTINGS.dir}}), said = (r.stderr || r.stdout || String(r.error)).trim().split('\n');
      const mine = said.find(l => l.startsWith(`!!! ${name}: `)); if (r.status || mine) throw Error(`props.py shared: ${mine ?? said.at(-1)}`);
      shared = json(join(TEX, file));
    }
  }
  // The bench draws the sheet of its own object only; one it borrows from is drawn here, once.
  if (own && !laid.has(name) && !fits(json(join(TEX, file)), name)) spawnSync('python', [join(here, '../props.py'), 'own', name], {encoding: 'utf8', env: {...process.env, FRESH_PROPS: SETTINGS.dir}}); laid.add(name);
  const places = own ? json(join(TEX, file)) : shared, at = places?.places?.[name]?.[piece];
  if (!at) throw Error(`no piece ${piece} on its sheet. Is there a props/${name}.py that draws it?`);
  if (!TEXTURES.includes(at.sheet)) TEXTURES.push(at.sheet);
  const [u0, u1] = at.u, [v0, v1] = at.v;
  return {mat: `prop/~/${at.sheet}`, w: at.w, h: at.h, pixels: at.pixels, uv: (x, y) => [u0 + (u1 - u0) * x / at.w, v0 + (v1 - v0) * y / at.h],
    material: {tint: [1, 1, 1], tex: at.sheet, size: 1, rough: .5, bump: 1, known: 'Drawn sheet of an object: the colours are the maker’s, see crew/props'}};
}
