import {inventory,projection,describe,groups,deckName} from './interdeck.js';
import {readings} from './interdeckReadings.js';
import {trial,upperEdges,pocketReadings} from './interdeckTrial.js';
import {wellLadders} from './wellLadders.js';
import {project} from '../../alignment/deck-fit.mjs';
import {levels} from './envelope.js';
import {compileBays,surfaceAt,divisions,lineAt} from './bays.js';

export const centre=p=>[0,1].map(k=>(Math.min(...p.map(a=>a[k]))+Math.max(...p.map(a=>a[k])))/2);
export const deckOf=d=>d.startsWith('nara-')?d==='nara-boat'?'boat':d.slice(5).toUpperCase():d;
export const span=i=>i.decks.length>1?deckName(i.decks[0])+' – '+deckName(i.decks.at(-1)):deckName(i.decks[0]);
const unique=l=>[...new Set(l)];
const keyOrder=d=>levels.indexOf(d);
const inside=([x,y],p)=>p.reduce((hit,[a,b],i)=>{
  const [u,v]=p[(i+1)%p.length];
  return (b>y)!==(v>y)&&x<(u-a)*(y-b)/(v-b)+a?!hit:hit;
},false);

export function survey(ship,report,spec){
  const {items,maps,found}=inventory(ship,report,spec);
  const net=compileBays(ship,report);
  for(const [s,v] of Object.entries(spec.stairs.nara))maps[s]=projection(v.grid);
  maps.profile=projection(spec.profile.grid);
  maps.profileIII=projection(spec.profileIII.grid);
  const leads=new Map(),used=new Set();
  for(const [id,i] of items)if(i.kind==='lead'){
    for(const m of i.marks)leads.set(m.id,i);
    items.delete(id);
  }
  const built=[...items.values()];
  const published={
    second:'The shaft passes A without a passenger exit according to the inquiry. The modeled run is split there. Do not count it as an A stop.',
    aftSecond:'Access from B to G is accepted. Published flights end at F. See Passenger routes for the remaining G geometry.',
    'stern elevator':'The shaft reaches F. Six served levels are described in 1911. Check stops independently of floor penetrations.',
    'bow elevator':'A single opening contains the three first-class cars. The E floor is the base.',
    'steer engineer stair port':'Round shaft only. Compare the D base beside the restaurant in Crew & service.',
    'No. 5 hatch':'Includes the passage at the foot of No. 5. The passage walls do not create a second hatch.'
  };
  for(const i of built){
    i.section=groups[i.kind][0];
    i.why=published[i.id]??(i.kind==='wall'?'Solid division below '+deckName(i.top)+'. Marks follow the stepped wall where present.':'Published geometry. Solid outlines are actual cuts. A cut alone does not prove a stop or an exit.');
    i.status='Published';
    i.source='Accepted deck envelope';
    i.refs=[];
  }
  // Keep every old sighting accountable, including leads now split between rows.
  function point(ref){
    if(typeof ref==='string'){
      const f=found[ref];
      if(!f)throw Error('Unknown stair mark '+ref);
      const plan=report.sheets[f.d].plan;
      const raw=[(f.x0+f.x1-2*plan.x0)*plan.pxPerM/2,(2*plan.yTop-f.y0-f.y1)*plan.pxPerM/2];
      const rect=leads.get(ref)?.marks.find(m=>m.id===ref).p;
      used.add(ref);
      return {...point([f.d,...raw]),ref,rect};
    }
    const [sheet,...raw]=ref,d=deckOf(sheet),p=maps[sheet].world(raw);
    if(!p)throw Error('Unregistered reading '+ref);
    const {fit,plan:{toScan:[a,b,c,e,f,g]}}=report.sheets[sheet];
    const [u,v]=raw;
    const prior=project(fit,[a*u+b*v+c,e*u+f*v+g]);
    return {sheet,d,raw,p:[p],role:'reading',prior,shift:Math.hypot(p[0]-prior[0],p[1]-prior[1])};
  }
  function add(row){
    const marks=row.points.map(point);
    if(row.outline){
      const [sheet,a,b,c,d]=row.outline;
      marks.push({d:sheet,sheet,p:[[a,b],[c,b],[c,d],[a,d]].map(maps[sheet].world),role:'extent'});
    }
    const decks=levels.filter(d=>row.levels?.includes(d)||marks.some(m=>m.d===d));
    const warnings=new Set(),stations=[];
    for(const d of decks){
      // Compare the same part of a run per deck. Do not average variant plans
      // or let a second detector response change the reference position.
      const observations=marks.filter(m=>m.d===d&&m.role==='reading');
      if(!observations.length)continue;
      const sheet=observations[0].sheet;
      const primary=observations.filter(m=>m.sheet===sheet&&!['F-6','F-17'].includes(m.ref));
      const pos=centre(primary.flatMap(m=>m.p));
      stations.push({d,pos,sheet});
      if(row.context)continue;
      for(const m of primary){
        const [x,y]=m.p[0];
        const holes=ship.cuts.filter(c=>c.deck===d&&inside([x,y],c.outline));
        if(holes.length)warnings.add(deckName(d)+' inside '+holes.map(h=>h.name).join(', '));
        else if(!row.edge&&!net.cells.some(c=>c.d===d&&surfaceAt(c,x,y)!=null))
          warnings.add(deckName(d)+' outside floor');
        for(const w of divisions(d).filter(w=>w.active)){
          const dx=(m.rect??m.p).map(([x,y])=>x-lineAt(w,y));
          if(Math.min(...dx)<.25&&Math.max(...dx)>-.25)warnings.add(deckName(d)+' near wall '+w.id);
        }
      }
    }
    const distances=stations.slice(1).map(({pos},i)=>Math.hypot(...pos.map((a,j)=>a-stations[i].pos[j])));
    const delta=distances.length?Math.max(...distances):null;
    if(!row.context&&delta>.5)warnings.add('Offset over 50 cm');
    const drift=marks.filter(m=>m.shift>.5);
    if(!row.context&&drift.length)warnings.add('Fit changes '+unique(drift.map(m=>deckName(m.d))).join(', ')+' by up to '+Math.round(Math.max(...drift.map(m=>m.shift))*100)+' cm');
    const status=row.local?'Local':row.context?'Unplaced':row.hold||warnings.size?'Check fit':'Paired';
    items.set(row.id,{...row,source:row.source??'1911 · paired deck plans',kind:'lead',marks,stations,decks,delta,warnings:[...warnings],status});
  }
  readings(add,(id,ids)=>{
    for(const key of ids){
      const lead=leads.get(key);
      for(const m of lead.marks)if(m.id!=='G-4')items.get(id).refs.push(point(m.id));
    }
  },(id,why,source)=>Object.assign(items.get(id),{why,source,status:'Escape open',section:'Machinery'}));
  const preview=trial(report);
  const access=items.get('second-g');
  access.connection={parent:'aftSecond',from:'F',to:'G',geometry:null,decision:'54c168fd-3159-4d04-9664-ce543e657878'};
  access.status='Access accepted';
  for(const run of wellLadders(ship,net,maps)){
    const i=items.get(run.id);
    i.run=run;
    if(run.pair){
      const [b,c]=run.reads;
      i.delta=Math.hypot(b.lip-c.lip,b.y-c.y);
      i.stations=['B','C'].map(d=>({d,pos:[(run.footX+run.topX)/2,run.y]}));
      i.source='Titanic · NARA B and C / Inquiry · B deck';
      i.warnings=['B and C differ by '+Math.round(100*Math.abs(b.lip-c.lip))+' cm along the ship and '+Math.round(100*Math.abs(b.y-c.y))+' cm across it at the ladder top.'];
    }
  }
  const court=items.get('court');
  court.preview='Squash court';
  // Compare the centreline deck datum over the entire opening. A single
  // mid-court sample would flatten the sheer on screen.
  const {a,b}=preview.court.cut;
  court.profile=Object.fromEntries(['G','F','E'].map(d=>{
    const {strips}=preview.ship.floors.find(f=>f.d===d);
    return [d,Array.from({length:33},(_,j)=>{
      const x=a+(b-a)*j/32;
      return [x,strips.find(t=>x>=t.a&&x<=t.b).z(x,0)];
    })];
  }));
  // Endpoints of straight fits through the dark stroke, in unwarped strips.
  court.checks=[['profile',[6366,1727.08],[6638,1720.45]],['profileIII',[6356,1707.45],[6632,1701.97]]]
    .map(([sheet,start,end])=>{
      const [l,h]=[start,end].map(maps[sheet].world);
      return {sheet,start,end,rise:(h[1]-l[1])*(b-a)/(h[0]-l[0])};
    });
  court.source='1911 pp. 276, 277 · Fig. 89 and dimensions';
  court.why='The 1911 account specifies two decks of height, 30 × 20 ft and an aft gallery. D to No. 3 hatch is '+Math.abs(preview.court.residual*1000).toFixed(0)+' mm short of 30 ft. Preview the available span through F, leaving the G floor intact.';
  court.marks.push({d:'F',role:'trial',p:preview.ship.cuts.find(c=>c.name===court.preview).outline});
  const comparisons=upperEdges.map(([sheet,a,b,t,h])=>{
    const d=deckOf(sheet),cut=preview.tower.find(c=>c.deck===d);
    const raw=[[a,t],[b,t],[b,h],[a,h]],p=raw.map(maps[sheet].world);
    const [x,y]=centre(p);
    return {d,sheet,raw,p,role:'comparison',errors:[maps[sheet].world([a,(t+h)/2])[0]-cut.a,
      maps[sheet].world([b,(t+h)/2])[0]-cut.b,maps[sheet].world([(a+b)/2,t])[1]-cut.hi,
      maps[sheet].world([(a+b)/2,h])[1]-cut.lo],x,y};
  });
  const tower=preview.tower.map(c=>({d:c.deck,role:'trial',p:c.outline}));
  const spiral=items.get('restaurant');
  spiral.preview=preview.spiral.name;
  spiral.why='The preview connects one revised shaft from Boat to a solid D landing beside the casing. The existing shaft starts on C.';
  spiral.warnings=[];
  const axis=preview.spiral.centre.slice(0,2);
  const pockets=pocketReadings.map(([sheet,x,y,u,v])=>{
    const corner=point([sheet,x,y]),hub=point([sheet,u,v]);
    const k=preview.tower.find(c=>c.deck===corner.d).corner;
    const error=([x,y],[a,b])=>Math.hypot(x-a,y-b);
    return {sheet,corner,hub,wallError:error(corner.p[0],[k.x,k.y]),axisError:error(hub.p[0],axis)};
  });
  const shaft=preview.spiral.base.map(([x,y])=>[x,y]);
  spiral.marks.push(...spiral.decks.map(d=>({d,p:shaft,role:'base'})));
  items.set('tower',{id:'tower',section:'Machinery',name:'Upper turbine casing',kind:'lead',status:'Check fit',
    why:'The published casing stops at D. Carry it to Boat around the spiral. The drawings suggest a 60 cm port ledge on B and a 70 cm inset on A. The internal air passages remain open questions.',
    source:'1911 and NARA · upper casing and adjacent light and air spaces',preview:'Turbine',
    marks:[...tower,...comparisons],stations:tower.map(m=>({d:m.d,pos:centre(m.p)})),comparisons,pockets,shaft});
  for(const n of [1,2,3]){
    const core=spec.consensus['uptake '+n+', casing proper'];
    const marks=core.footprintDecks.map(d=>{
      const {x:[a,b],y:[l,h]}=core.perDeck[d];
      return {d,role:'core',p:[[a,l],[b,l],[b,h],[a,h]]};
    });
    items.set('core-'+n,{id:'core-'+n,section:'Ventilation',kind:'well',status:'Aligned',
      name:'No. '+n+' · casing and fan spaces',source:'Master alignment · '+core.feature,marks,
      why:'The orange rectangle is the casing proper. The wider dashed opening already reserves the fan and ventilation trunks at its ends. Keep both clear without cutting another shaft.'});
  }
  const missing=[...leads.keys()].filter(id=>!used.has(id));
  if(missing.length)throw Error('Unassessed stair readings '+missing.join(', '));
  describe(items);
  const list=[...items.values()];
  for(const i of list){
    if(i.levels)i.decks=unique([...i.levels,...i.decks]).sort((a,b)=>keyOrder(a)-keyOrder(b));
    i.xy=centre(i.marks.flatMap(m=>m.p));
    if(i.kind==='lead'&&i.stations.length)i.xy=centre(i.stations.map(v=>v.pos));
    i.rises=unique(i.marks.filter(m=>m.to).map(m=>m.d+'–'+m.to));
  }
  // Test the closed transverse divisions, not an arbitrary spacing of stations.
  // A lead in a bay is not proof of escape for everyone in that compartment.
  const coverage=net.cells.filter(c=>c.d==='F').map(c=>{
    const inBay=([x])=>c.x[0]<=x&&x<c.x[1];
    const runs=list.filter(i=>i.marks.some(m=>m.role==='up'&&m.d==='F'&&m.to==='E'&&inBay(m.p[0])));
    const possible=list.filter(i=>i.kind==='lead'&&!i.context&&i.id!=='court'&&i.decks.includes('E')&&i.stations.some(s=>s.d==='F'&&inBay(s.pos)));
    return {bay:c.bay,x:c.x,runs:runs.map(i=>i.id),possible:possible.map(i=>i.id)};
  });
  return {list,items,maps,net,preview,coverage,leadCount:leads.size};
}
