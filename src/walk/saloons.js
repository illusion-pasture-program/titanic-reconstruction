import {raise,polygon} from './batch.js';
import {height,pairs} from './structure.js';
import {rectangle} from '../ship/paperRegions.js';
import {turned,oval} from './cabinetry.js';

const tau=Math.PI*2;
function chain(b,k,line,w=.043,h=w){
  for(const [a,q] of pairs(line))b.beam(k,a,q,w,h);
}
function chandelier(b,[x,y,z],fancy){
  const n=fancy?10:5,r=fancy?.427:.216,drop=fancy?.51:.314;
  turned(b,'brass',x,y,z-drop,[[0,.069],[.085,.101],[.12,.04],[drop-.081,.034],
    [drop-.05,.082],[drop-.04,.137],[drop,.165]],12);
  for(let i=0;i<n;i++){
    const a=tau*i/n;
    const at=(t,h)=>[x+Math.cos(a)*r*t,y+Math.sin(a)*r*t,z-drop+h];
    for(let j=1;j<=7;j++){
      const pts=k=>at(k/7,.063+.093*Math.sin(Math.PI*(k/7-.19)));
      b.rod('brass',pts(j-1),pts(j),.014,6);
    }
    b.rod('brass',at(1,.124),at(1,.069),.026,8,.057,1,true);
    oval(b,'light',...at(1,.023),.043,.043,.073,8);
    if(fancy)for(let j=0;j<4;j++)oval(b,'frosted',...at(.714,.063-.055*j),.024,.024,.034,6);
  }
  oval(b,'frosted',x,y,z-drop,.106,.106,.104,8);
  b.rod('brass',[x,y,z-drop-.087],[x,y,z-drop-.158],.034,9,.016,1,true);
}

export function ceilingRelief(b,m,panels){
  const at=([x,y],h)=>[x,y,height(m,'boat',x,y)-.086+h];
  for(const r of panels){
    const top=r.rise-.006,ring=rectangle(r);
    const upper=ring.map(t=>at(t,top)),bottom=ring.map(t=>at(t,-.003));
    const wood=r.room==='a-reading'?'cream':r.room==='a-lounge'?'oak':'walnut';
    const n=Math.ceil((r.b-r.a)/.53);
    for(let i=0;i<n;i++){
      const x=j=>r.a+(r.b-r.a)*j/n;
      b.face('ceiling',rectangle({...r,a:x(i),b:x(i+1)}).map(t=>at(t,r.rise)),.923);
    }
    b.loft('ceiling',bottom,upper);
    chain(b,wood,bottom,.103,.134);
    chain(b,'cream',upper,.217,.134);
    for(const h of [.09,top-.142])chain(b,'white',ring.map(t=>at(t,h)),.069,.059);
    const length=r.b-r.a,width=r.hi-r.lo;
    const nx=Math.max(1,Math.round(length/4.3)),ny=Math.max(1,Math.round(width/5.5));
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
      const w=length/nx,h=width/ny,x=r.a+w*(i+.5),y=r.lo+h*(j+.5);
      const mid=at([x,y],top-.04);
      const ovalLine=(a,c,u)=>polygon(x,y,0,a,c,36).map(t=>at(t,top-u));
      for(const [k,d] of [['white',.22],['cream',.283],['white',.354]]){
        const points=rectangle({a:x-w/2+d,b:x+w/2-d,lo:y-h/2+d,hi:y+h/2-d});
        chain(b,k,points.map(t=>at(t,top-.04)),.035,.065);
      }
      if(r.room==='a-lounge'){
        for(const s of [.42,.45])chain(b,'cream',ovalLine(w*s-.305,h*s-.305,.05),.039,.062);
        for(let j=0;j<12;j++){
          const a=j*tau/12;
          oval(b,'white',x+.274*Math.cos(a),y+.274*Math.sin(a),mid[2]-.045,.068,.068,.065,6);
        }
      }
      chain(b,'white',ovalLine(.395,.395,.064),.061,.094);
      chandelier(b,mid,r.room==='a-lounge');
    }
  }
}

export function chandelierLights(m,r,lamps){
  if(!r.coffers)return false;
  for(const panel of r.coffers){
    const {a,b,lo,hi}=panel;
    const nx=Math.max(1,Math.round((b-a)/4.3)),ny=Math.max(1,Math.round((hi-lo)/5.5));
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
      const x=a+(i+.5)*(b-a)/nx,y=lo+(j+.5)*(hi-lo)/ny;
      const z=height(m,'boat',x,y)+panel.rise-.81;
      lamps.push({x,y,z,d:r.d,r,watts:r.id==='a-lounge'?7.13:4.94});
    }
  }
  return true;
}
