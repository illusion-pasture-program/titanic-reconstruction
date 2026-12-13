import {boilerRegistration,bunkerRoof,dividerEnds,profileWalls} from './boilerProfile.js';
import {deckZ,halfBreadth} from './hull.js';
import {bulkhead,bulkheadX} from './structures.js';
import {skin} from './steppedBay.js';
import {meshMap} from '../../alignment/registration.mjs';

const decks=['G','F','E','D','C'];
const station=(id,d)=>bulkheadX(bulkhead(id),deckZ(d,bulkhead(id).x));
const groups=[
  {n:3,ids:'KJH',rooms:'1 & 2'},
  {n:2,ids:'HGF',rooms:'3 & 4'},
  {n:1,ids:'FED',rooms:'5 & 6'}
].map(g=>({...g,mid:station(g.ids[1],'G'),limits:[station(g.ids[0],'G'),station(g.ids[2],'G')]}));
const ends=[groups[0].limits[0],groups.at(-1).limits[1]];
const questions={
  3:[
    'Keep the smaller opening over boiler room 1 and the wider one over room 2, with the coal bunkers between them?',
    'Keep the square return over the passage to the left of J? Plate VI also shows the forward slope turning upright near D.',
    'Keep the casing separate from the two fan trunks on C? Compare the two C plans and Plate VI.'
  ],
  2:[
    'Keep the two broad openings on G separate across the coal bunkers on either side of bulkhead G?',
    'Keep the two level bunker tops and the vertical step down toward room 4 at bulkhead G?',
    'Keep the casing and both fan trunks distinct on C, with the aft wall sloping below the bend?'
  ],
  1:[
    'Keep the right opening narrower than the left where the hull begins to narrow toward the bow?',
    'Keep the different slopes above rooms 5 and 6, with the forward wall turning upright lower down?',
    'Keep the near-vertical casing and separate fan trunks on C and D?'
  ]
};
export const boilerChecks=groups.flatMap(({n})=>['G','F','D'].map((deck,i)=>({
  id:n+'.'+deck,n,deck,profile:i===1,label:['Lower openings','NARA profile','Casing and fans'][i],
  question:questions[n][i],span:[32,28,23][i]
})));
const fields=d=>groups.flatMap(({n})=>(['G','F'].includes(d)?['a','b']:['u']).flatMap(side=>
  ['left','right','width'].filter(k=>!(d==='F'&&n!==2&&side==='b'&&k==='left')).map(k=>n+side+'.'+k)));
const record=o=>o&&typeof o==='object'&&!Array.isArray(o);
export function validBoilers(edits){
  return record(edits)&&Object.entries(edits).every(([d,r])=>decks.includes(d)&&record(r)&&
    Object.entries(r).every(([key,v])=>fields(d).includes(key)&&Number.isFinite(v)&&Math.abs(v)<=.65));
}

const quad=(out,a,b,c,d)=>out.push([a,b,c],[a,c,d]);
const floor=(deck,x,y)=>[x,y,deckZ(deck,x)];
const side=(deck,x,s)=>floor(deck,x,s*halfBreadth(x,deckZ(deck,x)));
const unique=a=>[...new Set(a)].sort((a,b)=>a-b);
const run=(xs,a,b)=>xs.filter(x=>x>=a&&x<=b);
function ring(deck,cut,xs,roof){
  const path=run(xs,cut.x0,cut.x1);
  const low=path.map(x=>floor(deck,x,-cut.h));
  const high=path.reverse().map(x=>floor(deck,x,cut.h));
  if(!roof||cut.n!==2)return [...low,...high,low[0]];
  const x=cut.part==='a'?cut.x1:cut.x0;
  const edge=[-roof.h,roof.h].map(y=>[x,y,roof.z(x)]);
  if(cut.part==='a')return [...low,...edge,...high,low[0]];
  return [...low,...high,...edge.reverse(),low[0]];
}

export function buildBoilers(rows,traces){
  const roof=bunkerRoof(rows,traces);
  const stops=unique([...rows.flatMap(r=>r.cuts.flatMap(c=>[c.x0,c.x1])),
    ...['G','F'].flatMap(d=>[...'KJHGFED'].map(id=>station(id,d)))]);
  const xs=[stops[0]];
  for(const [i,x] of stops.slice(1).entries()){
    const a=stops[i],n=Math.ceil((x-a)/.42);
    for(let k=1;k<n;k++)xs.push(a+(x-a)*k/n);
    xs.push(x);
  }
  let minSide=Infinity,maxGap=0;
  const geometry=rows.map(({deck,cuts},i)=>{
    const lower=rows[i-1]?.deck,upper=rows[i+1],plates=[];
    const {hull,tank}=skin(xs,lower,deck);
    const cap=deck==='F'?roof:null;
    const rings=cuts.map(c=>ring(deck,c,xs,cap));
    const outer=[...xs.map(x=>side(deck,x,-1)),...xs.slice().reverse().map(x=>side(deck,x,1)),side(deck,xs[0],-1)];
    const g={deck,plates,hull,tank,rings,opening:rings[0],outer,ends:[],ribs:[],walls:[],risers:[],platform:[]};
    for(let j=1;j<xs.length;j++){
      const a=xs[j-1],b=xs[j],c=cuts.find(c=>a>=c.x0&&b<=c.x1);
      if(cap&&a>=cap.x0&&b<=cap.x1){
        // Both ends of one span use the same height, even at the step.
        const z=cap.z((a+b)/2);
        const point=(x,s)=>[x,s*cap.h,z];
        if(a===cap.step){
          const edge=v=>[-cap.h,cap.h].map(y=>[a,y,v]);
          const [l,r]=edge(cap.high),[L,R]=edge(cap.low);
          quad(plates,l,L,R,r);
          g.risers.push([l,r],[L,R],[l,L],[r,R]);
        }
        quad(plates,point(a,-1),point(b,-1),point(b,1),point(a,1));
        for(const s of [-1,1]){
          const p=floor(deck,a,s*cap.h),q=floor(deck,b,s*cap.h);
          quad(plates,side(deck,a,s),side(deck,b,s),q,p);
          quad(plates,p,point(a,s),point(b,s),q);
        }
        g.roof=cap;
      }else if(!c)quad(plates,side(deck,a,-1),side(deck,b,-1),side(deck,b,1),side(deck,a,1));
      else for(const s of [-1,1]){
        const p=side(deck,a,s),q=side(deck,b,s);
        minSide=Math.min(minSide,s*p[1]-c.h,s*q[1]-c.h);
        quad(plates,p,q,floor(deck,b,s*c.h),floor(deck,a,s*c.h));
      }
    }
    // One end plate per watertight bulkhead. G and F change station AT F.
    // The horizontal return is already part of F's intact deck surface.
    for(const id of 'KJHGFED'){
      if(i>decks.indexOf(bulkhead(id).top))continue;
      const x=station(id,lower??deck);
      const section=skin([x],lower,deck);
      g.ribs.push(section.ribs[0]);
      const faces=section.ends.slice(0,section.ends.length/2);
      if(id==='G'&&(deck==='F'||lower==='F'))dividerEnds(g.ends,faces,roof,lower==='F');
      else g.ends.push(...faces);
    }
    g.trunks=[];
    if(upper)for(const {n} of groups){
      profileWalls(g,upper.deck,cuts.filter(c=>c.n===n),upper.cuts.filter(c=>c.n===n),traces[n],traces[n].src.roof?roof:null);
    }
    for(const [x,y,z] of outer)maxGap=Math.max(maxGap,Math.abs(Math.abs(y)-halfBreadth(x,z)));
    return g;
  });
  if(!(minSide>0)||maxGap>1e-6)throw Error('Check boiler opening clearance at the hull.');
  return {geometry,audit:{minSide,maxGap}};
}

export function boilerBay(engine,state){
  const {traces,fit}=boilerRegistration(engine,state);
  const path=boilerChecks.map(c=>({...c}));
  const stages=groups.map(({n})=>({label:'No. '+n,items:path.filter(c=>c.n===n)}));
  const rows=decks.map(deck=>{
    const cuts=groups.flatMap(({n,ids})=>{
      const lower=['G','F'].includes(deck);
      const div=station(ids[1],deck);
      const parts=lower?['a','b']:['u'];
      return parts.map(part=>{
        const feature='uptake '+n+({a:', after opening',b:', forward opening',u:''})[part];
        const mark=engine.fit.consensus[feature]?.perDeck[deck];
        if(!mark?.x||!mark.halfBreadth)throw Error('Missing '+feature+' on '+deck);
        const [left,right]=lower?mark.x:traces[n].outside[deck];
        const forward=deck==='F'&&part==='b'&&n!==3?traces[n].forward:right;
        const shared=deck==='F'&&part==='b'&&n!==2;
        if(shared&&Math.abs(left-div)>.08)throw Error('Recheck the shared F wall at '+ids[1]);
        return {feature,n,part,key:n+part,divider:div,shared,base:{left:shared?div:left,right:forward,width:mark.halfBreadth}};
      });
    });
    return {deck,cuts,ends,area:0};
  });
  const boilers={traces,groups,path,stages,group:groups[0],station};
  const bay={boilers,rows,fit,proposed:[],spec:{aft:'K',forward:'D'}};
  const picks=r=>r.cuts.filter(c=>c.n===boilers.group.n);
  boilers.picks=picks;
  boilers.select=n=>{
    boilers.group=groups.find(g=>g.n===n);
    for(const row of rows){
      const cuts=picks(row);
      row.x0=cuts[0].x0;row.x1=cuts.at(-1).x1;
      row.y1=Math.max(...cuts.map(c=>c.h));row.y0=-row.y1;
      row.area=cuts.reduce((s,c)=>s+2*c.h*(c.x1-c.x0),0);
    }
  };
  function assign(row,edits){
    for(const c of row.cuts){
      const value=k=>c.base[k]+(edits[c.key+'.'+k]??0);
      c.x0=value('left');c.x1=value('right');c.h=value('width');
      if(c.part==='u')c.core=traces[c.n].inner[row.deck].map((x,j)=>x+(j?c.x1-c.base.right:c.x0-c.base.left));
      if(!(c.x0<c.x1&&c.h>0)||c.part==='a'&&c.x1>=c.divider||c.part==='b'&&c.x0<c.divider)
        throw Error('Opening crosses the dividing bulkhead');
    }
  }
  boilers.apply=(row,edits={})=>{
    assign(row,edits);
    const build=buildBoilers(rows,traces);
    bay.geometry=build.geometry;boilers.audit=build.audit;
    boilers.select(boilers.group.n);
    for(const c of path){
      const pair=rows.find(r=>r.deck===c.deck).cuts.filter(k=>k.n===c.n);
      const x=c.deck==='F'?pair[0].divider:c.deck==='G'?pair[0].x1:pair[0].core[0];
      c.point=[x,0,deckZ(c.deck,x)];
    }
  };
  boilers.affected=r=>path.filter(c=>({G:['G','F'],F:['F'],E:['F','D'],D:['F','D'],C:['F','D']})[r.deck].includes(c.deck))
    .map(c=>({...c,depends:fields(r.deck).filter(key=>key.startsWith(String(c.n)))}));
  boilers.handles=r=>picks(r).flatMap(c=>{
    const middle=(c.x0+c.x1)/2;
    return [['left',0,c.x0,0],['right',0,c.x1,0],['width',1,middle,c.h],['width',1,middle,-c.h]]
      .filter(([k])=>!(c.shared&&k==='left')).map(([k,axis,x,y])=>({key:c.key+'.'+k,axis,at:[x,y],base:c.base[k]}));
  });
  boilers.project=n=>{
    if(!n.raw||n.view!=='plan')return n;
    const [x,y]=meshMap(bay.fit.reconciliation[n.deck],...n.raw);
    return {...n,point:[x,y,deckZ(n.deck,x)]};
  };
  for(const r of rows)assign(r,{});
  boilers.apply(rows[0]);
  return bay;
}
