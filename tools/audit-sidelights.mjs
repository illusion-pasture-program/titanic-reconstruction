// Compare the untouched print on the old elastic grid, the calibrated
// elevation, and the section-led model. No edits to any registration.
import {readFileSync} from 'node:fs';
import {metres} from '../alignment/network.mjs';
import {meshMap} from '../alignment/registration.mjs';
import {previousGrid} from '../alignment/profile-datum.mjs';
import {sidelights} from '../src/ship/sidelights.js';
import {previousDeckZ,deckZ} from '../src/ship/hull.js';
import plans from '../evidence/plans/index.json' with {type:'json'};

const grid=previousGrid('profileIII',readFileSync('data/evidence/profileIII-before-macro.i16'));
const rows=sidelights().filter(p=>!p.mirrored).map(p=>{
  const [x0,z0]=meshMap(grid,...metres(plans.plans.profileIII,[p.u,p.v]));
  const [x,z]=p.ink;
  return {...p,oldX:x0,oldZ:z0,oldHeight:z0-previousDeckZ(p.d,x0),
    measured:z-deckZ(p.d,x),dx:p.x-x,dz:p.z-z};
});
const cm=x=>Math.round(100*x);
function stats(data){
  const sorted=data.slice().sort((a,b)=>a-b);
  return [sorted[0],sorted[sorted.length>>1],sorted.at(-1)].map(cm).join(' / ');
}
if(process.argv.includes('--json'))console.log(JSON.stringify(rows));
else{
  console.log('Plate III · heights relative to the respective side deck · min / median / max cm');
  console.table(Object.entries(Object.groupBy(rows,p=>p.row)).map(([row,pts])=>({
    row,count:pts.length,previous:stats(pts.map(p=>p.oldHeight)),calibrated:stats(pts.map(p=>p.measured)),
    model:stats(pts.map(p=>p.h)),difference:stats(pts.map(p=>p.dz))
  })));
  console.log('Maximum x difference',cm(Math.max(...rows.map(p=>Math.abs(p.dx)))),'cm');
  console.log('Beyond station ties',rows.filter(p=>p.extrapolated).map(p=>p.id).join(', '));
  console.log('Over 30 cm vertical',rows.filter(p=>Math.abs(p.dz)>.3).map(p=>p.id).join(', '));
}
