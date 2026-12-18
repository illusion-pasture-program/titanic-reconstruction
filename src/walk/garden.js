import {roundRail} from './curves.js';
import {wallUV} from './batch.js';
import {panelCeiling} from './boxedBeams.js';
import {height} from './structure.js';
import {ceilingAt} from './joinery.js';
import {courtArch,shoulder,courtLining,mirrorStand} from './verandahTrim.js';

// st0284, The Shipbuilder (1911) Figs. 83, 85 and 86. The bank
// opposite the real lights is reflective. Never cut the pantry behind it.
export function gardenMirrors(m,r,forward=false){
  const {centres,s,y,radius,bottom,spring}=r.palm;
  if(forward){
    const f=r.palm.forward;
    if(!f)return [];
    return f.centres.map(y=>({x:f.x,y,s,radius:f.radius,z:height(m,r.d,f.x,y)+bottom,h:spring-bottom+radius-f.radius,forward:true}));
  }
  return centres.map(x=>({x,y,s,radius,z:height(m,r.d,x,y)+bottom,h:spring-bottom}));
}
// The brackets at the head of the climbing ivy in Figs. 85–86
// have their own small glass lamps. They are separate from the pendants.
function bracket(b,wall){
  const p=(a,z,d)=>wall(a,z,d*.64);
  // Vaulted white niche over the arm, running back into the pier.
  const rim=(a,r,d)=>p(r*Math.cos(a),2.224+r*Math.sin(a),d);
  for(let i=0;i<32;i++){
    const a=i*Math.PI/32,c=(i+1)*Math.PI/32;
    const section=t=>[[.217,.03],[.217,.258],[.227,.269],[.241,.269],[.248,.258],[.265,.034]].map(([r,d])=>rim(t,r,d));
    const l=section(a),h=section(c);
    for(let j=1;j<l.length;j++)b.face(j===5?'ivy':'white',[l[j-1],l[j],h[j],h[j-1]]);
  }
  b.rod('brass',p(0,2.279,.024),p(0,2.279,.109),.101,16,.063,1,true);
  for(const s of [-1,1]){
    const path=Array.from({length:13},(_,i)=>{
      const a=i*Math.PI/12;
      return p(s*.062*(1-Math.cos(a)),2.268-.082*Math.sin(a),.08+.103*i/12);
    });
    roundRail(b,'brass',path,.012,7);
    const at=h=>p(s*.124,h-.062,.183);
    b.rod('brass',at(2.329),at(2.37),.019,10,.04,1,true);
    b.rod('opal',at(2.37),at(2.406),.026,12,.041);
    b.rod('opal',at(2.406),at(2.435),.041,12,.006,1,true);
  }
}
export function garden(b,up,m,r,climb){
  const {s,y,centres}=r.palm;
  const pierDepth=courtLining-mirrorStand;
  for(const {x,y,radius,z,h,forward} of [...gardenMirrors(m,r),...gardenMirrors(m,r,true)]){
    const p=(u,d,v)=>forward?[x-d,y+u,z+v]:[x+u,y+d*s,z+v];
    const at=(t,rad,d)=>p(rad*Math.cos(t),d,h+rad*Math.sin(t));
    courtArch(b,(u,t,d)=>p(u,d,t),radius,0,h,true);
    // A non-reflective fallback remains when a different mirror is active.
    for(let j=0;j<22;j++){
      const a=j*Math.PI/22,c=(j+1)*Math.PI/22;
      b.face('mirror',[p(0,-.003,h),at(a,radius,-.003),at(c,radius,-.003)]);
    }
    b.face('mirror',[p(-radius,-.003,0),p(radius,-.003,0),p(radius,-.003,h),p(-radius,-.003,h)]);
  }
  const f=r.palm.forward;
  if(f)for(let j=1;j<f.centres.length;j++){
    const y=(f.centres[j]+f.centres[j-1])/2;
    const p=(u,z,d)=>[f.x-pierDepth-d,y+u,height(m,r.d,f.x,y)+z];
    for(const t of [-1,1])climb(b,p,.04*t,j+t,1,2.156);
    bracket(b,p);
  }
  for(const [i,x] of centres.entries()){
    if(!i)continue;
    const u=(x+centres[i-1])/2;
    const p=(a,z,d)=>[u+a,y+s*(pierDepth+d),height(m,r.d,u,y)+z];
    for(const t of [-1,1])climb(b,p,.056*t,i*11+t,1,2.21);
    bracket(b,p);
  }
  // St0284 and 1911 Fig. 85. Wide pale cross members, several
  // steps into each recessed panel and a flat seat for the lamps.
  const {runners,ribs}=gardenFrame(r);
  panelCeiling(up,r,(x,v,d)=>[x,v,ceilingAt(m,r,x,v)-d],{
    runners,ribs,across:true,key:'cream',
    major:[[-.004,.138],[.011,.138],[.015,.125,.8],[.018,.119],[.025,.115],
      [.028,.106,.76],[.033,.104],[.037,.095],[.044,.091],[.05,.084],
      [.067,.084],[.074,.079,.84],[.086,.079],[.095,.073]],
    minor:[[-.004,.098],[.013,.098],[.016,.088,.78],[.021,.085],[.025,.076],
      [.031,.071,.79],[.032,.066],[.043,.061],[.053,.061],[.059,.055]]
  });
}
export function gardenFrame(r){
  const runners=Array.from({length:5},(_,j)=>r.a+(j+.5)*r.w/5);
  const ribs=Array.from({length:3},(_,j)=>r.lo+r.h*(j+1)/4);
  return {runners,ribs};
}
// The lining is divided into many short walls by apertures. Only turn
// the cove at a corner of the room itself, never at a mullion.
function mitre(r,p,q,normal){
  const dx=q[0]-p[0],dy=q[1]-p[1],length=Math.hypot(dx,dy);
  const project=([x,y])=>((x-p[0])*dx+(y-p[1])*dy)/length;
  const across=([x,y])=>(x-p[0])*normal[0]+(y-p[1])*normal[1];
  const i=r.ring.findIndex(x=>Math.abs(across(x))<1e-5&&project(x)<=.0001&&project(x)>-.65);
  if(i<0)return ()=>0;
  const corner=r.ring[i],offset=Math.max(0,-project(corner)),n=r.ring.length;
  const other=[r.ring[(i+n-1)%n],r.ring[(i+1)%n]].find(x=>Math.abs(across(x))>.0001);
  if(!other)return ()=>0;
  const u=project(other)+offset,v=across(other);
  const slope=(Math.hypot(u,v)+u)/v;
  // Carry an inset round a corner even where the last panel is
  // narrower than the return. Fade the shift over the neighbouring
  // mullions so no short panel can fold back through its neighbour.
  return (t,depth)=>{
    const distance=offset+t*length;
    return slope*(distance<.0001?depth:Math.max(0,depth-.026)*Math.max(0,1-distance/.65));
  };
}

export function gardenPanel(b,r,w,v,l,climb){
  const o=w.opening,uv=wallUV(w.p,w.q);
  const origin=v(.5,0,0),normal=v(.5,0,1).map((x,i)=>x-origin[i]);
  const left=mitre(r,w.p,w.q,normal),right=mitre(r,w.q,w.p,normal);
  const point=(t,h,d)=>v(t+(left(t,d)-right(1-t,d))/l,h,d);
  const depth=courtLining;
  const front=(t,h,d)=>v(t,h,d+depth);
  const face=p=>b.face('ivy',p,1,p.map(uv));
  const rail=(z,d,width,h)=>b.beam('garden',point(0,z,d),point(1,z,d),width,h);
  const head=o?o.sill+o.height+(o.transom??0):.047;
  if(o?.transom)entryGlass(b,front,l,o);
  const pier=!o&&l>.424&&w.axis==='X'&&Math.abs(Math.abs(w.p[1])-Math.max(Math.abs(r.lo),Math.abs(r.hi)))<.001;
  if(pier)bracket(b,(a,z,d)=>front(.5+a/l,z,d));
  // The trellis extends into the actual shoulders of the opening.
  // A bounding rectangle leaves bright triangular areas above the sash.
  if(o?.palm||o?.verandah){
    const radius=o.palm?l/2:shoulder;
    for(const side of [0,1]){
      const slice=i=>{
        const a=i*Math.PI/48,t=radius*(1-Math.cos(a))/l;
        const at=side?1-t:t;
        return [v(at,head-radius*(1-Math.sin(a)),depth),v(at,head,depth)];
      };
      for(let i=0;i<24;i++){
        const [a,c]=slice(i),[u,t]=slice(i+1);
        face(i===23?[a,u,c]:[a,u,t,c]);
      }
    }
  }
  const rim=(h,d)=>[point(0,h,d),point(1,h,d)];
  const field=(a,c)=>face([a[0],a[1],c[1],c[0]]);
  const root=rim(-.308,depth);
  // Keep the backing partition behind each mirror. Split the lattice
  // along the circular head, even when a plate straddles two wall runs.
  const {s,y,radius,bottom,spring,centres,forward}=r.palm;
  const along=w.axis==='X'&&Math.abs(w.p[1]-(y-s*mirrorStand))<.001;
  const across=forward&&w.axis==='Y'&&Math.abs(w.p[0]-r.b)<.001&&w.p[1]>5;
  if(!o&&(along||across)){
    const rad=along?radius:forward.radius;
    const u=along?0:1,sign=Math.sign(w.q[u]-w.p[u]);
    const windows=(along?centres:forward.centres).map(q=>sign*(q-w.p[u])).sort((a,b)=>a-b);
    const at=(x,h)=>x===0||x===l?point(x/l,h,depth):v(x/l,h,depth);
    const patch=(a,c,z,h)=>{if(c-a>1e-6)field([at(a,z),at(c,z)],[at(a,h),at(c,h)])};
    let last=0;
    for(const x of windows){
      const a=Math.max(0,x-rad),c=Math.min(l,x+rad);
      if(c<=a)continue;
      patch(last,a,.047,-.308);
      patch(a,c,.047,bottom);
      const theta=t=>Math.acos(Math.max(-1,Math.min(1,(x-t)/rad)));
      const edge=i=>{
        const angle=theta(a)+(theta(c)-theta(a))*i/48;
        const t=i===0?a:i===48?c:x-rad*Math.cos(angle);
        return [at(t,spring+radius-rad+rad*Math.sin(angle)),at(t,-.308)];
      };
      for(let j=0;j<48;j++){
        const [base,top]=edge(j),[end,high]=edge(j+1);
        face([base,end,high,top]);
      }
      last=c;
    }
    patch(last,l,.047,-.308);
  }else field(rim(head,depth),root);
  if(o?.type==='door'){
    for(const t of [0,1])b.face('white',[v(t,.008,.034),v(t,head,.034),v(t,head,depth),v(t,.008,depth)]);
    b.face('white',[v(0,head,.034),v(1,head,.034),v(1,head,depth),v(0,head,depth)]);
  }
  // Figs. 85–86. Roll the square lattice inwards, measuring its
  // repeat along the curve rather than stretching the last few rows.
  let prev=root;
  for(let i=1;i<=16;i++){
    const t=i*Math.PI/32,z=-.308+.305*Math.sin(t),depth=courtLining+.305*(1-Math.cos(t));
    const next=rim(z,depth);
    const p=[prev[0],prev[1],next[1],next[0]];
    b.face('ivy',p,1,p.map((q,j)=>[uv(q)[0],root[j===0||j===3?0:1][2]+.305*(i-(j<2?1:0))*Math.PI/32]));
    prev=next;
  }
  for(const [z,d,w,h] of [[-.099,.418,.126,.078],[-.131,.399,.091,.026],[-.153,.378,.076,.022],[-.169,.366,.06,.018]])
    b.beam('white',point(0,z,d),point(1,z,d),w,h);
  rail(-.297,depth+.014,.031,.021);
  if(o?.type==='door')return;
  if(o?.sill)field(rim(.046,depth),rim(o.sill,depth));
  // All the base trim sits on the room side of the painted shell.
  for(const z of [.053,.389])rail(z,depth+.023,.057,.055);
  if(!o&&!across&&!along&&l>.21){
    const count=l<.33?1:Math.max(2,Math.round(l/.186));
    for(let i=0;i<count;i++)climb(b,front,(i+.5)/count,w.p[0]+i,l,pier?2.21:2.335);
  }
}

// Fig. 85 shows a glazed overlight and narrow decorated jamb lights.
// Keep the traffic width of the opening and its two clear approaches.
function entryGlass(b,v,l,o){
  const at=(x,z,d=.101)=>v(.5+x/l,z,d);
  const bar=(a,c,w=.027)=>b.beam('white',a,c,w,w);
  const h=o.height,H=h+o.transom;
  for(const z of [h+.016,H])bar(at(-l/2-.151,z),at(l/2+.151,z),.057);
  for(const sign of [-1,1]){
    for(const i of [.021,.15])bar(at(sign*(l/2+i),.008),at(sign*(l/2+i),H),.037);
    const pt=(u,z,d=.085)=>at(sign*(l/2+.032+u),z,d);
    const pane=(a,c,d)=>[pt(0,a,d),pt(.106,a,d),pt(.106,c,d),pt(0,c,d)];
    b.face('white',pane(.008,.396));
    const knots=[.396,.973,1.552,h,H];
    for(let j=1;j<knots.length;j++){
      const a=knots[j-1],c=knots[j];
      b.face('glass',pane(a,c));
      b.face('courtBorder',pane(a,c,.088),1,[[0,0],[0,1],[.208,1],[.208,0]]);
      bar(pt(0,a),pt(.106,a),.032);
    }
    for(let j=0;j<16;j++){
      const side=i=>at(sign*(.68-.411*Math.sin(i*Math.PI/32)),h+.036+.191*(1-Math.cos(i*Math.PI/32)));
      bar(side(j),side(j+1),.02);
    }
  }
  const oval=Array.from({length:57},(_,i)=>at(.272*Math.cos(i*Math.PI/28),h+o.transom/2+.192*Math.sin(i*Math.PI/28)));
  roundRail(b,'white',oval,.017,8);
}
