import {levels} from './envelope.js';
import {deckZ,halfBreadth,hullTop,keelZ} from './hull.js';
import {LayoutConflict} from './relativeLayout.js';
import {SHIP} from './shipDef.js';
const index=d=>levels.indexOf(d);
const mix=(a,b,t)=>a+(b-a)*t;
const ringPairs=p=>p.map((v,i)=>[v,p[(i+1)%p.length]]);
const inside=(x,a,b)=>Math.min(a,b)<=x&&x<Math.max(a,b);
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;

// A comparison surface records a required clear span. It does not imply
// that an open cargo hatch had a solid wall, door or lining at that level.
export function connections(report,model){
  const spans=report.casings.map(s=>({...s,kind:'machinery'}));
  const floor=(d,u)=>model.floors[index(d)].strips.find(t=>u>=t.a-1e-6&&u<=t.b+1e-6);
  function point(d,[x,y],c){
    // A rim at a step belongs to the side containing the open span.
    const t=floor(d,mix(x,(c.a+c.b)/2,1e-4));
    if(!t)throw new LayoutConflict('Ship / '+c.name+' / '+d,'X','Missing supporting floor');
    return [x,y,t.z(x,y)];
  }
  for(const c of model.cuts){
    if(c.kind==='stairs'||c.name==='Gallery air space'||c.name==='Turbine')continue;
    const i=index(c.deck);
    if(c.kind==='well'&&i<index(c.name==='engine casing'?'D':'C'))continue;
    const next=model.cuts.find(t=>t.name===c.name&&t.deck===levels[i+1]);
    function join(d,other){
      const walls=[];
      let delta=0;
      for(const [j,[p,q]] of ringPairs(c.outline).entries()){
        const a=other.outline[j],b=other.outline[(j+1)%other.outline.length];
        delta=Math.max(delta,Math.hypot(p[0]-a[0],p[1]-a[1]));
        const low=point(d,p,c),high=point(other.deck,a,other);
        if(!(low[2]<high[2]))throw new LayoutConflict('Ship / '+c.name+' / '+d,'Z','Inverted span');
        walls.push([low,point(d,q,c),point(other.deck,b,other),high]);
      }
      if(delta>.005)throw new LayoutConflict('Ship / '+c.name+' / '+d,'XY','Check vertical continuity');
      spans.push({name:c.name,from:d,to:other.deck,kind:c.kind,walls,trunks:[],delta});
    }
    if(next)join(c.deck,next);
    if(c.kind==='lift'&&!model.cuts.some(t=>t.name===c.name&&t.deck===levels[i-1]))join(levels[i-1],c);
  }
  return spans;
}

function covers(p,x,y){
  let hit=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[i],[u,v]=p[j];
    if(inside(y,b,v)&&x<mix(a,u,(y-b)/(v-b)))hit=!hit;
  }
  return hit;
}
// Sample the real tread polygons across their breadth. Test the entire
// next rise, including the intermediate landing and both return flights.
export function stairSurvey(report,model){
  const results=[];
  for(const c of report.climbs){
    const upper=model.floors[index(c.to)],lower=model.floors[index(c.from)];
    const solid=(deck,x,y)=>deck.strips.some(t=>t.a<=x&&x<=t.b&&Math.abs(y)<=t.width(x))&&
      !deck.holes.some(h=>x>=h.a&&x<=h.b&&covers(h.outline,x,y));
    const overhead=report.climbs.filter(o=>o.from===c.to).flatMap(o=>[
      ...o.flights.flatMap(f=>f.treads),...(o.landing?[{polygon:o.landing,z:o.z}]:[])]);
    const result={name:c.name,from:c.from,to:c.to,samples:0,blocked:0,approaches:0,missing:0,min:Infinity};
    for(const f of c.flights){
      const [a,b]=f.start,[u,v]=f.finish,len=Math.hypot(u-a,v-b),dx=(u-a)/len,dy=(v-b)/len;
      const width=p=>2*Math.max(...p.map(([x,y])=>Math.abs((x-a)*dy-(y-b)*dx)));
      for(const [k,x,y,deck,t] of [[-1,a,b,lower,f.treads[0]],[1,u,v,upper,f.treads.at(-1)]]){
        if(k<0?f.lo!==c.bottom:f.hi!==c.top)continue;
        for(const lane of [-.4,-.2,0,.2,.4])for(const dist of [.05,.30,.60]){
          const off=lane*width(t.polygon);
          const X=x+dist*k*dx-off*dy,Y=y+dist*k*dy+off*dx;
          result.approaches++;
          if(!solid(deck,X,Y)){result.missing++;result.loss??=[deck.d,X,Y];}
        }
      }
      for(const t of f.treads){
        const local=t.polygon.map(([x,y])=>[(x-a)*dx+(y-b)*dy,(y-b)*dx-(x-a)*dy]);
        for(const lane of [-.4,-.2,0,.2,.4]){
          const off=lane*width(t.polygon),edges=[];
          for(const [[l,p],[h,q]] of ringPairs(local))if(inside(off,p,q))edges.push(mix(l,h,(off-p)/(q-p)));
          if(edges.length!==2)throw new LayoutConflict('Stairs / '+c.name+' / '+c.from,'Y','Cannot sample tread');
          const X=a+mean(edges)*dx-off*dy,Y=b+mean(edges)*dy+off*dx;
          result.samples++;
          if(solid(upper,X,Y))result.blocked++;
          for(const o of overhead)if(covers(o.polygon,X,Y)&&o.z-t.z<result.min){
            result.min=o.z-t.z;result.at=[X,Y,t.z];
          }
        }
      }
    }
    results.push(result);
  }
  return results;
}

// Intersect actual faces at a ship station. Half-open intervals select
// one side at deck steps and avoid counting a shared edge twice.
export function sectionAt(report,x){
  const {model,spans}=report,segments=[];
  function cut(face,kind,name){
    const pts=[];
    for(const [[a,y,z],[b,v,w]] of ringPairs(face))if(inside(x,a,b)){
      const t=(x-a)/(b-a);pts.push([mix(y,v,t),mix(z,w,t)]);
    }
    if(pts.length===2)segments.push({kind,name,pts});
  }
  for(const f of model.floors)for(const q of [...f.faces,...f.changes,...f.joints]){
    if(q[0][0]<=x&&q.some(p=>p[0]>x))cut(q,'floor',f.d);
  }
  for(const {d,top,ring} of model.walls)for(const [p,q] of ringPairs(ring)){
    if(!inside(x,p[0],q[0]))continue;
    const y=mix(p[1],q[1],(x-p[0])/(q[0]-p[0]));
    segments.push({kind:'house',name:d,pts:[[y,deckZ(d,x)],[y,deckZ(top,x)]]});
  }
  for(const s of spans)for(const face of [...s.walls,...s.trunks])cut(face,s.kind,s.name);
  for(const s of report.climbs){
    if(s.landing)cut(s.landing.map(p=>[...p,s.z]),'step',s.name);
    for(const f of s.flights)for(const t of f.treads)cut(t.polygon.map(p=>[...p,t.z]),'step',s.name);
  }
  for(const t of [...report.spirals.flat(),...report.passage.exits])cut(t.polygon.map(p=>[...p,t.z]),'step','Spiral');
  const {run,floor,roof,a}=report.passage;
  for(const [p,q] of ringPairs(run))if(inside(x,p[0],q[0])&&p[1]>0){
    const y=p[1];
    segments.push({kind:'step',name:'Passage',pts:[[-y,floor],[y,floor]]});
    if(x<a)segments.push({kind:'step',name:'Passage',pts:[[-y,roof],[y,roof]]});
  }
  for(const sign of [-1,1]){
    let pts=[];
    const flush=()=>{if(pts.length>1)segments.push({kind:'shell',name:'Hull',pts});pts=[];};
    for(let i=0;i<=240;i++){
      const z=mix(keelZ(x),hullTop(x),i/240),y=halfBreadth(x,z);
      if(y>0){
        if(!pts.length&&i>0)pts.push([0,mix(keelZ(x),hullTop(x),(i-1)/240)]);
        pts.push([sign*y,z]);
      }else if(pts.length){pts.push([0,z]);flush();}
    }
    flush();
  }
  return {x,segments,bay:SHIP.compartments[SHIP.bulkheads.filter(b=>b.x<=x).length].name};
}