import * as T from 'three';
import {add,batch,turn,up,fore,port,bolts,pipe,flange,wheel,patterns,place,torus} from './plantParts.js';
import {tau} from '../ship/engineMotion.js';

import {surfaceCondenser} from './condenser.js';

function strainer(b,p){
  turn(b,'casting',p,up,-.661,1.347,.844);
  for(const h of [-.577,.673])flange(b,add(p,up,h),up,.82,18);
  for(const j of [-1,1])turn(b,'gunmetal',p,up,j*.634,j*.334,.719,.542);
  for(let j=0;j<16;j++){
    const a=tau*j/16;
    turn(b,'blued',add(p,[Math.cos(a),Math.sin(a),0],.84),up,-.538,1.125,.022,.022,6);
  }
}
function changeBody(b,v){
  const {change:p,strainer:q,s}=v;
  strainer(b,q);
  turn(b,'casting',p,up,-1.344,2.644,.917,.917,40);
  for(const z of [-1.242,-.972,.81,1.279])flange(b,add(p,up,z),up,.925,24);
  turn(b,'gunmetal',p,up,1.317,.277,.873,.397);
  turn(b,'bearing',p,up,1.553,.179,.247);
  for(const k of [-1,1])turn(b,'blued',add(p,fore,.387*k),up,1.433,1.603,.069);
  b.box('casting',p[0],p[1],p[2]+2.938,1.065,.459,.184);
  const a=add(p,port,-s*1.173);
  turn(b,'blued',a,up,0,2.199,.146);
  turn(b,'bearing',add(a,up,2.196),fore,-.234,.468,.172);
  const c=add(p,port,-s*1.951);
  turn(b,'casting',c,up,.081,1.241,.206);
  for(const z of [.036,1.269])turn(b,'blued',c,up,z,.097,.268);
  const [x,y,z]=p;
  // Carry both hydraulic cylinders on the changeover valve bridge.
  const width=Math.abs(y);
  b.box('blued',x,y/2,z-.145,1.143,width,.192);
  for(const j of [-1,1]){
    const u=x+j*.453;
    b.beam('casting',[u,s*.47,z-.186],[u,y,z-1.236],.104,.117);
    b.beam('edge',[u,0,z-.194],[u,y,z-.194],.089,.172);
    turn(b,'machined',[u,c[1],z],up,-.096,.142,.056,.056,6);
  }
  turn(b,'blued',c,up,-.068,.118,.313);
  b.box('casting',a[0],a[1],z-.102,.428,.431,.236);
  for(const j of [-1,1]){
    const u=x+j*.116,h=z+.692+j*.437;
    pipe(b,'copper',[[u,c[1],h],[u,s*.231,h],[u,s*.231,z-.449],[u,y-s*.501,z-.449],[u,y-s*.501,z-1.368],
      [u,y,z-1.368]],.035);
    flange(b,[u,s*.231,z+.154],up,.042,4);
  }
}
function airPump(b,p){
  // Weir twin air and water barrels below one working head.
  const a=add(p,up,-1.411);
  b.box('blued',a[0],a[1],a[2],2.236,1.154,.247);
  for(const s of [-1,1]){
    const q=add(a,fore,.542*s);
    turn(b,'casting',q,up,.237,1.22,.519);
    for(const z of [.264,1.337,1.47])flange(b,add(q,up,z),up,.509,12);
    for(const j of [-1,1])turn(b,'machined',add(q,port,j*.367),up,1.461,1.234,.049);
    turn(b,'casting',q,up,2.679,.765,.394);
    flange(b,add(q,up,3.417),up,.413,12);
    const v=add(q,up,.743);
    turn(b,'blued',v,port,-.649,1.288,.185);
    for(const k of [-1,1])flange(b,add(v,port,k*.582),[0,k,0],.189,8);
  }
}
function circulator(b,q){
  const {x,y,base:z,w}=q,p=[x-.73,y,z+.865];
  b.box('blued',x,y,z,w,1.078,.171);
  turn(b,'bearing',p,fore,-.312,.624,.84,.84,32);
  for(const k of [-1,1]){
    flange(b,add(p,fore,k*.309),[k,0,0],.827,24);
    turn(b,'casting',p,fore,k*.347,k*.281,.674,.412);
  }
  turn(b,'machined',p,fore,-1.016,3.459,.124);
  for(const j of [0,1]){
    const a=add(p,fore,1.274+.856*j);
    b.box('casting',a[0],y,z+.149,.664,.966,.882);
    for(const k of [-1,1]){
      const btm=add(a,port,k*.418);
      b.beam('casting',btm,add(add(a,port,k*.33),up,1.92),.156);
    }
    const r=(j?.283:.165)+.07;
    turn(b,'casting',a,up,1.879,.784,r);
    for(const h of [1.927,2.635])flange(b,add(a,up,h),up,r,12);
    turn(b,'bearing',a,up,2.676,.163,.088);
  }
}
export function returnPlant(parent,palette,d,circuit,clock){
  const root=new T.Group();root.name='Condensing plant';parent.add(root);
  const {part,build}=patterns(root,palette),arms=[],rods=[];
  const condensers=d.condensers.map(q=>surfaceCondenser(parent,palette,q));
  batch(root,palette,'Water boxes and changeover valves',b=>{
    for(const q of d.circulating){
      circulator(b,q);
      for(const j of [0,1]){
        const mat=part('Circulating pump rods',g=>turn(g,'machined',[0,0,0],up,0,1.591,.081));
        rods.push(()=>place(mat,[q.x+.544+.856*j,q.y,q.base+1.529+.1905*Math.sin(3*clock.aux+j*1.57+q.x)]));
      }
    }
    for(const v of circuit.sides){
      const {s,change:p,airPumps}=v;
      changeBody(b,v);
      for(const air of airPumps)airPump(b,air);
      for(const air of airPumps)for(const k of [-1,1]){
        const mat=part('Air pump rods',g=>{
          turn(g,'bearing',[0,0,0],up,-.897,1.795,.076);
          g.box('blued',0,0,-.085,.351,.679,.151);
        });
        rods.push(()=>place(mat,[air[0]+k*.542,air[1],air[2]+.683+k*.267*Math.sin(clock.aux+s+air[0])]));
      }
      const stem=part('Changeover spindles',g=>turn(g,'machined',[0,0,0],up,-.924,.985,.089));
      const ram=part('Changeover rams',g=>turn(g,'machined',[0,0,0],up,-1.292,1.308,.077));
      const arm=part('Hydraulic rockers '+s,g=>{
        g.beam('casting',[0,-.859*s,0],[0,1.258*s,0],.248,.159);
        for(const j of [-.778,0,1.173]){
          turn(g,'bearing',[0,j*s,0],fore,-.181,.363,.122);
          for(const k of [-1,1])turn(g,'machined',[0,j*s,0],fore,k*.18,k*.037,.061,.061,6);
        }
      });
      arms.push(()=>{
        const tilt=(clock.change-.5)*.417;
        place(stem,add(p,up,2.196+1.173*Math.sin(tilt)));
        place(ram,add(add(p,port,-s*1.951),up,2.196-.778*Math.sin(tilt)));
        place(arm,add(add(p,port,-s*1.173),up,2.196),s*tilt);
      });
    }
  });
  const flush=build();
  function refresh(){for(const fn of arms)fn();for(const fn of rods)fn();flush();}
  refresh();return {root,refresh,condensers};
}
