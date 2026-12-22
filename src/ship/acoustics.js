import {clearFraction} from './floodDoors.js';
import {atmosphere} from './ventilation.js';
import {unit,ramp} from './services.js';

// Local propagation on the actual hydraulic graph, at audio control rate.
// Track independent paths through connected water and the air above it.
// The hull carries low frequencies even through seated steel doors.
export function soundField(map,run,pose,here,p,right,leaves,under){
  const out={air:0,water:0,hull:0,fan:0,steam:0,pump:0,airPan:0,waterPan:0,plantPan:0};
  if(!here)return out;
  const queue=[[here,1,under?1:.22,0]],seen=new Set(),visited=new Set([here.i]);
  const plant=pose.systems;
  const project=(x,y,dist)=>((x-p.x)*right[0]-(y-p.y)*right[2])/(dist+.8);
  const depth=c=>pose.load(c.i)/c.area;
  for(let k=0;k<queue.length&&k<96;k++){
    const [c,air,water,n]=queue[k];
    const d=Math.hypot(p.x-c.x,p.y-c.y,p.z-c.bed);
    const source=air/(1+.026*d*d),pan=project(c.x,c.y,d);
    const bank=c.d==='tankTop'&&/^Boiler room [1-6]$/.test(c.name)?+c.name.at(-1):0;
    const steam=bank&&plant?source*plant.heat[bank]*(.05+.45*plant.relief+.7*ramp(depth(c))):0;
    const suction=pose.pump?.(c.i)??0;
    const pump=source*Math.sqrt(suction*80);
    out.steam+=steam;out.pump+=pump;
    out.plantPan+=pan*(steam+pump);
    for(const e of c.edges){
      if(seen.has(e.i)||!e.h||e.lid||e.burst&&pose.time<run.burst[e.i])continue;
      seen.add(e.i);
      const dist=Math.hypot(p.x-e.x,p.y-e.y,p.z-e.sill);
      if(dist>26)continue;
      const bias=project(e.x,e.y,dist);
      const q=Math.abs(pose.discharge(e.i));
      const bulk=e.gate?clearFraction(e.gate,pose.time):1;
      const leaf=leaves?.fraction(e)??1;
      const clear=bulk*(e.kind==='door'?.075+.925*leaf:1);
      const floor=e.kind==='floor';
      const energy=Math.min(1.5,Math.sqrt(q*9))*(floor?.18:1);
      const intensity=energy/(1+.14*dist*dist);
      const wa=air*clear*intensity;
      const ww=water*bulk*intensity;
      out.air+=wa;out.airPan+=wa*bias;
      out.water+=ww;out.waterPan+=ww*bias;
      out.hull+=energy/(1+.016*dist*dist);
      const j=e.a===c.i?e.b:e.a;
      if(n>=7||j<0||visited.has(j)||!bulk)continue;
      const peer=map.cells[j];
      const a=depth(c)+c.bed-e.sill,b=depth(peer)+peer.bed-e.sill;
      const dry=1-ramp(Math.max(a,b)/(e.vertical?.15:e.h));
      const wet=ramp(Math.min(a,b)/.09);
      const nextAir=air*clear*dry*(floor?.9:.61);
      const nextWater=water*bulk*wet*(floor?.96:.81);
      if(Math.max(nextAir,nextWater)<.012)continue;
      queue.push([peer,nextAir,nextWater,n+1]);visited.add(j);
    }
  }
  const air=atmosphere(run,pose,here);
  out.fan=unit((air?.speed??0)*1.1);
  out.airPan/=out.air+.04;out.waterPan/=out.water+.04;out.plantPan/=out.steam+out.pump+.04;
  return out;
}
