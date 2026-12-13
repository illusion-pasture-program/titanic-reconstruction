import {reviewedTie} from '../../alignment/deck-readings.mjs';
import {metres,solve,mapping} from '../../alignment/network.mjs';
import {meshMap,registerSheet} from '../../alignment/registration.mjs';
import {deckZ} from './hull.js';

// Full scan coordinates, before rectification. Top of each plan is port.
// Grand: foot, turn, lift face, port edge, throat pair, starboard edge.
// Second: lift aft, lift fore, far landing, port and starboard edges.
// Preserve actual readings even where two publications disagree.
export const measurements={
  grand:{
    boat:[6914,7038,7107,3467,3528,3628,3698],
    A:[6889,7011,7081,4740,4808,4903,4978],
    B:[6900,7032,7108,871,937,1041,1104],
    C:[6887,7015,7085,2183,2249,2342,2410],
    D:[6892,7007,7078,3384,3446,3554,3615],
    E:[6757,6859,6933,4685,4754,4842,4914],
    'nara-boat':[8072,8212,8284,4821,4899,4991,5069],
    'nara-a':[8074,8211,8278,6375,6455,6548,6630],
    'nara-b':[8063,8201,8281,7970,8040,8146,8218],
    'nara-c':[8052,8192,8267,9545,9617,9735,9788]
  },
  second:{
    boat:[3061,3143,3230,3474,3694],
    A:[3048,3134,3228,4759,4992],
    B:[3035,3119,3207,899,1135],
    C:[3029,3116,3207,2200,2435],
    D:[3028,3118,3202,3424,3655],
    E:[2899,2986,3070,4714,4945],
    F:[2741,2832,2916,925,1163],
    'nara-boat':[3979,4063,4160,4794,5022],
    'nara-a':[3981,4069,4162,6354,6600],
    'nara-b':[3963,4056,4146,7954,8192],
    'nara-c':[3967,4057,4152,9519,9761]
  }
};
export const levels=['boat','A','B','C','D','E','F'];
export const label=d=>d==='boat'?'Boat':d;
export const names={grand:'Forward Grand',second:'Second class'};
export const stages=Object.entries(names).map(([core,name])=>({label:name,items:levels.slice(1).map((d,i)=>({
  core,d,top:levels[i],id:core+'.'+d,label:d+' → '+label(levels[i])
}))}));
export const stairChecks=stages.flatMap(s=>s.items);
// NARA 5722336, side elevation. Deck ordinates and intermediate landing
// ordinates measured independently of the plan views (v increases downward).
export const profile={
  grand:{floor:[2787,2901,3010,3127,3255,3365,3490],mid:[2840,2948,3055,3180,3298,3434],x:[8193,8285]},
  second:{floor:[2780,2892,3001,3116,3254,3369,3477],mid:[2838,2949,3061,3179,3313,3421],x:[3967,4054,4155]}
};
const counts={grand:[[11,7],[10,6],[10,6],[12,8],[10,6],[7,8]],second:[[8,8],[8,8],[8,8],[9,9],[8,8],[7,7]]};
export const controls={
  grand:{turn:['Turn from lift',1.45,2.5],run:['Main run',2.5,4.1],throat:['Throat width',1.9,2.9],tail:['E / F run',2,3.4],cross:['F start off CL',1.4,2.9]},
  second:{setback:['Gap to M',0,.65],span:['Outside width',5,7]},
  flight:{first:['First risers',4,16,1],last:['Return risers',4,16,1],split:['Landing %',35,70,1],reverse:['Reverse',0,1,1]},
  fan:{width:['Foot width',3,5.6],curve:['Bow at foot',0,.94]}
};
export function validStairs(edits){
  const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
  return object(edits)&&Object.entries(edits).every(([key,row])=>{
    if(key.startsWith('ink.')){
      const [,core,k,...rest]=key.split('.');
      return !rest.length&&Object.hasOwn(names,core)&&(k==='profile'||Object.hasOwn(measurements.second,k))&&
        object(row)&&Object.entries(row).every(([i,v])=>/^(?:[0-9]|[1-3][0-9])$/.test(i)&&(v===null||Number.isInteger(v)&&Math.abs(v)<=60));
    }
    const c=stairChecks.find(c=>c.id===key);
    const schema=c?{...controls.flight,...(c.core==='grand'&&c.d<'E'?controls.fan:{})}:Object.hasOwn(names,key)?controls[key]:null;
    return schema&&object(row)&&Object.entries(row).every(([k,v])=>{
      if(!Object.hasOwn(schema,k))return false;
      const [,min,max,int]=schema[k];
      return Number.isFinite(v)&&v>=min&&v<=max&&(!int||Number.isInteger(v));
    });
  });
}
const median=vs=>{
  const a=[...vs].sort((a,b)=>a-b),n=a.length;
  return (a[Math.floor(n/2)]+a[Math.floor((n-1)/2)])/2;
};
const round=x=>Math.round(x*100)/100;
const mean=([a,b])=>(a+b)/2;
const mapped=(ctx,k,p)=>meshMap(ctx.fit.reconciliation[k],...metres(ctx.plans[k],p));
export function stairContext({plans,observations,sharedWalls}){
  const pins={},fit=solve(plans,observations,sharedWalls,pins);
  const ctx={plans,fit,pins};
  const lifts={grand:fit.consensus['bow elevator'],second:fit.consensus['stern elevator']};
  if(!Object.values(lifts).every(l=>l?.x?.length===2&&l.halfBreadth>0))throw Error('Both aligned lift trunks are required.');
  // Establish shared dimensions from *relative* distances, so an offset
  // in a sheet cannot move a previously accepted elevator. Use the median
  // of sources per deck, then the median across decks.
  const wall=fit.consensus['bulkhead M']?.perDeck.F?.x;
  if(!Number.isFinite(wall))throw Error('Bulkhead M is required for the second-class landing.');
  const defaults={};
  for(const core of Object.keys(names)){
    const rows={};
    for(const [k,[a,b,c,p,q,r,s]] of Object.entries(measurements[core])){
      const d=k.startsWith('nara-')?k.slice(5).toUpperCase().replace('BOAT','boat'):k;
      const x=u=>mapped(ctx,k,[u,mean([p,s??q])])[0],y=v=>mapped(ctx,k,[b,v])[1];
      (rows[d]??=[]).push(core==='grand'?{turn:x(c)-x(b),run:x(b)-x(a),throat:y(q)-y(r)}:{landing:x(c)-x(b),span:y(p)-y(q)});
    }
    const dim=(key,ds=Object.keys(rows))=>round(median(ds.map(d=>median(rows[d].map(r=>r[key])))));
    defaults[core]=core==='grand'?{turn:dim('turn'),run:dim('run',['boat','A','B','C','D']),throat:dim('throat'),tail:dim('run',['E']),cross:2.12}:
      {setback:0,span:dim('span')};
    const {floor,mid}=profile[core];
    stages.find(s=>s.items[0].core===core).items.forEach(({d,id},i)=>{
      const [first,last]=counts[core][i];
      defaults[id]={first,last,split:Math.round(100*(floor[i+1]-mid[i])/(floor[i+1]-floor[i])),reverse:0};
      // Fig 76 shows a pronounced sweep on the reception deck. The
      // published 16 ft is a width check, not the entire lift envelope.
      if(core==='grand'&&d<'E'){
        const [width,curve]=({A:[4.88,.43],B:[4.68,.27],C:[4.4,.25],D:[4.88,.55]})[d];
        Object.assign(defaults[id],{width,curve});
      }
    });
  }
  return {...ctx,lifts,defaults,wall,observations,sharedWalls};
}

export function buildStairs(ctx,edits={}){
  const values=key=>({...ctx.defaults[key],...edits[key]});
  return Object.keys(names).map(core=>{
    const grand=core==='grand',lift=ctx.lifts[core],[a,b]=lift.x,v=values(core);
    const turn=grand?a-v.turn:b,inner=grand?v.throat/2:lift.halfBreadth;
    const edge=grand?lift.halfBreadth:v.span/2;
    // The unconstrained median overreaches the marked wall by 13 cm.
    const end=grand?a:ctx.wall-v.setback,foot=grand?turn-v.run:a;
    const unit={core,grand,wall:ctx.wall,lift,turn,inner,edge,end,foot,base:v};
    unit.rises=stairChecks.filter(c=>c.core===core).map(c=>rise(unit,c,values(c.id)));
    return unit;
  });
}
const mix=(a,b,t)=>a+(b-a)*t;
export const rect=(x,y,u,v)=>[[x,y],[u,y],[u,v],[x,v]];
function rise(unit,c,v){
  const {grand,turn,inner,edge,end}=unit;
  const lower=grand&&c.d==='F';
  const foot=grand&&c.d>='E'?turn-unit.base.tail:unit.foot;
  const mid=mean([turn,end]);
  const parts=[];
  // Each path runs from its floor edge to a common, horizontal landing.
  // Reverse endpoints before computing heights, not just the drawn arrows.
  const add=(name,start,finish,section)=>parts.push({name,start,finish,section});
  const across=(x,u,y)=>[[x,y],[u,y]],along=(x,y,w)=>[[x,y],[x,w]];
  let landing;
  if(grand){
    if(lower){
      landing=rect(turn,inner,end,edge);
      const start=-unit.base.cross;
      add('Cross flight',[mid,start],[mid,inner],t=>across(turn,end,mix(start,inner,t)));
      add('Port return',[turn,mean([inner,edge])],[foot,mean([inner,edge])],t=>along(mix(turn,foot,t),inner,edge));
    }else{
      landing=rect(turn,-inner,end,inner);
      add('Centre',[foot,0],[turn,0],t=>{
        const half=mix(v.width/2||inner,inner,1-(1-t)**1.65);
        const x=mix(foot,turn,t),bow=(v.curve??0)*(1-t)**2;
        return Array.from({length:bow>0?17:2},(_,i)=>{
          const s=bow>0?i/8-1:2*i-1;
          return [x+bow*s*s,half*s];
        });
      });
      for(const sign of [1,-1])add(sign===1?'Port':'Starboard',[mid,sign*inner],[mid,sign*edge],
        t=>across(turn,end,sign*mix(inner,edge,t)));
    }
  }else{
    landing=rect(turn,-edge,end,edge);
    const sign=v.reverse?1:-1;
    for(const s of [sign,-sign]){
      const y=s*mean([inner,edge]),x=s===sign?foot:turn,u=s===sign?turn:foot;
      add(s>0?'Port':'Starboard',[x,y],[u,y],t=>along(mix(x,u,t),s*inner,s*edge));
    }
  }
  const reverse=grand&&v.reverse;
  const start=reverse?parts[1].finish:parts[0].start,stop=reverse?parts[0].start:parts[1].finish;
  const bottom=deckZ(c.d,start[0]),top=deckZ(c.top,stop[0]),z=mix(bottom,top,v.split/100);
  const flights=parts.map(({name,start,finish,section},i)=>{
    const first=reverse?i!==0:i===0;
    if(reverse)[start,finish]=[finish,start];
    const cross=t=>section(reverse?1-t:t);
    const count=first?v.first:v.last,lo=first?bottom:z,hi=first?z:top;
    const treads=Array.from({length:count},(_,j)=>{
      const front=cross(j/count),back=cross((j+1)/count);
      return {front,back,polygon:front.concat([...back].reverse()),z:mix(lo,hi,(j+1)/count),base:mix(lo,hi,j/count)};
    });
    return {name,first,start,finish,treads,lo,hi,count};
  }).sort((a,b)=>b.first-a.first);
  return {...c,v,lower,foot,bottom,topZ:top,z,landing,flights};
}

// Measure only the axes a line actually witnesses. A gap across the lift
// is not another lift observation. Keep old pins fixed in the existing mesh.
export function stairReadings(ctx,units,k,edits={}){
  const old=ctx.fit.reconciliation[k],plan=ctx.plans[k],ties=[];
  for(const unit of units){
    const {core,grand,turn,end,foot,inner,edge}=unit;
    let index=0;
    function tie(u,v,axis,target,name){
      const raw=[u,v],key="ink."+core+"."+k,n=index++,delta=edits[key]?.[n];
      raw[axis]+=delta??0;
      const point=metres(plan,raw);
      ties.push({key,n,disabled:delta===null,origin:[u,v],core,raw,point,axis,target,id:core+' '+name,weight:.08,before:meshMap(old,...point)[axis]-target});
    }
    // A straight edge has more evidence than a single point at its
    // centre. Constrain the measured extent with the same editable tie.
    function line(u,v,axis,target,name,lo,hi){
      tie(u,v,axis,target,name);
      ties.at(-1).extent=[lo,hi];
    }
    if(k==='profile'){
      const {floor,mid,x}=profile[core];
      const floors=grand?[8194,8094,8094,8090,8070,8088,8192]:floor.map(()=>x[0]);
      for(const j of [0,1,2,3,4,5]){
        const tx=x[grand?0:1];
        tie(tx,mid[j],0,turn,'turn');
        tie(x.at(-1),mid[j],0,end,'landing');
        if(!grand)tie(x[0],floor[j],0,foot,'start');
        // Independent elevation ties to deck surfaces. Do not pin the
        // landing height to itself. A change in grade stays visible.
        line(floors[j],floor[j],1,deckZ(levels[j],grand&&j===0?turn:foot),label(levels[j])+' level',floors[j],x.at(-1));
      }
      line(floors[6],floor[6],1,deckZ('F',grand?turn:foot),'F level',floors[6],x.at(-1));
    }else if(grand&&k==='F'){
      // Plate V places the narrow transverse stair noticeably aft of
      // the projection on E. Keep both edges as independent witnesses.
      line(6696,1036,0,turn,'F aft',919,1100);line(6770,1036,0,end,'F fore',919,1100);
      tie(6728,970,1,inner,'F turn');tie(6728,1100,1,-unit.base.cross,'F foot');
    }else{
      const [a,b,c,p,q,r,s]=measurements[core][k];
      const center=mean([p,s??q]);
      if(grand){
        tie(a,center,0,k==='E'?unit.rises[4].foot:foot,'foot');
        line(b,center,0,turn,'turn',p+6,s-6);
        tie(b,q,1,inner,'port throat');tie(b,r,1,-inner,'stbd throat');
        tie(b,p,1,edge,'port');tie(b,s,1,-edge,'stbd');
        if(!unit.lift.decks.includes(k))line(c,center,0,end,'lift',p,s);
      }else{
        const wall=plan.reviewed?.wall;
        if(wall?.id==='ink.'+core+'.'+k+'.'+index){
          if(c!==wall.original[0]||center!==wall.original[1])throw Error('Verify the reviewed landing on '+k);
          // M continues on the far side of the short companionway.
          // The near landing edge is not a sighting of the bulkhead.
          line(...wall.point,0,ctx.wall,'bulkhead M',...wall.extent);
        }else line(c,center,0,end,'landing',p,q);
        for(const x of [a,b]){
          tie(x,p,1,edge,'port');tie(x,q,1,-edge,'stbd');
        }
        if(!unit.lift.decks.includes(k)){
          line(a,center,0,foot,'start',p,q);line(b,center,0,turn,'turn',p,q);
        }
      }
    }
  }
  return ties.map(t=>reviewedTie(plan,t));
}

export function stairRegistration(ctx,units,k,edits={},fields=null){
  const ties=stairReadings(ctx,units,k,edits);
  const old=ctx.fit.reconciliation[k],plan=ctx.plans[k];
  const guard=ctx.pins[k]
    .map(p=>({...p,target:meshMap(old,...p.point)[p.axis],weight:1000}));
  const pins=ties.filter(t=>!t.disabled&&!t.comparison).flatMap(t=>{
    t.samples=[t.point];
    if(t.extent){
      const [lo,hi]=t.extent,n=Math.ceil((hi-lo)/40);
      for(let j=0;j<=n;j++)t.samples.push(metres(plan,t.axis?[mix(lo,hi,j/n),t.raw[1]]:[t.raw[0],mix(lo,hi,j/n)]));
    }
    return t.samples.map(point=>({...t,point}));
  });
  // If the no-fold limiter would disturb existing marks, progressively
  // soften the secondary readings. Never promote an invalid mesh.
  const before=mapping(plan,ctx.fit.fields[k]),after=mapping(plan,fields?.[k]);
  function corrected(x,y){
    const p=meshMap(old,x,y);
    if(!fields)return p;
    const a=before(x,y),b=after(x,y);
    return [p[0]+b[0]-a[0],p[1]+b[1]-a[1]];
  }
  let grid,moved;
  for(const weight of [.08,.008,.0008,.00008,0]){
    grid=weight?registerSheet(plan,corrected,[...guard,...pins.map(p=>({...p,weight}))]):{...old};
    moved=Math.max(0,...guard.map(p=>Math.abs(meshMap(grid,...p.point)[p.axis]-p.target)));
    if(moved<.0001&&grid.minDet>=.15)break;
  }
  grid.residuals={...old.residuals};
  for(const t of ties){
    const worst=g=>(t.samples??[t.point]).map(p=>meshMap(g,...p)[t.axis]-t.target)
      .reduce((a,b)=>Math.abs(a)>Math.abs(b)?a:b);
    t.before=worst(old);t.after=worst(grid);
  }
  return {ties,grid,moved};
}
