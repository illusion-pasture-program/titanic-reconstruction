// Places and numbers of the small fittings, room by room, by rule from the plan
// data: basin pattern, closet pattern, heater, number plate, notices, lifebelts,
// switch plate by the door. Writes runs/fittings.json.
//   node fresh/crew/tools/fittings-places.mjs
// Every height is deckZ + a height above the deck, so run it again when a deck
// moves (#184). Sizes and sources of the patterns: briefs/fittings.md.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {rooms, roomOf, plan, inside, deckZ, raisedAt} from '../../ship/plan.mjs';
import {classAt} from '../../ship/air.mjs';

const at = u => new URL(u, import.meta.url), r3 = v => +v.toFixed(3);
const FIX = JSON.parse(readFileSync(at('../runs/fixtures.json'), 'utf8')).fixtures;
const BERTHS = {bed: 1, bedstead: 1, berth: 1, singleRack: 1, sofaBerth: 1, cot: 2, steerage: 2, bunk: 2};
const CREW = /crew|seam|firem|trimm|greas|steward|stoker|cook|waiter|staff|engineer|leading|officer|captain|pilot|baker|butcher|postal|mail clerk|musician|band|marconi|wireless|nurse|matron|attendant|scull|plate|barber|purser|clerk|surgeon|doctor|chef|porter|printer|linen|quartermaster|arms|lookout|carpenter|bosun|boatswain/i;
const classOf = r => {
  const p = `${r.purpose} ${r.name}`;
  if (/hospital|isolation/i.test(p)) return 'service';
  if (/second.class/i.test(p)) return 'second'; if (/third.class/i.test(p)) return 'third';
  if (CREW.test(p)) return 'crew'; if (/first.class|parlour|private/i.test(p)) return 'first';
  return classAt(r.d, r.mid[0]);
};
const LAV = /lavator|wash ?room|wash place|gents|ladies|men’s ·/i;

// Heights above the deck. measured = scaled from a photograph of Titanic.
const UP = {switchPlate: 1.31, number: 1.75, notice: 1.60, sign: 1.85, lifebelt: 1.98, heater: 0};

// --- basins and closets by pattern ---------------------------------------------
const basin = f => {
  const r = f.room && rooms.find(q => q.id === f.room), lav = r && LAV.test(`${r.name} ${r.purpose}`);
  if (lav) return f.class === 'first' || f.class === 'second' ? 'basin-range' : 'basin-iron';
  if (f.class === 'first') return f.form === 'fixed, two bowls' ? 'basin-pair' : f.form === 'folding' ? 'basin-folding' : 'basin-stand';
  if (f.class === 'second') return f.form === 'folding' ? 'basin-folding' : 'basin-stand';
  return f.form === 'folding' ? 'basin-tipup' : 'basin-iron';
};
const closet = f => f.class === 'first' ? 'wc-first' : f.class === 'crew' ? 'wc-crew' : 'wc-pacific';
const patterns = {}, sanitary = [];
const count = (k, c) => { const t = patterns[k] ??= {all: 0}; t.all++; t[c] = (t[c] ?? 0) + 1; };
for (const f of FIX) {
  const k = f.kind === 'wash' ? basin(f) : f.kind === 'wc' ? closet(f) : f.kind === 'bath' ? (f.class === 'first' ? 'bath-first' : 'bath-plain') : f.kind === 'urinal' ? 'urinal' : null;
  if (!k) continue;
  count(k, f.class);
  sanitary.push({id: f.id, pattern: k, class: f.class, deck: f.deck, at: [r3(f.at[0]), r3(f.at[1]), r3(deckZ(f.deck, f.at[0]) + raisedAt(f.deck, f.at[0], f.at[1]))], ...(f.form === 'not read' ? {open: 'plan sign not read'} : {})});
}

// --- rooms -----------------------------------------------------------------------
const out = [], belts = {}, sum = {heater: 0, number: 0, notice: 0, plate: 0}, doorsOf = {};
for (const {id} of rooms) {
  const r = roomOf(id), c = classOf(r), text = `${r.purpose} ${r.name}`;
  const sleep = /stateroom|cabin|sleeping|quarters|berth|suite|bedroom|hospital/i.test(text) && !/passage|circulation|corridor|cabin access|bath|\bWC\b|closet|store|linen/i.test(text);
  const items = plan.houses[r.d].items.filter(i => i.parent === id || !rooms.some(q => q.id === i.parent) && inside(r.ring, i.x, i.y));
  const n = items.reduce((t, i) => t + (BERTHS[i.kind] ?? 0), 0), z = deckZ(r.d, r.mid[0]) + raisedAt(r.d, ...r.mid);
  const row = {room: id, class: c, deck: r.d};
  if (sleep) {
    const b = belts[c] ??= {rooms: 0, berths: 0}; b.rooms++; b.berths += n; row.berths = n;
    row.lifebelts = {n, up: UP.lifebelt, where: items.some(i => i.kind === 'wardrobe') ? 'top of the wardrobe' : 'rack over the berths or door'};
    if (c === 'first') { row.heater = 1; sum.heater++; row.notices = 2; sum.notice += 2; }
    if (c !== 'crew' && c !== 'service') { const m = /\b([A-G])[- ]?(\d+)\b/.exec(r.name); row.number = m ? m[2] : null; sum.number++; if (!m) row.numberOpen = 'the plan data gives no number'; }
  }
  // Switch plate inside the room, .15 from the frame of its first door.
  let done = false; for (const w of r.walls) for (const o of w.openings) if (!done && o.type === 'door' && o.b - o.a > .45 && w.length - o.b + o.a > .5) {
    const s = w.length - o.b > .3 ? o.b + .15 : o.a - .15; if (s < .05 || s > w.length - .05) continue;
    const x = w.p[0] + (w.q[0] - w.p[0]) * s / w.length, y = w.p[1] + (w.q[1] - w.p[1]) * s / w.length;
    if (sleep) { row.plate = [r3(x), r3(y), r3(deckZ(r.d, x) + raisedAt(r.d, x, y) + UP.switchPlate)]; sum.plate++; done = true; }
  }
  if (sleep) out.push({...row, z: r3(z)});
}
const total = Object.values(belts).reduce((t, b) => t + b.berths, 0);
// Certified numbers, British inquiry day 2 and q19089.
const CERT = {first: 905, second: 564, third: 1134, crew: 944};
const run = {
  who: 'fittings', note: 'Written by tools/fittings-places.mjs. Places by rule are inferred; the rule and its source are in briefs/fittings.md.',
  heights: UP, patterns, rooms: sum,
  lifebelts: {carried: 3560, certified: CERT, certifiedTotal: 3547, spare: 13, berthsInPlanData: belts, berthsTotal: total},
  sanitary, places: out,
};
writeFileSync(at('../runs/fittings.json'), JSON.stringify(run, (k, v) => v, 0).replace(/\{"(id|room)"/g, '\n{"$1"') + '\n');
console.log(patterns, sum, run.lifebelts, sanitary.length, out.length);
