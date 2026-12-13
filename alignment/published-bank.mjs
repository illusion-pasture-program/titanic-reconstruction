import {fullAlignment as prior} from './published-junctions.mjs';
import {structureModel} from '../src/ship/structureModel.js';
import {LayoutConflict,macroFrame} from '../src/ship/relativeLayout.js';
import {bankChecks} from '../src/review/forwardBank.js';
import receipt from '../data/accepted/forward-bank.json' with {type:'json'};
import survey from '../data/evidence/forward-bank.json' with {type:'json'};

if(receipt.status!=='approved'||receipt.approval?.unit!=='forward-bank'||
   receipt.approval.scope!==receipt.scope||receipt.approval.draftVersion+1!==receipt.version||
   receipt.revision!==survey.revision||!bankChecks.every(q=>receipt.confirmed.includes(q.id)))
  throw Error('Check forward stair approval');

const avg=(a,b)=>(a+b)/2;
const at=(k,i,j=1)=>survey.data[k][i].points[j].xyz;
const gap=(k,i)=>at(k,i)[0]-at(k,i,0)[0];
const nose=avg(at('upper',0)[0],at('upper',1)[0]);
// Longitudinal dimensions from the elevation. The printed rectangles
// change length even on the two ends of a single rise. Keep them as checks.
const off=(at('pair',0)[1]-at('pair',1)[1])/2;
const inside=-at('inside',0)[1];
const single=k=>at(k,1,0)[1]-at(k,1,2)[1];
const footWidth=avg(single('near'),single('far'));
export const bankDimensions={
  gap:avg(gap('upper',0),gap('upper',1)),run:avg(at('feet',0)[0],at('feet',1)[0])-nose,
  off,width:2*(off-inside),footWidth,footOff:-(inside+footWidth/2),
  footGap:gap('lowest',0),footRun:at('lowest',1)[0]-at('lowest',0)[0]
};

export function fitBank(model,hatch,frame=macroFrame()){
  const v=model.values,b=bankDimensions;
  const x=hatch.b+b.gap,shift=b.footGap-b.gap;
  const path='C-B / No. 2 hatch / forward third-class stairs';
  if(!Number.isFinite(x)||!(b.run>0&&b.footRun>0&&x>hatch.b&&x+shift>hatch.b&&
    Math.max(x+b.run,x+shift+b.footRun)<frame.station('B')))
    throw new LayoutConflict(path,'X','Outside hatch to bulkhead B interval');
  if(!(b.width>=b.footWidth&&inside>0))throw new LayoutConflict(path,'Y','Check inboard edge');
  const fitted=structureModel({},model.id,{...v,
    bank:{...v.bank,x,off:b.off,width:b.width,run:b.run},
    foot:{...v.foot,shift,off:b.footOff,width:b.footWidth,run:b.footRun}
  },frame);
  for(const f of fitted.flights)if(!(f.high>f.z))throw new LayoutConflict(path+'/'+f.key,'Z','Deck rise lost');
  if(!(fitted.gap>0))throw new LayoutConflict(path,'Y','Outside hull');
  return fitted;
}

export function fullAlignment(...args){
  const result=prior(...args);
  const model=result.structures?.find(m=>m.id==='forward-third');
  const hatch=result.structures?.find(m=>m.id==='forward-hatches')?.cuts.find(c=>c.key==='h2'&&c.d==='C');
  if(!model||!hatch)return result;
  const bank=fitBank(model,hatch);
  // Freeze the old registration and distinguish those constraints from
  // the current model targets. The revised readings never pull the paper.
  const update=c=>{
    if(!c.id.startsWith('ink.forward-third.'))return c;
    const t=bank.readings[c.deck][Number(c.id.split('.').at(-1))];
    return {...c,comparison:true,hold:true,registrationTarget:c.anchor.value,anchor:{axis:t.axis,value:t.target}};
  };
  const traces=bankChecks.flatMap(q=>q.panels.map((p,i)=>{
    const {d,points}=survey.data[q.id][i];
    return {sheet:d,id:'forward-bank.'+q.id,role:'stair and hatch comparison',raw:p[5].trace,xyz:points.map(pt=>pt.xyz)};
  }));
  const previous=result.structuralReadings;
  return {...result,structures:result.structures.map(m=>m===model?bank:m),
    stairControls:result.stairControls.map(update),structureControls:result.structureControls.map(update),
    structuralReadings:{...previous,traces:[...previous.traces,...traces],bankScope:receipt.scope,bankDimensions}};
}