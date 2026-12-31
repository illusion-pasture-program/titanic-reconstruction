// Every sign inside the ship, and the missing ones outside. Page: crew/props/ship-sign.md;
// what is known and the rules: crew/briefs/signs.md.
//
// Which sign hangs where comes from signs-rule.mjs (from the plan) and signs.mjs (from the
// photographs). How it sits on the wall that is really there comes from crew/runs/signs.json,
// made by crew/tools/signs-fit.mjs. If the plan has moved since, the sign goes along with its
// door by as much; if by more than .6 m, it is left out until the tool has run again.
import {existsSync, readFileSync} from 'node:fs';
import {all} from '../signs-rule.mjs';
import {listOf} from '../networks.mjs';
import {Ship, MATERIALS} from '../core.mjs';
import {append} from '../props.mjs';
import {CASING, drawCasing} from '../cable-casing.mjs';
import SIGN, {caseOf, sheetNow, sizeOf} from '../props/ship-sign.mjs';

// FRESH_SIGNS=<folder> takes the places from a trial of signs-fit.mjs instead.
const FIT = JSON.parse(readFileSync(process.env.FRESH_SIGNS ? `${process.env.FRESH_SIGNS}/signs.json` : new URL('../../crew/runs/signs.json', import.meta.url), 'utf8'));
const WHAT = {box: 'Lit sign', plate: 'Brass plate', enamel: 'Enamelled plate', board: 'Board of cabin numbers', deck: 'Framed deck plate', letters: 'Brass letters', painted: 'Painted words', bar: 'Board at a class limit', notice: 'Framed notice'};
// These stand as objects of their own, each with one light for the whole: drawn into the ship, every
// letter had its own corners, and a single ray of day in the light of one made that letter shine
// white between dull neighbours (E, board 101 TO 154, round 5). Only what lies in or on a surface,
// the painted words and the plates in the deck, is drawn into the ship herself.
export const OBJECT = ['box', 'letters', 'plate', 'enamel', 'board', 'deck', 'bar', 'notice'];
export const single = q => OBJECT.includes(q.kind) && !q.flat;
const MAT = {deck: 'store/mahogany',box: 'store/grey-paint', plate: 'store/brass-satin', enamel: 'store/enamelled-iron', board: 'store/mahogany', letters: 'store/brass-satin', painted: 'store/black-paint', bar: 'store/black-paint', notice: 'store/mahogany'};

// The signs this trade hangs, each with its place: [{...sign, p, turn, hang?}].
export function hangs() {
  const out = [];
  for (const s of all()) { if (!s.p || s.drawn) continue; const q = FIT.placed[s.id]; if (!q) continue; const by = s.p.map((v, i) => v - q.at[i]); if (Math.hypot(...by) > .6) continue; out.push({...s, ...q, p: q.p.map((v, i) => v + by[i])}); }
  return [...out, ...FIT.boards, ...FIT.turns];
}
export const idOf = k => 'signs/' + k.toLowerCase().replace(/’/g, '').replace(/&/g, 'and').replace(/[^a-z0-9/]+/g, '-').replace(/-$/, '');
// The leads of the lit signs, box to stem, laid by crew/tools/signs-wires.mjs. Beside a trial of the places lies a trial of the leads.
const TRIAL = process.env.FRESH_SIGNS && `${process.env.FRESH_SIGNS}/signs-wires.json`;
export const LEADS = TRIAL ? new Map(existsSync(TRIAL) ? JSON.parse(readFileSync(TRIAL, 'utf8')).entries.map(e => [e.id, e]) : []) : listOf('signs-wires');
// Does the lead still end in the stem of its sign? If not, the sign has moved and the lead is owed again.
export const leadOf = s => { const e = LEADS.get('el/signs/' + idOf(s.id).slice(6)), q = e?.path?.at(-1), t = stemOf(s); return q && Math.hypot(...q.map((v, k) => v - t[k])) < .05 ? e : null; };
// The head of the stem that carries the wire, in the ship: the joint of the lamp in props/ship-sign.mjs.
export function stemOf(s) { const y = sizeOf(s).w / 2 * .55; return [s.p[0] - Math.sin(s.turn) * y, s.p[1] + Math.cos(s.turn) * y, s.p[2] + caseOf(s).high / 2 + s.hang]; }
// The lamp box a lit sign hangs from while its lead is owed: the nearest of its own deck that is no emergency box.
export function boxOf(s) {
  let best = null, m = Infinity; for (const e of listOf('electrical').values()) { if (e.what !== 'box' || !/^el\/box\//.test(e.id) || !e.id.startsWith(`el/box/${s.d}-`)) continue; const l = Math.hypot(e.at[0] - s.p[0], e.at[1] - s.p[1]); if (l < m) { m = l; best = e; } }
  return best;
}

// The drawing of a sign, once for each wording, in the forms of the store's materials that fit its wear.
const DRAWN = new Map();
function meshOf(options) {
  const key = JSON.stringify(options), had = DRAWN.get(key); if (had) return had;
  const sheet = sheetNow(); if (!sheet) throw Error('A lit box must be drawn before the first plate: it brings the sheet of letters');
  const t = new Ship(), plain = t.mat; t.mat = n => plain.call(t, n.startsWith('store/') && !n.includes('~') && `${n}~${SIGN.wear}` in MATERIALS ? `${n}~${SIGN.wear}` : n);
  t.part({id: 'kind/object', parent: 'ship', material: 'white', evidence: SIGN.evidence, status: SIGN.status, ship: SIGN.ship}, g => SIGN.draw(g, {with: {...SIGN.options, ...options}, sheet: () => sheet}));
  DRAWN.set(key, t); return t;
}

// The lead of a sign: bare in the crew's spaces and on the open deck, elsewhere in a wood casing
// 40 by 20 mm (crew/briefs/electrical.md, 7), white like the ceiling. `cased`: those legs of the path.
// The rise from the box is in the lists but not drawn: the boxes of these halls are not drawn yet, and
// a casing would start from nothing on the panelling. It is seen from where it reaches the ceiling.
// A lead that branches from the line of the deck lamps is drawn whole: that line is drawn.
// `begin` in the list: the point inside the wall where the drawing begins, for a box in mid-wall whose lead
// goes straight back behind the panelling.
export const seenFrom = ({path: P, from, begin}) => { if (begin) return begin; if (!/^el\/box\//.test([from].flat()[0])) return 0; const top = Math.max(...P.slice(0, 6).filter(p => Math.hypot(p[0] - P[0][0], p[1] - P[0][1]) < 1.6).map(p => p[2])); return top - P[0][2] < .12 ? 0 : P.findIndex(p => p[2] > top - .06); };
// What is drawn of every lead, in stretches cased or bare: [{id, cased, line}]. For crew/tools/signs-hang.mjs.
export function leads() {
  const out = []; for (const s of hangs()) { const e = s.kind === 'box' && leadOf(s); if (!e) continue; const c = new Set(e.cased ?? []); let now = null;
    for (let i = seenFrom(e); i < e.path.length - 1; i++) { const up = e.tall?.[i] ?? 0; if (!now || now.cased !== c.has(i) || now.up !== up) out.push(now = {id: e.id, up, deck: s.d, open: !!s.open, cased: c.has(i), last: false, line: [e.path[i]]}); now.line.push(e.path[i + 1]); } if (now) now.last = true; }
  return out;
}
function drawLead(g, e) {
  const P = e.path, cased = new Set(e.cased ?? []); let bare = [];
  const give = () => { if (bare.length > 1) { g.mat('store/iron-japanned'); g.tube(bare, e.size / 2, 5); } bare = []; };
  for (let i = seenFrom(e); i < P.length - 1; i++) {
    if (!cased.has(i)) { if (!bare.length) bare.push(P[i]); bare.push(P[i + 1]); continue; }
    give(); const v = P[i + 1].map((q, k) => q - P[i][k]), l = Math.hypot(...v), X = v.map(q => q / l), flat = Math.hypot(X[0], X[1]), Y = flat > .2 ? [-X[1] / flat, X[0] / flat, 0] : [0, 1, 0], Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
    // The one form of casing of the ship (cable-casing.mjs), round this cable alone: it lies on what it runs along. On oak it is grained as the oak: `clad` (crew/tools/signs-hang.mjs).
    const r = e.size / 2 + .010, wood = e.clad?.[i], material = !wood ? CASING.material : wood in MATERIALS ? wood : /mahog/i.test(wood) ? 'store/mahogany' : 'store/oak';
    drawCasing(g, {X, Y, Z, o: P[i], a: [-r, -r, -r], b: [l + r, r, r + (e.tall?.[i] ?? 0) /* up to the panel, where it hangs under the beams */], clips: []}, {material});
  }
  give();
}

export default ship => {
  const L = hangs().sort((a, b) => OBJECT.includes(b.kind) - OBJECT.includes(a.kind) || (b.kind === 'box') - (a.kind === 'box')); if (!L.length) return;
  ship.part({id: 'signs', name: 'Signs and notices', parent: 'ship', material: 'store/brass-satin', evidence: 'crew/briefs/signs.md', status: 'inferred', region: 'signs'}, () => {});
  // Plates of the same words in 24 m of a deck are one part; whatever is lit or was seen has its own.
  const G = new Map(); for (const s of L) { const one = s.kind === 'box' || s.seen || s.kind === 'letters' || s.kind === 'board', k = one ? s.id : `${s.d}/${s.kind}/${s.text}/${Math.max(0, Math.floor(s.p[0] / 24) * 24)}`; (G.get(k) ?? G.set(k, []).get(k)).push(s); }
  for (const [k, Q] of G) {
    const s = Q[0], out = s.d === 'boat' || s.rule === undefined && s.d === 'A', id = idOf(k);
    const lead = s.kind === 'box' && leadOf(s), box = s.kind === 'box' && !lead && boxOf(s), feed = lead ? lead.id : box && `el/signs/${id.slice(6)}`;
    if (lead && TRIAL) for (const e of [lead, LEADS.get(`${lead.id}/lamp`)]) if (e) ship.tie(e); // otherwise it stands in the lists of networks.mjs
    if (box) {
      const z = s.p[2] + caseOf(s).high / 2 + s.hang, J = box.joints?.out ?? box.at;
      ship.tie({id: feed, sys: 'el', what: 'lead', from: [box.id], at: [...stemOf(s).slice(0, 2), z], fails: ['wet', 'cut'], evidence: 'Every lamp of the ship hung from a lamp box of its deck: Shipbuilder 1911, p0304. Which box is inferred: the nearest', status: 'inferred', note: `Its cable comes from ${box.id} over the ceiling, ${Math.round(Math.abs(J[0] - s.p[0]) + Math.abs(J[1] - s.p[1]))} m; its course is not drawn.`});
    }
    if (lead) ship.part({id: `${id}/lead`, name: `Cable of the sign ${s.text}`, parent: 'signs', region: out ? 'out-signs' : `signs-${s.d}`, material: 'store/iron-japanned', evidence: lead.evidence, status: 'inferred', net: [lead.id], note: `${lead.note}${seenFrom(lead) ? ' Its rise from the box is not drawn, as the box is not.' : ''}`}, g => drawLead(g, lead));
    ship.part({id, name: `${WHAT[s.kind]}: ${s.text}`, parent: 'signs', region: out ? 'out-signs' : `signs-${s.d}`, material: MAT[s.kind], evidence: s.evidence, status: s.status, ...(s.ship && {ship: s.ship}), ...(feed && {net: [feed]}),
      note: [s.seen ? `Seen in ${s.seen}.` : `Rule ${s.rule} of crew/briefs/signs.md.`, s.words ? 'The place is from the photograph, the words are Olympic’s.' : !s.seen ? 'That it hung here, and its words, are inferred.' : '', s.note ?? ''].filter(Boolean).join(' ')}, g => {
      for (const q of Q) {
        const options = {kind: q.kind, text: q.text, ...(q.lines && {lines: q.lines}), ...(q.kind === 'box' && {hang: q.hang, ...(q.open && {open: true})}), ...(q.flat && {flat: true})}, c = Math.cos(q.turn), n = Math.sin(q.turn);
        if (single(q)) g.put('prop/ship-sign', ...q.p, q.turn, {with: options, ...(feed && {net: [feed]})});
        else g.at({X: [c, n, 0], Y: [-n, c, 0], Z: [0, 0, 1], o: q.p, flip: false}, () => append(g, meshOf(options)));
      }
    });
  }
};
