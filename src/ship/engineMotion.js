import {wings as wingMotion,turbine,sailing,orders} from './manoeuvre.js';
// Positions in the right-handed shaft frame. X is forward, Y is port, Z is up.
// TDC sequence from H&W's Yarrow–Schlick–Tweedy balance, as transcribed
// by S. Halpern, Titanic's Prime Mover. Station order here runs aft to fore.
export const throwsDeg=[260,106,0,206];
export const stationNames=['Aft low pressure','Intermediate pressure','High pressure','Forward low pressure'];
export const tau=2*Math.PI;
export const rad=Math.PI/180;
export const wrap=t=>(t%tau+tau)%tau;
// Inferred pin centres and eccentric advance, held fixed when the room changes.
export const rodLength=3.96, eccentric=.158, strapSpan=.385, eccentricRod=3.29;
const advance=rad*104;
export function movement(angle,stroke){
  const r=stroke/2,y=r*Math.sin(angle),pin=r*Math.cos(angle);
  const height=Math.sqrt(rodLength**2-y*y);
  return {y,pin,head:pin+height,swing:Math.atan2(y,height),drop:r+rodLength-pin-height};
}
// Each end of a floating expansion link is carried by a constant-length
// eccentric rod. Solve the small rotation of the link about its suspended
// midpoint. The die block slides to the intersection with the valve stem.
export const gearAngle=(side,gear)=>-side*gear*.255;
export function valveMotion(angle,side,gear){
  const tilt=gearAngle(side,gear);
  const arm=[-side*1.291+1.22*Math.sin(tilt),4.526-1.22*Math.cos(tilt)];
  const ends=[-1,1].map(k=>{
    const a=angle-k*advance;
    return {y:eccentric*Math.sin(a),z:eccentric*Math.cos(a)};
  });
  // The hanger has a fixed length too. Its arc shifts the link laterally
  // as the two eccentric rods rock it about the suspension pin.
  let mid=arm[0]+side*1.291,c=1,sn,z;
  const height=i=>{
    const p=ends[i],dy=mid+(2*i-1)*strapSpan*c-p.y;
    return p.z+Math.sqrt(eccentricRod**2-dy**2);
  };
  for(let j=0;j<11;j++){
    const a=height(0),b=height(1);
    sn=(b-a)/(2*strapSpan);
    c=Math.sqrt(1-sn*sn);
    z=(a+b)/2;
    mid=arm[0]+side*Math.sqrt(1.291**2-(z-arm[1])**2);
  }
  for(const [i,p] of ends.entries()){
    p.v=mid+(2*i-1)*strapSpan*c;
    p.h=z+(2*i-1)*strapSpan*sn;
    p.swing=Math.atan2(p.y-p.v,p.h-p.z);
  }
  return {ends,mid,z,tilt:Math.atan2(sn,c),die:z-mid*sn/c,arm,rock:tilt};
}
// Rocker on the common weigh shaft and the fixed-length drop rod
// outside the engine frames. The Brown ram slides on its vertical axis.
export function reversingDrive(stand,bank){
  const {x,y,z,s}=stand;
  const ram=[x-1.823,y+s*.225,z],p=bank.shaft.at(ram[0]);
  const r=.831;
  p[1]-=s*1.291;p[2]+=4.526;
  const length=Math.hypot(p[1]-s*r-ram[1],p[2]-z-1.541);
  return {ram,p,r,length,pose(gear){
    const theta=gearAngle(s,gear);
    const q=[p[0],p[1]-s*r*Math.cos(theta),p[2]-s*r*Math.sin(theta)];
    const dy=q[1]-ram[1],dz=Math.sqrt(length*length-dy*dy);
    const pin=[ram[0],ram[1],q[2]-dz];
    return {theta,q,pin,angle:-Math.atan2(dy,dz)};
  }};
}
const approach=(v,target,amount)=>v+Math.sign(target-v)*Math.min(amount,Math.abs(target-v));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)||0));
export const serviceOrders=[['Full astern',-65],['Slow astern',-25],['Stop',0],['Dead slow',12],['Slow',30],['Half',50],['Full ahead',75]];
export function engineClock(initial=0){
  const wing=(s,phase)=>({s,rpm:initial,order:initial,phase,gear:Math.sign(initial),turns:0,throttle:Math.abs(initial)/83,tripped:false,barring:false,mesh:0,pinion:0});
  const wings=[wing(1,.38),wing(-1,1.19)];
  const engaged=initial>=50;
  const centre={s:0,limit:190,governed:false,rpm:engaged?initial*2.2:0,phase:0,turns:0};
  // Two pairs can carry the design load (Shipbuilder, p. 63). Keep
  // each stopped rod where it was when its pair went off duty.
  const feed=Array.from({length:4},(_,i)=>({running:i%2===0,phase:i*Math.PI/2}));
  const oil={seconds:600,running:true,phase:0};
  const clock={oil,feed,wings,centre,rate:1,paused:false,change:engaged?1:0,cutIn:engaged,automatic:true,
    elapsed:0,distance:0,aux:0,draft:Math.min(1,Math.abs(initial/75)**3),way:initial/75*11.3,relief:0,vent:0,whistle:-10,moored,order,trip,bar,advance,jog,restore,record};
  // Whole-ship damage trials start with no headway at any seek time.
  // Hold the current crank angles and keep the independent pumps alive.
  function moored(){
    order(0);
    for(const w of wings)Object.assign(w,{rpm:0,throttle:0,gear:0,mesh:0,tripped:false});
    Object.assign(centre,{rpm:0,governed:false});
    clock.change=clock.way=clock.draft=0;
    clock.cutIn=false;
  }
  function order(speed,side=0){
    for(const w of wings)if(!side||side===w.s){
      w.order=clamp(speed,-75,83);w.barring=false;
    }
  }
  // Aspinall severe-racing demonstration. Trigger the governing action
  // directly, without inventing shaft loads or a historical trip setting.
  // Keep the throttle blocked until rest and cancel any pending restart.
  function trip(side){
    const w=wings.find(t=>t.s===side);
    if(!w||w.mesh||w.barring||w.tripped||w.rpm*w.order<=0)return false;
    w.tripped=true;
    clock.paused=false;
    return true;
  }
  // A request to bar one shaft first shuts its steam off. Shift the
  // pinion only at rest. Even a fresh bridge order must withdraw it.
  function bar(side){
    const w=wings.find(t=>t.s===side);
    if(!w)return;
    w.barring=!w.barring;w.order=0;
    clock.paused=false;
  }
  function spin(v,dt,target,acc){
    const old=v.rpm;
    v.rpm=approach(old,target,acc*dt);
    const turns=(old+v.rpm)*dt/120;
    v.turns+=Math.abs(turns);
    v.phase=wrap(v.phase+tau*turns);
  }
  function step(dt){
    for(const w of wings){
      const steam=w.tripped||w.barring||w.mesh||w.rpm*w.order<0?0:Math.abs(w.order)/83;
      w.throttle=approach(w.throttle,steam,(w.tripped?2.62:.633)*dt);
      if(w.tripped){
        w.gear=approach(w.gear,0,.78*dt);
        spin(w,dt,0,4.7);
        if(!w.rpm&&!w.throttle){w.order=0;w.tripped=false;}
        continue;
      }
      if(w.mesh>0||w.barring&&w.rpm===0){
        const engaged=w.barring;
        if(w.mesh===1&&w.rpm===0&&!engaged)w.pinion=wrap(w.phase*5);
        if(w.rpm===0)w.mesh=approach(w.mesh,engaged?1:0,dt*1.25);
        w.gear=approach(w.gear,0,dt*.78);
        if(w.mesh===1){
          spin(w,dt,engaged?1.5:0,3);
          w.pinion=wrap(w.phase*5);
        }else if(engaged){
          const delta=wrap(w.phase*5-w.pinion+Math.PI/20)%(Math.PI/10)-Math.PI/20;
          w.pinion=wrap(w.pinion+approach(0,delta,dt));
        }
        continue;
      }
      const reversing=w.rpm*w.order<0;
      const demand=reversing?0:w.order;
      // A crash reversal takes the steam off, swings the links, then
      // accelerates in the opposite sense. No phase resets at zero.
      const sense=Math.sign(demand);
      w.gear=approach(w.gear,sense*(Math.abs(demand)>=65?.74:1),.78*dt);
      const braking=Math.abs(demand)<Math.abs(w.rpm);
      spin(w,dt,braking||w.gear*sense>.1?demand:0,braking?5.6:demand<0?1.95:3.9);
    }
    // Override admission at 110% of the selected limit and release
    // only after the rotor slows below that limit.
    if(centre.rpm>1.1*centre.limit)centre.governed=true;
    else if(centre.rpm<centre.limit)centre.governed=false;
    clock.cutIn=clock.automatic&&!centre.governed&&wings.every(w=>!w.tripped&&w.order>=50&&w.rpm>=50);
    clock.change=approach(clock.change,clock.cutIn?1:0,dt/10);
    const steam=Math.max(0,wings[0].rpm+wings[1].rpm)*1.1;
    spin(centre,dt,clock.cutIn?steam*clock.change:0,clock.cutIn?12:6.2);
    // Relative propeller demand, first-order fire response and estimated
    // headway (m/s). Keep banked fires for the auxiliaries at Stop.
    const demand=wings.reduce((a,w)=>a+(w.tripped||w.barring?0:Math.min(1,Math.abs(w.rpm/75)**3)),0)/2;
    const speed=wings.reduce((a,w)=>a+(w.barring?0:w.rpm),0)/150*11.3;
    clock.draft+=(demand-clock.draft)*(-Math.expm1(-dt/22));
    const oldWay=clock.way;
    clock.way+=(speed-clock.way)*(-Math.expm1(-dt/48));
    clock.distance+=.5*(oldWay+clock.way)*dt;
    clock.vent=Math.max(0,clock.vent-dt);
    const excess=clamp((clock.draft-demand-.23)*2.1,0,1);
    const lift=Math.max(excess,Math.min(1,clock.vent));
    clock.relief+=(lift-clock.relief)*(-Math.expm1(-dt/.68));
    clock.elapsed+=dt;
    if(oil.running)oil.phase=wrap(oil.phase+dt*tau*.69);
    // Illustrative gravity reserve. No bearing temperatures or damage.
    oil.seconds=approach(oil.seconds,oil.running?600:0,dt*(oil.running?2:centre.rpm>0?1:0));
    clock.aux=wrap(clock.aux+dt*tau*.64);
    for(const pair of feed)if(pair.running)pair.phase=wrap(pair.phase+dt*tau*.64);
  }
  function advance(seconds){
    if(clock.paused||!(seconds>0)||!Number.isFinite(seconds))return;
    let dt=seconds*clamp(clock.rate,0,2);
    while(dt>1e-10){const slice=Math.min(dt,1/60);step(slice);dt-=slice;}
  }
  function jog(deg,side=0){
    clock.paused=true;
    for(const w of wings)if(!side||w.s===side){
      w.phase=wrap(w.phase+deg*rad);
      if(w.mesh===1)w.pinion=wrap(w.phase*5);
    }
  }
  function record(){
    return JSON.stringify({...clock,wings:wings.map(w=>({...w})),centre:{...centre}});
  }
  function restore(data){
    const state=JSON.parse(data);
    if(!Array.isArray(state?.wings)||state.wings.length!==2||!state.centre)return;
    const copy=(a,b,keys)=>{for(const k of keys)if(Number.isFinite(b?.[k]))a[k]=b[k];};
    for(const [i,w] of wings.entries()){
      copy(w,state.wings[i],['rpm','order','phase','gear','turns','mesh','pinion','throttle']);
      w.tripped=state.wings[i]?.tripped===true;
      w.barring=state.wings[i]?.barring===true;
    }
    for(const [i,pair] of feed.entries()){
      const q=state.feed?.[i];
      if(typeof q?.running==='boolean')pair.running=q.running;
      copy(pair,q,['phase']);
    }
    if(state.oil){
      copy(oil,state.oil,['seconds','phase']);
      oil.running=state.oil.running!==false;
    }
    copy(centre,state.centre,['rpm','phase','turns','limit']);
    centre.governed=state.centre.governed===true;
    clock.distance=0; // Records saved before the moving sea have no distance.
    copy(clock,state,['rate','change','elapsed','distance','aux','draft','way','relief','vent','whistle']);
    for(const key of ['paused','automatic','cutIn'])if(typeof state[key]==='boolean')clock[key]=state[key];
  }
  return clock;
}

// Keep telegraphed orders distinct from signed shaft speed. Replay
// recovers crank position even when seeking through a reversal.
export function replayPropulsion(clock,t){
  const {rpm,turns}=wingMotion(t);
  const order=orders.findLast(q=>t>=q[0])??orders[0];
  for(const [i,w] of clock.wings.entries()){
    w.rpm=rpm;w.turns=turns;w.phase=wrap((i?1.19:.38)+tau*turns);
    w.order=order[1];
    w.gear=.74*clamp(rpm/12,-1,1);
    w.throttle=Math.abs(rpm)/83;
  }
  const centre=turbine(t);
  Object.assign(clock.centre,centre,{phase:wrap(tau*centre.turns)});
  clock.cutIn=t < -8;clock.change=clamp(1-(t+8)/10,0,1);
  clock.draft=Math.max(Math.exp(-Math.max(0,t+8)/22),(Math.abs(rpm)/75)**3);
  clock.way=sailing(t).way;
}

// Teaching overlay only. Timing fractions are hypotheses, not measured
// indicator diagrams. Use travel (not crank angle) to determine cutoff.
export function cylinderCycle(q,wing){
  const phase=wrap(wing.phase-q.phase),m=movement(phase,q.stroke);
  const fraction=m.drop/q.stroke;
  const descending=(phase<Math.PI)===(wing.rpm<0||(!wing.rpm&&wing.order<0)?false:true);
  const load=!wing.tripped&&wing.rpm*wing.order>0,cutoff=Math.max(.42,Math.min(.79,.42+1.42*(Math.abs(wing.gear)-.74)));
  function chamber(power,u){
    if(!load)return {mode:'Coasting',density:.043};
    if(!power)return u<.058?{mode:'Compression',density:.26}:{mode:'Exhaust',density:.135};
    if(u<cutoff)return {mode:'Admission',density:.43};
    if(u<.943)return {mode:'Expansion',density:.17+.24*cutoff/u};
    return {mode:'Release',density:.16};
  }
  return {phase,descending,fraction,cutoff,head:m.head,top:chamber(descending,fraction),bottom:chamber(!descending,1-fraction)};
}
