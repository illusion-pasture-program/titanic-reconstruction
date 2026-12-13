import {levels} from './envelope.js';
import {divisions,lineAt} from './bays.js';
import findings from '../../data/evidence/stair-finds.json' with {type:'json'};
import verdicts from '../../data/evidence/stair-verdicts.json' with {type:'json'};

export const groups={
 stairs:['Stairs','#19715e'],lift:['Lifts','#8054aa'],cargo:['Hatches','#2269a8'],
 well:['Casings & wells','#994e2c'],shaft:['Shafts','#8f477f'],wall:['Bulkheads','#587380'],
 lead:['Plan leads','#9c3464']
};
export const deckName=d=>({boat:'Boat',lowerOrlop:'Lower orlop',orlop:'Orlop',tankTop:'Tank top'})[d]??d;
const names={grand:'Forward Grand',aftGrand:'Aft Grand',second:'Forward second class',aftSecond:'Aft second class',
 'aft-third':'Aft third class','forward-third port':'Forward third · port','forward-third starboard':'Forward third · starboard',
 'engineer bow stairs port':'Firemen’s spiral · port','engineer bow stairs starboard':'Firemen’s spiral · starboard',
 'steer engineer stair port':'Engineer shaft · port','bow elevator':'Forward lifts','stern elevator':'Aft lift',
 'engine casing':'Engine casing',Turbine:'Turbine casing','No. 4 port':'No. 4 hatch · port','No. 4 starboard':'No. 4 hatch · starboard'};
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
// Forward and inverse use the same exported registration. Only the annotations
// move on the plan. The drawing pixels are sampled from the original strip.
export function projection(g){
  function pixel([x,y]){
    const a=clamp((x-g.x0)/(g.x1-g.x0)*(g.nx-1),0,g.nx-1);
    const b=clamp((g.y1-y)/(g.y1-g.y0)*(g.ny-1),0,g.ny-1);
    const i=Math.min(g.nx-2,Math.floor(a)),j=Math.min(g.ny-2,Math.floor(b));
    return [g.mapX,g.mapY].map(m=>{
      const row=k=>m[k][i]*(i+1-a)+m[k][i+1]*(a-i);
      return row(j)*(j+1-b)+row(j+1)*(b-j);
    });
  }
  function world([u,v]){
    let x=g.x0+(g.x1-g.x0)*u/8160,y=16-v/30;
    for(let n=0;n<12;n++){
      x=clamp(x,g.x0+.001,g.x1-.001);y=clamp(y,g.y0+.001,g.y1-.001);
      const [a,b]=pixel([x,y]),[c,d]=pixel([x+.0005,y]),[e,f]=pixel([x,y+.0005]);
      if(Math.hypot(a-u,b-v)<.015)return [x,y];
      const det=(c-a)*(f-b)-(d-b)*(e-a);
      if(Math.abs(det)<1e-10)break;
      x+=.0005*((u-a)*(f-b)-(v-b)*(e-a))/det;
      y+=.0005*((v-b)*(c-a)-(u-a)*(d-b))/det;
    }
    return null;
  }
  return {pixel,world};
}
export function inventory(ship,r,spec){
  const items=new Map(),maps=Object.fromEntries(levels.map(d=>[d,projection(spec.decks[d].grid)]));
  const add=(id,kind,d,p,role,info={})=>{
    if(!items.has(id))items.set(id,{id,kind,name:names[id]??id,marks:[]});
    const item=items.get(id);
    item.marks.push({d,p,role,...info});
    return item;
  };
  for(const c of ship.cuts)add(c.name,c.r&&c.name.startsWith('engineer bow')?'stairs':c.kind,c.deck,c.outline,'cut');
  for(const route of spec.layout.routes){
    const c=r.climbs[route.i];
    for(const f of c.flights){
      for(const t of f.treads)add(route.name,'stairs',c.from,t.polygon,'tread',{to:c.to});
      add(route.name,'stairs',c.from,[f.start,f.finish],'up',{to:c.to});
    }
    if(c.landing)add(route.name,'stairs',c.from,c.landing,'landing',{to:c.to});
  }
  for(const s of ship.spans.filter(s=>s.kind==='lift')){
    if(!ship.cuts.some(c=>c.deck===s.from&&c.name===s.name))
      add(s.name,'lift',s.from,s.walls.map(p=>p[0].slice(0,2)),'base');
  }
  add('Firemen’s passage','stairs','tankTop',r.passage.run,'passage');
  for(const s of r.spirals){
    const [x,y]=s[0].polygon[0],name='engineer bow stairs '+(y>0?'port':'starboard');
    // No intermediate exits implied. The spiral runs from passage to D.
    for(const t of s)add(name,'stairs','tankTop',t.polygon,'spiral',{to:'D'});
  }
  for(const f of ship.floors)for(const b of divisions(f.d).filter(q=>q.active)){
    const strip=f.strips.find(s=>b.x>=s.a-.0001&&b.x<=s.b+.0001);
    if(!strip)continue;
    const w=strip.width(b.x),ys=[-w,...b.offsets.map(p=>p[0]).filter(y=>Math.abs(y)<w),w];
    add('Bulkhead '+b.id,'wall',f.d,ys.map(y=>[lineAt(b,y),y]),'wall').top=b.top;
  }
  // Preserve individual plan sightings. Never infer a flight from their order.
  const found=Object.fromEntries(Object.entries(findings.finds).flatMap(([d,ls])=>ls.map(f=>[f.id,{d,...f}])));
  for(const [source,rows] of Object.entries({connections:verdicts.connections,known:verdicts.known,unsure:verdicts.unsure})){
    for(const [key,ids] of Object.entries(rows)){
      for(const id of source==='unsure'?[key]:ids){
        const {d,x0,x1,y0,y1}=found[id],plan=r.sheets[d].plan;
        const raw=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>[(x-plan.x0)*plan.pxPerM,(plan.yTop-y)*plan.pxPerM]);
        const p=raw.map(maps[d].world);
        if(p.includes(null))throw Error('Check drawing position for '+id);
        const item=add(source+':'+key,'lead',d,p,'lead',{raw,id});
        item.name=source==='unsure'?key+' · '+ids:key;
        item.source=source;
      }
    }
  }
  return {items,maps,found};
}
export function describe(items){
  for(const item of items.values()){
    item.decks=levels.filter(d=>item.marks.some(m=>m.d===d));
    const xs=item.marks.flatMap(m=>m.p.map(p=>p[0]));
    item.x=(Math.min(...xs)+Math.max(...xs))/2;
    item.width=Math.max(...xs)-Math.min(...xs);
  }
  return items;
}
