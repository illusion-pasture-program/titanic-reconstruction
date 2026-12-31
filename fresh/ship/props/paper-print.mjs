// A printed sheet that hangs upright: pinned to a board, or behind glass in a frame. The words of
// every one are in _papers.mjs, the setting in _type.mjs, the letters on the sheet of paper-print.py.
// Axes: x out of the wall, y to the right of who faces it, z up; origin at the middle of the foot.
import {setType} from './_type.mjs';
import {paper} from './_papers.mjs';

export default {
  name: 'paper-print', label: 'Printed notice',
  evidence: 'Words: _papers.mjs, a source to each. Type: Old Standard (OFL), after the Modern faces of the time, as on the receipt printed for Titanic (found/purser/titanic_pursers_receipt.jpg)', status: 'inferred',
  note: 'No notice that hung in Titanic is known word for word. Each sheet is either the company’s own words of 1911 or composed by us from the law and the inquiry; crew/props/paper-print.md says which.',
  mount: 'wall', budget: 700, wear: 1, material: 'store/paper-white',
  // `pins`: two at the head. `frame`: breadth of a wooden frame round it, in metres. `askew`: hung a little out of true, in radians.
  options: {form: 'plain', doc: 'valuables', pins: true, frame: 0, wood: 'store/mahogany', askew: 0},
  forms: {near: {with: {form: 'near'}, at: 2.2, budget: 2100}, far: {with: {form: 'far'}, at: 6, budget: 140}},
  joints: {}, look: [0, 0, .13], photos: [], moving: {},
  draw(g, p) {
    const {form, doc, pins, frame, wood, askew} = p.with, d = paper(doc), w = d.w / 1000, h = d.h / 1000, c = Math.cos(askew), n = Math.sin(askew), out = frame ? .006 : .0004; g.step = 9;
    g.at({X: [1, 0, 0], Y: [0, c, n], Z: [0, -n, c], o: [out, 0, 0], flip: false}, () => {
      setType(g, p, d, {form});
      if (pins && !frame && form !== 'far') { g.mat('store/brass-lacquered'); for (const s of [-1, 1]) g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [.0002, s * (w / 2 - .009), h - .009], flip: false}, () => g.turn([[.0045, 0], [.0045, .0015], [.0004, .0035]], 8)); }
    });
    if (!frame) return;
    const F = frame, line = form === 'far' ? [[0, F], [.018, F * .6], [.006, 0]] : [[0, F], [.014, F], [.018, F * .74], [.014, F * .32], [.006, 0]], ring = e => [[-w / 2 - e, -e], [w / 2 + e, -e], [w / 2 + e, h + e], [-w / 2 - e, h + e], [-w / 2 - e, -e]];
    g.mat(wood); g.loft(line.map(([x, e]) => ring(e).map(([y, z]) => [x, y, z])), {creaseCol: [0, 1, 2, 3, 4], both: true});
  },
};
