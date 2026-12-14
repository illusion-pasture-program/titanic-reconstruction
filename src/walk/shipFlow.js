import * as T from 'three';
import {bayAt,freeSurfaceHeads,line,sample,waterAt} from '../ship/floodHydro.js';
import {halfBreadth,hullTop} from '../ship/hull.js';
import {clearFraction,wallStation} from '../ship/floodDoors.js';
import {watertight} from './watertight.js';
import {floodFlow} from './floodFlow.js';
import {entryDoor,floodGrid} from './floodGrid.js';
import {roomAt} from './assembly.js';
import {LayoutConflict} from '../ship/relativeLayout.js';
import {height,stripAt} from './structure.js';
import {floodSurface} from './floodSurface.js';

// A room redistributes part of the water already counted in the bay.
// It is a local refinement, never another source of ship mass.
export function roomFlow(hull,run,grid){
  const {hole,sill,dt,control}=grid;
  const x=hole?hole.b:control.cx,y=hole?(hole.lo+hole.hi)/2:control.cy;
  const at=f=>waterAt(hull,f,x,y,sill);
  // On a trimmed or heeled ship the low corner of a doorway can start
  // spilling well before its centre. Use exactly the solver's edge heads.
  const inlet=grid.edges.filter(e=>!e.a);
  const arrival=run.frames.find(f=>{
    const h=at(f);
    return inlet.some(e=>{
      const c=grid.cells[e.b];
      return h+f.sx*(c.x-x)+f.sy*(c.y-y)>e.gate.sill;
    });
  })?.time;
  if(!arrival)return null;
  const start=Math.max(0,arrival-2*run.dt);
  const end=Math.min(run.end,start+(hole?240:120),run.frames.find(f=>at(f)>sill+1.26)?.time??run.end);
  let last,f;
  function current(t){
    if(t!==last){last=t;f=sample(run,start+t);}
    return f;
  }
  const flow=floodFlow({...grid,head:t=>at(current(t))},t=>{
    const p=current(t);return {x,y,sx:p.sx,sy:p.sy};
  });
  flow.upstream=(u,v)=>{
    const p=current(flow.seconds);
    return flow.source+p.sx*(u-x)+p.sy*(v-y);
  };
  return {arrival,start,end,flow,grid,seek(seconds){
    const target=Math.max(0,Math.min(end,seconds)-start);
    if(flow.seconds>target+1e-7)flow.reset();
    while(flow.seconds+dt<=target+1e-7)flow.step();
  }};
}

// Reconstruct a continuous free surface above a drowned bulkhead. The
// solver stores a mean head per half-bay. Those heads still apply below
// the crest, and on either side of a barrier not yet overtopped.
const surfaces=new WeakMap();
function displayHeads(hull,p,refresh=false){
  let cache=surfaces.get(hull);
  if(refresh||cache?.pose!==p){
    cache={pose:p,levels:freeSurfaceHeads(hull,p)};
    surfaces.set(hull,cache);
  }
  return cache.levels;
}
export function surfaceLevel(hull,p,i,j,x,y){
  return line(p,x,y,displayHeads(hull,p)[2*i+j]);
}

function freeSurfaceAt(hull,p,x,y,z){
  const head=waterAt(hull,p,x,y,z);
  if(head<0)return head;
  return surfaceLevel(hull,p,bayAt(hull,x,z,y),y>0?1:0,x,y);
}

// Half-bay surfaces end on the shell at their actual heeled waterline.
// Deck camber and sheer determine the depth used for optical absorption.
export function baySurface(model,view,hull,sim,gates=[]){
  const geometry=new T.BufferGeometry(),tri=[],nodes=[];
  for(const b of hull.bays)for(let j=0;j<2;j++){
    const n=Math.ceil((b.x1-b.x0)/.85),side=j?1:-1;
    const limits=[0,5,10,15];
    const aft=hull.walls[b.i-1],fore=hull.walls[b.i];
    for(const w of [aft,fore]){
      if(w?.throat&&!j)limits.push(-w.throat.hi,-w.throat.lo);
      for(const s of w?.shoulders??[])limits.push(Math.abs(s.a[1]),Math.abs(s.b[1]));
    }
    const shaft=hull.layout?.shaft.filter(s=>s.a<b.x1&&s.b>b.x0)??[];
    for(const s of shaft)limits.push(s.w);
    const cuts=[...new Set(limits)].sort((a,b)=>a-b);
    // Duplicate vertices on the two sides of each longitudinal wall.
    // A single row would make a diagonal wedge through the bunker.
    for(let r=1;r<cuts.length;r++){
      const band=side*(cuts[r-1]+cuts[r])/2;
      const blocked=shaft.filter(s=>Math.abs(band)<s.w);
      for(let i=0;i<=n;i++){
        const k=nodes.length;
        for(const v of [cuts[r-1],cuts[r]])nodes.push({b,j,u:i/n,v:side*v,band,blocked,aft,fore});
        if(i)tri.push(k-2,k,k+1,k+1,k-1,k-2);
      }
    }
  }
  // While a plate is moving, carry the free sheet through the clear
  // portion of its opening. The solver already accounts for this water.
  const rows=13,cols=11;
  const jets=gates.filter(g=>!g.trunk).map((gate,i)=>{
    const start=nodes.length+i*rows*cols;
    for(let r=0;r<rows-1;r++)for(let s=0;s<cols-1;s++){
      const k=start+r*cols+s;
      tri.push(k,k+1,k+cols,k+cols,k+1,k+cols+1);
    }
    return {gate,start};
  });
  geometry.setIndex(tri);
  function attr(name,n){
    const a=new T.BufferAttribute(new Float32Array((nodes.length+jets.length*rows*cols)*n),n);
    geometry.setAttribute(name,a);return a;
  }
  const pos=attr('position',3),flow=attr('flow',2);
  const drift=attr('drift',2);
  let prev,deck,mode;
  function update(){
    const p=sim.pose,d=view.state.cut;
    if(prev===p&&deck===d&&mode===view.state.mode)return;
    prev=p;deck=d;mode=view.state.mode;
    const slice=mode==='slice',heads=displayHeads(hull,p,true);
    for(let i=0;i<nodes.length;i++){
      const {b,j,u,v,band,blocked,aft,fore}=nodes[i],h=heads[b.i*2+j];
      const at=x=>slice?height(model,d,x,v):line(p,x,v,h);
      const edge=(x,w)=>w?wallStation(w,v,at(x),band):x;
      let a=edge(b.x0,aft),c=edge(b.x1,fore);
      for(const s of blocked)if(at(s.a)<s.top){
        if(s.a<=a)a=Math.min(c,s.b);
        else c=Math.min(c,s.a);
      }
      const x=a+(c-a)*u;
      const width=slice?stripAt(model,d,x)?.width(x)??0:halfBreadth(x,line(p,x,v,h));
      const y=Math.max(-width,Math.min(width,v)),z=line(p,x,y,h),floor=height(model,d,x,y,(a+c)*.5);
      const depth=floor==null?0:Math.max(0,z-floor);
      // A section removes every higher deck. Show wet floor coverage
      // there, otherwise a surface many decks up hides the entire plan.
      pos.setXYZ(i,x,y,slice?(floor??0)+Math.min(.06,depth):z);
      flow.setXY(i,slice?Math.min(.36,depth):z>hullTop(x)||h===-60?0:Math.max(.03,depth),.04);
    }
    for(const {gate:g,start} of jets){
      const a=line(p,g.x,g.y,p.levels[g.index]),b=line(p,g.x,g.y,p.levels[g.index+2]);
      const f=clearFraction(g,sim.seconds),head=Math.max(a,b)-g.sill;
      const depth=Math.min(head,g.height*(g.vertical?f:1));
      const down=Math.max(0,Math.min(a,b)-g.sill),drop=depth-down;
      if(slice||!f||drop<.003){
        for(let k=start;k<start+rows*cols;k++)flow.setXY(k,0,0);
        continue;
      }
      const sign=a>b?1:-1,speed=Math.sqrt(2*9.81*drop);
      const reach=Math.min(1.4,.10+speed*Math.sqrt(2*drop/9.81));
      for(let i=0;i<rows;i++){
        const t=i/(rows-1);
        for(let j=0;j<cols;j++){
          const k=start+i*cols+j,u=j/(cols-1),s=2*u-1;
          const edge=1-s**6,fade=(1-t**5)*edge;
          const x=g.x+sign*reach*t*(1-.32*s*s+.055*Math.sin(j*3+sim.seconds*7));
          const y=g.y+g.width*(u*(g.vertical?1:f)-.5)+s*t*t*reach*.45;
          pos.setXYZ(k,x,y,g.sill+down+drop*(1-t*t)*edge+.002);
          flow.setXY(k,(down+drop*(1-t*t))*fade,speed*(.27+t)*fade);
          drift.setXY(k,sign*speed*.5,-s*t*.23);
        }
      }
    }
    pos.needsUpdate=flow.needsUpdate=drift.needsUpdate=true;
    geometry.computeVertexNormals();
  }
  return {geometry,update,level(camera){
    if(mode==='slice')return -60;
    const {x,y,z}=camera.position;
    return freeSurfaceAt(hull,sim.pose,x,-z,y);
  }};
}

export function shipFlow(model,view,hull,run,grid){
  const mail=roomFlow(hull,run,grid);
  const cache=new Map();
  function cabin(r){
    if(!r)return null;
    if(cache.has(r))return cache.get(r);
    let trial=null;
    // Volumetric bay water remains available where a room's openings
    // cannot be represented by one unobstructed threshold.
    if(entryDoor(model,r)){
      try{trial=roomFlow(hull,run,floodGrid(model,r.id));}
      catch(e){if(!(e instanceof LayoutConflict))throw e;}
    }
    if(cache.size>=8)cache.delete(cache.keys().next().value);
    cache.set(r,trial);
    return trial;
  }
  const sim={seconds:0,pose:run.frames[0],seek(t){
    this.seconds=Math.min(run.end,Math.max(0,t));
    if(this.seconds!==this.pose.time)this.pose=sample(run,this.seconds);
  },reset(){this.seek(0);}};
  const bulk=floodSurface(view,null,sim,baySurface(model,view,hull,sim,run.gates));
  const gates=watertight(view,run.gates,sim);
  let local,active,focus,depth=0;
  function update(p){
    gates.update();
    const {pose,seconds}=sim;
    const aboard=view.state.mode==='walk';
    const here=aboard&&roomAt(model,p.d,p.x,p.y);
    const atMail=grid.rooms.includes(here)||(aboard&&p.d===grid.d&&grid.underReturn(p.x,p.y));
    const patch=atMail?mail:here&&cabin(here);
    const inside=patch&&patch.grid.locate(p.x,p.y);
    const dry=inside&&seconds<patch.start;
    const cell=inside&&!dry&&seconds<patch.end&&inside;
    if(focus!==(cell?patch:null)){
      focus=cell?patch:null;
      local?.dispose();local=null;
      view.doors.hold(focus?new Map(focus.grid.doors.map(t=>[t,1])):null);
    }
    if(cell){
      patch.seek(seconds);
      local??=floodSurface(view,patch.grid,patch.flow);
      depth=patch.flow.depth[cell];
    }else depth=dry?0:Math.max(0,freeSurfaceAt(hull,pose,p.x,p.y,p.z)-p.z);
    // A low corner of the floor may lie below the adjacent reservoir
    // while the sill is still dry. Never draw bulk water through that wall.
    active=cell?local:dry&&!patch.grid.mail?null:bulk;
    document.body.classList.toggle('submerged',aboard&&depth>view.camera.position.y-p.z);
    return depth;
  }
  return {sim,mail,cabin,update,permits:gates.permits,surface:{get pose(){return sim.pose;},
    reflect(camera,renderer,scene,rippleTime){
      const up=new T.Vector3(-sim.pose.sx,1,sim.pose.sy).normalize();
      active?.reflect(camera,renderer,scene,up,rippleTime);
    },
    draw(...args){active?.draw(...args);},
    dispose(){gates.dispose();bulk.dispose();local?.dispose();document.body.classList.remove('submerged');}
  }};
}
