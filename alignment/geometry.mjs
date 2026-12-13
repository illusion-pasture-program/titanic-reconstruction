import {floorPins} from './deck-datum.mjs';
import {applySharedWalls} from './shared-walls.mjs';
import {registerSheet, meshMap} from './registration.mjs';

const mean = values => values.reduce((a,b)=>a+b,0)/values.length;
const distance = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
const mix = (p,q,t) => p.map((v,i)=>v+(q[i]-v)*t);

export function contour(kind, points) {
  if (kind !== 'circle') return points;
  const [c,rim]=points, radius=distance(c,rim);
  return Array.from({length:80},(_,i)=>{
    const angle=i*Math.PI/40;
    return [c[0]+radius*Math.cos(angle),c[1]+radius*Math.sin(angle)];
  });
}

// A point has two independently nullable coordinates. Unmeasured coordinates
// follow the registered paper, including the free ends of partial ties.
export function resolveGeometry(metas, variables, current, maps, errors, threshold, sharedWalls=[], registrationPins) {
  const bySheet=new Map(), byPair=new Map(), geometry=Object.create(null), reconciliation={};
  const live=metas.filter(m=>!m.o.hold);
  for(const m of live) {
    const {o,pts,ax}=m;
    if(!bySheet.has(o.deck))bySheet.set(o.deck,[]);
    bySheet.get(o.deck).push(m);
    m.smooth=pts.map(p=>maps[o.deck](...p.raw));
    m.targets=pts.map(()=>[null,null]);
    if(o.pair){
      if(!byPair.has(o.pair))byPair.set(o.pair,[]);
      byPair.get(o.pair).push(m);
    }
    if(o.kind==='box'){
      m.walls=ax.map((_,a)=>{
        const ix=pts.map((_,i)=>i).sort((i,j)=>pts[i].raw[a]-pts[j].raw[a]);
        return [ix.slice(0,2),ix.slice(-2)];
      });
    }
  }

  // Read the actual unknowns from the joint solve. A second average of the
  // transformed sheets would silently change the answer for one-wall ties.
  for(const entry of variables){
    const value=entry.init+current[entry.index];
    for(const {meta:m,kind,a,wName} of entry.members){
      if(m.o.hold)continue;
      if(kind==='radius'){m.radius=value;continue;}
      if(kind==='wall'){
        for(const i of m.walls[a][wName==='low'?0:1])m.targets[i][a]=value;
      }else{
        const coord=mean(m.locations.map((_,i)=>m.smooth[i][a]));
        m.locations.forEach((_,i)=>m.targets[i][a]=value+(m.smooth[i][a]-coord));
      }
    }
  }
  for(const m of live){
    const {o,targets:t,smooth:s,yIdx:y,locations}=m;
    if(m.walls)for(let a=0;a<2;a++){
      const walls=m.walls[a], vals=walls.map(w=>t[w[0]][a]??mean(w.map(i=>s[i][a])));
      if(a===y && o.sym && !m.side){
        const fixed=walls.map(w=>t[w[0]][a]!=null);
        const half=fixed[0]!==fixed[1]?Math.abs(vals[fixed[0]?0:1]):(vals[1]-vals[0])/2;
        vals[0]=-half;vals[1]=half;
      }else if(!o.rect)continue;
      walls.forEach((w,k)=>w.forEach(i=>t[i][a]=vals[k]));
    }
    if(o.kind==='line'){
      if(o.direction){
        const a=o.direction==='h'?1:0, value=mean(t.map((v,i)=>v[a]??s[i][a]));
        t.forEach(v=>v[a]=value);
      }else if(o.straight && !o.center && !o.anchor){
        const p=s[0],q=s.at(-1),len2=distance(p,q)**2;
        const axis=Math.abs(q[0]-p[0])>Math.abs(q[1]-p[1])?1:0;
        if(len2>1e-8 && s.length>2)s.forEach(([x,y],i)=>{
          const u=((x-p[0])*(q[0]-p[0])+(y-p[1])*(q[1]-p[1]))/len2;
          t[i][axis]=mix(p,q,u)[axis]+(t[i][axis]??s[i][axis])-s[i][axis];
        });
      }
    }
    for(let i=0;i<locations.length;i++){
      if(o.center && y>=0)t[i][y]=0;
      if(o.anchor)t[i][o.anchor.axis]=o.anchor.value;
    }
  }
  for(const pair of byPair.values()){
    if(pair.length!==2)continue;
    const [m,n]=pair;
    if(m.o.deck!==n.o.deck || m.pts.length!==n.pts.length || m.yIdx<0)continue;
    for(let i=0;i<m.locations.length;i++)for(let a=0;a<2;a++){
      const sign=a===m.yIdx?-1:1;
      const v=((m.targets[i][a]??m.smooth[i][a])+sign*(n.targets[i][a]??n.smooth[i][a]))/2;
      m.targets[i][a]=v;n.targets[i][a]=sign*v;
    }
    if(m.o.kind==='circle')m.radius=n.radius=((m.radius??distance(...m.smooth))+(n.radius??distance(...n.smooth)))/2;
  }
  const wallResults=applySharedWalls(sharedWalls,live,variables,byPair);
  for(const [d,group] of bySheet){
    const pins=[];
    // Give fixed stations and shared walls priority over local shape rules.
    // A rectangle says its sides are straight, but gives no absolute station.
    // Place free walls on the already registered paper before fitting them.
    const local=[];
    for(const m of group){
      if(m.walls && !m.o.tie && !m.o.anchor && !m.o.center)local.push(m);
      else addPins(m);
    }
    const plan=group[0].plan;
    if(local.length && pins.length){
      const base=registerSheet(plan,maps[d],pins);
      for(const m of local){
        const points=m.pts.map(p=>meshMap(base,...p.raw));
        for(let a=0;a<2;a++){
          const [lo,hi]=m.walls[a];
          const values=[lo,hi].map(w=>mean(w.map(i=>points[i][a])));
          if(m.o.sym&&a===m.yIdx){
            const half=(values[1]-values[0])/2;
            values[0]=-half;values[1]=half;
          }
          m.walls[a].forEach((w,k)=>w.forEach(i=>{
            if(m.targets[i][a]!=null && !m.shared?.has(2*i+a))m.targets[i][a]=values[k];
          }));
        }
      }
    }
    local.forEach(addPins);
    function addPins({o,pts,targets:t,radius}){
      function pin(point,values){
        values.forEach((target,axis)=>{
          if(target!=null)pins.push({point,target,axis,id:o.id,weight:o.weight??1});
        });
      }
      pts.forEach((p,i)=>pin(p.raw,t[i]));
      if(o.kind==='circle' && radius!=null){
        const [c,rim]=pts.map(p=>p.raw), r=distance(c,rim);
        // The user measured the centre and one rim handle. The rest of the
        // circle is a model constraint, not twelve independent ink samples.
        if(r>1e-8)pin(rim,c.map((v,a)=>t[0][a]==null?null:t[0][a]+(rim[a]-v)*radius/r));
      }
      if(o.kind==='line'||o.kind==='box'){
        const count=o.kind==='box'?pts.length:pts.length-1;
        for(let i=0;i<count;i++){
          const j=(i+1)%pts.length, p=pts[i].raw,q=pts[j].raw;
          const steps=Math.ceil(distance(p,q)/3);
          for(let k=1;k<steps;k++){
            const v=mix(t[i],t[j],k/steps);
            pin(mix(p,q,k/steps),v.map((x,a)=>t[i][a]==null||t[j][a]==null||
              (o.kind==='box' && t[i][a]!==t[j][a])?null:x));
          }
        }
      }
    }
    let grid=pins.length?registerSheet(plan,maps[d],pins):null;
    if(d==='profile'&&grid){
      const datums=floorPins(plan,grid);
      if(datums.length){
        pins.push(...datums);
        grid=registerSheet(plan,maps[d],pins);
      }
    }
    if(registrationPins)registrationPins[d]=pins;
    if(grid)reconciliation[d]=grid;
    for(const {o,pts,targets:t,radius} of group){
      const points=pts.map((p,i)=>{
        const mapped=grid?meshMap(grid,...p.raw):maps[d](...p.raw);
        return t[i].map((v,a)=>v??mapped[a]);
      });
      if(radius!=null){
        const [p,q]=pts.map(v=>v.raw),r=distance(p,q)||1;
        points[1]=points[0].map((v,a)=>v+radius*(q[a]-p[a])/r);
      }
      geometry[o.id]=points;
    }
  }
  return {wallResults,geometry,reconciliation,consensus:summarize(live,geometry,errors,threshold)};
}

// Summaries are projections of the actual registered vertices. Per-sheet
// values retain changing walls. Only measured axes enter a shared footprint.
function summarize(metas,geometry,errors,threshold) {
  const out=Object.create(null);
  for(const {o,side,ax,plan} of metas){
    const points=geometry[o.id];
    const base=side ? o.feature+(side>0?' (port)':' (starboard)') : o.feature;
    const key=out[base] && out[base].kind!==o.kind ? base+' ('+o.kind+')' : base;
    const c=out[key]??={feature:o.feature,kind:o.kind,side,decks:[],footprintDecks:[],
      count:0,tiedCount:0,rms:0,maxResidual:0,outliers:[],perDeck:{}};
    const e=errors[o.id]??0;
    c.count++;
    c.rms+=e*e;
    c.maxResidual=Math.max(e,c.maxResidual);
    if(e>threshold)c.outliers.push({id:o.id,deck:o.deck,residual:e});
    if(!c.decks.includes(o.deck))c.decks.push(o.deck);
    if(o.tie){
      c.tiedCount++;
      if(!o.tieAxis && plan.plane==='deck' && !c.footprintDecks.includes(o.deck))c.footprintDecks.push(o.deck);
    }
    const reading=c.perDeck[o.deck]={};
    for(const [a,k] of ax.entries()){
      const share=o.tie && (!o.tieAxis||o.tieAxis===k);
      if(o.kind==='box'){
        const sorted=points.map(p=>p[a]).sort((x,y)=>x-y);
        const walls=reading[k]=[mean(sorted.slice(0,2)),mean(sorted.slice(-2))];
        if(k==='y'){
          reading.halfBreadth=(walls[1]-walls[0])/2;
          reading.yCenter=mean(walls);
        }
        if(share){
          c[k]??=[null,null];
          if(!o.tieAxis||o.side!=='high')c[k][0]=walls[0];
          if(!o.tieAxis||o.side!=='low')c[k][1]=walls[1];
        }
      }else{
        reading[k]=o.kind==='circle'?points[0][a]:mean(points.map(p=>p[a]));
        if(share)c[k]=reading[k];
      }
    }
    if(o.kind==='circle'){
      reading.radius=distance(...points);
      if(o.tie&&!o.tieAxis)c.radius=reading.radius;
    }
  }
  for(const c of Object.values(out)){
    c.rms=Math.sqrt(c.rms/c.count);
    if(c.kind==='box' && c.y?.every(Number.isFinite)){
      c.yCenter=mean(c.y);
      c.halfBreadth=(c.y[1]-c.y[0])/2;
    }
  }
  return out;
}