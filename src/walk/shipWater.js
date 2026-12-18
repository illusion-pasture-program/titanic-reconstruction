import * as T from 'three';
import {line} from '../ship/floodHydro.js';
import {clearFraction} from '../ship/floodDoors.js';
import {atTime} from '../ship/hydraulicRun.js';
import {floodSurface} from './floodSurface.js';
import {floodField} from './floodField.js';
import {watertight} from './watertight.js';
import {flowSound} from './flowSound.js';
import {entryDoor,floodGrid} from './floodGrid.js';
import {LayoutConflict} from '../ship/relativeLayout.js';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=t=>t*t*(3-2*t);
const dry=-60;

// Only the active triangle range is sent to the GPU. Face boundaries are
// compiled from the same cuts as the pressure solver. Never span a wall
// with an interpolated triangle, even where its two sides are both wet.
export function waterMesh(view,map,run,sim,field){
  const geometry=new T.BufferGeometry();
  let count=0,used=0,lastStamp='',frame,mode,cut,visible=[],jets=[],capacity=0;
  let pos,normal,flow,drift,index;
  function reserve(size){
    if(size<=capacity)return;
    if(capacity)geometry.dispose();
    capacity=Math.max(size,32768,capacity*2);
    function attr(name,n,old){
      const a=new T.BufferAttribute(new Float32Array(capacity*n),n).setUsage(T.DynamicDrawUsage);
      if(old)a.array.set(old.array);
      geometry.setAttribute(name,a);return a;
    }
    pos=attr('position',3,pos);normal=attr('normal',3,normal);flow=attr('flow',2,flow);drift=attr('drift',2,drift);
    const next=new T.BufferAttribute(new Uint32Array(capacity*6),1).setUsage(T.DynamicDrawUsage);
    if(index)next.array.set(index.array);
    geometry.setIndex(index=next);
  }
  reserve(1);
  function vertex(x,y,z,h,u,v,energy){
    pos.setXYZ(count,x,y,z);flow.setXY(count,h,energy);
    normal.setXYZ(count,-frame.sx,-frame.sy,1);
    drift.setXY(count,clamp(u,-2,2),clamp(v,-2,2));count++;
  }
  function quad(a,b,c,d){
    const r=index.array;
    r[used++]=a;r[used++]=b;r[used++]=c;r[used++]=c;r[used++]=d;r[used++]=a;
  }
  function sheet(e,q){
    const {a,b,x,y,sill,gate,nx,ny}=e;
    const sign=q>0?1:-1,src=sign>0?a:b,dest=sign>0?b:a;
    if(dest<0)return;
    const source=src<0?line(frame,x,y):field.levelAt(map.cells[src],x,y,-Infinity);
    const target=field.levelAt(map.cells[dest],x,y,-Infinity);
    const f=gate?clearFraction(gate,frame.time):1;
    if(!f||source<=sill)return;
    const down=Math.max(target,e.vertical?map.cells[dest].bed:sill);
    const breach=e.kind==='breach',rise=e.vertical&&sign>0;
    if(rise)return; // an upwelling animates on the aperture's own mesh
    const z=breach?sill+.14:Math.min(source,sill+e.h*(gate?.vertical?f:1));
    const fall=z-down;
    // A broad open landing forms a rolling crest. Blend it directly
    // into the runout, keeping a falling sheet only for a free drop.
    if(e.kind==='landing'&&target>sill&&fall<.65)return;
    if(fall<.02||!breach&&!e.vertical&&fall<.21&&target>sill)return;
    const width=breach?Math.sqrt(e.width):e.vertical?Math.min(.54,Math.sqrt(e.width)):e.width*(gate&&!gate.vertical?f:1);
    const speed=clamp(Math.abs(q)/(width*Math.max(.022,fall)),.18,4);
    const reach=e.vertical?.025:clamp(.075+speed*Math.sqrt(2*fall/9.81),.075,breach?2:.75);
    const cols=7,rows=8;
    reserve(count+cols*rows);
    for(let j=0;j<rows;j++){
      const t=j/(rows-1);
      for(let k=0;k<cols;k++){
        const s=k/(cols-1)-.5,r=width*s*(1+.19*t*t);
        const taper=1-(2*s)**6;
        const l=sign*reach*t*(1-.34*s*s),h=fall*(1-t*t);
        const lateral=r-(gate&&!gate.vertical?e.width*(1-f)*.5:0);
        const px=x+nx*l-(e.vertical?1:ny)*lateral,py=y+ny*l+nx*lateral;
        const v=clamp(speed+.24*t,0,2.8);
        const id=count;
        vertex(px,py,down+h+.003,Math.min(.35,h*taper),nx*v*sign,ny*v*sign,v*taper*.74);
        if(j&&k)quad(id-cols-1,id-cols,id,id-1);
      }
    }
    // Broken droplets at the toe of the jet. Deterministic on rewind.
    if(speed>.53&&Math.abs(q)>.006){
      const n=Math.min(38,Math.ceil(Math.abs(q)*190));
      reserve(count+n*3);
      for(let i=0;i<n;i++){
        const t=(frame.time*3.7+i*.618)%1,l=reach*(.8+t*.38),w=Math.sin(i*53+e.i)*width*.44;
        const px=x+sign*nx*l-ny*w,py=y+sign*ny*l+nx*w,pz=down+.009+Math.min(fall,.29)*4*t*(1-t);
        const r=.003+.006*(1-t);
        vertex(px-r,py,pz,.05,0,0,2);vertex(px+r,py+r,pz,.05,0,0,2);vertex(px,py,pz+r*2,.05,0,0,2);
        index.array[used++]=count-3;index.array[used++]=count-2;index.array[used++]=count-1;
      }
    }
  }
  function update(){
    const p=sim.pose,{mode:m,cut:d}=view.state,eye=view.camera.position;
    const slice=m==='slice',stamp=slice?d:[Math.round(eye.x/5),Math.round(eye.y/3),Math.round(eye.z/4)].join('/');
    if(p===frame&&cut===d&&m===mode&&stamp===lastStamp)return;
    lastStamp=stamp;mode=m;cut=d;frame=p;
    count=used=0;visible=[];jets=[];
    for(const i of run.active){
      const c=map.cells[i];
      if(slice?c.d!==d:Math.abs(eye.x-c.x)>68||Math.abs(eye.y-c.bed)>15)continue;
      const vol=p.load(i);
      if(slice?vol<.000001:vol>=c.cap*.975)continue;
      const patch=field.state(i,!slice);
      if(!patch)continue;
      const {nodes,indices}=patch;
      const start=count;
      reserve(start+nodes.length);
      for(const t of nodes){
        const h=t.depth;
        if(!slice&&h<.001&&t.damp&&!c.faces[0].hole){
          vertex(t.x,t.y,t.bed+.002,.002,0,0,-t.damp);continue;
        }
        vertex(t.x,t.y,slice?t.bed+Math.min(.068,h):t.z,slice?Math.min(.35,h):h,t.ux,t.uy,t.energy);
      }
      for(let j=0;j<indices.length;j++)index.array[used++]=start+indices[j];
      visible.push({i,patch,start});
    }
    if(!slice){
      for(const {i} of visible)for(const e of map.cells[i].edges){
        if(e.a!==i&&e.a>=0&&p.load(e.a)<map.cells[e.a].cap*.975&&p.load(e.a)>.000001)continue;
        const q=p.discharge(e.i);
        if(Math.abs(q)<.00003)continue;
        jets.push({e,q});
        if(e.kind!=='floor')sheet(e,q);
      }
      // Blend only through an actual open edge. Evaluate both sides
      // at the same point, including a T-junction in the floor mesh.
      for(const {i,patch,start} of visible){
        for(const e of map.cells[i].edges){
          if(!['floor','passage','landing','door','plate','over trunk'].includes(e.kind))continue;
          const other=map.cells[e.a===i?e.b:e.a];
          if(!other||!p.load(other.i)||e.gate&&clearFraction(e.gate,p.time)<.99)continue;
          for(let j=0;j<patch.nodes.length;j++){
            const v=patch.nodes[j],dx=v.x-e.x,dy=v.y-e.y;
            const along=Math.abs(dx*e.ny-dy*e.nx),across=Math.abs(dx*e.nx+dy*e.ny);
            const spread=e.kind==='landing'?.88:.48;
            if(along>e.width*.5+.0001||across>spread||v.depth<.001)continue;
            const level=field.levelAt(other,v.x,v.y,v.bed);
            if(level<=e.sill||v.z<=e.sill||Math.abs(level-v.z)>(e.kind==='landing'?.65:.24)&&e.kind!=='floor')continue;
            const dz=(level-v.z)*.5*smooth(1-across/spread);
            pos.setZ(start+j,v.z+dz);flow.setX(start+j,v.depth+dz);
          }
        }
      }
    }
    geometry.setDrawRange(0,used);
    for(const a of [pos,normal,flow,drift,index]){
      a.clearUpdateRanges();
      if(used)a.addUpdateRange(0,a===index?used:count*a.itemSize);
      a.needsUpdate=!!used;
    }
  }
  function level(camera){
    if(mode==='slice')return dry;
    const {x,y,z}=camera.position;
    const h=field.water(cut,x,-z,y);
    if(h>0)return h;
    // Reflections for the first water arriving in sight before it
    // reaches the viewer's shoes.
    let best=11,v=dry;
    for(const {patch,i} of visible){
      const c=map.cells[i],dist=Math.hypot(c.x-x,c.y+z,c.bed-y);
      if(dist<best&&c.d===cut){best=dist;v=line(frame,x,-z,patch.level);}
    }
    return v;
  }
  return {geometry,update,level,get streams(){return jets;}};
}

export function shipWater(model,view,map,run,grid){
  const field=floodField(map,run);
  const sim={seconds:0,seek(t){
    this.seconds=clamp(t,0,run.end);
    if(this.pose?.time!==this.seconds){this.pose=atTime(run,this.seconds);field.seek(this.pose);}
  },reset(){this.seek(0);}};
  sim.reset();
  const mesh=waterMesh(view,map,run,sim,field),bulk=floodSurface(view,null,sim,mesh);
  const gates=watertight(view,run.gates,sim),sound=flowSound(map,run,view.camera);
  const failure=map.links.find(e=>e.burst);
  let hatch;
  if(failure){
    hatch=new T.Mesh(new T.BoxGeometry(.061,failure.width+.09,failure.h+.05),view.palette.iron);
    hatch.name='Forward starboard bunker · No. 5 coal door';
    hatch.position.set(failure.x+failure.nx*.043,failure.y,failure.sill+failure.h*.5);
    view.root.add(hatch);
  }
  view.doors.hold(map.held);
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
  // Where the eye crosses the surface, some rays start underwater
  // beyond the near plane. Mask just those pixels, including roll and
  // pitch, so clipping cannot expose an apparently dry floor.
  function immersion(z){
    const cam=view.camera,body=document.body;
    const dy=cam.position.y-z;
    let extent=dy<0?110:-10,angle=0;
    if(Math.abs(dy)<cam.near*3){
      cam.updateMatrixWorld();
      const m=cam.matrixWorld.elements,proj=cam.projectionMatrix.elements;
      const dot=k=>cam.near*(m[k+1]-sim.pose.sx*m[k]+sim.pose.sy*m[k+2]);
      const a=dot(0)/proj[0],b=dot(4)/proj[5];
      angle=Math.atan2(a/cam.aspect,b);
      extent=50-50*(dy-dot(8))/Math.max(.0001,Math.abs(a)+Math.abs(b));
    }
    body.classList.toggle('submerged',extent>-4);
    if(extent>-4){
      body.style.setProperty('--water-angle',angle.toFixed(4)+'rad');
      body.style.setProperty('--water-dip',Math.min(110,extent).toFixed(2)+'%');
    }
  }
  function update(p,playing){
    gates.update();
    if(hatch)hatch.visible=sim.seconds<run.burst[failure.i]&&(view.state.mode==='walk'||view.state.mode==='slice'&&view.state.cut==='tankTop');
    const aboard=view.state.mode==='walk';
    const z=aboard?field.water(p.d,p.x,p.y,p.z):dry;
    const under=aboard&&z>view.camera.position.y;
    immersion(z);
    sound.update(aboard&&playing,under,sim.pose,p,field.face(p.d,p.x,p.y,p.z)?.cell);
    return Math.max(0,z-p.z);
  }
  return {field,sim,mail,cabin,update,sound,permits:gates.permits,surface:{get pose(){return sim.pose;},
    reflect(camera,renderer,scene,rippleTime){
      const up=new T.Vector3(-sim.pose.sx,1,sim.pose.sy).normalize();
      bulk.reflect(camera,renderer,scene,up,rippleTime);
    },
    draw(...args){bulk.draw(...args);},
    dispose(){if(hatch){hatch.removeFromParent();hatch.geometry.dispose();}gates.dispose();sound.dispose();bulk.dispose();view.doors.hold(null);document.body.classList.remove('submerged');document.body.style.removeProperty('--water-angle');document.body.style.removeProperty('--water-dip');}
  }};
}
