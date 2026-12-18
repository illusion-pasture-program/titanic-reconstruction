import {snapHead} from './plateFasteners.js';
import {openBridgeSides} from './bridgeSide.js';
import {boatRails} from '../ship/lifeboats.js';
import {height,deckThickness} from './structure.js';
import {beamCount} from './weatherLights.js';
import {raise} from './batch.js';
import {terrace,overhead,underBridge} from './promDeck.js';

// Work outwards from the deckhouse on either side, including the full
// width of the beam when testing its overlap with a deck cut.
export function beamSpans(holes,x,side,start,end,width){
  const cuts=holes.filter(h=>h.a<x+width/2&&h.b>x-width/2)
    .map(h=>side>0?[h.lo,h.hi]:[-h.hi,-h.lo]).sort((a,b)=>a[0]-b[0]);
  const spans=[];
  for(const [lo,hi] of cuts){
    if(lo>=end)break;
    if(lo>start)spans.push([start,lo]);
    start=Math.max(start,hi);
  }
  if(start<end)spans.push([start,end]);
  return spans;
}

function waterway(batch,model,strip,side){
  const {d,a,b,inner,outer}=strip;
  const holes=model.ship.floors.find(f=>f.d===d).holes;
  const n=beamCount(strip);
  const at=(x,y,h)=>[x,y*side,height(model,d,x,y*side)+h];
  // Return both the walking strip and the deeper fascia at each end.
  const lip=outer-.036;
  for(const x of [a,b]){
    const cap=(lo,hi,z,h)=>batch.face('paint',[at(x,lo,z),at(x,hi,z),at(x,hi,h),at(x,lo,h)]);
    cap(inner,lip,-deckThickness,.004);
    cap(lip,outer,-.34,.004);
    cap(lip,outer,.004,.09);
  }
  for(let j=0;j<n;j++){
    const x=a+j*(b-a)/n,u=a+(j+1)*(b-a)/n;
    const edge=(y,h)=>[at(x,y,h),at(u,y,h)];
    const panel=(key,y,z,v,h,shade=1)=>batch.face(key,[...edge(y,z),...edge(v,h).reverse()],shade);
    panel('teak',inner-.006,.004,outer-.21,.004);
    panel('gunmetal',outer-.21,.004,lip,.004);
    panel('paint',outer,-.34,outer,.09);
    panel('paint',lip,-.34,lip,-deckThickness);
    panel('paint',lip,.004,lip,.09);
    panel('paint',outer,-.34,lip,-.34);
    panel('ceiling',lip,-deckThickness,inner,-deckThickness,.88);
    batch.beam('white',...edge(outer,.09),.072,.04);
    if(d==='boat'){
      // Cantilevers and transverse deck beams stop at the deckhouse.
      const house=model.ship.walls.find(h=>h.d==='A');
      const near=house.ring.filter(p=>p[1]*side>0&&Math.abs(p[0]-x)<.48);
      let y=Math.max(7.6,...near.map(v=>Math.abs(v[1])));
      for(const {p,q} of model.houses?.A?.walls??[]){
        if(Math.min(p[0],q[0])>x+.04||Math.max(p[0],q[0])<x-.04)continue;
        for(const u of [x-.036,x+.036]){
          const t=q[0]===p[0]?0:Math.max(0,Math.min(1,(u-p[0])/(q[0]-p[0])));
          y=Math.max(y,side*(p[1]+(q[1]-p[1])*t));
        }
      }
      const width=.065;
      const recess=model.promDeck?.recess.find(t=>t.s===side&&x>t.a+.04&&x<t.b-.04);
      if(recess)y=Math.min(y,side>0?model.houses.A.ids.get('a-aft-corridor').hi:-model.houses.A.ids.get('a-lounge-pantry').lo);
      if(y<inner)for(const [lo,hi] of beamSpans(holes,x,side,y,outer-.04,width))
        batch.beam('paint',at(x,lo,-.175),at(x,hi,-.175),width,.17,.88);
    }
  }
}

function screen(batch,model,s){
  const {a,b,A,boat,width,windows}=model.weather;
  const pos=(x,h,dy=0)=>[x,s*(width+dy),height(model,'A',x)+h];
  const panel=(key,u,v,base,h,t=0)=>{
    batch.face(key,[pos(u,base,t),pos(v,base,t),pos(v,h,t),pos(u,h,t)],1,[[u,base],[v,base],[v,h],[u,h]]);
  };
  const run=(key,u,v,h,r,t)=>{
    const n=Math.ceil((v-u)/1.6);
    for(let i=0;i<n;i++)panel(key,u+(v-u)*i/n,u+(v-u)*(i+1)/n,h,r,t);
  };
  // Solid bulwark, with a teak cap in the open part of the promenade.
  const sill=windows[0].sill,head=sill+windows[0].h;
  run('ivory',A.a,A.b,.075,sill);
  if(s<0)for(const z of [.33,.504])panel('dark',b-1.51,b-.807,z,z+.143,.006);
  const top=height(model,'boat',a)-height(model,'A',a);
  const open=(left,right,n)=>{
    const step=(right-left)/n;
    for(let j=0;j<n;j++){
      const x=left+step*j;
      batch.beam('walnut',pos(x,sill),pos(x+step,sill),.115,.061);
      batch.box('paint',x,s*(width-.074),pos(x,sill)[2],.132,.135,top-sill-.13);
      // Riveted stiffeners with splayed feet and a radiused knee
      // below each overhead stanchion (st0312 and st0399).
      for(const u of [x,x+step/2]){
        batch.beam('white',pos(u,.076,-.063),pos(u,sill-.04,-.063),.045,.119);
        batch.face('paint',[pos(u,.076,-.112),pos(u,.076,-.209),pos(u,.48,-.112)]);
        for(const h of [.16,.52,.926])
          snapHead(batch,pos(u,h,-.1225),[0,-s,0],.014);
      }
      for(const s of [-1,1]){
        const at=t=>pos(x+s*.296*(1-Math.cos(t)),top-.588+.296*Math.sin(t),-.081);
        for(let j=0;j<9;j++)batch.face('paint',[pos(x,top-.29,-.081),at(j*Math.PI/18),at((j+1)*Math.PI/18)]);
      }
      batch.rod('iron',pos(x,1.961,-.083),pos(x+step,1.961,-.083),.007,5);
    }
  };
  open(boat.a,a,Math.round((a-boat.a)/2.74));
  open(b,boat.b,3);
  if(A.a<boat.a)batch.beam('walnut',pos(A.a,sill),pos(boat.a,sill),.115,.061);
  if(boat.b<A.b)batch.beam('walnut',pos(boat.b,sill),pos(A.b,sill),.115,.061);
  run('ivory',a,b,head,top-.29);
  for(const end of [a,b]){
    const sign=end===a?-1:1;
    for(let k=0;k<12;k++){
      const x=t=>end+sign*2.01*(1-Math.cos(t));
      const at=t=>pos(x(t),top-.34-(top-.34-sill)*Math.sin(t));
      const l=k*Math.PI/24,f=(k+1)*Math.PI/24;
      const points=[pos(x(l),sill),pos(x(f),sill)];
      if(k<11)points.push(at(f));
      batch.face('ivory',[...points,at(l)]);
      batch.rod('paint',at(l),at(f),.019,7);
    }
  }
  let last=a;
  for(const {x,w} of windows){
    const l=x-w/2,r=x+w/2;
    panel('ivory',last,l,sill,head);
    panel('screenGlass',l,r,sill,head,-.035);
    for(const k of [l,r])batch.box('paint',k,s*(width-.024),pos(k,sill)[2],.056,.106,head-sill);
    for(const z of [sill,head])batch.beam('paint',pos(l,z),pos(r,z),.09,.05);
    batch.beam('gunmetal',pos(l,head-.1,-.05),pos(r,head-.1,-.05),.03,.035);
    last=r;
  }
  panel('ivory',last,b,sill,head);
  for(const x of [a-1.57,a+2.55,a+6.07,...windows.filter((_,i)=>i%5===0).slice(2).map(q=>q.x)]){
    batch.box('white',x,s*(width-1.76),pos(x,0)[2],.095,.095,top-.14);
  }
}

// Keep the signed walking strip. A separate outboard waterway and fascia
// reproduce the documented weather-deck width without moving any landing.
export function weatherSides(batch,model,d){
  if(d==='B')return openBridgeSides(batch,model);
  const strip=model.weather[d];
  if(d==='boat')terrace(batch,model);
  if(d==='A')underBridge(batch,model);
  for(const s of [-1,1]){
    waterway(batch,model,strip,s);
    if(d==='boat')overhead(batch,model,s);
    if(d==='A')screen(batch,model,s);
  }
}

export function rimSegment(model,d,a,b){
  if(d==='B')return [a,b];
  const {inner,outer}=model.weather[d];
  const point=p=>Math.abs(Math.abs(p[1])-inner)<.001?[p[0],Math.sign(p[1])*outer,p[2]]:p;
  return [point(a),point(b)];
}
export function boatBulwark(batch,a,b,h=1.02){
  batch.face('ivory',[a,b,raise(b,h),raise(a,h)]);
  batch.beam('walnut',raise(a,h),raise(b,h),.112,.043);
  batch.rod('walnut',raise(a,h+.014),raise(b,h+.014),.042,9);
}

// Small external eyes under the cap in st0313, and a second course
// projecting below the cap in st0371. Widths and repetition inferred.
export function bulwarkEyes(b,m,d){
  const {width,A,windows}=m.weather,h=d==='boat'?1.02:windows[0].sill;
  const [,aft,fore]=boatRails(m.boats);
  const [lo,hi]=d==='boat'?[aft,fore]:[A.a,A.b];
  for(const sign of [1,-1]){
    const at=(x,z,depth)=>[x,sign*(width+depth),height(m,d,x)+z];
    const n=Math.ceil((hi-lo)/2.744);
    for(let j=0;j<n;j++){
      const x=hi-(hi-lo)*j/n;
      const start=x-(hi-lo)/n;
      if(d==='A')b.rod('ivory',at(start,h-.115,.004),at(x,h-.115,.004),.024,8);
      if(j%3===0){
        b.beam('ivory',at(x-.207,.108,.003),at(x-.207,h-.051,.003),.029,.009);
        for(let k=0;k<9;k++){
          const t=at(x-.207,.154+k*.089,.009);
          b.rod('paint',t,[t[0],t[1]+sign*.008,t[2]],.011,6,.008,1,true);
        }
      }
      if(j%2!==0)continue;
      const z=h-.158;
      const eye=k=>at(x-.328,z+.025*Math.sin(k),.037+.025*Math.cos(k));
      for(let i=-4;i<4;i++)b.rod('iron',eye(i*Math.PI/8),eye((i+1)*Math.PI/8),.0078,6);
      for(const k of [-1,1])b.rod('iron',eye(k*Math.PI/2),at(x-.328,z+k*.025,-.008),.0078,6);
    }
  }
}
