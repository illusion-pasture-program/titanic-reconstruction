import {height} from './structure.js';
import {raise,along} from './batch.js';

function meter(b,x,y,z,r){
  const at=t=>[x,y+t,z];
  b.rod('brass',at(-.046),at(-.006),r,18,r,.85,true);
  b.rod('ivory',at(-.006),at(0),r*.873,18,r*.873,1,true);
  const v=(a,k)=>[x+r*k*Math.sin(a),y+.002,z+r*k*Math.cos(a)];
  for(let i=-7;i<=7;i++)b.beam('ink',v(i*.17,.759),v(i*.17,i%3?.682:.52),.004,.003);
  b.beam('iron',v(0,-.314),v(-.431,.74),.006,.007);
  b.rod('iron',at(.001),at(.008),r*.115,8,r*.115,1,true);
}

// Fig. 125 master controls. Separate levers and two instruments per set.
// Fig. 126 feeder line is visually continuous across individual panels.
export function switchGear(b,k,w,d,h){
  if(k==='controller'){
    b.box('iron',0,-.116,.072,w-.037,.678,1.107);
    b.box('gunmetal',0,0,0,w,d,.104);
    b.box('gunmetal',0,.087,.098,w-.038,.706,.563);
    b.box('black',0,-.164,1.151,w-.056,.497,.077);
    for(const s of [-1,1]){
      b.box('ink',s*.322,-.108,1.204,.053,.058,.202);
      b.box('black',s*.322,-.177,1.274,.392,.26,.268);
      meter(b,s*.322,.001,1.409,.123);
    }
    for(let i=0;i<5;i++){
      const x=(i-2)*.244;
      b.box('brass',x,.229,1.001,.137,.013,.078,.71);
      b.box('cream',x,.237,1.007,.118,.008,.056);
      b.rod('brass',[x,.224,.795],[x,.254,.795],.053,9,.053,1,true);
      const lever=[x,.378,.878+i*.037];
      b.rod('silver',[x,.279,.638],lever,.014,7);
      b.rod('dark',lever,raise(lever,.129),.022,10,.028,1,true);
      b.box('brass',x,.344,.664,.08,.16,.014);
    }
  }else if(k==='feeder'){
    b.box('black',0,-.085,.018,w,.242,h-.025);
    b.box('iron',0,.036,.015,w-.017,.061,.771);
    for(const s of [-1,1]){
      b.box('paint',s*.243,.069,.052,.012,.029,.709);
      b.box('cream',0,.072,.39+s*.36,w-.027,.021,.023);
      const x=s*.121;
      meter(b,x,.166,1.618,.101);
      b.box('brass',x,.064,1.426,.089,.073,.066);
      b.box('ivory',x,.113,.929,.097,.137,.452);
      b.box('cream',x,.112,.867,.133,.155,.068);
      b.box('cream',x,.112,1.331,.133,.155,.068);
      for(const z of [.809,1.426,1.805])b.rod('brass',[x,.052,z],[x,.186,z],.025,10,.028,1,true);
      b.box('gunmetal',x,.081,1.887,.185,.169,.205);
      b.box('copper',x,.155,1.929,.102,.029,.084);
      b.rod('black',[x,.087,2.054],[x,.087,2.127],.031,8);
    }
  }else return false;
  return true;
}

export function holdEquipment(model){
  const {lock,gap}=model.houses.orlop;
  const leaves=lock.doors;
  const a=[gap.b,gap.lo],b=[gap.b,gap.hi];
  return {leaves,guard:[a,b]};
}
export function registerHolds(model,nav){
  const {guard,leaves}=holdEquipment(model);
  for(const {pivot,endPoint,leaf} of leaves)nav.barrier(pivot,endPoint,leaf[0][2],leaf[2][2],'No. 5 · access leaf',.061);
  const z=height(model,'orlop',...guard[0]);
  nav.barrier(...guard,z,z+1,'Switchboard railing',.067);
}
export function drawHolds(b,m){
  const {guard,leaves}=holdEquipment(m);
  for(const {leaf} of leaves){
    const [a,c]=leaf;
    b.beam('paint',raise(a,.975),raise(c,.975),.067,1.95);
    for(const h of [.115,1.028,1.814])b.beam('steel',raise(a,h),raise(c,h),.091,.072);
    for(const q of [a,c])b.beam('ivory',q,raise(q,1.95),.087,.053);
    b.rod('brass',raise(c,.944),raise(c,1.154),.046,8);
  }
  const line=guard.map(([x,y])=>[x,y,height(m,'orlop',x,y)]);
  for(let i=0;i<9;i++){
    const a=along(...line,i/8);
    b.rod('ivory',a,raise(a,.988),.026,8);
    b.rod('steel',a,raise(a,.136),.057,8);
  }
  for(const k of [.424,.894,1.013])b.rod(k>1?'oak':'white',...line.map(q=>raise(q,k)),k>1?.041:.015,9);
}
