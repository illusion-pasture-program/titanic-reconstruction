import {levels} from '../ship/envelope.js';
import {deckOf} from '../ship/interdeckSurvey.js';
import {deckName} from '../ship/interdeck.js';

export function planSheets(maps){
  return levels.slice().reverse().flatMap(d=>[d,'nara-'+d.toLowerCase()].filter(k=>maps[k]));
}

// Step by physical deck, skipping alternate scans of the same floor.
export function adjacent(sheets,sheet,step){
  const d=levels[levels.indexOf(deckOf(sheet))+step];
  const nara=d&&'nara-'+d.toLowerCase();
  return sheet.startsWith('nara-')&&sheets.includes(nara)?nara:sheets.find(k=>deckOf(k)===d);
}

export function thirdPlan(sheets,q){
  return adjacent(sheets,q.readings[1].sheet,1)??adjacent(sheets,q.readings[0].sheet,-1);
}

export function planView(q,sheet){
  const m=q.readings.find(r=>r.sheet===sheet);
  const footprint={p:[...q.corners,q.corners[0]]};
  const base={sheet,at:[q.x,q.y],width:q.across?6.4:Math.max(5.4,q.length+3.4)};
  // Only the actual source sheets carry readings. A different deck or
  // source shows a locator, never invented treads or an uphill arrow.
  if(!m)return {...base,context:true,marks:[{...footprint,ref:true}],label:'Dashed · same position only'};
  const trace=m.trace??m.p;
  return {...base,marks:[{p:[...trace,trace[0]]}],projection:[footprint],peak:m.gap,
    label:m.trace?'E · combined bank':(deckOf(sheet)===q.from?'Lower · ':'Upper · ')+deckName(deckOf(sheet)),
    fitLabel:m.trace?'Blue · inferred lane':null};
}
