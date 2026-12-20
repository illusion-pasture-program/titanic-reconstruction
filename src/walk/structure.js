import {LayoutConflict} from '../ship/relativeLayout.js';
import {crossingCuts,checkCrossings} from '../ship/crossings.js';
import {levels} from '../ship/envelope.js';
import {upperDivisions} from '../ship/escapeStudy.js';
import {lineAt} from '../ship/bays.js';
import {halfBreadth} from '../ship/hull.js';
import {currentFrame} from '../../alignment/published-electric.mjs';

export const deckThickness=.086;
export function stripAt(model,d,x){
  return model.ship.floors.find(f=>f.d===d)?.strips.find(s=>x>=s.a-1e-5&&x<=s.b+1e-5);
}
export function height(model,d,x,y=0,toward=x){
  // At a vertical step there are two legitimate levels at one X.
  // Resolve a rim or room from the side of the datum that owns it.
  const sample=x+Math.sign(toward-x)*Math.min(.00003,Math.abs(toward-x));
  return stripAt(model,d,sample)?.z(x,y)??currentFrame.level(d==='lowerOrlop'?'lower orlop':d,x);
}
export function pairs(path){
  return path.map((v,i)=>[v,path[(i+1)%path.length]]);
}
export function station(model,d,name){
  const cell=model.net.cells.find(c=>c.d===d&&(c.aft.id===name||c.fore.id===name));
  if(!cell)throw Error('No '+name+' reference on '+d);
  return cell.aft.id===name?cell.aft.x:cell.fore.x;
}

// The end of a transverse partition meets a different breadth at every
// height. Its conservative collision span still reaches the ship's side.
export function panelPoint(panel,j,t){
  const [x,y]=j?panel.b:panel.a;
  const lo=j?panel.z1:panel.z0,hi=j?panel.h1:panel.h0;
  const z=lo+(hi-.062-lo)*t;
  const w=panel.kind==='bulkhead'?Math.min(Math.abs(y),halfBreadth(x,z)):Math.abs(y);
  return [x,Math.sign(y)*w,z];
}

// Produce vertical panels once for drawing, plan and navigation. Above a
// watertight top the station is a reference and no barrier is emitted.
export function boundaries(model){
  const panels=[];
  function panel(kind,id,d,a,b,z0,z1,h0,h1,door){
    if(Math.hypot(b[0]-a[0],b[1]-a[1])<1e-6)return;
    if(door&&Math.min(h0-z0,h1-z1)<door.height+.146)
      throw new LayoutConflict(d+'/'+id,'Z','No room above door');
    const k=door?.height??0;
    panels.push({kind,id,d,a,b,z0:z0+k,z1:z1+k,h0,h1,door});
  }
  for(const wall of model.ship.walls){
    if(model.houses?.[wall.d]?.replacesHouse)continue;
    for(const [a,b] of pairs(wall.ring)){
      const {d,top}=wall;
      panel('house',d+' deckhouse',d,a,b,height(model,d,...a),height(model,d,...b),
        height(model,top,...a),height(model,top,...b));
    }
  }
  // Pair consecutive real floors at each station. Partial lower decks
  // can be entirely absent between transverse walls.
  for(const [i,d] of levels.entries()){
    const list=model.houses?.[d]?.passages??[];
    if(model.houses?.[d])checkCrossings(d,list);
    let used=0;
    for(const ref of (model.workingDivisions??upperDivisions)(d).filter(r=>r.active)){
      const x=ref.x,base=stripAt(model,d,x);
      if(!base)continue;
      const top=levels.slice(i+1).find(t=>stripAt(model,t,x));
      if(!top||levels.indexOf(top)>levels.indexOf(ref.top))continue;
      const low=height(model,d,x),high=height(model,top,x);
      const width=Math.max(halfBreadth(x,low),halfBreadth(x,high));
      const cuts=crossingCuts(ref,width,list,d);
      used+=cuts.length;
      const points=[-width,...(ref.offsets??[]).map(v=>v[0]).filter(y=>Math.abs(y)<width),
        ...cuts.flatMap(t=>[t.a,t.b]),width].sort((a,b)=>a-b).map(y=>[lineAt(ref,y),y]);
      for(const [j,a] of points.slice(0,-1).entries()){
        const b=points[j+1];
        const door=cuts.find(t=>a[1]>=t.a&&b[1]<=t.b);
        const l=height(model,d,...a),r=height(model,d,...b),sill=door?.base;
        if(sill>Math.max(l,r)+.02)panel('sill','Sill '+ref.id,d,a,b,l,r,sill+.062,sill+.062);
        panel('bulkhead','Bulkhead '+ref.id,d,a,b,sill??l,sill??r,
          height(model,top,...a),height(model,top,...b),door);
      }
    }
    if(used!==list.length)throw new LayoutConflict(d+'/passages','X','Door on missing bulkhead');
  }
  const tank=model.houses?.tankTop;
  if(tank)for(const door of tank.doors.filter(t=>t.remote)){
    const {x,y,width,ref,base}=door,t=tank.throats.find(r=>r.ref===ref);
    const w=t?(t.hi-t.lo)/2:tank.fire.q.h,top=t?.top??tank.fire.roof;
    const offset=[-w,-width/2,width/2,w];
    for(let i=0;i<3;i++)panel('end','Doorway '+ref,'tankTop',[x,y+offset[i]],[x,y+offset[i+1]],base,base,top+.062,top+.062,i===1?door:null);
  }
  return panels;
}

export function registerStructure(model,nav,panels){
  for(const {a,b,z0,z1,h0,h1,id} of panels)
    nav.barrier(a,b,Math.min(z0,z1),Math.max(h0,h1),id,.035,[[z0,z1],[h0,h1]]);
  for(const s of model.ship.spans){
    if(s.kind==='cargo')continue; // open hatch. The floor already stops here.
    for(const face of s.walls){
      const z=face.map(p=>p[2]),lo=Math.min(...z),hi=Math.max(...z);
      if(hi-lo<.3)continue;
      nav.panel(face,s.name);
    }
  }
}

// Work outwards from the deckhouse on either side, including the full
// width of the beam when testing its overlap with a deck cut.
export function beamSpans(holes,x,side,start,end,width){
  const cuts=holes.filter(h=>h.a<x+width/2&&h.b>x-width/2)
    .map(h=>side>0?[h.lo,h.hi]:[-h.hi,-h.lo]).sort((a,b)=>a[0]-b[0]);
  const spans=[];
  for(const [lo,hi] of cuts){
    if(lo>=end)break;
    if(lo>start)spans.push([start,lo]);
    start=Math.max(start,hi);
  }
  if(start<end)spans.push([start,end]);
  return spans;
}
