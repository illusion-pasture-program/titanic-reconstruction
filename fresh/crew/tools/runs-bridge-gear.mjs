// Leads the cables and pipes of the bridge to the instruments themselves: ship/bridge/places.mjs says
// where those are. Everything but the telegraphs' wires, which are laid by "telegraphs".
//
//   FRESH_RUNS=<copy of crew/runs> node fresh/crew/tools/runs-bridge-gear.mjs --write
//
// Without --write it only tells. It never writes the shared lists: those go in by runs-lock.mjs.
// Each way keeps the part of the old one from an anchor on; the anchor stays, so a second call
// changes nothing. No drawing shows any of these ways: all inferred.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {deckZ} from '../../ship/plan.mjs';
import * as P from '../../ship/bridge/places.mjs';

const z = x => deckZ('boat', x), r4 = p => p.map(v => Math.round(v * 1e4) / 1e4), near = (a, b, t = .02) => a.every((v, i) => b[i] == null || Math.abs(v - b[i]) < t);
const WALL = P.AFTER + .03, NOTE = 'Led to the instrument itself: ship/bridge/places.mjs.', E = {status: 'inferred', fails: ['cut']};
const LOW = x => z(x) - .48; // under the deck and its beams, where the old ways ran

// The after wall stands over beam 71F, whose flanges reach to x 193.942 (ship/structure/list.mjs), and the
// after wall of the chart room over 68F, to 191.199. What comes down such a wall leans out before the deck
// and passes beside the flange. UNDER lies below the beams 69F to 71F: lowest flange 28.687.
const CLEAR = 193.97, CLEAR_68 = 191.226, UNDER = 28.655, lean = (x, y, to = CLEAR) => [[x, y, z(x) + .32], [to, y, z(x) + .12]];

export function bridgeGear(net) {
  const row = id => { const e = net.find(e => e.id === id); if (!e) throw Error(`There is no ${id}`); return e; }, touched = [];
  const done = (e, path) => {
    e.path = path.map(r4); if (!(e.note ?? '').includes(NOTE)) e.note = [e.note, NOTE].filter(Boolean).join(' ');
    // Where it goes through a deck now: what is no longer on the line is looked for again on that deck,
    // and the boat deck, under the bridge, is always looked for.
    const old = e.through ?? [], d = old.find(t => t.d)?.d ?? +(1.35 * (Array.isArray(e.size) ? e.size[0] : e.size)).toFixed(4), by = old.find(t => t.what === 'deck boat')?.by ?? 'gland';
    const legs = e.path.slice(1).map((b, i) => [e.path[i], b]), off = p => Math.min(...legs.map(([a, b]) => { const ab = b.map((v, k) => v - a[k]), l = ab.reduce((s, v) => s + v * v, 0) || 1, t = Math.max(0, Math.min(1, ab.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / l)); return Math.hypot(...p.map((v, k) => v - a[k] - ab[k] * t)); }));
    const cross = (deck, from, to) => legs.flatMap(([a, b]) => { const f = p => p[2] - deckZ(deck, p[0]); if (Math.min(a[0], b[0]) < from || Math.max(a[0], b[0]) > to || f(a) * f(b) >= 0) return []; const t = f(a) / (f(a) - f(b)); return [r4(a.map((v, k) => v + (b[k] - v) * t))]; });
    const kept = old.filter(t => off(t.at) < .03), found = [];
    const seek = (deck, at) => { if (![...kept, ...found].some(t => t.what === 'deck ' + deck && Math.hypot(...t.at.map((v, k) => v - at[k])) < .1)) found.push({what: 'deck ' + deck, at, by, d}); };
    for (const t of old) if (!kept.includes(t) && t.what.startsWith('deck ') && t.what !== 'deck boat') for (const at of cross(t.what.slice(5), t.at[0] - 2, t.at[0] + 2)) seek(t.what.slice(5), at);
    for (const at of cross('boat', 185, 203)) seek('boat', at);
    if (found.length || e.through) e.through = [...found, ...kept]; touched.push(e.id);
  };
  const head = (id, anchor, pts) => { const e = row(id), i = e.path.findIndex(p => near(p, anchor)); if (i < 0) throw Error(`${id}: no point at ${anchor}`); done(e, [...pts, ...e.path.slice(i)]); return e; };
  const tail = (id, anchor, pts) => { const e = row(id), i = e.path.findLastIndex(p => near(p, anchor)); if (i < 0) throw Error(`${id}: no point at ${anchor}`); done(e, [...e.path.slice(0, i + 1), ...pts]); return e; };
  const thing = (id, at, joints) => { const e = row(id); e.at = r4(at); if (joints) e.joints = Object.fromEntries(Object.entries(joints).map(([k, v]) => [k, r4(v)])); delete e.unbuilt; touched.push(id); return e; };
  const add = e => { const i = net.findIndex(q => q.id === e.id); if (i < 0) net.push(e); else Object.assign(net[i], e); touched.push(e.id); };

  // --- telephones: up the after wall, each into the foot of its own ------------------------------
  const top = z(P.AFTER) + P.PHONE_FOOT, J = P.JUNCTION, joints = {at: J}, DROP = {'engine-room': .10, poop: .20, forecastle: -.005};
  for (const [n, y0] of Object.entries(P.PHONES)) {
    const y = n === 'nest' ? -.834 /* 6 mm beside the middle: room to bend */ : y0, e =row('signal/phone/' + n), deep = x => LOW(x) - (DROP[n] ?? .04), i = e.path.findIndex(p => Math.abs(p[1] + 1.075) < .002 && Math.abs(p[2] - deep(p[0])) > .004), [c, , up] = e.path[i];
    // The one that comes up near the shaft lies a little aslant under the deck: too near for two bends.
    if (n === 'forecastle') done(e, [[WALL, y, top], ...lean(WALL, y), [CLEAR, y, deep(CLEAR)], [c, -1.32, deep(c)], [c, -1.32, up], ...e.path.slice(i)]);
    else done(e, [[WALL, y, top], ...lean(WALL, y), [CLEAR, y, LOW(CLEAR) - (DROP[n] ?? .04)], [c, y, LOW(c) - (DROP[n] ?? .04)], /* under the telegraphs' casings, and two under the air duct A-fresh-1431 */ [c, y, up], ...e.path.slice(i)]); joints[n] = [WALL, y, top];
  }
  // Motor generator and battery on the floor of the chart room, props/bridge-phone-battery: current comes down the wall behind it, and goes on from the foot of its locker.
  const [bx, by, bz] = P.PHONE_BATTERY, supply = [bx + .360, by - .038, bz + .302], out = [bx, by - .150, bz - .020];
  thing('el/bridge-phones', [bx, by - .15, bz], {at: [bx, by - .15, bz], 'cable/bridge-phones': supply, 'phone/battery': out});
  done(row('signal/phone/battery'), [out, [bx, out[1], UNDER], [bx, 2.0, UNDER], /* over the air duct A-fresh-1436 where that lies low */ [193.4, 2.0, UNDER], [193.4, J[1], UNDER], [CLEAR, J[1], UNDER], ...lean(J[0], J[1]).reverse(), J]);
  { const e = thing('signal/wheelhouse-phones', J, joints); e.evidence = 'The Electrician, 4 August 1911, Fig. 17; Shipbuilder 1911 p0311'; e.note = 'Four in two pairs on the after wall between the doors, each over its iron box. The leads on the wall itself, from the lead of the current up to the upper box and down to each, belong to the instruments. Wall and which is which inferred.'; }
  const T = P.POOP_PLUG; tail('signal/phone/poop', [7.2, .385, 22.776], [[T[0], .385, 22.776], [T[0], T[1], 22.776], T]); thing('signal/telephone/poop', T);
  { const F = [P.FORE_PHONE[0] - .42, P.FORE_PHONE[1] + .10, P.FORE_PHONE[2] + .012]; tail('signal/phone/forecastle', [226, 1.2, 20.852], [F]); thing('signal/telephone/forecastle', F); }
  // Crow's nest: up inside the mast, out at the opening behind the nest, round its after edge to the telephone.
  { const e = row('signal/phone/nest'), i = e.path.findIndex(p => near(p, [224.791, -.1, 20.852])), M = z => 224.791 - (z - 20.852) * .16622, zo = 36.02, [jx, jy] = P.NEST_END; if (i < 0) throw Error('The mast has moved');
    done(e, [...e.path.slice(0, i + 1), [M(zo), -.1, zo], [222.66, -.1, zo], [222.66, jy, zo], [jx, jy, zo], P.NEST_END]); thing('signal/telephone/nest', P.NEST_END); }

  // --- helm indicator: from its foot up to the beam, aft under the roof, down before the wheelhouse ---
  { const [x, y, zc] = P.HELM, f = zc - .213, xo = P.FORE_OUT + .051, yo = -.655, e = row('signal/helm-indicator'), i = e.path.findIndex(p => Math.abs(p[1] + 1.075) < .002), [c, , up] = e.path[i];
    done(e, [[x - .03, y, f], [x - .03, y, f - .13], [x - .03, y - .25, f - .13], [x - .03, y - .25, P.HEAD_OPEN(x)], [xo, y - .25, P.HEAD_OPEN(xo)], [xo, yo, P.HEAD_OPEN(xo)], [xo, yo, LOW(xo)], [c, yo, LOW(c)], [c, yo, up], ...e.path.slice(i)]);
    thing('signal/helm-dial', [x - .03, y, f]).note = 'Helm indicator under the beam of the bridge front, as on Olympic.'; }

  // --- submarine bells: to the after wall of the chart room ---------------------------------------
  { const [x, y] = P.RECEIVER, foot = z(x) + 1.40 - .126, at = {};
    for (const [n, dy, anchor, low] of [['port', -.05, [191.8729, 1.35, 28.732], 28.726], ['starboard', .05, [195.46, 1.2, 28.526], 28.449]]) { head('signal/submarine/' + n, anchor, [[x + .02, y + dy, foot], ...lean(x + .02, y + dy, CLEAR_68), [CLEAR_68, y + dy, low], [CLEAR_68, anchor[1], low]]); at[n] = [x + .02, y + dy, foot]; }
    thing('signal/submarine-receiver', [x, y, foot], {at: [x, y, foot], ...at}); }

  // --- the bridge's switch box goes to the after wall; it stood free on the floor of the wheelhouse ---
  // Four risers come up beside the door jamb into its foot; three leave its right side, as in the photograph, one its left.
  { const [x, y, zc] = P.BOX, xw = P.AFTER + .05, over = P.HEAD(xw), foot = zc - P.BOX_SIZE[2] / 2 + .02, right = y + P.BOX_SIZE[1] / 2 - .01, left = y - P.BOX_SIZE[1] / 2 + .01, R = [-1.545, -1.42, -1.48, -1.515];
    const at = {in: [xw, R[0], foot], em: [xw, R[1], foot], out: [xw, R[3], foot], 'navigation-lights': [P.LIGHTS_BOARD[0] - .215, left, zc + .02], 'bridge-phones': [x, right - .06, zc + .13], 'whistle-switch': [x, -1.2, over - .16], 'course-board': [x, -1.11, over - .12]}, lamps = row('el/box/bridge').joints?.['telegraph-lamps'], B = thing('el/box/bridge', [x, y, zc], {...at, ...(lamps && {'telegraph-lamps': lamps}) /* laid by telegraph-runs.mjs */});
    B.size = P.BOX_SIZE; B.note = 'Switch and fuse box of a power or special circuit, on the after wall of the wheelhouse: place inferred. Change-over switch to the emergency side: British report.';
    tail('el/feeder/cable/bridge', [194.2, -.34, 25.7716], [[194.2, -.34, 28.30], [194.2, R[0], 28.30], [CLEAR, R[0], 28.30], ...lean(xw, R[0]).reverse(), at.in]);
    tail('el/em/cable/bridge', [194.2, -1.64, 25.6716], [[194.2, -1.64, 28.2], [194.2, R[1], 28.2], [CLEAR, R[1], 28.2], ...lean(xw, R[1]).reverse(), at.em]);
    const db = thing('signal/doors-board', at.out, {at: at.out, 'cable/bridge': [xw, R[2], foot], 'cable/switch': at.out});
    head('signal/doors/cable/bridge', [192.6, -2.84, 28.2688], [db.joints['cable/bridge'], ...lean(xw, R[2]), [CLEAR, R[2], 28.30], [193.62, R[2], 28.30], [193.62, -2.04, 28.292]]);
    const sx = P.DOOR_SWITCH[0], sy = P.DOOR_SWITCH[1] + .045, se = [sx - .02, sy, z(sx) + 1.14]; // props/bridge-door-switch, cable
    done(row('signal/doors/cable/switch'), [at.out, ...lean(xw, R[3]), [CLEAR, R[3], 28.71], [196.2, R[3], 28.73], /* over the pipe of the drinking water */ [197.66, R[3], 28.66], [197.66, sy, 28.66], [sx - .02, sy, 28.66], se]); thing('signal/wt-doors', se, {out: se});
    const nl = [P.LIGHTS_BOARD[0] - .215, P.LIGHTS_BOARD[1] + .02, z(P.LIGHTS_BOARD[0]) + 1.722];
    done(row('el/bridge/cable/navigation-lights'), [at['navigation-lights'], [nl[0], nl[1], zc + .02], nl]);
    done(row('el/bridge/cable/bridge-phones'), [at['bridge-phones'], [193.79, right - .06, zc + .13], [193.79, supply[1], zc + .13], [supply[0], supply[1], zc + .10], supply]); // along the wall and down it to the machine
    row('el/bridge/cable/bridge-phones').through = [{what: 'after wall of the wheelhouse', at: r4([193.862, right - .06, zc + .13]), by: 'bush', d: .029}, {what: 'partition of the chart room', at: r4([193.79, -.86, zc + .13]), by: 'bush', d: .029}];
    const [wx, wy] = P.WHISTLE, wz = P.HEAD(wx), top = [wx - .045 /* clear of the lanyard */, wy + .085, z(wx) + P.CEILING - .305];
    done(row('el/bridge/cable/whistle-switch'), [at['whistle-switch'], [x, -1.2, over], [top[0], -1.2, wz - .06], [top[0], top[1], wz - .06], top]); // into the top of the box, joint "supply"
    thing('signal/whistle-switch', top, {at: top, w1: [wx, wy + .05, z(wx) + P.CEILING - .002], w2: [wx, wy + .02, z(wx) + P.CEILING - .002]}); // props/bridge-whistle, which hangs there, its face aft
    for (const [n, dy] of [[1, .05], [2, .02]]) { const e = row('signal/whistle/' + n), i = e.path.findIndex(p => Math.abs(p[0] - 193.5) < .01); done(e, [[wx, wy + dy, z(wx) + P.CEILING - .002], [wx, wy + dy, z(wx) + 2.62], ...e.path.slice(i)]); }
    const [bx, by] = P.COURSE, end = [bx - .015, by, z(bx) + 1.815]; // props/bridge-course-board, cable
    add({id: 'el/bridge/cable/course-board', sys: 'el', what: 'cable', path: [at['course-board'], [x, -1.11, over], [bx - .015, -1.11, P.HEAD(bx)], [bx - .015, by, P.HEAD(bx)], end].map(r4), size: .015, strand: .015, bend: .09, amps: 1, hold: {by: 'cleat', every: .6, reach: .75}, ...E, fails: ['wet', 'cut'], evidence: 'British inquiry q1002 to 1005 Hichens: a small lamp at the course board', from: ['el/box/bridge'], to: ['el/course-lamp'], note: 'Way inferred.'});
    add({id: 'el/course-lamp', sys: 'el', what: 'lamp', at: r4(end), from: ['el/bridge/cable/course-board'], ...E, evidence: 'British inquiry q1002 to 1005 Hichens', note: 'Over the course board. That it was electric is inferred.'});
    // Lamps of the two binnacles forward: each its own lead, under the deck.
    for (const [n, y, at] of [['wheelhouse', -1.385, P.BINNACLES.wheelhouse], ['bridge', -1.355, P.BINNACLES.bridge]]) {
      const from = [xw, y, foot], end = [at[0] + P.BINNACLE_CABLE[0], at[1] + P.BINNACLE_CABLE[1], at[2] + .03], u = x => z(x) - (n === 'bridge' ? x > 200 ? .515 : .45 : .40), id = 'el/bridge/cable/binnacle-' + n; B.joints['binnacle-' + n] = r4(from);
      add({id, sys: 'el', what: 'cable', path: [from, [xw, y, u(xw)], [end[0], y, u(end[0])], [end[0], end[1], u(end[0])], end].map(r4), size: .015, strand: .015, bend: .09, amps: 1, hold: {by: 'cleat', every: .6, reach: .75}, ...E, fails: ['wet', 'cut'], evidence: 'Joint: props/bridge-binnacle.mjs, cable', from: ['el/box/bridge'], to: ['el/binnacle-lamp/' + n], note: 'Way inferred.'});
      done(row(id), row(id).path); add({id: 'el/binnacle-lamp/' + n, sys: 'el', what: 'lamp', at: r4(end), from: [id], ...E, evidence: 'props/bridge-binnacle.mjs', note: 'Lamp of the compass card.'});
    }
  }
  // --- running lights and Morse lamps: five leads fan out under their board, then down at the wall ---
  // Side lights nearest the bridge, for they run forward straight under the planks, before the others go deeper.
  { const [bx, by] = P.LIGHTS_BOARD, zb = z(bx) + 1.50 - .234, Y = by + .02, X = i => bx - .060 + .03 * i, top = i => [bx + .090 + .03 * i, Y, zb], fan = (i, y = Y) => [top(i), [X(i), y, zb - .45]], at = {}, B = row('el/navigation-lights');
    const say = {
      'el/masthead-light': [0, [...fan(0), [X(0), Y, 28.597], [195.46, Y, 28.597]], [195.54, -2.8, 28.888]],
      'signal/morse/port': [1, [...fan(1), [X(1), Y, 28.712], [197.705, Y, 28.712]], [197.705, 3.1, 28.712]],
      'signal/morse/starboard': [2, [...fan(2), [X(2), Y, 28.835], [X(2), -7.928, 28.835], [X(2), -7.928, 28.435], [197.705, -7.928, 28.5179]], [197.705, -7.928, 28.772]],
      'el/side-light/port': [3, [...fan(3, Y + .028), [X(3), Y + .028, 28.972], [197.9, Y + .028, 28.972]], [197.9, 2.95, 28.972]],
      'el/side-light/starboard': [4, [...fan(4), [X(4), Y, 28.972], [197.9, Y, 28.972]], [197.9, -13.615, 28.972]],
    };
    for (const [id, [i, pts, anchor]] of Object.entries(say)) { head(id, anchor, pts); at[id.replace(/^el\/(?=side)|^signal\//, '')] = top(i); }
    const mid = [bx + .150, Y, zb]; B.at = r4(mid); B.joints = Object.fromEntries(Object.entries({at: mid, 'masthead-light': top(0), ...at, 'cable/navigation-lights': [bx - .215, Y, z(bx) + 1.722]}).map(([k, v]) => [k, r4(v)])); touched.push(B.id);
    // Morse: past the tapper in the wing cab, with a lead of its own down into it.
    for (const [side, s] of [['port', 1], ['starboard', -1]]) {
      const id = 'signal/morse/' + side, e = row(id), i = e.path.findIndex(p => Math.abs(p[1] - s * 12.8) < .2), y = s * 12.80 /* MORSE.cable of ship/front.mjs */, f = z(P.MORSE_KEY[0]), key = [P.MORSE_KEY[0] + .035, s * P.MORSE_KEY[1], f + 1.35], tee = [197.705, y, f + 1.62];
      if (i < 0) throw Error(`${id} does not come to the cab`); done(e, [...e.path.slice(0, i), [197.705, y, e.path[i][2]], /* upright through the gland in the roof, then over and down to it */ [197.705, y, 31.42], [197.97, y, 31.42], [198.1, y, 31.302], [198.57, y, 31.302], e.path.at(-1)]);
      add({id: 'signal/morse-lead/' + side, sys: 'signal', what: 'cable', path: [tee, [key[0], key[1], tee[2]], key].map(r4), size: .010, bend: .06, hold: {by: 'cleat', every: .45, reach: .3}, ...E, evidence: 'Sale of Olympic, 1935, lot 4086: two tappers in watertight cases', from: [id], to: ['signal/morse-key/' + side], note: 'Way inferred.'});
      add({id: 'signal/morse-key/' + side, sys: 'signal', what: 'tapper', at: r4(key), from: ['signal/morse-lead/' + side], ...E, evidence: 'Sale of Olympic, 1935, lot 4086; H1634'});
    } }
  // --- the master clocks make the current of the dials; that of the wheelhouse is traced, the other dials of the ship are not ---
  { const [m1, m2] = P.MASTERS, x = P.CHART_FORE - .045, f = z(x), j = y => [x, y + .05, f + 1.779], [cy, ch] = P.WALL_CLOCK, dial = [P.AFTER + .012, cy, f + ch - .168], over = f + 1.862, C = {sys: 'signal', what: 'cable', size: .010, bend: .06, hold: {by: 'cleat', every: .45, reach: .3}, ...E, evidence: 'The Electrician, 4 August 1911, p. 660 and Fig. 17; Shipbuilder 1911, Fig. 134'};
    for (const [n, y] of [[1, m1], [2, m2]]) add({id: 'signal/master-clock/' + n, sys: 'signal', what: 'master clock', at: r4(j(y)), from: ['hand'], ...E, evidence: C.evidence, note: 'Wound by hand; an armature swung between magnets makes the current.'});
    add({id: 'signal/clock/wheelhouse', ...C, path: [j(m1), [x, m1 + .05, over], [x, cy, over], [dial[0], cy, over], dial].map(r4) /* over the cases and straight through the wall to the back of the dial */, from: ['signal/master-clock/1'], to: ['signal/clock-dial/wheelhouse'], through: [{what: 'after wall of the wheelhouse', at: r4([193.862, cy, over]), by: 'bush', d: .0135}], note: 'Way inferred.'});
    add({id: 'signal/clock/second-master', ...C, path: [j(m2), [x, m2 + .05, over], [x, cy - .07, over]].map(r4) /* past the bend of the first, to where that runs straight */, from: ['signal/master-clock/2'], to: ['signal/clock/wheelhouse'], note: 'Two masters: that the second stands by for the first is inferred, so is the way.'});
    add({id: 'signal/clock-dial/wheelhouse', sys: 'signal', what: 'clock', at: r4(dial), from: ['signal/clock/wheelhouse'], ...E, evidence: C.evidence}); }
  delete row('signal/telemotor').unbuilt; touched.push('signal/telemotor');
  return [...new Set(touched)];
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const dir = process.env.FRESH_RUNS; if (!dir) { console.error('Give FRESH_RUNS=<a copy of crew/runs>'); process.exit(1); }
  if (resolve(dir) === resolve(fileURLToPath(new URL('../runs', import.meta.url)))) { console.error('That is the shared folder; work on a copy'); process.exit(1); }
  const lists = ['bridge', 'bridge-doors', 'electrical'].map(n => { const f = resolve(dir, n + '.json'), text = readFileSync(f, 'utf8'), all = JSON.parse(text); return {f, text, all, rows: Array.isArray(all) ? all : all.entries}; });
  const net = lists.flatMap(l => l.rows), size = net.length, got = bridgeGear(net), fresh = net.slice(size);
  for (const e of fresh) lists[e.id.startsWith('el/') ? 2 : 0].rows.push(e);
  console.log(got.length + ' rows:\n' + got.join('\n'));
  // In the form of runs-finish.mjs, one entry to a line, so that a comparison shows only what changed.
  const rows = a => '[\n' + a.map(e => JSON.stringify(e)).join(',\n') + '\n]', text = j => Array.isArray(j) ? rows(j) + '\n' : '{\n' + Object.entries(j).map(([k, v]) => JSON.stringify(k) + ': ' + (Array.isArray(v) && k === 'entries' ? rows(v) : JSON.stringify(v))).join(',\n') + '\n}\n';
  if (process.argv.includes('--write')) for (const l of lists) writeFileSync(l.f, text(l.all));
}
