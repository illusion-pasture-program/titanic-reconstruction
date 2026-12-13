import {inside} from './partitions.js';
import {rectangle,bounds} from './paperRegions.js';
import {LayoutConflict} from './relativeLayout.js';

// The roof platforms are the real walking surfaces here. End the lower
// soffit at coffers under those roofs. Do not cut a second stair opening
// or replace the upper deck with the ceiling of a smaller room.
export function ceilingPanels(plan,boat){
  const surfaces=[];
  function add(room,roof,a,b,lo,hi){
    const panel={a,b,lo,hi,room:room.id,rise:roof.rise,roof:roof.id};
    const id=room.id+'/ceiling';
    if(!(a<b-.25))throw new LayoutConflict(id,'X','Short coffer');
    if(!(lo<hi-.25))throw new LayoutConflict(id,'Y','Narrow coffer');
    if(!(panel.rise>.12))throw new LayoutConflict(id,'Z','Low roof');
    const corners=rectangle(panel);
    for(let i=0;i<=10;i++){
      for(const [j,p] of corners.entries()){
        const next=corners[(j+1)%4];
        const t=p.map((x,k)=>x+(next[k]-x)*i/10);
        if(!inside(t,roof.ring)||!inside(t,room.ring))
          throw new LayoutConflict(id,'XY','Recess beyond room or raised roof');
      }
    }
    (room.coffers??=[]).push(panel);surfaces.push(panel);
  }
  const smoke=plan.ids.get('a-smoke'),lounge=plan.ids.get('a-lounge'),read=plan.ids.get('a-reading');
  for(const r of [smoke,lounge,read])r.coffers=[];
  const platform=r=>boat.platforms.find(t=>t.id===r.id);
  for(const r of [lounge,smoke]){
    const roof=platform(r===lounge?boat.loungeRoof:boat.smokeRoof);
    const left=Math.max(r.a,roof.a)+.28,right=Math.min(r.b,roof.b)-.28;
    const cheeks=r.ring.filter(t=>Math.abs(t[1])<4);
    const h=Math.max(...cheeks.map(t=>Math.abs(t[1])));
    add(r,roof,left,right,-7.98,-h-.106);
    add(r,roof,left,right,h+.106,7.98);
    const core=bounds(cheeks.filter(([x])=>x>r.a+.01&&x<r.b-.01));
    const from=r===lounge?core.b+.11:core.a+.11;
    const to=r===lounge?right:core.b-.11;
    add(r,roof,from,to,-h+.024,h-.024);
  }
  const roof=platform(boat.loungeRoof);
  const neck=read.ring.at(-2)[0];
  add(read,roof,read.a+.162,neck-.164,read.lo+.163,7.98);
  add(read,roof,neck+.043,read.b-.214,read.ring.at(-4)[1]+.153,7.98);
  return surfaces;
}
export function inPanel(panel,x,y){
  return x>panel.a&&x<panel.b&&y>panel.lo&&y<panel.hi;
}

function split(p,i,a){
  const first=[],last=[];
  for(let j=0;j<p.length;j++){
    const t=p[j],q=p[(j+1)%p.length],u=t[i]-a,v=q[i]-a;
    if(u<=0)first.push(t);
    if(u>=0)last.push(t);
    if(u*v<0){
      const k=t.map((x,n)=>n===i?a:x+(q[n]-x)*u/(u-v));
      first.push(k);last.push(k);
    }
  }
  return [first,last].filter(q=>q.length>2);
}
export function exposed(p,panels){
  const {a,b,lo,hi}=bounds(p);
  let fragments=[p];
  for(const q of panels){
    if(q.a>=b||q.b<=a||q.lo>=hi||q.hi<=lo)continue;
    for(const [i,u] of [[0,q.a],[0,q.b],[1,q.lo],[1,q.hi]])
      fragments=fragments.flatMap(t=>split(t,i,u));
    fragments=fragments.filter(t=>{
      const {x,y}=bounds(t);
      return !inPanel(q,x,y);
    });
  }
  return fragments;
}
