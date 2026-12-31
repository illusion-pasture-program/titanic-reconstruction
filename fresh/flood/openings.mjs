// How water got about the ship where the drawn model is shut, or open where the
// ship was shut. Each entry says what shows it. Lengths in metres, times in
// seconds after the collision, areas in square metres.
//
//   gates   watertight doors: a plate that comes down over an opening
//   carves  holes to cut in what is drawn: {box, door}
//   lids    boards laid over a hatch: {deck, ring}
//   pipes   narrow ways from a point to a point, or from the sea
import {plan, deckZ} from '../ship/plan.mjs';
import {COVERS} from '../ship/hatches.mjs';
import {half} from '../ship/sheets.mjs';
import {LIFTS} from '../ship/ways-plan.mjs';

export const GATE = 0x20000, COAL = 0x2ffff;
const DOC = 'docs/flooding.md of the game';

// Every opening the plan leaves in a bulkhead has a watertight door. The piece
// over an opening starts well above the floor of its neighbours. The lower
// doors fall in 25 to 30 s; those worked by hand are closed on orders.
export const gates = [];
for (const b of plan.bulkheads.filter(b => /^Bulkhead/.test(b.id))) {
  const beside = plan.bulkheads.filter(o => o.id === b.id && o.d === b.d && o !== b), floor = Math.min(...beside.map(o => o.z0));
  if (!(b.z0 > floor + 1.2)) continue;
  const lower = b.d === 'tankTop', fwd = b.d === 'F' && /[CD]$/.test(b.id);
  gates.push({ref: b.id.at(-1), d: b.d, a: b.a, b: b.b, lo: floor, hi: b.z0, from: lower ? 0 : fwd ? 1200 : 900, takes: lower ? 27.5 : 45, evidence: `Plan; times from ${DOC}`});
}

const carve = (what, x0, x1, y0, y1, z0, z1, evidence, door = 0) => ({what, box: [x0, x1, y0, y1, z0, z1], door, evidence});
export const carves = [];
// Doors from the decks to the ladders in the boiler casings.
for (const f of plan.fidleys) for (const q of f.floors) {
  const x = q.d === 'E' ? f.door.x : (q.a + q.b) / 2;
  carves.push(carve(`casing door ${f.id} ${q.d}`, x - .4, x + .4, q.hi - .5, q.hi + .5, q.z + .08, q.z + 1.93, 'Landings of the aligned plan; doors inferred'));
}
for (const l of plan.lifts) for (const c of l.cars) for (const q of c.landings)
  carves.push(carve(`lift grille ${c.id} ${q.d}`, l.front - .4, l.front + .4, c.y - .4, c.y + .4, q.z + .05, q.z + 2, 'Landings of the aligned plan'));
for (const g of plan.engineStair.gates) carves.push(carve('engine casing door ' + g.d, g.a, g.b, g.y - .4, g.y + .4, g.z + .06, g.z + 2.06, 'Aligned plan'));
// The stores and mail lifts have collapsible gates of bars at their landings (H1528): shut to a man, open to water.
// The three pantry lifts have shutters of plate, which stay shut here. All five shafts are holes in the decks they pass.
for (const L of LIFTS) if (L.open) for (const [d, face] of Object.entries(L.stops)) {
  const [a, lo, b, hi] = L.box, k = face[1] === 'x' ? 0 : 1, at = k ? (face[0] === '+' ? hi : lo) : face[0] === '+' ? b : a, m = k ? (a + b) / 2 : (lo + hi) / 2, w = L.gate / 2 - .02, z = deckZ(d, (a + b) / 2) + L.sill, across = [m - w, m + w], along = [at - .4, at + .4];
  carves.push(carve(`goods lift gate ${L.id} ${d}`, ...(k ? [...across, ...along] : [...along, ...across]), z + .04, z + L.high - .04, L.evidence));
}
// Openings in the decks that ship/ways-plan.mjs adds, with what each joins. Nothing here is cut: they are holes in
// what is drawn. `node fresh/flood/ways.mjs <pack>` asks the slice whether water finds each of them.
export const added = plan.cuts.filter(c => c.framed && c.from).map(c => ({what: c.name, deck: c.deck, below: c.from, box: [c.a, c.b, c.lo, c.hi], z: deckZ(c.deck, (c.a + c.b) / 2), floor: deckZ(c.from, (c.a + c.b) / 2)}));

// Working coal doors. The one in the forward bunker of No. 5 was shut, held
// for about an hour and then gave way (Barrett).
for (const b of plan.machinery.bunkers) if (b.port) {
  const p = b.port; carves.push(carve('coal door ' + b.t.ref, p.x - .3, p.x + .3, p.y - .4, p.y + .4, p.sill, p.sill + p.height, 'Aligned plan; Barrett for No. 5', p.burst ? COAL : 0));
}

// Tween-deck hatches lay under boards. Water comes up through the joints and
// lifts boards once it presses hard enough; it then spreads round the coaming.
// Boards lie only where hatches.mjs has them (the profile, NARA 5722336): between, the trunk is open,
// and on C the boards of No. 1 were off. No. 3 on the orlop is level with the deck.
const coverOf = h => h.upper ? {head: h.head} : h.name === 'No. 3 hatch' && h.d === 'orlop' ? {head: 0} : COVERS[h.name]?.[h.d], headOf = h => coverOf(h)?.head ?? h.head;
export const lids = plan.cargo.hatches.filter(h => coverOf(h) && !coverOf(h).open).map(h => ({what: h.path, deck: h.d, upper: h.upper, ring: [h.a, h.b, h.lo, h.hi], z: deckZ(h.d, (h.a + h.b) / 2) + headOf(h), joints: h.upper ? .0004 : (h.divisions - 1) * .003 / h.w, evidence: DOC + ': 3 mm joints, estimated'}));
for (const h of plan.cargo.hatches) if (!h.upper) {
  const z = deckZ(h.d, h.x), e = .35, z0 = z + headOf(h) + .02, z1 = z + .9;
  carves.push(carve('coaming ' + h.path, h.a - e, h.a + e, h.lo + .3, h.hi - .3, z0, z1, 'Inferred'), carve('coaming ' + h.path, h.b - e, h.b + e, h.lo + .3, h.hi - .3, z0, z1, 'Inferred'),
    carve('coaming ' + h.path, h.a + .3, h.b - .3, h.lo - e, h.lo + e, z0, z1, 'Inferred'), carve('coaming ' + h.path, h.a + .3, h.b - .3, h.hi - e, h.hi + e, z0, z1, 'Inferred'));
}

export const SEA = -999, pipes = [];
// The wounds, starboard side. The areas are those the game's calculation came
// to from the soundings of the British inquiry; Wilding reckoned 12 square feet
// in all (1.115 m2; these come to 1.00). How they lay along each compartment is spread
// evenly, as slits. C and D were raised to .53 and .225 for a time, until the ceilings of
// holds 1 to 3 were opened under the hatches (26 December): water rises through them now.
const WOUND = {A: [.016, 246, 251, 4.6], B: [.124, 233, 243.5, 3.4], C: [.47, 217.5, 229.5, 3.2], D: [.184, 202, 214, 3.1], E: [.205, 187, 199, 3.1], F: [.0035, 182, 183.2, 2.9]}; // F: like a three-inch hose (.0046), as the inquiry had it; a little less, so that the coal door goes after about an hour
for (const k of Object.keys(WOUND)) if (process.env['WOUND_' + k]) WOUND[k][0] = +process.env['WOUND_' + k]; // for a trial
for (const [k, [area, x0, x1, z]] of Object.entries(WOUND)) {
  const n = Math.max(2, Math.round((x1 - x0) / .5));
  for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + .5) / n; pipes.push({what: 'wound ' + k, a: [SEA, 0, z], b: [x, -(half(x, z) - .25), z], area: area / n, burst: 0, evidence: DOC}); }
}
// Side lights on E that let in some water once they are under. A share of
// their area stands for those left open.
// The same share is taken on D and C, which the sea reached late, when fewer
// people were left to close them. G and F were kept shut at sea.
// The share is fitted to the end, 18 degrees by the head at about 02:18. With the
// windows as measured on 24 December (.18 had been fitted to fewer): .18 ends at
// 8367 s (01:59), .105 at 9348 s (02:16). For an end at 9480 s, on their line: .095.
// That gave 9520 s, which the film's last shots are laid to. Since the stacks of cargo
// are out of the holds (cargo.mjs) .095 ends at 9451 s, .090 at 9540 s, and .0911 keeps the end where it was.
// With open hatches and more water in No. 4 (26 December): .03 ends at about 159 minutes, .05 at 150.
for (const p of plan.ports) if ('EDC'.includes(p.d) && p.kind !== 'box') pipes.push({what: 'side light ' + p.id, a: [SEA, 0, p.z - p.rz * .5], b: [p.x, p.side * (Math.abs(p.y) - .3), p.z - p.rz * .5], area: +(process.env.SHARE ?? .035) * Math.PI * p.rx * p.rz, burst: 0, evidence: DOC + ': a guess at how many stood open'});
// Barrett saw a rush of water come through between the boilers of No. 5 about
// an hour in. The bunker alone does not hold enough for that. Taken here as the
// bulkhead behind it, scorched by the bunker fire, giving way at the same time.
// Historians dispute it. The size is chosen so that the later soundings fit:
// without it this ship stays afloat with her bow at 17 m.
export const BREAK = {area: +(process.env.BREAK ?? .36), burst: -2};
for (let i = 0; i < 4; i++) pipes.push({what: 'break in bulkhead E', a: [185.2, -5 - i, 3.4 + i * .5], b: [182.6, -5 - i, 3.4 + i * .5], area: BREAK.area / 4, burst: BREAK.burst, evidence: 'Barrett; a disputed reading, size fitted'});
// Water rose under the plates at the fore end of No. 4 from about 01:10 to 01:20 on. The way is
// unknown; the size is fitted to that hour (1.8 cm square brought it half an hour too late).
pipes.push({what: 'seep into No. 4', a: [171.5, -3.0, 2.0], b: [162, -3.0, 2.0], area: +(process.env.SEEP ?? .03), burst: 3.1, evidence: DOC + ': way unknown, size fitted'});
