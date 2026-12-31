// Hand 3, `pencil`: after the form of the message "Sir Cosmo and Lady Duff
// Gordon saved", sent from Carpathia on 17 April 1912 (from the British
// inquiry's papers, no. 41; sold by RR Auction, lot 321). The auction names
// Harold Cottam as the operator; who held the pencil is not known. Drawn new.
//
// His habits: a school hand at speed, leaning far over and joined throughout;
// small round bodies, long loops; L and D lie on a small loop, S climbs in from
// the left; a last n or a swings up and over. The line is soft and grey.
import type {Hand} from './write.ts';
import {office} from './office.ts';

const OVER = '.72 .02 .94 .3 1.2 .86 1.44 .96 1.56 .7';

export const pencil: Hand = {
  name: 'pencil', slant: 29, figSlant: 22, gap: .1, space: 1.5, wide: 1.7, figSize: 1.2, figWide: 1.0, figGap: .16, tall: 1.1, capWide: 1.05, loops: 1.0, tails: 1.05, nib: {hair: .11, shade: .045, tight: 1.0, even: .14},
  jitter: .045, drift: .08, lift: .02, fade: .22, size: 2.4, pencil: true, rhythm: .2, lean: 3, climb: .0,
  low: {
    ...office.low,
    i: [{k: '0 .94! -.01 .25 .12 0 .28 .12 .5 .42', adv: .66, late: ['.22 1.62*1.6 .3 1.4*1.6']}],
    f: [{k: '.2 1.2 .34 2.0 .24 2.3 .06 1.9 -.02 .0 -.06 -1.1! .02 -.3 .06 .02! .24 .1 .5 .4', adv: .72}],
    n: [office.low.n[0], {k: '.0 .95! .0 .4 .02 .02! .1 .5 .32 .88 .52 .86 .56 .5 .6 .1 .74 0 .92 .14 1.1 .42', adv: 1.2}],
    m: [office.low.m[0]],
    r: [office.low.r[0], {k: '.0 .96! .01 .4 .02 .02! .08 .5 .24 .94! .36 .78 .7 .86', adv: .9, high: true}],
  },
  after: {},
  last: {
    ...office.last,
    a: [{k: '.06 .62 .3 .97 .56 .86! .28 .97 .02 .42 .2 .02 .48 .4 .64 .97! .62 .25 ' + OVER, adv: 1.3}, office.last.a[0]],
    n: [{k: '-.02 .9 .05 .84 .03 .4 .0 0! .06 .46 .24 .82 .46 .93 .58 .74 .56 .2 ' + OVER, adv: 1.3}, office.last.n[0]],
    d: [{k: '.06 .62 .3 .96 .56 .84! .28 .95 .02 .42 .2 .02 .48 .4 .66 1.2 .7 2.0! .64 1 .62 .22 .74 .02 1.0 .3 1.2 .62', adv: 1.16}],
    r: [{k: '.0 .98! .02 .02! .12 .48 .34 .92! .5 .8 .86 .96', adv: .8}],
    f: [{k: '.2 1.2 .34 2.0 .24 2.3 .06 1.9 -.02 .0 -.06 -1.0! .02 -.3 .06 .02! .26 .3 .4 .7 .3 .84 .4 .6 .74 .8', adv: .76}],
    y: [{k: '0 .94! -.01 .25 .13 0 .4 .4 .6 .94! .56 0 .46 -.9 .16 -1.26 .0 -.9 .5 -.1 .9 .5', adv: 1.0}],
  },
  caps: {
    ...office.caps,
    C: [{k: '-.2 1.4 .1 1.8 .5 2.1 .66 2.3 .4 2.2 .1 1.3 .1 .3 .4 .0 .74 .14 1.0 .44', adv: 1.16, join: true}, office.caps.C[2]],
    D: [{k: '.4 1.9! .3 1.0 .16 .16 -.1 .06 -.2 .26 .1 .24 .5 .02 1.1 .5 1.3 1.3 1.0 1.94 .4 2.1 -.04 1.8', adv: 1.56}],
    L: [{k: '.1 1.5 .5 1.8 .74 2.4 .54 2.6 .3 2.1 .2 .9 .02 .14 -.34 .02 -.3 .26 .1 .14 .5 .0 .8 .1 1.04 .4', adv: 1.2, join: true}],
    G: [office.caps.G[0]],
    N: [office.caps.N[1], office.caps.N[2]],
    S: [{k: '-1.0 .2 -.5 .5 .3 1.5 .56 2.1 .44 2.3 .3 1.9 .42 1.1 .4 .3 .1 .02 -.2 .16 .1 .2 .6 .1 .96 .42', adv: 1.1, join: true}, office.caps.S[0]],
  },
  figs: office.figs,
  signs: office.signs,
};
