import {flights} from './flights.js';
// March out from a real approach, past the first and last risers. Check
// walking in both directions because the support selection is directional.
export function traversals(model,nav){
  const checks=[];
  for(const c of flights(model))for(const [i,f] of c.flights.entries()){
    const [a,b]=f.start,[x,y]=f.finish,length=Math.hypot(x-a,y-b);
    const dx=(x-a)/length,dy=(y-b)/length;
    for(const dir of [1,-1]){
      const d=dir>0?c.from:c.to,start=dir>0?f.start:f.finish,h=dir>0?f.lo:f.hi;
      const u=start[0]-dir*dx*.26,v=start[1]-dir*dy*.26;
      const floor=nav.at(u,v,d);
      const p=nav.next({z:floor&&Math.abs(floor.z-h)<.45?floor.z:h},u,v);
      const q=p&&nav.move(p,dir*dx*(length+.52),dir*dy*(length+.52),false);
      const gap=q?Math.hypot(q.x-(u+dir*dx*(length+.52)),q.y-(v+dir*dy*(length+.52))):length+.52;
      const entry=p&&dir*(f.treads[dir>0?0:f.treads.length-1].z-p.z);
      const exit=q&&dir*(q.z-f.treads[dir>0?f.treads.length-1:0].z);
      const ok=!!q&&gap<.005&&Math.abs(entry)<.27&&Math.abs(exit)<.27;
      const backstep=ok&&Math.min(entry,exit)<-.05;
      checks.push({id:c.name,from:c.from,to:c.to,flight:i,dir,p,q,gap,entry,exit,ok,backstep});
    }
  }
  return checks;
}
