// Detect internal trim or deck skins protruding through the black topsides.
import spec from '../data/evidence/reconcile-spec.json' with {type:'json'};
import {compileWalk} from '../src/walk/assembly.js';
import {levelBatch,floorBatch} from '../src/walk/core.js';
import {shellBreadth} from '../src/ship/sidelights.js';
import {deckZ,xFwd,xAft} from '../src/ship/hull.js';
import {interiorFinish} from '../src/walk/finishes.js';
import {Batch} from '../src/walk/batch.js';

const {model,panels}=await compileWalk(spec);
const leaks=[];
let count=0;
const finish=Batch.prototype.finish;
try{
  // Inspect generated triangle vertices without creating a WebGL context.
  Batch.prototype.finish=function(){return this;};
  for(const f of model.ship.floors.filter(f=>['C','D','E','F','G'].includes(f.d))){
    const {cut,top}=interiorFinish(model,model.houses[f.d],{},{add(){}});
    for(const batch of [cut,top,levelBatch(model,f.d,panels),floorBatch(model,f)])for(const [material,q] of batch.groups){
      for(let i=0;i<q.pos.length;i+=3){
        const x=q.pos[i],y=q.pos[i+1],z=q.pos[i+2];
        if(z<10||z>deckZ('C',x)+.73)continue;
        count++;
        const error=Math.max(Math.abs(y)-shellBreadth(x,z),xAft(z)-x,x-xFwd(z));
        if(error>.009)leaks.push({d:f.d,material,x,y,z,error});
      }
    }
  }
}finally{Batch.prototype.finish=finish;}
console.log(count,'vertices checked,',leaks.length,'over 9 mm outboard');
if(leaks.length){console.table(leaks.sort((a,b)=>b.error-a.error).slice(0,8));process.exitCode=1;}
