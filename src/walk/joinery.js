import {doorPoint} from './doorStudy.js';
import {brightCabin} from './weatherLights.js';
import {inside,length} from '../ship/partitions.js';
import {banks} from '../ship/shellRooms.js';
import {ShapeUtils,Vector2} from 'three';
import {shellBreadth} from '../ship/sidelights.js';
import {height,pairs} from './structure.js';
import {along,raise} from './batch.js';
import {LayoutConflict} from '../ship/relativeLayout.js';
import {halfSteps,moulding,sweep} from './curves.js';

const uv=ring=>ring.map(([x,y])=>new Vector2(x,y));
export function ceilingAt(model,r,x,y){
  if(r.rise!==null)return height(model,r.d,x,y,r.x)+r.rise;
  return height(model,r.top,x,y,r.x)-.089;
}
export function lid(b,model,r,holes=[],thickness=.11){
  const top=([x,y])=>[x,y,ceilingAt(model,r,x,y)];
  const rim=r.ring.map(top),cuts=holes.map(h=>h.map(top));
  const points=rim.concat(...cuts);
  const indices=ShapeUtils.triangulateShape(uv(rim),cuts.map(uv)).flat();
  if(!indices.length)throw new LayoutConflict(r.id,'Z','Invalid roof boundary');
  b.face(r.roof,points,1,null,indices);
  b.face('ceiling',points.map(q=>raise(q,-thickness)),.8,null,indices);
  for(const ring of [rim,...cuts]){
    b.loft('paint',ring.map(q=>raise(q,-thickness)),ring);
    for(const [a,c] of pairs(ring))b.beam('dark',a,c,.071,.066);
  }
}

export function partitionBarriers(model,nav,plan){
  for(const {owner,opening,p,q} of plan.walls){
    if(opening?.type==='door')continue;
    const base=[p,q].map(t=>height(model,plan.d,...t,owner.x)),top=[p,q].map(t=>ceilingAt(model,owner,...t));
    nav.barrier(p,q,Math.min(...base),Math.max(...top),owner.name,.06,[base,top]);
  }
}

function wall(b,model,w,coincident){
  const {owner:r,p,q,opening:o,skin}=w;
  const low=[p,q].map(([x,y])=>[x,y,height(model,r.d,x,y,r.x)+(r.floorRise??0)-.012]);
  const high=[p,q].map(([x,y])=>[x,y,ceilingAt(model,r,x,y)-(r.roof?.06:.003)]);
  // The steel subdivision already supplies a face on the structural
  // plane. Give each occupied side a thin lining, or coplanar triangles
  // would fight in the depth buffer whenever the camera moved.
  if(r.id==='g-squash'){
    const axis=w.axis==='X'?1:0;
    const shift=Math.sign((axis?r.y:r.x)-p[axis])*.023;
    for(const v of [...low,...high])v[axis]+=shift;
  }else if(coincident){
    const sign=inside([p[0]+.001,(p[1]+q[1])/2],r.ring)?1:-1;
    for(const v of [...low,...high])v[0]+=sign*.016;
  }
  if(['D','E','F','G'].includes(r.d))for(const v of low){
    const edge=Math.max(0,shellBreadth(v[0],v[2])-.012);
    if(Math.abs(v[1])>edge)v[1]=Math.sign(v[1])*edge;
  }
  const bottom=(n=0)=>low.map(v=>raise(v,n));
  const top=(n=0)=>high.map(v=>raise(v,-n));
  const wood=skin==='oak'||skin==='walnut'||skin==='teak';
  // Fields between the horizontal rails are made of upright boards.
  const band=(k,L,H,s=1,t=1)=>b.face(k,[...L,H[1],H[0]],[s,s,t,t],null,null,
    H[0][2]-L[0][2]>.18?[0,0,1]:null);
  // Continue the actual wall finish into the two corners of the
  // opening, including the outer paint layer where one is present.
  function corners(k,edge){
    if(!o?.arched)return;
    const r=o.width/2;
    const section=i=>{
      const a=i*Math.PI/halfSteps;
      const upper=along(...edge,(1+Math.cos(a))/2);
      return [raise(upper,.012-r*(1-Math.sin(a))),upper];
    };
    let [a,b0]=section(0);
    for(let i=1;i<=halfSteps;i++){
      const [c,d]=section(i);
      if(c[2]<d[2]&&a[2]<b0[2])b.face(k,[a,c,d,b0],.97,null,null,[0,0,1]);
      [a,b0]=[c,d];
    }
  }
  const bridgeSide=r.d==='B'&&w.axis==='X'&&Math.abs(p[1])>13;
  const afterHouse=/^(?:[bc]-second-|b-service-smoke)/.test(r.id);
  if(bridgeSide||wood&&w.shared.length===1&&(r.d==='boat'||afterHouse)){
    const l=length(p,q),[mx,my]=along(p,q,.5);
    const i=(p[1]-q[1])/l,j=(q[0]-p[0])/l;
    const d=inside([mx+i*.008,my+j*.008],r.ring)?-.03:.03;
    const exterior=([x,y,z])=>[x+i*d,y+j*d,z];
    const coat=(lo,hi)=>band(bridgeSide?'ivory':'paint',lo.map(exterior),hi.map(exterior),.87,1);
    if(!o)coat(low,high);
    else{
      if(o.sill>0)coat(low,bottom(o.sill));
      coat(bottom(o.sill+o.height),high);
      corners(bridgeSide?'ivory':'paint',bottom(o.sill+o.height).map(exterior));
    }
  }
  if(r.id==='g-squash'){
    if(!o)band(skin,bottom(),top(),.85,.98);
    else{
      if(o.sill>0){
        band(skin,bottom(),bottom(o.sill),.85,.96);
        band(o.glass,bottom(o.sill),bottom(o.sill+o.height));
      }
      band(skin,bottom(o.sill+o.height),top(),.96,.97);
    }
    return;
  }
  const base=h=>{
    band(wood?'dark':'paint',bottom(),bottom(.13),.43,.77);
    band(wood?'walnut':skin,bottom(.13),bottom(Math.min(.91,h)),.76,.94);
    if(h>.91)band(wood?'oak':'paint',bottom(.91),bottom(Math.min(h,.96)),.68,.97);
    if(h>.96)band(skin,bottom(.96),bottom(h));
  };
  if(o){
    if(o.sill>0){
      base(o.sill);
      if(o.glass==='painted'||o.glass==='leaded'){
        const a=bottom(o.sill),c=bottom(o.sill+o.height);
        b.face(o.glass,[...a,c[1],c[0]],1,[[0,0],[1,0],[1,1],[0,1]]);
      }else if(!o.arched&&o.type!=='door'){
        band(bridgeSide&&brightCabin(o)?'cabinGlass':o.glass??'window',bottom(o.sill),bottom(o.sill+o.height));
      }
    }
    const head=o.sill+o.height;
    corners(skin,bottom(head));
    const h=Math.max(0,Math.min(.16,...high.map((t,i)=>t[2]-low[i][2]-head)));
    band(skin,bottom(head),top(h),.97,.88);
    band(wood?'dark':'cream',top(h),top(),.82,.43);
    return;
  }
  if(w.rise!==null&&w.rise<1.85){band(skin,bottom(),top(),.7,1);return;}
  base(.96);
  band(skin,bottom(.96),top(.16),1,.88);
  band(wood?'dark':'cream',top(.16),top(),.82,.43);
}

// Fig. 121 shows three lower lights and a radiating fan.
function archedWindow(b,p,o){
  const r=o.width/2,z=o.sill,origin=z+o.height-r;
  const point=(u,h)=>raise(along(...p,.5+u/o.width),h);
  const onArc=(a,rr=r)=>point(rr*Math.cos(a),origin+rr*Math.sin(a));
  const dx=(p[1][0]-p[0][0])/o.width,dy=(p[1][1]-p[0][1])/o.width;
  const at=(a,rr,depth)=>{
    const [x,y,h]=onArc(a,rr);
    return [x-dy*depth,y+dx*depth,h];
  };
  const centre=point(0,origin),bar=(a,c,t=.021)=>b.beam('walnut',a,c,t,t+.028);
  const pane=[point(-r,z),point(r,z),point(r,origin),point(-r,origin)];
  b.face(o.glass,pane);
  b.beam('walnut',pane[0],pane[1],.128,.069);
  // The jambs and arch use identical sections at the spring line.
  const frame=moulding(.066,.083,.005);
  for(const sign of [-1,1]){
    const edge=height=>frame.map(([u,v])=>{
      const [x,y,h]=point(sign*r+u,height);
      return [x-dy*v,y+dx*v,h];
    });
    b.loft('walnut',edge(z),edge(origin),1,[0,0,1]);
  }
  sweep(b,'walnut',at,r,frame);
  sweep(b,'walnut',at,r/3,moulding(.021,.049,.003));
  for(const s of [-1,1]){
    bar(point(s*r/3,z),point(s*r/3,origin));
    bar(onArc(s===1?Math.PI/3:Math.PI*2/3,r/3),onArc(s===1?Math.PI/3:Math.PI*2/3));
  }
  for(let j=1;j<=3;j++){
    const y=z+(origin-z)*j/3;
    bar(point(-r,y),point(r,y),j===3?.04:.022);
  }
  for(let j=0;j<halfSteps;j++){
    b.face(o.glass,[centre,onArc(j*Math.PI/halfSteps),onArc((j+1)*Math.PI/halfSteps)]);
  }
}

// Animated leaves are fitted separately. Frame and threshold follow
// the actual parent surface, without a hidden collision plane in the gap.
function trim(b,model,o,leaf){
  const r=o.owner,z=o.sill,head=z+o.height;
  const p=[o.p,o.q].map(([x,y])=>[x,y,height(model,r.d,x,y,r.x)+(r.floorRise??0)]);
  if(o.arched)return archedWindow(b,p,o);
  if(o.fidley){
    for(const v of p)b.beam('steel',raise(v,z),raise(v,head),.047,.059);
    for(const h of [z+.008,head+.012])b.beam('steel',...p.map(v=>raise(v,h)),.085,.031);
    return;
  }
  const door=o.type==='door',wood=door||r.skin!=='paint';
  const bath=o.shared?.includes('f-swimming');
  const moulding=bath?'paint':door?'walnut':o.outer?'paint':wood?'dark':'paint';
  const edge=h=>p.map(v=>raise(v,h));
  if(leaf){
    // Frame in the same hinge coordinates as the animated leaf. Stops
    // cover the working clearance from the side opposite the swing.
    const {x,y,bearing,sign,span,low,h}=leaf;
    const u=Math.cos(bearing),v=Math.sin(bearing);
    const box=(key,a,c,depth,w,t,base,high)=>{
      b.box(key,x+u*a-v*c,y+v*a+u*c,base,w,depth,high-base,1,bearing,t);
    };
    const upright=[0,0,1],base=Math.min(...p.map(t=>t[2])),high=low+h;
    const back=-sign*.06;
    for(const s of [-1,1]){
      const jamb=s<0?0:span;
      const margin=s<0?leaf.offset:leaf.width-span-leaf.offset;
      const width=margin+.036;
      box(moulding,jamb+s*(width/2+.004),0,.127,width,upright,base,high+.046);
      box(moulding,jamb+s*.002,back,.021,.038,upright,base,high);
    }
    for(const k of [.104,.485,.882]){
      box('brass',-.005,-sign*.021,.042,.003,upright,low+k*h,low+(k+.057)*h);
    }
    box(moulding,span/2,back,.021,span+.008,null,high-.015,high+.036+leaf.dz);
    box('brass',span/2,0,.093,span+.007,null,base+.003,low-.004);
  }else for(const v of p)b.beam(moulding,raise(v,z),raise(v,head+.037),door?.089:.068,.13);
  b.beam(moulding,...edge(head),.157,.082);
  if(door){
    b.beam(bath?'white':'oak',...edge(head+.066),.173,.054);
    if(!leaf)b.beam('brass',...edge(.009),.086,.012);
  }else{
    b.beam(moulding,...edge(z),.165,.074);
    b.beam('oak',...edge(z+.048),.185,.024);
    if(!o.plain)b.beam(moulding,...edge(z+o.height*.75),.064,.026);
    if(o.width>1.07){
      const c=along(...p,.5);
      b.beam(moulding,raise(c,z),raise(c,head),.049,.058);
    }
  }
}

export function drawPartitions(b,model,plan,skip=new Set(),panels=[]){
  for(const r of plan.roofs)if(!skip.has(r.id))lid(b,model,r);
  const faces=new Set(panels.filter(q=>q.d===plan.d&&q.kind==='bulkhead'&&q.a[0]===q.b[0]).map(q=>q.a[0].toFixed(5)));
  for(const w of plan.walls){
    if(model.lifts&&w.owner.id==='a-first-lifts')continue;
    const steel=w.axis==='Y'&&faces.has(w.p[0].toFixed(5));
    wall(b,model,w,steel);
    if(steel&&w.shared.length>1){
      const owner=plan.ids.get(w.shared.find(t=>t!==w.owner.id));
      if(owner)wall(b,model,{...w,owner,skin:owner.skin},true);
    }
  }
  // At the forward end, the shell flares more than a metre between
  // decks. Extend each transverse partition to the actual plating.
  const joints=new Set();
  for(const r of plan.rooms)for(const {shellSide,shellSpan} of banks(r)){
    for(const x of shellSpan){
      const key=x.toFixed(6)+'/'+shellSide;
      if(joints.has(key))continue;
      joints.add(key);
      const y=r.ring.find(([u,v])=>Math.abs(u-x)<.00001&&v*shellSide>0&&
        r.shellEdges.some(i=>[r.ring[i],r.ring[i+1]].some(([a,c])=>a===u&&v===c)))?.[1];
      if(y===undefined)throw new LayoutConflict(r.id,'Y','No hull return');
      const bottom=height(model,r.d,x,y,r.x),top=ceilingAt(model,r,x,y);
      for(let j=0;j<8;j++){
        const edge=i=>{
          const z=bottom+(top-bottom)*i/8;
          const reach=Math.max(Math.abs(y),shellBreadth(x,z)-.036);
          return [[x,y,z],[x,shellSide*reach,z]];
        };
        const [p,q]=edge(j),[a,c]=edge(j+1);
        if(Math.abs(y-c[1])+Math.abs(y-q[1])>.001)b.face(r.skin,[p,q,c,a]);
      }
    }
  }
  const leaves=new Map(plan.joinery?.leaves.map(t=>[t.o,t]));
  for(const o of plan.openings)trim(b,model,o,leaves.get(o));
}

export function drawPlanRooms(plan,path,img,to,ctx,scale){
  if(!img)for(const q of plan.outfit?.items??[]){
    path(q.ring,'#725c45','#ad9769',.6);
  }
  for(const w of plan.walls){
    if(w.opening?.type==='door')continue;
    const glass=!!w.opening;
    path([w.p,w.q],null,img?'#085572':glass?'#67b4bb':'#eed7af',glass?1:1.65,false);
  }
  ctx.setLineDash([]);
  for(const door of plan.openings.filter(q=>q.type==='door')){
    path([door.p,door.q],null,img?'#ab3b12':door.status==='symbol'?'#75f4c3':'#87b8c4',1,false);
  }
  if(img||scale<21)return;
  if(plan.joinery&&scale>=28){
    for(const t of plan.joinery.leaves){
      path([[t.x,t.y],doorPoint(t,1,0),doorPoint(t,1)],null,'#a2c6c3',1.2,false);
      path(Array.from({length:11},(_,i)=>doorPoint(t,i/10)),null,'#81a5a7',.7,false);
    }
    for(const t of plan.joinery.unresolved)path([t.o.p,t.o.q],null,'#f4a968',2.5,false);
  }
  ctx.save();ctx.font='bold 11px system-ui';ctx.fillStyle='#f6edcf';ctx.textAlign='center';
  for(const r of plan.rooms){
    if(r.noWalls&&!r.zone||!r.name||r.h*scale<18||r.w*scale<32)continue;
    const [x,y]=to([r.x,r.y]);
    const text=r.short??r.name.replace(/^Cabin /,'').replace('First-class ','');
    const width=scale*r.w-9;
    if(ctx.measureText(text).width<width*1.14)ctx.fillText(text,x,y+3,width);
    else if(r.h*scale>38){
      const parts=text.split(' '),k=Math.ceil(parts.length/2);
      if(parts.length>1&&parts.length<5){
        ctx.fillText(parts.slice(0,k).join(' '),x,y-3,width);
        ctx.fillText(parts.slice(k).join(' '),x,y+10,width);
      }
    }
  }
  ctx.restore();
}
