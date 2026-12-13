import {measureTurbine,registerTurbine,checkHull} from './turbineEvidence.js';
import {meshMap,registerSheet} from '../../alignment/registration.mjs';
import {bulkhead,tankTopZ} from './structures.js';
import {SHIP} from './shipDef.js';
import {deckZ} from './hull.js';
import {reviewEdges} from './reviewEdges.js';
import {steppedBay,skin} from './steppedBay.js';

const M=bulkhead('M').x,L=bulkhead('L').x;
const limits={
  G:{aft:[M,66.3],forward:[79,L],width:[9,11],cornerX:[66.5,68],cornerY:[7.4,8.9]},
  F:{aft:[M,68],width:[5,8]},
  E:{aft:[75,78],forward:[79,L],width:[2.4,4]},
  D:{cornerX:[78.5,81],cornerY:[.25,2.25]}
};
const record=x=>x&&typeof x==='object'&&!Array.isArray(x);
export const validTurbine=edits=>record(edits)&&Object.entries(edits).every(([d,row])=>
  Object.hasOwn(limits,d)&&record(row)&&Object.entries(row).every(([key,value])=>{
    const range=limits[d][key];
    return Array.isArray(range)&&Number.isFinite(value)&&value>=range[0]&&value<=range[1];
  }));
export function turbineDrag(row,edge,to){
  const [a,b]=limits[row.deck][edge.key];
  const value=to[edge.axis]*(edge.key==='width'?Math.sign(edge.at[1]):1);
  return Math.max(a,Math.min(b,value));
}
export function turbineHandles(r){
  const {x0:a,x1:b,y0:c,y1:d,corner:k}=r;
  const mid=((k?.end==='aft'?k.x:a)+(k?.end==='forward'?k.x:b))/2;
  const h=[['aft',0,a,0],['forward',0,b,0],['width',1,mid,c],['width',1,mid,d]];
  if(k)h.push(['cornerX',0,k.x,(k.y+d)/2],['cornerY',1,(k.x+(k.end==='aft'?a:b))/2,k.y]);
  return h.filter(([key])=>limits[r.deck][key]).map(([key,axis,x,y])=>({key,axis,at:[x,y]}));
}

const prompts=[
  ['G.aft','Aft corner','The same small rectangle appears one level below. Keep this corner out of the opening on G?'],
  ['G.front','Platform beside L','Should the casing run all the way to L, with the blue strip modeled as a platform inside it on G?'],
  ['F.front','Common wall at L','Should F meet the approved engine room at L, with just one bulkhead between the two openings?'],
  ['F.aft','Left edge on F','The opening starts farther right on F than on G. Keep the extra floor on F?'],
  ['E.link','Shared wall','Keep the left edge of the opening in the same place on E and D? Compare the drawings to see how it was located.'],
  ['D.corner','Corner at L','Do the top and left edges now follow the ink, with the small square still outside the opening?'],
  ['profile.floor','G above the switchboard','Should G follow the line directly above “Switch Board” and end at the casing wall?'],
  ['profile.bottom','Tank top and shell','Keep the space below G open down to the tank top, with the floor sloping up at both sides?']
];
export const turbineChecks=prompts.map(([id,label,question])=>{
  const stage=id.split('.')[0],profile=stage==='profile';
  return {id,label,question,profile,deck:profile?'D':stage,stage};
});
function review(rows){
  const [g,f,e,d]=rows;
  const path=turbineChecks.map(c=>({...c}));
  const stages=['G','F','E','D','profile'].map(key=>{
    const items=path.filter(c=>c.stage===key);
    return {label:key==='profile'?'Profile':key+' deck',deck:items[0].deck,profile:items[0].profile,items};
  });
  function locate(){
    const positions=[
      [g.corner.x,g.corner.y,8],[(g.x1+g.platformEnd)/2,0,24],
      [L,f.y1,13],[f.x0,0,14],[e.x0,0,12],[d.x0,d.y1,12],
      [(g.ends[0]+g.x0)/2,0,0,deckZ('G',g.x0)],[L-1,0,0,tankTopZ(L-1)]
    ];
    path.forEach((c,i)=>{
      const [x,y,span,z]=positions[i];
      Object.assign(c,{span,point:[x,y,z??deckZ(c.deck,x)]});
    });
  }
  function affected(row){
    const dependencies={
      G:{'G.aft':['aft','width','cornerX','cornerY'],'G.front':['forward','width'],
        'F.aft':['aft'],'profile.floor':['aft']},
      F:{'F.front':['width'],'F.aft':['aft']},
      E:{'E.link':['aft','width','forward'],'D.corner':['aft','width']},
      D:{'D.corner':['cornerX','cornerY']}
    }[row.deck];
    return path.filter(c=>dependencies[c.id]).map(c=>({...c,depends:dependencies[c.id]}));
  }
  return {stages,path,locate,affected};
}

export function turbineBay(engine,plans){
  const registration=reviewEdges(engine,plans);
  for(const r of engine.rows)registration.apply(r);
  if(engine.rows.some(r=>r.ends[0]!==L))throw Error('Check the engine room boundary at L.');
  const evidence=measureTurbine(plans,engine.fit.reconciliation);
  const grids={...engine.fit.reconciliation};
  // Additional x-only constraint on the two visible D runs of M.
  // Interpolate the registration through the stair gap to avoid bending
  // the scan there. This construction line adds no wall to the model.

  const raw=(d,u,v)=>[plans[d].x0+u/plans[d].pxPerM,plans[d].yTop-v/plans[d].pxPerM];
  const pins=[];
  for(const [x,a,b] of [[2282,66,386],[2285,578,904]]){
    for(let i=0;i<=12;i++)pins.push({id:'D-M',axis:0,point:raw('D',x,a+(b-a)*i/12),target:M,weight:1});
  }
  for(let i=1;i<8;i++){
    const t=i/8;
    pins.push({id:'D-M-gap',axis:0,point:raw('D',2282+3*t,386+192*t),target:M,weight:1});
  }
  grids.D=registerSheet(plans.D,(x,y)=>meshMap(engine.fit.reconciliation.D,x,y),pins);
  if(!grids.D.minDet)throw Error('Check D registration at M.');
  const ink=(deck,x,y)=>meshMap(grids[deck],...raw(deck,x,y));
  const measured=engine.fit.consensus['turbine casing'].perDeck;
  const rows=['G','F','E','D'].map(deck=>({deck,ends:[M,L]}));
  const turbine=review(rows);
  turbine.evidence=evidence;
  // Continue the same shell and inner bottom beyond L for comparison.
  // Reuse the approved plates and casing geometry without recomputing them.
  const context=engine.geometry.map((g,i)=>{
    const xs=[...new Set(g.outer.map(p=>p[0]))];
    const {hull,tank,ribs}=skin(xs,engine.geometry[i-1]?.deck,g.deck);
    return {...g,hull,tank,ribs};
  });
  const bay={...engine,neighbor:{...engine,geometry:context},turbine,rows,spec:{aft:'M',forward:'L'},
    fit:{...engine.fit,reconciliation:grids}};
  const corners={G:ink('G',2370,225),D:ink('D',2737,445)};
  const changes={};
  function apply(row,edit={}){
    changes[row.deck]=edit;
    for(const r of rows){
      const d=r.deck,source=d==='D'?'E':d;
      const base=measured[source],e=changes[source]??{},own=changes[d]??{};
      const h=e.width??base.halfBreadth;
      r.x0=e.aft??(source==='E'?evidence.aft:base.x[0]);
      r.x1=d==='F'||d==='D'?L:e.forward??base.x[1];
      r.y0=-h;r.y1=h;
      if(d==='G')r.platformEnd=L;
      if(corners[d])r.corner={end:d==='D'?'forward':'aft',
        x:own.cornerX??corners[d][0],y:own.cornerY??corners[d][1]};
    }
    bay.geometry=steppedBay(rows,[L-SHIP.doubleBottom.engineRoom.ramp]);
    turbine.hull=checkHull(plans.G,grids.G,bay.geometry);
    turbine.locate();
  }
  turbine.apply=apply;
  turbine.project=note=>{
    if(note.view!=='plan'||!note.raw)return registration.project(note);
    const [x,y]=meshMap(grids[note.deck],...note.raw);
    return {...note,point:[x,y,deckZ(note.deck,x)]};
  };
  apply(rows[0]);
  registerTurbine(plans,grids,rows);
  return bay;
}
