import * as T from 'three';
import {compressorMotion,hallRod,hallThrow} from '../ship/coldPlant.js';
import {tau} from '../ship/engineMotion.js';
import {batch,patterns,turn,up,port,fore,add,pipe,bolts,wheel,flange,torus} from './plantParts.js';

const O=[0,0,0];
function makerPlate(){
  const c=document.createElement('canvas');c.width=768;c.height=384;
  const g=c.getContext('2d');g.fillStyle='#252b2a';g.fillRect(0,0,768,384);
  g.fillStyle=g.strokeStyle='#d0b482';g.lineWidth=9;
  g.strokeRect(10,10,748,364);g.textAlign='center';
  g.font='bold 77px Georgia';g.fillText('J. & E. HALL LTD',384,108);
  g.font='bold 57px Georgia';g.fillText('D A R T F O R D',384,205);
  g.fillText('E N G L A N D',384,287);
  for(const x of [39,729])for(const y of [37,345]){
    g.beginPath();g.arc(x,y,9,0,tau);g.fill();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({map,roughness:.42,metalness:.23});
}
function bed(b,q){
  const {a,x,y,w,h,base:z,b:end}=q;
  b.box('blued',x,y,z,w,h,.146);
  b.box('casting',x-.776,y,z+.136,w-1.616,h-.095,.649);
  b.box('edge',x-.776,y,z+.782,w-1.577,h-.057,.097);
  for(const k of [-1,1]){
    b.box('casting',end-.805,y+k*(h/4+.087),z+.136,1.542,h/2-.226,.649);
    b.box('edge',end-.8,y+k*(h/4+.087),z+.782,1.577,h/2-.208,.097);
  }
  for(const side of [-1,1]){
    const n=[0,side,0],v=y+side*(h/2-.045);
    for(const k of [0,1,2]){
      const p=[a+.418+1.321*k,v,z+.289];
      turn(b,'blued',p,n,0,.038,.146);
      bolts(b,add(p,n,.039),n,.115,6,.013);
    }
    for(let j=0;j<24;j++)turn(b,'machined',[a+.132+j*(w-.264)/23,v,z+.878],up,0,.039,.024,.024,6);
    const bearing=[end-.682,y+side*.917,z+1.359];
    b.box('casting',bearing[0],bearing[1],z+.878,.618,.256,.505);
    turn(b,'blued',bearing,n,-.121,.249,.248);
    turn(b,'bearing',bearing,n,.131,.044,.172);
    turn(b,'brass',bearing,up,.241,.109,.057);
    for(const k of [-1,1])turn(b,'machined',add(bearing,fore,k*.211),up,0,.21,.031,.031,6);
    // Steam exhaust into the surface condenser, with circulating and feed pumps.
    const u=[end-1.682,y+side*.879,z+.481];
    turn(b,'gunmetal',u,fore,-.712,1.421,.266);
    for(const j of [-1,1])flange(b,add(u,fore,j*.596),fore,.268,12);
    for(const j of [-1,1]){
      const p=[u[0]+.258*j,v,z+.352];
      turn(b,'bearing',p,up,0,.383,.091);
      turn(b,'machined',p,up,.353,.162,.033);
      turn(b,'blued',p,up,.514,.089,.077);
      pipe(b,'copper',[p,add(p,up,-.105),[u[0]+j*.486,v,z+.247],[u[0]+j*.486,u[1],z+.412]],.029);
    }
  }
}
function unit(b,v,q){
  const {compressor:p,cylinder:u,crank,s}=v;
  const [x,y,z]=p;
  // Squared steel compressor, gland, steam cylinder and guides.
  b.box('gunmetal',x,y,z-.205,.541,.441,.412);
  for(const k of [-1,1]){
    turn(b,'bearing',p,fore,k*.268,k*.062,.119);
    const a=add(p,fore,k*.174);
    turn(b,'blued',a,up,.193,.07,.084);
    turn(b,'machined',a,up,.26,.042,.065,.065,6);
    turn(b,'casting',a,up,-.481,.295,.069);
    b.box('edge',u[0]+.311*k,y,z-.482,.113,.634,.242);
    turn(b,'blued',u,fore,k*.355,k*.052,.392);
    bolts(b,add(u,fore,k*.411),[k,0,0],.323,16,.026);
    turn(b,'bearing',u,fore,k*.406,k*.081,.101);
    b.box('blued',(u[0]+crank[0])*.5,y+k*.217,z-.471,crank[0]-u[0]-.577,.092,.216);
    b.box('machined',crank[0]-1.108,y+k*.184,z-.13,.889,.104,.057);
    b.box('casting',crank[0]-1.108,y+k*.184,z-.299,.127,.104,.176);
    b.beam('blued',[x,y+.148*k,z+.126],[u[0]-.395,y+.148*k,z+.126],.044,.045);
  }
  turn(b,'casting',u,fore,-.357,.714,.355,.355,32);
  turn(b,'gunmetal',u,up,.328,.189,.139);
  const v1=add(u,up,.521);
  turn(b,'blued',v1,port,-.191,.382,.126);
  turn(b,'bearing',v1,fore,-.264,.254,.04);
  wheel(b,add(v1,fore,-.264),fore,.137,'blackened');
  pipe(b,'gunmetal',[add(u,port,s*.184),add(u,port,s*.386),[crank[0]-1.177,y+s*.386,z],[crank[0]-1.177,y+s*.386,q.base+.49]],.067);
  pipe(b,'copper',[add(p,up,-.069),[x,y-s*.254,z-.069],[x,y-s*.254,z-.563]],.036);
}
function rotor(b){
  // The crank pin is the only shaft between each pair of cheeks.
  turn(b,'machined',O,port,-.394,.788,.094);
  for(const k of [-1,1]){
    turn(b,'blued',O,port,.747*k,.364*k,.117);
    turn(b,'machined',O,port,.235*k,.157*k,.183);
    turn(b,'blued',O,port,.077*k,.062*k,.266);
    torus(b,'machined',[0,k*.104,0],port,.723,.054,64);
    for(let j=0;j<48;j++){
      const a=j*tau/48,p=t=>[.677*Math.cos(t),k*.084,.677*Math.sin(t)];
      b.beam('blued',p(a),p(a+tau/48),.184,.137);
    }
  }
  for(let i=0;i<8;i++){
    const f=i*tau/8;
    b.beam('casting',O,[.67*Math.cos(f),0,.67*Math.sin(f)],.109,.118);
  }
  for(const s of [-1,1]){
    const angle=s>0?Math.PI/2:0;
    const x=hallThrow*Math.cos(angle),z=hallThrow*Math.sin(angle);
    for(const k of [-1,1]){
      const y=s*.571+k*.144;
      turn(b,'blued',[0,y,0],port,-.045,.09,.147);
      b.beam('casting',[0,y,0],[x,y,z],.092,.217);
      turn(b,'blued',[x,y,z],port,-.045,.09,.124);
    }
    turn(b,'machined',[x,s*.571,z],port,-.133,.266,.071);
  }
}
function brineFlat(b,c){
  const {z,a,b:end,lo,hi,pumps,units,split}=c;
  const x=(a+end)/2,y=(lo+hi)/2;
  b.box('tread',x,y,z-.093,end-a,hi-lo,.093);
  b.box('blued',x,lo,z-.19,end-a,.116,.244);
  b.box('paint',x,hi,z,end-a,.046,2.336);
  for(const j of [0,1,2,3,4,5,6]){
    const v=a+.079+(end-a-.158)*j/6;
    b.box('steel',v,y,z-.173,.095,hi-lo,.089);
    turn(b,'blued',[v,lo,z],up,.013,1.023,.029);
  }
  for(const k of [.533,1.044])turn(b,'blued',[a,lo,z+k],fore,0,end-a,.033);
  for(const v of [a+.077,split,end-.077])for(const u of [lo,hi]){
    turn(b,'steel',[v,u,z],up,-.128,c.ceiling-z+.128,.055);
    b.beam('steel',[v,u,z+1.814],[v,u+.514*(u===lo?1:-1),c.ceiling-.053],.079,.079);
  }
  for(const {evaporator:p} of units){
    const [x,y,h]=p;
    b.box('casting',x,y,z,1.461,1.747,.33);
    b.box('lagging',x,y,z+.258,1.32,1.702,1.185);
    b.box('blued',x,y,z+1.414,1.38,1.742,.093);
    for(const k of [-1,1]){
      b.box('casting',x+k*.497,y,z+.302,.065,1.759,1.245);
      turn(b,'bearing',[x+k*.497,y-.912,h],up,-.322,.649,.054);
      turn(b,'machined',[x+k*.497,y-.912,h],port,-.144,.117,.031);
      wheel(b,[x+k*.497,y-1.072,h],port,.102);
      turn(b,'gunmetal',[x+k*.289,y,z+1.501],up,0,.114,.209);
      bolts(b,[x+k*.289,y,z+1.615],up,.154,8,.019);
    }
  }
  for(const [x,y,z] of pumps){
    b.box('blued',x,y,z,.948,.924,.119);
    for(const k of [-1,1]){
      const p=[x,y+k*.205,z];
      turn(b,'bearing',p,up,.111,.496,.173);
      flange(b,add(p,up,.609),up,.173,8);
      turn(b,'casting',p,up,1.106,.511,.198);
      flange(b,add(p,up,1.617),up,.198,8);
      for(const side of [-1,1])turn(b,'blued',add(p,fore,side*.148),up,.627,.499,.024);
    }
    turn(b,'bearing',[x,y,z+.431],port,-.454,.908,.068);
    wheel(b,[x,y-.467,z+.431],port,.121);
  }
}
export function refrigeration(parent,palette,d,clock){
  const root=new T.Group();root.name='J. & E. Hall duplex CO₂ plant';parent.add(root);
  const c=d.cold,parts=patterns(root,palette),motions=[];
  if(!c)return {root,refresh(){}};
  const plate=makerPlate();
  const flat=batch(root,palette,'Orlop evaporator recess',b=>brineFlat(b,c));
  for(const [i,q] of d.chill.entries()){
    const name=new T.Mesh(new T.PlaneGeometry(.947,.438),plate);
    name.position.set(q.a+1.467,q.lo+.039,q.base+.479);name.rotation.x=Math.PI/2;root.add(name);
    const flywheel=parts.part('Hall flywheels',rotor);
    const list=c.units.slice(2*i,2*i+2);
    const shaft=[q.b-.682,q.y,q.base+1.359];
    const angle=()=>(clock.coldPhase??clock.aux)*2+i*1.973;
    motions.push(()=>flywheel.makeRotationY(-angle()).setPosition(...shaft));
    batch(root,palette,q.id,b=>{
      bed(b,q);
      const p=add(list[0].cylinder,up,.521);
      turn(b,'blued',p,port,0,1.142,.106);
      for(const {crank,s} of list){
        const link=parts.part('Hall connecting rods',g=>{
          turn(g,'machined',O,fore,0,hallRod,.042,.061);
          for(const x of [0,hallRod]){
            turn(g,'blued',[x,0,0],port,-.093,.186,.106);
            turn(g,'bearing',[x,0,0],port,-.096,.192,.087);
          }
        });
        const slider=parts.part('Hall piston rods',g=>{
          turn(g,'machined',O,fore,-2.712,2.712,.041);
          g.box('casting',0,0,-.094,.17,.316,.139);
          turn(g,'bearing',O,port,-.159,.318,.054);
        });
        motions.push(()=>{
          const u=compressorMotion(angle()+(s>0?Math.PI/2:0));
          const pos=add(crank,fore,u.head);
          slider.makeTranslation(...pos);link.makeRotationY(-u.swing).setPosition(...pos);
        });
      }
      for(const u of list)unit(b,u,q);
    });
  }
  for(const [i,p] of c.pumps.entries())for(const k of [-1,1]){
    const rod=parts.part('Brine pump rods',b=>{
      turn(b,'machined',O,up,-.397,.794,.035);
      turn(b,'blued',O,up,-.043,.086,.094);
    });
    motions.push(()=>rod.makeTranslation(p[0],p[1]+k*.205,p[2]+.877+k*.119*Math.sin((clock.coldPhase??clock.aux)+i*1.783)));
  }
  const flush=parts.build();
  function refresh(){for(const fn of motions)fn();flush();}
  refresh();return {root,flat,refresh};
}
