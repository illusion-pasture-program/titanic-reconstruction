import {hydroHull} from '../ship/floodHydro.js';
import {floodLayout} from '../ship/floodDoors.js';
import {hydraulicInput} from '../ship/hydraulicRun.js';
import {hydraulicMap} from './hydraulicMap.js';

// Cache just the last completed calculation. Switching viewpoint and
// rewinding never rebuild or advance any hydraulic state.
let last;
export async function calculateFlood(model,panels,key,signal,report){
  if(last?.model===model&&last.key===key)return last;
  report('Indexing the ship’s openings…');
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  if(signal.aborted)return;
  last=null;
  const hull=hydroHull({layout:floodLayout(model,panels)});
  const map=hydraulicMap(model,panels,hull,key);
  const worker=new Worker(new URL('./floodWorker.js',import.meta.url),{type:'module'});
  const run=await new Promise((resolve,reject)=>{
    signal.onabort=()=>{worker.terminate();resolve();};
    worker.onmessage=({data})=>{
      if(data.error)reject(Error(data.error));
      else if(data.run)resolve(data.run);
      else report('Following water through the ship · '+Math.round(data.value*100)+'%');
    };
    worker.onerror=event=>reject(Error(event.message||'Flood calculation failed'));
    worker.postMessage(hydraulicInput(hull,map));
  }).finally(()=>{signal.onabort=null;worker.terminate();});
  if(signal.aborted||!run)return;
  map.gates.forEach((g,i)=>Object.assign(g,run.gates[i]));
  return last={model,key,hull,map,run};
}
