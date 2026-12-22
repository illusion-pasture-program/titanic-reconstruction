import {SHIP} from './shipDef.js';

// Account times are for the sequence panel. Only the end of the
// intact-hull reconstruction limits the length of the calculation.
export const structuralFailure=158*60;
export const milestones=[
  [20,'Mail room filling below G'],
  [40,'No. 2 hold reported above E'],
  [100,'Slight water reported under No. 4 floor'],
  [125,'Forward well deck awash'],
  [130,'Forecastle head close to the sea'],
  [145,'Water reaching forward A deck'],
  [157,'Water over the bridge'],
  [structuralFailure/60,'Electrical power lost']
];
export const collisionTime=23*3600+40*60;
// A three-second step moves the hand about one pixel on the 512px dial.
export function dialMinutes(seconds){
  return ((collisionTime+3*Math.floor(seconds/3))%(12*3600))/60;
}
export function shipTime(seconds){
  const t=(collisionTime+Math.floor(seconds))%86400;
  return [Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':');
}

// Legacy walk pins extend past 02:18. Recover the nearest forward
// freeboard using sampled levels from the old free-equilibrium solve.
// This conversion is for bookmarks only. The hydraulic clock never uses it.
export function bookmarkTime(seconds,run){
  if(seconds<=structuralFailure)return seconds;
  const old=[[9600,19.10],[12000,20.84],[14400,22.28],[15600,22.93],
    [16589,23.66],[16676,24.34],[16751,25.59],[16833,27.50],[16890,28.84],[16976,39]];
  const j=old.findIndex(([t])=>t>=seconds);
  if(j<1||!run)return structuralFailure;
  const [t,h]=old[j-1],[end,z]=old[j];
  const target=h+(z-h)*(seconds-t)/(end-t);
  let best=Infinity,match=run.end;
  for(const p of run.frames){
    const error=Math.abs(p.d+p.sx*(237-SHIP.lengthBP/2)-target);
    if(error<best){best=error;match=p.time;}
  }
  return match;
}
