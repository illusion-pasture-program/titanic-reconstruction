import {hasWater,minWater,filmLimit} from './waterEdge.js';
import * as T from 'three';
import {inside} from '../ship/partitions.js';
import {shellBreadth} from '../ship/sidelights.js';
import {hullTop} from '../ship/hull.js';
import {line,mid} from '../ship/floodHydro.js';
import {clearFraction} from '../ship/floodDoors.js';
import {stairFlow} from './floodSurface.js';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=t=>t*t*(3-2*t);
const dry=-60;

// Exposed cells stop storing free sea once full. Blend out the local
// head only where the two surfaces have actually connected.
export function seaBlend(pose,c){
  if(!c.weather)return 0;
  const depth=pose.load(c.i)/c.area;
  const t=Math.min(1,Math.max(0,(depth-.8)/.75));
  return t*t*(3-2*t);
}

export function patchHead(p,pose,x,y){
  const reach=p.age>14?0:Math.max(0,Math.hypot(x-p.source.x,y-p.source.y)-p.radius)*p.speed;
  return p.level+pose.sx*(x-mid)+pose.sy*y-reach;
}

// One solution per simulation pose, in ship coordinates. The buffers
// belong to the field and are reused on seek. No camera or draw state.
export function waterFrame(map,run,field,leaves){
  // The outside camera can see across an entire open deck, including
  // inboard subdivisions. A door, bulkhead or hatch ends this visibility.
  const exterior=new Set(map.cells.filter(c=>c.weather||c.waterway).map(c=>c.i));
  for(const i of exterior)for(const e of map.cells[i].edges){
    if(e.kind==='floor'&&!e.gate)exterior.add(e.a===i?e.b:e.a);
  }
  // Offshore, only resolve geometry actually consumed by the ocean mask,
  // open deck meshes and furnace probes. Keep two rings of neighbours for
  // the join at a four-way corner. Loads and pressure always cover the ship.
  function surround(ids){
    for(let step=0;step<2;step++)for(const i of [...ids]){
      for(const e of map.cells[i].edges)if(e.a>=0&&!e.vertical)ids.add(i===e.a?e.b:e.a);
      for(const rim of map.cells[i].rims??[])ids.add(rim.other);
    }
    return ids;
  }
  const probes=map.cells.filter(c=>c.d==='tankTop'&&/^Boiler room /.test(c.name)).map(c=>c.i);
  const coast=surround(new Set([...exterior,...probes]));
  let limited=false,visible=coast,region='';
  const extent=new Map(),frustum=new T.Frustum(),vp=new T.Matrix4();
  function inView(c){
    let box=extent.get(c);
    if(!box){
      box=new T.Box3();
      for(const f of c.faces){
        box.min.x=Math.min(box.min.x,f.a);
        box.max.x=Math.max(box.max.x,f.b);
        box.min.z=Math.min(box.min.z,-f.hi,-f.hi1);
        box.max.z=Math.max(box.max.z,-f.lo,-f.lo1);
      }
      // Include the whole column, spray and the protection mask. Pad for
      // eye travel (6 m), heading quantisation and the waterline slope.
      box.min.y=0;box.max.y=40;
      box.expandByScalar(12);
      extent.set(c,box);
    }
    return frustum.intersectsBox(box);
  }
  function offshore(value,eye,d,camera){
    const outside=eye&&d&&['A','B','boat'].includes(d)&&Math.abs(eye.z)>8&&
      !map.locate(d,eye.x,-eye.z)?.room;
    const x=eye&&Math.round(eye.x/12)*12,z=eye&&Math.round(eye.y/4)*4;
    const lens=outside&&camera&&camera.userData.capturePixels==null?camera:null;
    const heading=lens?[Math.round(eye.z/3),Math.round(lens.rotation.y*24),Math.round(lens.rotation.x*24),
      lens.fov,lens.aspect].join('/'):'';
    const key=value?'sea':eye?x+'/'+z+'/'+(outside?d:'in')+'/'+heading:'';
    if(key===region)return;
    limited=!!key;region=key;result=null;
    visible=coast;
    if(eye&&!value){
      const near=new Set();
      if(lens){
        lens.updateMatrixWorld();
        frustum.setFromProjectionMatrix(vp.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse));
      }
      for(const i of run.active){
        const c=map.cells[i];
        // Nearby interiors and vertical sightlines through stairwells.
        // Exterior decks stay visible all the way to the horizon.
        const dx=Math.abs(c.x-x),dz=Math.abs(c.bed-z);
        if(lens&&dx>30&&!inView(c))continue;
        if(outside){
          if(c.d===d&&dx<=77||dx<=18&&dz<=5)near.add(i);
        }else if(dx<=77&&dz<=5||dx<=38&&dz<=9||dx<=18&&dz<=18)near.add(i);
      }
      // Retain the full two-ring stencil even at the back of the
      // view. Pressure, loads and crossing times always cover the ship.
      if(lens){
        for(const i of exterior){
          const c=map.cells[i];
          if(Math.abs(c.x-x)<=30||inView(c))near.add(i);
        }
        for(const i of probes)near.add(i);
      }
      visible=surround(near);
      if(!lens)for(const i of coast)visible.add(i);
    }
  }
  let posts=[],plates=[];
  function fittings(workingPlates,rails){
    if(workingPlates.length===plates.length&&workingPlates.every((p,i)=>plates[i]===p)&&
       rails.length===posts.length&&rails.every((p,i)=>posts[i]===p))return;
    plates=workingPlates;posts=rails;
    result=null;postContacts=new WeakMap();plateDepth=new WeakMap();
  }
  let plateDepth=new WeakMap(),postContacts=new WeakMap();
  const floorDistances=new WeakMap();
  // Costs one spatial search when a weather patch first becomes wet.
  // Both cameras use the same row of stanchions and hydraulic current.
  function stanchions(patch,start){
    if(!posts.length)return;
    if(!postContacts.has(patch)){
      const near=[];
      for(const [j,t] of patch.nodes.entries())for(const post of posts){
        if(Math.abs(post.x-t.x)>.56||Math.abs(post.z-t.bed)>.23)continue;
        const d=Math.hypot(post.x-t.x,post.y-t.y);
        if(d<.56)near.push({post,j,w:1-d/.56});
      }
      postContacts.set(patch,near);
    }
    for(const {post,j,w} of postContacts.get(patch)){
      const k=start+j,h=pos.getZ(k)-post.z;
      if(h<0||h>post.h||flow.getX(k)<.002)continue;
      const speed=Math.hypot(drift.getX(k),drift.getY(k));
      flow.setY(k,Math.max(flow.getY(k),w*(.39+Math.min(speed*2.5,1.15))));
    }
  }
  let count=0,used=0,revision,frame,result,parts,jets,impacts,capacity=0;
  let pos,normal,flow,drift,index;
  function reserve(size){
    if(size<=capacity)return;
    capacity=Math.max(size,32768,capacity*2);
    function attr(n,old){
      const a=new T.BufferAttribute(new Float32Array(capacity*n),n).setUsage(T.DynamicDrawUsage);
      if(old)a.array.set(old.array);
      return a;
    }
    pos=attr(3,pos);normal=attr(3,normal);flow=attr(2,flow);drift=attr(2,drift);
    const next=new T.BufferAttribute(new Uint32Array(capacity*6),1).setUsage(T.DynamicDrawUsage);
    if(index)next.array.set(index.array);
    index=next;
  }
  reserve(1);
  function vertex(x,y,z,h,u,v,energy){
    pos.setXYZ(count,x,y,z);flow.setXY(count,h,energy);
    normal.setXYZ(count,-frame.sx,-frame.sy,1);
    drift.setXY(count,clamp(u,-2,2),clamp(-v,-2,2));count++;
  }
  function quad(a,b,c,d){
    const r=index.array;
    r[used++]=a;r[used++]=b;r[used++]=c;r[used++]=c;r[used++]=d;r[used++]=a;
  }
  // The recorded discharge still enters the room when the walk's
  // cosmetic door swings shut. Show a thin fan at the sill and jambs,
  // tapering into the receiving pool, never through a sealed partition.
  function seep(e,q){
    const sign=Math.sign(q),dest=map.cells[q>0?e.b:e.a];
    if(!dest||!e.door)return;
    const {nx,ny,x,y,sill,width}=e;
    const pool=field.levelAt(dest,x,y,-Infinity);
    const speed=clamp(Math.cbrt(9.81*Math.abs(q)/width),.08,1.55);
    const head=Math.min(.064,Math.abs(q)/(width*speed));
    if(pool>sill+.24)return;
    const reach=.16+.84*speed;
    const wet=1-smooth(clamp((pool-sill)/.24,0,1));
    const cols=15;
    reserve(count+cols*9);
    for(let j=0;j<=8;j++){
      const t=j/8;
      for(let k=0;k<cols;k++){
        const u=2*k/(cols-1)-1;
        const margin=1-u**8,corner=Math.exp(-((Math.abs(u)-.83)**2)*85);
        const along=(.025+t*reach*(.61+.31*corner+.08*Math.sin(u*11)))*sign;
        const across=width*.47*u*(1+t*.48);
        const px=x+nx*along-ny*across,py=y+ny*along+nx*across;
        const f=map.locate(dest.d,px,py);
        const valid=f?.cell===dest;
        const bed=valid?field.bedAt(f,px,py):sill-.015;
        const depth=valid?Math.max(0,field.levelAt(dest,px,py,bed)-bed):0;
        const film=valid?wet*(.006+head*(.4+corner))*margin*(1-t):0;
        const z=bed+depth+film+.002;
        const id=count;
        vertex(px,py,z,film,nx*speed*sign,ny*speed*sign,wet*margin*(1-t)*(.64+corner));
        if(j&&k)quad(id-cols-1,id-cols,id,id-1);
      }
    }
  }
  // A downward flux in a stairwell with air underneath is in transit.
  // Draw it at the supplying lip, never spread it over a fictitious
  // floor. Once the lower column backs up, normal pool joins take over.
  function fallingLip(e,q,dest,source){
    const {x,y,width,nx,ny}=e,dir=Math.sign(q);
    const exit=dest.edges.find(l=>l.vertical&&l.b===dest.i&&!l.lid);
    if(!exit)return;
    const lower=map.cells[exit.a];
    const end=Math.max(lower.bed,field.levelAt(lower,x,y,lower.bed));
    const fall=source-end;
    if(fall<.008)return;
    const unit=Math.abs(q)/width;
    const u=clamp(Math.cbrt(unit*9.81),.12,1.8);
    const reach=Math.min(.72,u*Math.sqrt(2*fall/9.81));
    const climb=map.climbs?.find(c=>c.to===dest.d&&c.name===dest.name);
    const cols=1+Math.ceil(Math.max(10,width*18)),rows=16;
    const stride=Math.max(1,Math.ceil((cols-1)/6));
    reserve(count+rows*cols);
    for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
      const t=j/(rows-1),s=k/(cols-1)-.5;
      const phase=37*s+7*t-3.5*frame.time;
      const lateral=width*s*(1-.08*t);
      const step=dir*reach*t*(1+.065*Math.sin(phase)+.06*Math.cos(phase*1.7));
      const v=Math.sqrt(u*u+2*9.81*fall*t*t);
      const film=clamp(unit/v,0,.095)*(1-Math.pow(2*s,8))*
        (1+.36*Math.sin(phase*2)+.29*Math.cos(127*s+phase-t*4));
      const a=x+nx*step-ny*lateral,b=y+ny*step+nx*lateral;
      const id=count;
      let h=source-fall*t*t+frame.sx*(a-x)+frame.sy*(b-y);
      // A jet at a side rail lands on the return flight or half
      // landing before reaching the pool. Clip against actual treads.
      if(climb){
        if(climb.landing&&inside([a,b],climb.landing))h=Math.max(h,climb.z+.012);
        for(const flight of climb.flights)if(h<flight.hi)for(const tread of flight.treads){
          if(tread.z>h&&inside([a,b],tread.polygon)){h=tread.z+.012;break;}
        }
      }
      if(j===rows-1&&k%stride===Math.floor(stride/2)&&k<cols-1&&Math.abs(q)>.005){
        // Feed the existing impact spray and the receiving ripple
        // patch from the same flux, including strikes on a landing.
        const span=width*stride/(cols-1);
        impacts.push({id:e.i*31+k,x:a,y:b,z:h,nx:nx*dir,ny:ny*dir,reach:0,
          width:span,fall:Math.max(0,source-h),speed:u,rate:Math.abs(q)*span/width});
      }
      vertex(a,b,h-.05*t**10,film,nx*u*dir,ny*u*dir,Math.min(.67,film*12)*(.27+t));
      const slope=2*fall*t/Math.max(.01,reach),len=Math.hypot(1,slope);
      normal.setXYZ(id,nx*dir*slope/len,ny*dir*slope/len,1/len);
      if(j&&k)quad(id-cols-1,id-cols,id,id-1);
    }
  }
  function sheet(e,q){
    const {a,b,x,y,sill,gate,nx,ny}=e;
    const sign=q>0?1:-1,src=sign>0?a:b,dest=sign>0?b:a;
    if(dest<0)return;
    if(isLanding(e)&&map.cells[src]?.rims&&frame.load(dest)>0)return;
    const source=src<0?line(frame,x,y):field.levelAt(map.cells[src],x,y,-Infinity);
    if(parts.get(dest)?.falling&&isLanding(e)&&source>sill)return fallingLip(e,q,map.cells[dest],source);
    if(e.vertical&&parts.get(src)?.falling&&map.cells[src].edges.some(l=>isLanding(l)&&
        frame.discharge(l.i)*(l.b===src?1:-1)>.00003))return;
    const target=field.levelAt(map.cells[dest],x,y,-Infinity);
    const f=gate?clearFraction(gate,frame.time):leaves?.fraction(e)??1;
    if(!f||source<=sill)return;
    // A raised bunker aperture discharges onto the working plates,
    // then drains to the bilge. The sill is not the impact elevation.
    const bunker=e.kind==='coal door'&&sign>0;
    const deck=bunker?plates.find(p=>inside([x+nx*.46,y+ny*.46],p.ring))?.z:null;
    const down=Math.max(target,deck??(e.vertical?map.cells[dest].bed:sill));
    const breach=e.kind==='breach',rise=e.vertical&&sign>0;
    if(rise)return; // an upwelling animates on the aperture's own mesh
    const z=breach?sill+.14:Math.min(source,sill+e.h*(gate?.vertical?f:1));
    const fall=z-down;
    // A broad open landing forms a rolling crest. Blend it directly
    // into the runout, keeping a falling sheet only for a free drop.
    if(target>sill&&fall<.65&&(isLanding(e)||e.kind==='door'||e.kind==='passage'))return;
    if(fall<.02||!breach&&!e.vertical&&fall<.21&&target>sill)return;
    const width=breach?Math.sqrt(e.width):e.vertical?Math.min(.54,Math.sqrt(e.width)):e.width*(gate?.vertical?1:f);
    const speed=clamp(Math.abs(q)/(width*Math.max(.022,fall)),.18,4);
    const reach=e.vertical?.025:clamp(.075+speed*Math.sqrt(2*fall/9.81),.075,breach?2:.75);
    const cols=bunker?49:9,rows=bunker?22:8;
    reserve(count+cols*rows);
    for(let j=0;j<rows;j++){
      const t=j/(rows-1);
      for(let k=0;k<cols;k++){
        const s=k/(cols-1)-.5,r=width*s*(1+(bunker?.41:.19)*t*t);
        const taper=1-(2*s)**4;
        const breakUp=bunker?t*(.086*Math.sin(39*s+9*t-frame.time*2.7)+.064*Math.sin(83*s-6*t+frame.time*3.1)):0;
        const l=sign*reach*t*(1-.34*s*s+breakUp),h=fall*(1-t*t);
        const lateral=r-(gate&&!gate.vertical?e.width*(1-f)*.5:0);
        const px=x+nx*l-(e.vertical?1:ny)*lateral,py=y+ny*l+nx*lateral;
        const v=clamp(speed+.24*t,0,2.8);
        const id=count;
        vertex(px,py,down+h+.003+breakUp*(1-t)*.45,Math.min(.35,h*taper),nx*v*sign,ny*v*sign,
          v*taper*(bunker?.09+.24*t+breakUp:.52));
        const slope=2*fall*Math.max(t,bunker?.14:0)/Math.max(.025,reach),len=Math.hypot(1,slope);
        normal.setXYZ(id,nx*sign*slope/len,ny*sign*slope/len,1/len);
        if(j&&k)quad(id-cols-1,id-cols,id,id-1);
      }
    }
    if(bunker&&deck!=null&&target<deck+.1){
      // Thin, spreading runout. Keep it on this plate and taper as
      // the standing flood covers it. No added volume in the solver.
      const sectors=40,rings=7;
      reserve(count+(sectors+1)*rings);
      const strength=clamp(Math.abs(q)/.12,0,1)*clamp((deck+.1-target)/.1,0,1);
      for(let j=0;j<rings;j++)for(let k=0;k<=sectors;k++){
        const a=k*Math.PI*2/sectors,u=j/(rings-1),dx=Math.cos(a),dy=Math.sin(a);
        const r=u*(1+.12*Math.sin(9*a+3*frame.time)+.07*Math.cos(17*a-5*frame.time));
        const l=reach*(.93-.41*r)+r*(dx*.54+.68);
        const px=x+nx*l-ny*dy*r*width,py=y+ny*l+nx*dy*r*width;
        const h=(1-u)*strength*(.042+.013*Math.sin(6*a+frame.time*4-17*r));
        const id=count;
        vertex(px,py,down+h+.004,h,nx*(1.2+dx)-ny*dy,ny*(1.2+dx)+nx*dy,(1-u)*1.45);
        if(j&&k)quad(id-sectors-2,id-sectors-1,id,id-1);
      }
    }
    if(!e.vertical&&fall>.07&&Math.abs(q)>.006&&speed>.4){
      impacts.push({id:e.i,x,y,z:down,nx:nx*sign,ny:ny*sign,reach,width,fall,speed,rate:Math.abs(q)});
    }
  }
  // Hydraulic floor cuts divide an open room for integration. Reconstruct
  // a common shore around the *ends* of dry cuts too. In particular a wet
  // diagonal neighbour at a four-way junction must see the same corner.
  // Only floor links transmit this boundary, never a door or a wall.
  function joinFloors(parts){
    const other=(e,i)=>e.a===i?e.b:e.a;
    const floor=e=>e.kind==='floor'&&!e.gate;
    const distance=(e,x,y)=>{
      const dx=x-e.x,dy=y-e.y;
      const end=Math.max(0,Math.abs(dx*e.ny-dy*e.nx)-e.width*.5);
      const normal=dx*e.nx+dy*e.ny;
      return end===0?Math.abs(normal):Math.sqrt(normal*normal+end*end);
    };
    const fill=i=>frame.load(i)/map.cells[i].area;
    // A leaking hatch is fed through its boards, not just by runout
    // from neighbouring floor patches. Its low edge can already be
    // spilling with only a few millimetres averaged across the lid.
    const admission=i=>{
      const h=fill(i);
      if(h>=.025)return 1;
      const lid=map.cells[i].edges.some(e=>e.lid&&e.b===i);
      return smooth(clamp(h/(lid?.002:.025),0,1));
    };
    const linked=(e,r)=>[-.5,.5].some(s=>
      distance(e,r.x-s*r.ny*r.width,r.y+s*r.nx*r.width)<.001);
    for(const item of parts.values()){
      const {i,patch,start}=item,c=map.cells[i];
      if(!patch.volume||item.sea===1)continue;
      // A patch keeps its nodes until the resolution changes. Cache
      // only geometry. Re-evaluate access and water levels every frame.
      let distances=floorDistances.get(patch);
      if(!distances)floorDistances.set(patch,distances=new Map());
      const neighbours=new Map();
      function include(e,from){
        const id=other(e,from);
        if(id===i)return;
        if(!neighbours.has(id)){
          const h=fill(id),adjacent=parts.get(id)?.patch;
          if(h>=.025&&!adjacent)return;
          neighbours.set(id,{segments:[],adjacent,admitted:admission(id),sea:parts.get(id)?.sea??0});
        }
        const {segments}=neighbours.get(id);
        if(!distances.has(e)){
          const row=new Float64Array(patch.nodes.length);
          for(let j=0;j<row.length;j++){
            const v=patch.nodes[j];
            row[j]=distance(e,v.x,v.y);
          }
          distances.set(e,row);
        }
        const row=distances.get(e);
        if(!segments.includes(row))segments.push(row);
      }
      for(const e of c.edges){
        if(!floor(e))continue;
        include(e,i);
        const j=other(e,i);
        if(!parts.get(j)?.patch.volume)continue;
        for(const r of map.cells[j].edges){
          if(r!==e&&floor(r)&&linked(e,r))include(r,j);
        }
      }
      if(!neighbours.size)continue;

      const own=admission(i);
      const cuts=[...neighbours.values()];
      // The segment set repeats for every frame of a slowly advancing
      // front. Fold corner contacts into one distance column per peer.
      for(const cut of cuts){
        const rows=cut.segments;
        cut.row=rows[0];
        if(rows.length<2)continue;
        let packed=distances.get(cut.row);
        if(!packed||packed.rows.length!==rows.length||!packed.rows.every((r,k)=>rows[k]===r)){
          const values=rows[0].slice();
          for(let k=1;k<rows.length;k++)for(let j=0;j<values.length;j++)values[j]=Math.min(values[j],rows[k][j]);
          packed={values,rows};distances.set(cut.row,packed);
        }
        cut.row=packed.values;
      }
      // Only a narrow border can see a neighbouring head. Compile the
      // support once per set of cuts (including corner connections).
      // Keep the original iteration order and recompute all wet weights.
      let border=patch.border;
      if(!border||border.rows.length!==cuts.length||cuts.some((c,i)=>c.row!==border.rows[i])){
        const rows=cuts.map(c=>c.row),offsets=new Uint32Array(patch.nodes.length+1);
        const ids=[],nodes=[];
        for(let j=0;j<patch.nodes.length;j++){
          for(let i=0;i<rows.length;i++)if(rows[i][j]<1.6)ids.push(i);
          offsets[j+1]=ids.length;
          if(offsets[j]!==ids.length)nodes.push(j);
        }
        border=patch.border={rows,offsets,ids,nodes};
      }
      const {offsets,ids,nodes}=border;
      // The ocean handoff is also a shared boundary condition. At a cut
      // use the greatest connected exposure on both sides (including a
      // fully drowned neighbour), then ease back to the local head.
      if(c.weather&&cuts.some(cut=>cut.sea>item.sea)){
        item.exposure=patch.exposure??=new Float32Array(patch.nodes.length);
        item.exposure.fill(item.sea);
      }
      // A newly admitted film also changes the interior of its own
      // patch, even beyond the reach of every neighbouring segment.
      const n=own===1?nodes.length:patch.nodes.length;
      for(let m=0;m<n;m++){
        const j=own===1?nodes[m]:m;
        const v=patch.nodes[j],k=start+j,a=patch.level-v.base;
        let sum=a,total=1,missing=(1-own)**2;
        // Limit how far a high neighbour can lift a shallow toe.
        // Use the same weighted heads on both sides, including at
        // the instant a previously empty section starts receiving.
        let cap=a+.45*smooth(clamp(a/.23,0,1));
        for(let bIndex=offsets[j];bIndex<offsets[j+1];bIndex++){
          const l=ids[bIndex];
          const {row,adjacent,admitted}=cuts[l];
          const d=row[j];
          if(admitted<1){
            const head=Math.max(0,a);
            const scale=.64+.64*Math.min(1,head*2);
            const u=clamp((d-.31*Math.exp(-head*6))/scale,0,1);
            // Round the projecting tip of a wet section too. Two dry
            // sides constrain its radius more than either side alone.
            const deficit=(1-admitted)*(1-smooth(u));
            missing+=deficit*deficit;
          }
          if(!adjacent?.volume||d>=1.18)continue;
          const b=patchHead(adjacent,frame,v.x,v.y)-v.bed;
          const w=smooth(1-d/1.18);
          if(item.exposure&&cuts[l].sea>item.sea)
            item.exposure[j]=Math.max(item.exposure[j],item.sea+w*(cuts[l].sea-item.sea));
          sum+=w*b;total+=w;
          cap=Math.min(cap,b+.45*smooth(clamp(b/.23,0,1))+2*(1-w)/w);
        }
        if(total===1&&!missing)continue;
        const cover=Math.max(0,1-Math.sqrt(missing));
        const mean=sum/total;
        let depth=Math.min(mean,cap);
        depth=Math.min(depth,-.018+(depth+.018)*cover);
        if(flow.getY(k)<0&&depth<=0)continue;
        pos.setZ(k,v.bed+Math.max(0,depth));
        flow.setX(k,Math.max(-.35,depth));
        if(flow.getY(k)<0)flow.setY(k,v.energy);
      }
    }
  }
  // The two meshes can have different subdivisions. Use one linear
  // profile along the flight on every exposed rim, and put the small
  // velocity crest strictly inside. Never join across a wall or dry lip.
  // The upper well stores pressure head while the landing carries
  // a shallow stream. Use its unit discharge to estimate the critical
  // depth of the first spill, fading into the pooled landing depth.
  function isLanding(e){return e.kind==='landing'||e.kind==='winding';}
  function spilling(e,well){
    return isLanding(e)&&frame.discharge(e.i)*(e.a===well?1:-1)>0;
  }
  function spillDepth(e,head){
    const q=frame.discharge(e.i)/e.width;
    return Math.max(head,Math.min(.031,Math.cbrt(q*q/9.81)*.46));
  }
  function joinStairs(){
    const drawn=parts;
    for(const item of parts.values()){
      const {i,patch}=item,c=map.cells[i];
      if(!c.rims||!patch.volume||item.falling)continue;
      const rims=c.rims.filter(e=>{
        const other=drawn.get(e.other)?.patch;
        if(!other?.volume||Math.abs(patch.level-other.level)>.65)return false;
        if(c.edges.some(l=>spilling(l,i)&&(l.a===e.other||l.b===e.other)))return true;
        const floor=map.locate(c.d,e.x,e.y);
        const bed=floor?field.bedAt(floor,e.x,e.y):c.bed;
        return Math.min(field.levelAt(c,e.x,e.y,bed),field.levelAt(map.cells[e.other],e.x,e.y,bed))>bed+.008;
      });
      if(!rims.length)continue;
      const landing=c.edges.find(e=>isLanding(e)&&!e.curb&&rims.some(r=>r.other===(e.a===i?e.b:e.a)&&
        Math.abs((r.x-e.x)*e.nx+(r.y-e.y)*e.ny)<.001));
      const lip=landing??rims[0];
      const pool=drawn.get(landing?(lip.a===i?lip.b:lip.a):lip.other).patch.level;
      const sill=landing?lip.sill-line(frame,lip.x,lip.y,0):0;
      const spill=landing&&spilling(lip,i);
      const front=spill?sill+spillDepth(lip,pool-sill):pool;
      const back=rims.filter(r=>r.nx!==lip.nx||r.ny!==lip.ny);
      const rear=back.length?back.reduce((v,r)=>v+drawn.get(r.other).patch.level*r.width,0)/
        back.reduce((v,r)=>v+r.width,0):front;
      const axis=t=>(t.x-lip.x)*lip.nx+(t.y-lip.y)*lip.ny;
      let length=0;
      for(const t of patch.nodes)if(Math.abs(axis(t))>Math.abs(length))length=axis(t);
      if(!length)continue;
      const {lift}=landing?stairFlow(frame.discharge(lip.i)/lip.width,
        line(frame,lip.x,lip.y,front)-lip.sill,patch.level-front):{lift:0};
      const neighbours=new Set([item,...rims.map(r=>drawn.get(r.other))]);
      for(const near of neighbours){

        const well=near===item;
        const edges=well?rims:rims.filter(r=>r.other===near.i);
        for(let j=0;j<near.patch.nodes.length;j++){
          const t=near.patch.nodes[j];
          const apron=!well&&spill&&(lip.a===near.i||lip.b===near.i);
          if(!well&&!apron&&t.depth<=0)continue;
          let dist=Infinity;
          for(const e of edges){
            const dx=t.x-e.x,dy=t.y-e.y;
            const along=Math.max(0,Math.abs(dx*e.ny-dy*e.nx)-e.width*.5);
            dist=Math.min(dist,Math.hypot(dx*e.nx+dy*e.ny,along));
          }
          if(!well&&dist>=1.05)continue;
          const u=clamp(axis(t)/length,0,1);
          const crest=well?lift*16*u*u*(1-u)*(1-u)*smooth(Math.min(1,dist/.52)):0;
          const z=line(frame,t.x,t.y,front+(rear-front)*u+crest);
          if(!well&&z<t.bed)continue;
          const runout=apron?smooth(clamp(1-dist/.68,0,1)):0;
          const k=near.start+j,w=well?1:smooth(1-dist/1.05)*Math.max(runout,smooth(clamp(t.depth/.008,0,1)));
          const dz=(z-pos.getZ(k))*w;
          pos.setZ(k,pos.getZ(k)+dz);
          // A height correction alone does not entrain air. Confine
          // white water to the moving stream near the actual opening.
          const shear=landing?Math.abs(frame.discharge(lip.i))/lip.width:0;
          const churn=Math.min(.85,shear*3)*smooth(1-Math.min(1,dist/.78));
          const wet=flow.getX(k)+dz;
          const depth=apron?wet+Math.max(0,pos.getZ(k)-t.bed-wet)*runout:wet;
          flow.setXY(k,depth,Math.max(flow.getY(k),w*churn));
        }
      }
    }
  }
  // An open contact often has different subdivisions on the two
  // floors. Join their actual edge vertices in order, closing the thin
  // exposed cross-section at a T junction without spanning a wall.
  const seams=new WeakMap();
  function match(left,right,e){
    const row=patch=>{
      const points=[];
      for(const [j,t] of patch.nodes.entries()){
        const x=t.x-e.x,y=t.y-e.y;
        if(Math.abs(x*e.nx+y*e.ny)<1e-5)points.push({j,u:e.nx*y-e.ny*x});
      }
      return points.sort((a,b)=>a.u-b.u);
    };
    const a=row(left),b=row(right),pieces=[];
    let i=1,j=1;
    while(i<a.length&&j<b.length){
      const l=Math.max(a[i-1].u,b[j-1].u,-e.width/2),r=Math.min(a[i].u,b[j].u,e.width/2);
      if(r-l>1e-5){
        const at=(points,k,u)=>({a:points[k-1].j,b:points[k].j,f:(u-points[k-1].u)/(points[k].u-points[k-1].u)});
        pieces.push({l,r,p:at(a,i,l),q:at(a,i,r),s:at(b,j,r),t:at(b,j,l)});
      }
      if(a[i].u<b[j].u)i++;else j++;
    }
    return pieces;
  }
  function stitch(extras){
    const byId=parts;
    for(const left of parts.values()){
      const c=map.cells[left.i];
      for(const e of c.edges){
        if(e.a!==c.i||!['floor','door','passage','plate','landing','over trunk'].includes(e.kind))continue;
        const right=byId.get(e.b);
        if(!right||left.falling||right.falling||!left.patch.volume||!right.patch.volume||e.gate&&clearFraction(e.gate,frame.time)<.99||
          leaves&&leaves.fraction(e)===0)continue;
        let seam=seams.get(e);
        if(!seam||seam.a!==left.patch.pitch||seam.b!==right.patch.pitch){
          seam={a:left.patch.pitch,b:right.patch.pitch,pieces:match(left.patch,right.patch,e)};
          seams.set(e,seam);
        }
        const a=left.start,b=right.start;
        const first=used;
        for(const {l,r,p,q,s,t} of seam.pieces){
          const z=(k,v)=>pos.getZ(k+v.a)*(1-v.f)+pos.getZ(k+v.b)*v.f;
          const h=(k,v)=>flow.getX(k+v.a)*(1-v.f)+flow.getX(k+v.b)*v.f;
          const zl=z(a,p),zr=z(a,q),ur=z(b,s),ul=z(b,t);
          const gap=Math.max(Math.abs(zl-ul),Math.abs(zr-ur));
          if(gap<.000005||gap>.65||Math.min(zl,zr,ur,ul)<=e.sill)continue;
          const dl=h(a,p),dr=h(a,q),du=h(b,s),dv=h(b,t);
          if(Math.min(dl,dr,du,dv)<.003)continue;
          reserve(count+4);
          const put=(u,height,depth)=>vertex(e.x-e.ny*u,e.y+e.nx*u,height,depth,0,0,Math.min(.8,gap*3));
          put(l,zl,dl);put(r,zr,dr);put(r,ur,du);put(l,ul,dv);
          quad(count-4,count-3,count-2,count-1);
        }
        if(used>first)extras.push({first,end:used,i:left.i,peer:right.i});
      }
    }
  }
  // A change of lens, deck or viewpoint never changes the set of
  // neighbours used in a join. Only the hydraulic state or the actual
  // opening of a door invalidates this solution.
  function resolve(){
    const p=field.pose;
    if(result&&frame===p&&revision===leaves?.revision)return result;
    revision=leaves?.revision;frame=p;
    count=used=0;parts=new Map();jets=[];impacts=[];
    const full=new Set(),ocean=new Set();
    for(const i of run.active){
      const c=map.cells[i],vol=p.load(i);
      // Compression starts before an open stair has water above it.
      // Keep the lower free surface until the upper aperture is covered.
      const exposed=vol>=c.cap*.975&&c.edges.some(e=>e.vertical&&!e.lid&&e.a===i&&
        p.load(e.b)<.16*map.cells[e.b].area);
      if(vol>=c.cap*.975&&!exposed&&!c.weather){
        full.add(i);continue;
      }
      if(limited&&!visible.has(i))continue;
      // On a fully drowned open deck the only surface is the ocean.
      // Keep the two adjacent rings used by shoreline stencils.
      if(limited&&seaBlend(p,c)===1&&c.edges.every(e=>{
        if(e.a<0||e.vertical)return true;
        const peer=map.cells[i===e.a?e.b:e.a];
        return seaBlend(p,peer)===1&&peer.edges.every(l=>l.kind!=='floor'||
          seaBlend(p,map.cells[l.a===peer.i?l.b:l.a])===1);
      })){
        ocean.add(i);continue;
      }
      const patch=field.state(i,true);
      if(!patch)continue;
      const {nodes,indices}=patch;
      const start=count;
      reserve(start+nodes.length);
      for(const t of nodes){
        const h=t.depth;
        if(h<.001&&t.damp&&!c.faces[0].hole){
          vertex(t.x,t.y,t.bed+.002,.002,0,0,-t.damp);continue;
        }
        // Retain the signed head at dry vertices. A zero at every dry
        // node makes the first wet sliver fill an entire triangle.
        const depth=!h&&patch.volume?Math.max(-.35,patch.level-t.base):h;
        vertex(t.x,t.y,t.z,depth,t.ux,t.uy,t.energy);
      }
      for(let j=0;j<indices.length;j++)index.array[used++]=start+indices[j];
      const falling=!!c.rims&&c.edges.some(e=>e.vertical&&e.b===i&&e.kind==='stairs'&&
        p.discharge(e.i)<-.00003&&p.load(e.a)/map.cells[e.a].area+map.cells[e.a].bed<e.sill-.06);
      parts.set(i,{i,patch,start,sea:seaBlend(p,c),falling,first:used-indices.length,end:used});
    }
    // Across open floor cuts use signed head, including dry nodes.
    // Otherwise a low side fills up to a straight cell boundary,
    // then the entire next rectangle appears at once.
    joinFloors(parts);
    // Blend only through an actual open edge. Evaluate both sides
    // at the same point, including a T-junction in the floor mesh.
    for(const {i,patch,start} of parts.values()){
      for(const e of map.cells[i].edges){
        if(!['passage','landing','door','plate','over trunk'].includes(e.kind))continue;
        const other=map.cells[e.a===i?e.b:e.a];
        if(parts.get(i).falling||parts.get(other?.i)?.falling)continue;
        if(!other||e.gate&&clearFraction(e.gate,p.time)<.99)continue;
        if(!p.load(other.i))continue;
        // A spilling stair already joins both surfaces in joinStairs.
        // A second pressure average here produces a transient ridge.
        if(e.kind==='landing'&&spilling(e,map.cells[i].rims?i:other.i)&&
           (map.cells[i].rims||other.rims))continue;
        const rapid=['landing','door','passage'].includes(e.kind);
        const open=leaves?.fraction(e)??1;
        if(!open)continue;
        // Both sides must meet even with the leaf only partway open.
        // Scale the runout and aeration, preserving the shared lip.
        const peer=field.state(other.i);
        if(!peer?.volume)continue;
        const spread=rapid?.24+.71*open:.48;
        for(let j=0;j<patch.nodes.length;j++){
          const v=patch.nodes[j],dx=v.x-e.x,dy=v.y-e.y;
          const along=Math.abs(dx*e.ny-dy*e.nx),across=Math.abs(dx*e.nx+dy*e.ny);
          const beyond=Math.max(0,along-e.width*.5);
          if(across>spread||beyond>.0001)continue;
          if(v.depth<.001)continue;
          const level=patchHead(peer,frame,v.x,v.y);
          if(level<=v.bed)continue;
          if(level<=e.sill||v.z<=e.sill||Math.abs(level-v.z)>(rapid?.65:.24))continue;
          const weight=smooth(1-across/spread);
          const dz=(level-v.z)*.5*weight;
          const k=start+j;
          pos.setZ(k,v.z+dz);flow.setX(k,v.depth+dz);
          if(rapid){
            const surge=Math.sqrt(2*9.81*Math.abs(level-v.z))*weight*open;
            flow.setY(k,Math.max(flow.getY(k),Math.min(1.45,surge*.62)));
          }
        }
      }
    }
    joinStairs();
    for(const item of parts.values()){
      const c=map.cells[item.i];
      if(!c.weather)continue;
      stanchions(item.patch,item.start);
      if(item.sea||item.exposure)for(const [j,t] of item.patch.nodes.entries()){
        const w=item.exposure?.[j]??item.sea;
        const k=item.start+j;
        const h=flow.getX(k)*(1-w)+(line(p,t.x,t.y)-t.bed)*w;
        pos.setZ(k,t.bed+Math.max(0,h));flow.setX(k,h);
      }
    }
    // Use the water above the removable plates for absorption and
    // shoreline fade. The hydraulic volume below them still fills.
    if(plates.length)for(const {i,patch,start} of parts.values()){
      if(map.cells[i].d!=='tankTop')continue;
      let floor=plateDepth.get(patch);
      if(!floor){
        floor=patch.nodes.map(t=>plates.find(p=>inside([t.x,t.y],p.ring))?.z??t.bed);
        plateDepth.set(patch,floor);
      }
      floor.forEach((z,j)=>{
        if(z>patch.nodes[j].bed)flow.setX(start+j,pos.getZ(start+j)-z);
      });
    }
    // The first centimetres in an open stair are already on top of
    // a flooded storey. Use the connected column for absorption, after
    // all joins have been calculated with the true local hydraulic depth.
    for(const {i,patch,start} of parts.values()){
      const c=map.cells[i];
      if(!c.faces.some(f=>f.hole))continue;
      let column=0,below=-Infinity;
      for(const e of c.edges){
        if(!e.vertical||e.lid||e.b!==i||e.a<0)continue;
        const lower=map.cells[e.a],depth=p.load(e.a)/lower.area;
        const cover=smooth(clamp((lower.bed+depth-e.sill+.33)/.21,0,1));
        column=Math.max(column,depth*cover);
        if(cover>.99){
          const level=field.state(e.a)?.level;
          if(level!=null)below=Number.isFinite(below)?Math.min(below,level):level;
        }
      }
      if(!column)continue;
      const lip=c.rims&&Number.isFinite(below)&&c.edges.find(e=>isLanding(e)&&!e.curb);
      if(lip){
        // The aperture contains water all the way to the storey below.
        // A newly active cell has a partly dry, artificial floor across
        // this hole. Bridge it with the same gravity plane, rising to
        // the sill before the resolved runout takes over.
        const floor=map.cells[lip.a===i?lip.b:lip.a];
        const sill=lip.sill-line(p,lip.x,lip.y,0);
        const h=Math.max(0,field.levelAt(floor,lip.x,lip.y,lip.sill)-lip.sill);
        const head=spilling(lip,i)?spillDepth(lip,h):h;
        const rise=smooth(clamp(patch.volume/(.022*c.area),0,1));
        const join=smooth(clamp((head-.009)/.026,0,1));
        const plane=below+(Math.max(below,sill+head)-below)*rise;
        for(const [j,t] of patch.nodes.entries()){
          const k=start+j,base=line(p,t.x,t.y,plane);
          const z=base+(pos.getZ(k)-base)*join;
          pos.setZ(k,z);
          flow.setX(k,column+Math.max(0,z-t.bed));
        }
      }else for(let j=0;j<patch.nodes.length;j++){
        const k=start+j,h=flow.getX(k);
        if(h>0)flow.setX(k,h+column*smooth(Math.min(1,h/.007)));
      }
    }
    for(const item of parts.values())if(item.falling){
      // Keep the true hydraulic volume for pressure, but a falling
      // sheet is neither a reflecting surface nor an immersion plane.
      item.end=item.first;
    }
    // On a steep list the high end of a partly filled lower cell can
    // pierce the floor overhead long before the whole cell is full.
    // Keep pressure head in the solver. Only a real cut can show water
    // above the deckhead. Use the local camber rather than a tile mean.
    for(const {patch,start,i} of parts.values()){
      const c=map.cells[i];
      if(c.weather)continue;
      for(let j=0;j<patch.nodes.length;j++){
        const t=patch.nodes[j],k=start+j,z=pos.getZ(k);
        if(z<=t.ceiling)continue;
        if(t.openAbove==null)t.openAbove=c.edges.some(e=>e.vertical&&!e.lid&&e.a===i&&
          map.locate(map.cells[e.b].d,t.x,t.y)?.cell.i===e.b);
        // At an opening the lower column reaches the sill. The upper
        // patch alone represents the free surface above it. Otherwise
        // pressure at the edge of a lower cell can spike through a stair.
        const limit=t.openAbove?t.ceiling+.024:t.ceiling;
        if(z<=limit)continue;
        pos.setZ(k,limit);
        flow.setX(k,flow.getX(k)-(z-limit));
      }
    }
    // The floor stops at the shell at sole height. In the flared ends
    // the water can meet the lining much farther outboard. Continue each
    // wet boundary vertex along its gravity plane, up to the inner skin.
    // Keep the hydraulic areas and the original wall cuts unchanged.
    for(const {patch,start} of parts.values()){
      patch.boundary??=patch.nodes.flatMap((t,j)=>t.shell&&t.bed<hullTop(t.x)?[j]:[]);
      for(const j of patch.boundary){
        const t=patch.nodes[j];
        if(flow.getX(start+j)<.003)continue;
        const k=start+j,z=pos.getZ(k);
        let y=t.y;
        for(let n=0;n<2;n++){
          const h=Math.min(hullTop(t.x)-.02,z+p.sy*(y-t.y));
          y=t.shell*Math.max(Math.abs(t.y),shellBreadth(t.x,h)+.003);
        }
        if(y!==t.y)pos.setXYZ(k,t.x,y,z+p.sy*(y-t.y));
      }
    }
    // The stream and seam geometry is derived last. It must never
    // contribute a second free surface to a depth or immersion query.
    const extras=[];
    stitch(extras);
    for(const {i} of parts.values())for(const e of map.cells[i].edges){
      if(e.a<0&&(e.kind==='rim'||e.kind==='sidelight'))continue;
      if(e.a!==i&&parts.has(e.a))continue;
      const first=used;
      const opening=leaves?.fraction(e)??1;
      const discharge=p.discharge(e.i);
      if((e.kind==='door'&&opening<1||e.kind==='gap')&&Math.abs(discharge)>.00003)
        seep(e,discharge*(e.kind==='gap'?1:1-opening));
      const q=discharge*opening;
      if(Math.abs(q)>=.00003){
        jets.push({e,q});
        if(e.kind!=='floor'&&e.kind!=='bilge'&&e.kind!=='rim')sheet(e,q);
      }
      if(used>first)extras.push({first,end:used,i});
    }
    return result={pose:p,parts,full,ocean,jets,impacts,extras,pos,normal,flow,drift,index,count,used};
  }
  // Pressure in a full compartment can exceed the deckhead. The
  // column ends there unless this point lies inside an actual opening.
  function water(d,x,y,z,ceiling=Infinity){
    let f=field.face(d,x,y,z);
    if(!f)return dry;
    let {pose,full,ocean}=resolve();
    let level=dry;
    while(f){
      const c=f.cell;
      if(!pose.load(c.i)&&!f.hole&&pose.time<run.birth[c.i])break;
      if(limited&&!visible.has(c.i)&&!full.has(c.i)){
        offshore(false);({full,ocean}=resolve());
      }
      if(ocean.has(c.i))return line(pose,x,y);
      let h;
      if(full.has(c.i)){
        // A cell may straddle the outline of the deck above. The
        // uncovered half is open to the Atlantic once fully drowned.
        if(f.weather&&pose.load(c.i)/c.area>1.55)return line(pose,x,y);
        h=f.roof&&!f.shaft&&!f.throat?(f.roof.z(x,y)??f.top)-.024:f.top;
      }else h=sample(c,x,y);
      if(h===dry){
        // Halfway down an open stair, feet and eyes can already be in
        // the pool below while the navigation support is still above.
        if(level===dry&&f.hole?.kind==='stairs'&&z<=f.bed+.24){
          const e=c.edges.find(l=>l.vertical&&l.b===c.i&&!l.lid&&l.kind==='stairs'&&
            map.locate(map.cells[l.a].d,x,y)?.cell.i===l.a);
          if(e)return water(map.cells[e.a].d,x,y,z);
        }
        break;
      }
      level=h;
      // A submerged fitting only needs to know the column up to its
      // crown. Avoid rebuilding invisible decks to measure excess head.
      if(h>=ceiling||pose.load(c.i)<.975*c.cap)break;
      const e=c.edges.find(e=>e.vertical&&!e.lid&&e.a===c.i&&pose.load(e.b)>0&&
        map.locate(map.cells[e.b].d,x,y)?.cell.i===e.b);
      if(!e)break;
      f=map.locate(map.cells[e.b].d,x,y);
    }
    return level;
  }
  function sample(c,x,y){
    const r=resolve(),part=r.parts.get(c.i);
    if(!part)return dry;
    const {first,end,patch}=part,idx=index.array;
    if(end<=first)return dry;
    // Nodes move only across the beam at the shell. Partition by
    // immutable X spans for repeated queries at fireboxes and props.
    if(!patch.columns){
      patch.columns=new Map();
      const ids=patch.indices;
      for(let j=0;j<ids.length;j+=3){
        const a=patch.nodes[ids[j]].x,b=patch.nodes[ids[j+1]].x,c=patch.nodes[ids[j+2]].x;
        const hi=Math.floor(Math.max(a,b,c)*2+.0001);
        for(let col=Math.floor(Math.min(a,b,c)*2-.0001);col<=hi;col++){
          if(!patch.columns.has(col))patch.columns.set(col,[]);
          patch.columns.get(col).push(j);
        }
      }
    }
    for(const offset of patch.columns.get(Math.floor(2*x))??[]){
      const k=first+offset;
      const a=idx[k],b=idx[k+1],d=idx[k+2];
      const ax=pos.getX(a),bx=pos.getX(b),cx=pos.getX(d);
      if(x<Math.min(ax,bx,cx)-.00002||x>Math.max(ax,bx,cx)+.00002)continue;
      const h=triangleLevel(r,a,b,d,x,y);
      if(h!==undefined)return h;
    }
    return dry;
  }
  // Orthographic views remove the decks above the cut. Project the
  // liquid footprint to the sole without moving a simulation vertex.
  // Closed, full cells have no free surface, but do cover the floor.
  function floorPlan(d){
    offshore(false);
    const r=resolve();
    if(r.plan?.d===d)return r.plan;
    const vertices=[],indices=[];
    function add(x,y,bed,h){
      vertices.push(x,y,bed+.012,Math.min(.35,Math.max(.001,h)));
    }
    for(const i of r.full){
      const c=map.cells[i];
      if(c.d!==d)continue;
      for(const f of c.faces){
        const a=vertices.length/4;
        for(const [x,y] of [[f.a,f.lo],[f.b,f.lo1],[f.b,f.hi1],[f.a,f.hi]])
          add(x,y,field.bedAt(f,x,y),c.cap/c.area);
        indices.push(a,a+1,a+2,a,a+2,a+3);
      }
    }
    // Clip linear depth and retained film against the same thresholds
    // the shader uses, retaining the actual sub-cell shoreline.
    function clip(poly,key,limit){
      const out=[];
      let a=poly.at(-1);
      for(const b of poly){
        if((a[key]>=limit)!==(b[key]>=limit)){
          const u=(limit-a[key])/(b[key]-a[key]);
          out.push(a.map((v,k)=>v+u*(b[k]-v)));
        }
        if(b[key]>=limit)out.push(b);
        a=b;
      }
      return out;
    }
    for(const {i,start,patch,falling} of r.parts.values()){
      if(falling||map.cells[i].d!==d)continue;
      const points=patch.nodes.map(({x,y,bed},j)=>[x,y,bed,flow.getX(start+j),flow.getY(start+j)]);
      const idx=patch.indices;
      for(let j=0;j<idx.length;j+=3){
        let poly=[points[idx[j]],points[idx[j+1]],points[idx[j+2]]];
        if(!poly.every(v=>hasWater(v[3],v[4])))poly=clip(clip(poly,3,minWater),4,filmLimit);
        if(poly.length<3)continue;
        const a=vertices.length/4;
        for(const p of poly)add(...p);
        for(let k=2;k<poly.length;k++)indices.push(a,a+k-1,a+k);
      }
    }
    return r.plan={d,vertices,indices};
  }
  return {exterior,offshore,fittings,resolve,sample,water,floorPlan};
}

// Point queries and the ocean contact texture use exactly the same
// barycentric test, including the signed dry side and retained film.
export function triangleLevel({pos,flow},a,b,c,x,y){
  const px=pos.getX(a),py=pos.getY(a);
  const bx=pos.getX(b)-px,by=pos.getY(b)-py;
  const cx=pos.getX(c)-px,cy=pos.getY(c)-py;
  const det=bx*cy-by*cx;
  if(Math.abs(det)<1e-12)return;
  const u=((x-px)*cy-(y-py)*cx)/det;
  const v=((y-py)*bx-(x-px)*by)/det,t=1-u-v;
  if(Math.min(t,u,v)<-1e-5)return;
  const depth=t*flow.getX(a)+u*flow.getX(b)+v*flow.getX(c);
  const energy=t*flow.getY(a)+u*flow.getY(b)+v*flow.getY(c);
  if(!hasWater(depth,energy))return dry;
  return t*pos.getZ(a)+u*pos.getZ(b)+v*pos.getZ(c);
}
