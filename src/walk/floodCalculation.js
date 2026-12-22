import {loadRoutes,population} from './population.js';
import {hydroHull} from '../ship/floodHydro.js';
import {floodLayout} from '../ship/floodDoors.js';
import {hydraulicInput} from '../ship/hydraulicRun.js';
import {hydraulicMap} from './hydraulicMap.js';
import {hashHydraulicInput,unpackFloodRun} from './floodCache.js';

// Cache just the last completed calculation. Switching viewpoint and
// rewinding never rebuild or advance any hydraulic state.
let last;
export async function calculateFlood(model,panels,key,signal,report,isolateAt=Infinity,nav){
  if(last?.model===model&&last.key===key&&last.run.isolateAt===isolateAt)return last;
  report('Indexing the ship’s openings…');
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  if(signal.aborted)return;
  last=null;
  const hull=hydroHull({layout:floodLayout(model,panels)});
  const map=hydraulicMap(model,panels,hull,key);
  const input=hydraulicInput(hull,map);
  const routes=key==='ship'?loadRoutes().catch(error=>{console.warn('Population unavailable',error);return null;}):null;

  let run=null;
  // The optional 152 MiB local cache would cost more to download than to solve here.
  if(import.meta.env?.DEV&&key==='ship'&&isolateAt===Infinity&&typeof fetch==='function'){
    try{
      const hash=hashHydraulicInput(input,isolateAt);
      const res=await fetch('/flood-ship.bin',{signal,cache:'no-cache'});
      if(res.ok){
        run=unpackFloodRun(await res.arrayBuffer(),hash);
        if(!run)console.info('Flood cache mismatch. Expected inputs',hash);
        else console.info('Using prepared flood run',hash);
      }else console.info('Flood cache unavailable',res.status);
    }catch(e){
      if(signal.aborted)return;
      console.warn('Could not unpack the prepared flood run',e);
    }
  }

  if(!run){
    const worker=new Worker(new URL('./floodWorker.js',import.meta.url),{type:'module'});
    run=await new Promise((resolve,reject)=>{
      signal.onabort=()=>{worker.terminate();resolve();};
      worker.onmessage=({data})=>{
        if(data.error)reject(Error(data.error));
        else if(data.run)resolve(data.run);
        else report('Following water through the ship · '+Math.round(data.value*100)+'%');
      };
      worker.onerror=event=>reject(Error(event.message||'Flood calculation failed'));
      worker.postMessage({input,isolateAt});
    }).finally(()=>{signal.onabort=null;worker.terminate();});
  }
  if(signal.aborted||!run)return;
  map.gates.forEach((g,i)=>Object.assign(g,run.gates[i]));
  const paths=await routes;
  if(signal.aborted)return;
  const company=paths?population(model,paths,map,run,nav):null;
  return last={model,key,hull,map,run,company};
}
