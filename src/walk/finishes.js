import {firingAlleys} from '../ship/fireWatch.js';
import {enginePendants} from './propulsion.js';
import {servicePendants} from './steam.js';
import {oakRoom} from '../ship/suiteBedrooms.js';
import {floorAtlas} from './floorShading.js';
import {gymFloorOrigin} from '../ship/gymnasium.js';
import {gymWall} from './gymTrim.js';
import {gymCase} from './gymDisplay.js';
import {gymRoof} from './gymnasium.js';
import {passageTrim} from './passageTrim.js';
import {trimRun,trimBands,liningBreadth,returnCuts,counterRise} from './roomTrim.js';
import {roomLights,fitCeilingLights} from './ceilingLights.js';
import {bathCeiling,coolingWall} from './bathFinish.js';
import {coldPipes} from './storePieces.js';
import {saloonTrim} from './jacobean.js';
import {banks} from '../ship/shellRooms.js';
import {shellLining} from './plating.js';
import {stowedLadder} from './sideDoors.js';
import {hotelLining,hotelCeiling} from './hotelFinish.js';
import {furnishedFirst} from './stateroom.js';
import {chandelierLights} from './saloons.js';
import {Batch,along,raise} from './batch.js';
import {bounds,rectangle} from '../ship/paperRegions.js';
import {inside,edges} from '../ship/partitions.js';
import {triangles} from './navigation.js';
import {height} from './structure.js';
import {boxHead} from '../ship/baths.js';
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
  if(r.photoFit?.finish==='canopy')return 'silkCarpet';
  if(r.photoFit?.finish==='garlands')return 'suiteLattice';
  if(oakRoom(r.photoFit?.finish))return 'suiteWeave';
  if(furnishedFirst(r)&&r.finish==='carpet')return 'wilton';
  if(r.finish!==undefined)return r.finish;
  if(r.noWalls||r.parent||r.floorRise)return null;
  if(r.purpose==='entrance hall')return r.id==='second-house'?'lino':'stars';
  if(!r.furnishings?.length)return null;
  if(/water closet|washroom|bathroom|lavatory|pantry/.test(r.purpose))return 'tile';
  if(/sleeping|stateroom|smoking|day room/.test(r.purpose))return 'carpet';
  if(r.gym)return 'gymChecks';
  if(/ventilation|store|tanks/.test(r.purpose))return null;
  return 'cork';
}

// H1733 and H1731 show perforated strips along the window side.
// Keep the plates on existing deck faces. No new hole or flow path.
export function floorPlate(r){
  const cafe=!!r.parisien;
  if(!cafe&&r.purpose!=='private enclosed promenade')return null;
  const edge=Math.abs(r.hi)>Math.abs(r.lo)?r.hi:r.lo;
  const sign=Math.sign(edge),width=cafe?.248:.119;
  const v=edge-sign*.082,u=v-sign*width;
  const span={a:r.a+.09,b:r.b-.09,lo:Math.min(u,v),hi:Math.max(u,v)};
  return {...span,ring:rectangle(span),v,sign,width,key:cafe?'cafeSlots':'porchSlots'};
}
function deckCover(b,floor,r,k,plates=b){
  const plate=floorPlate(r);
  if(plate)for(const p of covering(floor,plate)){
    plates.face(plate.key,p.map(t=>raise(t,.009)),1,
      p.map(([x,y])=>[(x-plate.a)/.169,(plate.v-y)*plate.sign/plate.width]));
  }
  for(const p of covering(floor,r)){
    const vertices=p.map(t=>raise(t,.006));
    const uv=p.map(([x,y])=>r.palm?[(x-r.x+y-r.y)*Math.SQRT1_2,(y-r.y-x+r.x)*Math.SQRT1_2]:[x-r.x,y-r.y]);
    if(r.gym){
      const [x,y]=gymFloorOrigin(r);
      for(const [i,v] of p.entries())uv[i]=[v[0]-x,v[1]-y];
    }
    // The passage to the inboard door is behind the wardrobe,
    // out of the direct daylight coming through the sidelights.
    const shade=r.dressingScreen?.18:r.id==='f-swimming'?p.map(([,y])=>{
      // Projected sky fraction beside a long vertical screen. The
      // open water side stays bright, the passage darkens at the doors.
      const d=Math.max(0,r.hi-y);
      return .245*(.5+.5*d/Math.hypot(d,boxHead));
    }):k==='suiteLattice'?p.map(([,y])=>{
      const d=r.photoFit.s*y-r.photoFit.inner;
      return .036+1.16*Math.min(1,Math.max(0,(d+.61)/1.84));
    }):1;
    b.face(k,vertices,shade,uv);
  }
}
function strip(b,m,r,w,reverse=false){
  if(r.id==='f-swimming'||r.dressingScreen)return;
  if(r.gym)return gymWall(b,m,r,w);
  if(r.id==='f-turkish-cooling')return coolingWall(b,m,w,r);
  const p=w.p,q=w.q,d=r.d,xAxis=w.axis==='X';
  if(hotelLining(b,m,r,w)||!w.axis)return;
  // Use the occupied side of this segment even on the return of an
  // L-shaped room. The centre of the bounding box can lie outside.
  const side=xAxis?1:0,mid=along(p,q,.5);
  mid[side]+=.001;
  // The run of a T screen is seen from both parts of the same
  // saloon. An ordinary partition is lined separately by each owner.
  const sign=inside(mid,r.ring)&&!reverse?1:-1;
  if(!reverse&&r.id==='d-dining'&&!w.opening&&sign===1){
    mid[side]-=.002;
    if(inside(mid,r.ring))strip(b,m,r,w,true);
  }
  const wood=r.panelling??(r.skin==='oak'?'walnut':r.skin==='white'?'white':'oak');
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
    const i=ends[0]?0:1;
    const [x,,bottom]=at(i,.021,0,0),top=at(i,.021,-.003,0)[2];
    let lower=level(0);
    for(const cut of returnCuts(x,bottom,top,10).slice(1)){
      const upper=level(cut);
      b.face(r.skin,[...lower,upper[1],upper[0]],1,null,null,[0,0,1]);
      lower=upper;
    }
  }
  // A through partition has one structural owner, but each room has its
  // own lining. In particular the stair lobby's oak cannot show through
  // the white panels behind B-51's overmantel. Respect actual openings.
  if(r.panelling&&w.shared.length>1&&w.skin!==r.skin&&length>.02&&!w.opening?.arched){
    const face=(a,c)=>b.face(r.skin,[v(0,a,.009),v(1,a,.009),v(1,c,.009),v(0,c,.009)],1,null,null,[0,0,1]);
    if(w.opening?.sill>0)face(.002,w.opening.sill);
    face(w.opening?w.opening.sill+w.opening.height+(w.opening.transom??0):.002,-.01);
  }
  for(const [datum,tall,depth] of trimBands){
    const h=datum<0&&r.d==='boat'?-.181:datum;
    if(h>0&&(w.opening?.type==='door'||h>=(w.opening?.sill??3)))continue;
    const i=ends[0]?0:1;
    const corner=ends[i]&&at(i,.002,h,0);
    const crease=corner?counterRise(corner[0],corner[2]-tall*.5,corner[2]+tall*.5):null;
    trimRun(b,wood,(i,off,dz)=>at(i,off,h,dz),depth,tall,h===.082?.7:1,crease);
  }
  if(w.opening?.type==='door')return;
  if(!w.opening&&length>.2){
    if(r.panelling||r.skin==='oak'){
      const n=Math.ceil(length/.91);
      for(let j=1;j<=n;j++){
        const t=j/n;
        if(j<n)b.beam(wood,v(t,.11),v(t,-.176),.051,.049);
        if(length/n>.44){
          const a=t-1/n+.072/length,c=t-.072/length;
          for(const [h,z] of [[.19,.678],[.89,-.32]]){
            const key=wood,d=.016;
            b.beam(key,v(a,h,d),v(c,h,d),.021,.027);
            b.beam(key,v(a,z,d),v(c,z,d),.021,.027);
            for(const m of [a,c])b.beam(key,v(m,h,d),v(m,z,d),.024,.021);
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
  if(r.gym)gymRoof(b,m,r,below);
}
export function framed(b,material,p,q,height,rim='walnut',border=.076){
  const a=raise(p,height),c=raise(q,height);
  b.face(material,[p,q,c,a],1,[[0,0],[1,0],[1,1],[0,1]]);
  for(const [v,w] of [[p,q],[q,c],[c,a],[a,p]])b.beam(rim,v,w,border,border);
}
function decor(b,m,r){
  const z=(x,y,h)=>height(m,r.d,x,y)+h;
  const along=(a,c,h)=>[r.a+r.w*c,r.hi-a,z(r.a+r.w*c,r.hi,h)];
  if(r.gym)gymCase(b,m,r,framed);
  if(r.id==='boat-captain-sitting'){
    framed(b,'chart',along(.078,.29,1.073),along(.078,.576,1.073),.843);
  }
}

export function interiorFinish(m,plan,palette,root,soffits,contacts){
  const atlas=floorAtlas(plan.rooms.filter(r=>floorType(r)),contacts),floors=new Batch();
  const floor=m.ship.floors.find(f=>f.d===plan.d);
  const b=new Batch(),up=new Batch(),lamps=[],completed=new Set();
  for(const end of plan.alleyEnds??[])
    shellLining(b,end,x=>height(m,plan.d,x),x=>ceilingAt(m,end,x));
  if(plan.d==='E'){
    stowedLadder(up,m.gangways.ladder);
    // Open passages have no parent cabin to supply the inside lining.
    for(const t of m.gangways.doors.filter(q=>q.d==='E')){
      const {a,b:end,side}=t;
      const r={id:t.id,d:'E',shellSide:side,shellSpan:[a,end],sideDoors:[t],
        sidelights:m.ports.filter(p=>p.d==='E'),purpose:t.name,skin:'white'};
      shellLining(b,r,x=>height(m,'E',x),x=>height(m,'D',x)-.095);
    }
  }
  for(const r of plan.rooms){
    for(const bank of banks(r))shellLining(b,r,x=>height(m,r.d,x),x=>ceilingAt(m,r,x,r.y),bank,m.groundTackle?.sides);
    if(r.id==='f-ventilation-fan-room-aft-bath-compartment'){
      // The E opening reaches past the fan-room partition. Close only
      // its overlap with the room, below the adjacent return flight.
      const well=m.ship.floors.find(f=>f.d===r.top).holes.find(t=>t.name==='grand');
      const a=Math.max(well.a,r.a),x=Math.min(well.b,r.b);
      const lo=Math.max(r.lo,well.lo),hi=Math.min(...r.ring.filter(p=>p[0]===r.b&&p[1]>lo).map(p=>p[1]));
      const rim=[[a,lo],[x,lo],[x,hi],[a,hi]].map(([u,v])=>[u,v,ceilingAt(m,r,u,v)]);
      up.face('ceiling',rim);up.loft('paint',rim,rim.map(p=>raise(p,.076)));
      up.face('steel',rim.map(p=>raise(p,.076)));
    }
    const k=floorType(r);
    if(!k)continue;
    completed.add(r.id);
    if(r.id==='g-squash')courtFinish(b,r);
    else if(!atlas?.append(floors,r,k,()=>deckCover(floors,floor,r,k,b)))deckCover(b,floor,r,k);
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
    for(const row of firingAlleys(plan.plant))lamps.push(...row.lamps);
    lamps.push(...enginePendants(plan),...servicePendants(m));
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
  if(atlas){
    const surfaces=floors.finish(palette);
    atlas.bind(surfaces);
    cut.userData.contactRooms=atlas.count;
    for(const mesh of [...surfaces.children])cut.add(mesh);
  }
  const top=up.finish(palette,plan.d+' · Lighting');
  fitCeilingLights(top,lamps,palette,soffits);
  root.add(cut,top);
  return {cut,top,lamps,d:plan.d};
}
