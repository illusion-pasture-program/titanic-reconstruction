import {trial} from './interdeckTrial.js';
import {accessRuns} from './accessRuns.js';
import {compileBays,planArea} from './bays.js';
import {upperDivisions,elevation} from './escapeStudy.js';
import {surfaceIndex,footprint,stairClearance} from './surfaceFit.js';
import {stairSurvey} from './shipSections.js';
import {LayoutConflict} from './relativeLayout.js';

const total=(net,d)=>net.cells.filter(c=>c.d===d).reduce((n,c)=>n+c.area,0);
const rect=(a,b,l,h)=>[[a,l],[b,l],[b,h],[a,h]];
const fail=(id,axis,msg)=>{throw new LayoutConflict('Access / '+id,axis,msg);};
const surfaces=ship=>Object.fromEntries(ship.floors.map(f=>[f.d,surfaceIndex([...f.faces,...f.changes])]));

export function connectedFlights(runs,q){
  return runs.filter(t=>t.group===q.group&&Math.hypot(t.x-q.x,t.y-q.y)<6&&
    (q.group!=='Stores'||(q.id==='stores-d')===(t.id==='stores-d')));
}

// Check complete segments, including long facades with neither vertex
// in the opening. A shared edge is permitted.
export function crossesRun([x,y],[u,v],q){
  let low=0,high=1;
  for(const [a,b,c,d] of [[x,u,q.a,q.b],[y,v,q.lo,q.hi]]){
    if(a===b){
      if(a<=c||a>=d)return false;
      continue;
    }
    const first=(c-a)/(b-a),last=(d-a)/(b-a);
    low=Math.max(low,Math.min(first,last));
    high=Math.min(high,Math.max(first,last));
  }
  return low<high;
}

// A tread count divides the proposed rise for inspection. It is fixed
// under parent changes. The final riser meets the actual upper surface.
export function flight(ship,q,sign=q.sign){
  const {from,to,id:name,y,a,b,lo,hi,count,across}=q;
  if(!(b>a&&hi>lo&&Number.isInteger(count)&&count>=2&&Math.abs(sign)===1))fail(name,'XY','Invalid flight');
  const [l,h]=across?[lo,hi]:[a,b];
  const [x,u]=sign>0?[l,h]:[h,l];
  const start=across?[q.x,x]:[x,y],finish=across?[q.x,u]:[u,y];
  const bottom=elevation(ship,from,...start),top=elevation(ship,to,...finish);
  if(!(top>bottom))fail(name,'Z','Inverted rise');
  const edge=i=>x+(u-x)*i/(count-1);
  const treads=Array.from({length:count-1},(_,j)=>({
    polygon:across?rect(a,b,edge(j),edge(j+1)):rect(edge(j),edge(j+1),lo,hi),z:bottom+(top-bottom)*(j+1)/count
  }));
  const f={start,finish,lo:bottom,hi:top,treads};
  return {name,from,to,top,bottom,flights:[f],trial:true};
}

function approaches(q,c,index){
  const {start,finish}=c.flights[0],k=q.across?1:0,dir=Math.sign(finish[k]-start[k]);
  return [start,finish].map((point,j)=>{
    const x=point[k];
    const d=j?q.to:q.from,end=x+(j?dir:-dir)*.6;
    const p=q.across?rect(q.a,q.b,x,end):rect(x,end,q.lo,q.hi);
    const fit=footprint(index[d],p,q.id+'/'+d);
    const walls=crossings(d,p);
    return {d,p,loss:Math.max(0,fit.area-fit.covered),walls,clear:Math.abs(fit.area-fit.covered)<1e-6&&!walls.length};
  });
}
export function accessAssembly(s,study,report,rows=accessRuns(s,study,report)){
  if(new Set(rows.map(q=>q.id)).size!==rows.length)fail('Flight list','ID','Duplicate flight');
  const source=surfaces(study.ship),climbs=[],cuts=[];
  const runs=rows.map(q=>{
    const c=flight(study.ship,q);
    const f=c.flights[0];
    const fit=footprint(source[q.to],q.corners,q.id);
    if(Math.abs(fit.covered-(q.edge?0:fit.area))>1e-6)fail(q.id,'XY','Upper floor coverage '+fit.covered+' / '+fit.area);
    if(!q.edge)cuts.push({name:q.id,kind:'stairs',deck:q.to,a:q.a,b:q.b,lo:q.lo,hi:q.hi,trial:true});
    climbs.push(c);
    return {...q,c,riser:(c.top-c.bottom)/q.count,going:q.length/f.treads.length,removed:fit.covered};
  });
  const data={...report,climbs:[...report.climbs,...climbs],cuts:[...report.cuts,...cuts]};
  const {ship}=trial(data);
  const net=compileBays(ship,data,undefined,undefined,upperDivisions);
  const index=surfaces(ship),checks=stairClearance(ship,data);
  for(const c of checks)if(c.overlap>1e-7)fail(c.name,'XY','Obstructed overhead opening');
  for(const q of runs){
    q.route=net.routes.find(r=>r.name===q.id);
    q.approaches=approaches(q,q.c,index);
    q.head=checks.find(c=>c.name===q.id).min;
    if(!q.edge){
      const other=flight(ship,q,-q.sign);
      const alt=stairClearance(ship,{climbs:[other,...data.climbs.filter(c=>c.from===q.to||c.to===q.from)]});
      q.reverse={approaches:approaches(q,other,index),head:alt[0].min,
        under:alt.slice(1).filter(c=>c.to===q.from&&c.min!=null).map(c=>c.min)};
    }
  }
  const areas=ship.floors.map(({d})=>{
    const before=total(study.net,d),after=total(net,d);
    const removed=cuts.filter(c=>c.deck===d).reduce((n,c)=>n+(c.b-c.a)*(c.hi-c.lo),0);
    // New cut stations also subdivide the chord along the curved shell.
    // Measure that change independently on the uncut outer rings.
    const outer=model=>model.floors.find(f=>f.d===d).edges.reduce((n,e)=>n+planArea(e.points),0);
    const shellDelta=outer(ship)-outer(study.ship);
    if(Math.abs(before+shellDelta-after-removed)>1e-5||Math.abs(shellDelta)>.001)fail(d,'XY','Deck area does not balance');
    return {d,before,after,removed,shellDelta};
  });
  const walks=connections(study,runs,index);
  const groups=new Set(runs.map(q=>q.key));
  const reserved=new Set(['court','tower','restaurant']);
  const remaining=s.list.filter(i=>i.kind==='lead'&&!i.local&&!i.context&&!groups.has(i.id)&&!reserved.has(i.id))
    .map(({id,name,why,decks,stations})=>({id,name,why,decks,stations}));
  const conflicts=[];
  const samples=stairSurvey(data,ship);
  for(const c of samples)if(c.missing||c.blocked)conflicts.push(c.name+' · approach or obstruction');
  for(const c of checks)if(c.min!=null&&c.min<2)conflicts.push(c.name+' · tread separation');
  for(const q of runs){
    if(!q.route||q.approaches.some(p=>!p.clear))conflicts.push(q.id+' · landing');
    for(const w of ship.walls.filter(w=>w.d===q.from||w.d===q.to||w.top===q.to)){
      if(w.ring.some((p,j)=>crossesRun(p,w.ring[(j+1)%w.ring.length],q)))
        conflicts.push(q.id+' · '+w.d+' deckhouse');
    }
  }
  for(const w of walks)if(!w.clear)conflicts.push(w.id+' · path');
  return {ship,net,runs,areas,checks,samples,walks,remaining,conflicts,report:data};
}

function crossings(d,p){
  const xs=p.map(v=>v[0]);
  return upperDivisions(d).filter(w=>w.active&&Math.min(...xs)<w.x&&Math.max(...xs)>w.x).map(w=>w.id);
}

// Entire strips and square corners, rather than a chain of centre samples.
function connections(study,runs,index){
  const walks=[],find=id=>runs.find(q=>q.id===id);
  function check(id,d,points,width=.70){
    const r=width/2;
    const parts=points.slice(1).map(([x,y],j)=>{
      const [u,v]=points[j];
      if(x!==u&&y!==v)fail(id,'XY','Non-orthogonal walk');
      const polygon=rect(Math.min(x,u)-r,Math.max(x,u)+r,Math.min(y,v)-r,Math.max(y,v)+r);
      const f=footprint(index[d],polygon,id);
      return {polygon,loss:Math.max(0,f.area-f.covered),walls:crossings(d,polygon)};
    });
    walks.push({id,d,width,points,parts,clear:parts.every(p=>p.loss<1e-6&&!p.walls.length)});
  }
  const entry=find('stewards-D');
  if(entry){
    for(const c of study.cases.filter(c=>c.routes))for(const route of c.routes){
      const [x,y]=route.door,lane=route.walk.path[1][1];
      check('Boiler room '+route.room,'E',[[x,y+.35],[x,lane],[entry.x,lane],[entry.x,entry.hi+.35]]);
    }
    for(const d of ['D','C','B','A']){
      const q=find('stewards-'+d);
      if(!q)continue;
      const x=q.a-.4,v=q.hi+.4,u=q.lo-.4;
      check('Stewards '+d,d,[[q.x,u],[x,u],[x,v],[q.x,v]]);
    }
  }
  const second=find('second-g');
  if(second){
    const x=second.b+.37;
    check('Aft second return','F',[[x,second.y],[x,-second.y],[second.b-.25,-second.y]]);
  }
  // Connect the head to the next foot, including the end turns. A
  // straight-through stack needs a walk around its opening on each deck.
  for(const [id,a,b,side] of [['G stores','stores-o','stores-g',-1],['Port promenade','open-f','open-p/outer',1]]){
    const lower=find(a),upper=find(b);
    if(!lower||!upper)continue;
    const x=lower.b+.38,u=upper.a-.38,v=side>0?upper.hi+.4:upper.lo-.4;
    check(id,lower.to,[[x,lower.y],[x,v],[u,v],[u,upper.y]]);
  }
  for(const [id,a,b] of [['Port bridge','bridge-low-0','bridge-up-0'],['Starboard bridge','bridge-low-1','bridge-up-1'],
    ['Mail turn','mail-o','mail-f'],['Stores turn','stores-g','stores-e'],['After turn','aft-gf','aft-ef']]){
    const p=find(a),q=find(b);
    if(!p||!q)continue;
    const x=p.c.flights[0].finish[0]+p.sign*.36,u=q.c.flights[0].start[0]-q.sign*.36;
    const outer=p.sign>0?Math.max(x,u):Math.min(x,u);
    check(id,p.to,[[x,p.y],[outer,p.y],[outer,q.y],[u,q.y]]);
  }
  return walks;
}
