import {airHistory} from './ventilation.js';
import {services,serviceSample} from './services.js';
import {girder,hullStress} from './hullLoad.js';
import {residual as air,crownModulus,pocketHead} from './airPocket.js';
import {structuralFailure} from './sinkingTimeline.js';
import {hullTop} from './hull.js';
import {SHIP} from './shipDef.js';
import {mid,integrate,rho} from './floodHydro.js';
import {clearFraction} from './floodDoors.js';

// The last small fraction of volume is compliant (residual air).
// Above the crown, hydraulic head is pressure, never a second surface.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const frontRadius=(age,h)=>.12+Math.max(0,age)*(.72+Math.min(2.4,Math.sqrt(9.81*Math.max(0,h))));
export function pressure(v,c,time=0){
  const left=c.cap-v;
  if(left>=air*c.cap)return c.bed+v/c.area;
  return c.top-air*c.cap/c.area+pocketHead(c,v,time);
}

// Strip geometry and object references before posting to a worker.
// Uniform shapes keep the inner pressure sweeps monomorphic.
export function hydraulicInput(hull,map){
  const gates=map.gates.map(g=>({...g}));
  const cells=map.cells.map(({x,y,area,cap,bed,top,enclosed,weather,zone,name,d})=>({x,y,area,cap,bed,top,enclosed,weather,zone,name,d,edges:[]}));
  const links=map.links.map(({i,a,b,kind,d,x,y,sill,width,h,vertical,gate,burst,lid})=>{
    const e={i,a,b,kind,d,x,y,sill,width,h,vertical:!!vertical,lid:!!lid,gate:gates[map.gates.indexOf(gate)],burst:burst??0,
      s:0,factor:0,memory:0,guess:0};
    if(a>=0)cells[a].edges.push(e);
    cells[b].edges.push(e);return e;
  });
  return [{dry:hull.dry,all:hull.all},{cells,links,gates,historical:map.historical,holes:map.holes.map(({zone:{b:{name}},x,y,z,area})=>({zone:{b:{name}},x,y,z,area}))}];
}

export function hydraulicRun(hull,map,{limit=18000,dt=map.historical?.5:1,gm=.85,passes=6,record=1,breachCd=.62,pumps=true,isolateAt=Infinity,progress}={}){
  if(map.faces)return hydraulicRun(...hydraulicInput(hull,map),{limit,dt,gm,passes,record,breachCd,pumps,isolateAt,progress});
  if(!(dt>0&&record>=dt&&Number.isInteger(record/dt)&&gm>0&&passes>=1&&breachCd>0))throw Error('Invalid hydraulic time step');
  const {cells,links,gates,holes,historical}=map,{dry}=hull,n=cells.length,m=links.length;
  if(historical)limit=Math.min(limit,structuralFailure);
  const load=SHIP.hydrostatics.april14,mass=load.displacement/rho,scale=mass/dry.v;
  // The hull integration stops at the shell edge. Give enclosed rooms
  // above it matching displacement, but exclude free sea above the rim
  // from carried weight. Keep full volumes in the transfer ledger.
  const all=hull.all.slice();
  const carriedLimit=cells.map(c=>{
    const lo=Math.max(hullTop(c.x),c.bed);
    if(lo>=c.top)return c.cap;
    if(!c.enclosed)return (lo-c.bed)*c.area;
    all.push({x:c.x-mid,y:c.y,a:c.area,lo,hi:c.top});
    return c.cap;
  });
  const plant=services(cells,historical,pumps,isolateAt);
  const bending=girder(all,cells,scale,carriedLimit);
  const airK=new Float64Array(n);
  const capacity=scale*integrate(all,90,0,0).v;
  const kg=(dry.z+dry.iy)/dry.v-gm;
  const vec=()=>new Float64Array(n),v=vec(),start=vec(),head=vec(),inv=vec(),shift=vec();
  const originX=vec(),originY=vec();
  const birth=vec().fill(Infinity),parent=new Int32Array(n).fill(-1),seen=new Uint8Array(m);
  const prediction=vec(),active=[],open=[],frames=[],events=[],noted=new Set();
  const flux=new Float64Array(m),total=new Float64Array(m),bucket=new Float64Array(m);
  const arrivals=new Float64Array(m).fill(Infinity),burst=new Float64Array(m).fill(Infinity);
  let d=load.draft,sx=0,sy=0,net=0,peakError=0,reason='Time limit',rate=0,time=0,residual=0;
  const note=(text,t=time)=>{if(!noted.has(text)){noted.add(text);events.push({time:t,text});}};
  const activate=e=>{if(!seen[e.i]){seen[e.i]=1;open.push(e);}};
  for(const g of gates){g.trip=Infinity;g.exchange=0;}
  for(const e of links)if(e.a<0)activate(e);
  function read(i){
    const c=cells[i],left=c.cap-v[i],airV=air*c.cap;
    if(left>=airV){
      head[i]=c.bed+v[i]/c.area-shift[i];inv[i]=1/c.area;
    }else{
      const modulus=airK[i];
      head[i]=c.top-airV/c.area+modulus*(airV/left-1)-shift[i];
      inv[i]=modulus*airV/(left*left);
    }
  }
  cells.forEach((c,i)=>{airK[i]=crownModulus(c,0);});
  const gated=cells.flatMap((c,i)=>c.enclosed&&c.edges.some(e=>e.gate)?[i]:[]);
  // An implicit edge solve. Sweep both orders, replacing a trial transfer
  // with its pressure-corrected value. Every change debits the same
  // amount from one end as it credits to the other, even mid-iteration.
  function step(){
    const was=active.length,work=[];
    for(let k=0;k<was;k++){
      const i=active[k],c=cells[i];
      start[i]=v[i];shift[i]=sx*(c.x-mid)+sy*c.y;read(i);
    }
    const rootG=Math.sqrt(19.62/Math.sqrt(1+sx*sx+sy*sy));
    for(let k=0;k<open.length;k++){
      const e=open[k],{a,b,i,x,y,gate}=e;
      const old=flux[i];flux[i]=0;
      const u=a<0?d:head[a],w=head[b];
      const sill=e.sill-sx*(x-mid)-sy*y;
      const up=Math.max(a<0||v[a]>0?u:-Infinity,v[b]>0?w:-Infinity),depth=up-sill;
      if(depth<=0||!e.h)continue;
      // No discharge through the far end of a newly wet tile before
      // its front has reached that aperture. The same envelope drives
      // the sub-cell free surface. All travel is measured on the deck.
      const donor=a<0&&u>=w?-1:v[b]===0||a>=0&&v[a]>0&&u>=w?a:b;
      if(donor>=0&&time-birth[donor]<12&&
        Math.hypot(x-originX[donor],y-originY[donor])>frontRadius(time-birth[donor]+dt,v[donor]/cells[donor].area))continue;
      if(gate){
        const clear=clearFraction(gate,time-dt);
        if(gate.lift!=null&&gate.trip===Infinity&&clear>0&&time-dt>gate.close+gate.duration&&depth>.04){
          gate.trip=time-dt;gate.atTrip=clear;note('Float release · '+gate.ref,time-dt);
        }
      }
      if(e.burst&&burst[i]===Infinity){
        if(depth<e.burst)continue;
        burst[i]=time;note(e.kind==='bilge'?'No. 4 underfloor seepage (inferred)':'Coal door yields · No. 5 (estimated load)');
      }
      const f=gate?clearFraction(gate,time-dt*.5):1;
      if(f<=0)continue;
      if(a>=0&&birth[a]===Infinity){
        const c=cells[a];shift[a]=sx*(c.x-mid)+sy*c.y;read(a);
      }
      if(birth[b]===Infinity){
        const c=cells[b];shift[b]=sx*(c.x-mid)+sy*c.y;read(b);
      }
      const lower=Math.min(a<0||v[a]>0?u:-Infinity,v[b]>0?w:-Infinity);
      const drowned=Math.max(0,lower-sill);
      const h=e.h*(gate?.vertical?f:1),wet=Math.min(depth,h);
      // Integrated submerged and free portions of a vertical aperture.
      const dy=depth-drowned;
      let aperture=wet;
      if(e.vertical||e.kind==='breach'){
        aperture=Math.min(1,depth/(e.vertical?.22:.18));
        if(e.lid&&u>w)aperture*=1+8*clamp((dy-.35)/.55,0,1);
      }
      else if(wet>drowned&&dy>1e-8)aperture=drowned+2/3*(dy-(depth-wet)*Math.sqrt((depth-wet)/dy));
      const floor=e.kind==='floor';
      // One effective coefficient for all distributed hull wounds.
      // See the sensitivity comparison in docs/flooding.md.
      e.s=sill;e.factor=dt*rootG*(floor?.93:e.kind==='breach'?breachCd:.62)*aperture*e.width*(gate&&!gate.vertical?f:1);
      // Local inertia on open floor. Decay the old discharge rapidly
      // near a dry front, and remove it completely at a barrier.
      e.memory=floor&&drowned>.003?old*Math.exp(-dt*(.9+.018/drowned)):0;
      // Warm start the pressure iteration. A full conduit can pass its
      // previous throughput even when its remaining air space is tiny.
      e.guess=old*.995;
      if(a>=0)prediction[a]-=e.guess;
      prediction[b]+=e.guess;
      work.push(e);
    }
    const bound=i=>i<0?1:prediction[i]>0?Math.min(1,(cells[i].cap-v[i])*.65/prediction[i]):
      prediction[i]<0?Math.min(1,-v[i]*.9/prediction[i]):1;
    for(const e of work){
      const {a,b,guess}=e;
      if(!guess)continue;
      const donor=guess>0?a:b,receiver=guess>0?b:a;
      flux[e.i]=guess*Math.min(bound(donor),bound(receiver),donor<0?1:start[donor]/Math.abs(guess));
    }
    for(const e of work){prediction[e.b]=0;if(e.a>=0)prediction[e.a]=0;}
    for(const e of work){prediction[e.b]+=flux[e.i];if(e.a>=0)prediction[e.a]-=flux[e.i];}
    for(const e of work)if(flux[e.i]){
      const {a,b}=e;
      let dv=flux[e.i];
      if(a>=0&&v[a]+prediction[a]<=0||v[b]+prediction[b]<=0||
        a>=0&&v[a]+prediction[a]>=cells[a].cap||v[b]+prediction[b]>=cells[b].cap){
        if(a>=0)prediction[a]+=dv;
        prediction[b]-=dv;
        flux[e.i]=0;
      }
    }
    // Propagate any rejected guesses before committing a prediction.
    let valid=true;
    for(let k=0;k<was;k++){
      const i=active[k];
      if(v[i]+prediction[i]<0||v[i]+prediction[i]>=cells[i].cap){valid=false;break;}
    }
    if(valid)for(let k=0;k<was;k++){
      const i=active[k];v[i]+=prediction[i];read(i);
    }
    else for(const e of work)flux[e.i]=0;
    for(const e of work){prediction[e.b]=0;if(e.a>=0)prediction[e.a]=0;}
    for(let j=0;j<passes;j++)for(let k=0;k<work.length;k++){
      const e=work[j%2?work.length-1-k:k],{a,b,i,s,factor}=e;
      const u=a<0?d:head[a],w=head[b];
      let delta=Math.max(s,u)-Math.max(s,w);
      if(e.memory)delta+=e.memory*Math.abs(e.memory)/(factor*factor+1e-8);
      const grad=(a>=0&&u>=s?inv[a]:0)+(w>=s?inv[b]:0);
      // Solve Q |Q| / K² = delta - grad (Q - Qold).
      const prev=flux[i],free=delta+grad*prev,r=factor*grad*.5;
      const want=free*factor/(Math.sqrt(Math.abs(free)+r*r)+r+1e-16);
      let dv=(want-prev)*(j===0?1:.82);
      if(dv>0){
        if(a>=0)dv=Math.min(dv,v[a],start[a]-prev);
        dv=Math.min(dv,(cells[b].cap-v[b])*.72);
      }else{
        dv=Math.max(dv,-v[b],-start[b]-prev);
        if(a>=0)dv=Math.max(dv,-(cells[a].cap-v[a])*.72);
      }
      if(Math.abs(dv)<1e-12)continue;
      if(a>=0){v[a]-=dv;read(a);}
      v[b]+=dv;read(b);
      flux[i]+=dv;
    }
    for(const e of work){
      const {a,b,i,gate}=e,amount=flux[i];
      if(!amount)continue;
      const to=amount>0?b:a;
      if(to>=0&&birth[to]===Infinity){
        birth[to]=time;parent[to]=i;active.push(to);
        originX[to]=e.x;originY[to]=e.y;
        for(const edge of cells[to].edges)activate(edge);
      }
      if(a<0){net+=amount;rate+=amount;}
      if(gate)gate.exchange+=Math.abs(amount);
      total[i]+=amount;bucket[i]+=amount;
      if(Math.abs(amount)>.000001&&arrivals[i]===Infinity){
        arrivals[i]=time;
        if(e.kind==='rim'&&amount>0)note('Deck edge awash · '+e.d);
        if(to>=0&&cells[to].d==='tankTop'&&cells[to].name.startsWith('Boiler room'))
          note('Water enters '+cells[to].name);
      }
    }
  }
  // Critically damped small-angle response to the actual heeling
  // moment. Estimate radius of gyration as 38% of beam. Integrate the
  // angular velocity instead of stepping straight to a new list.
  const omega=Math.sqrt(9.81*gm)/(.38*SHIP.beam);
  const rollResponse=1-Math.exp(-2*omega*dt);
  let rollRate=0,carried=0;
  const volumes=new Float64Array(32);
  function balance(){
    const B=integrate(all,d,sx,sy);
    let x=(dry.x-B.x)*scale,y=-B.y*scale,z=kg*mass-B.z*scale,sum=0;
    volumes.fill(0);carried=0;
    for(let k=0;k<active.length;k++){
      const i=active[k],c=cells[i],q=Math.min(v[i],carriedLimit[i]);
      volumes[c.zone]+=v[i];sum+=v[i];carried+=q;
      x+=q*(c.x-mid);y+=q*c.y;z+=q*(c.bed+.5*q/c.area);
    }
    residual=mass+carried-B.v*scale;
    d+=residual/(scale*Math.max(.25*dry.area,B.area))*(1-Math.exp(-dt/2));
    sx+=(x+sx*z)/(scale*Math.max(.25*dry.ix,B.ix))*(1-Math.exp(-dt/3));
    const roll=(y+sy*z)/(mass*gm);
    rollRate+=(roll*omega/2-rollRate)*rollResponse;
    sy+=rollRate*dt;
    peakError=Math.max(peakError,Math.abs(sum-net));
    if(!Number.isFinite(sum+sx+sy+d))throw Error('Hydraulic divergence at '+time+' s');
    if(historical&&time>=structuralFailure)reason='Structural failure';
    if(Math.abs(sy)>.36||Math.abs(sx)>.24)reason='Large-angle limit';
    if(carried+mass>=capacity)reason='Reserve buoyancy exhausted';
  }
  function save(){
    const loads=new Float32Array(active.length),rates=new Float32Array(open.length);
    for(let k=0;k<active.length;k++)loads[k]=v[active[k]];
    for(let k=0;k<open.length;k++){const i=open[k].i;rates[k]=bucket[i]/record;bucket[i]=0;}
    frames.push({services:plant.record(record),moments:bending(d,sx,sy,active,v),time,d,sx,sy,v:net,carried,rate:rate/record,residual,volumes:Array.from(volumes),loads,rates});
    rate=0;
  }
  plant.step(0,0,v);
  save();
  for(let tick=1;tick*dt<=limit;tick++){
    time=tick*dt;
    for(const i of gated)airK[i]=crownModulus(cells[i],time);
    step();
    const pumped=plant.step(time,dt,v);
    net-=pumped;rate-=pumped;
    balance();
    if(tick%300===0)progress?.(time/limit);
    if(tick%(record/dt)===0){
      save();
      if(time>600&&map.gates.every(g=>!g.lift)&&Math.abs(frames.at(-1).rate)<.0001&&Math.abs(residual)<.002&&
        open.every(e=>Math.abs(flux[e.i])<1e-6))reason='Equilibrium';
      if(reason!=='Time limit')break;
    }
  }
  const index=new Int32Array(n).fill(-1),channels=new Int32Array(m).fill(-1);
  active.forEach((i,k)=>index[i]=k);
  open.forEach((e,k)=>channels[e.i]=k);
  const suction=new Int32Array(n).fill(-1);
  plant.intakes.forEach(({i},k)=>suction[i]=k);
  const run={isolateAt,suction,intakes:plant.intakes,historical,step:dt,frames,gates,holes,birth,parent,arrivals,burst,index,channels,active,total,events,peakError,reason,dt:record,end:frames.at(-1).time};
  run.air=airHistory(map,run);
  return run;
}

export function atTime(run,seconds){
  const time=clamp(seconds,0,run.end),k=Math.floor(time/run.dt);
  const a=run.frames[k],b=run.frames[k+1]??a,t=(time-a.time)/run.dt;
  const mix=(l,r)=>l+(r-l)*t;
  const load=i=>{
    const j=run.index[i];
    return mix(a.loads[j]??0,b.loads[j]??0);
  };
  const discharge=i=>{
    const j=run.channels[i];
    return mix(a.rates[j]??0,b.rates[j]??0);
  };
  let systems;
  const pump=i=>{
    const j=run.suction?.[i];
    return j>=0?mix(a.services.rates[j],b.services.rates[j]):0;
  };
  const stress=x=>{
    const left=hullStress(a.moments,x),right=hullStress(b.moments,x);
    return {moment:mix(left.moment,right.moment),mpa:mix(left.mpa,right.mpa),strain:mix(left.strain,right.strain)};
  };
  return {pump,stress,get systems(){return systems??=serviceSample(a.services,b.services,t);},time,d:mix(a.d,b.d),sx:mix(a.sx,b.sx),sy:mix(a.sy,b.sy),v:mix(a.v,b.v),carried:mix(a.carried,b.carried),
    rate:mix(a.rate,b.rate),volumes:a.volumes.map((q,i)=>mix(q,b.volumes[i])),load,discharge};
}
