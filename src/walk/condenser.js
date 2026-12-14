import * as T from 'three';
import {add,batch,turn,fore,up,patterns,place,flange} from './plantParts.js';

// A transverse section from Fig. 51, scaled horizontally to VIII's bed.
// Absolute heights above the tank top come from the transverse drawing.
// Each pair gives the height and the fraction of the full beam at that
// level. The upper steam hood is separate from the two tube plates.
const sections=[[2.201,.318],[2.266,.397],[2.593,.505],[3.085,.65],[3.671,.784],
  [4.224,.884],[4.861,.958],[5.416,.995],[6.03,1],[6.147,.982]];
function outline(q,x,inset=0){
  const edge=k=>sections.map(([z,w])=>[x,q.y+k*(q.h*w/2-inset),q.base+z]);
  return [...edge(1),...edge(-1).reverse()];
}
function cover(b,ring,key){
  for(let i=0;i<sections.length-1;i++)
    b.face(key,[ring[i],ring[i+1],ring.at(-2-i),ring.at(-1-i)]);
}
function hood(b,q){
  const s=Math.sign(q.y);
  // Full-length top inlet curves in towards the turbine exhaust duct.
  const ring=x=>[[.49,6.138],[.493,6.433],[.451,6.937],[.342,7.475],
    [.194,7.899],[-.03,8.188],[-.254,8.26],[-.484,8.26],[-.484,6.138]]
    .map(([u,z])=>[x,q.y+s*q.h*u,q.base+z]);
  const lo=ring(q.a),hi=ring(q.b);
  b.loft('gunmetal',lo,hi);
  for(const r of [lo,hi])for(let i=1;i<r.length-1;i++)b.face('gunmetal',[r[0],r[i],r[i+1]]);
  for(let i=0;i<=6;i++){
    const row=ring(q.a+q.w*i/6);
    for(let j=1;j<row.length;j++)b.beam('blued',row[j-1],row[j],.069,.066);
  }
  b.box('blued',q.x,q.y,q.base+6.098,q.w+.213,q.h+.134,.103);
}
function common(b,q){
  hood(b,q);
  const z=q.base;
  for(const k of [-1,1]){
    const x=q.x+k*q.w*.374;
    b.box('blued',x,q.y,z,.682,q.h*.56,.166);
    b.box('casting',x,q.y,z+.15,.343,1.16,2.092);
    for(const s of [-1,1]){
      b.beam('casting',[x,q.y+s*.38,z+.493],[x,q.y+s*.977,z+2.843],.259,.231);
      for(const u of [-1,1])turn(b,'machined',[x+.237*u,q.y+s*.918,z],up,.152,.127,.052,.052,6);
    }
    const lip=outline(q,k>0?q.b:q.a,-.046);
    for(const [i,p] of lip.entries()){
      const end=lip[(i+1)%lip.length];
      b.beam('blued',p,end,.132,.128);
    }
  }
}
function boxes(b,q){
  const z=q.base;
  b.loft('casting',outline(q,q.a),outline(q,q.b));
  for(let j=1;j<6;j++){
    const u=q.a+q.w*j/6;
    b.loft('blued',outline(q,u-.038,-.042),outline(q,u+.038,-.042));
    for(const k of [-1,1])b.loft('blued',outline(q,u+.038*k,-.042),outline(q,u+.038*k,.01));
  }
  for(const k of [-1,1]){
    const u=k>0?q.b:q.a,dir=[k,0,0];
    b.loft('blued',outline(q,u,.067),outline(q,u+k*.176,.067));
    cover(b,outline(q,u+k*.176,.067),'gunmetal');
    for(const p of outline(q,u+.176*k,.093))turn(b,'machined',p,dir,0,.044,.037,.037,6);
    for(const j of [-1,1]){
      const p=[u+.176*k,q.y+j*.854,z+5.172];
      turn(b,'blued',p,dir,0,.115,.581);
      flange(b,add(p,dir,.118),dir,.563,16);
      turn(b,'casting',p,dir,.161,.063,.533,.425);
      turn(b,'bearing',p,dir,.218,.048,.128,.124,6);
    }
    for(const a of [3.255,4.424,5.926])b.box('blued',u+.185*k,q.y,z+a,.095,a<4?2.282:3.355,.105);
  }
}
function bundle(group,palette,q){
  // Staggered individual tubes in the study only. Keep clear lanes at
  // the horizontal division and under the vertical stays in Fig. 62.
  const {part,build}=patterns(group,palette);
  const pitch=.061;
  for(let i=0;i<70;i++){
    const h=2.31+i*pitch*.866;
    if(h>6.037||Math.abs(h-4.421)<.113)continue;
    const j=sections.findIndex(([v])=>v>=h);
    const [v,w]=sections[j-1],[z,width]=sections[j];
    const half=q.h*.5*(w+(width-w)*(h-v)/(z-v))-.136;
    for(let k=-33;k<=33;k++){
      const u=pitch*(k+.5*(i%2));
      if(Math.abs(u)>half||h>5.061&&Math.abs(u/.47-Math.round(u/.47))<.113)continue;
      const t=part('Sea-water tubes',b=>{
        const p=[0,0,0];
        turn(b,'bearing',p,fore,0,q.w,.021,.021,8);
        for(const s of [-1,1]){
          const v=[s>0?q.w:0,0,0];
          turn(b,'machined',v,fore,0,.022*s,.024,.024,8);
          turn(b,'blackened',v,fore,.022*s,.003*s,.016,.016,8);
        }
      });
      place(t,[q.a,q.y+u,q.base+h]);
    }
  }
  build()();
  batch(group,palette,'Tube plates and stays',b=>{
    for(let i=0;i<=3;i++){
      const x=q.a+i*q.w/3,edge=outline(q,x);
      cover(b,outline(q,x+(i===3?-.023:.023)),'blued');
      for(let j=0;j<edge.length;j++)b.beam('blued',edge[j],edge[(j+1)%edge.length],.112,.095);
      b.box('blued',x,q.y,q.base+4.37,.141,.927*q.h,.102);
      for(let j=-3;j<=3;j++)b.box('machined',x,q.y+j*.47,q.base+5.068,.063,.038,1.055);
    }
  });
}
export function surfaceCondenser(parent,palette,q){
  const root=new T.Group();parent.add(root);root.name=q.id;
  batch(root,palette,'Exhaust hood and supports',b=>common(b,q));
  const outside=batch(root,palette,'Water boxes',b=>boxes(b,q));
  let tubes;
  function section(open){
    if(open&&!tubes){
      tubes=new T.Group();root.add(tubes);bundle(tubes,palette,q);
    }
    outside.visible=!open;
    if(tubes)tubes.visible=open;
  }
  return {root,section};
}
