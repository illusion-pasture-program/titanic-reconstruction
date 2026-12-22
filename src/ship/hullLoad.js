import {mid,rho} from './floodHydro.js';
import {SHIP} from './shipDef.js';

// Incremental longitudinal bending relative to the loaded upright ship.
// Each bin stores delta buoyancy minus added weight. Remove rigid-body
// heave and pitch accelerations before integrating shear, then moment.
export const stations=36;
export const spacing=SHIP.lengthOA/stations;
const slot=x=>Math.max(0,Math.min(stations-1,Math.floor((x-mid)/spacing+stations/2)));
export function bending(load){
  const n=load.length,c=(n-1)/2;
  let sum=0,first=0;
  for(let i=0;i<n;i++){sum+=load[i];first+=load[i]*(i-c);}
  const slope=12*first/(n*(n*n-1));
  const m=new Float32Array(n+1);
  let shear=0,moment=0;
  for(let i=0;i<n;i++){
    const delta=(load[i]-sum/n-slope*(i-c))*rho*9.81/1000; // MN
    moment+=spacing*(shear+.5*delta);
    shear+=delta;
    m[i+1]=moment;
  }
  return m;
}
export function girder(spans,cells,scale,limit){
  const base=new Float64Array(stations),load=base.slice();
  const cuts=spans.map(({a,x,y,lo,hi})=>({slot:slot(x+mid),area:a*scale,x,y,lo,hi}));
  const bay=Uint8Array.from(cells,c=>slot(c.x));
  for(const c of cuts)base[c.slot]-=c.area*Math.max(0,Math.min(SHIP.hydrostatics.april14.draft,c.hi)-c.lo);
  return (d,sx,sy,active,v)=>{
    load.set(base);
    for(let i=0;i<cuts.length;i++){
      const c=cuts[i],level=d+sx*c.x+sy*c.y;
      if(level>c.lo)load[c.slot]+=c.area*(Math.min(level,c.hi)-c.lo);
    }
    for(const i of active)load[bay[i]]-=Math.min(v[i],limit[i]);
    return bending(load);
  };
}
export function hullStress(m,x){
  const at=Math.min(stations-.0001,Math.max(0,(x-mid)/spacing+stations/2));
  const i=Math.floor(at);
  const moment=m[i]+(m[i+1]-m[i])*(at-i);
  // Effective section modulus 45 m³ is an exploratory constant. A load
  // indicator for noise and binding, never a predicted failure criterion.
  const mpa=moment/45;
  return {moment,mpa,strain:mpa/200000};
}
