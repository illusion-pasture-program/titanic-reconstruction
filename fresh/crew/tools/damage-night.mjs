// Makes runs/night.json: one timeline of the night, 23:40 to the end.
// Decks give the heights (plan data), boats and doors come from their own runs
// files, and `model` is when the night as baked reaches the same state.
//
//   node fresh/crew/tools/damage-night.mjs
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {fileURLToPath} from 'node:url';
import {plan, deckZ} from '../../ship/plan.mjs';

const at = p => fileURLToPath(new URL(p, import.meta.url)), json = p => JSON.parse(readFileSync(at(p), 'utf8')), dir = '../../../public/fresh/flood/';
const H = json(dir + 'flood.json'), raw = readFileSync(at(dir + 'flood.bin')), pose = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), H.at.pose[0], H.at.pose[1] / 4);
const poseAt = t => { let a = 0, b = pose.length / 4 - 1; while (b - a > 1) { const m = (a + b) >> 1; if (pose[m * 4] <= t) a = m; else b = m; } const k = Math.max(0, Math.min(1, (t - pose[a * 4]) / Math.max(1e-6, pose[b * 4] - pose[a * 4]))); return [1, 2, 3].map(i => pose[a * 4 + i] + (pose[b * 4 + i] - pose[a * 4 + i]) * k); };
const when = test => { for (let t = 0; t <= H.end; t += 5) if (test(...poseAt(t))) return +(t / 60).toFixed(1); return null; };
const seaAt = ([x, y, z]) => when((l, a, b) => l + a * (x - H.mid) + b * y >= z), trimAt = d => when((l, a) => Math.atan(a) * 57.2958 >= d);
const clock = m => { const t = Math.round(23 * 60 + 40 + m) % 1440; return `${String(t / 60 | 0).padStart(2, 0)}:${String(t % 60).padStart(2, 0)}`; };
// A place: [x, y, deck, height over the deck], or a plain z.
const put = ([x, y, d, up = 0]) => [x, y, +(typeof d === 'string' ? deckZ(d, x, y) + up : d + up).toFixed(2)];
const F = i => plan.funnels.stack.find(f => f.id === 'funnel ' + i), dome = plan.houses.boat.roofs.find(r => r.id === 'grand-entrance'), coverZ = +(deckZ('boat', 161.7) + dome.rise + .6).toFixed(2);

const E = [];
const ev = (id, t, event, place, p, changes, source, status, builds, more = {}) => {
  const [a, b] = Array.isArray(t) ? t : [t, t], where = p ? put(p) : null, {sea, trim, ...rest} = more;
  E.push({id, minutes: a === b ? a : [a, b], clock: a === b ? clock(a) : [clock(a), clock(b)], ...(sea ? {model: seaAt(where)} : trim ? {model: trimAt(trim)} : {}), event, place, at: where, changes, source, status, builds: [builds].flat(), ...rest});
};
const BI = 'British inquiry ', US = 'US inquiry ';

// The ice and the engines
ev('bell', -.6, 'Three strokes on the crow\'s nest bell, telephone to the bridge', 'crow\'s nest', [217, 0, 37], 'sound; helm put over', BI + 'Hichens, Fleet; brief of bridge', 'measured', 'bridge');
ev('stop-light', -.1, 'Red stop light and telegraph ring in the stokeholds; dampers shut', 'boiler rooms', [192, 0, 'tankTop', 3], 'stokehold telegraphs show STOP, dampers close', BI + 'q1860-1867 Barrett', 'measured', ['bridge', 'machinery']);
ev('ice', 0, 'The berg opens narrow leaks along the starboard side, about eight seconds', 'forepeak to the bunker of boiler room 5', [215, -12, 3.5], 'about 1.1 m2 in narrow slits from the forepeak to x 183; plates start, no gash', BI + 'q20422, 20731, 20732 Wilding; Halpern, Trim and Heel', 'measured', ['water', 'hull']);
ev('ice-deck', 0, 'Ice falls on the forward well deck, starboard', 'forward well deck', [212, -8, 'C'], 'a few hundred pieces; they slide to starboard, then to port after about 01:15', BI + 'q4532 Shiers; q4847 Hendrickson', 'measured', 'damage');
ev('wt-doors', [0, .5], 'Twelve drop doors close on the tank top, bell first', 'bulkheads D to O', [131.674, -2.9, 'tankTop'], 'each door slides down in 25 to 30 s; bells from 10 s before', 'Shipbuilder 1911 p0217; brief of openings', 'sister', 'openings', {model: 0});
ev('jets', 0, 'Water through the side two feet over the plates', 'boiler room 6 and the starboard bunker of room 5', [184.5, -11.5, 2.4], 'jet in room 6; a jet like a fire hose in the bunker of 5', BI + 'q1868, 1917 Barrett', 'measured', 'water');
ev('engines-stop', 1.5, 'Main engines stop', 'engine room', [92, 0, 'tankTop', 2], 'cranks stop; turbine stops at 2', BI + 'q3720 Dillon; q3998-4002 Ranger', 'measured', 'machinery');
ev('engine-orders', [2, 6], 'Slow astern about 2 minutes, then ahead about 2, then stop for good', 'engine room and bridge', [92, 0, 'tankTop', 2], 'engines turn slowly, telegraphs follow', BI + 'q3722-3729 Dillon', 'unresolved', ['machinery', 'bridge'], {
  others: [{play: false, who: 'Scott', minutes: [10, 30], says: 'stop 10 to 15, slow ahead 10, stop 4 to 5, slow astern 5, stop', source: BI + 'q5609-5626'}, {play: false, who: 'Boxhall', says: 'full astern on the dial at the crash', source: BI + 'q15346-15355'}],
  why: 'Dillon stood at the engines themselves; Scott was in the turbine room, and his half hour of running would cover the time the officers were sounding her. Both have her go ahead slowly after the first stop. This differs from the bridge brief, which marks Scott.'});
ev('list-stbd', [5, 15], 'List of 5 degrees to starboard', 'whole ship', null, 'pose; hanging lamps, doors not hooked, water in basins', US + 'day 5 Hichens (p. 451)', 'measured', 'water', {note: 'The night as baked has 3 degrees at 5 min and none at 11.'});
ev('br6-out', [2, 15], 'Fires drawn in boiler room 6, then left', 'boiler room 6', [192, 0, 'tankTop', 1], 'furnaces dark from forward to aft and as water reaches the bars; steam and hiss', BI + 'q668e-680 Beauchamp; q1935 Barrett', 'measured', ['machinery', 'damage']);
ev('mail', [10, 30], 'Water in the mail room, then on G and at the F stair', 'hold 3', [206, -4, 'G'], 'mail bags float', BI + 'q15374 Boxhall; US p. 1042 Chambers', 'measured', ['water', 'damage']);
// Steam and light
ev('steam-roar', [5, 50], 'Boilers blow off steam, a roar that stops all talk', 'steam pipes of funnels 1, 2, 3', [F(1).x + 3.9, 0, F(1).z1], 'white plume and sound; strongest to 00:30', BI + 'q13797 Lightoller, q15576 Boxhall; report, 12:26 message; US day 4 Pitman p. 276; Beesley', 'measured', ['machinery', 'damage'], {note: 'The pipe on the forward funnel is named by Lightoller in the US inquiry.'});
ev('br5-dark', [10, 20], 'Lights go out in the stokeholds; lamps fetched; they come back', 'boiler room 5', [175, 0, 'tankTop', 3], 'stokehold circuits of rooms 5 and 6 at 0 for 10 min, then on', BI + 'q1987-2008 Barrett', 'measured', ['electrical', 'damage']);
ev('fans-stop', [15, 60], 'Forty-five fans stopped, stokeholds first', 'whole ship', null, 'fan sound and trembling end from forward to aft', BI + 'q4008-4033 Ranger', 'measured', ['ventilation', 'electrical']);
ev('f-doors', [15, 21], 'Two watertight doors on F shut by hand beside the Turkish bath', 'bulkhead F, F deck', [166.421, -6, 'F'], 'leaves shut and stay; key from the deck above', BI + 'q10909-10941 Wheat', 'measured', 'openings');
ev('br5-drawn', [20, 45], 'About 30 furnaces drawn in room 5', 'boiler room 5', [175, 0, 'tankTop', 1], 'furnaces dark one by one, steam', BI + 'q2005-2038 Barrett', 'measured', 'machinery');
ev('boats-swung', [20, 45], 'Boats uncovered and swung out', 'boat deck', [186, -13, 'boat'], 'covers off, davits turn', 'British report; runs/boats.json', 'measured', 'deckgear');
ev('cqd', 35, 'First call for help', 'wireless room', [178, 0, 'boat', 1.5], 'spark; lamp dips with the key only on its own circuit', 'British report', 'measured', 'bridge');
ev('doors-raised-fore', [45, 55], 'Watertight doors K, J, H, G raised by hand, for pumps', 'engine room to boiler room 4', [131.674, -2.9, 'tankTop'], 'four doors rise; fall again when .5 m of water lifts the float', BI + 'q3738-3801 Dillon', 'inferred', ['openings', 'water', 'machinery'], {why: 'The order is Dillon\'s, the minutes are not his.'});
ev('doors-raised-aft', [55, 65], 'Doors L, M, N, O raised and left up', 'turbine room to tunnels', [65.017, -4.2, 'tankTop'], 'four doors up to the end', BI + 'q5570-5604 Scott', 'measured', 'openings');
ev('poingdestre', 45, 'Seamen\'s wooden bulkhead bursts, water to the waist', 'E deck forward, port', [228, 5, 'E'], 'boarded wall goes over inward: 1.0 to 1.6 m of water on one side is enough for 25 mm boards', BI + 'q2843-2869 Poingdestre', 'measured', ['damage', 'water']);
ev('rockets', [65, 125], 'About eight rockets, one at a time', 'bridge wing, starboard', [189, -13, 'boat', 2], 'light over the ship, white stars, a report', BI + 'q15395 on Boxhall; US day 6 Rowe', 'measured', ['bridge', 'damage']);
ev('br5-rush', [60, 90], 'Rush of water between the boilers of room 5: the bunker door gives', 'boiler room 5, starboard forward', [182.5, -8, 'tankTop', 1], 'bunker door out; wave through the pass; one man lost', BI + 'q2038-2055, 2348 Barrett', 'unresolved', ['water', 'damage'], {why: 'Play the bunker door (3.2 m of head in the solver), not the bulkhead: Halpern argues the same, and Barrett had water already banked in that bunker.', model: 61});
ev('engine-room-left', [65, 100], 'Men sent up; the engine room is dry', 'engine room', [92, 0, 'tankTop', 2], 'nobody below but those at the dynamos', BI + 'q5638-5644, 5839 Scott; q3811 Dillon', 'unresolved', 'machinery', {why: 'Scott gives 00:45 in one place and 01:20 in another. Play 01:20: Dillon has the same.'});
ev('br4', [90, 102], 'Water comes up through the plates of room 4, slowly, no break seen', 'boiler room 4', [157, 0, 'tankTop', .7], 'last two lit boilers forward drawn: first loss of steam to the dynamos', BI + 'q3811, 3913 Dillon; q4248-4294 Cavell', 'measured', ['water', 'machinery'], {model: 126});
ev('list-port', [100, 145], 'List to port grows to about 10 degrees', 'whole ship', null, 'loose things cross to port; ports and doors to port go first', US + 'p. 677 Evans; Halpern; Rowe', 'measured', 'water');
ev('ports-open', [60, 130], 'Open side lights go under', 'C, D and E decks forward', [222, 10.5, 'D', 1.5], 'water by the open lights only: a shut light of 19 mm glass stands more than 20 m of water', 'brief of openings; tools/damage-loads.mjs', 'inferred', ['openings', 'water']);
ev('emergency-gates', [45, 60], 'Second-class emergency doors open from about 00:25, the rest from 00:40', 'E to B decks', [140, 10, 'E'], 'leaves open; B gates open', 'brief of openings', 'inferred', 'openings');
// Boats
const B = json('../runs/boats.json').boats;
for (const b of B) { const m = b.leaves?.studyMin; if (m === undefined || m === null) continue; ev('boat-' + b.id, m, `Boat ${b.id} leaves`, b.side, b.stowed.at, 'boat goes down the side; falls and arms stay out', 'runs/boats.json', b.leaves.status ?? 'unresolved', 'deckgear', {others: b.leaves.reportMin ? [{play: false, who: 'British report', minutes: b.leaves.reportMin}] : []}); }
if (E.some(e => e.id === 'boat-7')) E.find(e => e.id === 'boat-7').why = 'For all boats play the modern study: it fits the witnesses\' own intervals, and the report calls its times unreliable (boat 10: 30 minutes apart).';
// The end
ev('propellers', [125, 130], 'Propellers half out of the water', 'stern', [3, 0, 3.5], 'pose', 'Nichols, private letter, in Halpern', 'measured', 'water');
ev('scotland-road', [90, 130], 'Water runs aft along the working passage', 'E deck, port', [150, 8, 'E'], 'things in the passage float: stools, bedding, casks', BI + 'q6220-6225 Joughin; Wilding', 'measured', ['water', 'damage']);
ev('well-deck', [130, 142], 'Forward well deck awash', 'forward well deck', [212, 0, 'C'], 'hatch covers and loose wood lift', US + 'p. 524 Rowe; Bride', 'measured', 'water', {sea: true});
ev('red-lamps', [143, 147], 'Lamps on A deck forward turn red', 'A deck, port promenade', [190, 10, 'A', 2.3], 'boxes of A deck forward at half volts for their last two minutes; not the whole ship', US + 'day 10 Woolner', 'measured', ['electrical', 'lights', 'damage'], {why: 'Joughin and others still had good light at 02:15, so this was local: feeders in water. That joins electrical\'s mild fall of the main supply to Woolner\'s red.'});
ev('a-deck-water', [145, 148], 'Sea comes on A deck forward', 'A deck, port, forward', [192, 9, 'A'], 'deck chairs afloat', US + 'day 10 Woolner; ' + BI + 'q14023', 'measured', ['water', 'damage'], {sea: true});
ev('c-ports', [140, 148], 'Forecastle head going under', 'forecastle', [235, 0, 'C', 2.6], 'pose', US + 'p. 837 Bright', 'measured', 'water');
ev('china', [150, 157], 'China and glass go in the pantries, a long crash', 'D deck pantries and saloon; B and A pantries', [115, 0, 'D', 1], 'sets slide from shelves to port and forward; sound', 'Gracie quoting Woolner; boat 4; tools/damage-loads.mjs: china slides on bare wood at 11 degrees', 'inferred', 'damage', {trim: 7});
ev('volts', [145, 157], 'Supply sinks: steam is failing', 'whole ship', [61, 0, 'tankTop', 2], 'volts 1.0 to 02:05, .9 at 02:10, .75 at 02:14, .6 at 02:16, .5 at the break', US + 'day 14 Bride; day 7 Buley, Crowe', 'inferred', ['electrical', 'damage']);
ev('wireless-end', [152, 157], 'Last faint signals', 'wireless room', [178, 0, 'boat', 1.5], 'spark stops', '02:17 is the usual figure; I did not find it in the local inquiry texts. Last message taken down by Cottam: q17193', 'unresolved', 'bridge');
ev('bridge-under', [154, 156], 'Sea over the bridge; a wave runs aft along the boat deck', 'bridge', [192, 0, 'boat'], 'bridge front windows break inward; A and B float or wash off', BI + 'q14052 Lightoller; US p. 90', 'measured', ['water', 'bridge', 'damage'], {sea: true});
ev('house-glass', [155, 157], 'Windows of the officers\' house give', 'boat deck houses forward', [185, 6, 'boat', 1], 'panes go when the level outside is .9 m over the level inside (.5 to 1.4)', 'tools/damage-loads.mjs', 'inferred', 'damage', {sea: true});
ev('uptake', [155, 157], 'Air and warm water blow out of the forward fidley', 'casing 1, fore end', [189, 0, 'boat', 2], 'two or three gusts of spray', BI + 'q14057, 14098 Lightoller', 'measured', ['water', 'damage']);
ev('funnel-1', [156, 157], 'First funnel falls to starboard, across the water, with sparks and soot', 'funnel 1', [F(1).x, 0, F(1).z0], 'twelve guys part, port ones first; shell folds at the foot and falls to starboard and forward in 3 to 4 s; wave', BI + 'q14071-14079 Lightoller; Gracie', 'measured', ['damage', 'deckgear'], {sea: true, others: [{play: false, who: 'Thayer, 1940', says: 'the second funnel', source: 'through Halpern'}], why: 'Lightoller was beside it and looked at the others after. It fell with the list to port, away from the list, so push of water and the parting of the port guys must have led, not lean.', film: '2:35:54 (falls on swimmers, starboard)'});
ev('dome', [157, 158], 'Forward dome breaks, first the cover, then the dome', 'grand staircase', [161.7, 0, coverZ], 'cover panes at .4 m of water over them, dome within seconds; a fall of water, iron bars, plaster ring', 'ceilings #305; film 2:34:30-2:34:42', 'film', ['damage', 'ceilings', 'water'], {sea: true, note: 'No witness speaks of it. In the film it breaks before the funnel falls; by level the funnel foot goes first by a minute or two. The film order may be kept: the levels do not settle a minute.'});
ev('stair-floats', [157, 159], 'Grand staircase lifts out in rafts', 'grand staircase, A to D', [161, 0, 'B'], 'oak flights 1 to 3 m rise; bronze and iron sink', 'stairs #114; the well is empty on the wreck', 'inferred', ['stairs', 'damage']);
ev('break', [157, 158], 'The bottom fails, then she parts', 'from x 107.0 at the keel; clear of both halves between x 98.3 and 120', [106.985, 0, 0], 'see `break`', BI + 'q11501-11525 Symons, q4094-4174 Ranger, q3858-3885 Dillon, q6040-6069 Joughin; US Buley, Crowe, F. Evans, Bright, Moore, Osman; MFP 2009', 'measured', ['damage', 'hull'], {trim: 11, others: [{play: false, who: 'Lightoller q14074-14097, Beesley, Gracie', says: 'she went whole'}], why: 'The wreck settles it. Those who saw her whole were under her bow in the dark, or behind an oar.'});
ev('fore-dark', 157.5, 'All lamps forward of the break out at once', 'x over 98.3', [120, 0, 'B'], 'forward circuits cut', BI + 'q11512 Symons, q4114 Ranger', 'inferred', ['damage', 'electrical']);
ev('aft-lamps', [157.5, 159.5], 'After part still lit, going gradually', 'x under 98.3', [60, 0, 'C'], 'volts .5 to 0 over about 90 s, by distance from the board; one flash; emergency lamps last', BI + 'q4110-4156 Ranger; US Bright, Buley', 'unresolved', ['damage', 'electrical'], {others: [{play: false, who: 'Symons, Lightoller', says: 'dark as the bow went'}], why: 'Ranger was close, looked for it and told it step by step. An aft part lit for a minute and a half needs only the steam left in the pipes, or the emergency sets on D aft.', film: '2:40:44, dark in one second: overruled'});
ev('stern-level', [158, 159], 'Stern settles back almost level, then rests', 'stern', [40, 0, 'B'], 'piece turns from about 11 degrees to about 0 to 3 in 15 to 20 s; a wave', BI + 'q4117 on Ranger; US F. Evans, Buley', 'measured', 'damage', {others: [{play: false, who: 'Buley, Evans', says: 'four to five minutes afloat'}], why: 'Two to three minutes (Symons) fits 02:20.'});
ev('stern-up', [159, 160], 'Stern fills, lists to port, turns and stands up', 'stern', [20, 0, 'B'], 'steep, not proved upright; funnel 4 falls as the piece tilts', BI + 'q6052-6074 Joughin; US Evans; Lightoller', 'unresolved', 'damage', {film: '2:40:34 on: upright and a stop; overruled only as to the angle before the break'});
ev('gone', [160, 161], 'Stern goes under', 'stern', [0, 0, 'B'], 'sea closes; grey vapour; cork, chairs, casks', 'British report 02:20; Gracie; Hagan', 'measured', ['damage', 'water']);
E.sort((a, b) => [a.minutes].flat()[0] - [b.minutes].flat()[0]);

const doc = {
  note: 'Made by fresh/crew/tools/damage-night.mjs. minutes: after 23:40, ship\'s time. model: minutes at which the night as baked reaches the same state, null if never. others: accounts not to be played, kept. status as in the crew README; the sort of evidence is the best one for the event, not for every figure in it.',
  clock: 'Everything is a function of night time or of the level at a place. Where `model` differs from `minutes`, hang the event on the state (level, trim), not the clock, until the night is baked again.',
  doors: {
    'drop doors D to J (E, F, D pair)': [[0, 'shut in 27.5 s'], ['end', 'shut']], 'drop doors K J H G': [[0, 'shut'], [45, 'raised, one after another, to 55'], ['float .46-.61 m', 'fall again']], 'drop doors L M N O': [[0, 'shut'], [55, 'raised to 65'], ['end', 'open']],
    'hand doors on F at bulkhead F, two': [[0, 'open'], [15, 'shut by 21'], ['end', 'shut']], 'other hand doors, 18': [['all night', 'open; the one on E port at K half shut at about 100']], 'iron door on E at x 204.7': [['all night', 'shut']],
    'emergency doors': [[0, 'shut'], [45, 'second class open'], [60, 'all open']], 'Bostwick gates on B': [[0, 'shut'], [60, 'open']],
    'cabin and room doors': [[0, 'shut'], ['by table of openings', 'left open, .75 to 1'], ['level difference', 'burst: thrown in .3 s along the flow']], 'bunker doors': [[0, 'as left'], ['3.2 m of head', 'burst']], 'side lights': [[0, 'one fixed list, 18% open'], ['end', 'same: shut ones do not break']], 'gangway doors': [['all night', 'shut; D port forward opened late is said, not proved']],
    rule: 'State from night time alone, so seeking either way is right. A walker may open any door the night has not fixed. Sources and minutes: runs/openings.json and briefs/openings.md.', status: 'inferred',
  },
  supply: {volts: [[0, 1], [145, 1], [150, .9], [154, .75], [156, .6], [157.5, .5]], local: 'a box whose feeder is wetted falls from the main volts to .5 over 2 min, then 0', atBreak: {fore: 0, aft: [[157.5, .5], [158.2, .42], [159, 0]], emergency: [[157.5, 1], [159.3, .6], [159.5, 0]]}, boxes: 'runs/damage-circuits.json', status: 'inferred', why: 'Steam ends, not dry dynamos: room 1 cold, two boilers in room 4 lost at about 100 min, four in room 2 left. Dillon q3945-3955.'},
  break: {
    cue: {minutes: 157.5, orTrim: 11}, keel: put([106.985, 0, 0]), frame: '25A', hinge: put([102.7, 0, 'B']), pieces: [{id: 'stern', x: [-10, 98.3]}, {id: 'middle', x: [98.3, 120], note: 'room 1, its five boilers, funnel 3, the fore end of the engine room; goes to pieces'}, {id: 'bow', x: [120, 260]}, {id: 'double bottom, two pieces', x: [93.3, 113.4]}],
    steps: [[0, 'tank top and bottom buckle at 25A; first report'], [3, 'side plates tear upward from the bilge, both sides; decks leave the side at the beam brackets'], [8, 'C deck and the doubled strake; B deck last; she hangs on it as on a hinge; all lamps forward out'], [15, 'stern almost level; aerial and funnel 4\'s forward guys part'], [20, 'bow drops away under, steeper; middle falls'], [60, 'stern\'s open end draws under'], [120, 'stern steep, turning, list to port'], [160, 'gone']],
    angle: '10 to 15 degrees (Halpern; Long 2005; MFP says 15 to 17)', order: 'unresolved (#46): bottom first by the MFP and the bent keel; Cameron since 2012 has it from the top. Bottom first is played: the S-bent keel bar is a thing, the other is a reading.', status: 'inferred',
  },
  events: E,
};
writeFileSync(at('../runs/night.json'), JSON.stringify(doc, null, 1) + '\n');
console.log(E.length, 'events'); for (const e of E) console.log(`${[e.clock].flat().join('-').padEnd(12)} model ${String(e.model ?? '').padEnd(6)} ${e.id.padEnd(20)} ${JSON.stringify(e.at)}`);
