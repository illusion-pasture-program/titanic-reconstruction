import {exhaustHood} from '../ship/parsonsPlant.js';
import * as T from 'three';
import {tau} from '../ship/engineMotion.js';
import {batch,patterns,place,add,turn,fore,up,port,torus,bolts,flange,pipe,wheel} from './plantParts.js';

const origin=[0,0,0],axis=(b,key,x,w,r,l=r,n=64)=>turn(b,key,origin,fore,x,w,r,l,n);

// In local shaft coordinates. Split the casing along the horizontal
// joint and leave the bore open when lifting the top half.
function half(b,key,k,x,end,r,a,t,n=48){
  const ring=(u,v)=>Array.from({length:n+1},(_,j)=>{
    const f=Math.PI*j/n;return [u,v*Math.cos(f),k*v*Math.sin(f)];
  });
  const A=ring(x,r),B=ring(end,a),C=ring(end,a-t),D=ring(x,r-t);
  for(let j=0;j<n;j++)for(const [p,q] of [[A,B],[B,C],[C,D],[D,A]])
    b.face(key,[p[j],p[j+1],q[j+1],q[j]]);
  for(const j of [0,n])b.face(k<0?'oxideRed':key,[A[j],B[j],C[j],D[j]]);
}
function casing(b,k,l){
  // Open drum radius grows toward the after exhaust end.
  const R=x=>2.517-.047*x;
  const a=-l/2,end=l/2;
  half(b,'casting',k,a,end,R(a),R(end),.082);
  for(const s of [-1,1]){
    const x=l*.5*s,r=R(x);
    half(b,'blued',k,x,x+.395*s,r,.961,.126);
    half(b,'casting',k,x+.394*s,x+.55*s,.961,.911,.164);
    half(b,'blued',k,x+.548*s,x+.592*s,1.061,1.061,.313);
    for(let i=0;i<14;i++){
      const t=Math.PI*(i+.5)/14;
      turn(b,'machined',[x+s*.592,.966*Math.cos(t),k*.966*Math.sin(t)],fore,0,s*.063,.04,.04,6);
    }
    b.box('blued',0,s*2.559,k<0?-.099:.006,l+.182,.398,.094);
    for(let j=0;j<35;j++){
      const u=(j/34-.5)*l;
      turn(b,'machined',[u,s*2.68,0],up,k*.078,k*.107,.049,.049,6);
      turn(b,'blued',[u,s*2.68,0],up,k*.181,k*.037,.029,.029,8);
    }
  }
  for(let j=0;j<9;j++){
    const x=a+(end-a)*j/8;
    half(b,'blued',k,x-.052,x+.052,R(x)+.117,R(x)+.117,.141);
  }
  for(const j of [1,2,3,5,6,7]){
    const theta=j*Math.PI/8;
    const p=x=>[x,(R(x)+.042)*Math.cos(theta),k*(R(x)+.042)*Math.sin(theta)];
    b.beam('edge',p(a),p(end),.102,.141);
  }
}
function vanes(root,palette,rotor,fixed){
  const {part,build}=patterns(root,palette);
  const rows=rotor.rings.filter(t=>t.fixed===fixed);
  const blade=b=>{
    // A cambered section, extruded radially between drum and tip band.
    const ring=z=>Array.from({length:14},(_,j)=>{
      const t=Math.cos(tau*j/14),v=t*.5;
      const deflect=(fixed?1:-1)*(.57*v+.225*(1-t*t));
      return [v,deflect+.092*Math.sin(tau*j/14),z];
    });
    const a=ring(0),u=ring(1),paint=fixed?'machined':'bearing';
    b.loft(paint,a,u);
    b.face(paint,u);b.face(paint,a);
  };
  const n=fixed?134:142;
  batch(root,palette,fixed?'Stationary shrouds':'Rotor lacing',b=>{
    for(const row of rows){
      const {x,inner,outer,section,index}=row;
      for(let j=0;j<(fixed?n/2:n);j++){
        const theta=-tau*(j+(fixed?.5:index*.119))/n;
        const p=[x,inner*Math.sin(theta),inner*Math.cos(theta)];
        // Static matrices ride the common rotor. Alternate rows are
        // fixed to the lower casing, the upper halves lift with its lid.
        const a=part('Parsons blade',blade);
        const ang=fixed?theta-Math.PI/2:theta;
        p[1]=inner*Math.sin(ang);p[2]=inner*Math.cos(ang);
        place(a,p,-ang).scale(new T.Vector3(section,section,outer-inner));
      }
      if(!fixed)torus(b,'machined',[x,0,0],fore,outer-.022,.013,112,5);
      else half(b,'blued',-1,x-.041,x+.041,outer+.081,outer+.081,.098,48);
    }
  });
  build()();
}
function rotorBody(b,t){
  const {radius,length}=t,u=length/2;
  axis(b,'gunmetal',-u,length,radius,radius,96);
  for(const k of [-1,1]){
    axis(b,'machined',u*k,k*.155,radius,radius-.107);
    axis(b,'blued',(u+.153)*k,k*.181,radius-.181,.652);
    axis(b,'bearing',(u+.334)*k,k*.089,.683);
    axis(b,'machined',(u+.423)*k,k*.396,.549,.381);
    bolts(b,[(u+.152)*k,0,0],[k,0,0],radius-.131,36,.048);
    for(const p of [0,1,2,3])axis(b,'blued',k*(u+.435+p*.081),k*.032,.573);
  }
}
function valveDuct(b,q,s,condenser){
  // Rectangular steam eduction boxes and two-piece electric sluice gates.
  // The long duct axis lies across the ship. pp. 52, 60 and Fig. 51.
  const x=q.body.x-1.34,z=q.z;
  const w=8.5*.3048,h=10.5*.3048;
  const ring=([[x,y,mid],width,height])=>[
    [x-width/2,y,mid-height/2],[x+width/2,y,mid-height/2],
    [x+width/2,y,mid+height/2],[x-width/2,y,mid+height/2]
  ];
  const frames=exhaustHood(q,condenser).map(ring);
  for(let j=1;j<frames.length;j++)b.loft('gunmetal',frames[j-1],frames[j]);
  for(const v of [2.799,3.426,3.677]){
    const p=ring([[x,s*v,z+2.81],w+.035,h+.053]);
    for(let i=0;i<4;i++)b.beam('blued',p[i],p[(i+1)%4],.14,.155);
  }
  const y=s*3.217;
  for(const dx of [-w*.44,w*.44]){
    const p=[x+dx,y,z+4.331];
    turn(b,'machined',p,up,0,.823,.066);
    turn(b,'casting',p,up,.587,.189,.211);
    wheel(b,add(p,up,.849),up,.252,'blackened',7);
  }
  turn(b,'machined',[x,y,z+4.998],fore,-1.316,2.631,.054);
  turn(b,'casting',[x,y,z+4.998],fore,-.397,.794,.276);
  for(let j=-3;j<=3;j++)turn(b,'blued',[x,y,z+4.998],fore,j*.076,.019,.291);
}
function bearings(b,d){
  const {turbine:q}=d,z=q.base;
  const {body,shaft}=q;
  const h=shaft.at(body.x)[2];
  b.box('gunmetal',q.x,0,z,q.w,2.051,.246);
  for(const k of [-1,1]){
    b.box('casting',body.x,k*1.991,z,body.w,.455,1.413);
    for(let j=0;j<=6;j++){
      const x=body.a+j*body.w/6;
      b.beam('blued',[x,k*2.212,z+.09],[x,k*1.926,h-1.416],.181,.198);
      turn(b,'machined',[x,k*2.302,z],up,0,.155,.059,.059,6);
    }
  }
  for(const x of [body.a-1.403,body.b+1.106,body.b+3.566]){
    const p=shaft.at(x),length=p[2]-z;
    b.box('casting',x,0,z+.21,1.047,1.256,length-.55);
    b.box('blued',x,0,p[2]-.121,1.112,1.777,.191);
    turn(b,'casting',p,fore,-.47,.94,.712);
    for(const k of [-1,1]){
      turn(b,'bearing',p,fore,k*.472,k*.104,.498);
      for(const j of [-1,1]){
        turn(b,'machined',[x+k*.348,j*.763,p[2]],up,.061,.142,.062,.062,6);
        turn(b,'blued',[x+k*.348,j*.763,p[2]],up,.202,.048,.039);
      }
    }
    pipe(b,'copper',[[x,.295,p[2]+.547],[x,.295,p[2]+.786],[x,1.158,p[2]+.786],[x,1.158,z+.175]],.045);
    pipe(b,'copper',[[x,1.158,z+.175],[x,0,z+.175]],.044);
  }
}
// An illustration of centrifugal action on the after bearing. Both
// links have equal length. Their vertical projection lifts the sleeve.
export function governorPosition(t){
  return add(t.shaft.at(t.body.a-1.403),up,.696);
}
function ballGovernor(parent,palette,t,clock){
  const root=new T.Group();root.name='Proell governor';parent.add(root);
  root.position.set(...governorPosition(t));
  const O=[0,0,0],length=.312,top=.843;
  batch(root,palette,'Governor drive',b=>{
    turn(b,'casting',O,up,-.082,.261,.21,.13);
    flange(b,add(O,up,.023),up,.163,10);
    turn(b,'bearing',O,up,.182,.074,.089);
    turn(b,'machined',O,up,.211,.668,.024);
    turn(b,'bearing',O,up,top,.068,.043,.019);
    for(const s of [-1,1]){
      const y=s*.422;
      turn(b,'blued',[0,y,-.396],up,0,1.389,.025);
      turn(b,'brass',[0,y,.923],up,0,.073,.037);
      b.beam('casting',[0,y,.981],[0,0,.981],.051,.053);
    }
    turn(b,'blued',O,up,.909,.083,.054);
    turn(b,'bearing',[-.131,0,.091],fore,0,-.139,.069);
    pipe(b,'copper',[[-.256,0,.091],[-.256,-.257,.091],[-.256,-.257,-.172],[-.256,-.647,-.172],[-.256,-.647,-.777]],.022);
  });
  const drive=new T.Group();root.add(drive);
  const race=batch(drive,palette,'Sliding governor collar',b=>{
    turn(b,'bearing',O,up,-.069,.144,.059);
    turn(b,'oxideRed',O,up,-.012,.024,.061);
    turn(b,'machined',O,fore,-.088,.176,.029);
  });
  const links=[];
  const metal=palette.bearing.clone();metal.vertexColors=false;
  for(const s of [-1,1]){
    const weight=new T.Mesh(new T.SphereGeometry(.082,24,18),metal);
    drive.add(weight);
    const [upper,lower]=[1,-1].map(k=>batch(drive,palette,'Governor links',b=>{
      b.beam('blued',O,[0,0,-k*length],.036,.035);
      turn(b,'machined',O,fore,-.061,.122,.026);
      turn(b,'bearing',[0,0,-k*length],fore,-.081,.162,.031);
    }));
    upper.position.z=top;
    links.push(()=>{
      const a=.218+Math.min(1,clock.centre.rpm/190)*.935,h=length*Math.cos(a);
      upper.rotation.x=s*a;lower.rotation.x=-s*a;
      weight.position.set(0,s*length*Math.sin(a),top-h);
      lower.position.z=race.position.z=top-2*h;
    });
  }
  return ()=>{drive.rotation.z=clock.centre.phase;for(const fn of links)fn();};
}
export function parsonsWorks(parent,palette,d,clock,study){
  const root=new T.Group();root.name='Parsons low-pressure turbine';parent.add(root);
  const q=d.turbine,t=d.reaction;
  const govern=ballGovernor(root,palette,q,clock);
  const shaft=new T.Group();shaft.name='Centre shaft';root.add(shaft);
  shaft.position.set(...t.bearing);shaft.rotation.y=-t.tilt;
  const top=batch(shaft,palette,'Upper casing',b=>casing(b,1,q.body.w));
  batch(shaft,palette,'Lower casing',b=>casing(b,-1,q.body.w));
  batch(root,palette,'Bearing seats',b=>bearings(b,d));
  const ducts=batch(root,palette,'Exhaust gates',b=>{
    for(const k of [-1,1])valveDuct(b,q,k,d.condensers[k===1?0:1]);
  });
  const wheel=batch(shaft,palette,'Turbine shaft couplings',b=>{
    axis(b,'machined',(q.a-t.bearing[0])/Math.cos(t.tilt),q.w/Math.cos(t.tilt),q.shaft.radius);
    for(const x of [-3.859,3.578,5.493]){
      axis(b,'blued',x-.123,.246,.524);
      bolts(b,[x+.123,0,0],fore,.448,10,.052,.074,'machined');
      axis(b,'bearing',x-.017,.034,.531);
    }
  });
  let rotor,stators;
  function section(open){
    if(!study)return;
    if(open&&!rotor){
      rotor=batch(shaft,palette,'Bladed drum',b=>rotorBody(b,t));
      stators=new T.Group();shaft.add(stators);
      vanes(rotor,palette,t,false);vanes(stators,palette,t,true);
    }
    top.visible=!open;ducts.visible=!open;
    if(rotor)rotor.visible=stators.visible=open;
  }
  function refresh(){
    govern();
    wheel.rotation.x=clock.centre.phase;
    if(rotor)rotor.rotation.x=clock.centre.phase;
  }
  return {root,section,refresh};
}
