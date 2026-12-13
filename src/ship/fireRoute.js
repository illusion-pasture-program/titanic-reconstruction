import {levelZ,tankTopZ,tankTopHalfBreadth} from './structures.js';
import {halfBreadth} from './hull.js';
import {rect} from './stairAnchors.js';

export const routeName='Firemen’s passage';
export const plans=['D','E','F','G','orlop','lowerOrlop','tankTop'];
export const profiles=['profile','profileIII'];
export const sheets=[...plans,...profiles];
export const titles={D:'D deck',E:'E deck',F:'F deck',G:'G deck',orlop:'Orlop',lowerOrlop:'Lower orlop',tankTop:'Tank top',profile:'NARA profile',profileIII:'1911 profile'};
export const stages=[
  {label:'Twin spirals',items:[
    ['heads','D entrance','D','Compare both stair heads with No. 1 hatch. Your circles set the axes and diameters. The landing direction is inferred.'],
    ['turns','Winding','profile','Follow the dashed spiral down from D. The profile suggests six turns. Winding direction and individual tread counts are inferred.'],
    ['trunk','Lower trunk','orlop','Check the enclosure against bulkhead B. Switch to Lower orlop to see the shafts aft of the deck edge. No intermediate exit is assumed.']
  ]},
  {label:'Passage',items:[
    ['feet','Stair feet','tankTop','Do both spirals discharge into the wider bay just aft of B? Check the clearance to the narrowing shell.'],
    ['holds','Holds 2–3','profile','Check the raised walking floor and level roof under the cargo spaces. Compare the 1911 and NARA profiles.'],
    ['cross','Bulkhead C','tankTop','The passage continues beneath No. 2 hatch. The clear opening through C is inferred. Check it in section.'],
    ['entry','Boiler room 6','tankTop','The passage widens aft of D between coal spaces. Check the inferred threshold at the boiler-room end against both profiles.']
  ]}
].map(stage=>({...stage,items:stage.items.map(([id,label,sheet,question])=>({id,label,sheet,question}))}));
export const checks=stages.flatMap(s=>s.items);
export const settings={
  spiral:{start:['Foot angle °',-180,180,1],head:['Head offset °',-60,60,1],reverse:['Reverse winding',0,1,1],same:['Same hand',0,1,1]},
  steps:Object.fromEntries(['D–E','E–F','F–G','G–orlop','Orlop–roof','Roof–floor'].map((v,i)=>['n'+i,[v,10,24,1]])),
  passage:{width:['Tunnel width',2.1,3.3],floor:['Floor Z',1.85,2.55],roof:['Roof Z',4.45,5.15],bay:['Bay depth',1.49,2.3],span:['Bay width',5.12,5.8]},
  entry:{depth:['Entrance depth',2.2,3.5],span:['Entrance width',3.6,5.6],door:['Opening width',.8,1.8],height:['Opening height',1.65,2.15]}
};
export const defaults={
  spiral:{start:0,head:0,reverse:0,same:0},
  steps:{n0:16,n1:15,n2:14,n3:18,n4:17,n5:14},
  // Plate V: 101–106 px across at ~38 px/m. Both elevations show
  // the walking surface roughly 28 px above the inner bottom.
  passage:{width:2.7,floor:2.3,roof:4.8,bay:1.67,span:5.32},
  entry:{depth:2.86,span:4.95,door:1.2,height:2}
};
export const parents=['engineer bow stairs','bulkhead B','bulkhead C','bulkhead D','No. 1 hatch','No. 2 hatch','No. 3 hatch'];
export const shaftKeys=['port','starboard'].map(s=>'engineer bow stairs ('+s+')');
export const circle=(x,y,r,n=48)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),y+r*Math.sin(i*2*Math.PI/n)]);

export function buildRoute(fit,edits={}){
  const c=fit.consensus,values=k=>({...defaults[k],...edits[k]});
  const [B,C,D]=['B','C','D'].map(k=>c['bulkhead '+k].perDeck.tankTop.x);
  const p=values('passage'),e=values('entry'),s=values('spiral'),steps=values('steps');
  const {roof,floor}=p,w=p.width/2,b=p.span/2,a=B-p.bay,entry=D-e.depth,h=e.span/2;
  const tank=tankTopZ(B),doorTop=Math.min(roof-.04,floor+e.height);
  const hatches=[1,2,3].map(i=>c['No. '+i+' hatch']);
  const shafts=shaftKeys.map((key,i)=>{
    const {x,y,radius:r}=c[key],side=i?-1:1;
    const levels=['D','E','F','G','orlop'].map(k=>levelZ(k,x)).concat(roof,floor);
    // Generate in ascending order. The angular boundary is continuous
    // between decks, even when the number of steps changes.
    const hand=(s.same?1:side)*(s.reverse?-1:1);
    const angle=t=>s.start*side*Math.PI/180+hand*t*(2*Math.PI+s.head*Math.PI/1080);
    const at=(t,R,z)=>[x+R*Math.cos(angle(t)),y+R*Math.sin(angle(t)),z];
    const treads=[];
    for(let j=5;j>=0;j--){
      const n=steps['n'+j],dz=(levels[j]-levels[j+1])/n;
      for(let k=0;k<n;k++){
        const z=levels[j+1]+(k+1)*dz,t=5-j+k/n;
        const arc=R=>Array.from({length:5},(_,i)=>at(t+i/(4*n),R,z).slice(0,2));
        treads.push({z,base:z-.055,turn:j,polygon:[...arc(r),...arc(.055).reverse()],
          path:at(t,r*.68,z),rail:at(t,r-.035,z+.81)});
      }
    }
    // Continue the last tread to the rim of the opening on D. This
    // sector is horizontal, with a cutback in the guard rail for access.
    const landingArc=R=>Array.from({length:13},(_,j)=>at(6+j/60,R,levels[0]).slice(0,2));
    const landing=[...landingArc(r+.035),...landingArc(.055).reverse()];
    return {x,y,r,key,hand,levels,treads,landing,exit:at(6,r*.68,levels[0])};
  });
  const hullGap=Math.min(...Array.from({length:41},(_,i)=>{
    const x=entry+(B-entry)*i/40;
    return Math.min(tankTopHalfBreadth(x),halfBreadth(x,floor),halfBreadth(x,roof))-(x>=a?b:x<D?h:w);
  }));
  const shaftGap=Math.min(...shafts.flatMap(({x,y,r})=>[x-r-a,B-x-r,b-Math.abs(y)-r]));
  const run=[[entry,-h],[D,-h],[D,-w],[a,-w],[a,-b],[B,-b],[B,b],[a,b],[a,w],[D,w],[D,h],[entry,h]];
  const openings=[{x:entry,half:e.door/2,top:doorTop},{x:D,half:w,top:roof},{x:C,half:e.door/2,top:doorTop}];
  return {B,C,D,p,e,s,steps,entry,a,b,w,h,floor,roof,tank,doorTop,hatches,shafts,hullGap,shaftGap,run,openings};
}

// Shared lines for the native plan review and full-sheet workspace.
export function routeLines(u,d){
  const {B,C,D,a,b,w,h,entry,floor,roof,tank,shafts,openings,hatches}=u;
  const lines=[];
  const add=(points,kind,closed=false)=>lines.push({points,kind,closed});
  const box=(x,y,X,Y,kind)=>add(rect(x,y,X,Y),kind,true);
  if(profiles.includes(d)){
    const [shaft]=shafts;
    box(entry,floor,a,roof,'passage');
    box(a,floor,B,shaft.levels[0],'bay');
    add([[entry,tank],[B,tank]],'edge');
    for(const x of [B,C,D])add([[x,tank],[x,x===B?shaft.levels[0]:roof+1.4]],'edge');
    for(const o of openings)box(o.x-.04,floor,o.x+.04,o.top,'door');
    if(d==='profile'){
      add(shaft.treads.map(t=>[t.path[0],t.z]),'port');
      for(const z of shaft.levels.slice(0,5))add([[a-1,z],[B,z]],'edge');
    }
  }else{
    if(d==='tankTop'){
      add(u.run,'passage',true);
      for(const x of [B,C,D])add([[x,-3.3],[x,3.3]],'edge');
      for(const o of openings)add([[o.x,-o.half],[o.x,o.half]],'door');
      add([[a,0],[entry-1,0]],'course');
    }else if(d==='orlop'||d==='lowerOrlop')box(a,-b,B,b,'bay');
    if(d!=='tankTop')for(const hatch of hatches.slice(0,1))box(hatch.x[0],-hatch.halfBreadth,hatch.x[1],hatch.halfBreadth,'edge');
    for(const [i,q] of shafts.entries()){
      const kind=i?'starboard':'port';
      add(circle(q.x,q.y,q.r),kind,true);
      if(d==='D')add(q.landing,'bay',true);
      const j=Math.min(5,plans.indexOf(d));
      for(const t of q.treads.filter(t=>t.turn===j))add([t.polygon[0],t.polygon.at(-1)],kind);
      const arc=q.treads.filter(t=>t.turn===j).map(t=>t.path.slice(0,2));
      add(arc.slice(0,Math.ceil(arc.length*.72)),'up');
    }
  }
  return lines;
}
