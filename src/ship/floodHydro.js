// Body coordinates, SI. x forward from AP, y port, z above keel.
// All free surfaces have z = level + sx*(x-mid) + sy*y.
import {SHIP} from './shipDef.js';
import {X_STERN,X_BOW,halfBreadth,hullTop,deckZ} from './hull.js';
import {bulkheadTop,bulkheadX,tankTopZ,flatZ} from './structures.js';
import {doorTimeline,clearFraction,wallStation,trunkAt} from './floodDoors.js';

export const mid=SHIP.lengthBP/2;
export const rho=1.025; // tonnes / m³
const load=SHIP.hydrostatics.april14;
// Wilding deposition, flooding-plan allowances. Tanks and tunnels assumed.
const permeability={tank:.94,hold:.75,boilers:.8,machinery:.8,tunnel:.85};
export const damageCases={
  // The inquiry compares the initial No. 5 bunker leak to a three-inch
  // deck hose. Its equivalent area is an estimate, not a surveyed tear.
  ship:{title:'Six forward spaces',holes:{A:.06,B:.14,C:.29,D:.31,E:.26,F:Math.PI*(.0762/2)**2}},
  contained:{title:'Two forward holds',holes:{B:.14,C:.29}},
  aft:{title:'Aft machinery',holes:{M:.36}}
};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const line=(p,x,y,h=p.d)=>h+p.sx*(x-mid)+p.sy*y;

// Split the reconstructed hull into vertical prisms. Preserve disjoint
// spans (shaft aperture), tumblehome, the double bottom and the F/G steps.
// The same prisms integrate displacement and the moving water load.
export function hydroHull({heads=SHIP.bulkheads,dx=2,strips=12,dz=.07,layout}={}){
  const ends=[X_STERN,...heads.map(b=>b.x),X_BOW];
  const bays=SHIP.compartments.map((b,i)=>{
    if(!(ends[i+1]>ends[i])||b.aft!==(heads[i-1]?.id??null))
      throw Error('Flood / '+b.name+' / X · invalid bulkhead order');
    const x0=ends[i],x1=ends[i+1];
    const rims=Array.from({length:8},(_,j)=>{
      const x=x0+(x1-x0)*(j+.5)/8,z=hullTop(x);
      return {x,z,y:halfBreadth(x,z)};
    });
    return {...b,i,x0,x1,rims,perm:permeability[b.use]};
  });
  const walls=heads.map(b=>{
    const z=bulkheadTop(b),x=bulkheadX(b,z);
    return {id:b.id,x,z,y:.73*halfBreadth(x,z),lower:b.x,step:deckZ('F',b.x)-.05,
      throat:layout?.throats.find(t=>t.ref===b.id),shoulders:b.id==='M'?layout?.shoulders:null,
      shoulderTop:deckZ('G',b.x)};
  });
  const all=[],zones=bays.flatMap(b=>[-1,1].map(side=>({b,side,spans:[],cap:0})));
  const cuts=[...new Set([...ends,...walls.map(w=>w.x),...(layout?.gates??[]).filter(g=>g.vertical).map(g=>g.x),
    ...(layout?.shaft??[]).map(s=>s.a)])].sort((a,b)=>a-b);
  for(let j=1;j<cuts.length;j++){
    const count=Math.ceil((cuts[j]-cuts[j-1])/dx),step=(cuts[j]-cuts[j-1])/count;
    for(let k=0;k<count;k++){
      const x=cuts[j-1]+(k+.5)*step,top=hullTop(x);
      const i=ends.findIndex(u=>u>x)-1,upper=walls.filter(w=>w.x<x).length;
      const division=i===upper?top:deckZ('F',x)-.05;
      const n=Math.ceil(top/dz),dh=top/n;
      const beam=Array.from({length:n},(_,m)=>halfBreadth(x,(m+.5)*dh));
      const dy=Math.max(...beam)/strips;
      if(!dy)continue;
      for(let l=0;l<strips;l++){
        const y=(l+.5)*dy,area=step*dy,floor=tankTopZ(x,y)??0;
        let start=null;
        for(let m=0;m<=n;m++){
          if(beam[m]>y){start??=m*dh;continue;}
          if(start===null)continue;
          const end=m*dh;
          for(const side of [-1,1]){
            const span={x:x-mid,y:y*side,a:area,lo:start,hi:end};
            all.push(span);
            function store(index,lo,hi){
              if(lo>=hi)return;
              const z=zones[2*index+(side>0?1:0)];
              const mail=z.b.aft==='D'?flatZ('orlop',x):null;
              if(mail!=null&&lo<mail&&hi>mail){
                store(index,lo,mail);lo=mail;
              }
              const a=area*(mail!=null&&lo>=mail?5/6:z.b.perm);
              z.spans.push({...span,a,lo,hi});z.cap+=a*(hi-lo);
            }
            const shaft=layout?.shaft.find(s=>x>=s.a&&x<s.b&&y<s.w);
            const low=Math.max(floor,start,shaft?.top??0);
            const w=walls[i],aft=walls[i-1];
            const lip=w?.throat&&x>=w.throat.a&&span.y>w.throat.lo&&span.y<w.throat.hi;
            const shoulder=aft?.shoulders&&x<wallStation(aft,span.y,low);
            const roof=lip?w.throat.top:shoulder?aft.shoulderTop:low;
            if(roof>low)store(i+(lip?1:-1),low,Math.min(end,roof));
            store(i,Math.max(roof,low),Math.min(end,division));
            store(upper,Math.max(roof,low,division),end);
          }
          start=null;
        }
      }
    }
  }
  const dry=integrate(all,load.draft,0,0);
  if(zones.some(z=>!(z.cap>0)))throw Error('Flood / Z · empty compartment');
  return {all,bays,zones,walls,dry,layout};
}

// Raw first moments about amidships and keel, plus waterplane derivatives.
export function integrate(spans,h,sx,sy){
  let v=0,x=0,y=0,z=0,area=0,ix=0,iy=0;
  for(let i=0;i<spans.length;i++){
    const c=spans[i],at=h+sx*c.x+sy*c.y;
    if(at<=c.lo)continue;
    if(at<c.hi){area+=c.a;ix+=c.a*c.x*c.x;iy+=c.a*c.y*c.y;}
    const top=Math.min(c.hi,at),w=c.a*(top-c.lo);
    v+=w;x+=w*c.x;y+=w*c.y;z+=w*(top+c.lo)*.5;
  }
  return {v,x,y,z,area,ix,iy};
}

// Invert the piecewise linear sounding curve. The previous waterline
// nearly always gives a one-iteration solve. Bracket near empty/full.
function sound(zone,sx,sy){
  if(zone.v>=zone.cap-1e-6){
    zone.h=-Infinity;
    for(const c of zone.spans)zone.h=Math.max(zone.h,c.hi-sx*c.x-sy*c.y);
    zone.area=0;
    return integrate(zone.spans,zone.h,sx,sy);
  }
  let lo=-60,hi=90,h=zone.h;
  for(let k=0;k<36;k++){
    const m=integrate(zone.spans,h,sx,sy),err=zone.v-m.v;
    if(Math.abs(err)<1e-6){zone.h=h;zone.area=m.area;return m;}
    if(err<0)hi=h;else lo=h;
    const trial=h+err/m.area;
    h=trial>lo&&trial<hi?trial:(lo+hi)*.5;
  }
  throw Error('Flood / '+zone.b.name+' / Z · waterline failed to converge');
}

// The transfer solver retains separate pressures for its rate calculation.
// In a connected upper space reconstruct one horizontal visible surface
// from the same storage prisms. Never change solver masses or moments.
export function freeSurfaceHeads(hull,p){
  const {walls,zones}=hull,{sx,sy}=p,heads=p.levels.slice();
  const thresholds=walls.map(w=>w.z-sx*(w.x-mid)+Math.abs(sy)*w.y);
  function pool(first,last){
    if(first===last)return;
    const spans=[];
    let v=0;
    for(let k=first*2;k<=last*2+1;k++){
      const cells=zones[k].spans;
      v+=integrate(cells,p.levels[k],sx,sy).v;
      for(const c of cells)spans.push(c);
    }
    const group={spans,v,cap:Infinity,h:p.levels[first*2]};
    sound(group,sx,sy);
    // Ease newly submerged connections in as the downstream depth grows
    // past the head difference. Otherwise a whole bay joins in one frame.
    let weight=1,split=-1;
    for(let i=first;i<last;i++){
      const k=i*2,lo=Math.min(...p.levels.slice(k,k+4)),hi=Math.max(...p.levels.slice(k,k+4));
      const wet=Math.min(group.h,lo)-thresholds[i];
      const fraction=clamp(wet/Math.max(.05,hi-lo),0,1);
      if(fraction<weight){weight=fraction;split=i;}
    }
    if(split>=0){
      pool(first,split);pool(split+1,last);
      const t=weight*weight*(3-2*weight);
      for(let k=first*2;k<=last*2+1;k++)heads[k]+=t*(group.h-heads[k]);
      return;
    }
    heads.fill(group.h,first*2,last*2+2);
  }
  let first=0;
  for(let i=0;i<walls.length;i++){
    const k=2*i;
    if(Math.min(heads[k],heads[k+1],heads[k+2],heads[k+3])<=thresholds[i]){
      pool(first,i);first=i+1;
    }
  }
  pool(first,walls.length);
  return heads;
}

export function simulateShip(hull,key='ship',{side=-1,gm=.85,dt=2,limit=10800}={}){
  const {dry,all,bays,walls}=hull;
  const scenario=damageCases[key];
  if(!scenario?.holes||![1,-1].includes(side)||!(dt>0&&gm>0))throw Error('Invalid flood scenario');
  const zones=hull.zones.map(z=>({...z,v:0,h:0,area:0}));
  const gates=doorTimeline(hull.layout,key);
  for(const gate of gates){
    const j=walls.findIndex(w=>w.id===gate.ref);
    gate.index=2*j+(gate.y>0?1:0);
    gate.exchange=0;
  }
  const holes=[];
  for(const [id,area] of Object.entries(scenario.holes)){
    const b=bays.find(b=>b.aft===id),x=(b.x0+b.x1)/2,z=Math.max(3.2,(tankTopZ(x)??0)+.55);
    holes.push({zone:zones[2*b.i+(side>0?1:0)],area,x,y:side*halfBreadth(x,z),z});
  }
  const mass=load.displacement/rho,scale=mass/dry.v;
  const capacity=scale*integrate(all,90,0,0).v;
  const kg=(dry.z+dry.iy)/dry.v-gm;
  const pose={d:load.draft,sx:0,sy:0},frames=[],events=[];
  let net=0,rate=0,reason='Time limit',peakError=0;
  const seen=new Set();
  function event(time,text){
    if(!seen.has(text)){seen.add(text);events.push({time,text});}
  }
  // Added-weight method. Moments use the component perpendicular to
  // gravity, including both KG and the vertical centroid of each flood.
  function balance(){
    const {d,sx,sy}=pose,B=integrate(all,d,sx,sy);
    let x=(dry.x-B.x)*scale,y=-B.y*scale,z=kg*mass-B.z*scale,v=mass-B.v*scale;
    for(const zone of zones)if(zone.v>0){
      const m=sound(zone,sx,sy);
      x+=m.x;y+=m.y;z+=m.z;v+=zone.v;
    }
    return {heave:v/(scale*Math.max(.25*dry.area,B.area)),
      pitch:(x+sx*z)/(scale*Math.max(.25*dry.ix,B.ix)),
      heel:(y+sy*z)/(mass*gm),residual:v};
  }
  // All openings sample the same instant. Limit exchanges by available
  // storage, donor inventory and the volume required to equalise levels.
  function exchange(time){
    const moves=[];
    for(const z of zones)z.take=z.give=0;
    const g=9.81/Math.hypot(1,pose.sx,pose.sy);
    function flow(a,b,x,y,sill,area,over=false,gate=null){
      const ha=line(pose,x,y,a?a.h:pose.d),hb=line(pose,x,y,b.h);
      const diff=Math.max(ha,sill)-Math.max(hb,sill);
      if(!diff||!a&&over&&diff<0)return;
      const from=diff>0?a:b,to=diff>0?b:a;
      const depth=Math.max(ha,hb)-sill;
      let aperture=over?area*Math.min(1.8,depth*2/3):area*Math.min(1,depth/.35);
      if(gate){
        const width=gate.width*(gate.vertical?1:area),height=gate.height*(gate.vertical?area:1);
        const drowned=Math.max(0,Math.min(ha,hb)-sill),wet=Math.min(depth,height);
        const free=wet>drowned?2/3*((depth-drowned)**1.5-(depth-wet)**1.5)/Math.sqrt(Math.abs(diff)):0;
        aperture=width*(Math.min(wet,drowned)+free);
      }
      const inv=z=>z?1/Math.max(3,z.area):0;
      const vol=Math.min(dt*.62*aperture*Math.sqrt(2*g*Math.abs(diff)),.8*Math.abs(diff)/(inv(a)+inv(b)));
      if(from)from.give+=vol;
      if(to)to.take+=vol;
      moves.push({from,to,vol,over,gate});
    }
    for(const o of holes)flow(null,o.zone,o.x,o.y,o.z,o.area);
    for(const gate of gates){
      if(gate.trunk)continue; // no opening from the sealed crew tunnel to cargo
      const a=zones[gate.index],b=zones[gate.index+2];
      const {x,y,sill}=gate;
      const high=line(pose,x,y,Math.max(a.h,b.h));
      if(high<=sill)continue;
      const clear=clearFraction(gate,time-dt);
      if(gate.lift!=null&&gate.trip===Infinity&&clear>0&&time-dt>gate.close+gate.duration&&high>sill+.04){
        gate.trip=time-dt;gate.atTrip=clear;
        event(gate.trip,'Float release · '+gate.ref+' (estimated)');
      }
      const opening=clearFraction(gate,time-dt/2);
      if(opening>0)flow(a,b,x,y,sill,opening,false,gate);
    }
    for(const b of bays){
      const x=(b.x0+b.x1)/2;
      flow(zones[b.i*2],zones[b.i*2+1],x,0,tankTopZ(x)??0,.72);
      // Only a fraction of shipped green water finds a way below.
      for(const rim of b.rims)for(let k=0;k<2;k++){
        const y=k?rim.y:-rim.y;
        if(line(pose,rim.x,y)>rim.z)
          flow(null,zones[b.i*2+k],rim.x,y,rim.z,.18*(b.x1-b.x0)/b.rims.length,true);
      }
    }
    for(let j=0;j<walls.length;j++){
      const w=walls[j];
      for(let k=0;k<2;k++)flow(zones[2*j+k],zones[2*j+2+k],w.x,k?w.y:-w.y,w.z,1.65,true);
    }
    for(const z of zones){
      z.out=z.give?Math.min(1,z.v/z.give):1;
      z.in=z.take?clamp((z.cap-z.v)/z.take,0,1):1;
    }
    rate=0;
    for(const {from,to,vol,over,gate} of moves){
      const dv=vol*Math.min(from?.out??1,to?.in??1);
      if(gate)gate.exchange+=dv;
      if(from)from.v-=dv;else rate+=dv/dt;
      if(to)to.v+=dv;else rate-=dv/dt;
      if(over&&dv>.001)event(time,from?'Over '+walls[Math.min(from.b.i,to.b.i)].id+' into '+to.b.name:
        'Deck edge awash · '+to.b.name);
    }
    net+=rate*dt;
  }
  for(let time=0;time<=limit;time+=dt){
    if(time)exchange(time);
    // Damped quasi-static response, with shorter relaxation for heave
    // than roll. No imposed attitude or flood timetable.
    let r=balance();
    pose.d+=r.heave*(1-Math.exp(-dt/2));
    pose.sx+=r.pitch*(1-Math.exp(-dt/3));
    pose.sy+=clamp(r.heel,-.2,.2)*(1-Math.exp(-dt/6));
    r=balance();
    const v=zones.reduce((s,z)=>s+z.v,0);
    peakError=Math.max(peakError,Math.abs(v-net));
    frames.push({...pose,time,v,rate,residual:r.residual,
      levels:zones.map(z=>z.v>.00001?z.h:-60),volumes:zones.map(z=>z.v)});
    if(Math.abs(pose.sy)>.36||Math.abs(pose.sx)>.24){reason='Large-angle limit';break;}
    if(v+mass>=capacity){reason='Reserve buoyancy exhausted';break;}
    if(time>300&&Math.abs(rate)<1e-5&&Math.abs(r.residual)<.01&&
        Math.abs(r.heel)<1e-6&&Math.abs(r.pitch)<1e-7&&
        zones.every(z=>z.take+z.give<.0001)){reason='Equilibrium';break;}
  }
  return {frames,events,holes,gates,kg,peakError,reason,dt,end:frames.at(-1).time};
}

export function sample(run,seconds){
  const time=clamp(seconds,0,run.end),i=Math.floor(time/run.dt);
  const a=run.frames[i],b=run.frames[i+1];
  if(!b||a.time===time)return a;
  const mix=(x,y)=>x+(y-x)*(time-a.time)/run.dt;
  return {time,d:mix(a.d,b.d),sx:mix(a.sx,b.sx),sy:mix(a.sy,b.sy),
    v:mix(a.v,b.v),rate:mix(a.rate,b.rate),
    levels:a.levels.map((v,k)=>v===-60?b.levels[k]:b.levels[k]===-60?v:mix(v,b.levels[k])),
    volumes:a.volumes.map((v,k)=>mix(v,b.volumes[k]))};
}

export function bayAt(hull,x,z,y=0){
  const i=hull.walls.findIndex(w=>x<wallStation(w,y,z));
  return i<0?hull.bays.length-1:i;
}

export function waterAt(hull,p,x,y,z){
  if(trunkAt(hull,x,y,z))return -60;
  const k=2*bayAt(hull,x,z,y)+(y>0?1:0);
  return line(p,x,y,p.levels[k]);
}
