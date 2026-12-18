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
import {entranceDetail,flightDetail,handrails} from './grand.js';
import {triangles} from './navigation.js';

// In st0402 daylight shows under the weather treads. st0297 gives
// the turned upright beside the top step. Keep the accepted tread
// footprints and the actual guard height at the landing.
function weatherSteps(b,f,h){
  for(const t of f.treads){
    const ring=t.polygon.map(([x,y])=>[x,y,t.z-.052]);
    b.prism('teak',ring,.052);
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
    b.rod('oak',begin,v,.03,10,.03,1,true);
    b.rod('oak',v,end,.03,10,.03,1,true);
  }
}

function stairs(batch,c,edge){
  if(edge){
    for(const f of c.flights)weatherSteps(batch,f,edge.h);
    return;
  }
  supportStairs(batch,c);
  const ornate=['grand','aftGrand'].includes(c.name);
  const passenger=ornate||['second','aftSecond','aft-third','forward-third'].includes(c.name);
  const trim=ornate?'walnut':passenger?'oak':'iron';
  const tread=c.name==='engine-gallery'?'steel':ornate?'lino':passenger?'pine':'teak';
  const rail=passenger?'walnut':'teak';
  function slab(t,base){
    const p=t.polygon.map(([x,y])=>[x,y,t.z]),indices=triangles(p).flat();
    const low=p.map(([x,y])=>[x,y,base]);
    batch.face(tread,p,1,null,indices);
    batch.face('dark',low,.65,null,indices);
    batch.loft(trim,low,p,[.62,.62,.94,.94]);
  }
  if(c.landing)slab({polygon:c.landing,z:c.z},c.z-.13);
  for(const f of c.flights){
    const treads=f.treads;
    treads.forEach((t,i)=>slab(t,(i?treads[i-1].z:f.lo)-.032));
    const lines=handrails(f,pts=>{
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
      if(ornate)flightDetail(batch,points,c.flights.length!==3||f!==c.flights[0]&&points===lines[1]);
      for(const [i,p] of points.entries()){
        const q=points[i-1],end=!q||i===points.length-1;
        const r=.036;
        if(!ornate&&end){
          batch.rod(trim,raise(p,-.07),raise(p,.905),r*1.6,12,r*1.6,1,true,true);
        }else if(!ornate&&(passenger||i%3===0)){
          batch.rod('iron',raise(p,-.07),raise(p,.86),.014,5);
        }
        if(q){
          if(!ornate)batch.rod(rail,raise(q,.84),raise(p,.84),r,8);
          batch.beam(trim,raise(q,-.08),raise(p,-.08),.065,.20);
          if(ornate)batch.rod('iron',raise(q,.14),raise(p,.14),.017,5);
        }
      }
    }
  }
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
  for(const p of f.joints)b.face('steel',p);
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
    edge(ring,hole.kind==='stairs'?'oak':'paint');
  }
  return b;
}

export function levelBatch(model,d,panels){
  const b=new Batch();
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
    const mat=span.kind==='lift'?'walnut':span.kind==='machinery'?'steel':'ivory';
    if(!span.guard)for(const p of span.walls)b.face(mat,p);
    for(const p of span.trunks)b.face('gunmetal',p);
  }
  if(model.houses?.[d]&&d!=='boat')drawPartitions(b,model,model.houses[d],new Set(),panels);
  if(model.houses.tankTop?.runs)gateTrim(b,model,d);
  if(model.engineStair&&(d==='E'||d==='F'))drawEngineAccess(b,model,d);
  drawFidleys(b,model,d);
  drawCargo(b,model,d);
  if(d==='orlop'&&model.houses?.orlop)drawHolds(b,model);
  if(model.baths&&(d==='G'||d==='F'))drawPool(b,model,d);
  if(d==='B'&&model.moorings)drawMoorings(b,model);
  drawHouses(b,model,d);
  entranceDetail(b,model,d);
  for(const c of flights(model).filter(c=>c.from===d)){
    const well=model.runs?.find(t=>t.edge&&t.c===c);
    const end=well&&model.weather.ends.find(t=>Math.abs(t.edge-c.flights[0].finish[0])<.001);
    stairs(b,c,well&&(end??{h:1.01}));
  }
  if(d==='tankTop'&&model.houses?.tankTop){drawLower(b,model);drawSteam(b,model);drawDrive(b,model);}
  return b;
}

export function buildStructure(model,panels,palette,root){
  const layers=[];
  for(const f of model.ship.floors){
    const {d}=f;
    const deck=floorBatch(model,f).finish(palette,d+' surface');
    const walls=levelBatch(model,d,panels).finish(palette,d+' structure');
    root.add(deck,walls);
    layers.push({d,deck,walls,level:levels.indexOf(d)});
  }
  return layers;
}
