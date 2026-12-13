import {withReadings} from './deck-readings.mjs';
import {validWalls} from './shared-walls.mjs';
import {readFileSync,existsSync,writeFileSync,renameSync,unlinkSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {controlTargets} from '../src/ship/controls.js';
import {scan,metres,axes} from './network.mjs';

export function workspaceStore(root, onSaved = null, {historical=false}={}){
  const file=join(root,'data','alignment-workspace.json');
  const read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
  const plans=read('evidence/plans/index.json').plans, reg=read('data/evidence/plan-registration.json');
  for(const [d,p] of Object.entries(plans)){
    const [lo,hi]=reg.plans[d].yRange??[-16,16];p.height=Math.round((hi-lo)*p.pxPerM);
  }
  const extra=read('alignment/nara.json');
  Object.assign(plans,extra.plans);
  function initial(){
    const observations=[...extra.observations];
    for(const [deck,p] of Object.entries(plans)){
      if(Object.hasOwn(extra.plans,deck))continue;
      const add=(feature,kind,points,props)=>observations.push({id:JSON.stringify([deck,feature,observations.length]),feature,deck,kind,points,weight:1,tie:false,...props});
      function box(s){
        const [a,b]=s.map(v=>metres(p,v));
        return [a,[b[0],a[1]],b,[a[0],b[1]]].map(v=>scan(p,v));
      }
      for(const [name,m] of Object.entries(read('data/controls/'+deck+'.json'))){
        if(m.absent || !m.scan?.length)continue;
        const props={origin:'Control trace'};
        let kind='line', points=m.scan;
        if(m.type==='rect'){
          kind='box';points=m.cornersScan?.length===4?[0,1,3,2].map(i=>m.cornersScan[i]):box(points);
          const hatch=/^No\. \d+ hatch$/.test(name);
          props.tie=hatch;props.rect=!!m.cornersScan;props.sym=hatch && m.symmetric!==false && p.plane==='deck';
        }else if(name==='centre line' && p.plane!=='profile')props.center=true;
        else if(name==='keel line'||name==='keel')props.anchor={axis:1,value:0};
        else if((/^bulkhead [A-P]$/.test(name)||['aft perpendicular','forward perpendicular'].includes(name)) && Number.isFinite(m.expect?.x))props.anchor={axis:0,value:m.expect.x};
        else if(m.type==='parallel')props.straight=true;
        if(m.type==='xpoint'){kind='point';points=points.slice(0,1);}
        // Sheet-local tracing labels such as "straight line 1" carry no identity across sheets.
        const feature=name.startsWith('straight line ')?deck+' · '+name:name;
        add(feature,kind,points,props);
      }
      const path='data/marks/'+deck+'.json';
      if(existsSync(join(root,path)))for(const [i,m] of read(path).entries()){
        const s=m.scan??(m.drawn?[[m.drawn.x0,m.drawn.y1],[m.drawn.x1,m.drawn.y0]].map(q=>scan(p,q)):null);
        if(s?.length===2)add(m.stair||m.label||deck+' mark '+(i+1),'box',box(s),{origin:'Manual mark',tie:!!m.stair});
      }
    }
    return {revision:0,observations};
  }
  // Recover the physical roles carried by the legacy control catalogue.
  // Apply once per workspace version, so later changes in the editor persist.
  function registration(state) {
    if(state.registrationVersion===2)return state;
    const catalogue=new Map();
    for(const o of state.observations){
      if(o.origin!=='Control trace')continue;
      if(!catalogue.has(o.deck))catalogue.set(o.deck,new Map(controlTargets(o.deck).map(t=>[t.id,t])));
      const t=catalogue.get(o.deck).get(o.feature);
      if(!t)continue;
      if(t.group==='Bulkheads' && o.anchor?.axis===0 && Number.isFinite(t.x) && o.anchor.value!==t.x){
        const original=read('data/controls/'+o.deck+'.json')[o.feature];
        if(o.anchor.value===original?.expect?.x)o.anchor.value=t.x;
      }
      if(state.registrationVersion===1)continue;
      const deck=plans[o.deck].plane==='deck';
      if(o.kind==='box'){
        const shared=t.group==='Shared with the deck plans';
        const upright=!t.measure&&!t.soft&&t.sized!==false;
        if(shared||upright||t.sized){
          // Existing hatch switches were already user-editable.
          if(t.group!=='Hatches'&&!o.feature.endsWith(' hatch'))o.tie=true;
          if((t.measure||t.soft)&&t.sized&&deck&&!o.tieAxis)o.tieAxis='y';
          if(shared && !deck && !o.tieAxis)o.tieAxis='x';
        }
        if(deck && (t.centred||t.group==='Casings') && !o.sym){
          const legacy=read('data/controls/'+o.deck+'.json')[o.feature];
          o.sym=legacy?.symmetric!==false;
        }
      }
      if(!o.anchor && !t.measure && Number.isFinite(t.x) && ['line','xpoint','xline'].includes(t.type)){
        o.anchor={axis:0,value:t.x};
      }
      if(!o.anchor && !t.measure && t.type==='level' && !t.hull && typeof t.level==='function'){
        const heights=o.points.map(q=>t.level(metres(plans[o.deck],q)[0]));
        if(heights.every(Number.isFinite) && Math.max(...heights)-Math.min(...heights)<0.001)o.anchor={axis:1,value:heights[0]};
      }
    }
    return {...state,registrationVersion:2};
  }
  const load=()=>registration(existsSync(file)?JSON.parse(readFileSync(file,'utf8')):initial());
  function valid(list){
    if(!Array.isArray(list)||list.length>15000)return false;
    const ids=new Set();
    return list.every(o=>{
      if(!o || typeof o.id!=='string'||ids.has(o.id)||!Object.hasOwn(plans,o.deck))return false;
      ids.add(o.id);
      return typeof o.feature==='string'&&o.feature.trim()&&o.feature.length<=200&&
        ['point','line','box','circle'].includes(o.kind)&&Array.isArray(o.points)&&o.points.length>=1&&o.points.length<=2000&&
        (o.kind!=='circle'||o.points.length===2)&&(o.kind!=='box'||o.points.length===4)&&o.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))&&
        [0.25,1,4].includes(o.weight)&&(!o.anchor||([0,1].includes(o.anchor.axis)&&Number.isFinite(o.anchor.value)));
    });
  }
  return async(req,res)=>{
    const reply=(status,v)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(v));};
    try{
      if(req.method==='GET'){
        const state={plans,sharedWalls:[],...load()};
        return reply(200,historical?state:withReadings(state));
      }
      if(req.method!=='PUT')return reply(405,{error:'Use GET or PUT'});
      let body='';for await(const chunk of req){body+=chunk;if(body.length>8e6)return reply(413,{error:'Workspace too large'});}
      const value=JSON.parse(body);
      if(!valid(value.observations))return reply(400,{error:'Invalid observations'});
      const current=load();
      if(value.revision!==current.revision)return reply(409,{error:'Another tab saved changes. Download your edits before reloading.'});
      const sharedWalls=value.sharedWalls??current.sharedWalls??[];
      if(!validWalls(sharedWalls,value.observations,plans,axes))return reply(400,{error:'Invalid or duplicate shared wall'});
      const updated=registration(value);
      const excludedSkeleton=Array.isArray(value.excludedSkeleton)?[...new Set(value.excludedSkeleton.filter(x=>typeof x==='string'&&x.length<=200))]:[];
      const revision=value.revision+1,temp=file+'.'+randomUUID()+'.tmp';
      try{writeFileSync(temp,JSON.stringify({revision,registrationVersion:2,observations:updated.observations,sharedWalls,excludedSkeleton}));renameSync(temp,file);}
      finally{if(existsSync(temp))unlinkSync(temp);}
      reply(200,{revision});
      onSaved?.();
    }catch(e){reply(500,{error:e.message});}
  };
}