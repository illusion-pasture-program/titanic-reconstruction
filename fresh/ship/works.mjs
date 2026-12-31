// How moving things are linked: one part drives, all others follow.
//
//   const drive = works({driver, parts, links, ends, touch});   in a file of props/
//   export default {..., works: drive}                          instead of `moving`
//
// Everything is drawn assembled, as it stands at `rest`, in the axes of the
// object. From there each part turns about an axis, slides along one, or is
// carried between two pins; the links say what makes it do so. No part is given
// a movement of its own but the one that is driven. The page reads the same
// file, so what is checked is what moves. How to use it: crew/briefs/mechanisms.md.
//
// Lengths in metres, angles in degrees where a maker writes them, in radians
// inside. The reading of a part is 0 at rest unless it says `zero`.

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(...a), unit = a => mul(a, 1 / (len(a) || 1)), off = (a, b) => sub(a, mul(b, dot(a, b)));
const PI = Math.PI, RAD = PI / 180, TAU = 2 * PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// The number a point carries in place of a door leaf: WORKS + which part.
export const WORKS = 1 << 17;

// --- placements: columns X, Y, Z and origin o, as in core.mjs ----------------
export const STILL = {X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: false};
export const through = (m, p) => add(m.o, add(mul(m.X, p[0]), add(mul(m.Y, p[1]), mul(m.Z, p[2]))));
export const along = (m, d) => add(mul(m.X, d[0]), add(mul(m.Y, d[1]), mul(m.Z, d[2])));
export const after = (a, b) => ({X: along(a, b.X), Y: along(a, b.Y), Z: along(a, b.Z), o: through(a, b.o), flip: false});
export const undo = m => { const T = [[m.X[0], m.Y[0], m.Z[0]], [m.X[1], m.Y[1], m.Z[1]], [m.X[2], m.Y[2], m.Z[2]]], r = {X: T[0], Y: T[1], Z: T[2], o: [0, 0, 0], flip: false}; r.o = mul(along(r, m.o), -1); return r; }; // of a turn and a shift
const spin = (a, at, v) => { const c = Math.cos(v), s = Math.sin(v), col = e => add(add(mul(e, c), mul(cross(a, e), s)), mul(a, dot(a, e) * (1 - c))), m = {X: col([1, 0, 0]), Y: col([0, 1, 0]), Z: col([0, 0, 1]), o: [0, 0, 0], flip: false}; m.o = sub(at, along(m, at)); return m; };
const shift = d => ({...STILL, o: d});

// --- teeth -------------------------------------------------------------------
// The basic rack of a set of wheels: half the width of its gap at height x over
// the pitch line, in modules. Every wheel is what this rack would cut, so all
// wheels of a set run together, undercut where few teeth ask for it.
//   involute  straight flanks, `angle` 14.5 (usual about 1910) or 20
//   cycloid   the old form of cast wheels; the describing circle is half the
//             pitch circle of a wheel of 12, whose own flanks come out radial
export const ADDENDUM = 1, DEDENDUM = 1.157; // Brown & Sharpe, in modules
function rackGap(form, angle) {
  if (form === 'cycloid') {
    const r = 3, y = h => { let a = 0, b = PI; for (let i = 0; i < 40; i++) { const t = (a + b) / 2; if (r * (1 - Math.cos(t)) < h) a = t; else b = t; } return r * (a - Math.sin(a)); };
    return x => PI / 4 - Math.sign(x) * y(Math.abs(x));
  }
  const k = Math.tan(angle * RAD); return x => PI / 4 - x * k;
}
// Half a tooth, as an angle about the middle, at radius r (in modules).
function halfTooth(z, r, gap, reach = ADDENDUM) {
  const R = z / 2, most = Math.acos(clamp((R - reach) / r, -1, 1)); let best = Infinity;
  const at = u => (gap(r * Math.cos(u) - R) - r * Math.sin(u) + R * u) / R;
  let from = -most, to = most; for (let pass = 0; pass < 3; pass++) { const n = 60; let k = 0; for (let i = 0; i <= n; i++) { const v = at(from + (to - from) * i / n); if (v < best || !i && !pass) { best = v; k = i; } } const w = (to - from) / n, c = from + w * k; from = Math.max(-most, c - w); to = Math.min(most, c + w); }
  return best;
}
const cache = new Map();
// The right half of one tooth from root to tip: [radius, half angle], metres.
export function flank(z, {module: m, form = 'involute', angle = 14.5, play = .04, inside = false}, n = 5) {
  const key = [z, m, form, angle, play, inside, n].join(); if (cache.has(key)) return cache.get(key);
  const gap = rackGap(form, angle), R = z / 2, lo = R - (inside ? .75 * ADDENDUM : DEDENDUM) /* the tips of a ring are cut back, or they foul the roots of its pinion */, hi = R + (inside ? DEDENDUM : ADDENDUM), slack = play / 4, out = [];
  // Of a ring wheel this is the gap: the tooth of a wheel of as many teeth, and
  // its play is taken off the metal, so added here.
  for (let i = 0; i < n; i++) { const t = i / (n - 1), r = lo + (hi - lo) * (t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2) * (n > 3 ? 1 : 1); out.push([r * m, Math.max(.02 / z, halfTooth(z, r, gap, inside ? DEDENDUM : ADDENDUM) + (inside ? slack : -slack) / r)]); }
  cache.set(key, out); return out;
}
// The same for a rack: [height over the pitch line, half width], root to tip.
export function rackFlank({module: m, form = 'involute', angle = 14.5, play = .04}, n = 5) {
  const gap = rackGap(form, angle), straight = form !== 'cycloid', k = straight ? 2 : n;
  return Array.from({length: k}, (_, i) => { const x = -DEDENDUM + (ADDENDUM + DEDENDUM) * i / (k - 1); return [x * m, (gap(x) - play / 4) * m]; });
}

// --- the machine ---------------------------------------------------------------
const TOOTHED = ['gear', 'rack', 'worm'], KINDS = [...TOOTHED, 'screw', 'rope', 'rod', 'lever', 'cam', 'float', 'clutch', 'belt'];
const UNITS = {turns: TAU, degrees: RAD, metres: 1};
const point = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);

export function works(spec) {
  const w = new Works(spec); return w;
}

export class Works {
  constructor(spec) {
    this.spec = spec; const no = t => { throw Error('works: ' + t); };
    const {parts, links = [], driver, drives} = spec;
    if (!parts || !Object.keys(parts).length) no('it has no parts');
    if (!driver) no('nothing drives it: `driver`');
    this.names = Object.keys(parts); this.parts = {};
    for (const [k, p] of Object.entries(parts)) {
      if (k === 'frame') no('`frame` is what stands still, not a part');
      const how = ['turn', 'slide', 'stretch', 'rod', 'hang'].filter(h => p[h]); if (how.length !== 1) no(`${k} must either turn, slide, stretch, hang or be a rod`);
      const h = how[0]; if (h !== 'rod' && (!point(p[h]) || !len(p[h]))) no(`${k} has no axis`);
      if (h !== 'slide' && h !== 'rod' && h !== 'hang' && !point(p.at)) no(`${k} needs a point on its axis: at`);
      // A plate held by three stiff rods, free to go anywhere across its axis: the link of
      // Stephenson's gear. by: [[the part at the other end of the rod, its pin, the pin on the plate], x 3].
      if (h === 'hang' && !(p.by?.length === 3 && p.by.every(e => e.length === 3 && point(e[1]) && point(e[2])))) no(`${k} hangs on three rods: by: [[part, its pin, the pin on ${k}], ...], the pins as at rest`);
      if (h === 'hang' && p.on) no(`${k} hangs on its rods, so it rides on nothing`);
      if (h === 'stretch' && !(p.length > 0)) no(`${k} stretches, so it needs its length at rest`);
      if (h === 'rod' && !(p.rod.length === 2 && p.rod.every(e => e.length === 2 && point(e[1])))) no(`${k} is a rod: [[part, pin], [part, pin]], the pins as at rest`);
      if (p.on && p.on !== 'frame' && !parts[p.on]) no(`${k} rides on ${p.on}, which is no part`);
      this.parts[k] = {name: k, how: h, axis: h === 'rod' ? null : unit(p[h]), at: p.at ?? [0, 0, 0], on: p.on === 'frame' ? null : p.on ?? null, length: p.length, pins: p.rod, by: h === 'hang' ? p.by.map(([o, a, b]) => ({o, a, b, long: len(sub(a, b))})) : undefined, zero: p.zero ?? 0, limits: p.limits, unit: h === 'turn' ? RAD : 1, hidden: !!p.hidden};
    }
    for (const p of Object.values(this.parts)) { const seen = new Set(); for (let q = p; q; q = this.parts[q.on]) { if (seen.has(q)) no(`${p.name} rides on itself`); seen.add(q); } if (p.how === 'rod') for (const [e] of p.pins) if (e !== 'frame' && !parts[e]) no(`${p.name} joins ${e}, which is no part`); if (p.how === 'hang') for (const {o} of p.by) if (o !== 'frame' && (!parts[o] || parts[o].rod || parts[o].hang)) no(`${p.name} hangs on ${o}, which is no part that turns or slides`); }
    this.links = links.map((l, i) => this.link(l, i, no));
    for (const l of this.links) if (l.like) { const o = this.links.find(q => q.name === l.like); if (!o) no(`${l.name} is like ${l.like}, which is no link`); }
    this.drives = {}; for (const [k, d] of Object.entries({main: driver, ...drives})) this.drives[k] = this.drive(k, d, no);
    this.phases(no);
    this.rest = Object.fromEntries(this.names.map(n => [n, 0]));
    // How far a part that a drive `reads` goes for each unit of the drive.
    for (const d of Object.values(this.drives)) if (d.reads) {
      const start = this.begin(d.name), [a, b, c] = [0, 1, 2].map(i => this.at(d.rest + i, {drive: d.name, start})[d.reads]);
      if (Math.abs(b - a) < 1e-12 || Math.abs(c - b - (b - a)) > 1e-9) no(`drive ${d.name} reads ${d.reads}, which does not go evenly with it`);
      d.zero = start[d.reads]; d.k = b - a;
    }
  }
  toJSON() { return this.spec; }

  // What each link needs, worked out once from where the parts stand at rest.
  link(l, i, no) {
    const kind = KINDS.find(k => l[k]); if (!kind) no(`link ${i + 1} is of no known kind: ${KINDS.join(', ')}`);
    const [a, b] = l[kind], name = l.name ?? `${kind} ${a}-${b}`;
    // A pair that is thrown in and out says `when`: the readings of the parts
    // that bring it into gear. Its sizes hold there, not at rest.
    const w = {}; for (const n of this.names) w[n] = 0; for (const [n, r] of Object.entries(l.when ?? {})) { const p = this.parts[n] ?? no(`${name}: ${n} is no part`); w[n] = (r - p.zero) * p.unit; }
    const at = n => n === 'frame' || !l.when ? STILL : this.place(w, n), of = n => { if (n === 'frame') return null; const p = this.parts[n] ?? no(`${name}: ${n} is no part`), m = at(n); return l.when ? {...p, at: through(m, p.at), axis: along(m, p.axis)} : p; };
    const A = of(a), B = of(b), q = {...l, kind, name, a, b, A, B, M: [at(a), at(b)], of};
    const hand = l.hand === 'left' ? -1 : 1, turns = p => p?.how === 'turn' || no(`${name}: ${p?.name ?? 'the frame'} does not turn`);
    if (l.teeth !== undefined || TOOTHED.includes(kind)) { if (!(l.module > 0)) no(`${name} has no module (pitch / pi, or diameter / teeth)`); q.width = l.width ?? 8 * l.module; q.form = {module: l.module, form: l.form ?? 'involute', angle: l.angle ?? 14.5, play: l.play ?? .04}; q.pitch = PI * l.module; }
    if (kind === 'gear') {
      turns(A); turns(B); if (!(l.teeth?.length === 2)) no(`${name} must say the teeth of both`);
      const type = q.type = l.type ?? (Math.abs(dot(A.axis, B.axis)) > .999 ? 'spur' : 'bevel'), [za, zb] = l.teeth, ra = za * l.module / 2, rb = zb * l.module / 2;
      if (type === 'bevel') {
        // The axes meet in the apex of both pitch cones.
        const n = cross(A.axis, B.axis), k = dot(n, n); if (k < 1e-6) no(`${name}: a bevel pair has axes that meet`);
        const d = sub(B.at, A.at), s = dot(cross(d, B.axis), n) / k, t = dot(cross(d, A.axis), n) / k, O = add(A.at, mul(A.axis, s)); q.miss = len(sub(O, add(B.at, mul(B.axis, t))));
        const ua = mul(A.axis, dot(sub(A.at, O), A.axis) < -1e-9 ? -1 : 1), ub = mul(B.axis, dot(sub(B.at, O), B.axis) < -1e-9 ? -1 : 1), S = Math.acos(clamp(dot(ua, ub), -1, 1)), ga = Math.atan2(Math.sin(S), zb / za + Math.cos(S)), gb = S - ga;
        const e = unit(off(ub, ua)), cone = ra / Math.sin(ga), dir = add(mul(ua, Math.cos(ga)), mul(e, Math.sin(ga)));
        q.P = add(O, mul(dir, cone)); q.t = unit(cross(ua, e)); q.d = e;
        q.wheel = [{z: za, r: ra, cone: ga, long: cone, O, axis: ua, d: e}, {z: zb, r: rb, cone: gb, long: cone, O, axis: ub, d: unit(off(ua, ub))}];
      } else {
        const d = off(sub(B.at, A.at), A.axis), D = len(d); if (D < 1e-6) no(`${name}: both turn about one axis`);
        const inA = type === 'internal' && za > zb, e = mul(unit(d), type === 'internal' && !inA ? -1 : 1); q.apart = D; q.right = type === 'internal' ? Math.abs(rb - ra) : ra + rb;
        q.P = add(A.at, mul(e, ra)); q.t = cross(A.axis, e); q.d = e;
        q.wheel = [{z: za, r: ra, O: A.at, axis: A.axis, d: e, inside: inA}, {z: zb, r: rb, O: add(B.at, mul(A.axis, dot(sub(A.at, B.at), A.axis))), axis: B.axis, d: type === 'internal' ? e : mul(e, -1), inside: type === 'internal' && !inA}];
      }
    }
    if (kind === 'rack') {
      turns(A); const z = Array.isArray(l.teeth) ? l.teeth[0] : l.teeth; if (!(z > 0)) no(`${name} must say the teeth of the wheel, or of the whole circle for a quadrant`);
      if (!point(l.toward)) no(`${name}: toward which side of the wheel does the rack lie? toward`);
      const e = unit(off(l.toward, A.axis)), r = z * l.module / 2; q.P = add(A.at, mul(e, r)); q.t = cross(A.axis, e); q.d = e;
      if (l.line) { q.apart = dot(sub(l.line, A.at), e); q.right = r; } // a point on the pitch line of the rack, if it is known by itself
      q.wheel = [{z, r, O: A.at, axis: A.axis, d: e}]; q.bar = {P: add(q.P, mul(e, l.line ? q.apart - r : 0)), t: q.t, up: mul(e, -1)};
      if (B && (B.how !== 'slide' || Math.abs(dot(B.axis, q.t)) < .999)) no(`${name}: ${b} must slide along its rack`);
    }
    if (kind === 'worm') {
      turns(A); turns(B); if (!(l.teeth > 0) || !(l.radius > 0)) no(`${name} must say the teeth of the wheel and the pitch radius of the worm`);
      if (Math.abs(dot(A.axis, B.axis)) > .001) no(`${name}: worm and wheel cross at right angles`);
      const e = unit(off(off(sub(B.at, A.at), A.axis), B.axis)), r = l.teeth * l.module / 2, start = add(A.at, mul(A.axis, dot(sub(B.at, A.at), A.axis))), O = add(B.at, mul(B.axis, dot(sub(A.at, B.at), B.axis)));
      q.starts = l.starts ?? 1; q.lead = q.starts * q.pitch; q.hand = hand; q.apart = dot(sub(O, start), e); q.right = r + l.radius; q.P = add(start, mul(e, l.radius)); q.t = A.axis; q.d = e;
      q.wheel = [null, {z: l.teeth, r, O, axis: B.axis, d: mul(e, -1), helix: Math.atan(q.lead / (TAU * l.radius)) * hand}]; q.bar = {P: q.P, t: A.axis, up: e, worm: true, O: start};
    }
    if (kind === 'screw') { turns(A); if (B?.how !== 'slide') no(`${name}: the nut must slide`); if (!(l.lead > 0)) no(`${name} has no lead: how far the nut goes in one turn`); q.lead = l.lead; q.hand = hand; if (Math.abs(dot(A.axis, B.axis)) < .999) no(`${name}: the nut must slide along the screw`); }
    if (kind === 'rope') { turns(A); if (!(l.radius > 0)) no(`${name}: how large is the drum, to the middle of the rope? radius`); if (![1, -1].includes(l.winds)) no(`${name}: winds is 1 if a turn forward moves ${b} along its axis, else -1`); }
    if (kind === 'rod') { if (!(l.pins?.length === 2 && l.pins.every(point))) no(`${name} needs its two pins as they stand at rest`); q.long = len(sub(...l.pins)); if (!B) no(`${name} drives nothing`); }
    if (kind === 'lever') { turns(A); if (!point(l.pin)) no(`${name}: where does the lever bear? pin`); if (B?.how !== 'slide') no(`${name}: what the lever lifts must slide`); }
    if (kind === 'cam') { if (!(l.law?.length > 1)) no(`${name} has no law: [[reading of ${a}, reading of ${b}], ...]`); }
    if (kind === 'float') { if (A?.how !== 'slide' || B?.how !== 'slide' || !(l.high > l.low)) no(`${name}: water and float both slide, and low and high say where the float leaves its seat and meets its stop`); }
    if (kind === 'clutch') { turns(A); turns(B); }
    // A belt keeps the ratio of its two pulleys, measured to the middle of its thickness; a
    // chain that of the teeth of its wheels. Crossed, it turns the second the other way.
    if (kind === 'belt') {
      turns(A); turns(B); const r = l.sprockets ?? l.radii; if (!(r?.length === 2 && r.every(v => v > 0))) no(`${name} runs over two wheels: radii: [of ${a}, of ${b}], or for a chain sprockets: [teeth, teeth]`);
      if (Math.abs(dot(A.axis, B.axis)) < .999) no(`${name}: the shafts of a belt lie side by side`); q.k = r[0] / r[1] * Math.sign(dot(A.axis, B.axis)) * (l.crossed ? -1 : 1);
    }
    return q;
  }

  // Speeds, for a link whose sides keep one ratio: v[b] = sum of k * v[part].
  // They are measured where the pitch lines touch, so a wheel that is itself
  // carried along, as the quadrant is by its nut, comes out right by itself.
  ratio(l, target) {
    const other = target === l.a ? l.b : l.a, chain = n => { const r = []; for (let p = n && this.parts[this.parts[n]?.on]; p; p = this.parts[p.on]) r.push(p.name); return r; };
    const speed = (n, P) => { const p = l.of(n); return p.how === 'turn' ? cross(p.axis, sub(P, p.at)) : p.axis; };
    // Threads: the side of the worm or screw moves along the axis as it turns.
    const pull = n => { if (l.kind !== 'worm' && l.kind !== 'screw' || n !== l.a) return null; return mul(this.parts[n].axis, -l.hand * l.lead / TAU); };
    const P = l.P ?? this.parts[l.b].at, t = l.kind === 'screw' ? this.parts[l.a].axis : l.t, side = n => n === 'frame' ? [] : [[n, dot(pull(n) ?? speed(n, P), t)], ...chain(n).map(c => [c, dot(speed(c, P), t)])];
    const mine = side(target), k = mine[0][1]; if (Math.abs(k) < 1e-9) throw Error(`works: ${l.name} cannot move ${target}`);
    return [...side(other), ...mine.slice(1).map(([n, v]) => [n, -v])].map(([n, v]) => [n, v / k]);
  }

  // In which order things follow, for each drive. A link that is let go in it
  // passes nothing on.
  drive(name, d, no) {
    const p = this.parts[d.part]; if (!p) no(`drive ${name} drives ${d.part}, which is no part`);
    const u = UNITS[d.unit] ?? no(`drive ${name}: unit is turns, degrees or metres`), rest = d.rest ?? this.drives.main?.rest ?? 0, from = d.from ?? 0, to = d.to; if (!Number.isFinite(to)) no(`drive ${name} does not say how far: to`);
    if ((p.how === 'turn') !== (d.unit !== 'metres')) no(`drive ${name}: ${d.part} ${p.how}s, so its unit cannot be ${d.unit}`);
    if (d.after && !this.drives[d.after]) no(`drive ${name} comes after ${d.after}, which is no drive written before it`);
    if (d.reads && (!this.parts[d.reads] || d.law)) no(`drive ${name} reads ${d.reads}: that must be a part, and a drive with a law needs none`);
    for (const n of d.without ?? []) if (!this.links.some(l => l.name === n)) no(`drive ${name} lets go of ${n}, which is no link`);
    for (const n of [...Object.keys(d.also ?? {}), ...Object.keys(d.set ?? {})]) if (!this.parts[n]) no(`drive ${name} moves ${n}, which is no part`);
    const known = new Set([d.part, 'frame', ...Object.keys(d.also ?? {}), ...Object.keys(d.set ?? {})]), live = this.links.filter(l => !(d.without ?? []).includes(l.name)), order = [], left = new Set(live), needs = n => { const r = []; for (let q = this.parts[n]; q?.on; q = this.parts[q.on]) r.push(q.on); if (this.parts[n]?.how === 'hang') for (const {o} of this.parts[n].by) if (o !== 'frame') r.push(o, ...needs(o)); return r; }, hung = this.names.filter(n => this.parts[n].how === 'hang');
    // What no live link moves stands still, and counts as known.
    const linear = l => ['gear', 'rack', 'worm', 'screw', 'rope', 'clutch', 'belt'].includes(l.kind), reached = new Set(known), fixed = new Set();
    for (let more = true; more;) { more = false; for (const n of hung) if (!reached.has(n) && needs(n).some(m => reached.has(m))) { reached.add(n); more = true; } for (const l of live) for (const [x, y] of [[l.a, l.b], [l.b, l.a]]) { const goes = n => needs(n).some(m => reached.has(m)), rides = x === 'frame' ? goes(y) : ['rod', 'lever'].includes(l.kind) && y !== 'frame' && goes(x) && !goes(y) /* a crank pin that can be shifted stands still on its wheel, and the wheel takes it round */; if (rides && x !== 'frame' && !reached.has(x) && !reached.has(y)) fixed.add(x); if ((x !== 'frame' && reached.has(x) || rides) && !reached.has(y) && !fixed.has(y) && y !== 'frame' && (linear(l) || y === l.b || l.kind === 'lever' || l.kind === 'rod')) { reached.add(y); more = true; } } }
    for (const n of this.names) if (!reached.has(n)) known.add(n);
    for (let more = true; more;) {
      more = false; for (const n of hung) if (!known.has(n) && needs(n).every(m => known.has(m))) { known.add(n); more = true; } // its rods say where it is
      for (const l of left) {
        const ok = n => known.has(n) && needs(n).every(m => known.has(m));
        const target = known.has(l.a) && known.has(l.b) ? null : ok(l.a) && needs(l.b).every(m => known.has(m)) ? l.b : ok(l.b) && needs(l.a).every(m => known.has(m)) && (linear(l) || l.kind === 'lever' || l.kind === 'rod') ? l.a : undefined;
        if (target === undefined) continue;
        left.delete(l); more = true; if (target === null) continue; // both are known already: checks.mjs compares them
        known.add(target); order.push({l, target, k: linear(l) ? l.kind === 'rope' ? [[target === l.b ? l.a : l.b, target === l.b ? l.winds * l.radius / (l.parts ?? 1) : l.winds * (l.parts ?? 1) / l.radius]] : l.kind === 'clutch' ? [[target === l.b ? l.a : l.b, dot(l.A.axis, l.B.axis)]] : l.kind === 'belt' ? [[target === l.b ? l.a : l.b, target === l.b ? l.k : 1 / l.k]] : this.ratio(l, target) : null});
      }
    }
    if (left.size) no(`in drive ${name} nothing moves ${[...left].map(l => l.name).join(', ')}: is a link missing, or does a part ride on one that follows it?`);
    const secs = d.secs, law = d.law ? dashpot(d.law) : null; if (law && Math.abs(d.law.travel - Math.abs(to - from)) > 1e-6) no(`drive ${name}: the law is for ${d.law.travel} m of travel, the drive has ${Math.abs(to - from)}`);
    return {name, part: d.part, reads: d.reads, unit: d.unit, u, from, to, rest, runs: d.runs ?? 0 /* turns a minute, without end: an engine */, day: d.day ?? d.runs ?? 0 /* the same by day, where it is another: 0 for a pump that stands by until the night of its log */, log: d.log ? logOf(d, name, no) : null, secs: law ? law.secs : secs ?? 0, law, by: d.by, also: d.also ?? {}, set: d.set ?? {}, after: d.after, without: d.without ?? [], mains: !!d.mains /* a motor drives it: it stands when the current fails */, order};
  }

  // The state a drive finds: rest, or what the drive it comes `after` left. A
  // door is raised by hand from where it fell.
  begin(drive) { const a = this.drives[drive]?.after; return a ? this.at(this.drives[a].to, {drive: a}) : this.rest; }

  // How far a drive has come, read from a state. One crank may serve two drives,
  // or the thing it moves may have been moved otherwise since (a door raised by
  // hand falls again): then the turns of the crank do not tell, and the drive
  // `reads` the part that does.
  stands(drive, v) { const d = this.drives[drive]; return d.k ? d.rest + (v[d.reads] - d.zero) / d.k : v[d.part] / d.u + d.rest; }

  // Readings of all parts when the drive stands at `value`, beginning from the
  // state `start`. What it does not reach stays as it was.
  at(value, {drive = 'main', start, time} = {}) {
    const d = this.drives[drive], whole = Math.abs(d.to - d.from) || 1; let from = {...(start ?? this.begin(drive))};
    time ??= d.law ? d.law.time(Math.abs(value - d.from)) : d.secs * Math.abs(value - d.from) / whole;
    // What the drive sets first, such as a pinion thrown over to another wheel.
    // The man at the crank feels for the gap: less than half a tooth.
    for (const [n, r] of Object.entries(d.set)) from[n] = (r - this.parts[n].zero) * this.parts[n].unit;
    for (const {l} of d.order) if (l.when && TOOTHED.includes(l.kind) && l.wheel[0]) { const e = this.mesh(l, from); from[l.a] -= e.sign * e.off * TAU / l.wheel[0].z; }
    const v = {...from}; v[d.part] = d.k ? from[d.part] + (value - this.stands(drive, from)) * d.u : (value - d.rest) * d.u;
    for (const [n, table] of Object.entries(d.also)) v[n] = read(table, time) * this.parts[n].unit - this.parts[n].zero * this.parts[n].unit;
    for (const {l, target, k} of d.order) v[target] = k ? from[target] + k.reduce((s, [n, c]) => s + c * (v[n] - from[n]), 0) : this.follow(l, target, v);
    return v;
  }
  // Links whose ratio changes as they go.
  follow(l, target, v) {
    const T = this.parts[target], O = this.parts[target === l.a ? l.b : l.a], read_ = p => p.zero + v[p.name] / p.unit;
    if (l.kind === 'cam') return (read(l.law, l.round ? ((read_(l.A) % 360) + 360) % 360 : read_(l.A)) - T.zero) * T.unit;
    if (l.kind === 'float') return clamp(read_(l.A) - l.low, 0, l.high - l.low) - T.zero;
    const carry = n => { const p = this.parts[n]; return p?.on ? this.place(v, p.on) : STILL; };
    if (l.kind === 'lever') {
      const lever = l.A, slide = l.B, base = carry(l.a), a = along(base, lever.axis), r = along(base, sub(l.pin, lever.at)), s = along(carry(l.b), slide.axis);
      if (target === l.b) return dot(sub(along(spin(a, [0, 0, 0], v[l.a]), r), r), s);
      return solve(dot(off(r, a), s), dot(cross(a, r), s), v[l.b] + dot(off(r, a), s), l.name); // the rod lifts the lever
    }
    // A stiff rod between two pins.
    const [near, far] = target === l.b ? l.pins : [l.pins[1], l.pins[0]], on = n => n === 'frame' ? STILL : this.place(v, n), p = through(on(O?.name ?? 'frame'), near), base = carry(target), q = through(base, far);
    if (T.how === 'slide') { const a = along(base, T.axis), c = sub(q, p), B = dot(a, c), D = B * B - dot(c, c) + l.long ** 2; if (D < 0) throw Error(`works: ${l.name} does not reach`); const s = Math.sqrt(D), c0 = dot(T.axis, sub(far, near)); return c0 >= 0 ? -B + s : -B - s; }
    const a = along(base, T.axis), at = through(base, T.at), r = sub(q, at), c = sub(p, at), h = dot(a, sub(r, c)), R = off(r, a), C = off(c, a), rest = Math.sign(dot(T.axis, cross(sub(near, T.at), sub(far, T.at)))) || 1;
    // |C - turn(R)|^2 + h^2 = long^2
    return solve(dot(R, C), dot(cross(a, R), C), (dot(R, R) + dot(C, C) + h * h - l.long ** 2) / 2, l.name, rest * Math.sign(dot(a, cross(C, R)) || 1), {a, R, C, rest});
  }

  // Where one part stands, or all of them: a placement of what is drawn at rest.
  place(v, n, done = {}) {
    if (done[n]) return done[n]; const p = this.parts[n], base = p.on ? this.place(v, p.on, done) : STILL; let m;
    if (p.how === 'turn') m = spin(p.axis, p.at, v[n]); else if (p.how === 'slide') m = shift(mul(p.axis, v[n]));
    else if (p.how === 'stretch') { const k = Math.max(1e-4, (p.length + v[n]) / p.length) - 1, a = p.axis, col = e => add(e, mul(a, a[e.indexOf(1)] * k)); m = {X: col([1, 0, 0]), Y: col([0, 1, 0]), Z: col([0, 0, 1]), o: mul(a, -k * dot(a, p.at)), flip: false}; }
    else if (p.how === 'hang') m = hang(p, p.by.map(({o, a}) => o === 'frame' ? a : through(this.place(v, o, done), a)));
    else {
      const [[a, pa], [b, pb]] = p.pins, A = a === 'frame' ? pa : through(this.place(v, a, done), pa), B = b === 'frame' ? pb : through(this.place(v, b, done), pb), d0 = unit(sub(pb, pa)), d1 = unit(sub(B, A)), n0 = cross(d0, d1), s = len(n0), c = dot(d0, d1);
      m = s < 1e-9 ? {...STILL} : spin(mul(n0, 1 / s), [0, 0, 0], Math.atan2(s, c)); m = {...m, o: sub(A, along(m, pa))}; return done[n] = m; // the pins say it all
    }
    return done[n] = after(base, m);
  }
  pose(v) { const done = {}; for (const n of this.names) this.place(v, n, done); return done; }
  // Reading of a part as a maker writes it: degrees or metres.
  reading(v, n) { const p = this.parts[n]; return p.zero + v[n] / p.unit; }

  // The drive's value at a time after it began, from where it stood to `to`.
  // A law of falling is entered where the part stands.
  when(d, from, to, t) {
    const D = this.drives[d]; if (D.law) { const T = D.law, dir = Math.sign(D.to - D.from), z0 = (from - D.from) * dir, t0 = T.time(z0), goal = (to - D.from) * dir; return D.from + dir * Math.min(goal, T.fall(t0 + t)); }
    const whole = Math.abs(D.to - D.from) || 1, secs = D.secs * Math.abs(to - from) / whole; return secs <= 0 || t >= secs ? to : from + (to - from) * t / secs;
  }
  lasts(d, from, to) { const D = this.drives[d]; if (D.law) { const dir = Math.sign(D.to - D.from); return D.law.time((to - D.from) * dir) - D.law.time((from - D.from) * dir); } return D.secs * Math.abs(to - from) / (Math.abs(D.to - D.from) || 1); }
  // State after a list of doings [{t, drive, to}], at a time: nothing is
  // remembered, so the night can be played backwards. One ends where the next begins.
  night(events, time) {
    let v = this.rest;
    for (let i = 0; i < events.length && events[i].t <= time; i++) {
      const e = events[i], d = e.drive ?? 'main', D = this.drives[d], until = Math.min(time, events[i + 1]?.t ?? Infinity) - e.t, from = this.stands(d, v), to = e.to ?? D.to;
      v = this.at(this.when(d, from, to, until), {drive: d, start: v, time: until});
    }
    return v;
  }

  // An engine that runs without end. By day: so many seconds of its clock at its own
  // speed. In the night: what its `log` says it did until then, [[second of the night,
  // turns a minute], ...] for a drive that `runs`, [[second, reading], ...] for any
  // other, straight between them and as it was after the last. Whatever has the same log
  // stands at the same turn: crank, shaft and screw are one.
  get logged() { return Object.values(this.drives).some(d => d.log); }
  turned(clock, night = null) {
    const main = this.drives.main; let start = this.rest; if (night !== null) for (const d of Object.values(this.drives)) if (d.log && !d.runs) start = this.at(read(d.log, night), {drive: d.name, start});
    if (!main.runs) return start;
    const turns = night !== null && main.log ? sum(main.log, night) / 60 : night !== null ? night * main.runs / 60 : clock * main.day / 60;
    return this.at(main.rest + turns % 5040, {start, time: 0}); // 5040: what all small numbers divide
  }
  // The same for two moments between which nothing in it moved.
  mark(clock, night = null) { return Object.values(this.drives).map(d => d.runs ? night !== null && d.log ? sum(d.log, night) : night !== null ? night * d.runs : clock * d.day : d.log && night !== null ? read(d.log, night) : 0).join(); }
  // Turns a minute at a moment of the night.
  speed(night) { const d = this.drives.main; return night === null ? d.day : d.log ? read(d.log, night) : d.runs; }

  // --- where the teeth stand -------------------------------------------------
  // The first wheel of a train has a tooth where it touches; each that follows
  // has a gap there. Measured along t, in pitches.
  phases(no) {
    this.phase = {}; const sets = this.links.filter(l => TOOTHED.includes(l.kind)), side = (l, i) => i ? l.b : l.a, key = (l, i) => side(l, i) === 'frame' ? `frame ${l.name}` : l.kind === 'worm' && !i ? `thread ${l.name}` : side(l, i); // a thread and a wheel on one shaft are cut each by itself
    // Offset of the nearest tooth from P for a phase, and the other way round.
    // Phases are kept as drawn at rest; a pair with `when` is measured in gear.
    const sign = (l, i) => Math.sign(dot(cross(l.wheel[i].axis, l.wheel[i].d), l.t));
    const has = (l, i) => { const f = this.phase[key(l, i)]; if (!f) return null; const W = l.wheel[i]; if (!W) return l.bar.worm ? f.s : dot(sub(through(l.M[i], f.p), l.P), l.t) / l.pitch; const e = cross(W.axis, W.d), d = along(l.M[i], f.dir), a = Math.atan2(dot(d, e), dot(d, W.d)); return sign(l, i) * a * W.z / TAU; };
    const give = (l, i, s) => { const W = l.wheel[i], back = undo(l.M[i]); this.phase[key(l, i)] = !W ? l.bar.worm ? {s} : {p: through(back, add(l.bar.P, mul(l.t, s * l.pitch)))} : (a => ({dir: along(back, add(mul(W.d, Math.cos(a)), mul(cross(W.axis, W.d), Math.sin(a))))}))(sign(l, i) * s * TAU / W.z); };
    // How far the teeth of a pair are from standing tooth to gap, in pitches,
    // -.5 to .5, in any state: read from where both sides really stand.
    this.mesh = (l, v) => {
      const M = [l.a, l.b].map(n => n === 'frame' ? STILL : this.place(v, n)), s = [0, 1].map(i => {
        const back = undo(l.M[i]), m = after(M[i], back), W = l.wheel[i], f = this.phase[key(l, i)];
        if (!W) { if (l.bar.worm) { const e = cross(l.A.axis, l.d), x = along(m, l.d); return f.s - l.hand * l.starts * Math.atan2(dot(x, e), dot(x, l.d)) / TAU; } const c = l.wheel[0], C = through(after(M[0], undo(l.M[0])), c.O); return dot(sub(through(M[i], f.p), C), l.t) / l.pitch; }
        const e = cross(W.axis, W.d), d = along(M[i], f.dir); return sign(l, i) * Math.atan2(dot(d, e), dot(d, W.d)) * W.z / TAU;
      }), o = s[0] - s[1] - .5; return {off: o - Math.round(o), sign: l.wheel[0] ? sign(l, 0) : 1, s};
    };
    const todo = new Set(sets); while (todo.size) {
      const l = [...todo].find(l => has(l, 0) !== null || has(l, 1) !== null) ?? [...todo][0]; todo.delete(l);
      let a = has(l, 0), b = has(l, 1); if (a === null && b === null) { give(l, 0, 0); a = 0; }
      if (a === null) give(l, 0, b + .5); else if (b === null) give(l, 1, a + .5); else { const e = a - b - .5, g = Math.abs(e - Math.round(e)); if (g > .02) l.clash = g; }
    }
    this.shift = (l, i) => { const v = has(l, i); return v - Math.round(v); }; void no;
  }

  // --- drawing -----------------------------------------------------------------
  // A frame at a wheel: x to where it touches, z its axis; and at a rack: x
  // along it, y up to the tips.
  frameOf(l, i) {
    const W = l.wheel[i], at = F => l.when ? after(undo(l.M[i]), F) : F; if (W) { const Z = W.axis, X = W.d; return at({X, Y: cross(Z, X), Z, o: W.O, flip: false}); }
    const X = l.bar.t, Y = l.bar.up; return at({X, Y, Z: cross(X, Y), o: l.bar.P, flip: false});
  }
  meshes(part, which) { const r = []; for (const l of this.links) if (TOOTHED.includes(l.kind) && (!which || l.name === which)) for (const i of [0, 1]) if ((i ? l.b : l.a) === part) r.push([l, i]); return r; }

  // The outline of the teeth in that frame: a closed ring for a whole wheel, an
  // open line for a sector or rack. `from`, `to`: degrees from where it touches
  // for a sector, metres from there for a rack.
  outline(l, i, {from, to, points = 5} = {}) {
    const W = l.wheel[i], s = this.shift(l, i), out = [], sharp = [], put = (p, c) => { if (c) sharp.push(out.length); out.push(p); };
    if (W) {
      const f = flank(W.cone !== undefined ? W.z / Math.cos(W.cone) : W.z, {...l.form, inside: W.inside}, points), step = TAU / W.z, sg = Math.sign(dot(cross(W.axis, W.d), l.t)), first = sg * s * step, whole = from === undefined;
      // On a bevel wheel the back cone, laid flat, is a larger wheel (Tredgold).
      const k = W.cone !== undefined ? 1 / Math.cos(W.cone) : 1, R = W.r * k, ring = f.map(([r, a]) => [W.r + (r - R), a * k]);
      const lo = whole ? 0 : Math.ceil((from * RAD - first) / step - 1e-6), hi = whole ? W.z - 1 : Math.floor((to * RAD - first) / step + 1e-6), root = ring[0][0], tip = ring.at(-1)[0];
      const teeth = W.inside ? .5 : 0; // of a ring wheel the outline goes round its gaps
      for (let n = lo; n <= hi; n++) {
        const c = first + (n + teeth) * step;
        ring.forEach(([r, a], j) => put([r, c - a], j === 0 || j === ring.length - 1)); [...ring].reverse().forEach(([r, a], j) => put([r, c + a], j === 0 || j === ring.length - 1));
        if (n < hi || whole) { const a0 = c + ring[0][1], a1 = c + step - ring[0][1]; if (a1 - a0 > step * .2) put([root, (a0 + a1) / 2]); }
      }
      void tip; return {ring: out, sharp, whole, R: W.r, root, cone: W.cone, inside: W.inside, step};
    }
    const f = rackFlank(l.form, points), lo = Math.ceil((from ?? -10 * l.pitch) / l.pitch - s - 1e-6), hi = Math.floor((to ?? 10 * l.pitch) / l.pitch - s + 1e-6);
    for (let n = lo; n <= hi; n++) { const c = (n + s) * l.pitch; f.forEach(([y, w], j) => put([c - w, y], j === 0 || j === f.length - 1)); [...f].reverse().forEach(([y, w], j) => put([c + w, y], j === 0 || j === f.length - 1)); }
    return {line: out, sharp, root: f[0][0]};
  }

  // Draws the toothed rim of a part, standing where it meshes at rest. `rim`:
  // metal under the teeth. `far`: a plain rim of the pitch size. `link`: which
  // of its meshes, if it has several. Returns root and rim for what is built on.
  teeth(g, part, {width, rim, link, far = false, sides = true, ...o} = {}) {
    const m = this.meshes(part, link); if (!m.length) throw Error(`works: ${part} has no teeth`); if (m.length > 1 && !link) throw Error(`works: ${part} has teeth in ${m.map(([l]) => l.name).join(' and ')}: say which, link`);
    const [l, i] = m[0], W = l.wheel[i], b = width ?? l.width, M = l.form.module, t = rim ?? 1.5 * M, F = this.frameOf(l, i);
    if (!W && l.bar.worm) return this.thread(g, part, {link: l.name, from: -(o.long ?? 6 * l.pitch) / 2, to: (o.long ?? 6 * l.pitch) / 2, far, ...o});
    const helix = W?.helix ?? 0; (this.drawn ??= {})[`${l.name}/${i}`] = [o.from ?? (W ? -180 : -10 * l.pitch), o.to ?? (W ? 180 : 10 * l.pitch)];
    g.at(F, () => {
      if (!W) { // a rack
        const q = far ? null : this.outline(l, i, o), a = o.from ?? -10 * l.pitch, z = o.to ?? 10 * l.pitch, line = far ? [[a, 0], [z, 0]] : [[Math.min(a, q.line[0][0] - 1e-4), q.root], ...q.line, [Math.max(z, q.line.at(-1)[0] + 1e-4), q.root]], low = -DEDENDUM * M - t;
        // Seen from the tips the line runs to the right, so the faces look up.
        g.loft([line.map(([x, y]) => [x, y, b / 2]), line.map(([x, y]) => [x, y, -b / 2])], {creaseCol: far ? [] : [1, ...q.sharp.map(v => v + 1), line.length - 2]});
        const x0 = line[0][0], x1 = line.at(-1)[0]; g.quad([x0, low, -b / 2], [x1 - x0, 0, 0], [0, 0, b], {step: .4});
        if (sides) for (const s of [1, -1]) { const v = line.map(([x, y]) => [g.vertex([x, y, s * b / 2], [0, 0, s], [x, y]), g.vertex([x, low, s * b / 2], [0, 0, s], [x, low])]); for (let k = 1; k < v.length; k++) { const [p, q_] = v[k - 1], [r, u] = v[k]; if (s > 0) { g.tri(q_, u, r); g.tri(q_, r, p); } else { g.tri(q_, r, u); g.tri(q_, p, r); } } }
        for (const s of [1, -1]) { const x = s > 0 ? x1 : x0, y = s > 0 ? line.at(-1)[1] : line[0][1]; g.quad([x, low, -s * b / 2], [0, 0, s * b], [0, y - low, 0], {step: 9, back: true}); }
        return;
      }
      const whole = o.from === undefined, q = far ? {ring: Array.from({length: whole ? Math.min(48, Math.max(12, W.z)) : Math.max(3, Math.ceil((o.to - o.from) / 8)) + 1}, (_, k, n = whole ? Math.min(48, Math.max(12, W.z)) : Math.max(3, Math.ceil((o.to - o.from) / 8))) => [W.r, whole ? k / n * TAU : (o.from + (o.to - o.from) * k / n) * RAD]).slice(0, whole ? -1 : undefined), sharp: [], root: W.r} : this.outline(l, i, o);
      let ring = q.ring, sharp = q.sharp; if (!whole && !far) { ring = [[q.root, Math.min(o.from * RAD, ring[0][1] - 1e-4)], ...ring, [q.root, Math.max(o.to * RAD, ring.at(-1)[1] + 1e-4)]]; sharp = [1, ...sharp.map(v => v + 1), ring.length - 2]; }
      const inner = W.r + (W.inside ? 1 : -1) * (DEDENDUM * M + t), C = W.cone;
      // Cross sections: two for a straight wheel, more where the teeth slant.
      // On a bevel wheel all runs to the apex; k is the share of the way out.
      const n = helix ? 4 : 1, cuts = Array.from({length: n + 1}, (_, j) => j / n);
      const at = (r, a, j) => {
        if (C !== undefined) { const k = 1 - b / W.long * (1 - j), h = r - W.r, x = (W.r + h * Math.cos(C)) * k, z = (W.r / Math.tan(C) - h * Math.sin(C)) * k; return [x * Math.cos(a), x * Math.sin(a), z]; }
        const z = (j - .5) * b, turn = a - z * Math.tan(helix) / W.r; return [r * Math.cos(turn), r * Math.sin(turn), z];
      };
      const rows = cuts.map(j => ring.map(([r, a]) => at(r, a, j)));
      g.loft(rows, {closeU: whole, creaseCol: sharp, flip: W.inside});
      const N = ring.length, last = whole ? N : N - 1, back = ring.map(([, a], k) => [inner, whole ? a : a]);
      g.loft(cuts.map(j => back.map(([r, a]) => at(r, a, j))), {closeU: whole, flip: !W.inside});
      if (sides) for (const j of [0, 1]) {
        const up = j ? 1 : -1, nrm = C === undefined ? () => [0, 0, up] : a => mul([Math.sin(C) * Math.cos(a), Math.sin(C) * Math.sin(a), Math.cos(C)], up);
        const v = ring.map(([r, a]) => [g.vertex(at(r, a, j), nrm(a), [r * Math.cos(a), r * Math.sin(a)]), g.vertex(at(inner, a, j), nrm(a), [inner * Math.cos(a), inner * Math.sin(a)])]);
        for (let k = 0; k < last; k++) { const [p, c] = v[k], [r, d] = v[(k + 1) % N]; if (up > 0 !== !!W.inside) { g.tri(c, p, r); g.tri(c, r, d); } else { g.tri(c, r, p); g.tri(c, d, r); } }
      }
      if (!whole) for (const e of [0, N - 1]) { const [r, a] = ring[e], c = [at(inner, a, 0), at(r, a, 0), at(r, a, 1), at(inner, a, 1)], nn = unit(cross(sub(c[1], c[0]), sub(c[3], c[0]))), s = e ? -1 : 1, v = c.map(p => g.vertex(p, mul(nn, s), [0, 0])); void nn; if (s > 0) { g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); } else { g.tri(v[0], v[2], v[1]); g.tri(v[0], v[3], v[2]); } }
    });
    return W ? {root: W.r - (W.inside ? -1 : 1) * DEDENDUM * M, inner: W.r - (W.inside ? -1 : 1) * (DEDENDUM * M + t), tip: W.r + (W.inside ? -1 : 1) * M, r: W.r, frame: F, width: b} : {root: -DEDENDUM * M, frame: F, width: b};
  }

  // The thread of a screw or worm, with the core in it. `from`, `to`: metres
  // along the axis from the point `at` (screw) or from where it meets the wheel
  // (worm). `r`: outside radius. `cut`: 'square', 'acme' or 'v'; a worm takes
  // the flanks of its rack. `segments` round a turn. `far`: a plain rod.
  thread(g, part, {from, to, r, depth, cut = 'square', link, segments = 12, far = false, starts} = {}) {
    const l = this.links.find(l => (l.kind === 'screw' || l.kind === 'worm') && l.a === part && (!link || l.name === link)); if (!l) throw Error(`works: ${part} has no thread`);
    const p = this.parts[part], n = starts ?? l.starts ?? 1, pitch = l.lead / n, worm = l.kind === 'worm', M = l.module, tip = worm ? l.radius + M : r, root = worm ? l.radius - DEDENDUM * M : r - (depth ?? pitch / 2);
    if (!(tip > root && root > 0)) throw Error(`works: the thread of ${part} needs its outside radius r`);
    const X = worm ? l.d : unit(off(Math.abs(p.axis[2]) > .9 ? [1, 0, 0] : [0, 0, 1], p.axis)), F = {X, Y: cross(p.axis, X), Z: p.axis, o: worm ? l.bar.O : p.at, flip: false};
    const half = worm ? rackFlank(l.form, 3) : null, h0 = pitch / 4, slope = cut === 'acme' ? .13 : cut === 'v' ? .45 : 0;
    // Half width of the thread at root and tip.
    const [wr, wt] = worm ? [half[0][1], half.at(-1)[1]] : cut === 'v' ? [pitch / 2 - 1e-4, pitch * .03] : [h0 + slope * (tip - root) / 2, h0 - slope * (tip - root) / 2], s0 = worm ? this.shift(l, 0) * l.pitch : 0;
    g.at(F, () => {
      const plain = (R, a, b) => { g.loft([a, b].map(z => Array.from({length: segments}, (_, k) => [R * Math.cos(k / segments * TAU), R * Math.sin(k / segments * TAU), z])), {closeU: true}); };
      if (far) return plain((tip + root) / 2, from, to);
      plain(root, from, to);
      for (let q = 0; q < n; q++) {
        const base = s0 + q * pitch, z = a => base + l.hand * l.lead * a / TAU, A = v => l.hand * (v - base) / l.lead * TAU, a0 = Math.min(A(from + wr), A(to - wr)), a1 = Math.max(A(from + wr), A(to - wr)), k0 = Math.ceil(a0 / TAU * segments), k1 = Math.floor(a1 / TAU * segments), rows = [];
        for (let k = k0; k <= k1; k++) { const a = k / segments * TAU, c = Math.cos(a), s = Math.sin(a), lift = Math.min(1, (k - k0) / 2, (k1 - k) / 2), T = root + (tip - root) * Math.max(.02, lift), h = z(a); rows.push([[root * .999, -wr], [T, -wt], [T, wt], [root * .999, wr]].map(([R, y]) => [R * c, R * s, h + y])); }
        if (rows.length > 1) g.loft(rows, {creaseCol: [1, 2], flip: true}); // of either hand: the angle always grows from row to row, and the section goes along the axis
      }
    });
    return {tip, root, frame: F};
  }

  // One turn after another of a rope or chain on its drum, for as much as is
  // wound at rest. The hanging part is a part that stretches.
  coil(g, part, {radius, rope, from, turns, side = 1, segments = 14, start = 0}) {
    const p = this.parts[part], X = unit(off(Math.abs(p.axis[2]) > .9 ? [1, 0, 0] : [0, 0, 1], p.axis)), Y = cross(p.axis, X), n = Math.max(2, Math.ceil(turns * segments)), at = i => { const a = start + side * i / segments * TAU; return add(add(p.at, mul(p.axis, from + rope * i / segments)), add(mul(X, radius * Math.cos(a)), mul(Y, radius * Math.sin(a)))); };
    g.tube(Array.from({length: n + 1}, (_, i) => at(Math.min(i, turns * segments))), rope / 2, 5, {caps: true});
  }
}

// a cos x + b sin x = c, the root on the side of rest: nearest to 0, or the one
// that keeps a lever on its own side of the rod.
function solve(a, b, c, name, _side, arm) {
  const R = Math.hypot(a, b), k = c / R; if (!(Math.abs(k) <= 1 + 1e-9)) throw Error(`works: ${name} does not reach`);
  const m = Math.atan2(b, a), d = Math.acos(clamp(k, -1, 1)), wrap = x => x - TAU * Math.round(x / TAU), two = [wrap(m + d), wrap(m - d)];
  if (arm) { const keeps = x => Math.sign(dot(arm.a, cross(arm.C, along(spin(arm.a, [0, 0, 0], x), arm.R)))) === arm.rest; const ok = two.filter(keeps); if (ok.length === 1) return ok[0]; }
  return Math.abs(two[0]) < Math.abs(two[1]) ? two[0] : two[1];
}
// A table [[in, out], ...], gone over softly: no jump of speed at its points.
export function read(table, x) {
  const n = table.length; if (x <= table[0][0]) return table[0][1]; if (x >= table[n - 1][0]) return table[n - 1][1];
  if (n === 2) return table[0][1] + (table[1][1] - table[0][1]) * (x - table[0][0]) / (table[1][0] - table[0][0]); // two points: a straight line
  let i = 0; while (table[i + 1][0] < x) i++;
  const {x0, y0, h, a, p, q} = bow(table, i), t = (x - x0) / h; return y0 + h * (t * a + t * t * p + t * t * t * q);
}
// The curve of such a table between two of its points.
function bow(table, i) {
  const n = table.length, [x0, y0] = table[i], [x1, y1] = table[i + 1], h = x1 - x0, s = (y1 - y0) / h, slope = k => { if (k <= 0 || k >= n - 1) return n === 2 ? s : 0; const a = (table[k][1] - table[k - 1][1]) / (table[k][0] - table[k - 1][0]), b = (table[k + 1][1] - table[k][1]) / (table[k + 1][0] - table[k][0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const a = slope(i), b = slope(i + 1); return {x0, y0, h, a, p: 3 * s - 2 * a - b, q: a + b - 2 * s};
}
// What has come together under it from 0 to x: turns, of a table of speeds.
export function sum(table, x) {
  const upTo = x => {
    const [x0, y0] = table[0]; let v = Math.min(x, x0) * y0;
    for (let i = 0; i < table.length - 1 && table[i][0] < x; i++) { const c = bow(table, i), t = Math.min(1, (x - c.x0) / c.h); v += c.h * (c.y0 * t + c.h * (c.a * t * t / 2 + c.p * t ** 3 / 3 + c.q * t ** 4 / 4)); }
    const [xn, yn] = table.at(-1); return v + Math.max(0, x - xn) * yn;
  };
  return upTo(x) - upTo(0);
}
function logOf(d, name, no) { if (!(d.log.length > 1) || d.log.some((p, i) => p.length !== 2 || !p.every(Number.isFinite) || i && p[0] <= d.log[i - 1][0])) no(`the log of drive ${name} is [[second of the night, ${d.runs ? 'turns a minute' : 'reading'}], ...], one after the other`); return d.log; }
// Where a plate held by three rods stands. It lies across its axis: how far it is moved
// in its plane (y, z) and turned (f) are found from the lengths of the rods, by Newton's
// rule, beginning from where it was drawn.
function hang(p, far) {
  const X = p.axis, Y = unit(off(Math.abs(X[2]) > .9 ? [1, 0, 0] : [0, 0, 1], X)), Z = cross(X, Y), O = p.by[0].b, q = p.by.map(({b, long}, i) => ({A: far[i], r: sub(b, O), long})); let y = 0, z = 0, f = 0;
  for (let n = 0; n < 40; n++) {
    const R = spin(X, [0, 0, 0], f), o = add(O, add(mul(Y, y), mul(Z, z))), M = q.map(({A, r, long}) => { const w = along(R, r), d = sub(add(o, w), A), l = len(d), t = cross(X, w); return [dot(d, Y) / l, dot(d, Z) / l, dot(d, t) / l, long - l]; });
    const det = (a, b, c) => M[0][a] * (M[1][b] * M[2][c] - M[2][b] * M[1][c]) - M[1][a] * (M[0][b] * M[2][c] - M[2][b] * M[0][c]) + M[2][a] * (M[0][b] * M[1][c] - M[1][b] * M[0][c]), D = det(0, 1, 2);
    if (Math.abs(D) < 1e-9) break; const dy = det(3, 1, 2) / D, dz = det(0, 3, 2) / D, df = det(0, 1, 3) / D; y += dy; z += dz; f += df;
    if (Math.abs(dy) + Math.abs(dz) + Math.abs(df) < 1e-13) { const m = spin(X, [0, 0, 0], f); return {...m, o: sub(add(O, add(mul(Y, y), mul(Z, z))), along(m, O))}; }
  }
  throw Error(`works: the rods of ${p.name} do not reach`);
}

// A weight that falls against a cataract cylinder. The oil past the piston
// resists as the square of the speed; from `free` metres before the end a
// by-pass opens and it falls almost freely. {travel, secs, free, loss}: the leak
// is worked out so that the whole takes `secs`. `loss`: share of the weight
// that rubbing takes.
const laws = new Map();
export function dashpot({travel, secs, free = 0, loss = .3, easy = 60}) {
  const key = [travel, secs, free, loss, easy].join(); if (laws.has(key)) return laws.get(key);
  const g = 9.81 * (1 - loss), dt = .002, slow = travel - free;
  const run = k => { let z = 0, v = 0, t = 0; const table = [[0, 0]]; while (z < travel && t < secs * 4) { const c = z < slow ? k : k / (1 + (easy * easy - 1) * Math.min(1, (z - slow) / .05)), top = Math.sqrt(g / c), e = Math.tanh(dt * Math.sqrt(g * c) + Math.atanh(Math.min(.999999, v / top))); v = v > top ? Math.max(top, v - (c * v * v - g) * dt) : top * e; z += v * dt; t += dt; if (table.length < 2 || t - table.at(-1)[0] > .01) table.push([t, Math.min(z, travel)]); } table.push([t, travel]); return table; };
  let a = 1e-3, b = 1e6; for (let i = 0; i < 40; i++) { const m = Math.sqrt(a * b); if (run(m).at(-1)[0] < secs) a = m; else b = m; }
  const T = run(Math.sqrt(a * b)), find = (x, i, j) => { let p = 0, q = T.length - 1; if (x <= T[0][i]) return T[0][j]; if (x >= T[q][i]) return T[q][j]; while (q - p > 1) { const m = (p + q) >> 1; if (T[m][i] <= x) p = m; else q = m; } const w = T[q][i] - T[p][i]; return w ? T[p][j] + (T[q][j] - T[p][j]) * (x - T[p][i]) / w : T[p][j]; };
  const law = {secs: T.at(-1)[0], fall: t => find(t, 0, 1), time: z => find(z, 1, 0), table: T}; laws.set(key, law); return law;
}
