import {attitude} from './flotation.js';
import {driftField} from './loose.js';
import {ventCloud} from './ventCloud.js';
import {SHIP} from '../ship/shipDef.js';
import {atmosphere} from '../ship/ventilation.js';
import {X_BOW,X_STERN} from '../ship/hull.js';
import {platingTop} from '../ship/platingTop.js';
import {shellBreadth} from '../ship/sidelights.js';
import {hasWater} from './waterEdge.js';
import {triangleLevel} from './waterFrame.js';
import * as T from 'three';
import {line} from '../ship/floodHydro.js';
import {clearFraction} from '../ship/floodDoors.js';
import {atTime} from '../ship/hydraulicRun.js';
import {floodSurface} from './floodSurface.js';
import {floodLeaves} from './floodLeaves.js';
import {floodField} from './floodField.js';
import {watertight} from './watertight.js';
import {flowSound} from './flowSound.js';
import {entryDoor,floodGrid} from './floodGrid.js';
import {LayoutConflict} from '../ship/relativeLayout.js';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const dry=-60;

// Projection only. The attribute buffers are the field itself. Each
// view gets a draw list, never a second set of surface elevations.
export function waterMesh(view,map,run,sim,field,plates=[],leaves){
  const geometry=new T.BufferGeometry();
  field.fittings(plates,view.shell?.rails.flatMap(group=>group.userData.waterPosts??[])??[]);
  let solution,mode,cut,lastStamp;
  function projectPlan({vertices,indices}){
    const n=vertices.length/4;
    if(!geometry.userData.plan||geometry.attributes.position.count<n){
      geometry.dispose();
      const capacity=Math.max(32768,n*2);
      for(const [key,size] of [['position',3],['normal',3],['flow',2],['drift',2]]){
        geometry.setAttribute(key,new T.BufferAttribute(new Float32Array(capacity*size),size));
      }
      geometry.setIndex(new T.BufferAttribute(new Uint32Array(capacity*3),1));
      geometry.userData.plan=true;
    }
    const {position,flow,normal}=geometry.attributes;
    for(let j=0;j<n;j++){
      position.setXYZ(j,vertices[j*4],vertices[j*4+1],vertices[j*4+2]);
      flow.setXY(j,vertices[j*4+3],0);
      normal.setXYZ(j,0,0,1);
    }
    geometry.index.array.set(indices);
    for(const a of [position,flow,normal,geometry.index])a.needsUpdate=true;
    geometry.setDrawRange(0,indices.length);
    geometry.boundingSphere=null;
  }
  function update(){
    if(sim.pose!==field.pose)field.seek(sim.pose);
    const next=field.resolve(),{mode:m,cut:d}=view.state,eye=view.camera.position;
    const stamp=m==='walk'?[Math.round(eye.x/5),Math.round(eye.y/3),Math.round(eye.z/4)].join('/'):'';
    if(next===solution&&cut===d&&mode===m&&stamp===lastStamp)return;
    const changed=solution!==next;
    lastStamp=stamp;mode=m;cut=d;solution=next;
    const {pos,normal,flow,drift,index,parts,extras,count}=solution;
    if(mode==='slice'){projectPlan(field.floorPlan(cut));return;}
    if(geometry.attributes.position!==pos){
      geometry.dispose();
      geometry.userData.plan=false;
      geometry.setAttribute('position',pos);geometry.setAttribute('normal',normal);
      geometry.setAttribute('flow',flow);geometry.setAttribute('drift',drift);
      geometry.setIndex(new T.BufferAttribute(new Uint32Array(index.count),1).setUsage(T.DynamicDrawUsage));
    }
    if(changed){
      // The draw list is already culled. Avoid rescanning a grow-only
      // position buffer every frame just to sort the transparent mesh.
      geometry.boundingSphere??=new T.Sphere(new T.Vector3(133,0,14),190);
      for(const a of [pos,normal,flow,drift]){
        a.clearUpdateRanges();
        if(count){a.addUpdateRange(0,count*a.itemSize);a.needsUpdate=true;}
      }
    }
    let used=0;
    const draw=geometry.index;
    function include({first,end}){
      draw.array.set(index.array.subarray(first,end),used);
      used+=end-first;
    }
    function selected(i){
      const c=map.cells[i];
      if(parts.get(i).sea===1)return false;
      if(mode==='outside')return field.exterior.has(i);
      const dx=Math.abs(eye.x-c.x),dz=Math.abs(eye.y-c.bed);
      return field.exterior.has(i)||dx<=68&&dz<=3||dx<=31&&dz<=7||dx<=11&&dz<=15;
    }
    for(const item of parts.values())if(selected(item.i))include(item);
    geometry.userData.poolIndices=used;
    for(const item of extras){
      if(mode==='outside'&&(item.peer==null||!selected(item.peer)))continue;
      if(selected(item.i))include(item);
    }
    geometry.setDrawRange(0,used);
    draw.clearUpdateRanges();
    if(used){draw.addUpdateRange(0,used);draw.needsUpdate=true;}
  }
  function level(camera){
    if(mode==='slice')return dry;
    const {x,y,z}=camera.position;
    const h=field.water(cut,x,-z,y);
    if(h>0)return h;
    // Before water reaches the eye, fit the reflection plane to nearby
    // wet area. Picking the first wet cell centre changes the mirror
    // abruptly as a shallow tongue crosses a subdivision.
    const {pose,pos,flow}=solution;
    let total=0,sum=0;
    function add(px,py,z,w){
      total+=w;sum+=w*(z-line(pose,px,py,0));
    }
    for(const {patch,i,start} of solution.parts.values()){
      if(!patch.volume||solution.parts.get(i).falling)continue;
      const c=map.cells[i];
      if(c.d===cut){
        if(Math.abs(c.x-x)>18)continue;
        for(let j=0;j<patch.nodes.length;j++){
          const k=start+j,depth=flow.getX(k);
          if(!hasWater(depth,flow.getY(k)))continue;
          const px=pos.getX(k),py=pos.getY(k),pz=pos.getZ(k);
          const r2=(px-x)**2+(py+z)**2+(pz-y)**2;
          if(r2>=121)continue;
          const weight=patch.nodes[j].w*Math.min(1,depth/.04)*((1-r2/121)/(1+r2))**2;
          add(px,py,pz,weight);
        }
      }else for(const e of c.edges){
        if(!e.vertical||e.lid||e.a!==i||map.cells[e.b].d!==cut)continue;
        const r2=(e.x-x)**2+(e.y+z)**2+(e.sill-y)**2;
        if(r2>=121)continue;
        const level=field.sample(c,e.x,e.y);
        if(level!==dry)add(e.x,e.y,level,e.width*((1-r2/121)/(1+r2))**2);
      }
    }
    return total?line(pose,x,-z,sum/total):dry;
  }
  function walls(){
    return map.decks.get(cut).lines.filter(t=>t.kind==='wall'||t.kind==='steel'||
      t.kind==='gate'&&clearFraction(t.detail,solution.pose.time)<.99);
  }
  return {geometry,update,level,water:field.water,walls,get blocked(){return leaves?.blocked;},get streams(){return solution.jets;},get impacts(){return solution.impacts;}};
}

// The outboard ocean may be higher than the flood behind a bulwark.
// Rasterise the exposed faces in ship coordinates. The red channel is
// the hydraulic datum where the local mesh still owns the surface.
// Zero means open ocean. Negative means protected, still dry.
export function deckContact(map,field){
  const w=2304,h=256,scale=8;
  const data=new Float32Array(w*h);
  const texture=new T.DataTexture(data,w,h,T.RedFormat,T.FloatType);
  // Interpolate the exact shell edge along x, independent of the
  // coarser deck raster. A negative starboard and positive port limit
  // keep the open sea out of enclosed space up to the bulwark.
  const section=new Float32Array(w*4);
  const hull=new T.DataTexture(section,w,1,T.RGBAFormat,T.FloatType);
  const spans=[];
  // The outer waterway can share a promenade with several inboard
  // cells. Protect the full floor, including rooms behind windows and
  // dry cells with no volume. Steel below these decks uses the hull cut.
  for(const f of map.faces)if(['C','B','A','boat'].includes(f.d)){
    for(let i=Math.ceil((f.a+12)*scale-.5);i<(f.b+12)*scale-.5;i++){
      const x=(i+.5)/scale-12,t=(x-f.a)/(f.b-f.a);
      // The solid fascia separates the two surfaces. Cover it up to
      // its outer face so a texel cannot leak through the inside edge.
      const outer=f.s.waterway?.outer;
      const lo=outer&&f.edge<0?-outer:f.lo+(f.lo1-f.lo)*t;
      const hi=outer&&f.edge>0?outer:f.hi+(f.hi1-f.hi)*t;
      const j=Math.ceil((lo+16)*scale-.5),end=Math.ceil((hi+16)*scale-.5);
      if(end<=j)continue;
      spans.push({i,j,end,c:f.cell,weather:f.weather,z:field.bedAt(f,x,(lo+hi)/2),x});
    }
  }
  // Ownership is per texel. A dry part of a wet cell still excludes
  // the Atlantic, and a lower deck cannot paint through an upper one.
  const owner=new Int32Array(w*h);
  spans.sort((a,b)=>a.z-b.z);
  const lowest=spans[0]?.z??Infinity;
  // Group sorted spans in small vertical and longitudinal bins. Most of
  // the deck is well clear of the contact band even at a steep trim.
  const bins=new Map();
  for(const span of spans){
    const key=(span.i>>6)+64*Math.floor(span.z*2);
    let bin=bins.get(key);
    if(!bin){
      const x=((span.i>>6)*64+32)/scale-12;
      bin={x,z:Math.floor(span.z*2)/2,rows:[]};bins.set(key,bin);
    }
    bin.rows.push(span);
  }
  const stations=[];
  for(let i=0;i<w;i++){
    const x=(i+.5)/scale-12;
    if(x<X_STERN||x>X_BOW)continue;
    const top=platingTop(x);
    section[i*4+2]=top;
    stations.push({i,x,limit:top-.02});
  }
  let last,contact=false;
  function update(p){
    if(p!==field.pose)field.seek(p);
    const r=field.resolve();
    if(last===r)return;
    last=r;
    // The first iterate is on the centreline for both sides. Reuse it,
    // and stop only at an exact fixed point (common above the sheer).
    for(const {i,x,limit} of stations){
      const start=Math.min(line(p,x,0),limit);
      const half=Math.max(0,shellBreadth(x,start)-.018);
      for(let side=-1;side<=1;side+=2){
        let y=side*half,z=start;
        for(let n=1;n<3;n++){
          const next=Math.min(line(p,x,y),limit);
          if(next===z)break;
          z=next;
          y=side*Math.max(0,shellBreadth(x,z)-.018);
        }
        section[i*4+(side+1)/2]=y;
      }
    }
    hull.needsUpdate=true;
    const highest=p.d+150*Math.abs(p.sx)+16*Math.abs(p.sy)+.28;
    if(highest<lowest&&!contact)return;
    data.fill(0);owner.fill(-1);
    contact=highest>=lowest;
    const active=new Set();
    const reach=4*Math.abs(p.sx)+17*Math.abs(p.sy);
    for(const bin of bins.values()){
      const head=line(p,bin.x,0)-bin.z;
      if(head+reach< -1.25||head-reach>4)continue;
      for(const {i,j,end,c,z,x,weather} of bin.rows){
        const part=r.parts.get(c.i);
        const a=line(p,x,(j+.5)/scale-16),b=line(p,x,(end-.5)/scale-16);
        // Include the dry vertices of a partially wetted weather
        // patch even when they extend above the wave band.
        const low=weather&&part?-1.25:-.24;
        if(Math.max(a,b)<z+low||Math.min(a,b)>z+3.5)continue;
        const sea=part?.sea===1||weather&&(r.full.has(c.i)||r.ocean.has(c.i));
        const who=sea?-1:c.i,value=sea?0:dry;
        let offset=a-z;
        for(let k=j,id=k*w+i;k<end;k++,id+=w,offset+=p.sy/scale){
          if(offset<=low)continue;
          owner[id]=who;data[id]=value;
        }
        // Enclosed spaces behind a continuous outer skin protect the
        // ocean mask. Their own pools cannot wet the deck above them.
        if(part&&part.sea<1&&(weather||field.exterior.has(c.i)))active.add(part);
      }
    }
    const {pos,index}=r;
    for(const {i,first,end} of active){
      for(let k=first;k<end;k+=3){
        const a=index.array[k],b=index.array[k+1],c=index.array[k+2];
        const ax=pos.getX(a),bx=pos.getX(b),cx=pos.getX(c);
        const ay=pos.getY(a),by=pos.getY(b),cy=pos.getY(c);
        const left=Math.ceil((Math.min(ax,bx,cx)+12)*scale-.5);
        const right=(Math.max(ax,bx,cx)+12)*scale-.5;
        const bottom=Math.ceil((Math.min(ay,by,cy)+16)*scale-.5);
        const top=(Math.max(ay,by,cy)+16)*scale-.5;
        for(let v=bottom;v<=top;v++)for(let u=left;u<=right;u++){
          const id=v*w+u;
          if(owner[id]!==i)continue;
          const x=(u+.5)/scale-12,y=(v+.5)/scale-16;
          const z=triangleLevel(r,a,b,c,x,y);
          if(z>dry)data[id]=z-line(p,x,y,0);
        }
      }
    }
    texture.needsUpdate=true;
  }
  function at(x,y){
    const i=Math.floor((x+12)*scale),j=Math.floor((y+16)*scale);
    if(i<0||i>=w||j<0||j>=h)return 0;
    const value=data[j*w+i];
    return value>0?line(last.pose,x,y,value):value;
  }
  return {texture,hull,update,at,dispose(){texture.dispose();hull.dispose();}};
}

export function shipWater(model,view,map,run,grid,company){
  const leaves=floodLeaves(map),field=floodField(map,run,leaves);
  const contact=deckContact(map,field);
  const sim={seconds:0,jump:0,seek(t,playing=false){
    this.seconds=clamp(t,run.historical?-300:0,run.end);
    if(this.pose?.time!==this.seconds){
      if(!playing)this.jump++;
      this.pose=atTime(run,this.seconds);
      if(this.seconds<0)this.pose.time=this.seconds;
      field.seek(this.pose);
    }
  },reset(){this.seek(0);}};
  sim.reset();
  const mesh=waterMesh(view,map,run,sim,field,model.houses.tankTop.plant.plates,leaves),bulk=floodSurface(view,null,sim,mesh);
  const gates=watertight(view,run.gates,sim),sound=flowSound(map,run,view.camera,leaves);
  const bubbles=ventCloud(view,map,run);
  const failure=map.links.find(e=>e.burst);
  let hatch;
  if(failure){
    hatch=new T.Mesh(new T.BoxGeometry(.061,failure.width+.09,failure.h+.05),view.palette.iron);
    hatch.name='Forward starboard bunker · No. 5 coal door';
    hatch.position.set(failure.x+failure.nx*.043,failure.y,failure.sill+failure.h*.5);
    view.root.add(hatch);
  }
  view.doors.hold(leaves.positions);
  function arrival(r){
    let t=Infinity;
    for(const f of map.decks.get(r.d).faces)if(f.room===r)t=Math.min(t,run.birth[f.cell.i]);
    return t;
  }
  const when=arrival(grid.rooms[0]),mail=Number.isFinite(when)?{arrival:when,grid}:null;
  function cabin(r){
    if(!r||!entryDoor(model,r))return;
    const time=arrival(r);
    if(!Number.isFinite(time))return;
    try{return {grid:floodGrid(model,r.id),arrival:time};}
    catch(error){if(!(error instanceof LayoutConflict))throw error;}
  }
  // The walk samples its feet before scene.render. Resolve the leaves
  // once before that first query. A stand-alone film camera can enter
  // through the render hook without advancing the interactive walk.
  let doorTime,doorPose;
  function approachDoors(camera,time){
    if(time===doorTime&&sim.pose===doorPose)return;
    doorTime=time;doorPose=sim.pose;
    const nearby=view.people?.enabled&&company?company.nearby(sim.seconds,view.state.cut,camera.position):[];
    leaves.update(field,sim.seconds,view.state.cut,camera,time,sim.jump,nearby);
  }
  function offshore(outside,eye,deck){
    field.offshore(outside,eye,deck,view.camera);
  }
  const walkLens=new T.PerspectiveCamera();
  function update(p,playing,time){
    const {mode,cut}=view.state;
    if(mode==='walk'&&view.camera.userData.capturePixels==null){
      // The walk provides the level gaze here. The renderer applies
      // trim/list later. Select the same frustum for both queries or
      // each one invalidates the other's hydraulic surface every frame.
      walkLens.position.copy(view.camera.position);
      walkLens.projectionMatrix.copy(view.camera.projectionMatrix);
      walkLens.fov=view.camera.fov;
      walkLens.aspect=view.camera.aspect;
      walkLens.rotation.order=view.camera.rotation.order;
      walkLens.quaternion.copy(view.camera.quaternion).premultiply(attitude(sim.pose).rotation.invert());
      field.offshore(false,view.camera.position,cut,walkLens);
    }else offshore(mode==='outside',mode==='walk'?view.camera.position:null,cut);
    gates.update();
    if(hatch)hatch.visible=sim.seconds<run.burst[failure.i]&&(view.state.mode==='walk'||view.state.mode==='slice'&&view.state.cut==='tankTop');
    const aboard=view.state.mode==='walk';
    if(aboard&&time!=null)approachDoors(view.camera,time);
    const z=aboard?field.water(p.d,p.x,p.y,p.z):dry;
    const outside=view.state.mode==='outside';
    const under=outside?view.camera.position.y<SHIP.draft:aboard&&z>view.camera.position.y;
    sound.update((aboard||outside)&&playing,under,sim.pose,p,aboard?field.face(p.d,p.x,p.y,p.z)?.cell:null,
      outside,sim.jump,view.state.morningWalk?view.people?.sounds:null);
    bubbles?.update(sim.pose);
    return Math.max(0,z-p.z);
  }
  return {field,sim,mail,cabin,update,sound,permits:gates.permits,surface:{drift:driftField(map,run,field),history:t=>atTime(run,t),airAt(d,x,y,z){return atmosphere(run,sim.pose,field.face(d,x,y,z)?.cell);},
    offshore,wetting:bulk.wetting,contact,geometry:mesh.geometry,water:field.water,get pose(){return sim.pose;},
    // Sample in ship coordinates so a seek or a camera cut preserves the
    // wet band. Exposed paint dries over minutes, not over movie frames.
    seaHistory(){return [0,12,36,75,150,300,600,1200,2400].map(dt=>atTime(run,sim.seconds-dt));},
    approachDoors,
    immersion(camera){
      const {x,y,z}=camera.position;
      return mesh.water(view.state.cut,x,-z,y);
    },
    reflect(camera,renderer,scene,rippleTime){
      if(view.state.mode==='outside'){
        mesh.update();return;
      }
      const up=new T.Vector3(-sim.pose.sx,1,sim.pose.sy).normalize();
      bulk.reflect(camera,renderer,scene,up,rippleTime);
    },
    draw(...args){bulk.draw(...args);},
    dispose(){bubbles?.dispose();contact.dispose();if(hatch){hatch.removeFromParent();hatch.geometry.dispose();}gates.dispose();sound.dispose();bulk.dispose();view.doors.hold(null);}
  }};
}
