import {halfBreadth} from '../ship/hull.js';
import {along} from './batch.js';
import {height} from './structure.js';
import {triangles} from './navigation.js';
import {tankTopZ} from '../ship/structures.js';
import {liveRoom} from '../../alignment/published-electric.mjs';
import {LayoutConflict} from '../ship/relativeLayout.js';

// Concentric lip, recess and fastening heads from the open casting in
// 1911 Fig. 20. All share the inclined axis with the turning bronze.
function bearingFace(b,{shaft,bearing}){
  const {radius:r,face:x}=bearing,{at}=shaft;
  const [u,v,h]=at(x),a=at(x+1),y=a[1]-v,z=a[2]-h;
  const pt=(k,d,w)=>{
    const t=Math.PI*k/24,j=w*Math.cos(t),l=w*Math.sin(t);
    return [u+d-y*j-z*l,v+d*y+j,h+d*z+l];
  };
  const ring=(d,w)=>Array.from({length:48},(_,k)=>pt(k,d,w));
  const rows=[[.03,r],[-.021,r],[-.033,r-.021],[-.033,r-.057],
    [-.006,r-.069],[-.006,shaft.radius+.074],[-.021,shaft.radius+.047],[-.021,shaft.radius+.005]];
  let prev=ring(...rows[0]);
  for(const [i,t] of rows.slice(1).entries()){
    const next=ring(...t);
    b.loft(i<4?'oxide':'iron',prev,next,i===4?.69:1);
    prev=next;
  }
  for(let k=0;k<48;k+=4)b.rod('gunmetal',pt(k,-.006,r-.103),pt(k,-.03,r-.103),.025,6,.025,1,true);
}
export function drawScrews(b,plant,makeWheel){
  for(const {shaft,surfaces,root,bearing} of plant.screwData){
    const {s,from:[x],at}=shaft;
    const wheel=makeWheel?.(shaft)??b;
    for(const blade of surfaces){
      for(let j=1;j<blade.length;j++)wheel.loft('bronze',blade[j-1],blade[j]);
    }
    const disc=(a,u,r,h,key='bronze')=>wheel.rod(key,at(x+a),at(x+u),r,36,h,1,true);
    const h=bearing.halfHub;
    disc(-h,-h*.69,.204,root*.882);
    disc(-h*.69,-h*.42,root*.882,root*1.07);
    disc(-h*.42,h*.519,root*1.07,root*1.054);
    disc(h*.519,h,root*1.054,root*.748);
    disc(h-.128,h-.09,root*.85,root*.85,'gunmetal');
    const u=x+h;
    const {face:v,radius,bossing:arm}=bearing;
    wheel.rod('gunmetal',at(u-.003),at(v+.026),shaft.radius+.018,32);
    bearingFace(b,{shaft,bearing});
    if(s){
      const rad=u=>radius+(arm.radius-radius)*Math.min(1,(u-v)/14);
      // Figs. 18–20 show the shaft tube below a sloping arm. The
      // fairing continues forward until the hull encloses the tube.
      let prev;
      const count=Math.ceil((arm.from-v)/.607);
      for(let j=0;j<=count;j++){
        const a=(arm.from-v)*j/count+v,[u,y,z]=at(a),r=rad(u);
        const lip=z+arm.web+1.3,inside=halfBreadth(a,lip);
        const p=[u+.882,s*Math.max(.12,inside-.171),lip];
        const q=[u,y,z+.215];
        const web=Math.max(.1,Math.min(1,.139+(a-v)*.079));
        const ring=[...Array.from({length:8},(_,i)=>along(p,q,i/7)),...Array.from({length:8},(_,i)=>along(q,p,i/7))];
        for(let k=0;k<16;k++){
          const h=(k<8?-1:1)*web*(.663+.26*Math.cos(k*Math.PI/8));
          ring[k][1]+=s*h;ring[k][2]+=h;
        }
        if(prev){
          b.rod('oxide',prev.pt,at(a),prev.r,44,r);
          if(inside<Math.abs(y)+r+.7)b.loft('oxide',prev.ring,ring);
          if(j%6===2)b.rod('oxide',at(a-.043),at(a+.043),r+.018,44,r+.018,.79);
        }else{
          b.rod('iron',at(u+.006),at(u+.026),r-.038,44,r-.038,1,true);
          for(let k=0;k<7;k++)b.face('oxide',[ring[k],ring[k+1],ring[14-k],ring[15-k]]);
        }
        prev={ring,pt:at(a),r};
      }
      // St0068 and Fig. 20 show separate plate courses close to
      // the outboard end. A pair of collars marks the wrapped edges.
      for(const d of [.61,1.48])b.rod('oxide',at(v+d-.016),at(v+d+.016),rad(v+d)+.009,44,rad(v+d)+.01,.69);
    }else{
      b.rod('oxide',at(v+.013),at(v+.522),radius,48,radius+.016);
      b.rod('oxide',at(v+.522),at(v+1.297),radius+.016,48,.686);
      b.rod('oxide',at(v+1.297),at(v+3.92),.686,48,.544,1,true);
    }
  }
}

export function registerDrive(m,nav,panels=[]){
  const p=m.houses.tankTop,t=p.drive;
  t.tanks=liveRoom.tanks.map(([a,b])=>{
    const base=Math.min(tankTopZ(a[0],a[1]),tankTopZ(b[0],b[1]));
    const top=[a,b].map(v=>height(m,'orlop',...v)-.085);
    nav.barrier(a,b,base,Math.max(...top),'Fresh water tank',.092,[[base,base],top]);
    return [a,b].map(v=>[...v,tankTopZ(...v)]).concat([b,a].map(v=>[...v,height(m,'orlop',...v)]));
  });
  t.bearings=[];
  t.glands=shaftGlands(t,panels);
  const hub=(v,x)=>{
    const [u,y,z]=v.at(x),r=v.radius+.171;
    const h=tankTopZ(u,y);
    if(!h||Math.abs(h-tankTopZ(u-.35,Math.abs(y)+r))>.12)throw new LayoutConflict(v.id,'Z','Shaft bearing off its seat');
    t.bearings.push({x:u,y,z,r,h,v});
    nav.solid({a:x-.364,b:x+.364,lo:y-r,hi:y+r},h,z+r,v.id+' bearing');
  };
  for(const v of t.driveLines){
    const {s,from:[x],at,radius:r}=v;
    const x0=s?p.div.O:p.stern.divisions[0][0][0],x1=s?t.engines[0].a:t.turbine.a;
    for(let u=x0;u<x1;u+=1){
      const end=Math.min(x1,u+1),a=at(u),b=at(end);
      nav.barrier(a,b,Math.min(a[2],b[2])-r,Math.max(a[2],b[2])+r,v.id,r*2);
    }
    const {N,M,O}=p.div;
    if(s)for(const u of [N-.656,N+2,N+6.02,N+10.12,N+14.04,M-2.19])hub(v,u);
    else{
      for(const u of [x0+(O-x0)*.379,O-2,O+(N-O)*.25,O+(N-O)*.72,N+2,N+9.86,M-2.7])hub(v,u);
    }
  }
  for(const q of t.gear){
    if(q.ring.some(pt=>!nav.at(...pt,'tankTop')))throw new LayoutConflict(q.id,'Z','No support under machinery');
    if(q.key==='changeover')continue;
    if(q.body){
      // VIII's broad envelope includes the overhead steam chests. At
      // walking height the casing stops at the split flange and the
      // plummer blocks sit on the centre line. Leave the pump alley open.
      // A full-height rectangular collision box blocks the aisle
      // alongside the tapered drum. Include the hoops at head height,
      // the bed stays below them and the split flange at shaft level.
      const {body}=q;
      for(let i=0;i<12;i++){
        const x=body.a+i*body.w/12;
        const r=2.517-.047*(x-body.x)+.117,z=q.shaft.at(x)[2];
        const solid=(w,lo,hi)=>nav.solid({a:x-.06,b:x+body.w/12+.06,lo:-w,hi:w},lo,hi,q.id);
        solid(2.37,q.base,z-1.25);
        for(let j=0;j<12;j++){
          const high=z-1.25*(1-(j+1)/12);
          solid(Math.sqrt(r*r-(z-high)**2),high-1.25/12,high);
        }
        solid(2.785,z-.218,z+2.762);
      }
      nav.solid({...q,lo:-1.178,hi:1.178},q.base,q.z+1.178,q.id+' shaft');
      continue;
    }
    nav.solid(q,q.base,q.base+(q.cylinders?8.03:q.number?3.94:q.key==='air'?3.53:2.76),q.id);
  }
  p.gear.push(...t.gear);
  const room=t.room;
  for(const {x,y,r,id} of room.columns)nav.barrier([x,y],[x,y],room.bottom,room.crane,id,r*2);
  for(const f of [...room.flats,...room.flights.flatMap(t=>t.treads)]){
    // Use the local step layer to retain the tank top under each gallery.
    nav.surface(f.ring,'tankTop','step',f.id,f.z);
  }
  for(const {a,b} of room.rails)
    nav.barrier(a,b,Math.min(a[2],b[2]),Math.max(a[2],b[2])+1,'Gallery rail',.038,
      [[a[2],b[2]],[a[2]+1,b[2]+1]]);
  for(const t of room.solids)nav.solid(t,t.z,t.z+1.62,t.id);
  const set=(id,x,y,yaw,tilt,source,note)=>{
    const r=p.ids.get(id);
    r.source=source;r.note=note;
    r.view=[(x-r.a)/r.w,(y-r.lo)/r.h,yaw,tilt];
  };
  const s='The Shipbuilder · June 1911 · Plates V, VII and VIII';
  const {N,L,M}=p.div;
  set('electrical-engine-room',N+10.261,-4.809,1.089,.047,'Published generator beds, Figs. 122–126',
    'Four 400 kW generating sets. The wider ends face away from the central aisle. The steam engines face one another. Internal details are indicative.');
  set('reciprocating-engine-room',L+.927,-1.136,.362,.494,s+' · Figs. 53–55',
    'Twin four-cylinder triple-expansion engines. The starting platform leads to the guide and cylinder galleries. Press R for engine orders and the machinery study. Platform access, finishes and small fittings are inferred.');
  set('turbine-engine-room',M+1.364,-3.913,.814,.318,s+' · Figs. 56–60',
    'A low-pressure turbine drives the centre shaft. Two main condensers flank the engine. The third evaporator lacks verified support over the bilge.');
  set('tank-aft-tunnel',N-1.937,-.976,3.047,.164,'Stern tunnel approval and machinery profiles',
    'The three shaft lines run straight through their corresponding spaces. Bearings are illustrative. Support details are inferred.');
}

// Locate the stuffing box on the intersected panel, including the
// recessed centre at M. The flange and packing sizes are illustrative.
export function shaftGlands(t,panels){
  const result=[];
  for(const v of t.driveLines){
    const end=v.s?t.engines[0].a:t.turbine.a;
    for(const {kind,d,a,b,door,z0,h0} of panels){
      if(kind!=='bulkhead'||door||d!=='tankTop'||a[0]<=v.from[0]+1.2||a[0]>=end)continue;
      const dy=b[1]-a[1],dx=b[0]-a[0];
      const k=(v.at(a[0])[1]-a[1])/(dy-v.at(b[0])[1]+v.at(a[0])[1]);
      if(!(k>=0&&k<1))continue;
      const x=a[0]+k*dx,[,y,z]=v.at(x);
      if(z>z0&&z<h0)result.push({x,y,z,v});
    }
  }
  return result;
}
export function shaftLines(b,t){
  for(const {x,y,z,v} of t.glands??[]){
    const r=v.radius;
    for(const s of [-1,1]){
      const ring=(key,a,c,u,w=u)=>b.rod(key,v.at(x+s*a),v.at(x+s*c),u,48,w,1,true,true);
      ring('iron',-.001,.052,r+.16);
      ring('green',.051,.155,r+.113,r+.08);
      ring('brass',.154,.185,r+.046);
      ring('gunmetal',.184,.207,r+.018);
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6,u=y+(r+.134)*Math.cos(a),w=z+(r+.134)*Math.sin(a);
        b.rod('steel',[x+s*.05,u,w],[x+s*.081,u,w],.019,6,.019,1,true);
      }
    }
  }
  for(const v of t.driveLines){
    const x=v.from[0],end=v.s?t.engines[0].a:t.turbine.a;
    b.rod('silver',v.at(x+1.2),v.at(end),v.radius,48,v.radius,1,false,true);
  }
  for(const {x,y,z,r,h,v} of t.bearings){
    b.box('iron',x,y,h,.901,2*r,.162);
    b.box('gunmetal',x,y,h+.124,.617,1.41*r,z-h-.264);
    b.box('steel',x,y,z-.413,.699,2.26*r,.346);
    b.rod('green',v.at(x-.325),v.at(x+.325),r,32,r,1,true,true);
    b.rod('brass',[x,y,z+r-.045],[x,y,z+r+.16],.066,12,.066,1,true);
    for(const s of [-1,1]){
      const a=x+s*.582;
      b.rod('iron',v.at(a-.062),v.at(a+.062),r-.024,32,r-.024,1,true,true);
      b.box('iron',x,y+s*r*.822,z-.131,.605,.15,.142);
      for(const j of [-1,1])b.rod('brass',[x+j*.226,y+s*r*.822,z-.06],[x+j*.226,y+s*r*.822,z+.078],.051,6,.051,1,true);
    }
  }
}

function basePlate(b,t,h){
  const p=t.ring.map(([x,y])=>[x,y,h]);
  b.face('gunmetal',p,1,null,triangles(p).flat());
  b.loft('iron',t.ring.map(([x,y])=>[x,y,tankTopZ(x,y)-.025]),p);
}
function ringBolts(b,x,y,z,r,n=16){
  for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n,u=x+r*Math.cos(a),v=y+r*Math.sin(a);
    b.rod('iron',[u,v,z],[u,v,z+.066],.039,6,.038,1,true);
  }
}
function cylinder(b,c,x,y,z,h,r,n=24,w=r){
  b.rod(c,[x,y,z],[x,y,z+h],r,n,w,1,true);
}
function motor(b,t){
  const s=t.aft?1:-1,U=k=>t.x+s*t.w*k;
  const {y,top:z}=t;
  basePlate(b,t,z);
  const h=z+.719;
  const X=U(-.291),D=(c,a,f,r)=>b.rod(c,[U(a),y,h],[U(f),y,h],r,24,r,1,true);
  D('silver',-.464,.441,.118);
  D('gunmetal',-.379,-.235,.83);
  D('copper',-.371,-.22,.603);
  D('green',-.352,-.281,.922);
  D('iron',-.317,-.289,.93);
  D('brass',-.234,-.18,.394);
  D('black',-.154,-.128,.55);
  for(let i=0;i<10;i++){
    const q=Math.PI*i/5;
    b.rod('gunmetal',[X,y+.61*Math.sin(q),h+.61*Math.cos(q)],[X,y+.94*Math.sin(q),h+.94*Math.cos(q)],.1,8,.123,1,true);
    b.rod('brass',[X+.42*s,y+.491*Math.sin(q),h+.491*Math.cos(q)],[X+.62*s,y+.491*Math.sin(q),h+.491*Math.cos(q)],.034);
  }
  for(const f of [-.428,-.188])b.box('green',U(f),y,z,.261,1.101,.716);
  b.box('green',U(.192),y,z,t.w*.538,1.49,1.09);
  b.box('iron',U(.192),y,z+.973,t.w*.556,1.57,.083);
  for(let j=0;j<3;j++){
    const x=U(.021+.174*j),r=(j===1?17:20)*.0127+.099;
    for(const sign of [-1,1]){
      b.box('green',x,y+sign*.438,z+1.02,.377,.175,.954);
      b.rod('brass',[x,y+sign*.547,z+1.084],[x,y+sign*.547,z+2.644],.026);
      const at=h=>[x,y+sign*h,z+.522];
      b.rod('iron',at(.748),at(.785),.258,18,.257,1,true);
      b.rod('green',at(.781),at(.813),.22,18,.22,1,true);
      b.box('brass',x,y+sign*.826,z+.475,.179,.022,.087);
    }
    cylinder(b,'silver',x,y,z+1,.965,.098);
    cylinder(b,'green',x,y,z+1.902,1.051,r);
    for(const a of [1.921,2.828])cylinder(b,'gunmetal',x,y,z+a,.078,r+.046);
    ringBolts(b,x,y,z+2.943,r-.045,9);
    cylinder(b,'brass',x,y,z+2.951,.137,.056);
  }
  for(const a of [1.907,2.788])b.box('green',U(.196),y,z+a,t.w*.515,.658,.085);
  b.rod('copper',[U(-.016),y-.118,z+2.7],[U(.484),y-.118,z+2.7],.085,12);
}

export function drawDrive(b,m){
  const t=m.houses.tankTop.drive;
  for(const face of t.tanks)b.face('steel',face,[.58,.58,.845,.845]);
  shaftLines(b,t);
  for(const q of t.sets)motor(b,q);
}

export function engineStatics(b,t){
  for(const r of t.feedTanks){
    basePlate(b,r,r.base+1.723);
    cylinder(b,'steel',r.x,r.y,r.base+1.717,.167,.375);
  }
  for(const r of t.pumps.filter(t=>t.key==='evaporators')){
    const {x,y,base:z}=r;
    basePlate(b,r,z+.306);
    cylinder(b,'green',x,y,z+.269,2.81,.404);
    for(const v of [.298,2.69,2.94])cylinder(b,'iron',x,y,z+v,.122,.437);
    cylinder(b,'gunmetal',x,y,z+3.046,.213,.358,16,.117);
  }
}
