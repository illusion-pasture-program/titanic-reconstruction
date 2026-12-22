// Reduced-order steam and electrical balance. Capacities and piping from
// the British report, machinery and electrical chapters. Operating choices,
// thermal time constants, loads, thresholds and suction positions are trials.
import {structuralFailure} from './sinkingTimeline.js';
import {outage} from './fireWatch.js';
import {rho} from './floodHydro.js';

export const unit=x=>Math.max(0,Math.min(1,x));
export const ramp=x=>unit(x)**2*(3-2*unit(x));
export const ratings={psi:215,main:4*400,emergency:2*30,tonnesPerHour:(5*250+3*150)*1.016047};
const fade=(d,start,width)=>1-ramp((d-start)/width);
export function steamNetwork(heat,depth,load=0){
  // Port off 1 & 2, starboard also off 4. Cross-connect to the main
  // supply at the forward engine bulkhead. Isolation is inferred.
  const take=i=>heat[i]*fade(depth[i],.85,1.6);
  const two=take(2),four=take(4);
  const port=(5*take(1)+2*two)/7;
  const starboard=(7*port+2*four)/9;
  let all=0;
  for(let i=1;i<=6;i++)all+=take(i)*(i===1?2.5:i===6?4:5);
  const cross=unit(all/19);
  const flow=port+starboard+.72*cross;
  const available=unit(flow/(.62+.24*load));
  return {port,starboard,cross,pressure:ratings.psi*available};
}
export function distribution(pressure,generatorDepth,emergencyDepth,demand,cut,isolate=false){
  const steam=ramp(pressure/170);
  const mainKW=cut||isolate?0:ratings.main*steam*fade(generatorDepth,.27,.58);
  const emergencyKW=cut?0:ratings.emergency*steam*fade(emergencyDepth,.12,.53);
  const bus=unit(mainKW/Math.max(1,demand));
  const safety=Math.max(bus,unit(emergencyKW/42));
  return {mainKW,emergencyKW,bus,safety,fan:ramp((bus-.54)/.43),cold:ramp((bus-.75)/.24)};
}

// Each suction has its own ledger. The connected mains may share their
// capacity. Never drain another tile, create negative load or pump air.
export function services(cells,historical,pumps=true,isolateAt=Infinity){
  const spaces=Array.from({length:10},()=>[]);
  cells.forEach((c,i)=>{
    const id=c.d==='tankTop'&&/^Boiler room [1-6]$/.test(c.name)?Number(c.name.at(-1)):
      c.d==='tankTop'&&c.name==='Electric engine room'?7:
      c.d==='tankTop'&&(c.zone>>1)===5?8:c.d==='D'&&(c.zone>>1)===3?9:0;
    if(id)spaces[id].push(i);
  });
  const intakes=[];
  for(const id of [4,5,6,3,2,1,7,8])for(const side of [-1,1]){
    const i=spaces[id].filter(i=>side*cells[i].y>0)
      .sort((a,b)=>cells[a].bed-cells[b].bed||cells[b].area-cells[a].area)[0];
    if(i!=null)intakes.push({i,id,side});
  }
  const depth=new Float64Array(10),heat=new Float64Array(7).fill(1);
  heat[0]=0;if(historical)heat[1]=0;
  const bucket=new Float64Array(intakes.length);
  let pumped=0,load=0,steam,electric,fan=1,phase=0,coldPhase=0,relief=0;
  function step(t,dt,v){
    for(let id=1;id<spaces.length;id++){
      let volume=0,area=0;
      for(const i of spaces[id]){volume+=v[i];area+=cells[i].area;}
      depth[id]=area?volume/area:0;
    }
    for(let i=1;i<=6;i++){
      const fuel=historical?(i===1?0:i===5?fade(t,outage.end,840):1):1;
      const wet=ramp((depth[i]-.25)/1.2);
      const fire=fuel*(1-wet)*(.72+.28*fan);
      const tau=fire>heat[i]?450:3600/(1+wet*5);
      heat[i]+=(fire-heat[i])*(-Math.expm1(-dt/tau));
    }
    steam=steamNetwork(heat,depth,load);
    const demand=785+245*fan+75*load;
    electric=distribution(steam.pressure,depth[7],depth[9],demand,historical&&t>=structuralFailure,t>=isolateAt);
    fan+=(electric.fan-fan)*(-Math.expm1(-dt/5));
    phase+=dt*.64*unit(steam.pressure/170)*fade(depth[8],.45,1.8);
    coldPhase+=dt*.64*electric.cold*fade(depth[8],.45,1.8);
    relief=historical?ramp((t-75)/140)*fade(t,780,720)*unit(steam.pressure/215):0;
    let removed=0;
    const capacity=ratings.tonnesPerHour/(3600*rho);
    let remaining=capacity*dt*unit(steam.pressure/180)*fade(depth[8],.35,1.5);
    if(pumps&&dt&&remaining&&t>180)for(let k=0;k<intakes.length;k++){
      const {i,id}=intakes[k],head=v[i]/cells[i].area;
      if(head<.035)continue;
      // Stop suction on a lost space. A 3½ in branch at about 2 m/s
      // is a much smaller constraint than the aggregate pump rating.
      const wet=ramp((head-.035)/.095);
      const limit=.012*wet*fade(depth[id],.8,1.2)*ramp((t-180)/120);
      const dv=Math.min(v[i],remaining,dt*limit);
      v[i]-=dv;bucket[k]+=dv;removed+=dv;remaining-=dv;
    }
    pumped+=removed;
    load=dt?removed/(dt*capacity):0;
    return removed;
  }
  function record(period){
    const rates=Float32Array.from(bucket,q=>q/period);
    bucket.fill(0);
    return {...steam,...electric,fan,phase,coldPhase,pumped,load,relief,rates,
      heat:Float32Array.from(heat),depth:Float32Array.from(depth)};
  }
  return {step,record,intakes};
}
export function serviceSample(a,b,t){
  if(t===0||a===b)return a;
  const state={};
  for(const k of Object.keys(a)){
    const value=a[k];
    state[k]=typeof value==='number'?value+t*(b[k]-value):
      value.map((v,i)=>v+t*(b[k][i]-v));
  }
  return state;
}
