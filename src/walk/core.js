import {LayoutConflict} from '../ship/relativeLayout.js';
import {roundRail} from './curves.js';
import {inside} from '../ship/partitions.js';
import {flights} from './flights.js';
import {drawHouses,supportStairs} from './stairHouses.js';
import {shellBreadth} from '../ship/sidelights.js';
import {halfBreadth,xAft,xFwd} from '../ship/hull.js';
import {mastOpening} from './rigging.js';
import {drawPool} from './pool.js';
import {drawMoorings} from './mooring.js';
import {drawHolds} from './electric.js';
import {drawCargo} from './cargo.js';
import {drawFidleys} from './fidley.js';
import {gateTrim} from './crewWindings.js';
import {drawEngineAccess} from './engineStair.js';
import {drawDrive} from './drive.js';
import {drawSteam} from './steam.js';
import {drawLower} from './lowerWorks.js';
import {Batch,raise,along} from './batch.js';
import {height,pairs,panelPoint,deckThickness} from './structure.js';
import {ceilingRelief} from './saloons.js';
import {exposed} from '../ship/saloonCeilings.js';
import {drawPartitions} from './joinery.js';
import {levels} from '../ship/envelope.js';
import {entranceDetail,flightDetail,handrails,railPath} from './grand.js';
import {triangles} from './navigation.js';

// A single board spans the cheeks, even on a rotated flight.
function treadGrain(ring){
  let span=0,grain;
  for(let i=0;i<ring.length;i++){
    const [x,y]=ring[i],next=ring[(i+1)%ring.length],dx=next[0]-x,dy=next[1]-y;
    if(dx*dx+dy*dy>span){span=dx*dx+dy*dy;grain=[dx,dy,0];}
  }
  return grain;
}

// In st0402 daylight shows under the weather treads. st0297 gives
// the turned upright beside the top step. Keep the accepted tread
// footprints and the actual guard height at the landing.
function weatherSteps(b,f,h){
  for(const t of f.treads){
    const ring=t.polygon.map(([x,y])=>[x,y,t.z-.052]);
    b.prism('solidTeak',ring,.052,1,treadGrain(ring));
  }
  for(const line of handrails(f,([a,c])=>b.beam('oak',a,c,.028,.021))){
    const low=line[0],top=line.at(-1),foot=[low[0],low[1],f.lo];
    b.beam('iron',raise(low,-.097),raise(top,-.097),.067,.247);
    const n=3;
    for(let i=0;i<=n;i++){
      const t=i/n,p=along(low,top,t),q=raise(p,i===n?h:.872);
      b.rod('paint',i===0?foot:raise(p,-.024),q,i===n?.031:.019,10);
      for(const v of (i===n?[.15,.34,.51,.69,.86,.98]:[.071,.811])){
        b.rod('white',raise(p,v-.024),raise(p,v+.024),i===n?.036:.027,8);
      }
    }
    const end=raise(top,h),begin=raise(low,.872);
    const v=along(begin,raise(top,.872),.859);
    b.grips.push([begin,v,end]);
    roundRail(b,'oak',[begin,v,end],.03);
  }
}

function stairs(batch,c,edge){
  // The walking surface keeps its full traced footprint. House the
  // outer ends of both treads and rails inside the panelled cheeks.
  if(['second','aftSecond'].includes(c.name)){
    const l=Math.min(...c.landing.map(p=>p[1])),h=Math.max(...c.landing.map(p=>p[1]));
    const clip=(ring,d)=>ring.map(([x,y])=>[x,Math.max(l+d,Math.min(h-d,y))]);
    c={...c,landing:clip(c.landing,.05),flights:c.flights.map(f=>({...f,
      treads:f.treads.map(t=>({...t,polygon:clip(t.polygon,.061)}))}))};
    for(const f of c.flights)f.railTreads=f.treads.map(t=>({...t,polygon:clip(t.polygon,.135)}));
  }
  if(edge){
    for(const f of c.flights)weatherSteps(batch,f,edge.h);
    return;
  }
  supportStairs(batch,c);
  const ornate=['grand','aftGrand'].includes(c.name);
  const passenger=ornate||['second','aftSecond','aft-third','forward-third'].includes(c.name);
  const trim=ornate?'walnut':passenger?'oak':'iron';
  const tread=c.name==='engine-gallery'?'steel':ornate?'lino':passenger?'pine':'teak';
  const rail=passenger?'walnut':'solidTeak';
  function slab(t,base,landing=false){
    const p=t.polygon.map(([x,y])=>[x,y,t.z]),indices=triangles(p).flat();
    const low=p.map(([x,y])=>[x,y,base]);
    if(!landing&&(tread==='pine'||tread==='teak')){
      batch.face(tread==='pine'?'solidPine':'solidTeak',p,1,null,indices,treadGrain(p));
    }else batch.face(tread,p,1,null,indices);
    batch.face('dark',low,.65,null,indices);
    batch.loft(trim,low,p,[.62,.62,.94,.94]);
  }
  if(c.landing)slab({polygon:c.landing,z:c.z},c.z-.13,true);
  for(const f of c.flights){
    const treads=f.treads;
    treads.forEach((t,i)=>slab(t,(i?treads[i-1].z:f.lo)-.032));
    const lines=handrails(f.railTreads?{...f,treads:f.railTreads}:f,pts=>{
      for(let j=1;j<pts.length;j++)batch.beam(passenger?'brass':'oak',pts[j-1],pts[j],.024,.021);
    });
    for(const points of lines){
      const top=points.at(-1);
      if(c.trial){
        // The last riser of a trial terminates at the upper floor.
        if(points===lines[1]){
          const a=lines[0].at(-1),b=top,z=treads.at(-1).z;
          batch.face(trim,[[a[0],a[1],z],[b[0],b[1],z],b,a]);
        }
      }
      // Inner returns meet the well guard. The outside edge needs its
      // own newel, as does a single straight flight without a landing.
      batch.grips.push(ornate?railPath(points).map(p=>raise(p,.89)):points.map(p=>raise(p,.84)));
      if(ornate)flightDetail(batch,points,c.flights.length!==3||f!==c.flights[0]&&points===lines[1]);
      else roundRail(batch,rail,points.map(p=>raise(p,.84)),.036);
      for(const [i,p] of points.entries()){
        const q=points[i-1],end=!q||i===points.length-1;
        const r=.036;
        if(!ornate&&end){
          batch.rod(trim,raise(p,-.07),raise(p,.916),r*1.6,24,r*1.6,1,true,true);
          batch.rod(trim,raise(p,.906),raise(p,.944),.059,24,.036,1,true,true);
          batch.rod(trim,raise(p,.796),raise(p,.883),.064,24,.064,1,true,true);
        }else if(!ornate&&(passenger||i%3===0)){
          batch.rod('iron',raise(p,-.07),raise(p,.86),.014,5);
        }
        if(q){
          batch.beam(trim,raise(q,-.08),raise(p,-.08),.065,.20);
          if(ornate)batch.rod('iron',raise(q,.14),raise(p,.14),.017,5);
        }
      }
    }
  }
}

export function exposedRim(a,c,others){
  const dx=c[0]-a[0],dy=c[1]-a[1],d=dx*dx+dy*dy;
  if(d<1e-12)return [];
  const cuts=[0,1],result=[];
  for(const {outline} of others)for(const [x,y] of outline){
    if(Math.abs((x-a[0])*dy-(y-a[1])*dx)>1e-6)continue;
    const t=((x-a[0])*dx+(y-a[1])*dy)/d;
    if(t>0&&t<1)cuts.push(t);
  }
  cuts.sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;i++){
    const l=cuts[i-1],h=cuts[i],p=along(a,c,(l+h)/2);
    if(h-l<1e-6)continue;
    if(!others.some(q=>[-1,1].some(s=>inside([p[0]+s*dy*.00001,p[1]-s*dx*.00001],q.outline))))
      result.push([along(a,c,l),along(a,c,h)]);
  }
  return result;
}

export function floorBatch(model,f){
  const b=new Batch(),d=f.d;
  const key=['boat','A','B','C'].includes(d)?'teak':['D','E','F','G'].includes(d)?'pine':'steel';
  const under=([x,y,z])=>{
    const h=z-deckThickness;
    if(d==='C'||x>230&&['D','E','F','G'].includes(d)){
      const u=Math.min(xFwd(h)-.012,Math.max(x,xAft(h)+.008));
      return [u,Math.sign(y)*Math.min(Math.abs(y),Math.max(0,shellBreadth(u,h)-.022)),h];
    }
    return ['B','A','boat'].includes(d)?[x,y,h]:[x,Math.sign(y)*Math.min(Math.abs(y),halfBreadth(x,h)),h];
  };
  const panels=d==='B'&&model.poles?mastOpening(model):d==='boat'?model.houses?.A?.coffers??[]:[];
  for(const p of [...f.faces,...f.changes]){
    // The continuous roof above the coffer is already built by upperWorks.
    for(const q of panels.length?exposed(p,panels):[p]){
      b.face(key,q);
      b.face('ceiling',q.map(under),.88);
    }
  }
  if(panels.length&&d==='boat')ceilingRelief(b,model,panels);
  for(const p of f.joints){
    b.face('steel',p);
    // Two return steps flank the dropped landing at the Turkish baths.
    // Pick out their upper edges so the short risers read from above.
    const landing=model.baths?.landing;
    if(d==='F'&&landing&&p.length===4&&p.every(([x,y])=>x>=landing.a-.001&&x<=landing.b+.001&&
      (Math.abs(y-landing.mid)<.001||Math.abs(y-landing.lo)<.001))){
      b.beam('oak',p[3],p[2],.061,.033);
      b.beam('brass',raise(p[3],.017),raise(p[2],.017),.019,.004);
    }
  }
  const edge=(ring,mat)=>b.loft(mat,ring.map(under),ring);
  for(const {points} of f.edges){
    if(!['C','D','E','F','G'].includes(d)){edge(points,'white');continue;}
    for(let i=0;i<points.length;i++){
      const p=points[i],q=points[(i+1)%points.length];
      b.face('iron',[under(p),under(q),q,p]);
    }
  }
  for(const hole of f.holes){
    const ring=hole.outline.map(([x,y])=>[x,y,height(model,d,x,y,(hole.a+hole.b)/2)]);
    // A stair and its return landing can share only part of a side.
    // Fascia belongs on solid deck only, never between two apertures.
    const others=f.holes.filter(t=>t!==hole&&t.a<=hole.b+.001&&t.b>=hole.a-.001&&t.lo<=hole.hi+.001&&t.hi>=hole.lo-.001);
    const key=hole.kind==='stairs'?'oak':'paint';
    if(!others.length){edge(ring,key);continue;}
    for(const [a,c] of pairs(ring))for(const [p,q] of exposedRim(a,c,others))b.face(key,[under(p),under(q),q,p]);
  }
  return b;
}

// D deck shows paired flights, a closed aft end and two forward mouths.
// Carry the stair rail around the three exposed sides and along the
// narrow divider, with no bar across either landing. Stock is inferred.
export function promenadeGuards(f){
  const runs=[];
  for(const bank of ['open-p','open-s']){
    const pair=f.holes.filter(h=>h.name.startsWith(bank+'/')).sort((a,b)=>a.lo-b.lo);
    if(pair.length!==2)continue;
    const [low,high]=pair;
    const a=low.a,b=low.b,y=(low.hi+high.lo)/2;
    if(Math.abs(a-high.a)>.001||Math.abs(b-high.b)>.001||low.hi>=high.lo)
      throw new LayoutConflict('D / '+bank,'XY','Check the common stair divider');
    runs.push([[a,low.lo],[a,high.hi]],...[low.lo,y,high.hi].map(v=>[[a,v],[b,v]]));
  }
  return runs;
}
function promenadeGuards3D(batch,model){
  const floor=model.ship.floors.find(f=>f.d==='D');
  const posts=new Set();
  for(const [p,q] of promenadeGuards(floor)){
    const foot=([x,y])=>[x,y,height(model,'D',x,y)];
    const a=foot(p),b=foot(q);
    const steps=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.34);
    for(let j=0;j<=steps;j++){
      const v=along(a,b,j/steps),key=v.slice(0,2).map(k=>k.toFixed(3)).join('/');
      if(posts.has(key))continue;
      posts.add(key);
      const r=(j===0||j===steps)?.037:.014;
      batch.rod('iron',v,raise(v,.87),r,12,r,1,true,true);
    }
    batch.rod('iron',raise(a,.24),raise(b,.24),.017,10);
    roundRail(batch,'teak',[raise(a,.875),raise(b,.875)],.039);
  }
}

// Frame the open machinery casing on each deck. Keep the centre clear.
// The boundary follows the approved loft, including the step beside
// the engineers' stair. Section and stiffener spacing are inferred.
export function casingFrames(b,span){
  const used=new Set();
  for(const face of span.walls)for(const [p,q] of pairs(face)){
    const rise=Math.abs(p[2]-q[2]),run=Math.hypot(p[0]-q[0],p[1]-q[1]);
    if(rise>.32&&run>.4||run<.01&&rise<.01)continue;
    const key=[p.join('/'),q.join('/')].sort().join('|');
    if(used.has(key))continue;
    used.add(key);
    if(rise>.32){
      b.beam('paint',p,q,.106,.106);
    }else{
      const n=Math.ceil(run/1.32);
      const opposite=span.walls.flat().filter(v=>Math.abs(v[2]-p[2])>1);
      if(!opposite.length)continue;
      const foot=pt=>opposite.reduce((a,c)=>Math.hypot(c[0]-pt[0],c[1]-pt[1])<Math.hypot(a[0]-pt[0],a[1]-pt[1])?c:a);
      const a=foot(p),c=foot(q);
      if(a[2]>p[2]||c[2]>q[2]||a===c)continue;
      b.beam('steel',raise(p,-.093),raise(q,-.093),.132,.186);
      b.beam('paint',raise(p,-.183),raise(q,-.183),.174,.028);
      for(let i=1;i<n;i++)b.beam('paint',along(a,c,i/n),along(p,q,i/n),.068,.082);
    }
  }
}

export function levelBatch(model,d,panels,windings){
  const b=new Batch();
  b.grips=[];
  for(const p of panels.filter(t=>t.d===d)){
    const {z0,z1,h0,h1,kind}=p,outer=kind==='house';
    const portion=(j,t)=>panelPoint(p,j,t);
    if(p.door&&!p.door.transit){
      const a=portion(0,0),c=portion(1,0);
      const leg=q=>raise(q,-p.door.height);
      for(const v of [a,c]){
        b.beam('gunmetal',leg(v),v,.115,.061);
        for(let i=0;i<12;i++){
          const [x,y,z]=raise(v,-.07-i*.168);
          b.rod('brass',[x-.069,y,z],[x+.069,y,z],.015,8,.015,1,true);
        }
      }
      b.beam('steel',a,c,.143,.108);
      b.beam('iron',leg(a),leg(c),.16,.036);
    }
    for(const [t,u,key,s,r] of [[0,.045,outer?'walnut':'iron',.5,.9],[.045,.35,outer?'paint':'steel',.85,.97],
      [.35,.37,outer?'brass':'gunmetal',.9,1],[.37,.93,outer?'white':'paint',1,.97],[.93,1,'cream',.9,.58]])
    {
      const n=outer||p.door?1:Math.ceil((u-t)*Math.max(h0-z0,h1-z1)/.22);
      for(let i=0;i<n;i++){
        const a=t+(u-t)*i/n,c=t+(u-t)*(i+1)/n;
        const l=s+(r-s)*i/n,h=s+(r-s)*(i+1)/n;
        b.face(key,[portion(0,a),portion(1,a),portion(1,c),portion(0,c)],[l,l,h,h]);
      }
    }
  }
  for(const span of model.ship.spans.filter(s=>s.from===d&&s.kind!=='cargo')){
    if(span.kind==='lift'&&model.lifts)continue; // gates and car walls in lifts.js
    const lined=span.name==='Boilers'&&['E','D','C'].includes(d);
    const mat=lined?'paint':span.kind==='lift'?'walnut':span.kind==='machinery'?'steel':'ivory';
    if(!span.guard)for(const p of span.walls)b.face(mat,p);
    // The sloped ends are separate fan trunks, not the funnel itself.
    // Carry the passage paint onto their exposed casing above the stokeholds.
    for(const p of span.trunks)b.face(lined?'paint':'gunmetal',p);
    if(span.name==='Turbine'&&['E','D','C','B','A'].includes(d))casingFrames(b,span);
  }
  if(model.houses?.[d]&&d!=='boat')drawPartitions(b,model,model.houses[d],new Set(),panels);
  if(model.houses.tankTop?.runs)gateTrim(b,model,d);
  if(model.engineStair&&(d==='E'||d==='F'))drawEngineAccess(b,model,d);
  drawFidleys(b,model,d);
  drawCargo(b,model,d);
  if(d==='orlop'&&model.houses?.orlop)drawHolds(b,model);
  if(model.baths&&(d==='G'||d==='F'))drawPool(b,model,d);
  if(d==='B'&&model.moorings)drawMoorings(b,model);
  if(d==='D')promenadeGuards3D(b,model);
  drawHouses(b,model,d);
  entranceDetail(b,model,d);
  for(const c of flights(model).filter(c=>c.from===d)){
    const well=model.runs?.find(t=>t.edge&&t.c===c);
    const end=well&&model.weather.ends.find(t=>Math.abs(t.edge-c.flights[0].finish[0])<.001);
    stairs(b,c,well&&(end??{h:1.01}));
  }
  if(d==='tankTop'&&model.houses?.tankTop){drawLower(b,model,windings);drawSteam(b,model);drawDrive(b,model);}
  return b;
}

export function buildStructure(model,panels,palette,root){
  const layers=[];
  for(const f of model.ship.floors){
    const {d}=f;
    const deck=floorBatch(model,f).finish(palette,d+' surface');
    const windings=d==='tankTop'?new Batch():undefined;
    const structure=levelBatch(model,d,panels,windings);
    if(windings)deck.add(windings.finish(palette,'Firemen’s spirals'));
    const walls=structure.finish(palette,d+' structure');
    walls.userData.grips=structure.grips;
    root.add(deck,walls);
    layers.push({d,deck,walls,level:levels.indexOf(d)});
  }
  return layers;
}
