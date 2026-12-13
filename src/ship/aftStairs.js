import {metres} from '../../alignment/network.mjs';
import {meshMap} from '../../alignment/registration.mjs';
import {deckZ} from './hull.js';
import {rect,controls as shared,label} from './stairAnchors.js';
export {label};

// Native scan pixels. Aft limit, turn, forward limit, then port edge,
// both inside edges and starboard edge. Aft is left in both drawings.
export const measurements={
  aftGrand:{
    'A':[4168,4287,4348,4756,4817,4920,4985],
    'B':[4178,4299,4375,888,959,1069,1137],
    'C':[4167,4282,4358,2190,2256,2366,2425],
    'nara-a':[5191,5318,5391,6362,6426,6538,6612],
    'nara-b':[5176,5304,5385,7957,8031,8139,8213],
    'nara-c':[5164,5293,5374,9526,9589,9715,9774]
  },
  aftSecond:{
    'B':[2119,2205,2259,918,984,1061,1131],
    'C':[2112,2199,2267,2211,2284,2356,2434],
    'D':[2109,2201,2273,3434,3507,3584,3657],
    'E':[1976,2074,2159,4722,4792,4881,4951],
    'F':[1814,1910,1993,926,1000,1094,1170],
    'nara-b':[3014,3104,3164,7956,8031,8110,8179],
    'nara-c':[3007,3104,3175,9516,9598,9669,9754]
  }
};
// The printed centreline is measured separately from the stair edges.
export const centreline={
  aftGrand:{A:4872,B:1007,C:2311,'nara-a':6489,'nara-b':8081,'nara-c':9653},
  aftSecond:{B:1027,C:2326,D:3541,E:4833,F:1046,'nara-b':8071,'nara-c':9636}
};
export const names={aftGrand:'Aft Grand',aftSecond:'Aft second class'};
// NARA 5722336. At the after entrance the line above B is A.
// The dashed zigzag ends on F. The narrow port stair on G is offset.
export const profile={
  aftGrand:{levels:['A','B','C'],floor:[2903,3014,3130],mid:[2944,3064],turn:[5298,5294],ends:[5192,5180],wall:5386},
  aftSecond:{levels:['B','C','D','E','F'],floor:[2991,3103,3235,3350,3462],mid:[3048,3165,3292,3406],turn:[3094,3092,3091,3095],ends:[3168,3173,3165,3179],wall:3005}
};
export const stages=Object.entries(names).map(([core,name])=>{
  const {levels}=profile[core];
  return {label:name,items:levels.slice(1).map((d,i)=>({
    core,d,top:levels[i],id:core+'.'+d,label:d+' → '+levels[i],question:name+' · '+d+' up to '+levels[i]
  }))};
});
export const stairChecks=stages.flatMap(s=>s.items);
export const controls={
  aftGrand:{turn:['Landing depth',1.45,2.45],throat:['Throat width',2,3.3]},
  aftSecond:{gap:['Gap to No. 5',0,.6],landing:['Landing depth',1.6,3],run:['Flight run',1.35,2.7],well:['Well width',1.2,2.8],span:['Outside width',5,7]},
  flight:shared.flight,fan:shared.fan
};
function readingCount(core,k){
  if(k==='profile')return 4*profile[core].mid.length+1;
  if(core==='aftGrand'&&!k.startsWith('nara-'))return 4;
  if(core==='aftSecond'&&['C','D','E','F'].includes(k))return 7;
  return 8;
}
export function validStairs(edits){
  const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
  return object(edits)&&Object.entries(edits).every(([key,row])=>{
    if(key.startsWith('ink.')){
      const [,core,k,...rest]=key.split('.');
      return !rest.length&&Object.hasOwn(names,core)&&(k==='profile'||Object.hasOwn(measurements[core],k))&&
        object(row)&&Object.entries(row).every(([i,v])=>/^(0|[1-9]\d?)$/.test(i)&&
          +i<readingCount(core,k)&&(v===null||Number.isInteger(v)&&Math.abs(v)<=60));
    }
    const c=stairChecks.find(c=>c.id===key);
    const schema=c?{...controls.flight,...(c.core==='aftGrand'?controls.fan:{})}:Object.hasOwn(names,key)?controls[key]:null;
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

export function dimensions(ctx){
  const grand=ctx.fit.consensus['stern grand staircase'],hatch=ctx.fit.consensus['No. 5 hatch'];
  if(!grand?.halfBreadth||!hatch?.x)throw Error('The marked aft Grand and No. 5 hatch are required.');
  const defaults={};
  for(const core of Object.keys(names)){
    const rows={};
    for(const [k,[a,b,c,p,q,r,s]] of Object.entries(measurements[core])){
      const d=k.replace('nara-','').toUpperCase();
      const x=u=>mapped(ctx,k,[u,mean([p,s])])[0],y=v=>mapped(ctx,k,[b,v])[1];
      (rows[d]??=[]).push({landing:x(b)-x(a),run:x(c)-x(b),inside:y(q)-y(r),span:y(p)-y(s)});
    }
    const dim=key=>round(median(Object.values(rows).map(rs=>median(rs.map(row=>row[key])))));
    defaults[core]=core==='aftGrand'?{turn:dim('run'),throat:dim('inside')}:
      {gap:0,landing:dim('landing'),run:dim('run'),well:dim('inside'),span:dim('span')};
    const {floor,mid}=profile[core];
    stairChecks.filter(c=>c.core===core).forEach(({id,d},i)=>{
      const split=Math.round(100*(floor[i+1]-mid[i])/(floor[i+1]-floor[i]));
      // Counts approximate a consistent riser height. The plates omit
      // lines, especially on the short flights around the open well.
      defaults[id]=core==='aftGrand'?{first:10,last:6,split,reverse:0,width:d==='B'?4.95:5.36,curve:d==='B' ? .32 : .26}:
        {first:d==='D'?9:8,last:d==='D'?9:8,split,reverse:0};
    });
  }
  return {...ctx,defaults,grand,wall:hatch.x[1]};
}

export function buildStairs(ctx,edits={}){
  const values=k=>({...ctx.defaults[k],...edits[k]});
  return Object.keys(names).map(core=>{
    const grand=core==='aftGrand',base=values(core),wall=ctx.wall;
    const foot=grand?ctx.grand.x[0]:wall+base.gap;
    const turn=grand?ctx.grand.x[1]-base.turn:foot+base.landing;
    const end=grand?ctx.grand.x[1]:turn+base.run;
    const inner=(grand?base.throat:base.well)/2,edge=grand?ctx.grand.halfBreadth:base.span/2;
    const unit={core,grand,aft:true,hatchHalfWidth:ctx.fit.consensus['No. 5 hatch'].halfBreadth,wall,turn,inner,edge,end,foot,base};
    unit.rises=stairChecks.filter(c=>c.core===core).map(c=>rise(unit,c,values(c.id)));
    return unit;
  });
}
const mix=(a,b,t)=>a+(b-a)*t;
function rise(unit,c,v){
  const {grand,turn,inner,edge,end}=unit;
  const foot=unit.foot;
  const mid=mean([turn,end]);
  const parts=[];
  // Each path runs from its floor edge to a common, horizontal landing.
  // Reverse endpoints before computing heights, not just the drawn arrows.
  const add=(name,start,finish,section)=>parts.push({name,start,finish,section});
  const across=(x,u,y)=>[[x,y],[u,y]],along=(x,y,w)=>[[x,y],[x,w]];
  let landing;
  if(grand){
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
  }else{
    landing=rect(foot,-edge,turn,edge);
    const sign=v.reverse?1:-1;
    for(const s of [sign,-sign]){
      const y=s*mean([inner,edge]),x=s===sign?end:turn,u=s===sign?turn:end;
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
  return {...c,v,lower:false,foot,bottom,topZ:top,z,landing,flights};
}

