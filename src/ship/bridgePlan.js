import {accommodation} from './accommodation.js';
import {bridgeForward,bridgeSuites} from './bridgeCabins.js';
import {bridgeFurniture} from './bridgeFurniture.js';
import {bridgeDining} from './bridgeDining.js';
import {LayoutConflict} from './relativeLayout.js';
import photo from '../../data/evidence/bridge-lights.json' with {type:'json'};

// Perspective in the longitudinal plane. Sight the centres of three
// existing windows. Other openings are comparisons, never constraints.
// This also tests spacing within groups, whose counts use the photo.
export function sight(U,V,W,a,b,c){
  const k=(W-V)/(V-U)*(b-a)/(c-b);
  return u=>((W-u)*a+k*(u-U)*c)/((W-u)+k*(u-U));
}
export function bridgeLightChecks(plan){
  const marks=[...photo.cafe,...photo.suites,...photo.broad,...photo.forward];
  const row=plan.openings.filter(o=>o.axis==='X'&&o.k<-13&&o.type==='window').sort((a,b)=>a.centre-b.centre);
  if(row.length!==marks.length)throw new LayoutConflict('B/starboard windows','X','Changed count. Reassess the photograph.');
  const ties=[0,photo.cafe.length+6,marks.length-1];
  const station=sight(...ties.map(i=>marks[i]),...ties.map(i=>row[i].centre));
  return row.map((o,i)=>{
    const x=station(marks[i]);
    return {owner:o.owner.id,u:marks[i],control:ties.includes(i),station:x,model:o.centre,delta:o.centre-x};
  });
}

export function bridgePlan(m,frame){
  const builder=accommodation(m,'B',frame);
  const fore=bridgeForward(builder),mid=bridgeSuites(builder);
  const aft=bridgeDining(builder,mid);
  bridgeFurniture(builder,mid,aft);
  const plan=builder.finish();
  plan.photo=bridgeLightChecks(plan);
  plan.side={a:aft.dining.a,b:fore.elbow.a};
  return plan;
}
