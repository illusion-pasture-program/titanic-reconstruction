// On which decks the first-class passages have their new walls, lamps and straps (passage-walls.mjs). A deck comes in when its
// runs are laid out of sight, for the walls do not hide what still hangs before them.
//
//   FRESH_PASSAGE=new   all of them      FRESH_PASSAGE=off   none      FRESH_PASSAGE=B,C   those
const ALL = ['A', 'B', 'C', 'D', 'E'], READY = ['B'] /* its runs went in on 31 December */, asked = process.env.FRESH_PASSAGE;
export const DECKS = asked === 'new' ? ALL : asked === 'off' ? [] : asked ? asked.split(',') : READY;
export const newOn = d => DECKS.includes(d);
