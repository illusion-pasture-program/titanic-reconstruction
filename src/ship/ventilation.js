import {clearFraction} from './floodDoors.js';
import {pocketHead,atmospheric} from './airPocket.js';
import {line} from './floodHydro.js';
import {unit,ramp} from './services.js';
import {outage} from './fireWatch.js';

// Merge artificial floor cuts. Keep doors, vertical trunks and steel as
// separate air paths, so a sealed room cannot borrow a neighbour's fan.
export function airMap(cells,links){
  const group=Int32Array.from(cells,(_,i)=>i);
  function root(i){
    while(group[i]!==i)i=group[i];
    return i;
  }
  for(const e of links)if(e.kind==='floor'&&!e.gate&&e.a>=0&&e.h>0)group[root(e.b)]=root(e.a);
  const ids=new Map(),zones=[];
  const index=Int32Array.from(cells,(c,i)=>{
    const key=root(i);
    if(!ids.has(key)){
      ids.set(key,zones.length);
      zones.push({volume:0,outside:false,bank:0,engine:false,vents:[],last:0});
    }
    const j=ids.get(key),z=zones[j];
    z.volume+=c.cap;
    if(c.weather)z.outside=true;
    if(c.d==='tankTop'){
      if(/^Boiler room [1-6]$/.test(c.name))z.bank=+c.name.at(-1);
      if([4,5].includes(c.zone>>1))z.engine=true;
    }
    return j;
  });
  const paths=[],ports=[];
  for(const e of links){
    if(!e.h||e.lid||e.kind==='bilge')continue;
    if(e.a<0){
      if(e.kind==='rim')zones[index[e.b]].outside=true;
      else {zones[index[e.b]].vents.push(ports.length);ports.push(e);}
    }else if(index[e.a]!==index[e.b])paths.push(e);
  }
  return {index,zones,paths,ports};
}

export function airHistory(map,run){
  const {cells}=map,{index,zones,paths,ports}=airMap(cells,map.links);
  const n=zones.length,stride=4,step=Math.max(1,Math.round(6/run.dt));
  const size=run.frames.length,frames=Math.ceil((size-1)/step)+1;
  const samples=new Uint8Array(n*stride*frames),bubbles=new Float32Array(ports.length*frames);
  const array=()=>new Float64Array(n);
  const temp=array(),smoke=array(),rh=array(),water=array(),pressure=array(),draft=array();
  const heat=array(),vapour=array(),soot=array(),mix=array();
  zones.forEach((z,i)=>{
    temp[i]=z.outside?0:z.bank?z.bank===1?23:39:z.engine?32:18;
    smoke[i]=z.bank&&z.bank!==1?.057:0;
    rh[i]=z.outside?.79:z.bank?.4:.54;
  });
  for(let k=0;k<frames;k++){
    const at=Math.min(k*step,size-1),f=run.frames[at],s=f.services;
    const dt=k?f.time-run.frames[(k-1)*step].time:0;
    water.fill(0);pressure.fill(0);draft.fill(0);
    for(let j=0;j<f.loads.length;j++){
      const i=run.active[j],c=cells[i],v=f.loads[j],z=index[i];
      water[z]+=v;
      if(v>.975*c.cap)pressure[z]=Math.max(pressure[z],pocketHead(c,v,f.time));
    }
    heat.fill(0);vapour.fill(0);soot.fill(0);mix.fill(0);
    for(let i=0;i<n;i++){
      const z=zones[i],bank=z.bank;
      const flow=dt?Math.max(0,(water[i]-z.last)/dt):0;
      z.last=water[i];
      const fraction=unit(water[i]/z.volume),wet=ramp(fraction*12);
      const outageNow=bank===5&&f.time>=outage.start&&f.time<outage.end;
      const fan=outageNow?0:s.fan*(bank?1-ramp(s.depth[bank]/2):1);
      const fresh=z.outside?1:(bank||z.engine?.019:.0018)*fan*(1-fraction);
      const fire=bank?s.heat[bank]:0;
      const draw=bank===5&&run.historical&&f.time>outage.end?
        ramp((f.time-outage.end)/120)*Math.exp(-(f.time-outage.end)/730):0;
      const mist=fire*(wet*(1-fraction)+draw);
      const normal=z.outside?0:bank?20+19*fire:z.engine?17+15*s.bus:12+6*s.bus;
      const cooling=wet*(.33+.63*fraction);
      const delta=1-Math.exp(-dt*(fresh+.002+.023*cooling));
      temp[i]+=delta*((normal+11*mist)*(1-cooling)-temp[i]);
      rh[i]+=delta*((z.outside?.79:bank?.4:.54)+wet*.45+mist*.72-rh[i]);
      smoke[i]+=delta*(fire*.06+mist*.16-smoke[i]);
      draft[i]=fresh*40+Math.min(4,flow/(.08+z.volume*.002));
      if(!z.vents.length||flow<=0)continue;
      // Displaced air must overcome the outside pressure at the upper
      // lip. Route the gas through dry portions only, sharing the flow.
      const head=Math.max(pressure[i],atmospheric*flow*dt/Math.max(.1,z.volume-water[i]));
      let total=0;
      for(const j of z.vents){
        const e=ports[j],c=cells[e.b],top=e.sill+e.h;
        const sub=line(f,e.x,e.y)-top;
        const level=c.bed+(f.loads[run.index[e.b]]??0)/c.area;
        if(sub>=head||level>=top)continue;
        const area=e.width*Math.min(e.h,top-level);
        const capacity=.62*area*Math.sqrt(2*9810*Math.max(0,head-Math.max(0,sub))/1.25);
        total+=capacity;
        if(sub>.005)bubbles[k*ports.length+j]=capacity;
      }
      if(total>flow)for(const j of z.vents)bubbles[k*ports.length+j]*=flow/total;
    }
    const level=i=>cells[i].bed+(f.loads[run.index[i]]??0)/cells[i].area;
    for(const e of paths){
      if(e.burst&&f.time<run.burst[e.i])continue;
      const a=index[e.a],b=index[e.b],open=e.gate?clearFraction(e.gate,f.time):1;
      if(!open)continue;
      const above=Math.max(level(e.a),level(e.b))-e.sill;
      const area=open*e.width*(e.vertical?1-ramp(above/.08):Math.max(0,e.h-Math.max(0,above)));
      if(area<=0)continue;
      const q=area*(.09+.044*Math.sqrt(Math.abs(temp[a]-temp[b]))+.07*Math.abs(draft[a]-draft[b]));
      heat[a]+=q*temp[b];heat[b]+=q*temp[a];
      vapour[a]+=q*rh[b];vapour[b]+=q*rh[a];
      soot[a]+=q*smoke[b];soot[b]+=q*smoke[a];
      mix[a]+=q;mix[b]+=q;
    }
    for(let i=0;i<n;i++){
      const z=zones[i];
      if(mix[i]&&!z.outside){
        const fraction=1-Math.exp(-dt*mix[i]/Math.max(z.volume*.16,z.volume-water[i]));
        temp[i]+=fraction*(heat[i]/mix[i]-temp[i]);
        rh[i]+=fraction*(vapour[i]/mix[i]-rh[i]);
        smoke[i]+=fraction*(soot[i]/mix[i]-smoke[i]);
      }
      const j=(k*n+i)*stride;
      samples[j]=Math.round(255*unit(temp[i]/64));
      samples[j+1]=Math.round(255*unit(rh[i]));
      samples[j+2]=Math.round(255*unit(smoke[i]));
      samples[j+3]=Math.round(255*unit(draft[i]/5));
    }
  }
  return {index,samples,bubbles,ports:ports.map(e=>e.i),n,step:step*run.dt,frames,end:run.end};
}

function sample(data,values,time,width,j){
  time=Math.max(0,Math.min(time,data.end));
  const k=Math.min(data.frames-1,Math.floor(time/data.step)),a=k*width+j;
  if(k===data.frames-1)return values[a];
  const t=(time-k*data.step)/Math.min(data.step,data.end-k*data.step);
  return values[a]+(values[a+width]-values[a])*t;
}
export function atmosphere(run,pose,c){
  const data=run.air;
  if(!c||!data)return;
  const read=i=>sample(data,data.samples,pose.time,data.n*4,data.index[c.i]*4+i)/255;
  return {temperature:64*read(0),humidity:read(1),smoke:read(2),speed:5*read(3),
    pressure:pocketHead(c,pose.load(c.i),pose.time)*9.81};
}
export function escapedAir(data,time,j){
  return sample(data,data.bubbles,time,data.ports.length,j);
}
