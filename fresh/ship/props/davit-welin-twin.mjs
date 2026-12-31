// Welin double-acting davit, twin: one frame with two arms, between two boats,
// and one crank put in gear with either. Sizes and evidence:
// crew/props/davit-welin.md. The drawing: _davit-welin.mjs.
import {draw, drive, joints, common} from './_davit-welin.mjs';

const works = drive('twin');
export default {
  ...common, name: 'davit-welin-twin', label: 'Welin double-acting quadrant davit, twin frame',
  budget: 17000, // two arms, two screws: less than two singles
  works, joints: joints('twin'),
  // The points are where the parts stood in the photograph: its arms lean 10 and
  // 12 degrees and stand three teeth farther inboard on the rack than Fig. 1.
  photos: [
    {file: 'evidence/magazine/figures/p0330_fig_143.jpg', crop: [680, 20, 1660, 1490], note: 'Olympic 1911, before painting; Type DA2 of the maker', light: 'day', shift: true,
      points: [[1.08, .456, 1.37, 855, 972], [1.08, .456, 1.07, 855, 1078], [1.08, -.384, 1.37, 758, 965], [1.08, -.384, 1.07, 758, 1060], [-.026, .28, 1.06, 1198, 1058], [-.585, .957, 4.211, 1513, 62], [-.743, -.957, 4.187, 1216, 240], [.822, .157, .656, 894, 1220], [-.571, .271, .294, 1300, 1272], [-1.0, .145, 1.18, 1400, 1042], [-.9, .145, 1.29, 1362, 1002], [1.07, .375, .03, 840, 1450], [1.07, -.375, .03, 745, 1396]]},
    {file: 'found/stairs/rau-olympic-boat-deck.jpg', crop: [3380, 1300, 3800, 2480], note: 'Olympic, June 1911', light: 'day'},
    {file: 'evidence/video-every-picture/sources/st0393__commons.jpg', crop: [1050, 200, 1280, 640], note: 'Titanic, 11 April 1912', light: 'day'}],
  draw: (g, p) => draw(g, p, 'twin', works),
};
