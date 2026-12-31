// The water closet of the second and third class and the crew: Shanks's one-piece pan "Pacific", with
// a broad flat rim, round before and square behind. One lies on the sea bed beside the wreck.
// crew/props/wc-pacific.md.
import {closet, lever, seat, joints, moving, SOIL as S0} from './_closet.mjs';

const round = Array.from({length: 25}, (_, i) => { const q = (i / 24 - .5) * Math.PI; return [.432 + .222 * Math.cos(q), .190 * Math.sin(q)]; });
const S = {
  metal: 'store/gunmetal', rim: [.428, .226, .184, 2.05, 7, .030], hole: [.448, .128, .108, 2],
  ware: [[S0, .155, .118, 0, 3.4], [S0, .155, .118, .018, 3.4], [S0, .146, .109, .025, 3.4], [S0 + .002, .122, .094, .060, 2.8], [S0 + .006, .110, .088, .110, 2.4], [S0 + .014, .112, .092, .180, 2.3], [S0 + .034, .134, .112, .250, 2.2, 2.6], [S0 + .062, .172, .144, .320, 2.1, 3.6], [S0 + .078, .204, .168, .362, 2.05, 5.5]],
  far: [0, 1, 4, 6, 8], sharp: [1, 2], bolts: [[.128, .062, .024], [.128, -.062, .024], [-.120, .070, .024], [-.120, -.070, .024]],
  seat: {wood: 'store/mahogany-dark', thick: .022, hole: [.432, .138, .118, .108], line: [[.190, -.165], [.300, -.186], ...round, [.300, .186], [.190, .165]], corners: [[.190, -.165], [.190, .165]], buffers: [[.560, .085], [.380, .150]]},
};
export default {
  name: 'wc-pacific', label: 'Water closet, second and third class', status: 'measured', ship: 'Titanic', mount: 'floor',
  evidence: 'A pan of Shanks and Co. marked "Pacific" on the sea bed at the wreck (titanic-references/other/gaps-wash/pacific.jpg); round dark seats: Gothland, 1911 (goth.png)',
  note: 'Seen on the wreck: one piece of white ware, broad flat rim, round front, square back. That it stood in the second and third class and with the crew is inferred. Seat after Gothland, valve after the first class of Olympic. Sizes inferred, by the height of a seat.',
  budget: 3500, wear: 1, solid: true, material: 'store/porcelain', options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 10000}, far: {with: {form: 'far'}, at: 6, budget: 700}},
  joints, moving, look: [.35, 0, .36],
  photos: [{file: 'other/gaps-wash/pacific.jpg', crop: [500, 250, 900, 620], note: 'The wreck, sea bed', light: 'day'}, {file: 'other/gaps-wash/goth.png', note: 'Gothland, 1911', light: 'day'}],
  draw(g, p) { const {form} = p.with; closet(g, form, S); lever(g, p, form, S); seat(g, p, form, S); },
};
