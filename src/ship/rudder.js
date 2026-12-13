import {readings} from './sternReadings.js';
import decision from '../../data/accepted/stern-study.json' with {type:'json'};
import {SHIP} from './shipDef.js';
import {trial,stages,ruler} from './sternStudy.js';

// shipDef retains the before-review geometry for comparison. Recompile
// the accepted trace from its native measurements and the calibrated keel.
if(decision.status!=='approved'||decision.approval?.unit!=='stern-study'||
    decision.approval.scope!==decision.scope||decision.approval.revision!==decision.revision||
    decision.applied?.scope!==decision.scope||decision.applied.blade!=='profile'||
    !stages.every(({id})=>decision.confirmed.includes(id))){
  throw Error('Missing approved stern study');
}
// The subsequent decision on the launch comparison supersedes only the
// lower outline. Keep the original five-check decision reproducible.
export const lowerInk=[[309,817],...readings.book.blade,[495,1290],[513,1294.5],[526,1296],[548,1296.8]];

// Shape-preserving cubic Hermite interpolation. Sample through each ink
// reading, including the nearly horizontal return beneath the lowest hinge.
function smooth(rows){
  const dz=rows.slice(1).map((p,i)=>p[1]-rows[i][1]);
  const slopes=dz.map((h,i)=>(rows[i+1][0]-rows[i][0])/h);
  const tangent=rows.map((_,i)=>{
    if(!i)return slopes[0];
    if(i===dz.length)return slopes.at(-1);
    const a=slopes[i-1],b=slopes[i];
    if(a*b<=0)return 0;
    const p=2*dz[i]+dz[i-1],q=dz[i]+2*dz[i-1];
    return (p+q)/(p/a+q/b);
  });
  const result=[rows[0]];
  dz.forEach((h,i)=>{
    const [x,z]=rows[i],next=rows[i+1][0];
    for(let j=1;j<12;j++){
      const t=j/12,u=1-t;
      result.push([x+(next-x)*t*t*(3-2*t)+h*t*u*(u*tangent[i]-t*tangent[i+1]),z+t*h]);
    }
    result.push(rows[i+1]);
  });
  return result;
}
export function manualBlade(base=trial,rule=ruler('book')){
  const lower=lowerInk.map(p=>rule.read(p));
  const upper=base.slice(0,-1).filter(([,z])=>z>lower[0][1]);
  const foot=base.at(-1);
  if(upper.length<3||lower.at(-1)[1]<=foot[1]||lower.some(([x,z],i)=>x>=foot[0]||i&&z>=lower[i-1][1]))
    throw Error('rudder/lower blade · X/Z outside mounting edge or vertical limits');
  return [...upper.slice(0,-1),...smooth([upper.at(-1),...lower]),foot];
}
export const rudder={...SHIP.appendages.rudder,outline:manualBlade()};
