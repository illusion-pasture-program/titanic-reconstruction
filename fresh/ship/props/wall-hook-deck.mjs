// The hook on the wall of the officers' house, forward of each window that a photograph
// shows: st0286 and st0288 (Titanic, to port, 1.7 mm to a dot) and st0403 (to starboard,
// three). A thick casting: a plate with round ends, .085 high and some .02 thick, from whose
// middle a stout arm stands straight out and ends in a blunt knob; from the knob the horn
// goes up. On the forward hook to port it stands free, on the after one it leans back to the
// head of the plate. What hung on them no picture shows.
//
// Metres. x out of the wall, y along it, z up; the origin on the wall behind the middle.
const IRON = 'store/iron-japanned~2', range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);

export default {
  name: 'wall-hook-deck', label: 'Iron hook on the wall of a deck house',
  evidence: 'st0286, st0288 and st0403 (Titanic)', status: 'photograph', note: 'Breadth of the plate by proportion.',
  mount: 'wall', up: 1.57, budget: 420, wear: 1, material: IRON,
  // `closed`: the horn leans back to the plate. `pale`: painted over with the wall, as on
  // the house of funnel 4 (st0394). `bent`: no plate, a rod bent flat against the wall, as
  // on the wind screen of the second-class entrance (Rau, Olympic): arm .034 long to an eye,
  // stem .045, open curl.
  options: {hand: 1, pale: false, bent: false, closed: false}, look: [.02, 0, 0],
  draw(g, p) {
    const h = p.with.hand; g.mat(p.with.pale ? 'store/gloss-white~1' : IRON);
    if (p.with.bent) {
      g.tube([[0, .024, .026], [.012, .024, .026]].map(([x, y, z]) => [x, y * h, z]), .0065, 10, {caps: true});
      g.tube([[.024, .026], [-.004, .028], [-.0095, .024], [-.009, .014], [-.0055, -.012], [-.006, -.017], [-.013, -.021], [-.0165, -.027], [-.013, -.033], [-.004, -.0345], [.012, -.033]].map(([y, z]) => [.008, y * h, z]), u => .0036 - .0008 * u, 8, {caps: true});
      return;
    }
    const r = .0145, ring = e => [...range(0, Math.PI, 8).map(t => [(r - e) * Math.cos(t), .0425 - r + (r - e) * Math.sin(t)]), ...range(Math.PI, 2 * Math.PI, 8).map(t => [(r - e) * Math.cos(t), -.0425 + r + (r - e) * Math.sin(t)])], at = (x, e) => ring(e).map(([y, z]) => [x, y, z]);
    g.loft([at(0, 0), at(.013, 0), at(.018, .003), at(.020, .008)], {closeU: true}); g.fill(ring(.008), ([y, z]) => [.020, y, z], {step: .5});
    g.tube([[.012, 0, 0], [.050, 0, 0], [.056, 0, 0], [.060, 0, 0]], t => t < .6 ? .0085 : t < .9 ? .0115 : .007, 10, {caps: true});
    g.tube(p.with.closed ? [[.052, 0, .004], [.040, 0, .020], [.018, 0, .034]] : [[.052, 0, .004], [.054, 0, .020], [.055, 0, .040]], t => .0075 - .002 * t, 8, {caps: true});
  },
};
