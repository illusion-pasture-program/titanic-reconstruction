// The parts record and the shapes that parts are made from.
//
// A part is the unit of everything: drawing, light, walking, flooding and
// breaking up can all read the same record. It says what it belongs to, what
// it is made of, what the evidence for it is, and how far to trust that. A
// part without a parent or evidence is refused.
import {readFileSync} from 'node:fs';
import {MATERIALS, materialIndex} from './materials.mjs';
import {takenBy} from './claims.mjs';
import {SYSTEMS, work, stretchOf} from './systems.mjs';

// How far to trust a thing, in the order of the evidence ladder: crew/README.md.
export const STATUS = ['measured', 'photograph', 'sister', 'maker', 'similar', 'film', 'inferred', 'unresolved'];
// What every part, kind and system entry must be able to say for itself.
function vouch(what, {evidence, status, ship}) {
  if (!evidence) throw Error(`${what} has no evidence`);
  if (!STATUS.includes(status)) throw Error(`${what} has no recognised status (${status})`);
  if (status === 'sister' && ship === 'Titanic') throw Error(`${what} is known from the sister ship and must say which`);
  if (status === 'similar' && /^(Titanic|Olympic)$/.test(ship ?? 'Titanic')) throw Error(`${what} is known from a similar ship and must say which`);
  if (status === 'film' && !/\b\d:[0-5]\d:[0-5]\d\b/.test(evidence)) throw Error(`${what} follows the film and must give the time as h:mm:ss`);
}

// The names of runs, as a list, or nothing.
function netOf(what, net) {
  if (net === undefined) return;
  const l = [net].flat(); if (!l.length || !l.every(n => typeof n === 'string' && /^[a-z]+\/./.test(n))) throw Error(`${what}: \`net\` takes the names of runs, such as 'steam/main-port-6'`);
  return l;
}

// `photograph` is a match, not a name dropped (#1458): it stands only on a part
// that crew/matched/list.json gives a side by side picture. Any other is `inferred`,
// and says so in `claims`.
const matches = Object.entries(JSON.parse(readFileSync(new URL('../crew/matched/list.json', import.meta.url), 'utf8'))).filter(([k]) => k !== 'read me');
export const matchOf = id => matches.find(([k]) => k.endsWith('*') ? id.startsWith(k.slice(0, -1)) : k === id)?.[1];

// --- small vector helpers -------------------------------------------------
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(...a);
export const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix = (a, b, t) => a + (b - a) * t;
export const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// How far apart loft() lays the two sides of a sheet drawn from `both`.
export const APART = .002;

// A round seat or table top is sawn from planks: its grain runs one way across it. A loft that closes on itself
// measures its sheet round the rim, and on a flat face that drew a spiral (the owner's note 71). So wherever
// such a surface of wood lies flat, and is broader than a hand, the sheet lies flat on it too, the grain
// along its greater length. crew/grain.mjs finds what still runs in a ring.
const grained = [], SOLID_WOOD = /^(store(Teak|Mahogany|Oak|OakPlain|Pine|Walnut|FineWood|Beech)|mahogany|machineryAsh)$/;
const grainOf = i => grained[i] ??= SOLID_WOOD.test(Object.values(MATERIALS)[i]?.tex ?? '');
// For each strip between two rows null, or the plank it is part of: {no, at(p)}.
function planks(rows, C) {
  let last = null, no = 0;
  return rows.slice(1).map((B, i) => {
    const A = rows[i]; let n = [0, 0, 0], all = 0;
    for (let j = 0; j < C; j++) { const k = (j + 1) % C, a = cross(sub(B[k], A[j]), sub(B[j], A[k])); n = add(n, a); all += len(a); }
    const R = len(A[0].map((v, k) => Math.max(...A.map(p => p[k]), ...B.map(p => p[k])) - Math.min(...A.map(p => p[k]), ...B.map(p => p[k]))));
    if (all < 1e-9 || len(n) / all < .9 || R < .12) return last = null;
    n = unit(n); if (last && dot(last.n, n) > .9) return last;
    const e = Math.abs(n[2]) > .7 ? unit(cross(n, [0, 1, 0])) : unit(cross([0, 0, 1], n)), f = cross(n, e), long = v => { const q = [...A, ...B].map(p => dot(p, v)); return Math.max(...q) - Math.min(...q); }, [x, y] = long(f) > 1.1 * long(e) ? [e, f] : [f, e];
    return last = {no: ++no, n, at: p => [dot(p, x), dot(p, y)]};
  });
}

// Materials that objects bring along (props.mjs) come after all others, so the
// numbers of those stay as they were.
const late = new Map();
export function addMaterial(name, m) { if (MATERIALS[name]) return; late.set(name, Object.keys(MATERIALS).length); MATERIALS[name] = m; }
const indexOf = name => late.get(name) ?? materialIndex(name);
export const lateMaterials = () => [...late.keys()];

// Rigid placement: origin, turn about Z, optional mirror in Y and scale.
export const place = (x, y, z, turn = 0, {mirror = false, tilt = 0, scale = 1} = {}) => {
  const c = Math.cos(turn), s = Math.sin(turn), m = mirror ? -1 : 1, ct = Math.cos(tilt), st = Math.sin(tilt);
  // Columns of the matrix. Tilt is about the local Y axis, before the turn.
  const X = [c * ct, s * ct, -st], Y = [-s * m, c * m, 0], Z = [c * st, s * st, ct];
  return {X: mul(X, scale), Y: mul(Y, scale), Z: mul(Z, scale), o: [x, y, z], flip: mirror};
};
// A wall that leans, and leans more at one end than at the other (the ship's side under the
// poop): `twist` is by how much Z changes for each metre along X. Level things stay level.
// Its normals are those of the slanted face, not of the frame.
// `sheer` lifts what is drawn level to a deck that is not: metres for a place x along the ship.
// Uprights stay upright; the slope, .006 at most in a room, is left out of the normals.
export const through = (m, p) => { const q = add(m.o, add(mul(m.X, p[0]), add(mul(m.Y, p[1]), mul(m.Z, p[2])))); if (m.sheer) q[2] += m.sheer(q[0]); return m.twist ? add(q, mul(m.twist, p[0] * p[2])) : q; };
const turn = (m, n) => m.twist ? unit(add(mul(cross(m.Y, m.Z), n[0]), add(mul(cross(m.Z, m.X), n[1]), mul(cross(m.X, m.Y), n[2])))) : unit(add(mul(m.X, n[0]), add(mul(m.Y, n[1]), mul(m.Z, n[2]))));

export class Ship {
  constructor() {
    this.parts = [];
    this.byId = new Map();
    this.pos = []; this.nrm = []; this.uv = []; this.vmat = []; this.vpart = []; this.vleaf = []; this.idx = [];
    this.leaves = []; this.swing = 0; this.ladders = [];
    this.lamps = [];
    this.stack = [];
    this.step = 0.3;
    this.round = null; // radius -> the fewest sides a turned thing or a tube may have
    this.current = null;
    this.material = -1;
    this.kinds = null; this.placed = []; this.ports = []; this.ghosts = [];
    // Surfaces a trade has taken over, with the lamps they had; and the systems.
    this.taken = []; this.laidOver = []; /* {id, by, lo, hi}: a sheet drawn lower because a trade lays its own surface on it; for around.mjs */ this.ties = []; this.tied = new Map(); this.by = '';
    this.part({id: 'ship', name: 'The ship', parent: null, material: 'white', evidence: 'Aligned plans', status: 'measured'});
  }

  // Declare a part, then draw it. Everything drawn inside `draw` belongs to it.
  // `net`: the runs of the ship's networks it draws (networks.mjs). Every part that
  // shows a pipe, duct, cable or drain has them; crew/tools/networks.mjs watches it.
  part({id, name, parent, material, evidence, status, ship = 'Titanic', note, region, net}, draw) {
    if (this.byId.has(id)) throw Error(`Part ${id} is declared twice`);
    net = netOf(`Part ${id}`, net);
    if (parent !== null && !this.byId.has(parent)) throw Error(`Part ${id} has no parent (${parent})`);
    vouch(`Part ${id}`, {evidence, status, ship});
    indexOf(material); // refuses an unknown material before anything is recorded
    const above = parent === null ? null : this.byId.get(parent);
    const seen = status === 'photograph' ? matchOf(id) : undefined, claims = status === 'photograph' && !seen ? status : undefined;
    if (claims) status = 'inferred';
    const p = {id, name: name ?? id, parent, material, evidence, status, ...seen && {match: seen}, ...claims && {claims}, ...net && {net}, ship, note, region: region ?? above?.region ?? 'ship', index: this.parts.length,
      from: this.idx.length, to: this.idx.length, lo: [Infinity, Infinity, Infinity], hi: [-Infinity, -Infinity, -Infinity]};
    this.parts.push(p);
    this.byId.set(id, p);
    if (draw) {
      const before = [this.current, this.material, this.step];
      this.current = p;
      this.mat(material);
      const by = id.startsWith('kind/') ? '' : takenBy(id);
      if (by) { p.by = by; this.putAway(id, by, draw); } else draw(this);
      p.to = this.idx.length;
      [this.current, this.material, this.step] = before;
    }
    return p;
  }
  // A named piece of a part, which a trade may take by `<part id>#<name>`.
  piece(name, draw) {
    const id = `${this.current.id}#${name}`, by = takenBy(id);
    if (by) this.putAway(id, by, draw); else draw(this);
    return this;
  }
  // Something a trade has taken over is still drawn, and then thrown away. So
  // the rest of the ship comes out just as before, whatever the drawing
  // remembers, and the build can say which lamps and doors went with it.
  // Parts declared inside it go too.
  putAway(id, by, draw) {
    const keep = ['pos', 'nrm', 'uv', 'vmat', 'vpart', 'vleaf', 'idx', 'leaves', 'ladders', 'lamps', 'placed', 'ports', 'parts'].map(k => [k, this[k].length]), p = this.current, lo = [...p.lo], hi = [...p.hi], n = Object.fromEntries(keep);
    draw(this);
    this.taken.push({id, by, lamps: this.lamps.slice(n.lamps), leaves: this.leaves.length - n.leaves, placed: this.placed.length - n.placed, ports: this.ports.length - n.ports, parts: this.parts.slice(n.parts).map(q => q.id), lo: p.lo, hi: p.hi});
    for (const q of this.parts.slice(n.parts)) this.byId.delete(q.id);
    for (const [k, l] of keep) this[k].length = l;
    p.lo = lo; p.hi = hi;
  }

  // `instead`: names a room draws in another of the store's woods, {mahogany: 'mahoganyDark'}.
  mat(name) { this.material = indexOf(this.instead?.[name] ?? name); return this; }
  at(m, draw) { this.stack.push(m); draw(this); this.stack.pop(); return this; }

  _thaw() {
    for (const k of ['pos', 'nrm', 'uv', 'vmat', 'vpart', 'vleaf', 'idx']) {
      if (ArrayBuffer.isView(this[k])) { const a = this[k], out = new Array(a.length); for (let i = 0; i < a.length; i++) out[i] = a[i]; this[k] = out; }
    }
  }
  vertex(p, n, uv) {
    if (ArrayBuffer.isView(this.pos)) this._thaw();
    for (let i = this.stack.length - 1; i >= 0; i--) { p = through(this.stack[i], p); n = turn(this.stack[i], n); }
    const i = this.pos.length / 3, part = this.current;
    this.pos.push(...p); this.nrm.push(...n); this.uv.push(uv[0], uv[1]);
    this.vmat.push(this.material); this.vpart.push(part.index); this.vleaf.push(this.swing);
    for (let k = 0; k < 3; k++) { part.lo[k] = Math.min(part.lo[k], p[k]); part.hi[k] = Math.max(part.hi[k], p[k]); }
    return i;
  }
  // The moving leaf of a door, from `a` to `b` on the floor. It is drawn shut;
  // the page swings it. `hung` says which edge holds the hinges: 'a', 'b',
  // 'mid' for a turning door, or nothing for a single leaf, where the page
  // picks the same edge for the drawings on both faces of the wall.
  leaf(a, b, hung, draw) {
    const world = p => { p = [p[0], p[1], p[2] ?? 0]; for (let i = this.stack.length - 1; i >= 0; i--) p = through(this.stack[i], p); return p; };
    this.leaves.push({a: world(a), b: world(b), hung: hung ?? '', part: this.current.index});
    const before = this.swing; this.swing = this.leaves.length; draw(this); this.swing = before;
    return this;
  }
  // A ladder to climb, for the walker; drawing it is another matter. `foot` and
  // `head` lie on the line of the rungs, at the floor one leaves and the floor
  // one comes to. `side` [nx, ny] points from the rungs to the climber's body,
  // `land` is where he stands after the last rung.
  ladder({id, foot, head, wide, side, land}) {
    const world = (p, m = 1) => { for (let i = this.stack.length - 1; i >= 0; i--) { const s = this.stack[i], q = through(s, p); p = m ? q : sub(q, s.o); } return p; };
    const no = why => { throw Error(`Ladder ${id} ${why}`); };
    if (!id || this.ladders.some(l => l.id === id)) no('needs an id of its own');
    if (![foot, head, ...(land ? [land] : [])].every(p => p?.length === 3 && p.every(Number.isFinite))) no('is somewhere that is not a place');
    if (Math.abs(Math.hypot(side?.[0], side?.[1]) - 1) > .01 || !(wide >= .2)) no(wide >= .2 ? 'has a side that is not one long' : 'is under .2 wide');
    const f = world(foot), h = world(head), n = world([side[0], side[1], 0], 0), run = [h[0] - f[0], h[1] - f[1]], l = Math.hypot(...run);
    if (!(h[2] > f[2])) no('has its head no higher than its foot');
    if (Math.atan2(h[2] - f[2], l) < 55 * Math.PI / 180) no('slopes under 55 degrees: that is a stair');
    if (l > .02 && (run[0] * n[0] + run[1] * n[1]) / l > .01) no('has the climber under it: side points the way it climbs');
    this.ladders.push({id, part: this.current.id, foot: f, head: h, wide, side: [n[0], n[1]], ...(land && {land: world(land)})});
  }
  tri(a, b, c) {
    if (ArrayBuffer.isView(this.idx)) this._thaw();
    const flip = this.stack.reduce((f, m) => f !== !!m.flip, false); // a frame without the flag is not mirrored (#2034)
    if (flip) this.idx.push(a, c, b); else this.idx.push(a, b, c);
  }
  // `joint` is where the wire enters the fitting, `feed` the last run of its
  // circuit, or 'flame'. Neither is asked for until `electrical` wires the ship.
  // `hand`: a visitor switches it on. It gives nothing to the light that is worked out
  // here; the page adds it while it burns. {id, name, at: its switch, lo, hi: the room it
  // lights, back: what the walls give back, as a share of its power}. trades/hold-lamps.mjs.
  lamp(p, color, power, radius = 0.05, {joint, feed, hand} = {}) {
    const world = q => { for (let i = this.stack.length - 1; i >= 0; i--) q = through(this.stack[i], q); return q; };
    this.lamps.push({p: world(p), color, power, radius, part: this.current.id, ...(joint && {joint: world(joint)}), ...(feed && {feed}), ...(hand && {hand})});
  }

  // A thing the ship has many of: chairs, doors, basins. Its shape is drawn
  // once about its own origin (x to its front, foot at z = 0) and then set
  // down with `put`. `solid` puts a plain block in its place while the light
  // is worked out, so that tables and beds shade what is near them.
  // The first to draw a kind wins, so a trade replaces one in its `before`.
  // `joints` are the points where pipes and wires meet it, about its origin.
  kind(name, {material = 'white', evidence, status = 'inferred', ship = 'Titanic', note, solid = false, label = name, joints}, draw) {
    if (this.props?.replaces(name, this)) return; // an object of props/ stands for it everywhere
    this.kinds ??= new Ship();
    if (this.kinds.byId.has('kind/' + name)) return;
    this.kinds.round = this.round;
    const p = this.kinds.part({id: 'kind/' + name, name: label, parent: 'ship', material, evidence, status, ship, note}, draw);
    p.kind = name; p.solid = solid; p.vertices = this.kinds.pos.length / 3; if (joints) p.joints = joints;
  }
  // `prop/<name>` is an object with a maker of its own, or its stand-in: then
  // `more` may say `with` (its options), `pose`, `lamp: false`, `power` and
  // `stand`. props.mjs, and crew/PROPS.md, "The bench and the list".
  // `net`: the runs whose pipes or wires it carries or meets, as for a part.
  put(name, x, y, z, turn = 0, {scale = [1, 1, 1], net, ...more} = {}) {
    net = netOf(`${name}, set down`, net);
    const prop = this.props?.of(this, name, more);
    if (prop) {
      name = prop.kind;
      if (prop.old) { const [a, b, c] = prop.old.at.map((v, i) => v * (Array.isArray(scale) ? scale[i] : scale)), q = Math.cos(turn), s = Math.sin(turn); x += a * q - b * s; y += a * s + b * q; z += c; turn += prop.old.turn; }
    }
    const k = this.kinds?.byId.get('kind/' + name);
    if (!k) throw Error(`Nothing called ${name} has been drawn`);
    let p = [x, y, z], d = [Math.cos(turn), Math.sin(turn), 0];
    for (let i = this.stack.length - 1; i >= 0; i--) { p = through(this.stack[i], p); d = sub(through(this.stack[i], d), this.stack[i].o); }
    if (typeof scale === 'number') scale = [scale, scale, scale];
    const set = {kind: name, p, turn: Math.atan2(d[1], d[0]), scale, part: this.current.index, ...net && {net}};
    this.placed.push(set); if (prop) this.props.settle(this, set, prop, more);
    return set;
  }
  // The joints of a thing set down with `put`, in the ship's own axes.
  joints(set) {
    const own = this.kinds?.byId.get('kind/' + set.kind)?.joints; if (!own) throw Error(`${set.kind} has no joints`);
    const c = Math.cos(set.turn), s = Math.sin(set.turn);
    return Object.fromEntries(Object.entries(own).map(([k, v]) => { const [x, y, z] = v.map((t, i) => t * set.scale[i]); return [k, [set.p[0] + x * c - y * s, set.p[1] + x * s + y * c, set.p[2] + z]]; }));
  }

  // One thing or run of a system. Recorded, checked, written beside the pack,
  // and never drawn by itself. crew/RULES.md, section 5.
  tie(e) {
    if (!e.id || typeof e.id !== 'string') throw Error('A system entry has no id');
    if (this.tied.has(e.id)) throw Error(`${e.id} is entered twice`);
    if (!SYSTEMS.includes(e.sys)) throw Error(`${e.id} belongs to no system (${e.sys})`);
    if (!e.what) throw Error(`${e.id} does not say what it is`);
    vouch(e.id, {ship: e.status === 'sister' ? 'Olympic' : e.ship, evidence: e.evidence, status: e.status});
    const point = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
    if (!e.at === !e.path) throw Error(`${e.id} must have either \`at\` or \`path\``);
    if (e.at ? !point(e.at) || !Object.values(e.joints ?? {}).every(point) : e.path.length < 2 || !e.path.every(point)) throw Error(`${e.id} is somewhere that is not a place`);
    const t = {by: this.by, ...e}; this.ties.push(t); this.tied.set(t.id, t);
    return t;
  }
  // Draws the stretches of a run that are in sight, from the same path that is
  // checked. Everything else of it stays unseen.
  show(id, {segments, flanges = true, holds} = {}) {
    const t = this.tied.get(id); if (!t?.path) throw Error(`No run called ${id} to show`);
    const w = work(t); if (w.bad.length) throw Error(`${id} cannot be shown: ${w.bad[0]}`);
    for (const [a, b] of w.seen) {
      const {line, sides} = stretchOf(w, a, b);
      if (w.sec.d) this.tube(line, w.sec.d / 2, segments ?? (w.sec.d < .05 ? 6 : w.sec.d < .15 ? 8 : 12), {caps: true});
      else {
        const rows = line.map((p, i) => { const d = unit(sub(line[Math.min(line.length - 1, i + 1)], line[Math.max(0, i - 1)])), s = sides[i], u = cross(d, s); return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([k, j]) => add(p, add(mul(s, k * w.sec.w / 2), mul(u, j * w.sec.h / 2)))); });
        this.loft(rows, {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
        for (const [q, k] of [[rows[0], false], [rows.at(-1), true]]) this.quad(q[0], sub(q[1], q[0]), sub(q[3], q[0]), {back: !k, step: 9});
      }
      if (flanges) for (const f of w.flanges) if (f.at >= a && f.at <= b) this.tube([sub(f.p, mul(f.dir, f.thick / 2)), add(f.p, mul(f.dir, f.thick / 2))], f.d / 2, segments ?? 12, {caps: true});
      if (holds) for (const h of w.holds) if (h.at >= a && h.at <= b) holds(this, h);
    }
  }
  // A side light in the shell lets day in from a small round opening.
  port(p, n, radius) {
    const o = p; for (let i = this.stack.length - 1; i >= 0; i--) { p = through(this.stack[i], p); n = sub(through(this.stack[i], n), this.stack[i].o); }
    void o; this.ports.push({p, n: unit(n), radius});
  }

  // A round bead of glass about `c`, radius `r`, seen from the side of `out`;
  // its string runs square to `out`, in the upright plane. Two triangles: the
  // page makes a true ball of them, as app/glass.wgsl explains. Each corner
  // holds the way from the middle as its direction, and as its place on the
  // material r and 2 + out[2], with the signs of the corner.
  bead(c, r, out = [1, 0, 0]) {
    if (Object.values(MATERIALS)[this.material].kind !== 'bead') throw Error('bead() needs a material of kind bead, such as store/glass-bead');
    out = unit(out); if (Math.hypot(out[0], out[1]) < .01) out = unit([.01, 0, out[2]]);
    const x = unit(cross([0, 0, 1], out)), y = cross(out, x);
    const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const d = add(mul(x, a * r), mul(y, b * r)); return this.vertex(add(c, d), unit(d), [a * r, b * (2 + out[2])]); });
    this.tri(v[0], v[1], v[2]); this.tri(v[0], v[2], v[3]);
  }

  // Flat rectangle from a corner and two edges. Faces along du x dv.
  // `uv` maps metres along the edges onto the material.
  quad(p, du, dv, {uv = (s, t) => [s, t], step = this.step, back = false} = {}) {
    const lu = len(du), lv = len(dv);
    if (lu < 1e-5 || lv < 1e-5) return;
    const nu = Math.max(1, Math.ceil(lu / step)), nv = Math.max(1, Math.ceil(lv / step));
    let n = unit(cross(du, dv));
    if (back) n = mul(n, -1);
    const row = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++)
      row.push(this.vertex(add(p, add(mul(du, i / nu), mul(dv, j / nv))), n, uv(lu * i / nu, lv * j / nv)));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = row[j * (nu + 1) + i], b = row[j * (nu + 1) + i + 1], c = row[(j + 1) * (nu + 1) + i + 1], d = row[(j + 1) * (nu + 1) + i];
      if (back) { this.tri(a, c, b); this.tri(a, d, c); } else { this.tri(a, b, c); this.tri(a, c, d); }
    }
  }

  // Box between two corners. A bevel gives edges a line of light.
  box(a, b, {bevel = 0, skip = '', step = this.step, grain} = {}) {
    const lo = a.map((v, i) => Math.min(v, b[i])), hi = a.map((v, i) => Math.max(v, b[i]));
    const size = sub(hi, lo), e = Math.min(bevel, ...size.map(v => v * 0.45));
    // Wood runs along the longest side unless told otherwise.
    const long = grain ?? size.indexOf(Math.max(...size));
    const face = (axis, sign) => {
      const u = (axis + 1) % 3, v = (axis + 2) % 3;
      const p = [0, 0, 0], du = [0, 0, 0], dv = [0, 0, 0];
      p[axis] = sign > 0 ? hi[axis] : lo[axis];
      p[u] = lo[u] + e; p[v] = lo[v] + e;
      du[u] = size[u] - 2 * e; dv[v] = size[v] - 2 * e;
      const map = long === u ? (s, t) => [t + p[v], s + p[u]] : (s, t) => [s + p[u], t + p[v]];
      if (sign > 0) this.quad(p, du, dv, {uv: map, step});
      else this.quad(p, dv, du, {uv: (s, t) => map(t, s), step});
    };
    const names = 'xyz';
    for (let k = 0; k < 3; k++) {
      if (!skip.includes('-' + names[k])) face(k, -1);
      if (!skip.includes('+' + names[k])) face(k, 1);
    }
    if (!e) return;
    // Rounded-looking chamfers: each edge blends between its two faces.
    for (let k = 0; k < 3; k++) {
      const u = (k + 1) % 3, v = (k + 2) % 3;
      for (const su of [-1, 1]) for (const sv of [-1, 1]) {
        const at = (w, onU) => {
          const p = [0, 0, 0];
          p[k] = w;
          p[u] = su > 0 ? hi[u] - (onU ? 0 : e) : lo[u] + (onU ? 0 : e);
          p[v] = sv > 0 ? hi[v] - (onU ? e : 0) : lo[v] + (onU ? e : 0);
          return p;
        };
        const nu = [0, 0, 0], nv = [0, 0, 0];
        nu[u] = su; nv[v] = sv;
        const w0 = lo[k] + e, w1 = hi[k] - e;
        const q = [this.vertex(at(w0, true), nu, [0, w0]), this.vertex(at(w1, true), nu, [0, w1]),
          this.vertex(at(w1, false), nv, [e, w1]), this.vertex(at(w0, false), nv, [e, w0])];
        if (su * sv > 0) { this.tri(q[0], q[2], q[1]); this.tri(q[0], q[3], q[2]); }
        else { this.tri(q[0], q[1], q[2]); this.tri(q[0], q[2], q[3]); }
      }
    }
    // Where three chamfers meet: a small triangle on every corner.
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      const sign = [sx, sy, sz], q = [0, 1, 2].map(k => {
        const p = sign.map((s, i) => (s > 0 ? hi[i] : lo[i]) - (i === k ? 0 : s * e)), n = [0, 0, 0]; n[k] = sign[k];
        return this.vertex(p, n, [k === 1 ? e : 0, p[long] + (k === 2 ? e : 0)]);
      });
      if (sx * sy * sz > 0) this.tri(q[0], q[1], q[2]); else this.tri(q[0], q[2], q[1]);
    }
  }

  // Surface through rows of points, smooth unless `crease` marks a row or
  // column where the surface turns sharply.
  loft(rows, {closeU = false, uv, flip = false, creaseRow = [], creaseCol = [], both = false, turned = false, out = 0} = {}) {
    const R = rows.length, C = rows[0].length;
    const P = (i, j) => rows[clamp(i, 0, R - 1)][closeU ? (j % C + C) % C : clamp(j, 0, C - 1)];
    const cr = new Set(creaseRow), cc = new Set(creaseCol);
    const normal = (i, j, si, sj) => {
      const i0 = si > 0 || cr.has(i) && si >= 0 ? i : i - 1, i1 = si < 0 || cr.has(i) && si <= 0 ? i : i + 1;
      const j0 = sj > 0 ? j : j - 1, j1 = sj < 0 ? j : j + 1;
      let n = cross(sub(P(i, j1), P(i, j0)), sub(P(i1, j), P(i0, j)));
      if (len(n) < 1e-12) {
        // At a pole take the normal from the neighbouring row.
        const k = i === 0 ? 1 : i === R - 1 ? R - 2 : i;
        n = cross(sub(P(k, j1), P(k, j0)), sub(P(Math.min(R - 1, k + 1), j), P(Math.max(0, k - 1), j)));
      }
      // A surface pinched to a line, as at a boat's stem, has no direction
      // of its own. It is too narrow to see, so any will do.
      n = len(n) < 1e-14 ? [0, 0, 1] : unit(n);
      return flip ? mul(n, -1) : n;
    };
    // Lengths along both directions give even material mapping.
    const along = [0], across = Array.from({length: R}, () => [0]);
    for (let i = 1; i < R; i++) along.push(along[i - 1] + len(sub(P(i, C >> 1), P(i - 1, C >> 1))));
    for (let i = 0; i < R; i++) for (let j = 1; j <= C; j++) across[i].push(across[i][j - 1] + len(sub(P(i, j), P(i, j - 1))));
    const map = uv ?? ((i, j) => [across[i][j], along[i]]);
    const N = closeU ? C : C - 1;
    const plank = closeU && (!uv || turned) && grainOf(this.material) ? planks(rows, C) : null;
    const cache = new Map();
    const v = (i, j, si, sj) => {
      const flat = plank?.[si > 0 ? i : i - 1], key = i + '/' + j + '/' + (cr.has(i) ? si : 0) + '/' + (cc.has(j) ? sj : 0) + (flat ? '/' + flat.no : '');
      if (!cache.has(key)) { const n = normal(i, j, cr.has(i) ? si : 0, cc.has(j) ? sj : 0); cache.set(key, this.vertex(out ? add(P(i, j), mul(n, out)) : P(i, j), n, flat ? flat.at(P(i, j)) : map(i, j, cr.has(i) ? si : 0))); }
      return cache.get(key);
    };
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < N; j++) {
      const a = v(i, j, 1, 1), b = v(i, j + 1, 1, -1), c = v(i + 1, j + 1, -1, -1), d = v(i + 1, j, -1, 1);
      // At a pole two corners lie in one place: that half of the square has no face, and was one in eight of a riveted fan.
      const one = (p, q) => p[0] === q[0] && p[1] === q[1] && p[2] === q[2], [A, B, G, D] = [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)];
      if (!one(A, B) && !one(B, G)) { if (flip) this.tri(a, c, b); else this.tri(a, b, c); }
      if (!one(G, D) && !one(A, D)) { if (flip) this.tri(a, d, c); else this.tri(a, c, d); }
    }
    // Its other side. In one plane the later drawn of the two wins from either side, and one saw the light of
    // the far side: the wall of a lit passage stood black (note 156), and the mouldings of a door to the open
    // deck, .02 wide, white with the sun of the deck (note 83). A narrow strip has half the distance, for it
    // lies close over others. Small things, lit alike all round, keep one plane.
    if (both) { const size = [along.at(-1), Math.max(...across.map(a => a.at(-1)))]; this.loft(rows, {closeU, uv, flip: !flip, creaseRow, creaseCol, turned, out: Math.min(...size) > .1 ? APART : Math.max(...size) > .1 ? APART / 2 : 0}); }
  }

  // Turned shape about local Z. Profile [[radius, height], ...] from the
  // bottom up with the outside on the right.
  turn(profile, segments = 16, {square = false, crease = 35} = {}) {
    const ring = square ? 4 : this.round ? Math.max(segments, this.round(Math.max(...profile.map(p => p[0])))) : segments;
    const sharp = [];
    for (let i = 1; i < profile.length - 1; i++) {
      const a = Math.atan2(profile[i][1] - profile[i - 1][1], profile[i][0] - profile[i - 1][0]);
      const b = Math.atan2(profile[i + 1][1] - profile[i][1], profile[i + 1][0] - profile[i][0]);
      if (Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) > crease * Math.PI / 180) sharp.push(i);
    }
    const rows = profile.map(([r, z]) => Array.from({length: ring}, (_, j) => {
      const t = (j + (square ? 0.5 : 0)) / ring * 2 * Math.PI, k = square ? Math.SQRT2 : 1;
      return [r * k * Math.cos(t), r * k * Math.sin(t), z];
    }));
    // Between two sharp edges the sheet lies round with one girth, as long as that
    // stretches it by no more than about a sixth. Measured on every ring by itself
    // its pattern leaned over: on the rim of a boiler by .7 m (#2051). A steep
    // cone or a flat flange would stretch too much, and keeps the old way.
    const cuts = [0, ...sharp, profile.length - 1], up = [0]; for (let i = 1; i < profile.length; i++) up.push(up[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
    const girth = r => square ? 4 * Math.SQRT2 * r * Math.SQRT2 : 2 * ring * r * Math.sin(Math.PI / ring), mean = cuts.slice(1).map((to, k) => { const r = profile.slice(cuts[k], to + 1).map(p => p[0]), lo = Math.min(...r), hi = Math.max(...r); return lo > 0 && hi / lo < 1.35 ? (lo + hi) / 2 : null; });
    const uv = (i, j, side = 0) => { let k = cuts.findLastIndex(c => c <= i); if (k > 0 && (k === cuts.length - 1 || cuts[k] === i && side < 0)) k--; return [j / ring * girth(mean[k] ?? profile[i][0]), up[i]]; };
    this.loft(rows, {closeU: true, creaseRow: sharp, creaseCol: square ? [0, 1, 2, 3, 4] : [], uv, turned: true});
  }

  tube(points, radius, segments = 8, {caps = false} = {}) {
    const rows = [];
    let side = null;
    if (this.round) segments = Math.max(segments, this.round(typeof radius === 'function' ? Math.max(...points.map((_, i) => radius(i / (points.length - 1)))) : radius));
    for (let i = 0; i < points.length; i++) {
      const t = unit(sub(points[Math.min(points.length - 1, i + 1)], points[Math.max(0, i - 1)]));
      if (!side) side = unit(cross(t, Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]));
      side = unit(sub(side, mul(t, dot(side, t))));
      const other = cross(t, side), r = typeof radius === 'function' ? radius(i / (points.length - 1)) : radius;
      rows.push(Array.from({length: segments}, (_, j) => {
        const q = j / segments * 2 * Math.PI;
        return add(points[i], add(mul(side, r * Math.cos(q)), mul(other, r * Math.sin(q))));
      }));
    }
    this.loft(rows, {closeU: true, uv: undefined});
    if (caps) for (const [k, s] of [[0, -1], [rows.length - 1, 1]]) {
      const t = unit(sub(points[k ? points.length - 1 : 1], points[k ? points.length - 2 : 0]));
      const c = this.vertex(points[k], mul(t, s), [0, 0]), ring = rows[k].map(p => this.vertex(p, mul(t, s), [0, 0]));
      ring.forEach((a, j) => s > 0 ? this.tri(c, a, ring[(j + 1) % segments]) : this.tri(c, ring[(j + 1) % segments], a));
    }
  }

  // Moulding: carry an outline [[out, up], ...] along a path, mitred at the
  // corners. `out` points to the right of travel.
  mould(outline, path, {closed = false, up = [0, 0, 1], step = this.step} = {}) {
    // A closed outline has an outside, whichever way round it was written.
    const [h, t] = [outline[0], outline.at(-1)];
    if (Math.hypot(h[0] - t[0], h[1] - t[1]) < 1e-9 && area(outline.slice(0, -1)) < 0) outline = [...outline].reverse();
    // Subdivide long runs so that the light on them varies.
    const pts = [];
    const n = path.length, runs = closed ? n : n - 1;
    for (let i = 0; i < runs; i++) {
      const a = path[i], b = path[(i + 1) % n], k = Math.max(1, Math.ceil(len(sub(b, a)) / (step * 1.6)));
      for (let j = 0; j < k; j++) pts.push({p: mix3(a, b, j / k), corner: j === 0});
    }
    if (!closed) pts.push({p: path[n - 1], corner: true});
    const N = pts.length, sides = pts.map(({p}, i) => {
      const prev = closed || i > 0 ? pts[(i - 1 + N) % N].p : null, next = closed || i < N - 1 ? pts[(i + 1) % N].p : null;
      const right = (a, b) => unit(cross(sub(b, a), up));
      const r0 = prev ? right(prev, p) : right(p, next), r1 = next ? right(p, next) : r0;
      const m = unit(add(r0, r1));
      return mul(m, 1 / Math.max(0.35, dot(m, r1)));
    });
    // Each face of the outline is its own strip, so its edges stay crisp.
    let far = [0];
    for (let i = 1; i <= N; i++) far.push(far[i - 1] + len(sub(pts[i % N].p, pts[i - 1].p)));
    // The grain runs along each piece. At a mitre the inner edge is shorter than the
    // outer, so each corner takes its own distance along the piece it ends; with that of
    // the path for both the figure leaned. A curve of small steps keeps one line across.
    const ways = Array.from({length: closed ? N : N - 1}, (_, i) => unit(sub(pts[(i + 1) % N].p, pts[i].p)));
    const turns = j => closed || j > 0 && j < N - 1 ? dot(ways[(j - 1 + N) % N], ways[j % N]) < .9 : false;
    const line = (j, i) => { const p = ways[closed ? (j - 1 + N) % N : Math.max(0, j - 1)], q = ways[closed ? j % N : Math.min(N - 2, j)]; return turns(j) ? ways[i] : unit(add(p, q)); };
    for (let k = 0; k < outline.length - 1; k++) {
      const [a, b] = [outline[k], outline[k + 1]], w = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (w < 1e-6) continue;
      const rows = pts.concat(closed ? [pts[0]] : []).map(({p}, i) => [a, b].map(([o, u]) => add(p, add(mul(sides[i % N], o), mul(up, u)))));
      // Lengths that run on smoothly share their end points, so that the light
      // on them does too. A sharp turn keeps its edge.
      const M = rows.length - 1, faces = [];
      for (let i = 0; i < M; i++) faces.push(unit(cross(sub(rows[i + 1][0], rows[i][0]), sub(rows[i][1], rows[i][0]))));
      let from = null;
      for (let i = 0; i < M; i++) {
        const end = (j, n, i) => { const d = line(j, i), at = r => far[j] + dot(sub(rows[j][r], pts[j % N].p), d); return [this.vertex(rows[j][0], n, [0, at(0)]), this.vertex(rows[j][1], n, [w, at(1)])]; };
        const on = i < M - 1 && dot(faces[i], faces[i + 1]) > .9, mean = on ? unit(add(faces[i], faces[i + 1])) : faces[i];
        from ??= end(i, faces[i], i);
        const to = end(i + 1, mean, i);
        this.tri(from[0], to[0], to[1]); this.tri(from[0], to[1], from[1]);
        from = !on ? null : turns(i + 1) ? end(i + 1, mean, i + 1) : to; // a flat face goes round the corner in one light, its grain does not
      }
    }
  }

  // Fill a flat outline of any shape. `lift` takes [u, v] into the ship.
  // `rows` adds lines of points where the light changes quickly.
  // Its holes are rectangles [u0, v0, u1, v1]. For any other outline use
  // `sheet` in sheets.mjs.
  // `cols` does the same across.
  fill(ring, lift, {holes = [], step = this.step, uv = p => p, flip = false, rows = [], cols = []} = {}) {
    for (const h of holes) if (h.length !== 4 || !h.every(Number.isFinite)) throw new Error('fill takes holes of four numbers [u0, v0, u1, v1]; for a hole of another shape use sheet() of sheets.mjs');
    const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
    const cuts = (lo, hi, extra) => {
      const base = [lo, hi, ...extra.filter(v => v > lo + 1e-6 && v < hi - 1e-6)].sort((a, b) => a - b), out = [];
      for (let i = 1; i < base.length; i++) {
        const k = Math.max(1, Math.ceil((base[i] - base[i - 1]) / step));
        for (let j = 0; j < k; j++) out.push(mix(base[i - 1], base[i], j / k));
      }
      out.push(hi);
      return out.filter((v, i) => !i || v - out[i - 1] > 1e-6);
    };
    const U = cuts(Math.min(...xs), Math.max(...xs), [...cols, ...holes.flatMap(h => [h[0], h[2]])]);
    const V = cuts(Math.min(...ys), Math.max(...ys), [...rows, ...holes.flatMap(h => [h[1], h[3]])]);
    const at = lift([xs[0], ys[0]]);
    const n0 = unit(cross(sub(lift([xs[0] + 1, ys[0]]), at), sub(lift([xs[0], ys[0] + 1]), at))), n = flip ? mul(n0, -1) : n0;
    const seen = new Map();
    const v = p => {
      const key = p[0].toFixed(4) + ',' + p[1].toFixed(4);
      if (!seen.has(key)) seen.set(key, this.vertex(lift(p), n, uv(p)));
      return seen.get(key);
    };
    for (let i = 1; i < U.length; i++) for (let j = 1; j < V.length; j++) {
      const [a, b, c, d] = [U[i - 1], V[j - 1], U[i], V[j]], mx = (a + c) / 2, my = (b + d) / 2;
      if (holes.some(h => mx > h[0] && mx < h[2] && my > h[1] && my < h[3])) continue;
      for (const poly of clipCell(ring, a, b, c, d)) for (const [p, q, r] of ears(poly)) {
        const t = [v(p), v(q), v(r)];
        if (flip) this.tri(t[0], t[2], t[1]); else this.tri(...t);
      }
    }
  }

  // Upright panel from p to q with rectangular openings, seen from the right
  // of travel, and its other face if it has a thickness.
  // Openings are {a, b, lo, hi}: metres along the run and above its foot.
  panel(p, q, z0, z1, {openings = [], thickness = 0, inside, reveal, step = this.step, uvUp = true, foot, ground = () => 0, map, rows: given, cols} = {}) {
    // `ground` lets a long wall follow the sheer of the deck it stands on.
    const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d);
    if (l < 1e-4) return;
    const e = [d[0] / l, d[1] / l], right = [e[1], -e[0]];
    const rise = z1 - z0, ring = [[0, 0], [l, 0], [l, rise], [0, rise]];
    const lift = off => ([s, t]) => [p[0] + e[0] * s + right[0] * off, p[1] + e[1] * s + right[1] * off, z0 + t + ground(s)];
    const holes = openings.map(o => [Math.max(0, o.a), Math.max(0, o.lo), Math.min(l, o.b), Math.min(rise, o.hi)]);
    const base = foot ?? 0;
    // Shade gathers under eaves and at the foot, so give it points to lie on.
    const rows = given ?? (rise > 1.8 ? [.02, .07, .131, .136, .22, .4, rise - .5, rise - .3, rise - .16, rise - .07, rise - .02] : []);
    const uv = map ?? (([s, t]) => uvUp ? [s + base, t] : [t, s + base]);
    this.fill(ring, lift(0), {holes, step, uv, rows, cols});
    if (!thickness) return;
    const mine = this.material;
    if (inside) this.mat(inside);
    this.fill(ring, lift(-thickness), {holes, step, uv, rows, flip: true});
    this.material = mine;
    if (reveal) this.mat(reveal);
    for (const [a, lo, b, hi] of holes) {
      const at = (s, t, o) => lift(o)([s, t]);
      // Grain runs with v: up the sides of the opening and along its head.
      const face = (A, B) => this.quad(A, sub(B, A), mul([right[0], right[1], 0], -thickness), {step, uv: (s, t) => [t, s]});
      if (a > 1e-4) face(at(a, lo, 0), at(a, hi, 0));
      if (b < l - 1e-4) face(at(b, hi, 0), at(b, lo, 0));
      if (hi < rise - 1e-4) face(at(a, hi, 0), at(b, hi, 0));
      if (lo > 1e-4) face(at(b, lo, 0), at(a, lo, 0));
    }
    this.material = mine;
    // Head of a free-standing panel.
    this.quad(lift(0)([0, rise]), sub(lift(0)([l, rise]), lift(0)([0, rise])), mul([right[0], right[1], 0], -thickness), {step, uv: (s, t) => [t, s]});
  }

  // Upright plating along a curve, smooth in the light. Outside on the right.
  curved(path, height, {thickness = 0, inside, below = 0, rows = 5} = {}) {
    const n = path.length, side = path.map((p, i) => {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [(b[1] - a[1]) / d, -(b[0] - a[0]) / d];
    });
    const sheet = off => Array.from({length: rows + 1}, (_, k) => path.map((p, i) => [p[0] + side[i][0] * off, p[1] + side[i][1] * off, p[2] - below + (height + below) * k / rows]));
    this.loft(sheet(0));
    const mine = this.material;
    if (inside) this.mat(inside);
    if (thickness) this.loft(sheet(-thickness), {flip: true});
    this.material = mine;
  }
}

function clipCell(ring, a, b, c, d) {
  let poly = ring;
  for (const [axis, at, keep] of [[0, a, 1], [0, c, -1], [1, b, 1], [1, d, -1]]) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], u = (p[axis] - at) * keep, v = (q[axis] - at) * keep;
      if (u >= -1e-9) out.push(p);
      if (u > 1e-9 && v < -1e-9 || u < -1e-9 && v > 1e-9) { const t = u / (u - v); out.push([mix(p[0], q[0], t), mix(p[1], q[1], t)]); }
    }
    poly = out;
    if (poly.length < 3) return [];
  }
  const clean = poly.filter((p, i) => { const q = poly[(i + 1) % poly.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-7; });
  // Where the outline turns in, clipping leaves a spike along the edge of the cell, out and back on one
  // line. Its tip gave ears() a triangle outside the outline: a ceiling lay in the trunk of hatch 4.
  for (let i = 0; i < clean.length && clean.length > 2;) {
    const n = clean.length, p = clean[(i + n - 1) % n], q = clean[i], r = clean[(i + 1) % n], u = [q[0] - p[0], q[1] - p[1]], v = [r[0] - q[0], r[1] - q[1]];
    if (Math.hypot(...u) < 1e-7 || Math.abs(u[0] * v[1] - u[1] * v[0]) < 1e-10 && u[0] * v[0] + u[1] * v[1] < 0) { clean.splice(i, 1); i = Math.max(0, i - 2); } else i++;
  }
  return clean.length < 3 || Math.abs(area(clean)) < 1e-8 ? [] : [clean];
}
export const area = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
function ears(ring) {
  const r = area(ring) < 0 ? [...ring].reverse() : [...ring], out = [];
  const z = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let guard = 0;
  while (r.length > 3 && guard++ < 400) {
    let cut = false;
    for (let i = 0; i < r.length; i++) {
      const a = r[(i + r.length - 1) % r.length], b = r[i], c = r[(i + 1) % r.length], k = z(a, b, c);
      if (k < -1e-10) continue;
      if (k > 1e-10 && r.some(p => p !== a && p !== b && p !== c && z(a, b, p) > 1e-10 && z(b, c, p) > 1e-10 && z(c, a, p) > 1e-10)) continue;
      if (k > 1e-10) out.push([a, b, c]);
      r.splice(i, 1);
      cut = true;
      break;
    }
    if (!cut) break;
  }
  if (r.length === 3 && z(...r) > 1e-10) out.push(r);
  return out;
}

export {MATERIALS};
