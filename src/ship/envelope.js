import {wingEdge} from '../review/envelopeChecks.js';
import {project} from '../../alignment/deck-fit.mjs';
import {currentFrame} from '../../alignment/published-electric.mjs';
import {SHIP} from './shipDef.js';
import {halfBreadth,PROFILE,X_STERN,X_BOW,xAft,xFwd} from './hull.js';
import {tankTopHalfBreadth,tankTopKnuckle,tankTopZ,bulkheadX} from './structures.js';
import {LayoutConflict} from './relativeLayout.js';

export const levels=['tankTop','lowerOrlop','orlop','G','F','E','D','C','B','A','boat'];
const pairs=a=>a.slice(1).map((v,i)=>[a[i],v]);
const sorted=a=>[...new Set(a)].sort((a,b)=>a-b);
const mid=(a,b)=>(a+b)/2;
const flat=(d,x,p)=>p.level(d==='lowerOrlop'?'lower orlop':d,x);
const mix=(a,b,t)=>a+(b-a)*t;
const eps=1e-6;
const fail=(name,axis,reason)=>{throw new LayoutConflict('Ship / '+name,axis,reason);};
const span=(path,x)=>{
  const i=path.findIndex(([u])=>u>=x);
  if(i<1)return path[i<0?path.length-1:0][1];
  const [[a,l],[b,h]]=path.slice(i-1,i+1);return mix(l,h,(x-a)/(b-a));
};
// A uses the Plate III scan. B follows the NARA strip in rectified
// pixels. A zero row denotes the ship side rather than a room wall.
// Upper facades are massing only. Recesses and window bays are simplified.
// A deck is deliberately asymmetric by the forward first-class rooms.
const houses={
  B:[[[1780,199],[2046,199],[2046,228],[2218,228],[2218,0],[4573,0],[4573,187],[5032,187],[5032,238],[5320,238],[5320,0],[6204,0],[6204,215],[6425,215]],
     [[1780,768],[2046,768],[2046,734],[2985,734],[2985,0],[4573,0],[4573,793],[5032,793],[5032,748],[5320,748],[5320,0],[6204,0],[6204,799],[6425,799]]],
  A:[[[2900,4510],[3240,4510],[3240,4540],[4180,4540],[4180,4480],[4390,4480],[4390,4680],[5165,4680],[5165,4540],[6340,4540],[6340,4740],[6710,4740],[6710,4535],[7090,4535],[7090,4486],[8372,4486]],
     [[2900,5240],[3240,5240],[3240,5195],[4180,5195],[4180,5250],[4400,5250],[4400,5110],[5165,5110],[5165,5190],[5860,5190],[5860,5045],[6710,5045],[6710,5180],[7090,5180],[7090,5220],[8372,5220]]]
};
// Fore and aft limits are carried with the published bridge. Upper deck
// sides keep their measured offsets. They need not meet B's shell below.
export function envelopeRuns(report,p=currentFrame,profile=PROFILE){
  const runs=[],walls=[],{poopEnd,bridgeStart,bridgeEnd,fcStart}=profile;
  const X=id=>p.station(id),at=(d,u,v)=>project(report.sheets[d].fit,[u,v]);
  const along=(d,u)=>{const x=at(d,u,report.sheets[d].fit.centre[0][1])[0];
    return x+(x<120?bridgeStart-PROFILE.bridgeStart:bridgeEnd-PROFILE.bridgeEnd);};
  const run=(deck,name,a,b,z,width,stops=[],trial=false)=>{
    if(!(a<b))fail(name,'X','Reversed or empty floor');
    runs.push({deck,name,a,b,z,width,stops,trial});
  };
  const base=d=>x=>flat(d,x,p);
  const shell=z=>x=>halfBreadth(x,z(x));
  const limit=(d,aft)=>{
    const fn=aft?xAft:xFwd;let x=aft?X_STERN:X_BOW;
    for(let i=0;i<12;i++)x=fn(flat(d,x,p));
    return x;
  };
  run('tankTop','Inner bottom',X('P'),X('A'),tankTopZ,tankTopHalfBreadth,[X('L')-2,X('K')+2]);
  for(const [i,[[a,l],[b,h]]] of p.runs.entries()){
    const z=x=>mix(l,h,(x-a)/(b-a));
    run('orlop',['After flat','Tunnel roof','Gallery'][i],a,b,z,shell(z),[],i===2);
  }
  for(const f of SHIP.flats.filter(f=>!['P','O'].includes(f.from))){
    const a=X(f.from),b=X(f.to),d=f.deck==='orlop'?'orlop':'lowerOrlop';
    const z=x=>flat('G',x,p)-f.belowG;
    if(d==='lowerOrlop'){
      // Plate V, box round the two circles extends aft of B. There is
      // no evidence of a full-width deck at these stations.
      const size=currentFrame.station('B')-report.passage.a,reach=Math.abs(report.passage.run[4][1]);
      const scale=report.sheets[d].fit.scale;
      if(Math.abs(size-64/scale)>.1)fail('Stair platform','X','Check passage against Plate V');
      if(Math.abs(reach-107/scale)>.2)fail('Stair platform','Y','Check passage against Plate V');
      run(d,'Stair platform',a-size,a,z,()=>reach,[],true);
    }
    run(d,f.id,a,b,z,shell(z));
  }
  for(const d of ['G','F','E','D','C'])run(d,d,limit(d,true),limit(d,false),base(d),shell(base(d)));
  const z=base('B');
  run('B','Poop',limit('B',true),poopEnd,z,shell(z));
  const end=along('B',2101),k=end+.30;
  if(end<=poopEnd||bridgeEnd>=fcStart)fail('Well decks','X','Raised decks must leave both wells clear');
  run('B','Second-class entrance',end,bridgeStart,z,x=>span([[end,3.03],[k,4.12],[bridgeStart,6.72]],x),[k],true);
  run('B','Bridge deck',bridgeStart,bridgeEnd,z,shell(z));
  run('B','Forecastle',fcStart,limit('B',false),z,shell(z));
  const stairs=[[2133,2445,3.06],[2445,2583,7.14],[2583,2658,9.33],[2658,8492,13.78]];
  for(const [i,[a,b,w]] of stairs.entries())run('A','Promenade '+(i+1),along('A',a),along('A',b),base('A'),()=>w,[],true);
  // The square outboard corner and the first point of the curve share
  // a station. Keep the vertical return instead of smoothing it away.
  const bow=wingEdge.map(([u,v])=>[along('boat',u),at('boat',u,v)[1]]);
  bow.push([along('boat',8523),bow.at(-1)[1]]);
  if(bow.some(([u,w],i)=>w<0||i&&u<=bow[i-1][0]))fail('Bridge wings','X','Check curve stations');
  run('boat','After terrace',along('boat',2750),along('boat',2923),base('boat'),()=>9.73,[],true);
  run('boat','Boat deck',along('boat',2923),bow[0][0],base('boat'),()=>13.78,[],true);
  run('boat','Bridge wings',bow[0][0],bow.at(-1)[0],base('boat'),x=>span(bow,x),bow.map(q=>q[0]),true);
  for(const [d,paths] of Object.entries(houses)){
    const top=d==='B'?'A':'boat';
    function side(points,sign){
      const {plan,fit}=report.sheets['nara-b'];
      const [a,,x,,e,y]=plan.toScan;
      const path=points.map(([u,v])=>{
        if(d==='A'){
          // The constricted passage shares the port face of the uptake.
          const y=v===4740?report.cuts.find(c=>c.deck==='A'&&c.name==='Uptake 2').hi:at(d,u,v)[1];
          return [along(d,u),y];
        }
        const [station,width]=project(fit,[x+a*u,y+e*(v||480)]);
        const dx=station<120?bridgeStart-PROFILE.bridgeStart:bridgeEnd-PROFILE.bridgeEnd;
        // The after end of the house stands between the wing hatches.
        const start=report.cuts.find(c=>c.deck==='B'&&c.name==='No. 4 port').b;
        // The after shoulders terminate on the ledge immediately above.
        const ledge=runs.find(t=>t.name==='Promenade 3');
        return [u===1780?start:station+dx,u===1780?sign*ledge.width(start):v?width:null];
      });
      const coords=[];
      for(const [[l,lo],[h,hi]] of pairs(path)){
        const n=Math.ceil(Math.abs(l-h)/.5)||1;
        const ledge=runs.find(t=>t.name==='Promenade 3');
        for(let i=0;i<n;i++){
          const u=mix(l,h,i/n);
          const edge=Math.min(halfBreadth(u,z(u)),13.78);
          if(d==='B'&&u<=ledge.b&&l<h){
            coords.push([u,sign*ledge.width(u)]);
          }else coords.push([u,lo===null?sign*edge:mix(lo,hi??sign*edge,i/n)]);
        }
      }
      return [...coords,path.at(-1)];
    }
    const ring=[...side(paths[0],1),...side(paths[1],-1).reverse()];
    walls.push({d,top,ring});
  }
  return {runs,walls};
}

export function cutOutline(c){
  const {a,b,hi,lo,corner:k,r}=c;
  if(r)return Array.from({length:48},(_,i)=>[mid(a,b)+r*Math.cos(i*Math.PI/24),mid(lo,hi)+r*Math.sin(i*Math.PI/24)]);
  return [[a,lo],[b,lo],...(k?.end==='forward'?[[b,k.y],[k.x,k.y],[k.x,hi]]:[[b,hi]]),
    ...(k?.end==='aft'?[[k.x,hi],[k.x,k.y],[a,k.y]]:[[a,hi]])];
}
export function openingAt(c,x,inside=x){
  if(c.r){
    // Interpolate the same faceted rim when another station subdivides a chord.
    const theta=Math.PI/24;
    const t=Math.max(-1,Math.min(1,(x-mid(c.a,c.b))/c.r));
    const i=Math.min(23,Math.floor(Math.acos(t)/theta)),a=i*theta,b=(i+1)*theta;
    const h=c.r*mix(Math.sin(a),Math.sin(b),(t-Math.cos(a))/(Math.cos(b)-Math.cos(a)));
    return [mid(c.lo,c.hi)-h,mid(c.lo,c.hi)+h];
  }
  const k=c.corner;
  return [c.lo,k&&(k.end==='aft'?inside<k.x:inside>k.x)?k.y:c.hi];
}
function patchList(r,cuts,p){
  // The section establishes heights, not transverse extent. The F roof
  // width uses the adjacent casings. Keep the aft and forward toes exact.
  const roof=r.roofs.find(q=>q.id==='G');
  const [a,b]=cuts.filter(c=>c.deck==='F'&&c.name==='Uptake 2');
  const h=Math.min(a.hi,b.hi),step=roof.x;
  const stair=r.climbs.find(c=>c.from==='F'&&c.name==='grand');
  const [x,y]=stair.flights[0].start;
  const lift=cuts.find(c=>c.name==='bow elevator');
  return [
    {name:'Bunker roof',a:a.b,b:step,h,z:()=>roof.high},
    {name:'Bunker roof',a:step,b:b.a,h,z:()=>roof.low},
    {name:'F stair foot',a:x-(lift.a-x),b:lift.a,h:Math.abs(y),z:u=>p.level('F',u)-r.floorDrop}
  ];
}
export function compileEnvelope(r,{frame=currentFrame,profile=PROFILE,spacing=.48}={}){
  if(!(spacing>0&&Number.isFinite(spacing)))fail('Stations','X','Invalid interval');
  const {runs,walls}=envelopeRuns(r,frame,profile);
  // A single shared edge for No. 2. Never shift its forward rim, which
  // also locates the third-class stairs. Preserve the measured discrepancy.
  const cuts=r.cuts.map(c=>{
    if(c.r)return {...c,a:mid(c.a,c.b)-c.r,b:mid(c.a,c.b)+c.r};
    if(c.name!=='No. 2 hatch')return {...c};
    const a=frame.station('C');
    if(Math.abs(a-c.a)>.08)fail(c.name,'X','Check proposed common wall at C');
    return {...c,a,reading:c.a,trial:true};
  });
  const [l,h]=[[2582,3438],[2789,3767]].map(pt=>project(r.sheets.orlop.fit,pt));
  const shift=frame.station('M')-currentFrame.station('M');
  cuts.push({deck:'orlop',name:'Gallery air space',kind:'well',a:l[0]+shift,b:h[0]+shift,lo:h[1],hi:l[1],trial:true});
  const patches=patchList(r,cuts,frame);
  const floors=[],issues=[],links=[];
  const add=(deck,name,axis,reason,amount)=>issues.push({deck,name,axis,reason,amount});
  const stations=SHIP.bulkheads.map(b=>frame.station(b.id));
  for(const d of levels){
    const strips=runs.filter(t=>t.deck===d),holes=cuts.filter(c=>c.deck===d),steps=d==='F'?patches:[];
    const faces=[],edges=[],joints=[],changes=[];
    const levelsAt=x=>strips.filter(t=>t.a<=x+eps&&t.b>=x-eps);
    for(const c of holes){
      const title=d+' / '+c.name;
      if(!(c.b>c.a))fail(title,'X','Empty opening');
      if(!(c.hi>c.lo))fail(title,'Y','Empty opening');
      c.outline=cutOutline(c);
      c.margin=Infinity;
      const xs=sorted([c.a,c.b,...strips.flatMap(t=>[t.a,t.b]).filter(x=>c.a<x&&x<c.b)]);
      for(const [a,b] of pairs(xs)){
        const [t]=levelsAt(mid(a,b));
        if(!t)fail(title,'X','Missing supporting floor');
        for(let j=0;j<=12;j++){
          const x=mix(a,b,j/12),w=t.width(x);
          c.margin=Math.min(c.margin,w-Math.max(...openingAt(c,x).map(Math.abs)));
        }
      }
      if(c.margin<-.001)fail(title,'Y','Opening beyond floor by '+(-c.margin).toFixed(2)+' m');
      for(const wall of SHIP.bulkheads){
        if(levels.indexOf(wall.top)<=levels.indexOf(d))continue;
        const x=bulkheadX(wall,levelsAt(mid(c.a,c.b))[0].z(mid(c.a,c.b)));
        if(x>c.a+.001&&x<c.b-.001)add(d,c.name,'X','Crosses '+wall.id,Math.min(x-c.a,c.b-x));
      }
    }
    for(const t of strips){
      const {a,b,z,width}=t;
      const points=[a,b,...stations,...t.stops,...steps.flatMap(q=>[q.a,q.b]),
        ...holes.flatMap(c=>[c.a,c.b,...(c.corner?[c.corner.x]:[]),...(c.r?c.outline.map(q=>q[0]):[])])];
      const stops=sorted(points.filter(x=>x>=a&&x<=b));
      const xs=[a];
      for(const [l,u] of pairs(stops)){
        const n=Math.ceil((u-l)/spacing);
        for(let i=1;i<=n;i++)xs.push(i===n?u:mix(l,u,i/n));
      }
      const xyz=(x,y)=>[x,y,z(x,y)];
      const rim=[...xs.map(x=>xyz(x,width(x))),...xs.slice().reverse().map(x=>xyz(x,-width(x)))];
      const last=edges.at(-1);
      if(last&&Math.abs(last.points[last.points.length/2-1][0]-a)<eps&&Math.abs(last.points[last.points.length/2-1][2]-rim[0][2])<eps){
        const n=last.points.length/2;
        last.points=[...last.points.slice(0,n),...rim,...last.points.slice(n)];
      }else edges.push({name:t.name,points:rim,trial:t.trial});
      for(const [u,v] of pairs(xs)){
        if(v-u<1e-8)continue;
        const m=mid(u,v),step=steps.find(q=>m>q.a&&m<q.b);
        const active=holes.filter(c=>m>c.a&&m<c.b).sort((a,b)=>a.lo-b.lo);
        const bands=active.map(c=>[x=>openingAt(c,x,m)[0],x=>openingAt(c,x,m)[1]]);
        let from=x=>-width(x);
        function fill(low,high){
          if(high(m)<low(m)-eps)fail(d,'Y','Overlapping openings at '+m.toFixed(3));
          if(high(m)-low(m)<eps)return;
          const sides=[low,high];
          if(d==='tankTop'){
            const knuckle=x=>Math.min(tankTopKnuckle(x),width(x));
            sides.push(x=>-knuckle(x),knuckle);
          }
          if(step)sides.push(()=>-step.h,()=>step.h);
          sides.sort((a,b)=>a(m)-b(m));
          for(const [bot,top] of pairs(sides)){
            if(Math.max(top(m)-bot(m),top(u)-bot(u),top(v)-bot(v))<eps)continue;
            const changed=step&&Math.abs(mid(bot(m),top(m)))<step.h;
            const pt=(x,y)=>changed?[x,y,step.z(x)]:xyz(x,y);
            const quad=[pt(u,bot(u)),pt(v,bot(v)),pt(v,top(v)),pt(u,top(u))];
            (changed?changes:faces).push(quad);
          }
        }
        for(const [lo,hi] of bands){fill(from,lo);from=hi;}
        fill(from,width);
        if(step)for(const y of [-step.h,step.h])joints.push([xyz(u,y),xyz(v,y),[v,y,step.z(v)],[u,y,step.z(u)]]);
      }
    }
    for(const s of steps){
      const prev=steps.find(q=>q.b===s.a),x=s.a;
      const z=prev?.z??(x=>frame.level(d,x));
      if(prev||s.name==='F stair foot')joints.push([[x,-s.h,z(x)],[x,s.h,z(x)],[x,s.h,s.z(x)],[x,-s.h,s.z(x)]]);
      if(s.name==='F stair foot'){
        const u=s.b;
        joints.push([[u,-s.h,s.z(u)],[u,s.h,s.z(u)],[u,s.h,z(u)],[u,-s.h,z(u)]]);
      }
    }
    for(const [l,u] of pairs(strips)){
      if(Math.abs(l.b-u.a)>eps||Math.abs(l.z(l.b)-u.z(u.a))<eps)continue;
      const x=l.b,w=Math.min(l.width(x),u.width(x));
      joints.push([[x,-w,l.z(x)],[x,w,l.z(x)],[x,w,u.z(x)],[x,-w,u.z(x)]]);
    }
    if(![...faces,...changes,...joints].every(q=>q.flat().every(Number.isFinite)))fail(d,'Z','Invalid floor vertex');
    floors.push({d,holes,faces,edges,joints,changes,strips});
  }
  // Compare adjacent penetrations by identity. A branch can share an
  // upper trunk. Never invent a cut through the floor below a landing.
  for(const c of cuts){
    const i=levels.indexOf(c.deck);
    const other=cuts.filter(t=>t.name===c.name&&t.deck===levels[i+1]);
    if(!other.length)continue;
    const gap=t=>[Math.min(c.b,t.b)-Math.max(c.a,t.a),Math.min(c.hi,t.hi)-Math.max(c.lo,t.lo)];
    const [x,y]=other.map(gap).sort(([a,b],[l,h])=>Math.min(l,h)-Math.min(a,b))[0];
    if(x<=0||y<=0)add(c.deck,c.name,x<=0?'X':'Y','No overlap above',Math.min(x,y));
    links.push({from:c.deck,to:levels[i+1],name:c.name,x,y});
  }
  const supports=[];
  for(const w of walls)for(const deck of [w.d,w.top]){
    const {strips,holes}=floors.find(f=>f.d===deck);
    let margin=Infinity;
    for(const [u,v] of w.ring){
      const strip=strips.find(t=>u>=t.a&&u<=t.b);
      if(!strip)fail(w.d+' deckhouse / '+deck,'X','Overhang outside deck extent');
      margin=Math.min(margin,strip.width(u)-Math.abs(v));
      for(const c of holes){
        if(u<=c.a+eps||u>=c.b-eps)continue;
        const [l,h]=openingAt(c,u);
        if(v>l+eps&&v<h-eps)fail(w.d+' deckhouse / '+deck+' / '+c.name,'Y','Wall runs into opening');
      }
    }
    if(margin<-.001)fail(w.d+' deckhouse / '+deck,'Y','Wall exceeds available width');
    supports.push({wall:w.d,deck,margin,count:w.ring.length});
  }
  // Intersect each flight centre at a deck with the actual cut surface,
  // including stepped patches and both branches of a divided return.
  const contacts=[];
  function contact(deck,name,[x,y],height){
    const f=floors.find(t=>t.d===deck);
    let gap=Infinity;
    for(const [a,b,c,d] of [...f.faces,...f.changes]){
      if(x<a[0]-eps||x>b[0]+eps)continue;
      const t=Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0])));
      const low=mix(a[1],b[1],t),high=mix(d[1],c[1],t);
      if(y<low-eps||y>high+eps)continue;
      const z=mix(mix(a[2],b[2],t),mix(d[2],c[2],t),(y-low)/Math.max(eps,high-low));
      gap=Math.min(gap,Math.abs(z-height));
    }
    if(gap>.001)add(deck,name,'Z',isFinite(gap)?'Stair height mismatch':'No floor at stair end',gap);
    contacts.push({deck,name,x,y,height,gap});
  }
  for(const c of r.climbs)for(const f of c.flights){
    if(Math.abs(f.lo-c.bottom)<eps)contact(c.from,c.name,f.start,f.lo);
    if(Math.abs(f.hi-c.top)<eps)contact(c.to,c.name,f.finish,f.hi);
  }
  return {floors,walls,cuts,issues,links,patches,supports,contacts};
}
