import {interpolate,macroReceipt} from '../../alignment/profile-datum.mjs';
import {bulkhead,levelZ} from './structures.js';

// The two runs bracketing the apparent jog are different physical levels.
// Preserve their native pixels. The horizontal survey uses neither shelf.
export const sections={
  profile:{name:'NARA',window:[3640,3060,1120,1040],top:[[4155,3340],[4156,3479],[4200,3480],[4200,3580]],
    bottom:[[4200,3579],[4200,3678],[4158,3677],[4159,3790]],face:4200},
  profileIII:{name:'1911 · Plate III',window:[2770,2030,1120,1010],top:[[3280,2310],[3283,2437],[3322,2437],[3322,2535]],
    bottom:[[3322,2535],[3322,2622],[3286,2622],[3289,2740]],face:3322}
};
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
export const readings=Object.entries(sections).map(([key,s])=>{
  const {stations,keel,scale}=macroReceipt.calibrated[key];
  const fromInk=([u,v])=>[interpolate(stations,u),(interpolate(keel,u)-v)/scale];
  const [x,high]=fromInk(s.top[2]),[,low]=fromInk(s.bottom[1]);
  return {name:s.name,x,high,low,upper:fromInk(s.top[1])[0],lower:fromInk(s.bottom[2])[0]};
});
const station=bulkhead('M').x;
const offset=mean(readings.map(p=>p.x))-station;
const below=levelZ('orlop',station)-mean(readings.map(p=>p.low));
export function wallSection({x=station,level=d=>levelZ(d,x),dx=offset,drop=below}={}){
  const top=level('F'),bottom=level('orlop')-drop,e=level('E'),g=level('G');
  if(![x,dx,drop,top,bottom,e,g].every(Number.isFinite)||dx<0||!(e>top&&top>g&&g>bottom&&bottom>0))
    throw Error('M / switchboard · check longitudinal offset and vertical deck order');
  const path=[[x,e],[x,top],[x+dx,top],[x+dx,bottom],[x,bottom],[x,bottom-1.6]];
  return {path,dx,drop,top,bottom,g,x};
}
export const questions=[
  {id:'top',title:'Upper corner',question:'Does the wall turn right at F deck in both drawings?',
    hint:'Follow the black wall down from above. Look for the short horizontal ledge between the orange marks.',
    yes:'Confirm right turn',no:'I see a different path',
    detail:'NARA labels the turbine space to the right. Plate III draws the wall with dashes. The orange path links the upright above F to the edge beside the switchboard. The dashed grey guide shows where a straight wall would continue.'},
  {id:'bottom',title:'Lower corner',question:'Does the wall turn left under the switchboard and continue down?',
    hint:'Start at the right edge of the orange path. Follow the ledge left to the black vertical stroke below it.',
    yes:'Confirm left turn',no:'I see a different path',
    detail:'The lower upright returns close to the upper wall’s station on both sections. The shelf appears lower than our general orlop flat. The preview keeps the drop local to this section. The full breadth and the connection to the flat are still open.'}
].map(q=>({...q,panels:Object.entries(sections).map(([key,s])=>{
  const [,a,b]=s[q.id];return [key,s.name,(a[0]+b[0])/2,(a[1]+b[1])/2];
})}));
