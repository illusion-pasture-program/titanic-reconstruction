import ink from '../../data/evidence/engine-plates.json' with {type:'json'};
import {SHIP} from './shipDef.js';
import {inAperture} from './sailingFit.js';
import {halfBreadth} from './hull.js';
import {LayoutConflict} from './relativeLayout.js';
import {tankTopZ,tankTopHalfBreadth} from './structures.js';
import {bounds,rectangle} from './paperRegions.js';
import {ruler} from './sternStudy.js';
import {liveRoom} from '../../alignment/published-electric.mjs';
import {serviceBeds,engineRoom} from './engineRoom.js';
import {coldPlant} from './coldPlant.js';
import {parsons} from './parsonsPlant.js';

const inch=.0254;
const avg=values=>values.reduce((a,b)=>a+b)/values.length;
const check=(value,path,axis,why)=>{if(!value)throw new LayoutConflict('Propulsion / '+path,axis,why);};
const lerp=(a,b,t)=>a+(b-a)*t;
function read(rows,x){
  const [a,b,c]=rows,[p,q]=!c||x<b[0]?[a,b]:[b,c];
  return lerp(p[1],q[1],(x-p[0])/(q[0]-p[0]));
}
function shape(a,b,lo,hi){
  const ring=rectangle({a,b,lo,hi});
  return {ring,...bounds(ring)};
}
function outline(id,a,b,y,width){
  return {id,...shape(a,b,y-width/2,y+width/2)};
}

export function engineRulers(div){
  const {plan:p,elevation:e}=ink;
  const {K,L,M}=div;
  check(K>L&&L>M,'K–L–M','X','Reversed reference stations');
  const long=(v,undo)=>p.boundary.map(([key,u,t])=>{
    const a=lerp(u,t,(v-p.top)/(p.bottom-p.top));
    return undo?[div[key],a]:[a,div[key]];
  });
  const plan=([u,v])=>[read(long(v),u),(read(p.axis,u)-v)/p.pitch];
  const pixel=([x,y])=>{
    let v=p.axis[1][1]-y*p.pitch,u;
    for(let j=0;j<4;j++){
      u=read(long(v,true),x);v=read(p.axis,u)-y*p.pitch;
    }
    return [u,v];
  };
  const side=([u,v])=>{
    const x=read(e.stations.map(([k,u])=>[u,div[k]]),u);
    const bottom=read(e.stations.map(([,u,b])=>[u,b]),u);
    const z=tankTopZ(x)+(bottom-v)/p.pitch;
    return [x,z];
  };
  const sidePixel=([x,z])=>{
    const u=read(e.stations.map(([k,u])=>[div[k],u]),x);
    const bottom=read(e.stations.map(([,u,b])=>[u,b]),u);
    return [u,bottom-(z-tankTopZ(x))*p.pitch];
  };
  const block=([a,b,u,v])=>{
    const p=plan([a,b]),q=plan([u,v]);
    return shape(p[0],q[0],q[1],p[1]);
  };
  return {plan,pixel,side,sidePixel,block};
}

// Fit a single rigid shaft, from the propeller to the running centre.
// Retain the separate raster marks as residuals, never bend the shaft.
function line(s,screw,centre,end,radius){
  const from=[screw.x,s*(screw.y??0),screw.z],to=[centre[0],s*centre[1],centre[2]];
  const at=x=>[x,...[1,2].map(i=>lerp(from[i],to[i],(x-from[0])/(to[0]-from[0])))];
  return {s,at,from,to,end,radius,screw,id:s===0?'Centre shaft':s>0?'Port shaft':'Starboard shaft'};
}

// Preserve the signed class study, compile the Titanic-specific installation here.
export const titanicDrive={...SHIP.appendages,
  centrePropeller:{x:2.696,z:3.95,diameter:17*.3048,blades:3,pitch:14.5*.3048,area:120*.3048**2},
  wingPropellers:{x:9.21,y:39*.3048/2,z:3.76,diameter:23.5*.3048,blades:3,pitch:35*.3048,area:160*.3048**2}
};
export function drive(tank,div=tank.div,A=titanicDrive){
  const axes=engineRulers(div),{plan,block,side}=axes;
  const p=ink.plan,e=ink.elevation;
  const points=p.cylinders.map(([type,d,u,v,r,t],j)=>{
    const port=plan([u,v]),stbd=plan([r,t]),x=avg([port[0],stbd[0]]);
    const [q,h,l]=e.heads[j],profile=side([q,h]);
    check(Math.abs(profile[0]-x)<.39,'Cylinder '+j,'X','Check VII against VIII');
    return {type,bore:d*inch,x,port,stbd,profile,bottom:side([q,l])[1],top:profile[1]};
  });
  const centres=points.map(t=>(t.port[1]-t.stbd[1])/2);
  const mainX=avg(points.map(t=>t.x)),mainY=avg(centres);
  const z=avg(e.crank.map(t=>side(t)[1])),stroke=75*inch;
  const beds=p.blocks.map(block);
  const a=avg(beds.map(t=>t.a)),b=avg(beds.map(t=>t.b));
  check(a>div.L+.37&&b<div.K-.57&&b-a>18,'Engine bed','X','Check L to K clearance');
  const t=block(p.turbine),body=block(p.body),tz=avg(e.rotor.map(t=>side(t)[1]));
  const centre=line(0,A.centrePropeller,[body.x,0,tz],t.b,20.5*inch/2);
  const driveLines=[centre],engines=[];
  for(const s of [1,-1]){
    const shaft=line(s,A.wingPropellers,[mainX,mainY,z],b,27*inch/2);
    const cylinders=points.map((q,j)=>{
      const [x,y,z]=shaft.at(q.x),point=s>0?q.port:q.stbd;
      const delta=Math.hypot(point[0]-x,point[1]-y);
      check(delta<.167,q.type+' cylinder','XY','No straight crank line');
      return {...q,x,y,z,stroke,delta,index:j};
    });
    const bed=outline('Main engine '+(s>0?'port':'starboard'),a,b,s*mainY,avg(beds.map(t=>t.h)));
    const base=tankTopZ(bed.x);
    check(z-base>stroke/2+shaft.radius+.261,bed.id,'Z','Cranks strike tank');
    check(cylinders.every((q,j)=>!j||q.x-cylinders[j-1].x>(q.bore+cylinders[j-1].bore)/2+.8),bed.id,'X','Cylinder spacing lost');
    driveLines.push(shaft);
    engines.push({...bed,base,z,s,cylinders,shaft});
  }
  const turbine={...t,id:'Low-pressure turbine',shaft:centre,body,base:tankTopZ(t.x),z:tz};
  const take=(key,label)=>p[key].map((q,j)=>{
    const t=block(q);
    return {...t,id:label+' '+(j+1),base:tankTopZ(t.x,t.y)};
  });
  const thrust=take('thrust','Thrust block').map((t,i)=>({...t,shaft:engines[i].shaft}));
  const condensers=take('condenser','Main condenser');
  const sets=liveRoom.beds.map(t=>({...t,...bounds(t.ring),id:'Dynamo '+t.number}));
  const chill=take('refrigeration','Refrigerating engine');
  const circulating=take('circulating','Circulating pump').map(t=>{
    const y=Math.sign(t.y)*Math.min(Math.abs(t.y),tankTopHalfBreadth(t.a)-.644);
    return {...outline(t.id,t.a,t.b,y,1.183),base:tankTopZ(t.x,y),reading:t};
  });
  const feedTanks=take('feedTanks','Feed tank');
  const withheld=[];
  const pumps=['auxiliary','evaporators','changeover'].flatMap(key=>p[key].map((pt,j)=>{
    const [x,v]=plan(pt),half=key==='changeover'?1.13:key==='pumps'?.42:.535;
    const y=Math.sign(v)*Math.min(Math.abs(v),tankTopHalfBreadth(x-half)-half-.05);
    const id=key+'-'+j;
    if(Math.abs(y-v)>.24){
      withheld.push({id,pt,x,y:v,reason:'No level support at the bilge'});
      return null;
    }
    return {...outline(id,x-half,x+half,y,half*2),key,base:tankTopZ(x,y),reading:{x,y:v}};
  })).filter(Boolean);
  pumps.push(...serviceBeds(axes));
  const profiles=Object.entries(ink.profile).map(([key,points])=>points.map(pt=>ruler(key).read(pt)));
  const comparisons=[...engines,...condensers,...chill,turbine].map((gear,j)=>{
    const key=j===6?'turbine-main-equipment':['reciprocating-main-engine','main-condenser','refrigerating-engine'][j>>1]+'-'+(j%2+1);
    const plate=tank.details.find(t=>t.id==='tank-'+key);
    const errors=[plate.x-gear.x,plate.y-gear.y,plate.w-gear.w,plate.h-gear.h];
    return {plate,gear,errors};
  });
  const screwData=driveLines.map(shaft=>propeller(shaft,A.bossing));
  const room=engineRoom({axes,engines},div);
  const reaction=parsons(axes,turbine,condensers,thrust);
  return {axes,room,cold:coldPlant(tank.coldSources,div,chill),reaction,profiles,withheld,comparisons,engines,driveLines,turbine,screwData,sets,condensers,chill,circulating,pumps,feedTanks,thrust,
    gear:[...sets,...engines,turbine,...condensers,...thrust,...chill,...feedTanks,...circulating,...pumps,...reaction.airPumps]};
}

// Use the published expanded blade area as an approximation for the
// developed section. Profile, rake, hub and blade section are inferred.
export function propeller(shaft,bossing){
  const {from:[x,y,z],s,screw:{diameter,pitch,area,blades}}=shaft;
  const rad=diameter/2,root=rad*.19,sign=s===1?-1:1;
  const rows=32,columns=18;
  const fraction=i=>.5-.5*Math.cos(Math.PI*i/rows);
  const shape=t=>.359*(1-t)+Math.pow(Math.sin(Math.PI*Math.pow(t,1.39)),.54);
  const integral=Array.from({length:rows},(_,i)=>(shape(fraction(i))+shape(fraction(i+1)))*.5*(fraction(i+1)-fraction(i))).reduce((a,b)=>a+b);
  const scale=area/(blades*(rad-root)*integral);
  const swept=[];
  const surfaces=Array.from({length:blades},(_,j)=>{
    const q=2*Math.PI*j/blades+(s===0?.33:s>0?.739:-.071);
    return Array.from({length:rows+1},(_,i)=>{
      const t=fraction(i),r=lerp(root,rad,t),w=i===rows?0:scale*shape(t);
      const theta=Math.atan(pitch/(2*Math.PI*r));
      const arc=(u,face)=>{
        const f=(u-.5)*w;
        const h=i===rows?0:Math.sin(u*Math.PI)*((.1-.082*t)*face+.021);
        const d=q+sign*(.114*t*t+f*Math.cos(theta)/r);
        const dx=h+f*Math.sin(theta)-.165*t*t;
        const p=[x+dx,y+r*Math.cos(d),z+r*Math.sin(d)];
        swept.push([p[0],r]);
        return p;
      };
      return Array.from({length:columns*2},(_,k)=>k<columns?arc(k/columns,1):arc((columns*2-k)/columns,-1));
    });
  });
  let margin=Infinity;
  for(const [u,r] of swept){
    if(!s){
      check(inAperture(u,z-r)&&inAperture(u,z+r),shaft.id,'XZ','Centre propeller hits deadwood');
      margin=Math.min(margin,z-r-SHIP.aperture.z[0]);
    }else{
      const h=Math.abs(y)-r-halfBreadth(u,z+r);
      margin=Math.min(margin,h,bossing.to-u,z-r);
    }
  }
  check(margin>.032,shaft.id,'XYZ','Blade sweep obstructed by plating or bracket');
  const bearing=shaftExit(shaft,bossing);
  check(swept.every(([u])=>u<bearing.face-.042),shaft.id,'X','Blade sweep reaches boss casting');
  return {shaft,surfaces,margin,root,rad,sign,bearing};
}

// The nominal wing diameter is the 4 ft 10 in quoted with Figs. 17–20,
// scan 216. In Fig. 17 the centre bearing reaches roughly 1/4 of the
// opening. Keep the revolving hub clear of the fixed projecting ring.
export function shaftExit(shaft,bossing,ap=SHIP.aperture){
  const wing=!!shaft.s,face=wing?bossing.to:ap.x[1]-.245*(ap.x[1]-ap.x[0]);
  const radius=wing?29*inch:.472,halfHub=wing?.968:.797;
  const gap=face-.033-(shaft.from[0]+halfHub);
  check(gap>.048,shaft.id+'/boss','X','Propeller hub meets fixed bearing');
  check(radius>shaft.radius+.114,shaft.id+'/boss','YZ','No annular seat around shaft');
  return {face,radius,halfHub,gap,bossing};
}
