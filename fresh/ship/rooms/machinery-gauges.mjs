// The starting platform between the engines: telegraphs, handling gear, gauges,
// clock and counters; and `gaugeOn`, a lettered gauge anywhere in these rooms.
//
// No picture of the starting platform of Olympic or Titanic is known. What it
// must have held is taken from the engines themselves: pressures to be read at
// each stage of each engine (The Shipbuilder 1911: boilers 215 lb, 9 lb absolute
// to the turbine, 28 1/2 in of vacuum), and its manner from Aquitania, 1914. The
// receiver pressures between those are inferred.
import {place, mix} from '../core.mjs';
import {plate} from '../props/_engine-letters.mjs';
import {bar} from './machinery-kit.mjs';

const PI = Math.PI;
// An object of its own, so that its hand moves (owner's note 104). It cannot be set down inside a
// kind, whose copies are all one stiff piece: whoever sets the kind down puts the gauge on it.
export const gaugeOn = (g, [x, y, z], turn, more) => g.put('prop/engine-gauge', x, y, z, turn, {with: {cock: false, ...more}});
// Scales in use, each named once. `of`: what it measures, a quantity of ship/engine-state.mjs, which
// is the one source of what they all show.
const STEAM = {of: 'boiler', says: 'STEAM', lo: 0, hi: 300, by: 50, value: 210, red: 215}, HP = {...STEAM, of: 'hp', value: 202}, IP = {of: 'ip', says: 'I.P. CHEST', lo: 0, hi: 120, by: 20, parts: 4, value: 78}, LP = {of: 'lp', says: 'L.P. CHEST', unit: 'VACUUM IN.|LB', lo: -30, hi: 45, by: 15, parts: 3, value: 10}, OUT = {of: 'exhaust', says: 'EXHAUST', unit: 'LB ABSOLUTE', lo: 0, hi: 30, by: 5, value: 9}, VACUUM = {of: 'vacuum', says: 'VACUUM', unit: 'INCHES', lo: 0, hi: 30, by: 5, value: 28.5};
export {STEAM, VACUUM};
// Upper row and lower row of each board, as the reader has them from left to right.
export const BOARDS = {
  fore: [[['PORT H.P.', HP], ['PORT I.P.', IP], ['PORT L.P.', LP], ['PORT EXHAUST', OUT]], [['STARBOARD H.P.', HP], ['STARBOARD I.P.', IP], ['STARBOARD L.P.', LP], ['STARBOARD EXHAUST', OUT]]],
  aft: [[['MAIN STEAM PORT', {...STEAM, of: 'main'}], ['MAIN STEAM STARBOARD', {...STEAM, of: 'main'}], ['AUXILIARY STEAM', {...STEAM, of: 'auxiliary', hi: 200, by: 25, value: 100, red: 120}], ['TURBINE', {...OUT, of: 'turbine'}]], [['CONDENSER PORT', VACUUM], ['CONDENSER STARBOARD', VACUUM], ['FEED HEATER', {of: 'heater', says: 'STEAM', lo: 0, hi: 30, by: 5, value: 5}], ['FEED PUMPS', {...STEAM, of: 'feed', says: 'WATER', value: 225, red: ''}]]],
};
const COLS = [-.54, -.18, .18, .54], ROWS = [.235, -.215];

export function boardKind(s) {
  s.kind('machinery/gauge-board', {material: 'store/iron-japanned', evidence: 'The Shipbuilder 1911, Plates VII and VIII, for the starting platform between the engines; Aquitania, 1914, for gauges in rows on a dark plate', status: 'inferred', label: 'Gauge board'}, g => { // faces +x; its foot-pipes go down the pillar .19 behind
    g.step = .4; g.mat('store/iron-japanned'); g.box([0, -.75, -.72], [.010, .75, .45], {step: .4});
    for (const [a, b] of [[[.010, -.75, -.72], [.022, -.71, .45]], [[.010, .71, -.72], [.022, .75, .45]], [[.010, -.71, .41], [.022, .71, .45]], [[.010, -.71, -.72], [.022, .71, -.68]]]) g.box(a, b, {bevel: .003}); // edge bars
    g.mat('store/iron-oily'); for (const y of [-.73, .73]) for (let i = 0; i < 8; i++) g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [.022, y, mix(-.68, .41, i / 7)], flip: false}, () => g.turn([[.010, 0], [.007, .005], [0, .007]], 8));
    // A pipe from the back of every cock, gathered to the pillar and down it.
    g.mat('store/copper-dull'); COLS.forEach((y, i) => ROWS.forEach((z, j) => { const k = i * 2 + j - 3.5, Y = k * .021, X = -.19 + Math.sqrt(.178 ** 2 - Y * Y) + .008, z0 = z - .11 * 1.07 - .114, x = -.014 - j * .015; g.tube([[.001, y, z0], [x, y, z0], [x, y, -.66], [x, y * .6, -.80], [X, Y, -1.0], [X, Y, -1.97]], .0065, 6); }));
    g.mat('store/iron-oily'); for (const z of [-1.20, -1.50]) g.box([-.035, -.10, z - .015], [-.001, .10, z + .015], {bevel: .004});
    // Where they pass the spreading foot of the pillar and go under the plates they have a cast
    // cover, with a nut for each pipe: without it they seemed to stop on the foot. Inferred.
    g.box([-.075, -.112, -1.97], [.030, .112, -1.70], {bevel: .008}); g.box([-.075, -.125, -1.715], [.040, .125, -1.695], {bevel: .004});
    g.mat('brass'); for (let k = -3.5; k < 4; k++) { const Y = k * .021, X = -.19 + Math.sqrt(.178 ** 2 - Y * Y) + .008; g.at(place(X, Y, -1.695, 0), () => g.turn([[.0100, 0], [.0100, .014], [.0070, .018]], 6)); }
  });
}
// All that hangs on the pillar at x, with its floor at FL. `m` gives the turn.
export function boards(g, x, FL) {
  const zc = 5.40;
  for (const [key, q] of [['fore', 1], ['aft', -1]]) {
    const o = x + q * .19, turn = q > 0 ? 0 : PI; g.put('machinery/gauge-board', o, 0, zc, turn);
    const at = (y, z, out = .010) => [o + q * out, q * y, zc + z];
    BOARDS[key].forEach((row, j) => row.forEach(([name, more], i) => { g.put('prop/engine-gauge', ...at(COLS[i], ROWS[j]), turn, {with: {R: .11, ...more}}); g.at(place(...at(COLS[i], ROWS[j] + .178), turn), () => plate(g, name, 0, 0, .0125, 0)); }));
    g.put('prop/engine-clock', ...at(0, .45 + .26, .0), turn, {}); g.mat('store/iron-japanned'); g.box([x + q * .165, -.10, zc + .47], [o, .10, zc + .95], {bevel: .004, step: .4});
    ['PORT', 'STARBOARD'].forEach((name, i) => { const y = i ? .36 : -.36; g.put('prop/engine-counter', ...at(y, -.555), turn, {with: {of: i ? 'starboard' : 'port'}}); g.at(place(...at(y - .22, -.555), turn), () => plate(g, name, -.055, 0, .0125, 0)); });
  }
  // Two clips round the pillar carry both boards.
  g.mat('machBed'); for (const z of [-.42, .30]) for (const y of [-.19, .19]) g.box([x - .19, y - .012, zc + z - .035], [x + .19, y + .012, zc + z + .035], {bevel: .004}); void FL; void bar;
}
