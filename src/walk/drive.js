import {SHIP} from '../ship/shipDef.js';
import {halfBreadth} from '../ship/hull.js';
import {along,raise} from './batch.js';
import {height} from './structure.js';
import {triangles} from './navigation.js';
import {tankTopZ} from '../ship/structures.js';
import {liveRoom} from '../../alignment/published-electric.mjs';
import {LayoutConflict} from '../ship/relativeLayout.js';

export function drawScrews(b,plant){
  for(const {shaft,surfaces,root} of plant.screwData){
    const {s,from:[x],at}=shaft;
    for(const blade of surfaces){
      for(let j=1;j<blade.length;j++)b.loft('bronze',blade[j-1],blade[j]);
    }
    const disc=(a,u,r,h,key='bronze')=>b.rod(key,at(x+a),at(x+u),r,36,h,1,true);
    const h=s?1.046:.797;
    disc(-h,-h*.69,.204,root*.882);
    disc(-h*.69,-h*.42,root*.882,root*1.07);
    disc(-h*.42,h*.519,root*1.07,root*1.054);
    disc(h*.519,h,root*1.054,root*.748);
    disc(h-.128,h-.09,root*.85,root*.85,'gunmetal');
    const u=x+h;
    b.rod('gunmetal',at(u),at(u+(s?.784:3.69)),shaft.radius+.018,28);
    if(s){
      const arm=SHIP.appendages.bossing;
      const v=arm.to;
      const rad=u=>.7366+(arm.radius-.7366)*Math.min(1,(u-v)/14);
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
          b.rod('oxide',at(u-.016),at(u+.03),r,44,r,1,true);
          for(let k=0;k<7;k++)b.face('oxide',[ring[k],ring[k+1],ring[14-k],ring[15-k]]);
        }
        prev={ring,pt:at(a),r};
      }
      b.rod('iron',at(v-.072),at(v+.048),.584,32,.613,1,true);
    }else b.rod('oxide',at(x+1.417),at(x+5.3),.443,28,.544,1,true);
  }
}

export function registerDrive(m,nav){
  const p=m.houses.tankTop,t=p.drive;
  t.tanks=liveRoom.tanks.map(([a,b])=>{
    const base=Math.min(tankTopZ(a[0],a[1]),tankTopZ(b[0],b[1]));
    const top=[a,b].map(v=>height(m,'orlop',...v)-.085);
    nav.barrier(a,b,base,Math.max(...top),'Fresh water tank',.092,[[base,base],top]);
    return [a,b].map(v=>[...v,tankTopZ(...v)]).concat([b,a].map(v=>[...v,height(m,'orlop',...v)]));
  });
  t.bearings=[];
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
    nav.solid(q,q.base,q.base+(q.cylinders?8.03:q.body?5.57:q.number?3.94:2.76),q.id);
  }
  p.gear.push(...t.gear);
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
    'Twin four-cylinder triple-expansion engines. Cylinder bores, stroke and order follow the text. The galleries, stationary cranks, bearings and auxiliary machinery are interpretations.');
  set('turbine-engine-room',M+1.364,-3.913,.814,.318,s+' · Figs. 56–60',
    'A low-pressure turbine drives the centre shaft. Two main condensers flank the engine. The third evaporator lacks verified support over the bilge.');
  set('tank-aft-tunnel',N-1.937,-.976,3.047,.164,'Stern tunnel approval and machinery profiles',
    'The three shaft lines run straight through their corresponding spaces. Bearings are illustrative. Support details are inferred.');
}

function lines(b,t){
  for(const face of t.tanks)b.face('steel',face,[.58,.58,.845,.845]);
  for(const v of t.driveLines){
    const x=v.from[0],end=v.s?t.engines[0].a:t.turbine.a;
    b.rod('silver',v.at(x+1.2),v.at(end),v.radius,24);
  }
  for(const {x,y,z,r,h,v} of t.bearings){
    b.box('iron',x,y,h,.901,2*r,.162);
    b.box('gunmetal',x,y,h+.124,.617,1.41*r,z-h-.264);
    b.box('steel',x,y,z-.413,.699,2.26*r,.346);
    b.rod('green',v.at(x-.325),v.at(x+.325),r,20,r,1,true);
    b.rod('brass',[x,y,z+r-.045],[x,y,z+r+.16],.066,12,.066,1,true);
    for(const s of [-1,1]){
      const a=x+s*.582;
      b.rod('iron',v.at(a-.062),v.at(a+.062),r-.024,20,r-.024,1,true);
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

function pistonEngine(b,t){
  const {s,base:z,a,b:u,y,shaft}=t;
  basePlate(b,t,z+.483);
  for(const k of [-1,1]){
    b.box('green',t.x,y+1.996*k,z+.471,t.w,.514,.761);
    b.box('iron',t.x,y+1.996*k,z+1.154,t.w,.637,.135);
  }
  const at=shaft.at;
  let previous=a;
  for(const [j,q] of t.cylinders.entries()){
    const {x,y,z:h,stroke,bore,bottom:l,top:g}=q;
    const angle=[0,1.5,.5,1][j]*Math.PI;
    const throwY=Math.sin(angle)*stroke/2,throwZ=Math.cos(angle)*stroke/2;
    b.rod('silver',at(previous),at(x-.446),shaft.radius,28);
    previous=x+.446;
    const pin=t=>[x+t,y+throwY,h+throwZ];
    b.rod('silver',pin(-.471),pin(.471),shaft.radius,18);
    const top=[x,y,h+4.09+throwZ];
    b.rod('steel',pin(0),top,.243,16,.157);
    b.rod('gunmetal',pin(-.33),pin(.33),.487,16,.487,1,true);
    b.box('silver',x,y,h+3.81+throwZ,1.094,1.325,.486);
    b.rod('silver',top,[x,y,l+.1],.151,16);
    for(const k of [-1,1]){
      b.beam('gunmetal',at(x+.446*k),pin(.446*k),.917,.334);
      b.rod('gunmetal',at(x+.952*k),at(x+1.371*k),.57,18,.57,1,true);
      const foot=[x+k*1.116,y+1.914*s,z+1.069],head=[x+k*.767,y+.966*s,l];
      b.beam('green',foot,head,.553,.735);
      b.beam('gunmetal',foot,along(foot,head,.109),.695,.804);
      const v=y-1.42*s;
      cylinder(b,'silver',x+k*.987,v,z+1.162,l-z-1.16,.141,14);
      for(const a of [z+1.117,l-.544])cylinder(b,'gunmetal',x+k*.987,v,a,.371,.227,16);
      b.beam('green',[x+k*1.195,y-1.911*s,z+1.099],[x+k*.101,y-1.231*s,z+4.52],.381,.298);
    }
    const r=bore/2+.213;
    cylinder(b,'green',x,y,l,g-l,r,32);
    for(const v of [l-.07,l+.225,g-.093])cylinder(b,'iron',x,y,v,.119,r+.108,32);
    cylinder(b,'gunmetal',x,y,g,.214,r+.046,36,.352);
    cylinder(b,'brass',x,y,g+.183,.218,.174);
    ringBolts(b,x,y,g+.015,r+.067,28);
    const v=x+(j<2?1:-1)*(r+.378);
    b.box('green',v,y-.744,l+.056,.724,1.488,g-l-.122);
    for(const k of [-1,1])cylinder(b,'gunmetal',v,y+k*.394,l,.047+g-l,.337,14);
    cylinder(b,'copper',x-.725,y-s*(r+.033),l+.047,g-l,.073,12);
  }
  b.rod('silver',at(previous),at(u),shaft.radius,28);
  // Two open inspection levels. The stanchions and hangers remain
  // attached to the bed even if its offset from the ship centre changes.
  for(const k of [-1,1]){
    const v=y+k*2.361;
    for(const level of [z+4.952,z+7.608]){
      b.box('gunmetal',t.x,v,level,t.w,1.051,.135);
      const rail=v+k*.493;
      for(let j=0;j<=14;j++){
        const x=a+t.w*j/14;
        cylinder(b,'iron',x,rail,level,.987,.029,8);
        if(j%2===0)cylinder(b,'green',x,v,level-2.575,2.618,.07,8);
      }
      for(const h of [.612,1.006])b.rod('steel',[a,rail,level+h],[u,rail,level+h],.031);
    }
  }
  const rim=at(a-.31);
  b.rod('gunmetal',raise(rim,0),at(a-.153),1.427,52,1.427,1,true);
  for(let j=0;j<66;j++){
    const angle=j*Math.PI/33,at=f=>[rim[0]+f,rim[1]+1.427*Math.sin(angle),rim[2]+1.427*Math.cos(angle)];
    b.beam('iron',at(-.053),at(.215),.082,.082);
  }
}

export function drawDrive(b,m){
  const t=m.houses.tankTop.drive;
  lines(b,t);turbo(b,t);auxiliary(b,t);
  for(const q of t.sets)motor(b,q);
  for(const q of t.engines)pistonEngine(b,q);
}

function turbo(b,t){
  const {turbine:q,thrust,condensers}=t;
  const {base:z,body,shaft,body:{a,b:u},z:h}=q;
  b.box('gunmetal',q.x,0,z,q.w,2.09,.397);
  b.rod('silver',shaft.at(q.a),shaft.at(q.b),.286,24);
  const tube=(key,x,end,r,w=r)=>b.rod(key,shaft.at(x),shaft.at(end),r,44,w,1,true);
  tube('gunmetal',a,u,2.602);
  tube('iron',a-.245,a,1.85,2.563);
  tube('gunmetal',u,u+.221,2.602,1.969);
  for(let i=0;i<9;i++){
    const x=a+body.w*i/8;
    tube('iron',x-.04,x+.04,2.698);
  }
  for(const k of [-1,1]){
    const v=2.551*k;
    b.box('iron',body.x,v,h-.109,body.w,.437,.193);
    for(let i=0;i<32;i++)cylinder(b,'gunmetal',a+.069+i*body.w/32,2.669*k,h,.163,.058,6);
    b.box('gunmetal',body.x,v*.714,z,body.w,.477,1.407);
    const x=body.x-.855;
    b.rod('gunmetal',[x,k*1.268,h+1.546],[x,k*2.809,h+3.259],1.294,20,1.06,1,true);
    b.box('iron',x,k*2.96,h+2.824,2.381,1.047,1.281);
    b.rod('gunmetal',[x,k*3.34,h+3.477],[x,k*6.583,h+2.667],1.048,24,.978);
    for(const j of [0,1]){
      const v=k*(1.04+.53*j);
      b.rod('steel',[a-.355,v,h+1.764],[u+.37,v,h+1.764],.269,16);
    }
  }
  for(const x of [a-1.714,u+1.077,u+2.837]){
    b.box('green',x,0,z,1.065,1.288,h-z);
    tube('green',x-.487,x+.487,.772);
    for(const j of [-.561,.492])tube('gunmetal',x+j,x+j+.081,.815);
  }
  for(const t of thrust){
    const {a,b:u,y,base:z,shaft:v}=t;
    basePlate(b,t,z+.382);
    b.box('green',t.x,y,z+.37,t.w,1.116,1.029);
    for(const end of [a+.266,u-2.726]){
      for(let j=0;j<7;j++){
        const x=end+j*.371;
        b.rod('gunmetal',v.at(x),v.at(x+.134),.716,18,.716,1,true);
        b.rod('silver',v.at(x+.132),v.at(x+.154),.733,18,.733,1,true);
      }
    }
    b.rod('green',v.at(t.x-.579),v.at(t.x+.549),.647,24,.647,1,true);
  }
  for(const r of condensers){
    const {x,y,a,b:u}=r;
    b.box('steel',x,y,z+3.074,r.w,r.h,2.861,.77);
    for(const k of [-1,1]){
      b.box('gunmetal',x+k*(r.w/2-.118),y,z+2.969,.161,r.h+.17,3.152);
      for(const j of [-1,1])b.box('iron',x+.353*k*r.w,y+1.218*j,z,.34,.403,3.211);
    }
    for(let j=0;j<8;j++)b.box('iron',a+(u-a)*(j+.5)/8,y,z+2.983,.064,r.h+.051,3.019);
    for(const v of [a,u]){
      const sign=Math.sign(y);
      b.rod('gunmetal',[v,y,z+4.62],[v,sign*9.994,z+2.627],.266,16);
    }
  }
}

function auxiliary(b,t){
  for(const r of t.chill){
    const {x,y,a,b:u,base:z}=r;
    basePlate(b,r,z+.358);
    for(const k of [-1,1]){
      const v=y+k*.418,at=u=>[u,v,z+1.036];
      b.rod('silver',at(a),at(u),.126);
      b.rod('green',at(a+.129),at(x-.166),.416,18,.416,1,true);
      for(const p of [a+.172,x-.26])b.rod('gunmetal',at(p),at(p+.1),.459,18,.459,1,true);
      b.box('green',x+.952,v,z+.325,1.677,.576,.49);
    }
    b.rod('gunmetal',[u-.556,y-.972,z+1.163],[u-.556,y+.972,z+1.163],.257,12);
    b.rod('iron',[u-.556,y-.14,z+1.163],[u-.556,y+.14,z+1.163],.951,26,.951,1,true);
  }
  for(const r of t.feedTanks){
    basePlate(b,r,r.base+1.723);
    cylinder(b,'steel',r.x,r.y,r.base+1.717,.167,.375);
  }
  for(const r of t.circulating){
    const {x,y,a,b:u,base:z}=r;
    basePlate(b,r,z+.245);
    b.rod('silver',[a,y,z+.937],[u,y,z+.937],.136);
    cylinder(b,'green',x,y,z+.241,1.374,.463);
    for(const k of [-1,1]){
      const v=x+.305*r.w*k;
      cylinder(b,'gunmetal',v,y,z+.242,.798,.319);
      b.rod('green',[v-.461,y,z+.937],[v+.461,y,z+.937],.446,19,.446,1,true);
      cylinder(b,'copper',v,y,z+1.369,1.062,.108);
    }
  }
  for(const r of t.pumps){
    const {x,y,w,key}=r,change=key==='changeover';
    const z=change?t.turbine.z+3.896:r.base;
    if(change){
      b.rod('gunmetal',[x,y,z+.775],[t.turbine.body.x,y,t.turbine.z+1.625],.576,16);
      b.rod('gunmetal',[x,y,z+1.156],[t.engines[0].x,y,z+2.654],.594,18);
    }else basePlate(b,r,z+.286);
    const h=change?2.381:key==='evaporators'?2.81:1.633;
    const k=change?'gunmetal':'green';
    cylinder(b,k,x,y,z+.173,h,w*.349);
    for(const v of [.298,h-.114,h+.12])cylinder(b,'iron',x,y,z+v,.122,w*.407);
    cylinder(b,'gunmetal',x,y,z+h+.242,.213,w*.334,16,.118);
    if(!change)cylinder(b,'copper',x,y,z+h+.455,.572,.077,12);
  }
}
