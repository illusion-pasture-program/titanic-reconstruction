import * as T from 'three';
import {medium} from '../ship/steamCircuit.js';
import {tau} from '../ship/engineMotion.js';
import {along} from './batch.js';
import {patterns,place,add,sub,unit,len,turn,bolts,tube,pipe,flange,wheel,batch,fore,port,up,fairPipe,torus} from './plantParts.js';

export function pipework(b,paths){
  for(const path of paths){
    const {points,r,key}=path,paint=medium[key][2];
    const line=path.line=fairPipe(points,r);
    if(path.duct)continue;
    tube(b,paint,line,r,r>.41?32:r>.15?22:r>.06?12:8);
    if(r<.05)continue;
    for(let i=1;i<line.length;i++){
      const a=line[i-1],q=line[i],delta=sub(q,a),length=len(delta);
      if(length<Math.max(r*1.41,.74))continue;
      const axis=unit(delta),joints=Math.max(1,Math.round(length/3.93));
      for(let n=0;n<joints;n++){
        const p=along(a,q,(n+.571)/joints);
        flange(b,p,axis,r,r>.23?12:r>.113?6:0,r>.24?'blued':'gunmetal');
        if(key==='exhaust'&&length>3.1&&n===0){
          // Welded exhaust trunks with sprung disc expansion joints.
          const centre=add(p,axis,-.401);
          for(const k of [-1,1])turn(b,'gunmetal',centre,axis,.116*k,-.087*k,r+.061,r+.351,36);
          turn(b,'blued',centre,axis,-.03,.06,r+.357,r+.357,36);
          bolts(b,add(centre,axis,.031),axis,r+.316,36,.027);
        }
      }
      if(key==='main'||key==='auxiliary')for(let j=.347;j<length;j+=.474)
        turn(b,'bearing',a,axis,j,.012,r+.003,r+.003,16,.7);
      if(key==='exhaust')for(let j=1.123;j<length;j+=1.814)
        turn(b,'blued',a,axis,j,.068,r+.015,r+.015,32);
    }
  }
}
function stopValve(b,p,r,dir){
  turn(b,'casting',p,fore,-r*1.17,r*2.33,r*1.38);
  for(const k of [-1,1])flange(b,add(p,fore,r*1.183*k),fore,r*1.197,12);
  turn(b,'casting',p,dir,0,r*1.68,r*1.41,r*.962);
  flange(b,add(p,dir,1.633*r),dir,r*1.054,12);
  turn(b,'machined',p,dir,r*1.68,r*1.982,.052);
  turn(b,'bearing',p,dir,r*1.771,r*.481,r*.435);
  for(const k of [-1,1])turn(b,'casting',add(p,fore,k*r*.67),dir,r*1.69,r*1.31,.034);
  wheel(b,add(p,dir,r*3.329),dir,r*1.097,'oxideRed',8);
}
function pressureVessel(b,p,r,h){
  turn(b,'gunmetal',p,up,0,h,r,r,32);
  for(const k of [-1,1]){
    const q=add(p,up,k>0?h:0);
    turn(b,'gunmetal',q,up,0,k*r*.29,r,r*.744,32);
    turn(b,'gunmetal',q,up,k*r*.29,k*r*.131,r*.744,r*.204,32);
    flange(b,q,up,r,24);
  }
  const end=add(p,up,h);
  turn(b,'casting',end,up,.17*r,.811*r,.144);
  turn(b,'brass',end,up,.982*r,.171,.11,.12);
  const v=add(p,up,h*.41);
  turn(b,'casting',v,fore,0,-r-.196,.289);
  flange(b,add(v,fore,-r-.146),[-1,0,0],.289,14);
}
// Representative hydraulic servo beneath the HP throttle. The cylinder
// and port pipes stay fixed. The polished stem and brass collar travel.
export function regulators(root,palette,circuit,clock){
  const group=new T.Group();group.name='HP throttles';root.add(group);
  const joints=circuit.sides.map(({s,throttle:p},i)=>{
    const out=[0,s,0],stem=add(p,up,-1.458);
    batch(group,palette,'Brown throttle engine',b=>{
      turn(b,'casting',p,out,-.385,.77,.351);
      turn(b,'casting',p,up,-.487,.522,.281,.354);
      flange(b,add(p,up,-.452),up,.294,14);
      for(const k of [-1,1]){
        flange(b,add(p,out,k*.392),out,.287,12);
        turn(b,'blued',add(stem,fore,k*.215),up,-.026,.979,.035);
        turn(b,'machined',add(stem,fore,k*.215),up,.967,.08,.047,.047,6);
        const end=add(stem,up,k<0?-.54:-.082);
        pipe(b,'copper',[end,add(end,fore,k*.338),add(add(end,fore,k*.338),out,.533),
          add(add(add(end,fore,k*.338),out,.533),up,-.842),add(add(end,up,-.842),out,.533)],.021);
      }
      turn(b,'bearing',p,up,-.57,.119,.143);
      turn(b,'casting',stem,up,-.61,.61,.236);
      for(const z of [-.621,-.032])flange(b,add(stem,up,z),up,.24,10);
      turn(b,'bearing',stem,up,0,.092,.109);
      turn(b,'casting',add(add(stem,up,-.842),out,.533),up,-.208,.362,.072);
    });
    const rod=batch(group,palette,'Throttle spindle',b=>{
      turn(b,'machined',[0,0,0],up,-.638,1.364,.061);
      turn(b,'bearing',[0,0,0],up,-.075,.154,.12);
      turn(b,'oxideRed',[0,0,0],up,-.026,.052,.128);
    });
    return ()=>rod.position.set(...add(stem,up,.23+clock.wings[i].throttle*.48));
  });
  return {root:group,refresh(){for(const f of joints)f();}};
}
export function processGear(b,circuit,room){
  const {heater,surface}=circuit;
  pressureVessel(b,add(heater,up,-1.214),.826,2.26);
  turn(b,'gunmetal',surface,port,-1.699,3.416,.607,.607,32);
  for(const s of [-1,1]){
    const q=add(surface,port,s*1.663);
    flange(b,q,[0,s,0],.607,24);
    turn(b,'blued',q,port,s*.063,s*.186,.584,.387,32);
    b.box('casting',q[0],q[1],q[2]-.744,1.449,.121,.172);
    b.beam('casting',[room.K,q[1],q[2]-1.88],add(q,up,-.722),.124);
    const u=add(heater,port,s*.621);
    b.box('casting',u[0],u[1],u[2]-1.384,1.899,.139,.131);
    b.beam('casting',[room.K,u[1],u[2]-2.51],add(u,up,-1.369),.122);
  }
  for(const {s,stop,safety,split,throttle,bank:e,oilEnd} of circuit.sides){
    stopValve(b,stop,.274,up);stopValve(b,safety,.254,up);
    pressureVessel(b,add(split,up,-1.155),.382,1.418);

    const y=s*2.771,h=room.start+1.025;
    const base=[e.stations[3].x-1.813,y,h],socket=[stop[0],y,h];
    b.rod('machined',base,socket,.042,12);
    b.rod('machined',socket,add(stop,up,-.23),.048,12);
    b.rod('machined',base,[base[0],s*1.79,h],.042,12);
    for(const p of [base,socket])turn(b,'bearing',p,fore,-.134,.268,.108);
    for(const p of [stop,safety])flange(b,[room.K,p[1],p[2]],fore,.302,16);
    const feed=add(oilEnd,up,.082);
    b.box('casting',feed[0],feed[1],feed[2],.733,.454,.508);
    for(let j=0;j<5;j++){
      const p=add(add(feed,fore,(j-2)*.12),up,.51);
      turn(b,'brass',p,up,0,.072,.038);
      turn(b,'oil',p,up,.072,.126,.041);
      turn(b,'bearing',p,up,.198,.035,.049);
    }
    for(const q of e.stations){
      const p=[q.x,q.y+s*(q.r+.071),q.top-.29];
      for(const k of [-1,1]){
        const socket=add(p,fore,.517*k);
        turn(b,'casting',socket,port,-s*.289,s*.441,.122);
        wheel(b,add(socket,port,s*.196),[0,s,0],.126,'oxideRed');
        pipe(b,'copper',[socket,add(socket,up,-.601),[q.x,q.y+s*(q.r+.254),q.bottom+.147]],.031);
      }
    }
  }
}
function pump(b,feed){
  const r=feed?.2413:.1778,h=feed?1.112:1.019,p=[0,0,0];
  b.box('blued',0,0,0,.932,1.108,.139);
  turn(b,'casting',p,up,.136,.936,.337,.276);
  b.box('casting',0,0,.41,.779,.838,.423);
  for(const z of [.154,.88,h])flange(b,add(p,up,z),up,.304,10);
  for(const k of [-1,1])for(const l of [-1,1]){
    const point=[k*.263,l*.223,h];
    turn(b,'machined',point,up,0,1.163,.031);
    for(const z of [-.03,1.019])turn(b,'bearing',point,up,z,.119,.052,.052,6);
  }
  for(let j=-1;j<=1;j++){
    const v=[j*.256,-.43,.621];
    turn(b,'casting',v,port,0,-.079,.101);
    turn(b,'bearing',v,port,-.079,-.035,.081,.081,8);
  }
  turn(b,'casting',p,up,h+1.07,.765,r+.08);
  for(const z of [h+1.077,h+1.805])flange(b,[0,0,z],up,r+.106,12);
  turn(b,'gunmetal',p,up,h+1.844,.079,r+.08,r*.63);
  turn(b,'brass',p,up,h+1.919,.108,.094);
  b.box('casting',0,-r-.056,h+1.245,.41,.252,.383);
  const v=[0,-r-.259,h+1.473];
  turn(b,'brass',v,port,-.086,.244,.046);
  wheel(b,v,[0,-1,0],.137,'oxideRed');
  pipe(b,'copper',[[.28,0,h+1.379],[.404,0,h+1.379],[.404,-.237,h+.137],[.187,-.311,h+.137]],.031);
  for(const z of [h+.124,h+.993])turn(b,'bearing',p,up,z-.086,.132,.105);
}
function filter(b,q){
  const p=[q.x,q.y,q.base+.796];
  turn(b,'casting',p,fore,-.76,1.518,.35);
  for(const s of [-1,1]){
    const a=add(p,fore,s*.758);
    turn(b,'gunmetal',a,fore,0,s*.141,.352,.252);
    flange(b,a,[s,0,0],.344,20);
    b.box('blued',q.x+s*.48,q.y,q.base,.133,.51,.611);
    const u=add(p,fore,s*.425);
    turn(b,'casting',u,up,.246,.291,.143);
    flange(b,add(u,up,.523),up,.166,8);
    turn(b,'brass',u,up,.552,.139,.031);
    wheel(b,add(u,up,.699),up,.123,'blackened');
  }
}
function auxiliary(b,q){
  const p=[q.x,q.y,q.base],s=Math.sign(q.y);
  b.box('blued',q.x,q.y,q.base,q.w,q.h,.149);
  for(const j of [-1,1]){
    const v=add(p,fore,j*.217);
    for(const z of [.144,1.062]){
      turn(b,'casting',v,up,z,.454,.181);
      for(const a of [z,z+.458])turn(b,'blued',v,up,a,.034,.206);
    }
    for(const a of [.613,1.05])turn(b,'bearing',v,up,a-.037,.081,.069);
    for(const k of [-1,1])turn(b,'casting',add(v,port,.189*k),up,.589,.493,.026);
  }
  pipe(b,'copper',[[q.x-.219,q.y,q.base+1.484],[q.x-.219,q.y,q.base+1.81],
    [q.x+.219,q.y,q.base+1.81],[q.x+.219,q.y,q.base+1.484]],.052);
  turn(b,'bearing',p,up,.628,.432,.057);
  turn(b,'casting',add(p,up,1.273),port,0,-s*.341,.073);
  wheel(b,[q.x,q.y-s*.36,q.base+1.273],[0,-s,0],.153);
}
export function auxiliaries(parent,palette,d,clock){
  const root=new T.Group();root.name='Water and auxiliary services';parent.add(root);
  const {part,build}=patterns(root,palette),pumps=[],services=[];
  function slider(q,x,phase,z=.838){
    const moving=part('Duplex and auxiliary pump rods',g=>{
      turn(g,'machined',[0,0,0],up,-.417,.834,.041);
      turn(g,'bearing',[0,0,0],up,-.061,.122,.062);
    });
    services.push(()=>place(moving,[x,q.y,q.base+z+.126*Math.cos(clock.aux+phase)]));
  }
  batch(root,palette,'Filters, hotwells and auxiliary condenser',b=>{
    for(const q of d.pumps){
      const {x,y,base:z,key,w,h}=q;
      if(['feed','hotwell'].includes(key)){
        const feed=key==='feed';
        const frame=part(key+' pump',g=>pump(g,feed));
        frame.makeRotationZ(q.s===1?0:Math.PI).setPosition(x,y,z);
        const slider=part('Bronze pump rods',g=>{
          turn(g,'bearing',[0,0,0],up,-.953,1.907,.048);
          turn(g,'machined',[0,0,0],up,-.086,.172,.099);
          g.box('blued',0,0,-.035,.628,.125,.07);
        });
        pumps.push({q,slider,feed,offset:pumps.length*2.29});
      }else if(key==='filter')filter(b,q);
      else if(key==='auxiliary'){
        auxiliary(b,q);
        for(const k of [-1,1])slider(q,x+k*.217,x+k*.784);
      }else if(key==='auxAir'||key==='auxCooling'){
        const air=key==='auxAir';
        b.box('blued',x,y,z,w,h,.108);
        const p=[x,y,z];
        if(air){
          turn(b,'casting',p,up,.107,.592,.286);
          for(const a of [.155,.677,1.156,1.812])flange(b,add(p,up,a),up,.253,10);
          for(const k of [-1,1])turn(b,'blued',add(p,fore,k*.222),up,.665,.486,.039);
          turn(b,'casting',p,up,1.146,.691,.249);
          slider(q,x,2.418,.929);
          turn(b,'brass',p,up,1.811,.17,.062);
          wheel(b,add(p,up,1.993),up,.13,'oxideRed');
        }else{
          const centre=add(p,up,.403);
          turn(b,'casting',centre,fore,-.386,.431,.357);
          for(const j of [-.357,.007])flange(b,add(centre,fore,j),fore,.363,14);
          turn(b,'machined',centre,fore,.041,.295,.081);
          turn(b,'casting',centre,fore,.196,.272,.269);
          b.box('casting',x+.315,y,z+.11,.274,.303,.249);
          turn(b,'casting',add(p,fore,.29),up,.554,.534,.147);
          flange(b,[x+.29,y,z+1.084],up,.143,10);
          turn(b,'bearing',[x+.29,y,z+1.088],up,0,.103,.041);
        }
      }
      else if(key==='control'){
        b.box('casting',x,y,z,w,h,1.225);
        for(const a of [.07,1.216])b.box('blued',x,y,z+a,w+.07,h+.07,.065);
        for(const j of [-1,1])turn(b,'bearing',[x+j*.319,y,z],up,1.277,.064,.132);
      }else if(key==='auxCondenser'){
        const p=[x,y,z+.993];
        turn(b,'gunmetal',p,fore,-w/2,w,.644);
        for(const j of [-1,1]){
          flange(b,add(p,fore,(w/2-.118)*j),fore,.647,24);
          b.box('casting',x+j*w*.373,y,z,.218,1.102,.649);
          turn(b,'casting',add(p,fore,w*.31*j),up,.599,.272,.188);
          flange(b,add(add(p,fore,w*.31*j),up,.816),up,.191,10);
          turn(b,'casting',p,fore,j*.5*w,.095*j,.617,.49,36);
          turn(b,'blued',p,fore,j*(w*.5+.091),.071*j,.321);
          bolts(b,add(p,fore,j*(w*.5+.163)),[j,0,0],.263,14,.023);
          b.box('blued',x+j*w*.373,y,z, .348,1.257,.105);
        }
      }
    }
  });
  const flush=build();
  function refresh(){
    for(const fn of services)fn();
    for(const {slider,q,feed,offset} of pumps){
      const h=(feed?1.112:1.019)+.563;
      const phase=feed?clock.feed[q.pair].phase:clock.aux;
      const dz=Math.cos(phase+offset)*(feed?28:24)*.0127;
      place(slider,[q.x,q.y,q.base+h+dz]);
    }
    flush();
  }
  refresh();return {root,refresh};
}
