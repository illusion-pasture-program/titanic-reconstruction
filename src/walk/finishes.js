import {passageTrim} from './passageTrim.js';
import {trimRun,trimBands,liningBreadth} from './roomTrim.js';
import {roomLights,fitCeilingLights} from './ceilingLights.js';
import {bathCeiling,coolingWall} from './bathFinish.js';
import {coldPipes} from './storePieces.js';
import {saloonTrim} from './jacobean.js';
import {banks} from '../ship/shellRooms.js';
import {shellLining} from './plating.js';
import {hotelLining,hotelCeiling} from './hotelFinish.js';
import {furnishedFirst} from './stateroom.js';
import {chandelierLights} from './saloons.js';
import {Batch,along,raise} from './batch.js';
import {bounds,rectangle} from '../ship/paperRegions.js';
import {inside,edges} from '../ship/partitions.js';
import {triangles} from './navigation.js';
import {height} from './structure.js';
import {ceilingAt} from './joinery.js';

const sourceFaces=new WeakMap();
function index(floor){
  if(!sourceFaces.has(floor))sourceFaces.set(floor,[...floor.faces,...floor.changes]
    .map(ring=>({...bounds(ring),ring})).sort((a,b)=>a.a-b.a));
  return sourceFaces.get(floor);
}
function clip(points,ring){
  // Sutherland-Hodgman clipping, preserving the physical height on each
  // source edge. The cutting rings passed here are convex and CCW.
  for(const [[x,y],[u,v]] of edges(ring)){
    const cross=([a,b])=>(u-x)*(b-y)-(v-y)*(a-x);
    const result=[];
    for(let j=0;j<points.length;j++){
      const a=points[j],b=points[(j+1)%points.length],k=cross(a),l=cross(b);
      if(k>=0)result.push(a);
      if(k*l<0)result.push(along(a,b,k/(k-l)));
    }
    points=result;
    if(points.length<3)return null;
  }
  return points;
}

// Never patch a rectangle across an open stairwell. Clip floor coverings
// against the same physical fragments used for walking.
export function covering(floor,r){
  const rect=r.ring.length===4&&r.ring.every(([x,y])=>(x===r.a||x===r.b)&&(y===r.hi||y===r.lo));
  const cutters=rect?[rectangle(r)]:triangles(r.ring).map(t=>t.map(i=>r.ring[i]));
  const output=[];
  for(const face of index(floor)){
    if(face.a>=r.b)break;
    if(face.b<=r.a||face.hi<=r.lo||face.lo>=r.hi)continue;
    for(const c of cutters){
      const patch=clip(face.ring,c);
      if(patch)output.push(patch);
    }
  }
  return output;
}

export function floorType(r){
  if(furnishedFirst(r)&&r.finish==='carpet')return 'wilton';
  if(r.finish!==undefined)return r.finish;
  if(r.noWalls||r.parent||r.floorRise)return null;
  if(r.purpose==='entrance hall')return r.id==='second-house'?'lino':'stars';
  if(!r.furnishings?.length)return null;
  if(/water closet|washroom|bathroom|lavatory|pantry/.test(r.purpose))return 'tile';
  if(/sleeping|stateroom|smoking|day room/.test(r.purpose))return 'carpet';
  if(r.id==='gymnasium')return 'parquet';
  if(/ventilation|store|tanks/.test(r.purpose))return null;
  return 'cork';
}

function deckCover(b,floor,r,k){
  for(const p of covering(floor,r)){
    const vertices=p.map(t=>raise(t,.006));
    const uv=p.map(([x,y])=>[x-r.x,y-r.y]);
    b.face(k,vertices,1,uv);
  }
}
function strip(b,m,r,w){
  if(r.id==='f-turkish-cooling')return coolingWall(b,m,w,r);
  const p=w.p,q=w.q,d=r.d,xAxis=w.axis==='X';
  if(hotelLining(b,m,r,w)||!w.axis)return;
  // Use the occupied side of this segment even on the return of an
  // L-shaped room. The centre of the bounding box can lie outside.
  const side=xAxis?1:0,mid=along(p,q,.5);
  mid[side]+=.001;
  const sign=inside(mid,r.ring)?1:-1;
  const wood=r.panelling??(r.skin==='oak'?'walnut':r.id==='gymnasium'||r.skin==='white'?'white':'oak');
  const points=[p,q].map(([x,y])=>[x,y,height(m,d,x,y)]);
  const length=Math.hypot(q[0]-p[0],q[1]-p[1]);
  const [start,end]=points.map(p=>r.ring.some(a=>Math.hypot(a[0]-p[0],a[1]-p[1])<.0001));
  const gap=Math.min(.006/length,.25);
  const v=(t,h,off=.036)=>{
    // End grain sitting exactly on an adjoining wall shows through its
    // outside face. Inset the ends at corners, preserving mid-wall joints.
    const [x,y,z]=along(...points,t===0&&start?gap:t===1&&end?1-gap:t);
    return [x+(xAxis?0:off*sign),y+(xAxis?off*sign:0),h<0?ceilingAt(m,r,x,y)+h:z+h];
  };
  const corners=[start,end];
  const ends=[p,q].map(([x,y],i)=>!xAxis&&corners[i]&&
    r.shellEdges?.some(j=>[r.ring[j],r.ring[(j+1)%r.ring.length]].some(([u,v])=>Math.hypot(u-x,v-y)<.0001))&&
    banks(r).find(bank=>y*bank.shellSide>0&&bank.shellSpan.some(a=>Math.abs(a-x)<.0001)));
  const at=(i,off,h,dz)=>{
    const cut=corners[i]?Math.min(off,length*.45)/length:0;
    const xy=along(p,q,i?1-cut:cut);
    xy[side]+=off*sign;
    const [x,y]=xy;
    const z=(h<0?ceilingAt(m,r,x,y):height(m,d,x,y))+h+dz;
    if(ends[i])xy[1]=ends[i].shellSide*(liningBreadth(x,z)-off);
    return [...xy,z];
  };
  if(ends.some(Boolean)&&!w.opening){
    // Carry the room lining across the structural return right out to
    // the hull. The compartment boundary stays on its measured plane.
    const level=t=>[0,1].map(i=>{
      const low=at(i,.021,0,0),high=at(i,.021,-.003,0);
      const p=along(low,high,t);
      if(ends[i])p[1]=ends[i].shellSide*(liningBreadth(p[0],p[2])+.004);
      return p;
    });
    let lower=level(0);
    for(let j=1;j<=10;j++){
      const upper=level(j/10);
      b.face(r.skin,[...lower,upper[1],upper[0]],1,null,null,[0,0,1]);
      lower=upper;
    }
  }
  for(const [datum,tall,depth] of trimBands){
    const h=datum<0&&r.d==='boat'?-.181:datum;
    if(h>0&&(w.opening?.type==='door'||h>=(w.opening?.sill??3)))continue;
    trimRun(b,wood,(i,off,dz)=>at(i,off,h,dz),depth,tall,h===.082?.7:1);
  }
  if(w.opening?.type==='door')return;
  if(!w.opening&&length>.2){
    if(r.id==='gymnasium'||r.panelling||r.skin==='oak'){
      const n=Math.ceil(length/.91);
      for(let j=1;j<=n;j++){
        const t=j/n;
        if(j<n)b.beam(wood,v(t,.11),v(t,-.176),.051,.049);
        if(length/n>.44){
          const a=t-1/n+.072/length,c=t-.072/length;
          for(const [h,z] of [[.19,.678],[.89,-.32]]){
            b.beam(wood,v(a,h,.016),v(c,h,.016),.021,.027);
            b.beam(wood,v(a,z,.016),v(c,z,.016),.021,.027);
            for(const m of [a,c])b.beam(wood,v(m,h,.016),v(m,z,.016),.024,.021);
          }
        }
      }
    }
  }
}

// The long rails are fixed to the level court, not the sloping G plate.
// The service boxes and line widths are pictorial estimates from Fig. 89.
function courtFinish(b,r){
  const {a,b:end,lo,hi,h,w,z}=r;
  b.box('parquet',r.x,r.y,z-r.step,w,h,r.step,.63);
  const floor=(x,y,u,v)=>b.beam('white',[x,y,z+.002],[u,v,z+.002],.032,.002);
  const cross=a+w*.44;
  floor(cross,lo,cross,hi);
  floor(a,0,cross,0);
  for(const s of [1,-1]){
    const edge=s*hi,y=edge-s*1.52;
    floor(cross-1.52,edge,cross-1.52,y);
    floor(cross-1.52,y,cross,y);
    b.beam('dark',[a+.042,edge-s*.029,z+2.08],[end-.032,edge-s*.029,z+4.254],.018,.045);
  }
  for(const t of [.517,1.76,4.254])b.beam('dark',[end-.032,lo,z+t],[end-.032,hi,z+t],.024,.043);
  b.beam('dark',[a+.041,lo,z+2.08],[a+.041,hi,z+2.08],.024,.042);
  b.box('paint',end-.023,0,z,.02,h,.49,.79);
}
function lights(b,m,r,lamps){
  if(r.dark||r.parent||r.noWalls||r.w<.9||r.h<.9)return;
  if(chandelierLights(m,r,lamps))return;
  const below=(x,y)=>ceilingAt(m,r,x,y)-(r.d==='boat'?.11:0);
  lamps.push(...roomLights(m,r));
  if(r.purpose==='third-class dining saloon'){
    for(const q of r.furnishings.filter(t=>t.kind==='ironPost')){
      const {x,y}=q,top=below(x,y);
      b.rod('white',[x,y,q.z+2.192],[x,y,top-.043],.072,10);
      b.box('cream',x,y,top-.124,.237,.254,.116);
    }
    for(const s of [-1,1]){
      const v=(x,y)=>[x,s*y,below(x,s*y)-.06];
      for(let x=r.a+.293;x<r.b-.05;x+=.838){
        if(!inside([x,s*13.737],r.ring))continue;
        b.beam('white',v(x,6.329),v(x,13.903),.086,.094);
      }
      const a=r.banks.find(t=>t.shellSide===s).shellSpan[0];
      for(const y of [9.389,11.635])b.beam('paint',v(a+.022,y),v(r.b-.03,y),.153,.158);
    }
  }
  if(r.id==='gymnasium'){
    for(let j=1;j<17;j++){
      const x=r.a+r.w*j/17;
      b.beam('white',[x,r.lo,below(x,r.lo)-.05],[x,r.hi,below(x,r.hi)-.05],.108,.108);
    }
    b.beam('paint',[r.a,r.y,below(r.a,r.y)-.08],[r.b,r.y,below(r.b,r.y)-.08],.172,.158);
  }
}
export function framed(b,material,p,q,height,rim='walnut',border=.076){
  const a=raise(p,height),c=raise(q,height);
  b.face(material,[p,q,c,a],1,[[0,0],[1,0],[1,1],[0,1]]);
  for(const [v,w] of [[p,q],[q,c],[c,a],[a,p]])b.beam(rim,v,w,border,border);
}
function decor(b,m,r){
  const z=(x,y,h)=>height(m,r.d,x,y)+h;
  const along=(a,c,h)=>[r.a+r.w*c,r.hi-a,z(r.a+r.w*c,r.hi,h)];
  if(r.id==='gymnasium'){
    framed(b,'section',along(.091,.229,1.06),along(.091,.646,1.06),1.18);
    framed(b,'chart',along(.091,.702,.973),along(.091,.87,.973),1.33);
    const u=r.a+.068,y=r.y;
    b.rod('brass',[u,y,z(u,y,1.865)],[u+.077,y,z(u,y,1.865)],.247,32,.258,1,true);
    const p=t=>[u+.079,y+t,z(u,y,1.636)];
    framed(b,'clock',p(-.229),p(.229),.458,'dark',.009);
  }
  if(r.id==='boat-captain-sitting'){
    framed(b,'chart',along(.078,.29,1.073),along(.078,.576,1.073),.843);
  }
}

export function interiorFinish(m,plan,palette,root,soffits){
  const floor=m.ship.floors.find(f=>f.d===plan.d);
  const b=new Batch(),up=new Batch(),lamps=[],completed=new Set();
  for(const r of plan.rooms){
    for(const bank of banks(r))shellLining(b,r,x=>height(m,r.d,x),x=>ceilingAt(m,r,x,r.y),bank,m.groundTackle?.sides);
    const k=floorType(r);
    if(!k)continue;
    completed.add(r.id);
    if(r.id==='g-squash')courtFinish(b,r);
    else deckCover(b,floor,r,k);
    if(r.id==='boat-captain-sitting'||r.rug){
      const inset=r.rug?.inset??.46;
      const v=rectangle({a:r.a+inset,b:r.b-inset,lo:r.lo+inset,hi:r.hi-inset});
      if(r.w>2*inset+.65&&r.h>2*inset+.65&&v.every(q=>inside(q,r.ring))){
        const rug={...bounds(v),ring:v};
        for(const p of covering(floor,rug))b.face(r.period?'suiteCarpet':'rug',p.map(t=>raise(t,.013)),1,
          p.map(([x,y])=>[(x-rug.a)/rug.w,(y-rug.lo)/rug.h]));
      }
    }
    if(r.id==='d-second'){
      const top=m.ship.floors.find(f=>f.d===r.top);
      for(const p of covering(top,r))up.face('trellis',p.map(([x,y])=>[x,y,ceilingAt(m,r,x,y)-.018]),1,
        p.map(([x,y])=>[x-r.a,y]));
    }
    hotelCeiling(b,up,m,r);
    coldPipes(up,m,r);
    if(r.id==='b-reception'){
      const well=floor.holes.find(t=>t.name==='aftGrand');
      for(const side of [1,-1]){
        const u=well.hi+1.031,v=r.hi-.415;
        const rect={a:well.a-3.18,b:r.b-.375,lo:side>0?u:-v,hi:side>0?v:-u};
        const patch={...rect,w:rect.b-rect.a,h:rect.hi-rect.lo,ring:rectangle(rect)};
        for(const p of covering(floor,patch))b.face('rug',p.map(t=>raise(t,.012)),1,
          p.map(([x,y])=>[(x-patch.a)/patch.w,(y-patch.lo)/patch.h]));
      }
    }
    if(['d-dining','d-reception'].includes(r.id))saloonTrim(b,up,m,r,lamps);
    else if(!bathCeiling(b,up,m,r,lamps))lights(up,m,r,lamps);
    decor(b,m,r);
  }
  for(const w of plan.walls)for(const id of w.shared){
    if(completed.has(id)&&id!=='g-squash'&&id!=='a-first-lifts')strip(b,m,plan.ids.get(id),w);
  }
  if(plan.fire){
    for(const t of plan.plant.banks)for(const s of t.ends)for(const {y} of t.shells){
      lamps.push({x:s>0?t.b+1.42:t.a-1.42,y,z:t.axis-.886,r:t.space,d:plan.d,watts:7.27});
    }
    const {q,route}=plan.fire;
    const section=(a,u,y,h,r)=>{
      const n=Math.ceil((u-a)/1.769);
      for(let i=0;i<n;i+=2)lamps.push({x:a+(u-a)*(i+.5)/n,y,z:h-.25,r,d:plan.d,watts:1.91});
    };
    section(q.entry,q.D,0,q.roof,route);section(q.D,q.a,0,q.roof,route);
    for(const t of plan.throats)section(t.a,t.b,t.y,t.top,plan.ids.get('low-wt-passage-'+t.ref.toLowerCase()));
  }
  passageTrim(b,up,m,plan,floor,lamps,covering);
  const cut=b.finish(palette,plan.d+' · Finishes');
  const top=up.finish(palette,plan.d+' · Lighting');
  fitCeilingLights(top,lamps,palette,soffits);
  root.add(cut,top);
  return {cut,top,lamps,d:plan.d};
}
